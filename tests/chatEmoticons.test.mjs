import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";

const ts = createRequire(import.meta.url)("typescript");
const source = readFileSync(new URL("../lib/chatEmoticons.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ES2020 },
}).outputText;
const { displayChatEmoticons } = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`
);

test("displays common text emoticons without changing the original", () => {
  const original = "Cześć :) ;-) :D :( <3";
  assert.equal(displayChatEmoticons(original), "Cześć 🙂 😉 😄 🙁 ❤️");
  assert.equal(original, "Cześć :) ;-) :D :( <3");
});

test("leaves links, ordinary words and unsupported emoticons intact", () => {
  assert.equal(
    displayChatEmoticons("https://example.com/:D :Done ;) ;D :/"),
    "https://example.com/:D :Done 😉 ;D :/",
  );
});
