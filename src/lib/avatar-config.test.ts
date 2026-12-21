import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { cloneAvatar, createDefaultAvatar, AVATAR_PRESETS } from "./avatar-config";

describe("speaker avatar configurations", () => {
  test("User A and User B have independent nested configuration", () => {
    const a = createDefaultAvatar("test-user", "A");
    const b = createDefaultAvatar("test-user", "B");
    a.skinTone = "deep";
    a.hair.color = "blonde";
    assert.equal(b.skinTone, "warm");
    assert.equal(b.hair.color, "black");
    assert.notEqual(a.id, b.id);
  });
  test("duplicate can be edited without changing its original", () => {
    const original = createDefaultAvatar("test-user");
    const copy = cloneAvatar(original);
    copy.clothing.color = "green";
    copy.accessories.push("headphones");
    assert.equal(original.clothing.color, "lavender");
    assert.deepEqual(original.accessories, []);
    assert.equal(copy.name, "My Avatar Copy");
  });
  test("all seven required presets preserve independent customizations", () => {
    assert.deepEqual(Object.keys(AVATAR_PRESETS).sort(), ["Casual", "Professional", "Student", "Traveler", "Minimal", "Traditional", "Stylized"].sort());
    const draft = createDefaultAvatar("test-user");
    draft.skinTone = "deep";
    assert.equal({ ...draft, ...AVATAR_PRESETS["Professional"] }.skinTone, "deep");
  });
});