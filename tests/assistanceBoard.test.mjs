import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";

const ts = createRequire(import.meta.url)("typescript");
const source = readFileSync(new URL("../components/AssistanceBoard.tsx", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
}).outputText;

const owner = "author";
const reader = "reader";
const listing = (id, userId, status) => ({
  id, user_id: userId, status, type: "offer", title: id, description: "Test",
  category: "Inne", city: "Test", contact_info: "Test", language_code: "PL",
  created_at: "2026-01-01T00:00:00Z",
});

function createHarness(initialUser = owner) {
  const rows = [
    listing("active", owner, "active"),
    listing("archived", owner, "archived"),
    { ...listing("other", reader, "active"), type: "need" },
  ];
  const initialItems = rows.filter((row) => row.status === "active").map(({ user_id, ...row }) => ({
    ...row, is_owner: user_id === initialUser, can_contact_owner: user_id !== initialUser,
  }));
  const state = [];
  let hook = 0;
  let session = initialUser;
  let onAuthChange;
  let updateError = null;
  const react = {
    use: () => {},
    useMemo: (fn) => fn(),
    useEffect: (fn) => { const i = hook++; if (!(i in state)) state[i] = fn(); },
    useRef: (initial) => { const i = hook++; return state[i] ?? (state[i] = { current: initial }); },
    useState: (initial) => {
      const i = hook++;
      if (!(i in state)) state[i] = initial;
      return [state[i], (value) => { state[i] = typeof value === "function" ? value(state[i]) : value; }];
    },
  };
  const jsx = (type, props) => ({ type, props: props ?? {} });
  const createClient = () => ({
    auth: {
      getUser: async () => ({ data: { user: session ? { id: session } : null }, error: null }),
      onAuthStateChange: (listener) => {
        onAuthChange = listener;
        return { data: { subscription: { unsubscribe() {} } } };
      },
    },
    from(table) {
      assert.equal(table, "help_items");
      const filters = [];
      let updates = null;
      let inserted = null;
      const query = {
        select() { return query; },
        order() { return query; },
        abortSignal() { return query; },
        eq(column, value) { filters.push([column, value]); return query; },
        update(value) { updates = value; return query; },
        insert(value) { inserted = value; return query; },
        async single() {
          if (!session || inserted.user_id !== session) {
            return { data: null, error: { message: "row-level security violation" } };
          }
          const row = { ...listing("new", session, "active"), ...inserted };
          rows.push(row);
          const safeRow = { ...row };
          delete safeRow.user_id;
          return { data: safeRow, error: null };
        },
        async maybeSingle() {
          if (updateError) return { data: null, error: { message: updateError } };
          const row = rows.find((item) =>
            item.user_id === session && filters.every(([key, value]) => item[key] === value));
          if (!row) return { data: null, error: null };
          Object.assign(row, updates);
          return { data: { id: row.id }, error: null };
        },
        then(resolve, reject) {
          const visible = rows.filter((item) =>
            (item.status !== "archived" || item.user_id === session) &&
            filters.every(([key, value]) => item[key] === value));
          return Promise.resolve({ data: visible.map((item) => ({ ...item })), error: null }).then(resolve, reject);
        },
      };
      return query;
    },
  });
  const mocks = {
    react,
    "react/jsx-runtime": { jsx, jsxs: jsx },
    "next/cache": { io: () => null },
    "@/lib/supabase/client": { createClient },
    "@/context/LanguageContext": { useLanguage: () => ({ currentLanguage: "PL", t: (key) => key }) },
    "@/lib/languages": { getLanguage: () => ({ htmlLang: "pl-PL" }) },
    "@/lib/contentLanguage": { isMissingLanguageCodeColumn: () => false, normalizeContentLanguage: (value) => value ?? "PL" },
    "@/lib/useVisiblePolling": { useVisiblePolling() {} },
  };
  for (const name of ["CollapsibleForm", "ContentTranslator", "LoginPrompt", "ChatContextButton"]) {
    mocks[`@/components/${name}`] = { [name]: name };
  }
  const cjsModule = { exports: {} };
  vm.runInNewContext(compiled, {
    module: cjsModule, exports: cjsModule.exports,
    require(id) { assert.ok(id in mocks, `Unexpected import: ${id}`); return mocks[id]; },
    window: { confirm: () => true }, Error, Intl, Date, Set, console,
  });
  return {
    rows,
    render() {
      hook = 0;
      return cjsModule.exports.AssistanceBoard({ initialItems, userId: initialUser, authError: null });
    },
    changeSession(userId) {
      session = userId;
      onAuthChange("SIGNED_OUT", userId ? { user: { id: userId } } : null);
    },
    changeSessionWithoutEvent(userId) { session = userId; },
    failUpdate(message) { updateError = message; },
  };
}

function findAll(node, predicate) {
  if (!node) return [];
  if (Array.isArray(node)) return node.flatMap((child) => findAll(child, predicate));
  if (typeof node !== "object") return [];
  return [...(predicate(node) ? [node] : []), ...findAll(node.props?.children, predicate)];
}

function button(tree, label) {
  return findAll(tree, (node) => node.type === "button" && node.props.children === label)[0];
}

const flush = () => new Promise((resolve) => setImmediate(resolve));

test("owner can archive a listing and find it with their other archived listings", async () => {
  const app = createHarness();
  let tree = app.render();
  assert.equal(findAll(tree, (node) => node.type === "article").length, 2);
  assert.equal(findAll(tree, (node) => node.type === "button" && node.props.children === "helpExchange.archiveAction").length, 1);
  button(tree, "helpExchange.myListings").props.onClick();
  await flush();
  tree = app.render();
  assert.equal(findAll(tree, (node) => node.type === "article").length, 2);
  assert.equal(findAll(tree, (node) => node.props?.children === "helpExchange.archivedStatus").length, 1);

  button(tree, "helpExchange.archiveAction").props.onClick();
  await flush();
  tree = app.render();
  assert.equal(app.rows.find((row) => row.id === "active").status, "archived");
  assert.equal(findAll(tree, (node) => node.props?.children === "helpExchange.archivedStatus").length, 2);
  assert.equal(button(tree, "helpExchange.archiveAction"), undefined);

  button(tree, "helpExchange.allTypes").props.onClick();
  await flush();
  tree = app.render();
  assert.equal(findAll(tree, (node) => node.type === "article").length, 1);
});

test("type buttons switch from the archive to the corresponding public listings", async () => {
  const app = createHarness();
  let tree = app.render();
  button(tree, "helpExchange.myListings").props.onClick();
  await flush();
  tree = app.render();
  assert.equal(button(tree, "helpExchange.myListings").props["aria-pressed"], true);
  button(tree, "helpExchange.needType").props.onClick();
  await flush();
  tree = app.render();
  assert.equal(button(tree, "helpExchange.needType").props["aria-pressed"], true);
  assert.equal(button(tree, "helpExchange.myListings").props["aria-pressed"], false);
  assert.deepEqual(findAll(tree, (node) => node.type === "ContentTranslator").map((node) => node.props.content.title), ["other"]);

  button(tree, "helpExchange.myListings").props.onClick();
  await flush();
  tree = app.render();
  assert.equal(findAll(tree, (node) => node.type === "article").length, 2);
  button(tree, "helpExchange.offerType").props.onClick();
  await flush();
  tree = app.render();
  assert.equal(button(tree, "helpExchange.offerType").props["aria-pressed"], true);
  assert.equal(button(tree, "helpExchange.myListings").props["aria-pressed"], false);
  assert.deepEqual(findAll(tree, (node) => node.type === "ContentTranslator").map((node) => node.props.content.title), ["active"]);

  button(tree, "helpExchange.allTypes").props.onClick();
  tree = app.render();
  assert.equal(findAll(tree, (node) => node.type === "article").length, 2);
});

test("switching views clears filters that may not apply to the other view", async () => {
  const app = createHarness();
  let tree = app.render();
  findAll(tree, (node) => node.props?.id === "assistance-search")[0]
    .props.onChange({ target: { value: "not found" } });
  tree = app.render();
  assert.equal(findAll(tree, (node) => node.type === "article").length, 0);
  button(tree, "helpExchange.myListings").props.onClick();
  await flush();
  tree = app.render();
  assert.equal(findAll(tree, (node) => node.type === "article").length, 2);
});

test("archiving from the public view removes the listing but preserves it in the archive", async () => {
  const app = createHarness();
  let tree = app.render();
  button(tree, "helpExchange.archiveAction").props.onClick();
  await flush();
  tree = app.render();
  assert.equal(findAll(tree, (node) => node.type === "article").length, 1);
  button(tree, "helpExchange.myListings").props.onClick();
  await flush();
  tree = app.render();
  assert.equal(findAll(tree, (node) => node.props?.children === "helpExchange.archivedStatus").length, 2);
});

test("publishing associates the listing with the signed-in author", async () => {
  const app = createHarness();
  let tree = app.render();
  for (const [id, value] of [
    ["assistance-title", " Test title "],
    ["assistance-description", "Description"],
    ["assistance-city", "City"],
    ["assistance-contact", "Contact"],
  ]) {
    findAll(tree, (node) => node.props?.id === id)[0].props.onChange({ target: { value } });
  }
  tree = app.render();
  await findAll(tree, (node) => node.type === "form")[0].props.onSubmit({ preventDefault() {} });
  tree = app.render();
  assert.equal(app.rows.find((row) => row.id === "new").user_id, owner);
  assert.equal(app.rows.find((row) => row.id === "new").title, "Test title");
  assert.equal(findAll(tree, (node) => node.type === "button" && node.props.children === "helpExchange.archiveAction").length, 2);
});

test("failed archive and changed session never remove another user's listing", async () => {
  const app = createHarness();
  let tree = app.render();
  app.failUpdate("Database error");
  button(tree, "helpExchange.archiveAction").props.onClick();
  await flush();
  tree = app.render();
  assert.equal(app.rows[0].status, "active");
  assert.ok(findAll(tree, (node) => node.props?.role === "alert").length);

  app.failUpdate(null);
  app.changeSessionWithoutEvent(reader);
  button(tree, "helpExchange.archiveAction").props.onClick();
  await flush();
  tree = app.render();
  assert.equal(app.rows[0].status, "active");
  assert.ok(findAll(tree, (node) => node.props?.role === "alert").length);
});

test("signing out clears private listings and hides management controls", async () => {
  const app = createHarness();
  let tree = app.render();
  button(tree, "helpExchange.myListings").props.onClick();
  await flush();
  tree = app.render();
  assert.equal(findAll(tree, (node) => node.type === "article").length, 2);
  app.changeSession(null);
  tree = app.render();
  assert.equal(findAll(tree, (node) => node.type === "article").length, 0);
  assert.equal(button(tree, "helpExchange.myListings"), undefined);
  assert.ok(findAll(tree, (node) => node.props?.role === "alert").length);
});
