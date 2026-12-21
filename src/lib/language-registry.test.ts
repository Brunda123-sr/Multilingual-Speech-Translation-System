import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { isLanguageCode, LANGUAGE_CODES, LANGUAGES } from "./languages";

describe("supported language registry", () => {
  test("retains the 25 requested Indian languages and adds English", () => {
    assert.equal(LANGUAGE_CODES.length, 26);
    assert.equal(new Set(LANGUAGE_CODES).size, 26);
    assert.ok(isLanguageCode("en"));
    assert.equal(LANGUAGES.find((language) => language.code === "en")?.name, "English");
    for (const language of LANGUAGES) {
      assert.ok(language.displayLabel.includes(language.name));
      assert.ok(language.translationAvailable);
    }
    assert.equal(LANGUAGES.some((language) => language.code === "en" && language.locale === "en-US"), true);
  });
});