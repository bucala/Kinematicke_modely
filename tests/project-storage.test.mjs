import test from "node:test";
import assert from "node:assert/strict";
import "../project-storage.js";
const S = globalThis.KinmoProjectStorage;
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((a, b) => {
    resolve = a;
    reject = b;
  });
  return { promise, resolve, reject };
};
function fixture() {
  let local = "[]",
    fail = false,
    markerFail = false;
  const backups = [],
    commits = [];
  const store = S.create({
    readLocal: () => local,
    writeLocal: (text) => {
      if (fail) throw Error("quota");
      local = text;
    },
    writeMarker: (count) => {
      if (markerFail) throw Error("marker");
      local = JSON.stringify({ store: "indexeddb", count });
    },
    writeBackup: (text, journal) => {
      const wait = deferred();
      backups.push({ text, journal, wait });
      return wait.promise;
    },
    onCommit: (text, mode) => commits.push({ text, mode }),
  });
  return {
    store,
    backups,
    commits,
    get local() {
      return local;
    },
    set fail(v) {
      fail = v;
    },
    set markerFail(v) {
      markerFail = v;
    },
  };
}
const tick = () => new Promise((resolve) => setImmediate(resolve));
test("Synchronous local writes are confirmed immediately with an immutable queued backup", async () => {
  const f = fixture(),
    records = [{ id: "one" }],
    r = f.store.write(records, "one");
  records[0].id = "changed";
  assert.equal(r.pending, false);
  assert.equal(f.local, '[{"id":"one"}]');
  await tick();
  assert.equal(f.backups[0].text, f.local);
  f.backups[0].wait.resolve();
  await f.store.settled();
  assert.equal(await r.completion, true);
});
test("IndexedDB fallback stays pending until the actual transaction commit", async () => {
  const f = fixture();
  f.fail = true;
  const r = f.store.write([{ id: "one" }], "one");
  assert(r.pending);
  assert.equal(f.commits.length, 0);
  assert.equal(f.local, "[]");
  await tick();
  assert.equal(f.backups[0].journal.selectedId, "one");
  f.backups[0].wait.resolve();
  await r.completion;
  assert.equal(f.commits[0].mode, "indexeddb");
  assert(S.isMarker(f.local));
});
test("Failed fallback never confirms a save and restores the last durable view", async () => {
  const f = fixture();
  f.fail = true;
  const r = f.store.write([{ id: "one" }], "one");
  const rejected = assert.rejects(r.completion, /aborted/);
  await tick();
  f.backups[0].wait.reject(Error("aborted"));
  await rejected;
  assert.equal(f.commits.length, 0);
  assert.equal(f.store.read(), "[]");
  assert.equal(f.local, "[]");
});
test("Queued fallback writes keep record order and the latest selected project", async () => {
  const f = fixture();
  f.fail = true;
  const a = f.store.write([{ id: "a" }], "a"),
    b = f.store.write([{ id: "b" }, { id: "a" }], "b");
  await tick();
  assert.equal(f.backups.length, 1);
  f.backups[0].wait.resolve();
  await a.completion;
  await tick();
  assert.equal(f.local, "[]");
  assert.equal(f.store.read(), '[{"id":"b"},{"id":"a"}]');
  f.backups[1].wait.resolve();
  await b.completion;
  assert.equal(f.commits.at(-1).text, f.backups[1].text);
  assert.equal(f.backups[1].journal.selectedId, "b");
});
test("An older fallback cannot replace a newer successful local save or its backup", async () => {
  const f = fixture();
  f.fail = true;
  const a = f.store.write([{ id: "a" }], "a");
  f.fail = false;
  const b = f.store.write([{ id: "b" }], "b");
  await tick();
  f.backups[0].wait.resolve();
  await a.completion;
  await tick();
  assert.equal(f.store.read(), '[{"id":"b"}]');
  assert(!S.isMarker(f.local));
  f.backups[1].wait.resolve();
  await f.store.settled();
  assert.equal(await b.completion, true);
  assert.equal(f.commits.at(-1).mode, "local");
  assert.equal(f.backups.at(-1).text, f.local);
});
test("A rejected backup does not poison the next queued write", async () => {
  const f = fixture();
  f.fail = true;
  const a = f.store.write([{ id: "a" }], "a"),
    b = f.store.write([{ id: "b" }], "b"),
    rejected = assert.rejects(a.completion);
  await tick();
  f.backups[0].wait.reject(Error("failed"));
  await rejected;
  await tick();
  f.backups[1].wait.resolve();
  assert.equal(await b.completion, true);
  assert.equal(f.commits.at(-1).text, '[{"id":"b"}]');
});
test("Missing IndexedDB fails synchronously without staging unconfirmed records", () => {
  const s = S.create({
    readLocal: () => "[]",
    writeLocal: () => {
      throw Error("quota");
    },
    hasBackup: () => false,
    writeBackup: () => {},
    writeMarker: () => {},
  });
  assert.throws(() => s.write([{ id: "a" }], "a"), /quota/);
  assert.equal(s.read(), "[]");
});
test("Startup recovers a committed fallback when the tiny local marker could not be written", async () => {
  const f = fixture();
  f.fail = true;
  f.markerFail = true;
  const r = f.store.write([{ id: "a" }], "a");
  await tick();
  f.backups[0].wait.resolve();
  await r.completion;
  const restored = S.restore({
    localText: f.local,
    journal: f.backups[0].journal,
  });
  assert.equal(restored.source, "indexeddb");
  assert.equal(restored.selectedId, "a");
  assert.equal(restored.text, '[{"id":"a"}]');
});
test("Startup never overwrites newer local data with a conflicting fallback journal", () => {
  const local = '[{"id":"local"}]',
    other = '[{"id":"other-tab"}]',
    r = S.restore({
      localText: local,
      journal: {
        format: "KINMO-PROJECT-STORE",
        version: 1,
        text: other,
        previousLocal: "[]",
        fallback: true,
      },
    });
  assert.equal(r.source, "local");
  assert.equal(r.text, local);
  assert.equal(r.recoveryText, other);
});
test("Startup supports legacy IndexedDB and refuses corrupted data without a valid backup", () => {
  assert.equal(
    S.restore({
      localText: '{"store":"indexeddb","count":1}',
      legacyText: '[{"id":"legacy"}]',
    }).source,
    "indexeddb",
  );
  assert.equal(S.restore({ localText: null }).text, null);
  assert.throws(
    () => S.restore({ localText: "broken", journal: { text: "invalid" } }),
    /poškodený/,
  );
  assert.throws(
    () => S.restore({ localText: "[{}]", validate: () => false }),
    /poškodený/,
  );
});

test("A store changed by another tab is stale until the new text is adopted", () => {
  const f = fixture();
  f.store.write([{ id: "one" }], "one");
  assert.equal(f.store.stale(), false);
  f.markerFail = false;
  let local = JSON.stringify({ store: "indexeddb", count: 1, revision: "a" });
  const commits = [];
  const other = S.create({
    readLocal: () => local,
    writeLocal: (text) => { local = text; },
    writeMarker: () => {},
    writeBackup: () => Promise.resolve(),
    onCommit: (text, mode) => commits.push(mode),
    initialText: '[{"id":"one"}]',
    initialSource: "indexeddb",
  });
  assert.equal(other.stale(), false);
  local = JSON.stringify({ store: "indexeddb", count: 1, revision: "b" });
  assert.equal(other.stale(), true);
  other.adopt('[{"id":"two"}]', "indexeddb");
  assert.equal(other.stale(), false);
  assert.equal(other.read(), '[{"id":"two"}]');
  assert.deepEqual(commits, ["indexeddb"]);
});
