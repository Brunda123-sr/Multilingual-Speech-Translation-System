const DATABASE_NAME = "mst.audio-recordings";
const DATABASE_VERSION = 1;
const STORE_NAME = "recordings";

export function audioReferenceBelongsToUser(
  userId: string,
  id: string
): boolean {
  return (
    Boolean(userId) &&
    id.startsWith(`${userId.trim().toLowerCase()}::`)
  );
}

interface StoredRecording {
  id: string;
  userId: string;
  blob: Blob;
  createdAt: number;
  kind?: "original" | "translated";
}

export interface MicrophoneRecording {
  stop: () => Promise<Blob | null>;
  discard: () => void;
}

/* ---------------- Open audio database ---------------- */

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(
        new Error("Browser audio storage is unavailable.")
      );
      return;
    }

    const request = indexedDB.open(
      DATABASE_NAME,
      DATABASE_VERSION
    );

    request.onupgradeneeded = () => {
      const database = request.result;

      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, {
          keyPath: "id",
        });
      }
    };

    request.onsuccess = () => resolve(request.result);

    request.onerror = () =>
      reject(
        request.error ??
          new Error("Could not open audio storage.")
      );
  });
}

/* ---------------- Create recording ID ---------------- */

function createRecordingId(userId: string) {
  return `${userId.trim().toLowerCase()}::${crypto.randomUUID()}`;
}

/* ==================================================
   SAVE AUDIO RECORDING
================================================== */

export async function saveAudioRecording(
  userId: string,
  blob: Blob,
  kind: "original" | "translated" = "original"
): Promise<string | null> {
  if (!userId || blob.size === 0) return null;

  let database: IDBDatabase | undefined;

  try {
    database = await openDatabase();

    const id = createRecordingId(userId);

    await new Promise<void>((resolve, reject) => {
      const transaction = database?.transaction(
        STORE_NAME,
        "readwrite"
      );

      if (!transaction) {
        return reject(
          new Error("Audio storage transaction unavailable.")
        );
      }

      transaction.objectStore(STORE_NAME).put({
        id,
        userId: userId.trim().toLowerCase(),
        blob,
        createdAt: Date.now(),
        kind,
      } satisfies StoredRecording);

      transaction.oncomplete = () => resolve();

      transaction.onerror = () =>
        reject(
          transaction.error ??
            new Error("Could not save audio.")
        );

      transaction.onabort = () =>
        reject(
          transaction.error ??
            new Error("Audio save was cancelled.")
        );
    });

    return id;

  } catch {
    return null;

  } finally {
    database?.close();
  }
}

/* ==================================================
   LOAD AUDIO RECORDING
================================================== */

export async function loadAudioRecording(
  userId: string,
  id: string,
  expectedKind?: "original" | "translated"
): Promise<Blob | null> {
  if (!audioReferenceBelongsToUser(userId, id)) {
    return null;
  }

  let database: IDBDatabase | undefined;

  try {
    database = await openDatabase();

    return await new Promise<Blob | null>(
      (resolve, reject) => {
        const request = database
          ?.transaction(STORE_NAME, "readonly")
          .objectStore(STORE_NAME)
          .get(id);

        if (!request) {
          return reject(
            new Error("Audio storage request unavailable.")
          );
        }

        request.onsuccess = () => {
          const recording = request.result as
            | StoredRecording
            | undefined;

          const kind = recording?.kind ?? "original";

          resolve(
            recording?.userId ===
              userId.trim().toLowerCase() &&
              (!expectedKind || kind === expectedKind)
              ? recording.blob
              : null
          );
        };

        request.onerror = () =>
          reject(
            request.error ??
              new Error("Could not load audio.")
          );
      }
    );

  } catch {
    return null;

  } finally {
    database?.close();
  }
}

/* ==================================================
   DELETE AUDIO RECORDING
================================================== */

/**
 * Permanently removes an audio recording from IndexedDB.
 *
 * Supports independent deletion of:
 * - Original microphone recordings
 * - Translated speech recordings
 *
 * Returns true when the recording is deleted or
 * is already absent.
 */

export async function deleteAudioRecording(
  userId: string,
  id: string,
  expectedKind?: "original" | "translated"
): Promise<boolean> {

  // Prevent deletion of another user's recordings.

  if (!audioReferenceBelongsToUser(userId, id)) {
    return false;
  }

  const normalizedUserId =
    userId.trim().toLowerCase();

  let database: IDBDatabase | undefined;

  try {
    database = await openDatabase();

    return await new Promise<boolean>(
      (resolve, reject) => {

        const transaction = database?.transaction(
          STORE_NAME,
          "readwrite"
        );

        if (!transaction) {
          reject(
            new Error("Audio deletion transaction unavailable.")
          );
          return;
        }

        const store =
          transaction.objectStore(STORE_NAME);

        const request = store.get(id);

        let deletionSuccessful = false;

        request.onsuccess = () => {

          const recording = request.result as
            | StoredRecording
            | undefined;

          // The recording is already absent.

          if (!recording) {
            deletionSuccessful = true;
            return;
          }

          // Verify recording ownership.

          if (recording.userId !== normalizedUserId) {
            return;
          }

          // Verify the recording type.

          const kind =
            recording.kind ?? "original";

          if (expectedKind && kind !== expectedKind) {
            return;
          }

          // Delete only the selected recording.

          const deleteRequest = store.delete(id);

          deleteRequest.onsuccess = () => {
            deletionSuccessful = true;
          };
        };

        transaction.oncomplete = () => {
          resolve(deletionSuccessful);
        };

        transaction.onerror = () => {
          reject(
            transaction.error ??
              new Error("Could not delete audio.")
          );
        };

        transaction.onabort = () => {
          reject(
            transaction.error ??
              new Error("Audio deletion was cancelled.")
          );
        };
      }
    );

  } catch (error) {

    console.error(
      "Audio deletion failed:",
      error
    );

    return false;

  } finally {

    database?.close();
  }
}

/* ==================================================
   MICROPHONE RECORDING
================================================== */

export function startMicrophoneRecording(
  stream: MediaStream
): MicrophoneRecording | null {

  if (typeof MediaRecorder === "undefined") {

    stream.getTracks().forEach(
      (track) => track.stop()
    );

    return null;
  }

  const preferredType = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
  ].find(
    (type) => MediaRecorder.isTypeSupported(type)
  );

  let recorder: MediaRecorder;

  try {

    recorder = preferredType
      ? new MediaRecorder(stream, {
          mimeType: preferredType,
        })
      : new MediaRecorder(stream);

  } catch {

    stream.getTracks().forEach(
      (track) => track.stop()
    );

    return null;
  }

  const chunks: BlobPart[] = [];

  let stopped = false;

  const stoppedBlob = new Promise<Blob | null>(
    (resolve) => {

      recorder.ondataavailable = (event) => {

        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      recorder.onerror = () => resolve(null);

      recorder.onstop = () => {

        const blob = chunks.length
          ? new Blob(chunks, {
              type: recorder.mimeType || "audio/webm",
            })
          : null;

        resolve(
          blob && blob.size > 0
            ? blob
            : null
        );
      };
    }
  );

  try {

    recorder.start(250);

  } catch {

    stream.getTracks().forEach(
      (track) => track.stop()
    );

    return null;
  }

  const release = () =>
    stream.getTracks().forEach(
      (track) => track.stop()
    );

  return {

    stop: async () => {

      if (!stopped) {

        stopped = true;

        if (recorder.state !== "inactive") {
          recorder.stop();
        } else {
          release();
        }
      }

      const blob = await stoppedBlob;

      release();

      return blob;
    },

    discard: () => {

      if (!stopped) {

        stopped = true;

        recorder.ondataavailable = null;

        recorder.onstop = null;

        recorder.onerror = null;

        if (recorder.state !== "inactive") {
          recorder.stop();
        }
      }

      release();
    },
  };
}