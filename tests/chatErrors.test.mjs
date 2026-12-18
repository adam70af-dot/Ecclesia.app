import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";

const ts = createRequire(import.meta.url)("typescript");
function loadModule(path, dependencies = {}) {
  const source = readFileSync(new URL(path, import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, {
    fileName: path,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText;
  const moduleObject = { exports: {} };
  vm.runInThisContext(`(function(require, module, exports) { ${compiled}\n})`)(
    (id) => {
      assert.ok(id in dependencies, `Unexpected dependency: ${id}`);
      return dependencies[id];
    },
    moduleObject,
    moduleObject.exports,
  );
  return moduleObject.exports;
}

const errorMessage = loadModule("../lib/errorMessage.ts");
const { getChatErrorMessage, getChatActionError, formatChatActionError } = loadModule(
  "../lib/chatErrors.ts",
  { "@/lib/errorMessage": errorMessage },
);
const translations = {
  "chat.error": "Action failed:",
  "chat.unknownError": "Unknown error",
  "chat.temporarilyUnavailable": "Chat is temporarily unavailable.",
  "chat.suspendedUntil": "Messaging paused until {date} (local time).",
  "chat.suspensionCheckFailed": "Could not check the pause end time.",
};
const t = (key) => translations[key] ?? key;
const unavailable = { message: "chat_temporarily_unavailable", code: "P0001" };

function clientWith(result) {
  const calls = [];
  return {
    calls,
    from(table) {
      calls.push(["from", table]);
      return {
        select(column) {
          calls.push(["select", column]);
          return {
            eq(column, value) {
              calls.push(["eq", column, value]);
              return { async maybeSingle() { return result; } };
            },
          };
        },
      };
    },
  };
}

test("shows the current user's suspension end in local time", async () => {
  const until = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const client = clientWith({ data: { suspended_until: until }, error: null });
  const actionError = await getChatActionError(unavailable, client, "my-user");
  const expectedDate = new Intl.DateTimeFormat("pl-PL", {
    dateStyle: "medium", timeStyle: "short",
  }).format(new Date(until));
  assert.equal(formatChatActionError(actionError, "pl-PL", t), `Messaging paused until ${expectedDate} (local time).`);
  assert.deepEqual(client.calls, [
    ["from", "chat_preferences"],
    ["select", "suspended_until"],
    ["eq", "user_id", "my-user"],
  ]);
});

test("formats the suspension message and date in each supported language", async () => {
  const until = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const client = clientWith({ data: { suspended_until: until }, error: null });
  const actionError = await getChatActionError(unavailable, client, "my-user");
  for (const language of ["pl", "en", "uk", "de", "es", "fr", "it", "pt", "ko", "csb", "ru", "ja"]) {
    const dictionary = JSON.parse(readFileSync(new URL(`../locales/${language}.json`, import.meta.url), "utf8"));
    const translate = (key) => dictionary.chat[key.slice("chat.".length)];
    const date = new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "short" }).format(new Date(until));
    assert.ok(dictionary.chat.suspendedUntil.includes("{date}"), language);
    assert.equal(
      formatChatActionError(actionError, language, translate),
      dictionary.chat.suspendedUntil.replace("{date}", date),
      language,
    );
  }
  assert.equal(client.calls.length, 3);
});

test("does not claim the user is suspended when their own suspension is absent or expired", async () => {
  for (const data of [
    null,
    { suspended_until: null },
    { suspended_until: new Date(Date.now() - 60_000).toISOString() },
  ]) {
    const client = clientWith({ data, error: null });
    const actionError = await getChatActionError(unavailable, client, "my-user");
    assert.equal(formatChatActionError(actionError, "en", t), "Chat is temporarily unavailable.");
  }
  assert.equal(getChatErrorMessage(unavailable, t), "Chat is temporarily unavailable.");
});

test("reports suspension lookup failures without exposing the original technical code", async () => {
  const client = clientWith({ data: null, error: { message: "Network error" } });
  const actionError = await getChatActionError(unavailable, client, "my-user");
  assert.equal(formatChatActionError(actionError, "en", t), "Chat is temporarily unavailable. Could not check the pause end time. Network error");
  const invalidDate = clientWith({ data: { suspended_until: "invalid" }, error: null });
  assert.equal(
    formatChatActionError(await getChatActionError(unavailable, invalidDate, "my-user"), "en", t),
    "Chat is temporarily unavailable. Could not check the pause end time.",
  );
});

test("preserves other errors without querying suspension status", async () => {
  const client = clientWith({ data: null, error: null });
  assert.equal(
    formatChatActionError(await getChatActionError({ message: "Another error", code: "XYZ" }, client, "my-user"), "en", t),
    "Action failed: Another error — XYZ",
  );
  assert.deepEqual(client.calls, []);
});

function createContextButtonHarness({ until, currentUser = "my-user" }) {
  const state = [];
  let hook = 0;
  let authListener;
  let getUserCalls = 0;
  let language = "EN";
  const polish = JSON.parse(readFileSync(new URL("../locales/pl.json", import.meta.url), "utf8")).chat;
  const react = {
    useState(initial) {
      const index = hook++;
      if (!(index in state)) state[index] = initial;
      return [state[index], (value) => {
        state[index] = typeof value === "function" ? value(state[index]) : value;
      }];
    },
    useEffect(effect, dependencies) {
      const index = hook++;
      const previous = state[index];
      if (!previous || dependencies.some((value, i) => value !== previous.dependencies[i])) {
        previous?.cleanup?.();
        state[index] = { dependencies, cleanup: effect() };
      }
    },
  };
  const preference = clientWith({ data: { suspended_until: until }, error: null });
  const supabase = {
    ...preference,
    auth: {
      async getUser() {
        getUserCalls += 1;
        const id = getUserCalls === 1 ? "my-user" : currentUser;
        return { data: { user: id ? { id } : null }, error: null };
      },
      onAuthStateChange(listener) {
        authListener = listener;
        return { data: { subscription: { unsubscribe() {} } } };
      },
    },
    async rpc() { return { data: null, error: unavailable }; },
  };
  const jsx = (type, props) => ({ type, props: props ?? {} });
  const { ChatContextButton } = loadModule("../components/ChatContextButton.tsx", {
    react,
    "react/jsx-runtime": { jsx, jsxs: jsx },
    "@/context/LanguageContext": { useLanguage: () => ({
      currentLanguage: language,
      t: (key) => language === "PL" && key.startsWith("chat.")
        ? (polish[key.slice(5)] ?? key)
        : t(key),
    }) },
    "@/lib/languages": { getLanguage: (code) => ({ htmlLang: code.toLowerCase() }) },
    "@/lib/chatErrors": { getChatErrorMessage, getChatActionError, formatChatActionError },
    "@/lib/supabase/client": { createClient: () => supabase },
  });
  return {
    render() {
      hook = 0;
      return ChatContextButton({ contextId: "context", contextType: "general_help" });
    },
    changeUser(id) {
      assert.ok(authListener);
      authListener("SIGNED_OUT", id ? { user: { id } } : null);
    },
    setLanguage(value) { language = value; },
    preferenceCalls: preference.calls,
  };
}

function find(node, predicate) {
  if (!node) return undefined;
  if (Array.isArray(node)) {
    for (const child of node) {
      const result = find(child, predicate);
      if (result) return result;
    }
    return undefined;
  }
  if (typeof node !== "object") return undefined;
  if (predicate(node)) return node;
  return find(node.props?.children, predicate);
}

test("a new conversation shows the sender's pause and clears it on logout", async () => {
  const until = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const app = createContextButtonHarness({ until });
  let tree = app.render();
  find(tree, (node) => node.type === "button").props.onClick();
  tree = app.render();
  find(tree, (node) => node.type === "textarea").props.onChange({ target: { value: "Hello" } });
  tree = app.render();
  await find(tree, (node) => node.type === "form").props.onSubmit({ preventDefault() {} });
  tree = app.render();
  assert.match(find(tree, (node) => node.props?.role === "alert").props.children, /^Messaging paused until /);
  assert.equal(find(tree, (node) => node.type === "textarea").props.value, "Hello");
  app.changeUser(null);
  tree = app.render();
  assert.equal(find(tree, (node) => node.props?.role === "alert"), undefined);
});

test("the visible suspension message and date change language without resending", async () => {
  const until = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const app = createContextButtonHarness({ until });
  let tree = app.render();
  find(tree, (node) => node.type === "button").props.onClick();
  tree = app.render();
  find(tree, (node) => node.type === "textarea").props.onChange({ target: { value: "Hello" } });
  tree = app.render();
  await find(tree, (node) => node.type === "form").props.onSubmit({ preventDefault() {} });
  tree = app.render();
  assert.match(find(tree, (node) => node.props?.role === "alert").props.children, /^Messaging paused until /);
  const calls = app.preferenceCalls.length;
  app.setLanguage("PL");
  tree = app.render();
  const message = find(tree, (node) => node.props?.role === "alert").props.children;
  const expectedDate = new Intl.DateTimeFormat("pl", { dateStyle: "medium", timeStyle: "short" }).format(new Date(until));
  assert.equal(message, `Wysyłanie wiadomości z Twojego konta zostało tymczasowo wstrzymane przez administratora do ${expectedDate} (czas lokalny).`);
  assert.equal(app.preferenceCalls.length, calls);
  assert.equal(find(tree, (node) => node.type === "textarea").props.value, "Hello");
});

test("a changed account does not receive another user's pause details", async () => {
  const until = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const app = createContextButtonHarness({ until, currentUser: "other-user" });
  let tree = app.render();
  find(tree, (node) => node.type === "button").props.onClick();
  tree = app.render();
  await find(tree, (node) => node.type === "form").props.onSubmit({ preventDefault() {} });
  tree = app.render();
  assert.equal(find(tree, (node) => node.props?.role === "alert").props.children, "Chat is temporarily unavailable.");
});
