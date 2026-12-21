import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
} from "firebase/auth";

import { auth, googleProvider } from "./firebase";
import { showUndoToast } from "./undo-toast";

import type { LanguageCode } from "./languages";

import type {
  AppSettings,
  AvatarId,
  Conversation,
  ConversationMessage,
  AvatarConfiguration,
  PanelId,
  UserProfile,
} from "./types";

import {
  appendCurrentTurn,
  upsertConversationTurn,
} from "./conversation-store";

import {
  deleteAudioRecording,
  audioReferenceBelongsToUser,
} from "./audio-storage";

type AudioKind = "original" | "translated";

type DeletedAudioMap = Record<
  string,
  Partial<Record<AudioKind, boolean>>
>;

interface PendingDeletion {
  id: string;
  owner: string;
  audio?: {
    messageId: string;
    kind: AudioKind;
  };
  currentIds?: string[];
  conversationIds?: string[];
}

/* ==================================================
   LOCAL STORAGE KEYS
================================================== */

const KEYS = {
  user: "mst.user",
  settings: "mst.settings",
  conversations: "mst.conversations",
  current: "mst.currentMessages",
  avatars: "mst.avatars",
  activeAvatars: "mst.activeAvatars",
  deletedAudio: "mst.deletedAudio",
} as const;

const userKey = (key: string, userId: string) =>
  `${key}.${userId.toLowerCase()}`;

/* ==================================================
   DEFAULT SETTINGS
================================================== */

const DEFAULT_SETTINGS: AppSettings = {
  defaultTargetLanguage: "hi",
  volume: 1,
  speechRate: 1,
  autoPlayTranslation: true,
  preferredMicId: "default",
};

/* ==================================================
   STORAGE HELPERS
================================================== */

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") {
    return fallback;
  }

  try {
    const raw = window.localStorage.getItem(key);

    return raw
      ? (JSON.parse(raw) as T)
      : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(
      key,
      JSON.stringify(value)
    );
  } catch {
    /* Storage unavailable */
  }
}

/* ==================================================
   DELETED AUDIO HELPERS
================================================== */

function isMessageFullyDeleted(
  messageId: string,
  deletedAudio: DeletedAudioMap
): boolean {
  const deleted = deletedAudio[messageId];

  return Boolean(
    deleted?.original &&
    deleted?.translated
  );
}

function removeDeletedAudioReferences(
  message: ConversationMessage,
  deletedAudio: DeletedAudioMap
): ConversationMessage {
  const deleted = deletedAudio[message.id];

  if (!deleted) return message;

  return {
    ...message,

    originalAudioRef: deleted.original
      ? null
      : message.originalAudioRef,

    translatedAudioRef: deleted.translated
      ? null
      : message.translatedAudioRef,
  };
}

function cleanMessages(
  messages: ConversationMessage[],
  deletedAudio: DeletedAudioMap
): ConversationMessage[] {
  return messages
    .filter(
      (message) =>
        !isMessageFullyDeleted(
          message.id,
          deletedAudio
        )
    )
    .map((message) =>
      removeDeletedAudioReferences(
        message,
        deletedAudio
      )
    );
}

function cleanConversations(
  conversations: Conversation[],
  deletedAudio: DeletedAudioMap
): Conversation[] {
  return conversations
    .map((conversation) => ({
      ...conversation,

      messages: cleanMessages(
        conversation.messages,
        deletedAudio
      ),
    }))
    .filter(
      (conversation) =>
        conversation.messages.length > 0
    );
}

function loadDeletedAudio(
  userId: string
): DeletedAudioMap {
  return read<DeletedAudioMap>(
    userKey(KEYS.deletedAudio, userId),
    {}
  );
}

/* ==================================================
   DISPLAY NAME
================================================== */

export const displayNameFromEmail = (
  email: string
) => {
  const local = email.split("@")[0] ?? "";

  const cleaned = local
    .replace(/[._\-0-9]+/g, " ")
    .trim();

  if (!cleaned) return "there";

  return cleaned
    .split(" ")
    .filter(Boolean)
    .map(
      (w) =>
        `${w.charAt(0).toUpperCase()}${w.slice(1)}`
    )
    .join(" ");
};

/* ==================================================
   APP STATE INTERFACE
================================================== */

interface AppStateValue {
  hydrated: boolean;

  user: UserProfile | null;

  settings: AppSettings;

  conversations: Conversation[];

  messages: ConversationMessage[];

  avatars: AvatarConfiguration[];

  activeAvatarIds: Partial<Record<PanelId, string>>;

  deletedAudio: DeletedAudioMap;

  login: (email: string) => UserProfile;

  loginWithGoogle: () => Promise<UserProfile>;

  loginWithEmail: (
    email: string,
    password: string
  ) => Promise<UserProfile>;

  registerWithEmail: (
    email: string,
    password: string
  ) => Promise<void>;

  resetPassword: (
    email: string
  ) => Promise<void>;

  resendVerificationEmail: (
    email: string,
    password: string
  ) => Promise<void>;

  logout: () => void;

  updateUser: (patch: Partial<UserProfile>) => void;

  setAvatar: (avatar: AvatarId) => void;

  updateSettings: (patch: Partial<AppSettings>) => void;

  addMessage: (message: ConversationMessage) => void;

  updateTranslatedAudioRef: (
    messageId: string,
    audioRef: string
  ) => void;

  deleteMessageAudio: (
    messageId: string,
    kind: AudioKind
  ) => Promise<boolean>;

  isAudioDeleted: (
    messageId: string,
    kind: AudioKind
  ) => boolean;

  clearCurrent: () => void;

  saveConversation: () => void;

  clearHistory: () => void;

  saveAvatar: (
    avatar: AvatarConfiguration,
    panel?: PanelId
  ) => void;

  deleteAvatar: (id: string) => void;

  deleteConversation: (id: string) => void;

  setActiveAvatar: (
    panel: PanelId,
    id: string
  ) => void;

  getActiveAvatar: (
    panel: PanelId
  ) => AvatarConfiguration | undefined;
}

const AppStateContext =
  createContext<AppStateValue | null>(null);

/* ==================================================
   APP STATE PROVIDER
================================================== */

export function AppStateProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [hydrated, setHydrated] =
    useState(false);

  const [user, setUser] =
    useState<UserProfile | null>(null);

  const [settings, setSettings] =
    useState<AppSettings>(DEFAULT_SETTINGS);

  const [storedConversations, setConversations] =
    useState<Conversation[]>([]);

  const [storedMessages, setMessages] =
    useState<ConversationMessage[]>([]);

  const [avatars, setAvatars] =
    useState<AvatarConfiguration[]>([]);

  const [activeAvatarIds, setActiveAvatarIds] =
    useState<Partial<Record<PanelId, string>>>({});

  const [committedDeletedAudio, setDeletedAudio] =
    useState<DeletedAudioMap>({});

  const [pendingDeletions, setPendingDeletions] =
    useState<PendingDeletion[]>([]);

  const deletedAudioRef =
    useRef<DeletedAudioMap>({});

  const messagesRef =
    useRef<ConversationMessage[]>([]);

  const conversationsRef =
    useRef<Conversation[]>([]);

  const pendingDeletionsRef =
    useRef<PendingDeletion[]>([]);

  const currentSessionId =
    useRef<string | null>(null);

  const activeUserId =
    useRef<string | null>(null);

  /* ==================================================
     SYNCHRONIZE CURRENT MESSAGES
  ================================================== */

  const persistMessages = useCallback(
    (
      owner: string,
      next: ConversationMessage[]
    ) => {
      write(
        userKey(KEYS.current, owner),
        next
      );

      if (activeUserId.current === owner) {
        messagesRef.current = next;
        setMessages(next);
      }
    },
    []
  );

  /* ==================================================
     SYNCHRONIZE CONVERSATION HISTORY
  ================================================== */

  const persistConversations = useCallback(
    (
      owner: string,
      next: Conversation[]
    ) => {
      write(
        userKey(KEYS.conversations, owner),
        next
      );

      if (activeUserId.current === owner) {
        conversationsRef.current = next;
        setConversations(next);
      }
    },
    []
  );

  /* ==================================================
     PENDING DELETION HELPERS
  ================================================== */

  const addPendingDeletion = useCallback(
    (deletion: PendingDeletion) => {
      const next = [
        ...pendingDeletionsRef.current,
        deletion,
      ];

      pendingDeletionsRef.current = next;

      setPendingDeletions(next);
    },
    []
  );

  const removePendingDeletion = useCallback(
    (id: string) => {
      const next =
        pendingDeletionsRef.current.filter(
          (item) => item.id !== id
        );

      pendingDeletionsRef.current = next;

      setPendingDeletions(next);
    },
    []
  );

  /* ==================================================
     VISIBLE DELETED AUDIO STATUS

     Pending audio is hidden immediately.
     Permanent deletion happens after Undo expires.
  ================================================== */

  const deletedAudio = useMemo(() => {
    const next: DeletedAudioMap = {
      ...committedDeletedAudio,
    };

    for (const deletion of pendingDeletions) {
      if (
        deletion.owner !== user?.email ||
        !deletion.audio
      ) {
        continue;
      }

      const { messageId, kind } = deletion.audio;

      next[messageId] = {
        ...next[messageId],
        [kind]: true,
      };
    }

    return next;
  }, [
    committedDeletedAudio,
    pendingDeletions,
    user,
  ]);

  /* ==================================================
     VISIBLE CURRENT MESSAGES
  ================================================== */

  const messages = useMemo(() => {
    const hiddenIds = new Set<string>();

    for (const deletion of pendingDeletions) {
      if (deletion.owner !== user?.email) {
        continue;
      }

      for (const id of deletion.currentIds ?? []) {
        hiddenIds.add(id);
      }
    }

    return cleanMessages(
      storedMessages.filter(
        (message) => !hiddenIds.has(message.id)
      ),
      deletedAudio
    );
  }, [
    storedMessages,
    pendingDeletions,
    deletedAudio,
    user,
  ]);

  /* ==================================================
     VISIBLE CONVERSATION HISTORY
  ================================================== */

  const conversations = useMemo(() => {
    const hiddenIds = new Set<string>();

    for (const deletion of pendingDeletions) {
      if (deletion.owner !== user?.email) {
        continue;
      }

      for (
        const id of deletion.conversationIds ?? []
      ) {
        hiddenIds.add(id);
      }
    }

    return cleanConversations(
      storedConversations.filter(
        (conversation) =>
          !hiddenIds.has(conversation.id)
      ),
      deletedAudio
    );
  }, [
    storedConversations,
    pendingDeletions,
    deletedAudio,
    user,
  ]);

  /* ==================================================
     LOAD AUTHENTICATED USER DATA
  ================================================== */

  const loadUserData = useCallback(
    (
      email: string,
      firebaseDisplayName?: string | null
    ): UserProfile => {
      const normalizedEmail =
        email.trim().toLowerCase();

      const firebaseUser = auth.currentUser;

      if (
        !firebaseUser?.email ||
        !firebaseUser.emailVerified ||
        firebaseUser.email.toLowerCase() !==
          normalizedEmail
      ) {
        throw new Error(
          "A verified Firebase account is required."
        );
      }

      const savedProfile =
        read<UserProfile | null>(
          userKey(
            KEYS.user,
            normalizedEmail
          ),
          null
        );

      const profile: UserProfile = {
        email: normalizedEmail,

        displayName:
          savedProfile?.displayName ??
          firebaseDisplayName ??
          displayNameFromEmail(normalizedEmail),

        avatar:
          savedProfile?.avatar ?? null,
      };

      activeUserId.current = normalizedEmail;

      setUser(profile);

      const deleted =
        loadDeletedAudio(normalizedEmail);

      deletedAudioRef.current = deleted;

      setDeletedAudio(deleted);

      const loadedConversations =
        read<Conversation[]>(
          userKey(
            KEYS.conversations,
            normalizedEmail
          ),
          []
        );

      const cleanedConversations =
        cleanConversations(
          loadedConversations,
          deleted
        );

      persistConversations(
        normalizedEmail,
        cleanedConversations
      );

      const loadedMessages =
        read<ConversationMessage[]>(
          userKey(
            KEYS.current,
            normalizedEmail
          ),
          []
        );

      const cleanedMessages =
        cleanMessages(
          loadedMessages,
          deleted
        );

      persistMessages(
        normalizedEmail,
        cleanedMessages
      );

      currentSessionId.current =
        cleanedMessages[0]?.conversationId ??
        (
          cleanedMessages[0]
            ? `session_${cleanedMessages[0].timestamp}`
            : null
        );

      setAvatars(
        read<AvatarConfiguration[]>(
          userKey(
            KEYS.avatars,
            normalizedEmail
          ),

          read<AvatarConfiguration[]>(
            KEYS.avatars,
            []
          ).filter(
            (avatar) =>
              avatar.userId.toLowerCase() ===
              normalizedEmail
          )
        )
      );

      setActiveAvatarIds(
        read<Partial<Record<PanelId, string>>>(
          userKey(
            KEYS.activeAvatars,
            normalizedEmail
          ),
          {}
        )
      );

      write(KEYS.user, profile);

      write(
        userKey(
          KEYS.user,
          normalizedEmail
        ),
        profile
      );

      return profile;
    },
    [
      persistMessages,
      persistConversations,
    ]
  );

  /* ==================================================
     CLEAR ACTIVE USER STATE
  ================================================== */

  const clearUserState = useCallback(() => {
    activeUserId.current = null;

    setUser(null);

    currentSessionId.current = null;

    deletedAudioRef.current = {};

    messagesRef.current = [];

    conversationsRef.current = [];

    setDeletedAudio({});

    setMessages([]);

    setConversations([]);

    setAvatars([]);

    setActiveAvatarIds({});

    write(KEYS.user, null);
  }, []);

  /* ==================================================
     FIREBASE AUTHENTICATION STATE
  ================================================== */

  useEffect(() => {
    setSettings({
      ...DEFAULT_SETTINGS,

      ...read<Partial<AppSettings>>(
        KEYS.settings,
        {}
      ),
    });

    const unsubscribe = onAuthStateChanged(
      auth,

      (firebaseUser) => {
        try {
          if (
            firebaseUser?.email &&
            firebaseUser.emailVerified
          ) {
            loadUserData(
              firebaseUser.email,
              firebaseUser.displayName
            );
          } else {
            clearUserState();
          }
        } catch (error) {
          console.error(
            "Unable to restore authenticated user:",
            error
          );

          clearUserState();
        } finally {
          setHydrated(true);
        }
      },

      (error) => {
        console.error(
          "Firebase authentication error:",
          error
        );

        clearUserState();

        setHydrated(true);
      }
    );

    return unsubscribe;
  }, [
    loadUserData,
    clearUserState,
  ]);

  /* ==================================================
     VERIFIED LOGIN
  ================================================== */

  const login = useCallback(
    (email: string): UserProfile => {
      const firebaseUser = auth.currentUser;

      if (
        !firebaseUser?.email ||
        !firebaseUser.emailVerified ||
        firebaseUser.email.toLowerCase() !==
          email.trim().toLowerCase()
      ) {
        throw new Error(
          "Please sign in using a verified account."
        );
      }

      return loadUserData(
        firebaseUser.email,
        firebaseUser.displayName
      );
    },
    [loadUserData]
  );

  /* ==================================================
     GOOGLE SIGN-IN
  ================================================== */

  const loginWithGoogle = useCallback(
    async (): Promise<UserProfile> => {
      try {
        const result = await signInWithPopup(
          auth,
          googleProvider
        );

        const firebaseUser = result.user;

        if (
          !firebaseUser.email ||
          !firebaseUser.emailVerified
        ) {
          await signOut(auth);

          throw new Error(
            "Google account email could not be verified."
          );
        }

        return loadUserData(
          firebaseUser.email,
          firebaseUser.displayName
        );
      } catch (error) {
        console.error(
          "Google Sign-In failed:",
          error
        );

        throw error;
      }
    },
    [loadUserData]
  );

  /* ==================================================
     EMAIL AND PASSWORD SIGN-IN
  ================================================== */

  const loginWithEmail = useCallback(
    async (
      email: string,
      password: string
    ): Promise<UserProfile> => {
      const normalizedEmail =
        email.trim().toLowerCase();

      if (!normalizedEmail || !password) {
        throw new Error(
          "Please enter your email and password."
        );
      }

      try {
        const result =
          await signInWithEmailAndPassword(
            auth,
            normalizedEmail,
            password
          );

        const firebaseUser = result.user;

        if (!firebaseUser.emailVerified) {
          await signOut(auth);

          clearUserState();

          throw new Error(
            "Please verify your email address before signing in. Check your inbox or spam folder."
          );
        }

        if (!firebaseUser.email) {
          await signOut(auth);

          clearUserState();

          throw new Error(
            "Unable to retrieve your email address."
          );
        }

        return loadUserData(
          firebaseUser.email,
          firebaseUser.displayName
        );
      } catch (error) {
        console.error(
          "Email sign-in failed:",
          error
        );

        throw error;
      }
    },
    [
      loadUserData,
      clearUserState,
    ]
  );

  /* ==================================================
     REGISTER NEW EMAIL ACCOUNT
  ================================================== */

  const registerWithEmail = useCallback(
    async (
      email: string,
      password: string
    ): Promise<void> => {
      const normalizedEmail =
        email.trim().toLowerCase();

      if (!normalizedEmail) {
        throw new Error(
          "Please enter your email address."
        );
      }

      if (password.length < 6) {
        throw new Error(
          "Password must contain at least 6 characters."
        );
      }

      try {
        const result =
          await createUserWithEmailAndPassword(
            auth,
            normalizedEmail,
            password
          );

        try {
          await sendEmailVerification(
            result.user
          );
        } finally {
          await signOut(auth);

          clearUserState();
        }
      } catch (error) {
        console.error(
          "Email registration failed:",
          error
        );

        throw error;
      }
    },
    [clearUserState]
  );

  /* ==================================================
     FORGOT PASSWORD
  ================================================== */

  const resetPassword = useCallback(
    async (
      email: string
    ): Promise<void> => {
      const normalizedEmail =
        email.trim().toLowerCase();

      if (!normalizedEmail) {
        throw new Error(
          "Please enter your email address."
        );
      }

      try {
        await sendPasswordResetEmail(
          auth,
          normalizedEmail
        );
      } catch (error) {
        console.error(
          "Password reset failed:",
          error
        );

        throw error;
      }
    },
    []
  );

  /* ==================================================
     RESEND EMAIL VERIFICATION
  ================================================== */

  const resendVerificationEmail = useCallback(
    async (
      email: string,
      password: string
    ): Promise<void> => {
      const normalizedEmail =
        email.trim().toLowerCase();

      if (!normalizedEmail || !password) {
        throw new Error(
          "Please enter your email and password."
        );
      }

      if (auth.currentUser) {
        throw new Error(
          "Please sign out before requesting another verification email."
        );
      }

      try {
        const result =
          await signInWithEmailAndPassword(
            auth,
            normalizedEmail,
            password
          );

        try {
          if (result.user.emailVerified) {
            throw new Error(
              "Your email is already verified. Please sign in."
            );
          }

          await sendEmailVerification(
            result.user
          );
        } finally {
          await signOut(auth);

          clearUserState();
        }
      } catch (error) {
        console.error(
          "Verification email failed:",
          error
        );

        throw error;
      }
    },
    [clearUserState]
  );

  /* ==================================================
     FIREBASE LOGOUT
  ================================================== */

  const logout = useCallback(() => {
    void signOut(auth)
      .then(() => {
        clearUserState();
      })
      .catch((error) => {
        console.error(
          "Firebase sign-out failed:",
          error
        );
      });
  }, [clearUserState]);

  /* ==================================================
     UPDATE USER
  ================================================== */

  const updateUser = useCallback(
    (patch: Partial<UserProfile>) => {
      setUser((prev) => {
        if (!prev) return prev;

        const next: UserProfile = {
          ...prev,
          ...patch,

          email: prev.email,
        };

        write(KEYS.user, next);

        write(
          userKey(
            KEYS.user,
            next.email
          ),
          next
        );

        return next;
      });
    },
    []
  );

  /* ==================================================
     SET AVATAR
  ================================================== */

  const setAvatar = useCallback(
    (avatar: AvatarId) =>
      updateUser({ avatar }),
    [updateUser]
  );

  /* ==================================================
     UPDATE SETTINGS
  ================================================== */

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setSettings((prev) => {
        const next = {
          ...prev,
          ...patch,
        };

        write(KEYS.settings, next);

        return next;
      });
    },
    []
  );

  /* ==================================================
     ADD CONVERSATION MESSAGE
  ================================================== */

  const addMessage = useCallback(
    (message: ConversationMessage) => {
      if (!user) return;

      const owner = user.email;

      if (
        activeUserId.current !== owner
      ) {
        return;
      }

      if (
        message.userId &&
        message.userId.toLowerCase() !==
          owner.toLowerCase()
      ) {
        return;
      }

      if (
        isMessageFullyDeleted(
          message.id,
          deletedAudioRef.current
        )
      ) {
        return;
      }

      const sessionId =
        message.conversationId ??
        currentSessionId.current ??
        `session_${message.timestamp}_${message.panel}`;

      currentSessionId.current = sessionId;

      const turn =
        removeDeletedAudioReferences(
          {
            ...message,

            conversationId: sessionId,
          },

          deletedAudioRef.current
        );

      const nextMessages = cleanMessages(
        appendCurrentTurn(
          messagesRef.current,
          sessionId,
          turn
        ),

        deletedAudioRef.current
      );

      persistMessages(
        owner,
        nextMessages
      );

      const nextConversations =
        cleanConversations(
          upsertConversationTurn(
            conversationsRef.current,
            owner,
            sessionId,
            turn
          ),

          deletedAudioRef.current
        );

      persistConversations(
        owner,
        nextConversations
      );
    },
    [
      user,
      persistMessages,
      persistConversations,
    ]
  );

  /* ==================================================
     CHECK WHETHER AUDIO WAS DELETED
  ================================================== */

  const isAudioDeleted = useCallback(
    (
      messageId: string,
      kind: AudioKind
    ): boolean => {
      return Boolean(
        deletedAudio[messageId]?.[kind]
      );
    },
    [deletedAudio]
  );

  /* ==================================================
     UPDATE TRANSLATED AUDIO REFERENCE
  ================================================== */

  const updateTranslatedAudioRef = useCallback(
    (
      messageId: string,
      audioRef: string
    ) => {
      if (!user) return;

      const owner = user.email;

      if (
        !audioReferenceBelongsToUser(
          owner,
          audioRef
        )
      ) {
        return;
      }

      const active =
        activeUserId.current === owner;

      const committed = active
        ? deletedAudioRef.current
        : loadDeletedAudio(owner);

      /*
       * Only permanently deleted audio is destroyed.
       * Pending Undo operations must retain recordings.
       */

      if (committed[messageId]?.translated) {
        void deleteAudioRecording(
          owner,
          audioRef,
          "translated"
        );

        return;
      }

      if (!active) {
        void deleteAudioRecording(
          owner,
          audioRef,
          "translated"
        );

        return;
      }

      const exists =
        messagesRef.current.some(
          (message) => message.id === messageId
        ) ||
        conversationsRef.current.some(
          (conversation) =>
            conversation.messages.some(
              (message) => message.id === messageId
            )
        );

      if (!exists) {
        void deleteAudioRecording(
          owner,
          audioRef,
          "translated"
        );

        return;
      }

      const nextMessages =
        messagesRef.current.map(
          (message) =>
            message.id === messageId
              ? {
                  ...message,

                  translatedAudioRef: audioRef,
                }
              : message
        );

      persistMessages(
        owner,
        nextMessages
      );

      const nextConversations =
        conversationsRef.current.map(
          (conversation) => ({
            ...conversation,

            messages:
              conversation.messages.map(
                (message) =>
                  message.id === messageId
                    ? {
                        ...message,

                        translatedAudioRef: audioRef,
                      }
                    : message
              ),
          })
        );

      persistConversations(
        owner,
        nextConversations
      );
    },
    [
      user,
      persistMessages,
      persistConversations,
    ]
  );

  /* ==================================================
     PERMANENT AUDIO DELETION

     Called only after the Undo countdown expires.
  ================================================== */

  const commitAudioDeletion = useCallback(
    async (
      owner: string,
      messageId: string,
      kind: AudioKind
    ): Promise<void> => {
      const active =
        activeUserId.current === owner;

      const currentMessages = active
        ? messagesRef.current
        : read<ConversationMessage[]>(
            userKey(KEYS.current, owner),
            []
          );

      const currentConversations = active
        ? conversationsRef.current
        : read<Conversation[]>(
            userKey(KEYS.conversations, owner),
            []
          );

      const allMessages = [
        ...currentMessages,

        ...currentConversations.flatMap(
          (conversation) =>
            conversation.messages
        ),
      ];

      const matchingMessages =
        allMessages.filter(
          (message) =>
            message.id === messageId &&
            (
              !message.userId ||
              message.userId.toLowerCase() ===
                owner.toLowerCase()
            )
        );

      const audioRefs = new Set<string>();

      for (const message of matchingMessages) {
        const audioRef =
          kind === "original"
            ? message.originalAudioRef
            : message.translatedAudioRef;

        if (!audioRef) continue;

        if (
          !audioReferenceBelongsToUser(
            owner,
            audioRef
          )
        ) {
          throw new Error(
            "Audio ownership could not be verified."
          );
        }

        audioRefs.add(audioRef);
      }

      const previousDeleted = active
        ? deletedAudioRef.current
        : loadDeletedAudio(owner);

      const nextDeleted: DeletedAudioMap = {
        ...previousDeleted,

        [messageId]: {
          ...previousDeleted[messageId],

          [kind]: true,
        },
      };

      const nextMessages = cleanMessages(
        currentMessages,
        nextDeleted
      );

      const nextConversations =
        cleanConversations(
          currentConversations,
          nextDeleted
        );

      /*
       * Persist the deletion status before deleting
       * audio so late synthesis cannot restore it.
       */

      write(
        userKey(KEYS.deletedAudio, owner),
        nextDeleted
      );

      if (activeUserId.current === owner) {
        deletedAudioRef.current = nextDeleted;

        setDeletedAudio(nextDeleted);
      }

      persistMessages(
        owner,
        nextMessages
      );

      persistConversations(
        owner,
        nextConversations
      );

      /*
       * Do not remove a recording that is still
       * referenced by another retained message.
       */

      const remainingMessages = [
        ...nextMessages,

        ...nextConversations.flatMap(
          (conversation) =>
            conversation.messages
        ),
      ];

      for (const audioRef of audioRefs) {
        const stillReferenced =
          remainingMessages.some(
            (message) =>
              message.originalAudioRef === audioRef ||
              message.translatedAudioRef === audioRef
          );

        if (stillReferenced) continue;

        try {
          const success =
            await deleteAudioRecording(
              owner,
              audioRef,
              kind
            );

          if (!success) {
            console.warn(
              "Audio storage cleanup failed:",
              audioRef
            );
          }
        } catch (error) {
          console.error(
            "Unable to clean up audio recording:",
            error
          );
        }
      }
    },
    [
      persistMessages,
      persistConversations,
    ]
  );

  /* ==================================================
     DELETE AUDIO WITH UNDO
  ================================================== */

  const deleteMessageAudio = useCallback(
    async (
      messageId: string,
      kind: AudioKind
    ): Promise<boolean> => {
      if (!user) return false;

      const owner = user.email;

      if (
        activeUserId.current !== owner
      ) {
        return false;
      }

      if (
        deletedAudioRef.current[messageId]?.[kind]
      ) {
        return true;
      }

      const alreadyPending =
        pendingDeletionsRef.current.some(
          (deletion) =>
            deletion.owner === owner &&
            deletion.audio?.messageId === messageId &&
            deletion.audio?.kind === kind
        );

      if (alreadyPending) {
        return false;
      }

      const matchingMessages = [
        ...messagesRef.current,

        ...conversationsRef.current.flatMap(
          (conversation) =>
            conversation.messages
        ),
      ].filter(
        (message) =>
          message.id === messageId &&
          (
            !message.userId ||
            message.userId.toLowerCase() ===
              owner.toLowerCase()
          )
      );

      if (matchingMessages.length === 0) {
        return false;
      }

      for (const message of matchingMessages) {
        const audioRef =
          kind === "original"
            ? message.originalAudioRef
            : message.translatedAudioRef;

        if (
          audioRef &&
          !audioReferenceBelongsToUser(
            owner,
            audioRef
          )
        ) {
          return false;
        }
      }

      const deletionId =
        `audio-${crypto.randomUUID()}`;

      addPendingDeletion({
        id: deletionId,

        owner,

        audio: {
          messageId,
          kind,
        },
      });

      showUndoToast({
        message:
          kind === "original"
            ? "Original audio deleted."
            : "Translated audio deleted.",

        onUndo: () => {
          removePendingDeletion(
            deletionId
          );
        },

        onCommit: async () => {
          try {
            await commitAudioDeletion(
              owner,
              messageId,
              kind
            );
          } finally {
            removePendingDeletion(
              deletionId
            );
          }
        },
      });

      return true;
    },
    [
      user,
      addPendingDeletion,
      removePendingDeletion,
      commitAudioDeletion,
    ]
  );

  /* ==================================================
     COMMIT CONVERSATION OR HISTORY DELETION
  ================================================== */

  const commitCollectionDeletion = useCallback(
    (deletion: PendingDeletion) => {
      const owner = deletion.owner;

      const active =
        activeUserId.current === owner;

      const currentMessages = active
        ? messagesRef.current
        : read<ConversationMessage[]>(
            userKey(KEYS.current, owner),
            []
          );

      const currentConversations = active
        ? conversationsRef.current
        : read<Conversation[]>(
            userKey(KEYS.conversations, owner),
            []
          );

      const currentIds = new Set(
        deletion.currentIds ?? []
      );

      const conversationIds = new Set(
        deletion.conversationIds ?? []
      );

      const nextMessages =
        currentMessages.filter(
          (message) =>
            !currentIds.has(message.id)
        );

      const nextConversations =
        currentConversations.filter(
          (conversation) =>
            !conversationIds.has(
              conversation.id
            )
        );

      persistMessages(
        owner,
        nextMessages
      );

      persistConversations(
        owner,
        nextConversations
      );
    },
    [
      persistMessages,
      persistConversations,
    ]
  );

  /* ==================================================
     SCHEDULE COLLECTION DELETION WITH UNDO
  ================================================== */

  const scheduleCollectionDeletion = useCallback(
    (
      deletion: PendingDeletion,
      notification: string
    ) => {
      addPendingDeletion(deletion);

      showUndoToast({
        message: notification,

        onUndo: () => {
          removePendingDeletion(
            deletion.id
          );
        },

        onCommit: () => {
          try {
            commitCollectionDeletion(
              deletion
            );
          } finally {
            removePendingDeletion(
              deletion.id
            );
          }
        },
      });
    },
    [
      addPendingDeletion,
      removePendingDeletion,
      commitCollectionDeletion,
    ]
  );

  /* ==================================================
     CLEAR CURRENT CONVERSATION WITH UNDO
  ================================================== */

  const clearCurrent = useCallback(() => {
    if (!user) return;

    const owner = user.email;

    if (
      activeUserId.current !== owner
    ) {
      return;
    }

    const currentIds = messages.map(
      (message) => message.id
    );

    if (currentIds.length === 0) {
      return;
    }

    currentSessionId.current = null;

    scheduleCollectionDeletion(
      {
        id: `current-${crypto.randomUUID()}`,

        owner,

        currentIds,
      },

      "Conversation cleared."
    );
  }, [
    user,
    messages,
    scheduleCollectionDeletion,
  ]);

  /* ==================================================
     SAVE CONVERSATION
  ================================================== */

  const saveConversation = useCallback(() => {
    if (!user) return;

    const owner = user.email;

    if (
      activeUserId.current !== owner
    ) {
      return;
    }

    const hiddenCurrentIds =
      new Set<string>();

    for (
      const deletion of pendingDeletionsRef.current
    ) {
      if (deletion.owner !== owner) {
        continue;
      }

      for (
        const id of deletion.currentIds ?? []
      ) {
        hiddenCurrentIds.add(id);
      }
    }

    /*
     * Save raw audio references for visible messages.
     * Pending audio deletions must remain reversible.
     */

    const cleanedCurrent = cleanMessages(
      messagesRef.current.filter(
        (message) =>
          !hiddenCurrentIds.has(message.id)
      ),

      deletedAudioRef.current
    );

    if (cleanedCurrent.length === 0) {
      return;
    }

    const first = cleanedCurrent[0];

    const last =
      cleanedCurrent[
        cleanedCurrent.length - 1
      ];

    if (!first || !last) {
      return;
    }

    const conversation: Conversation = {
      id: `conv_${Date.now()}_${crypto.randomUUID()}`,

      userId: owner,

      title: "Two-way conversation",

      startedAt: first.timestamp,

      endedAt: last.timestamp,

      messages: cleanedCurrent,
    };

    const nextConversations =
      cleanConversations(
        [
          conversation,
          ...conversationsRef.current,
        ],

        deletedAudioRef.current
      );

    persistConversations(
      owner,
      nextConversations
    );

    const savedIds = new Set(
      cleanedCurrent.map(
        (message) => message.id
      )
    );

    const nextMessages =
      messagesRef.current.filter(
        (message) =>
          !savedIds.has(message.id)
      );

    persistMessages(
      owner,
      nextMessages
    );

    currentSessionId.current = null;
  }, [
    user,
    persistMessages,
    persistConversations,
  ]);

  /* ==================================================
     CLEAR HISTORY WITH UNDO
  ================================================== */

  const clearHistory = useCallback(() => {
    if (!user) return;

    const owner = user.email;

    if (
      activeUserId.current !== owner
    ) {
      return;
    }

    const currentIds = messages.map(
      (message) => message.id
    );

    const conversationIds =
      conversations.map(
        (conversation) =>
          conversation.id
      );

    if (
      currentIds.length === 0 &&
      conversationIds.length === 0
    ) {
      return;
    }

    currentSessionId.current = null;

    scheduleCollectionDeletion(
      {
        id: `history-${crypto.randomUUID()}`,

        owner,

        currentIds,

        conversationIds,
      },

      "Conversation history cleared."
    );
  }, [
    user,
    messages,
    conversations,
    scheduleCollectionDeletion,
  ]);

  /* ==================================================
     DELETE ENTIRE CONVERSATION WITH UNDO
  ================================================== */

  const deleteConversation = useCallback(
    (id: string) => {
      if (!user) return;

      const owner = user.email;

      if (
        activeUserId.current !== owner
      ) {
        return;
      }

      const exists = conversations.some(
        (conversation) =>
          conversation.id === id
      );

      if (!exists) {
        return;
      }

      if (
        currentSessionId.current === id
      ) {
        currentSessionId.current = null;
      }

      scheduleCollectionDeletion(
        {
          id: `conversation-${crypto.randomUUID()}`,

          owner,

          conversationIds: [id],
        },

        "Conversation deleted."
      );
    },
    [
      user,
      conversations,
      scheduleCollectionDeletion,
    ]
  );

  /* ==================================================
     SET ACTIVE AVATAR
  ================================================== */

  const setActiveAvatar = useCallback(
    (
      panel: PanelId,
      id: string
    ) => {
      setActiveAvatarIds((prev) => {
        const next = {
          ...prev,

          [panel]: id,
        };

        if (user) {
          write(
            userKey(
              KEYS.activeAvatars,
              user.email
            ),
            next
          );
        }

        return next;
      });
    },
    [user]
  );

  /* ==================================================
     SAVE AVATAR
  ================================================== */

  const saveAvatar = useCallback(
    (
      avatar: AvatarConfiguration,
      panel: PanelId = "A"
    ) => {
      setAvatars((prev) => {
        const next = prev.some(
          (item) =>
            item.id === avatar.id
        )
          ? prev.map(
              (item) =>
                item.id === avatar.id
                  ? avatar
                  : item
            )
          : [
              avatar,
              ...prev,
            ];

        if (user) {
          write(
            userKey(
              KEYS.avatars,
              user.email
            ),
            next
          );
        }

        return next;
      });

      setActiveAvatar(
        panel,
        avatar.id
      );
    },
    [
      setActiveAvatar,
      user,
    ]
  );

  /* ==================================================
     DELETE AVATAR
  ================================================== */

  const deleteAvatar = useCallback(
    (id: string) => {
      setAvatars((prev) => {
        const next = prev.filter(
          (item) =>
            item.id !== id
        );

        if (user) {
          write(
            userKey(
              KEYS.avatars,
              user.email
            ),
            next
          );
        }

        return next;
      });

      setActiveAvatarIds((prev) => {
        const next = Object.fromEntries(
          Object.entries(prev).filter(
            ([, value]) =>
              value !== id
          )
        ) as Partial<Record<PanelId, string>>;

        if (user) {
          write(
            userKey(
              KEYS.activeAvatars,
              user.email
            ),
            next
          );
        }

        return next;
      });
    },
    [user]
  );

  /* ==================================================
     GET ACTIVE AVATAR
  ================================================== */

  const getActiveAvatar = useCallback(
    (panel: PanelId) =>
      avatars.find(
        (item) =>
          item.id === activeAvatarIds[panel]
      ),
    [
      activeAvatarIds,
      avatars,
    ]
  );

  /* ==================================================
     APP STATE CONTEXT VALUE
  ================================================== */

  const value = useMemo<AppStateValue>(
    () => ({
      hydrated,

      user,

      settings,

      conversations,

      messages,

      avatars,

      activeAvatarIds,

      deletedAudio,

      login,

      loginWithGoogle,

      loginWithEmail,

      registerWithEmail,

      resetPassword,

      resendVerificationEmail,

      logout,

      updateUser,

      setAvatar,

      updateSettings,

      addMessage,

      updateTranslatedAudioRef,

      deleteMessageAudio,

      isAudioDeleted,

      clearCurrent,

      saveConversation,

      clearHistory,

      saveAvatar,

      deleteAvatar,

      deleteConversation,

      setActiveAvatar,

      getActiveAvatar,
    }),

    [
      hydrated,

      user,

      settings,

      conversations,

      messages,

      avatars,

      activeAvatarIds,

      deletedAudio,

      login,

      loginWithGoogle,

      loginWithEmail,

      registerWithEmail,

      resetPassword,

      resendVerificationEmail,

      logout,

      updateUser,

      setAvatar,

      updateSettings,

      addMessage,

      updateTranslatedAudioRef,

      deleteMessageAudio,

      isAudioDeleted,

      clearCurrent,

      saveConversation,

      clearHistory,

      saveAvatar,

      deleteAvatar,

      deleteConversation,

      setActiveAvatar,

      getActiveAvatar,
    ]
  );

  return (
    <AppStateContext.Provider value={value}>
      {children}
    </AppStateContext.Provider>
  );
}

/* ==================================================
   USE APP STATE HOOK
================================================== */

export function useAppState() {
  const ctx =
    useContext(AppStateContext);

  if (!ctx) {
    throw new Error(
      "useAppState must be used inside AppStateProvider"
    );
  }

  return ctx;
}

/* ==================================================
   LANGUAGE LABEL PAIR
================================================== */

export const languageLabelPair = (
  a: LanguageCode,
  b: LanguageCode
) =>
  `${a.toUpperCase()} ↔ ${b.toUpperCase()}`;