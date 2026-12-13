/* Explicit body/geometry editing and named overlap picking keep handles from stealing whole-body drags. */
'use strict';
  function showGeometryHandles(e) {
    return e?.primary || state.handleMode == null || state.handleMode === 'geometry' && state.geometryEditId === e?.id;
  }
  function editGeometry(id = state.selected) {
    const e = state.project.elements.find(e => e.id === id);
    if (!e || e.primary) return;
    if (e.straightGuide) { selectTarget(I.pathKey(id)); geometryModal(false); return; }
    state.handleMode = 'geometry';
    state.geometryEditId = id;
    state.mode = 'edit';
    state.playing = false;
    selectTarget(I.elementKey(id));
  }
  function finishGeometry() {
    state.handleMode = 'body';
    state.geometryEditId = null;
    renderScene();
    updateToolbar();
  }
  function overlapLabel(key) {
    const t = I.target(state.project, key);
    switch (t?.type) {
      case 'joint': return `Väzba · ${t.joint.name}`;
      case 'dimension': return `Kóta · ${t.dimension.name || 'Rozmer'}`;
      case 'node': return `${t.element.name} · bod ${K.pointName(t.point, t.element)}`;
      case 'control': return `${t.element.name} · P${t.index}`;
      case 'outline': return `${t.element.name} · V${t.index}`;
      case 'path': return `${t.element.name} · dráha`;
      case 'link': return `${t.element.name} · teleso`;
      default: return '';
    }
  }
  function renderOverlapPicker() {
    const root = $('#overlap-picker');
    if (!root) return;
    const picker = state.overlapPicker;
    root.hidden = !picker;
    if (!picker) return;
    const bodies = [], points = [];
    for (const key of picker.keys) {
      const target = I.target(state.project, key);
      if (!target) continue;
      (['link', 'path'].includes(target.type) ? bodies : points).push(key);
    }
    root.style.left = `${Math.max(8, Math.min(picker.x, window.innerWidth - 290))}px`;
    root.style.top = `${Math.max(8, Math.min(picker.y, window.innerHeight - 310))}px`;
    const buttons = keys => keys.map(key => `<button data-action="pick-overlap" data-key="${escape(key)}" aria-pressed="${state.selectedElementIds.includes(key)}"><span data-i18n-user>${escape(overlapLabel(key))}</span></button>`).join('');
    setMarkup(root, `<div><strong>Vybrať prekrytú entitu</strong><button data-action="close-overlap" aria-label="Zavrieť">×</button></div><p>Ctrl prepína. Kliknite priamo na názov; Shift pridá do výberu.</p>${bodies.length ? `<h4>Telesá a dráhy</h4>${buttons(bodies)}` : ''}${points.length ? `<h4>Body a väzby</h4>${buttons(points)}` : ''}`);
  }
  function chooseOverlap(key, add = false) {
    if (!I.target(state.project, key)) return;
    if (!add) state.overlapPicker = null;
    selectTarget(key, add);
  }
  function mobilityModal(id=state.selected) {
    try {
      const selected = state.project.elements.find(e => e.id === id);
      const body = selected?.rigidAssemblyId ? I.root(state.project, selected) : selected;
      if (!body || body.primary || K.isElastic(body) || body.type === 'rail') {
        throw new Error('Vyberte samostatné tuhé teleso alebo kulisu.');
      }
      const family = W.descendants(state.project, [body.id]);
      const outside = [
        ...state.project.connections.filter(j => family.has(j.a.elementId) !== family.has(j.b.elementId)).map(j => j.name),
        ...state.project.elements.filter(e => e.slotId && family.has(e.id) !== family.has(e.slotId)).map(e => `${e.name} → ${state.project.elements.find(g => g.id === e.slotId)?.name || e.slotId}`),
      ];
      state.mobilityDraft={id:body.id,revision:JSON.stringify(state.project),result:K.copy(state.result)};
      modal('Pohyblivosť telesa',`<form id="mobility-form"><p data-i18n-user>${escape(body.name)}</p><p>Voľné teleso sa môže posúvať aj otáčať. Pevné diely zostavy sa pohybujú spolu.</p><label class="property-field"><span>Uloženie</span><select name="mode"><option value="free">Voľné v priestore</option><option value="fixed">Pevné k zemi</option></select></label><p>${outside.length} vonkajších kinematických väzieb.</p>${outside.length?`<ul>${outside.slice(0,8).map(name => `<li data-i18n-user>${escape(name)}</li>`).join('')}</ul>`:''}<label class="check-row"><input type="checkbox" name="disconnect"/><span>Odpojiť aj vonkajšie kinematické väzby</span></label><p>Bez odpojenia zostávajú kĺby a vedené čapy aktívne. Zmenu možno vrátiť cez Späť.</p><div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-modal">Zrušiť</button><button class="button button-dark">Použiť pohyblivosť</button></div></form>`);
    } catch (error) { toast(error.message, true); }
  }
  function submitMobility(data) {
    const d=state.mobilityDraft;if(!d||d.revision!==JSON.stringify(state.project))throw Error('Projekt sa zmenil. Otvorte nastavenie pohyblivosti znova.');
    const next=I.setBodyMobility(state.project,d.id,data.get('mode')==='free',d.result,data.has('disconnect'));editCanvas(next,'Pohyblivosť telesa bola nastavená.',[I.elementKey(d.id)]);state.mobilityDraft=null;$('#modal').close();
  }
  function submitGuideMount(data) {
    const d=state.guideMountDraft;if(!d||d.revision!==JSON.stringify(state.project))throw Error('Projekt sa zmenil. Spojenie pripravte znova.');
    const options={align:String(data.get('align')||'keep'),dx:quantityValue(data,'dx','mm',-5000,5000),dy:quantityValue(data,'dy','mm',-5000,5000),angle:quantityValue(data,'angle','°',-360,360)};
    let next=globalThis.KinmoShapeBody.mountGuide(state.project,d.guide,d.body,d.result,options);
    if(data.has('disconnect'))next=I.setBodyMobility(next,d.body,true,E.design(next,state.motion),true);
    editCanvas(next,'Teleso a kulisa sú spojené do pohyblivej zostavy.',[I.elementKey(d.body),I.pathKey(d.guide)]);state.guideMountDraft=null;$('#modal').close();
  }
