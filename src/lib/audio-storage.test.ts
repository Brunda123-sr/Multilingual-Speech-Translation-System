import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { audioReferenceBelongsToUser } from "./audio-storage";

describe("audio reference ownership", () => {
  test("only the matching demo identity can resolve a saved recording reference", () => {
    const ref = "user@example.com::recording-id";
    assert.equal(audioReferenceBelongsToUser("USER@example.com", ref), true);
    assert.equal(audioReferenceBelongsToUser("someone-else@example.com", ref), false);
    assert.equal(audioReferenceBelongsToUser("", ref), false);
  });
});