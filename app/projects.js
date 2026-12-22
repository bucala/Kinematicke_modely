/* Kinematika UI · Projekty, knižnica podzostáv a pomenované verzie.
   Klasický skript bez IIFE: zdieľa najvyššiu úroveň s ostatnými app/*.js a app.js, ktorý sa načíta posledný
   a definuje stav a konštanty. Súbor obsahuje iba deklarácie funkcií, pri načítaní nič nespúšťa. */
'use strict';
  function loadProject(project, imported = null, magicDraft = false) {
    state.handleMode='body';state.geometryEditId=null;state.overlapPicker=null;state.shapeDraft=null;renderShapeTools();state.coverPose=null;state.saveJob=null;
    if (state.magic && !magicDraft) { toast('Najskôr dokončite alebo zrušte Magic import.', true); return; }
    closeContextMenu();
    if(!magicDraft)automaticVersion();
    clearTimeout(autosaveTimer);
    state.measurements=[];state.measureRuntime=[];state.measureTime=0;state.lesson=null;if($('#lesson-panel'))$('#lesson-panel').hidden=true;
    state.project = K.copy(project); rememberStoredProject(); state.history = []; state.future = []; state.historySelections = []; state.futureSelections = [];
    state.motion = imported?.motion ?? K.driveRange(project).min; state.playing = false; state.saved = false; state.dirty = false; state.storageFailed = false;
    state.direction = (project.elements.find((e) => e.drive)?.driveSpeed ?? 1) < 0 ? -1 : 1;
    state.selected = projectSelection(project);
    state.selectedElementIds = state.selected ? [I.elementKey(state.selected)] : []; state.hoveredTargetId = null;
    state.traceRef = isDoubleDrawer() ? { elementId: 'bearing-1', point: 'a' } : defaultTraceReference();
    state.traceMode = isDoubleDrawer() ? 'bearings' : 'single'; state.traceSpace = 'world';
    state.slotGesture = 'free'; state.pendingJoint = null; state.dimensionPick = null; state.measure = null; state.tool = 'select'; state.analysis = false; state.inspectorTab = 'geometry'; state.view = null;
    state.inspectorOpen = false; updateInspectorVisibility();
    state.editPivot = null; state.diagnosticAnalysis = null;
    state.multiSelect=false;state.isolatedIds=null;state.motorCapacityCache=null;state.expandedAssemblies={};state.motorGuardStarted=false;state.motorGuardLastMotion=null;
    state.smartSnap = false; state.snapPreview = null; state.pendingSnap = null; state.snapTransaction = null; state.insertingType = null; state.placementPreview = null; state.placementMount = null; state.snapSuppressed = false; state.quickChecks = null; state.trial = null; state.trialBlock = null; state.planTime = 0; state.freedomCache = null; state.phasePick = null; state.pendingPlanDraft = null;
    state.mode = imported?.workspace?.mode || (project.kind === 'custom' ? 'edit' : 'simulate');
    if (imported?.workspace) applyPreferences(imported.workspace, true);
    $('#modal').close();
    recalculate(true); renderTree(); renderInspector(); updateHeader(); updateToolbar();
    if (!magicDraft) saveProject(true);
    if (!state.magic && !magicDraft) toast(`Projekt „${project.name}“ je pripravený.`);
  }

  function replaceProject(project, imported = null) {
    if(state.shapeDraft?.points.length){toast('Najskôr dokončite alebo zrušte kreslenie telesa.',true);return false;}
    if (state.gifExport) { toast('Najprv dokončite alebo zrušte GIF export.', true); return; }
    if (state.magic) { toast('Najskôr dokončite alebo zrušte Magic import.', true); return; }
    const token=state.projectTransition=(state.projectTransition||0)+1,originalId=state.project.id,snapshot=JSON.stringify(state.project);
    const proceed=ok=>{if(token!==state.projectTransition)return false;if(!ok&&state.storageConflict){storageConflictModal();return false;}if(state.project.id!==originalId||JSON.stringify(state.project)!==snapshot){toast('Projekt sa počas ukladania zmenil. Zopakujte otvorenie projektu.',true);return false;}if(ok){loadProject(project,imported);return true;}state.pendingProject=project;state.pendingImport=imported;modal('Nahradiť neuložený projekt?',`<p class="modal-description">Lokálne úložisko nie je dostupné. Aktuálny projekt najskôr exportujte, ak ho chcete zachovať.</p><div class="modal-actions"><button class="button button-secondary" data-action="export-kinmo">Exportovať aktuálny projekt</button><button class="button button-dark" data-action="confirm-replace">Nahradiť projekt</button></div>`);return false;};
    const saved=state.dirty||state.saveJob?.pending?saveProject(true):true;
    return saved?.then?saved.then(proceed):proceed(saved);
  }

  function readCollection(kind) {
    if (!Object.hasOwn(collectionKeys, kind)) throw new Error('Nepodporované lokálne úložisko.');
    let text;
    try { text = localStorage.getItem(collectionKeys[kind]); } catch { throw new Error('Lokálne úložisko knižnice a verzií nie je dostupné. Výber alebo verziu môžete exportovať samostatne.'); }
    return text ? W.normalizeCollection(text, kind) : [];
  }

  function writeCollection(kind, records) {
    if (!Object.hasOwn(collectionKeys, kind)) throw new Error('Nepodporované lokálne úložisko.');
    const text = W.serializeCollection(records, kind);
    try { localStorage.setItem(collectionKeys[kind], text); } catch { throw new Error('Záznam sa nepodarilo uložiť. Úložisko môže byť plné alebo zakázané. Exportujte ho do súboru; pôvodné záznamy zostali zachované.'); }
  }

  function collectionRecord(kind, id) {
    const record = readCollection(kind).find((r) => r.id === id);
    if (!record) throw new Error('Záznam už nie je v lokálnom úložisku.');
    return record;
  }

  function recordSaveModal(kind) {
    const assembly = kind === 'assembly', keys = [...state.selectedElementIds];
    if (assembly && (state.project.kind !== 'custom' || !keys.length)) { toast('Vyberte členy vo vlastnom modeli alebo vo voľnej kópii šablóny.', true); return; }
    modal(assembly ? 'Uložiť vlastnú podzostavu' : 'Uložiť pomenovanú verziu', `<p class="modal-description">${assembly ? 'Uložia sa celé vybrané členy, nesení potomkovia, vnútorné väzby, vlastné kóty a trajektórie. Skryté ukotvenia zostanú. Väzby a montáže na nevybrané telesá sa neprenesú. Ukladá sa návrhová geometria, nie okamžitá animovaná poloha.' : 'Snímka zachová natívny projekt, fyziku, vzhľad, režim a polohu pohonu. História Späť a dočasné náhľady sa neprenášajú; inteligentné prichytávanie sa neaktivuje.'}</p><form id="workbench-save-form" data-kind="${kind}" data-keys="${escape(JSON.stringify(keys))}"><label class="property-field"><span>${assembly ? 'Názov podzostavy' : 'Názov verzie'}</span><input class="text-field" name="name" maxlength="80" placeholder="${assembly ? 'Napríklad dvojramenný držiak' : 'Napríklad širšie čelo'}" required autofocus/></label><p class="section-description">Len tento prehliadač, bez synchronizácie. Limit ${W.collectionLimits[kind]} záznamov a 2 MB na kolekciu. Staršie záznamy sa nevymazávajú automaticky.</p><div class="modal-actions"><button type="button" class="button button-secondary" data-action="export-workbench-draft">Exportovať samostatne</button><button type="submit" class="button button-dark">Uložiť lokálne</button></div></form>`);
  }

  function draftRecord(form, data) {
    const kind = form.dataset.kind, name = String(data.get('name') || '');
    return kind === 'assembly' ? W.captureAssembly(state.project, JSON.parse(form.dataset.keys), name, state) : kind === 'revision' ? W.createRevision(state.project, name, { workspace: state, motion: state.motion }) : (() => { throw new Error('Nepodporovaný záznam.'); })();
  }

  function submitWorkbenchSave(form, data) {
    const kind = form.dataset.kind, record = draftRecord(form, data), records = readCollection(kind);
    writeCollection(kind, [record, ...records]);
    if (kind === 'assembly') assembliesModal(state.assemblyInsertPoint); else revisionsModal(state.revisionScope);
    toast(kind === 'assembly' ? 'Podzostava bola uložená do vlastnej knižnice.' : 'Pomenovaná verzia bola uložená.');
  }

  function exportCollection(kind, records = readCollection(kind), name = null) {
    const title = name || (kind === 'assembly' ? 'moja-kniznica' : 'verzie-projektov');
    const slug = title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 80) || 'kinmo';
    download(`${slug}.${kind === 'assembly' ? 'kinmolib' : 'kinmoversions'}`, W.serializeCollection(records, kind), 'application/json');
  }

  function importCollection(text, kind) {
    const records = W.mergeCollection(readCollection(kind), text, kind);
    writeCollection(kind, records);
    if (kind === 'assembly') assembliesModal(state.assemblyInsertPoint); else revisionsModal('all');
    toast('Záznamy boli pridané bez prepísania existujúcich položiek.');
  }

  function collectionErrorModal(kind, error) {
    modal(kind === 'assembly' ? 'Knižnica podzostáv' : 'Pomenované verzie', `<p class="modal-description">${escape(error.message)}</p><p class="section-description">Existujúce úložisko sa nemení. Aktuálny výber alebo verziu môžete exportovať bez lokálneho uloženia.</p><div class="modal-actions"><button class="button button-secondary" data-action="${kind === 'assembly' ? 'save-assembly' : 'save-revision'}">Pripraviť samostatný export</button><button class="button button-secondary" data-action="projects">Projekty</button></div>`);
  }

  function assembliesModal(at = null) {
    state.assemblyInsertPoint = at || state.assemblyInsertPoint || { x: state.view ? state.view.x + state.view.width / 2 : state.pointer.x, y: state.view ? state.view.y + state.view.height / 2 : state.pointer.y };
    let records;
    try { records = readCollection('assembly'); } catch (error) { collectionErrorModal('assembly', error); return; }
    modal('Zostavy', `${assemblyTabs('own')}<p class="modal-description">Vaše uložené podzostavy. Každé vloženie dostane nové identifikátory a nemení originál.</p><div class="collection-toolbar"><button class="button button-dark" data-action="save-assembly"${state.project.kind !== 'custom' || !state.selectedElementIds.length ? ' disabled' : ''}>Uložiť aktuálny výber</button><button class="button button-secondary" data-action="import-collection" data-kind="assembly">Importovať .kinmolib</button><button class="button button-secondary" data-action="export-collection" data-kind="assembly"${!records.length ? ' disabled' : ''}>Exportovať knižnicu</button></div><div class="collection-list">${records.length ? records.map((r) => `<article class="collection-card"><div><strong>${escape(r.name)}</strong><small>${r.file.project.elements.length} prvkov · ${r.file.project.connections.length} väzieb · ${escape(new Date(r.createdAt).toLocaleDateString('sk-SK'))}</small></div><div class="collection-actions"><button data-action="insert-library" data-id="${escape(r.id)}">Vložiť…</button><button data-action="open-library-project" data-id="${escape(r.id)}">Otvoriť kópiu</button><button data-action="export-record" data-kind="assembly" data-id="${escape(r.id)}">Exportovať</button><button data-action="delete-record" data-kind="assembly" data-id="${escape(r.id)}">Odstrániť…</button></div></article>`).join('') : '<p class="empty-projects">Knižnica je prázdna. Vyberte členy pomocou Shift/Ctrl + klik a uložte výber. Šablónu najskôr preveďte na voľnú kópiu.</p>'}</div>`, true);
  }

  function insertLibraryModal(id) {
    const record = collectionRecord('assembly', id), origin = state.assemblyInsertPoint || state.pointer;
    const driven = record.file.project.elements.some((e) => e.drive), canDrive = driven && state.project.kind === 'custom' && !state.project.elements.some((e) => e.drive);
    modal(`Vložiť: ${record.name}`, `<p class="modal-description">Bod X / Y je uložený referenčný začiatok podzostavy. Vonkajšie väzby doplňte po vložení. ${driven && !canDrive ? 'Model už má riadený vstup alebo chránený pohybový zákon. Pohon podzostavy bude pasívny.' : 'Vloženie tvorí jeden krok Späť.'}</p><form id="library-insert-form" data-id="${escape(id)}"><div class="settings-fields"><label class="property-field"><span>Vloženie X (mm)</span><input class="text-field" name="x" type="number" min="-5000" max="5000" step="any" value="${origin.x}" required/></label><label class="property-field"><span>Vloženie Y (mm)</span><input class="text-field" name="y" type="number" min="-5000" max="5000" step="any" value="${origin.y}" required/></label></div>${canDrive ? '<label class="check-row"><input type="checkbox" name="keep-drive" checked/><span>Zachovať jediný pohon podzostavy aj jeho rozsah</span></label>' : ''}<div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-modal">Zrušiť</button><button class="button button-dark" type="submit">Vložiť kópiu</button></div></form>`);
  }

  function submitLibraryInsert(form, data) {
    const record = collectionRecord('assembly', form.dataset.id), previous = new Set(state.project.elements.map((e) => e.id));
    const next = W.insertAssembly(state.project, record, { x: Number(data.get('x')), y: Number(data.get('y')) }, data.has('keep-drive'));
    const keys = next.elements.filter((e) => !previous.has(e.id) && e.visible).map((e) => I.elementKey(e.id));
    editCanvas(next, 'Samostatná podzostava bola vložená. Vonkajšie väzby môžete doplniť na plátne.', keys); $('#modal').close();
  }

  function revisionsModal(scope = 'current') {
    state.revisionScope = scope === 'all' ? 'all' : 'current';
    let all;
    try { all = readCollection('revision'); } catch (error) { collectionErrorModal('revision', error); return; }
    const records = all.filter((r) => state.revisionScope === 'all' || r.projectId === state.project.id);
    const automatic = readAutomaticVersions().filter((v) => v.project.id === state.project.id);
    modal('Verzie projektu', `<p class="modal-description">Pomenované verzie ukladáte vy, automatické zálohy vznikajú pred úpravami. Pred obnovením sa aktuálny stav vždy uloží.</p><div class="collection-toolbar"><button class="button button-dark" data-action="save-revision">Uložiť novú verziu</button><button class="button button-secondary" data-action="compare-revisions"${!records.length ? ' disabled' : ''}>Porovnať rozmery</button><button class="button button-secondary" data-action="import-collection" data-kind="revision">Importovať verzie</button><button class="button button-secondary" data-action="export-collection" data-kind="revision"${!all.length ? ' disabled' : ''}>Exportovať všetky</button></div><label class="property-field"><span>Zobraziť záznamy</span><select class="property-select" id="revision-scope"><option value="current"${state.revisionScope === 'current' ? ' selected' : ''}>Aktuálny projekt</option><option value="all"${state.revisionScope === 'all' ? ' selected' : ''}>Všetky projekty</option></select></label><div class="collection-list">${records.length ? records.map((r) => `<article class="collection-card"><div><strong>${escape(r.name)}</strong><small>${escape(r.file.project.name)} · ${escape(new Date(r.createdAt).toLocaleString('sk-SK'))}</small></div><div class="collection-actions"><button data-action="restore-revision" data-id="${escape(r.id)}">Obnoviť…</button><button data-action="export-record" data-kind="revision" data-id="${escape(r.id)}">Exportovať</button><button data-action="delete-record" data-kind="revision" data-id="${escape(r.id)}">Odstrániť…</button></div></article>`).join('') : '<p class="empty-projects">Zatiaľ tu nie je uložená pomenovaná verzia.</p>'}</div><p class="section-description">Limit ${W.collectionLimits.revision} verzií a 2 MB spolu. Obnovenie potrebuje miesto pre zálohu aktuálneho stavu; plné alebo nedostupné úložisko obnovenie zastaví.</p><h3 class="projects-section-title">Automatické zálohy · ${automatic.length} / 12</h3><div class="collection-list">${automatic.map((v) => `<article class="collection-card"><div><strong>${escape(new Date(v.time).toLocaleString('sk-SK', { timeZone: 'Europe/Bratislava' }))}</strong><small>${v.project.elements.length} prvkov</small></div><div class="collection-actions"><button data-action="automatic-review" data-id="${escape(v.id)}">Porovnať / obnoviť</button></div></article>`).join('') || '<p class="empty-projects">Zatiaľ bez automatickej zálohy.</p>'}</div><div class="modal-actions"><button class="button button-secondary" data-action="projects">Späť na projekty</button></div>`, true);
  }

  function restoreRevisionModal(id) {
    const record = collectionRecord('revision', id);
    state.pendingRevisionId = id;
    modal('Obnoviť pomenovanú verziu?', `<p class="modal-description">Obnovíte „${escape(record.name)}“ projektu „${escape(record.file.project.name)}“. Aktuálny stav najskôr uložíme ako verziu „Pred obnovením…“. Ak sa záloha nepodarí, projekt sa nezmení. História Späť sa po obnovení začne nanovo a Vlastnosti zostanú skryté.</p><div class="modal-actions"><button class="button button-secondary" data-action="close-modal">Zrušiť</button><button class="button button-dark" data-action="confirm-revision-restore">Zálohovať a obnoviť</button></div>`);
  }

  function confirmRevisionRestore() {
    const records = readCollection('revision'), record = records.find((r) => r.id === state.pendingRevisionId);
    if (!record) throw new Error('Verzia už nie je dostupná.');
    const backup = W.createRevision(state.project, `Pred obnovením ${record.name} · ${new Date().toLocaleString('sk-SK')}`.slice(0, 80), { workspace: state, motion: state.motion });
    writeCollection('revision', [backup, ...records]);
    const restored = W.restoreRevision(record);
    state.pendingRevisionId = null;
    replaceProject(restored.project, restored);
  }

  function comparisonModal() {
    const records = readCollection('revision').filter((r) => state.revisionScope === 'all' || r.projectId === state.project.id);
    if (!records.length) { toast('Najskôr uložte aspoň jednu pomenovanú verziu.', true); return; }
    const options = (selected) => `<option value="current"${selected === 'current' ? ' selected' : ''}>Aktuálny stav</option>${records.map((r) => `<option value="${escape(r.id)}"${selected === r.id ? ' selected' : ''}>${escape(r.name)} · ${escape(r.file.project.name)}</option>`).join('')}`;
    modal('Porovnať návrhové rozmery', `<p class="modal-description">Porovnávajú sa návrhové polohy, rozmery členov, uložené kóty, parametre a dorazy. Nie okamžité animované polohy, sila ani výrobná vhodnosť. Rovnaké identifikátory označujú rovnaké členy; nezávislé kópie sa zobrazia ako pridané alebo odstránené.</p><form id="revision-compare-form"><div class="settings-fields"><label class="property-field"><span>Predtým</span><select class="property-select" name="before">${options(records[0].id)}</select></label><label class="property-field"><span>Potom</span><select class="property-select" name="after">${options('current')}</select></label></div><label class="check-row"><input type="checkbox" name="changes-only" checked/><span>Iba zmenené rozmery</span></label><div class="modal-actions"><button class="button button-dark" type="submit">Porovnať</button></div></form><div id="revision-comparison" aria-live="polite"></div>`, true);
  }

  function submitRevisionComparison(data) {
    const records = readCollection('revision');
    const project = (key) => {
      if (key === 'current') return state.project;
      const record = records.find((r) => r.id === key);
      if (!record) throw new Error('Zvolená verzia už nie je dostupná.');
      return record.file.project;
    };
    const rows = W.compareDimensions(project(String(data.get('before'))), project(String(data.get('after')))).filter((r) => !data.has('changes-only') || r.status !== 'same');
    $('#revision-comparison').innerHTML = rows.length ? `<div class="comparison-scroll"><table class="comparison-table"><thead><tr><th>Rozmer</th><th>Predtým</th><th>Potom</th><th>Rozdiel</th><th>Stav</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${escape(r.label)}</td><td>${fmt(r.before, 3)} ${escape(r.unit)}</td><td>${fmt(r.after, 3)} ${escape(r.unit)}</td><td>${r.delta == null ? '—' : `${r.delta > 0 ? '+' : ''}${fmt(r.delta, 3)} ${escape(r.unit)}`}</td><td>${({ same: 'Bez zmeny', changed: 'Zmenené', added: 'Pridané', removed: 'Odstránené' })[r.status]}</td></tr>`).join('')}</tbody></table></div>` : '<p class="section-description">Zvolené návrhové rozmery sa nezmenili.</p>';
  }

  function deleteRecordModal(kind, id) {
    const record = collectionRecord(kind, id);
    state.pendingCollectionDelete = { kind, id };
    modal('Odstrániť lokálny záznam?', `<p class="modal-description">Odstránite „${escape(record.name)}“. Otvorený projekt a ostatné záznamy sa nezmenia. Vymazanie knižnice alebo verzie nemá krok Späť; najskôr si môžete uložiť súbor.</p><div class="modal-actions"><button class="button button-secondary" data-action="export-record" data-kind="${kind}" data-id="${escape(id)}">Exportovať záznam</button><button class="button button-secondary" data-action="close-modal">Zrušiť</button><button class="button button-dark" data-action="confirm-record-delete">Odstrániť iba tento záznam</button></div>`);
  }

  function confirmRecordDelete() {
    const pending = state.pendingCollectionDelete;
    if (!pending) return;
    collectionRecord(pending.kind, pending.id);
    writeCollection(pending.kind, readCollection(pending.kind).filter((r) => r.id !== pending.id));
    state.pendingCollectionDelete = null;
    if (pending.kind === 'assembly') assembliesModal(state.assemblyInsertPoint); else revisionsModal(state.revisionScope);
    toast('Zvolený lokálny záznam bol odstránený.');
  }

  // Project records stay in localStorage while they fit, and every save is also copied to IndexedDB. When the
  // browser's localStorage quota (about 5 MB) is full, IndexedDB holds the records and localStorage keeps a small
  // marker; the start-up restores the last project from there (restoreProjectsFromDatabase).
  function projectDatabase() {
    if (!globalThis.indexedDB) return Promise.resolve(null);
    return globalThis.kinmoProjectDatabase ||= new Promise((resolve) => {
      let request;
      try { request = globalThis.indexedDB.open('kinematika-projects-v1', 1); } catch { resolve(null); return; }
      request.onupgradeneeded = () => request.result.createObjectStore('records');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    });
  }
  async function projectDatabaseValue(key, value) {
    const database = await projectDatabase();
    if (!database) throw new Error('IndexedDB nie je dostupná.');
    return new Promise((resolve, reject) => {
      const transaction = database.transaction('records', value === undefined ? 'readonly' : 'readwrite'), records = transaction.objectStore('records');
      const request = value === undefined ? records.get(key) : records.put(value, key);
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = transaction.onabort = () => reject(transaction.error || new Error('IndexedDB zápis zlyhal.'));
    });
  }
  function projectStore() {
    return globalThis.kinmoSaveStore ||= globalThis.KinmoProjectStorage.create({
      readLocal:()=>localStorage.getItem(storageKey),writeLocal:text=>localStorage.setItem(storageKey,text),
      hasBackup:()=>!!globalThis.indexedDB,writeBackup:projectDatabaseCommit,
      // The revision makes every backup-only save visible to other tabs, even when the project count stays the same.
      writeMarker:count=>localStorage.setItem(storageKey,JSON.stringify({store:'indexeddb',count,revision:K.uid()})),
      initialText:globalThis.kinmoProjectText||null,initialSource:globalThis.kinmoUsingDB?'indexeddb':'local',
      onCommit:(text,mode)=>{globalThis.kinmoProjectText=text;globalThis.kinmoUsingDB=mode==='indexeddb';},
    });
  }
  async function projectDatabaseCommit(text,journal) {
    const database=await projectDatabase();if(!database)throw new Error('IndexedDB nie je dostupná.');
    return new Promise((resolve,reject)=>{const transaction=database.transaction('records','readwrite'),records=transaction.objectStore('records');records.put(text,storageKey);records.put(journal,storageKey+'.commit');transaction.oncomplete=()=>resolve();transaction.onerror=transaction.onabort=()=>reject(transaction.error||new Error('IndexedDB zápis zlyhal.'));});
  }
  function projectRecordsText() {
    if(globalThis.kinmoSaveStore)return globalThis.kinmoSaveStore.read();
    const text=localStorage.getItem(storageKey);if(!globalThis.KinmoProjectStorage.isMarker(text))return text;
    if(typeof globalThis.kinmoProjectText!=='string')throw new Error('Projekty sa ešte načítavajú z IndexedDB. Skúste to o chvíľu znova.');return globalThis.kinmoProjectText;
  }
  function storeProjectRecords(records,selectedId=state.project.id) {
    if(globalThis.kinmoRecoveryText)throw new Error('Najskôr zachovajte nájdenú zálohu projektov.');
    return projectStore().write(records,selectedId);
  }
  // The same project may be open in two tabs. The record as last loaded or saved here is remembered, so a save can tell
  // that another tab has stored something newer and never overwrites it silently.
  function storedProjectText(id) {
    try { const record = JSON.parse(projectRecordsText() || '[]').find((p) => p?.id === id); return record ? JSON.stringify(record) : null; }
    catch { return null; }
  }
  function rememberStoredProject(id = state.project.id, text = storedProjectText(id)) {
    state.storedBase = { id, text }; state.storageConflict = false; state.conflictShown = false;
  }
  function projectChangedElsewhere() {
    const base = state.storedBase, id = state.project.id;
    if (!base || base.id !== id) { rememberStoredProject(id); return false; }
    const stored = storedProjectText(id);
    return stored !== null && stored !== base.text && stored !== JSON.stringify(K.validateProject(state.project));
  }
  // Projects kept only in IndexedDB cannot be read synchronously; a newer copy from another tab is fetched first.
  async function refreshProjectStore() {
    const local = localStorage.getItem(storageKey);
    if (!globalThis.KinmoProjectStorage.isMarker(local)) projectStore().adopt(local, 'local');
    else {
      const text = await projectDatabaseValue(storageKey);
      if (typeof text !== 'string') throw new Error('Projekty zmenila iná karta a nedajú sa načítať. Aktuálny projekt exportujte do .kinmo.');
      projectStore().adopt(text, 'indexeddb');
    }
  }
  function storageConflictModal() {
    if (state.drag || $('#modal').open) return;
    state.conflictShown = true;
    modal('Projekt sa zmenil v inej karte', `<p class="modal-description">„${escape(state.project.name)}“ má v úložisku novšiu verziu z inej karty alebo okna. Nič sa neprepísalo.</p><div class="modal-actions"><button class="button button-secondary" data-action="conflict-overwrite">Prepísať mojou verziou</button><button class="button button-secondary" data-action="conflict-open">Otvoriť novšiu verziu</button><button class="button button-dark" data-action="conflict-copy">Uložiť moju ako kópiu</button></div>`);
  }
  function resolveStorageConflict(choice) {
    try {
      const id = state.project.id;
      if (choice === 'open') {
        const record = readProjects().find((p) => p.id === id);
        if (!record) throw new Error('Novšia verzia už nie je uložená.');
        state.storageConflict = false; state.dirty = false; loadProject(record, null, true); state.saved = true; updateHeader(); return true;
      }
      if (choice === 'copy') {
        const ids = new Set(readProjects().map((p) => p.id));
        while (ids.has(state.project.id)) state.project.id = K.uid();
        state.project.name = `${state.project.name.slice(0, 80)} · kópia`;
      }
      rememberStoredProject(); $('#modal').close(); renderTree();
      return saveProject();
    } catch (error) { toast(error.message, true); return false; }
  }
  // Another tab saved something: an unchanged project follows it, a changed one is only marked as conflicting.
  async function onProjectStorageEvent(event) {
    if (event.key !== storageKey || state.storageLoading || state.magic || state.gifExport) return;
    try {
      if (projectStore().stale()) await refreshProjectStore();
      if (state.saveJob?.pending || !projectChangedElsewhere()) return;
      if (state.dirty || state.drag || state.shapeDraft || $('#modal').open) { state.storageConflict = true; updateHeader(); return; }
      const record = readProjects().find((p) => p.id === state.project.id), view = state.view;
      loadProject(record, { motion: K.clamp(state.motion, K.driveRange(record).min, K.driveRange(record).max), workspace: { ...X.preferences(state), mode: state.mode } }, true);
      state.saved = true; if (view) state.view = view;
      renderScene(); updateHeader(); toast('Načítala sa novšia verzia z inej karty.');
    } catch (error) { toast(error.message, true); }
  }
  function finishProjectStorage(receipt,onSuccess,onFailure) {
    if(!receipt.pending)return onSuccess();
    state.storagePending=(state.storagePending||0)+1;updateHeader();
    return receipt.completion.then(onSuccess,error=>{if(onFailure)return onFailure(error);toast(error.message||'Projekt sa nepodarilo uložiť. Exportujte ho do .kinmo.',true);return false;}).finally(()=>{state.storagePending--;updateHeader();});
  }
  async function restoreProjectsFromDatabase() {
    const originalId=state.project.id;
    try{
      let localText;try{localText=localStorage.getItem(storageKey);}catch{localText=null;}
      const [journal,legacyText]=await Promise.all([projectDatabaseValue(storageKey+'.commit').catch(()=>undefined),projectDatabaseValue(storageKey).catch(()=>undefined)]);
      const restored=globalThis.KinmoProjectStorage.restore({localText,journal,legacyText,validate:text=>{const records=JSON.parse(text);if(records.length>20)throw new Error();const ids=new Set();for(const raw of records){const p=K.validateProject(raw);if(!raw.id||p.id!==raw.id||ids.has(p.id))throw new Error();ids.add(p.id);}return true;}});
      globalThis.kinmoProjectText=restored.text;globalThis.kinmoUsingDB=restored.source==='indexeddb';globalThis.kinmoRecoveryText=restored.recoveryText;
      if(restored.source==='indexeddb'&&restored.text&&state.project.id===originalId&&!state.dirty&&!state.magic){let latest=restored.selectedId;try{latest ||= localStorage.getItem(lastKey);}catch{}const record=JSON.parse(restored.text).find(p=>p.id===latest);if(record){loadProject(K.validateProject(record),null,true);state.saved=true;state.dirty=false;}}
      if(restored.recoveryText)toast('Našla sa ďalšia záloha projektov. Pred ukladaním ju zachovajte.',true);
    }catch(error){state.storageFailed=true;toast(error.message,true);}
    finally{state.storageLoading=false;rememberStoredProject();updateHeader();}
  }

  function readProjects() {
    try {
      const records = JSON.parse(projectRecordsText() || '[]');
      if (!Array.isArray(records) || records.length > 20) throw new Error();
      const ids = new Set();
      return records.map((record) => {
        const p = K.validateProject(record);
        if (!record?.id || p.id !== record.id || ids.has(p.id)) throw new Error();
        ids.add(p.id); return p;
      });
    } catch { throw new Error('Projektové úložisko nie je dostupné alebo má poškodený obsah. Dáta sa neprepísali; aktuálny projekt môžete exportovať do .kinmo.'); }
  }

  function duplicateProject(id = state.project.id, prepared = false) {
    if (state.magic || state.gifExport) return;
    if (projectStore().stale()) return refreshProjectStore().then(() => duplicateProject(id, prepared), (error) => { toast(error.message, true); });
    if (projectChangedElsewhere()) { state.storageConflict = true; updateHeader(); $('#modal').close(); storageConflictModal(); return; }
    try {
      const records = readProjects(), source = prepared ? (prepared==='panel-cover'?PC.create():DD.create()) : id === state.project.id ? state.project : records.find((p) => p.id === id);
      if (!source) throw new Error('Projekt na duplikovanie už nie je uložený.');
      const copy = K.copy(K.validateProject(source)), ids = new Set([state.project.id, ...records.map((p) => p.id)]);
      for (let attempt = 0; attempt < 64 && ids.has(copy.id); attempt++) copy.id = K.uid();
      if (ids.has(copy.id)) throw new Error('Nepodarilo sa vytvoriť samostatný identifikátor kópie.');
      const base = source.name.slice(0, 80), names = new Set(records.map((p) => p.name));
      copy.name = `${base} · kópia`;
      for (let n = 2; names.has(copy.name); n++) copy.name = `${base} · kópia ${n}`;
      const preserveCurrent = state.dirty || state.saved || state.project.elements.length;
      const next = [copy, ...(preserveCurrent ? [K.copy(K.validateProject(state.project))] : []), ...records.filter((p) => !preserveCurrent || p.id !== state.project.id)];
      if (next.length > 20) throw new Error('Úložisko obsahuje 20 projektov. Najskôr vymažte nepotrebný projekt. Duplikovanie nevymaže pôvodný ani staršie projekty.');
      const receipt=storeProjectRecords(next,copy.id);
      const openedId=state.project.id,openedSnapshot=JSON.stringify(state.project);
      return finishProjectStorage(receipt,()=>{
      if(state.project.id!==openedId||JSON.stringify(state.project)!==openedSnapshot){toast('Kópia je uložená. Aktuálny projekt sa medzičasom zmenil a zostáva otvorený.');return true;}
      clearTimeout(autosaveTimer);
      loadProject(copy, { motion: id === state.project.id && !prepared ? state.motion : K.driveRange(copy).min, workspace: { ...X.preferences(state), mode: state.mode } }, true);
      state.saved = true; state.dirty = false; state.storageFailed = false;
      try { localStorage.setItem(lastKey, copy.id); } catch { /* The copy and original are already safely stored. */ }
      updateHeader(); toast(`Samostatná kópia „${copy.name}“ bola vytvorená a otvorená.`);return true;});
    } catch (error) { toast(error.message, true); }
  }

  function deleteProjectModal(id) {
    try {
      const project = readProjects().find((p) => p.id === id);
      if (!project) throw new Error('Tento uložený projekt už neexistuje. Šablóny nemožno vymazať.');
      state.pendingProjectDelete = id;
      modal('Vymazať uložený projekt?', `<p class="modal-description">Vymaže sa iba „${escape(project.name)}“ z tohto prehliadača. ${id === state.project.id ? 'Aktuálny projekt sa zavrie a otvorí sa čistý pracovný priestor. ' : ''}Šablóny, ostatné projekty, podzostavy a pomenované verzie zostanú. Odstránenie nemožno vrátiť cez Späť; projekt si môžete najskôr exportovať.</p><div class="modal-actions"><button class="button button-secondary" data-action="projects">Zrušiť</button><button class="button button-dark" data-action="confirm-project-delete">Vymazať tento projekt</button></div>`);
    } catch (error) { toast(error.message, true); }
  }

  function confirmProjectDelete() {
    const id = state.pendingProjectDelete;
    if (!id || state.magic || state.gifExport) return;
    if (projectStore().stale()) return refreshProjectStore().then(confirmProjectDelete, (error) => { toast(error.message, true); });
    try {
      const records = readProjects();
      if (!records.some((p) => p.id === id)) throw new Error('Projekt už nie je uložený. Nič sa nevymazalo.');
      const openedId=state.project.id,openedSnapshot=JSON.stringify(state.project),receipt=storeProjectRecords(records.filter((p) => p.id !== id),id===state.project.id?null:state.project.id);
      return finishProjectStorage(receipt,()=>{
      if(id===state.project.id&&(state.project.id!==openedId||JSON.stringify(state.project)!==openedSnapshot)){state.saved=false;state.dirty=true;state.pendingProjectDelete=null;updateHeader();toast('Uložená verzia bola vymazaná. Nové zmeny zostali otvorené v editore.');return true;}
      if (id === state.project.id) {
        clearTimeout(autosaveTimer); loadProject(K.preset('custom'), null, true);
        state.saved = false; state.dirty = false; updateHeader();
      }
      try { if (localStorage.getItem(lastKey) === id) localStorage.removeItem(lastKey); } catch { /* Loading ignores a missing project. */ }
      state.pendingProjectDelete = null; projectsModal(); toast('Vymazal sa iba potvrdený projekt.');return true;});
    } catch (error) { toast(error.message, true); }
  }

  function projectsModal() {
    state.pendingProjectDelete = null; state.pendingImpact = null; state.referenceDraft = null;
    let projects = [], storageError = '';
    try { projects = readProjects(); } catch (error) { storageError = error.message; }
    const saved = projects.map((p) => `<div class="project-catalog-row"><button class="saved-project" data-action="load-saved" data-id="${escape(p.id)}"><span class="saved-project-icon">${icon('mechanism', 22)}</span><span><strong>${escape(p.name)}</strong><small>${p.elements.length} prvkov · ${p.id === state.project.id ? 'Aktuálny projekt · ' : ''}${p.kind === DD.KIND ? 'Dvojkulisový projekt · odhad' : p.kind === 'drawer' ? 'Výsuv a kulisa' : '2D mechanizmus'}</small></span>${icon('arrow', 16)}</button><div class="project-row-actions">${ib('copy', 'duplicate-project', `Duplikovať ${p.name}`, false, `data-id="${escape(p.id)}"`)}${ib('trash', 'delete-project', `Vymazať ${p.name}`, false, `data-id="${escape(p.id)}"`)}</div></div>`).join('');
    const current = state.project;
    modal('Projekty', `<div class="current-project-card"><span class="saved-project-icon">${icon('mechanism', 22)}</span><span><small>Aktuálny projekt</small><strong data-i18n-user>${escape(current.name)}</strong></span><div class="project-row-actions">${ib('pencil', 'rename', 'Premenovať aktuálny projekt')}${ib('copy', 'duplicate-project', 'Duplikovať aktuálny projekt')}<button class="button button-secondary" data-action="revisions">${icon('layers', 16)}Verzie</button></div></div>
      <div class="collection-toolbar"><button class="button button-dark" data-action="load-template" data-kind="custom">${icon('plus', 16)}Nový prázdny projekt</button><button class="button button-secondary" data-action="import">${icon('folder', 16)}Otvoriť súbor</button><button class="button button-secondary magic-import-button" data-action="magic-import" aria-controls="magic-wizard" aria-expanded="false">${icon('import', 16)}Magic import</button></div>
      ${globalThis.kinmoRecoveryText?'<button class="button button-secondary" data-action="project-recovery">Zachovať nájdenú zálohu</button>':''}<h3 class="projects-section-title">Šablóny</h3>${templateCards(['drawer', 'fourbar', 'crank'])}
      <div class="project-catalog-row"><button class="saved-project" data-action="load-double-drawer"><span class="saved-project-icon">${icon('folder', 22)}</span><span><strong>${escape(DD.NAME)}</strong><small>Dve kulisy · odhadové rozmery</small></span>${icon('arrow', 16)}</button>${ib('copy', 'duplicate-prepared', 'Duplikovať pripravený projekt')}${ib('info', 'project-info', 'Zobraziť náčrt a predpoklady projektu')}</div>
      <div class="project-catalog-row"><button class="saved-project" data-action="load-panel-cover"><span class="saved-project-icon">${icon('panel',22)}</span><span><strong>${escape(PC.NAME)}</strong><small>Posuv a preklopenie 180° · odhadové rozmery</small></span>${icon('arrow',16)}</button>${ib('copy','duplicate-panel-cover','Duplikovať kryt displeja')}${ib('info','panel-cover-info','Predpoklady krytu displeja')}</div>
      <a class="button button-secondary" href="./projects/Zakrytovanie-displeja-posuv-a-otocenie.kinmo" download="Zakrytovanie-displeja-posuv-a-otocenie.kinmo">${icon('import',16)}<span>Stiahnuť kryt s pohyblivou kulisou (.kinmo)</span></a>
      <h3 class="projects-section-title">Uložené · ${projects.length} / 20</h3><div class="projects-list">${storageError ? `<p class="magic-error" role="alert">${escape(storageError)}</p>` : saved || '<div class="empty-projects">Zatiaľ nemáte uložené projekty.</div>'}</div>`, true);
  }

  // Prepared kits and the user's own sub-assemblies are one "Zostavy" place with two tabs.
  function assemblyTabs(active) {
    return `<div class="segmented modal-tabs" role="tablist" aria-label="Zostavy"><button role="tab" data-action="mechanism-kit" aria-selected="${active === 'kit'}" class="${active === 'kit' ? 'is-active' : ''}">Pripravené</button><button role="tab" data-action="assemblies" aria-selected="${active === 'own'}" class="${active === 'own' ? 'is-active' : ''}">Vlastné</button></div>`;
  }

  function projectInfoModal() {
    if(isPanelCover()){panelCoverInfoModal();return;}
    const p = isDoubleDrawer() ? state.project.parameters : DD.defaults;
    modal(DD.NAME, `<p class="modal-description">Odhadová kinematická rekonštrukcia trojpolohového náčrtu. Geometria je vzájomne kompatibilná, nie zmeraná z obrázka.</p><div class="project-assumption-warning">${icon('warning', 20)}<p><strong>Nie je to výrobný výkres.</strong> Nákres nemá kóty. Korpus ${fmt(p.frameLength)} mm, zdvih ${fmt(p.travelMax - p.travelMin)} mm, rameno ${fmt(p.armLength)} mm a čelo ${fmt(p.panelLength)} mm sú odhady.</p></div><div class="project-info-grid"><section><h3>Potvrdené uloženie</h3><ul><li>Obe zakrivené kulisy sa pohybujú so zásuvkou.</li><li>Modré rameno má pevnú dĺžku. V náčrte sú jeho zmeny iba schematické.</li><li>Ložiská A a B sú na spoločnom tuhom držiaku čela.</li><li>Korpus, zadná opora a platforma stola sú pevné.</li></ul></section><section><h3>Odhadové doplnenia</h3><ul><li>Zadný čap R má pozdĺžnu drážku na zásuvke.</li><li>Opora drží čap do ${fmt(p.releaseTravel - p.handoffLength)} mm. Prechod do posuvu prebieha na posledných ${fmt(p.handoffLength)} mm sklápania.</li><li>Zachytenie a uvoľnenie čapu by vyžadovalo doraz / západku alebo poddajné uloženie. Detail náčrt neurčuje.</li><li>Výrez stola ${fmt(p.cutoutStart)}–${fmt(p.cutoutEnd)} mm je jeden pevný odhad pre celý zdvih, nie pohyblivá medzera z jednotlivých obrázkov.</li></ul></section></div><ol class="project-motion-steps"><li><strong>01 · Zatvorené</strong>Čelo ${fmt(p.closedAngle)}°, rameno ${fmt(p.armClosedAngle)}°.</li><li><strong>02 · Sklopené</strong>Pri zdvihu ${fmt(p.releaseTravel)} mm dosiahne čelo ${fmt(p.openAngle)}° a rameno ${fmt(p.armOpenAngle)}°.</li><li><strong>03 · Vysunuté</strong>Ďalších ${fmt(p.travelMax - p.travelMin - p.releaseTravel)} mm sa členy posúvajú spolu. Ložiská zostávajú v rovnakých miestach kulís.</li></ol><p class="project-info-note">Trajektórie môžete zobraziť vzhľadom na pevný korpus alebo na zásuvku. Solver kontroluje dĺžku ramena, rozstup ložísk a obe drážky s toleranciou ${fmt(K.TOLERANCE, 2)} mm. Uvoľnenie opory je predpísaný odhadový pohyb; sily, trenie a funkciu západky tento model neoveruje.</p><figure class="project-reference"><img src="${escape(DD.provenance.reference)}" alt="Pôvodný náčrt troch polôh zásuvky: zatvorené, sklopené a vysunuté čelo, dve pohyblivé kulisy a tuhé modré rameno." width="908" height="1024"/><figcaption>Pôvodný referenčný náčrt, schematický a bez rozmerových kót.</figcaption></figure><div class="modal-actions"><button class="button button-secondary" data-action="projects">${icon('folder', 15)}Projekty</button><button class="button button-dark" data-action="${isDoubleDrawer() ? 'close-modal' : 'load-double-drawer'}">${isDoubleDrawer() ? 'Späť do projektu' : 'Otvoriť samostatný projekt'}</button></div>`, true);
  }

  function exportModal() {
    const choices = [
      ['kinmo', 'code', 'Natívny projekt .kinmo', 'Geometria, väzby, kóty, trajektórie, fyzika, vzhľad a poloha pohonu.', 'KINMO'],
      ['svg', 'mechanism', 'Vektorový výkres', 'Referenčný výkres v mm s kótami a trajektóriami.', 'SVG'],
      ['png', 'eye', 'Obrázok pracovnej plochy', 'Aktuálny pohľad, najviac 2 000 × 4 000 px, bez externého servera.', 'PNG'],
      ['gif', 'play', 'Animovaný pohyb', 'Celý kinematický rozsah v aktuálnom vzhľade; nastavenia, priebeh a zrušenie.', 'GIF'],
      ['pdf', 'folder', 'Technický report', 'Ostrá statická schéma ako na plátne, grafy, rozmery, sily a tabuľky.', 'PDF'],
      ['html', 'folder', 'Prenosný report na tlač', 'Samostatný report so schémou v aktuálnom vzhľade a vektorovými grafmi.', 'HTML'],
      ['dxf', 'ruler', 'CAD výmena', 'Referenčná geometria v mm; strednice a voliteľné uzavreté obrysy drážok.', 'DXF'],
      ['csv', 'chart', 'Kinematické dáta', '121 polôh, uhly, súradnice a chyby väzieb.', 'CSV'],
      ['forces', 'spring', 'Silové / dynamické dáta', 'Sily členov a časový záznam poslednej odhadovej dynamiky.', 'CSV'],
      ['json', 'code', 'Starší projekt JSON', 'Kompatibilita s pôvodným formátom, bez vzhľadu a polohy.', 'JSON'],
    ];
    modal('Export, report a CAD', `<p class="modal-description">Exporty sa vytvoria lokálne. Priame odoslanie do Fusion spustíte iba samostatným potvrdením.</p><label class="check-row"><input id="cad-slot-outlines" type="checkbox"${state.cadSlotOutlines ? ' checked' : ''}/><span>DXF / Fusion: pridať uzavreté referenčné obrysy podľa šírky drážky</span></label><p class="section-description">Strednice zostanú zachované. Obrysy majú polygonové zaoblenia a nie sú výrobným výkresom. Nulová, pretínajúca sa alebo príliš široká krivka sa odmietne; túto voľbu môžete vypnúť. Samostatné referenčné vodidlá zostanú iba strednicami.</p><div class="export-options">${choices.map(([type, glyph, name, description, extension]) => `<button data-action="export-${type}">${icon(glyph, 23)}<span><strong>${name}</strong><small>${description}</small></span><span class="file-tag">${extension}</span></button>`).join('')}<button data-action="fusion">${icon('link', 23)}<span><strong>Priame prepojenie · Autodesk Fusion</strong><small>Lokálny doplnok, párovací kľúč a nový referenčný dokument.</small></span><span class="file-tag">CAD</span></button></div><div class="export-note">${icon('lock', 14)}Exporty neopúšťajú zariadenie. Fusion vyžaduje vaše výslovné odoslanie.</div>`, true);
  }

  function panelCoverInfoModal() {
    const active=isPanelCover(),p=active?state.project.parameters:PC.defaults;
    modal(PC.NAME,`<p>Samostatný model ručne ovládaného krytu podľa troch dodaných CAD pohľadov.</p><div class="project-info-grid"><section><h3>Geometria modelu</h3><ul><li>Pevný panel ${fmt(p.frameLength)} mm a displej ${fmt(p.displayLength)} mm.</li><li>Kryt ${fmt(p.panelLength)} mm s pevne pripojeným čapom.</li><li>Plech s drážkou J zostáva na ráme; čap sa pohybuje s krytom.</li></ul></section><section><h3>Predpoklady</h3><p>Rozmery sú odhadované. Jeden čap v drážke umožňuje posuv aj rotáciu; poradie dvoch fáz zadáva operátor. Model nepredpokladá skrytý motor ani západku. Posuvník zobrazuje priebeh otvorenia v percentách.</p><p>Preklopenie je 180°. Bočný pohľad neoveruje priestorové vôle medzi krytom, displejom a panelom ani sily potrebné na ovládanie.</p></section></div><figure class="project-reference"><img src="${escape(PC.provenance.reference)}" alt="Schéma troch polôh krytu displeja"/><figcaption>Schéma tohto modelu podľa dodaných pohľadov; rozmery nie sú odmerané z CAD.</figcaption></figure><div class="modal-actions"><button class="button button-secondary" data-action="projects">Projekty</button><button class="button button-dark" data-action="${active?'panel-cover-settings':'load-panel-cover'}">${active?'Rozmery a pohyb krytu':'Otvoriť samostatný projekt'}</button></div>`,true);
  }
  function panelCoverSettings() {
    if(!isPanelCover())return;state.playing=false;state.panelCoverRevision=JSON.stringify(state.project);
    const p=state.project.parameters,fields=[['frameLength','Dĺžka ovládacieho panela'],['panelLength','Dĺžka krytu'],['coverHeight','Výška bočnice krytu'],['panelThickness','Hrúbka plechu'],['displayX','Displej · poloha X'],['displayLength','Dĺžka displeja'],['pinX','Kulisa · začiatok X'],['pinY','Kulisa · začiatok Y'],['slotMargin','Odsadenie koncov drážky'],['curveRadius','Polomer ohybu drážky'],['hookDepth','Výška zahnutia drážky'],['slotWidth','Šírka drážky'],['bearingRadius','Polomer vodiaceho čapu']];
    modal('Rozmery a pohyb krytu',`<form id="panel-cover-form"><p>Odhadované rozmery možno upraviť. Drážka zostáva na pevnom plechu, čap na pohyblivom kryte.</p><div class="settings-fields">${fields.slice(0,4).map(([key,label])=>quantityInput(key,label,p[key],'mm',1,1500)).join('')}</div><details><summary>Displej, čap a kulisa · podrobné rozmery</summary><div class="settings-fields cover-dimensions">${fields.slice(4).map(([key,label])=>quantityInput(key,label,p[key],'mm',key==='pinY'?-500:1,1500)).join('')}</div></details><div class="settings-fields"><label class="property-field"><span>Poradie otvárania</span><select name="openingOrder"><option value="slide-turn"${p.openingOrder==='slide-turn'?' selected':''}>Vysunúť → preklopiť</option><option value="turn-slide"${p.openingOrder==='turn-slide'?' selected':''}>Preklopiť → zasunúť pod panel</option></select></label>${quantityInput('turnStart','Hranica dvoch fáz (%)',p.turnStart,'%',10,90)}</div><p>Preklopenie 180°. Percentá určujú postupnosť ručného ovládania, nie dĺžku zdvihu ani výkon pohonu.</p><div class="modal-actions"><button type="button" class="button button-secondary" data-action="close-modal">Zrušiť</button><button class="button button-dark">Použiť rozmery a pohyb</button></div></form>`,true);
  }
  function submitPanelCover(data) {
    if(!isPanelCover()||state.panelCoverRevision!==JSON.stringify(state.project))throw new Error('Projekt sa zmenil. Rozmery krytu otvorte znova.');
    const next=K.copy(state.project);for(const key of ['frameLength','panelLength','coverHeight','panelThickness','displayX','displayLength','pinX','pinY','slotMargin','curveRadius','hookDepth','slotWidth','bearingRadius','turnStart'])next.parameters[key]=W.parseNumber(String(data.get(key)),key==='turnStart'?'%':'mm');
    next.parameters.openingOrder=String(data.get('openingOrder'));const valid=K.validateProject(next);
    state.coverPose=null;applyProject(valid);toast('Rozmery a pohyb krytu boli uložené.');state.panelCoverRevision=null;$('#modal').close();fitView();renderScene();renderGraph();
  }

  function projectRecoveryModal() {
    if(!globalThis.kinmoRecoveryText)return;const records=JSON.parse(globalThis.kinmoRecoveryText).map(K.validateProject);
    modal('Nájdená ďalšia záloha projektov',`<p>Aktuálne projekty aj táto záloha zostali zachované. Potrebné verzie si najskôr stiahnite ako samostatné .kinmo súbory.</p>${records.map(p=>`<div class="project-catalog-row"><span data-i18n-user>${escape(p.name)}</span><button class="button button-secondary" data-action="recovery-export" data-id="${escape(p.id)}">Stiahnuť .kinmo</button></div>`).join('')}<label class="check-row"><input type="checkbox" id="recovery-confirm"/><span>Zachoval som potrebné verzie zo zálohy.</span></label><div class="modal-actions"><button class="button button-secondary" data-action="close-modal">Späť</button><button class="button button-dark" data-action="recovery-acknowledge">Pokračovať s aktuálnymi projektmi</button></div>`,true);
  }
  function exportRecoveryProject(el) {
    const p=JSON.parse(globalThis.kinmoRecoveryText||'[]').map(K.validateProject).find(p=>p.id===el.dataset.id);if(p)download('obnovena-verzia.kinmo',X.serializeNative(p),'application/json');
  }
  function acknowledgeRecovery() {
    if(!$('#recovery-confirm')?.checked){toast('Najskôr potvrďte zachovanie potrebných verzií zo zálohy.',true);return;}globalThis.kinmoRecoveryText=null;$('#modal').close();saveProject();
  }
