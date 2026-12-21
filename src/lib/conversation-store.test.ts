import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { appendCurrentTurn, upsertConversationTurn } from "./conversation-store";
import type { ConversationMessage } from "./types";

const turn = (id: string, timestamp: number): ConversationMessage => ({
  id,
  panel: "A",
  speakerName: "Demo user",
  avatar: "girl",
  originalText: "Hello",
  detectedLanguage: "en",
  targetLanguage: "te",
  translatedText: "హలో",
  timestamp,
  originalAudioRef: null,
  translatedAudioRef: null,
  source: "live",
});

describe("conversation turn persistence", () => {
  test("each completed turn is stored once in the same session", () => {
    const first = turn("turn-1", 10);
    const second = turn("turn-2", 20);
    const session = "session_10";
    let conversations = upsertConversationTurn([], "user@example.com", session, first);
    conversations = upsertConversationTurn(conversations, "user@example.com", session, second);
    conversations = upsertConversationTurn(conversations, "user@example.com", session, second);
    assert.equal(conversations.length, 1);
    assert.equal(conversations[0]?.messages.length, 2);
    assert.equal(conversations[0]?.messages[1]?.conversationId, session);
  });

  test("current conversation does not duplicate a repeated turn id", () => {
    const first = turn("turn-1", 10);
    const current = appendCurrentTurn([], "session_10", first);
    assert.equal(appendCurrentTurn(current, "session_10", first).length, 1);
  });
});