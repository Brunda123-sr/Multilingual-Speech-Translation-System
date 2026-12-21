import type { Conversation, ConversationMessage } from "./types";

export function attachConversationId(message: ConversationMessage, conversationId: string): ConversationMessage {
  return { ...message, conversationId };
}

export function upsertConversationTurn(
  conversations: Conversation[],
  userId: string,
  conversationId: string,
  message: ConversationMessage,
): Conversation[] {
  if (message.conversationId && message.conversationId !== conversationId) return conversations;
  const existing = conversations.find((item) => item.id === conversationId);
  if (existing?.messages.some((turn) => turn.id === message.id)) return conversations;

  const turn = attachConversationId(message, conversationId);
  const turns = [...(existing?.messages ?? []), turn].sort((a, b) => a.timestamp - b.timestamp);
  const first = turns[0];
  const last = turns[turns.length - 1];
  if (!first || !last) return conversations;

  const updated: Conversation = {
    id: conversationId,
    userId,
    title: `Conversation ${new Date(first.timestamp).toLocaleString()}`,
    startedAt: first.timestamp,
    endedAt: last.timestamp,
    messages: turns,
  };
  return existing
    ? conversations.map((item) => (item.id === conversationId ? updated : item))
    : [updated, ...conversations];
}

export function appendCurrentTurn(
  currentMessages: ConversationMessage[],
  conversationId: string,
  message: ConversationMessage,
): ConversationMessage[] {
  if (currentMessages.some((turn) => turn.id === message.id)) return currentMessages;
  return [...currentMessages, attachConversationId(message, conversationId)];
}