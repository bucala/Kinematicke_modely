/* Confirmed project writes. A localStorage write is synchronous; IndexedDB fallback completes only on transaction commit. */
(function (global) {
  "use strict";
  const marker = (text) =>
    typeof text === "string" && text.startsWith('{"store":"indexeddb"');
  function create({
    readLocal,
    writeLocal,
    writeBackup,
    writeMarker,
    hasBackup = () => true,
    onCommit = () => {},
    initialText = null,
    initialSource = "local",
  }) {
    let committed = initialText,
      source = initialSource,
      sequence = 0,
      confirmed = 0,
      staged = null,
      seenLocal = null,
      tail = Promise.resolve();
    const localNow = () => {
      try {
        return readLocal();
      } catch {
        return null;
      }
    };
    if (source === "indexeddb") seenLocal = localNow();
    const read = () => {
      if (staged) return staged.text;
      if (source === "indexeddb" && committed != null) return committed;
      const local = readLocal();
      return marker(local) ? committed : local;
    };
    const commit = (job, mode) => {
      if (job.sequence < confirmed) return;
      confirmed = job.sequence;
      committed = job.text;
      source = mode;
      if (staged?.sequence === job.sequence) staged = null;
      if (mode === "indexeddb") seenLocal = localNow();
      onCommit(job.text, mode);
    };
    // Another tab moved the store or wrote a newer backup: the text held here is old until adopt() gets the new one.
    const stale = () => {
      if (staged) return false;
      const local = localNow();
      return source === "indexeddb"
        ? local !== seenLocal
        : marker(local);
    };
    const adopt = (text, mode) => {
      committed = text;
      source = mode;
      seenLocal = localNow();
      onCommit(text, mode);
    };
    function write(records, selectedId) {
      const text = JSON.stringify(records),
        job = { text, sequence: ++sequence };
      let previousLocal;
      try {
        previousLocal = readLocal();
      } catch {
        previousLocal = null;
      }
      staged = job;
      let localError;
      try {
        writeLocal(text);
        commit(job, "local");
      } catch (error) {
        localError = error;
        if (!hasBackup()) {
          staged = null;
          throw error;
        }
      }
      const journal = {
        format: "KINMO-PROJECT-STORE",
        version: 1,
        text,
        previousLocal,
        selectedId: selectedId ?? null,
        fallback: !!localError,
      };
      // Every backup uses the same queue, including backups of successful local writes. An old fallback can never overwrite a later backup.
      const persisted = tail
        .catch(() => {})
        .then(() => writeBackup(text, journal));
      tail = persisted.catch(() => {});
      if (!localError)
        return { pending: false, completion: Promise.resolve(true) };
      const completion = persisted.then(
        () => {
          if (job.sequence === sequence) {
            try {
              writeMarker(records.length);
            } catch {
              /* The journal identifies the stale local snapshot even when the small marker cannot be written. */
            }
          }
          commit(job, "indexeddb");
          return true;
        },
        (error) => {
          if (staged?.sequence === job.sequence) staged = null;
          throw error;
        },
      );
      return { pending: true, completion };
    }
    return Object.freeze({ read, write, stale, adopt, settled: () => tail });
  }
  function restore({ localText, journal, legacyText, validate = () => true }) {
    const valid = (text) => {
      if (typeof text !== "string" || marker(text)) return false;
      try {
        return Array.isArray(JSON.parse(text)) && validate(text) !== false;
      } catch {
        return false;
      }
    };
    const localOK = valid(localText),
      journalOK =
        journal?.format === "KINMO-PROJECT-STORE" &&
        journal.version === 1 &&
        valid(journal.text),
      legacyOK = valid(legacyText);
    if (
      journalOK &&
      (marker(localText) ||
        !localOK ||
        (journal.fallback && localText === journal.previousLocal))
    )
      return {
        text: journal.text,
        source: "indexeddb",
        selectedId: journal.selectedId,
        recoveryText: null,
      };
    if (localOK)
      return {
        text: localText,
        source: "local",
        selectedId: null,
        recoveryText:
          journalOK && journal.fallback && journal.text !== localText
            ? journal.text
            : null,
      };
    if (legacyOK)
      return {
        text: legacyText,
        source: "indexeddb",
        selectedId: null,
        recoveryText: null,
      };
    if (localText == null && !journal && !legacyText)
      return {
        text: null,
        source: "local",
        selectedId: null,
        recoveryText: null,
      };
    throw new Error(
      "Projektové úložisko nie je dostupné alebo má poškodený obsah. Dáta sa neprepísali; aktuálny projekt môžete exportovať do .kinmo.",
    );
  }
  global.KinmoProjectStorage = Object.freeze({
    create,
    restore,
    isMarker: marker,
  });
})(globalThis);
