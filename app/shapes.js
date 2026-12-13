/* Polygon drawing is a draft until one atomic commit; it is never exported as unfinished geometry. */
"use strict";
  function startShapeDrawing() {
    if (state.gifExport || (state.magic && !magicWorking())) return;
    if(state.magic&&state.magic.step!==4){toast('Členy vkladajte v kroku Členy a väzby.',true);return;}
    if (state.project.elements.length >= 120) {
      toast("Projekt môže obsahovať najviac 120 prvkov.", true);
      return;
    }
    closeContextMenu();
    if(window.innerWidth<=640)$('.sidebar')?.classList.remove('mobile-open');
    setTool("select");
    state.mode = "edit";
    state.playing = false;
    state.insertingType = null;
    state.shapeDraft = {
      points: [],
      preview: null,
      revision: JSON.stringify(state.project),
    };
    state.tool = "shape";
    renderScene();
    updateToolbar();
  }
  function shapePoint(point, event = {}) {
    const draft = state.shapeDraft;
    let p = snapDrawingPoint(point);
    if (event.shiftKey && draft?.points.length) {
      const a = draft.points.at(-1),
        v = { x: p.x - a.x, y: p.y - a.y },
        theta = (Math.round(Math.atan2(v.y, v.x) / (Math.PI / 4)) * Math.PI) / 4,
        d = Math.hypot(v.x, v.y);
      p = { x: a.x + Math.cos(theta) * d, y: a.y + Math.sin(theta) * d };
    }
    return p;
  }
  function shapePointer(point, event = {}) {
    const d = state.shapeDraft;
    if (!d) return;
    const p = shapePoint(point, event),
      scale = canvasScale();
    if (d.points.length >= 3 && K.distance(p, d.points[0]) * scale < 12) {
      finishShapeDrawing();
      return;
    }
    if (d.points.length >= 64) {
      toast("Obrys telesa musí mať 3 až 64 vrcholov.", true);
      return;
    }
    if (d.points.length && K.distance(p, d.points.at(-1)) < 0.001) return;
    d.points.push(p);
    d.future=[];
    d.preview = null;
    renderScene();
  }
  function finishShapeDrawing() {
    const d = state.shapeDraft;
    if (!d) return;
    try {
      if (d.revision !== JSON.stringify(state.project))
        throw Error("Projekt sa zmenil. Nakreslite obrys znova.");
      const e = globalThis.KinmoShapeBody.create(d.points),
        next = K.copy(state.project);
      next.elements.push(e);
      const valid = K.validateProject(next);
      state.shapeDraft = null;
      state.tool = "select";
      editCanvas(valid, "Tvarové teleso bolo vytvorené.", [I.elementKey(e.id)]);
      renderShapeTools();
    } catch (error) {
      toast(error.message, true);
    }
  }
  function cancelShapeDrawing() {
    state.shapeDraft = null;
    if (state.tool === "shape") state.tool = "select";
    renderShapeTools();
    renderScene();
    updateToolbar();
  }
  function shapeBack() {
    if (!state.shapeDraft) return;
    const point=state.shapeDraft.points.pop();if(point)(state.shapeDraft.future||=[]).push(point);
    state.shapeDraft.preview = null;
    renderScene();
  }
  function renderShapeTools() {
    const el = $("#shape-tools");
    if (!el) return;
    const d = state.shapeDraft;
    el.hidden = !d;
    if (d)
      el.innerHTML = `<strong>Tvarové teleso · ${d.points.length} / 64</strong><span>Klikajte vrcholy. Uzavrite prvým bodom alebo Enter. Shift: 45°.</span><button class="button button-dark" data-action="shape-finish"${d.points.length < 3 ? " disabled" : ""}>Uzavrieť teleso</button><button class="button button-secondary" data-action="shape-back"${!d.points.length ? " disabled" : ""}>Späť bod</button><button class="button button-secondary" data-action="shape-cancel">Zrušiť</button>`;
  }
  function shapeDraftSVG(scale) {
    const d = state.shapeDraft;
    if (!d?.points.length) return "";
    const points = [...d.points, ...(d.preview ? [d.preview] : [])];
    return `<g data-editor-overlay="shape-draft" pointer-events="none"><polygon points="${points.map((p) => `${p.x},${p.y}`).join(" ")}" fill="#f4cf47" fill-opacity=".2" stroke="#b58a16" stroke-width="${2 / scale}" stroke-dasharray="${5 / scale} ${3 / scale}"/>${d.points.map((p, i) => `<circle cx="${p.x}" cy="${p.y}" r="${(i ? 3 : 6) / scale}" fill="${i ? "#b58a16" : "#fff"}" stroke="#b58a16" stroke-width="${2 / scale}"/>`).join("")}</g>`;
  }
  function shapeDrawingKey(event) {
    if (
      !state.shapeDraft ||
      event.target?.closest?.("input,textarea,select,[contenteditable]")
    )
      return false;
    if (event.key === "Enter") {
      event.preventDefault();
      finishShapeDrawing();
      return true;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      cancelShapeDrawing();
      return true;
    }
    if((event.ctrlKey||event.metaKey)&&(event.key.toLowerCase()==='y'||event.shiftKey&&event.key.toLowerCase()==='z')){
      event.preventDefault();const p=state.shapeDraft.future?.pop();if(p)state.shapeDraft.points.push(p);state.shapeDraft.preview=null;renderScene();return true;
    }
    if (
      event.key === "Delete" || event.key === "Backspace" ||
      ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z")
    ) {
      event.preventDefault();
      shapeBack();
      return true;
    }
    return false;
  }
  function mountSelectedGuide() {
    try {
      const pair = globalThis.KinmoShapeBody.guidePair(
        state.project,
        state.selectedElementIds,
      );
      if (!pair){modal('Ako spojiť teleso s kulisou',`<ol><li>Vyberte nosné teleso.</li><li>Podržte Shift a kliknite na kulisu.</li><li>Zvoľte Pripojiť dráhu k telesu a nastavte vzájomnú polohu.</li></ol><p>Pri bežnom presúvaní zostáva aktívny výber celých telies. Vrcholy upravujete až cez Upraviť tvar.</p><button class="button button-dark" data-action="mount-select">Zapnúť výber viacerých dielov</button>`);return;}
      state.playing=false;updateMotion();
      const angle=((state.result.poses[pair.guide.id].angle-state.result.poses[pair.body.id].angle+180)%360+360)%360-180;
      state.guideMountDraft={revision:JSON.stringify(state.project),body:pair.body.id,guide:pair.guide.id,result:K.copy(state.result)};
      modal('Spojiť teleso s kulisou',`<form id="guide-mount-form"><p><strong data-i18n-user>${escape(pair.body.name)}</strong> ← <span data-i18n-user>${escape(pair.guide.name)}</span></p><label class="property-field"><span>Vzájomná poloha</span><select name="align"><option value="keep">Zachovať aktuálnu polohu</option><option value="a">A kulisy na A telesa</option>${state.result.poses[pair.body.id].b?'<option value="b">A kulisy na B telesa</option>':''}${state.result.poses[pair.body.id].c?'<option value="c">A kulisy na C telesa</option>':''}</select></label><details><summary>Jemné nastavenie polohy</summary>${quantityInput('dx','Lokálny posun X',0,'mm',-5000,5000)}${quantityInput('dy','Lokálny posun Y',0,'mm',-5000,5000)}${quantityInput('angle','Relatívny uhol',angle,'°',-360,360)}</details><label class="check-row"><input type="checkbox" name="disconnect"/><span>Odpojiť aj vonkajšie kinematické väzby</span></label><p>Zámky sa uvoľnia. Ak ponecháte vonkajšie väzby, môžu obmedzovať pohyb zostavy.</p><div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-modal">Zrušiť</button><button class="button button-dark">Spojiť a uvoľniť zostavu</button></div></form>`);

    } catch (error) {
      toast(error.message, true);
    }
  }
  function unmountSelectedGuide(id = state.selected) {
    try {
      editCanvas(
        globalThis.KinmoShapeBody.unmountGuide(state.project, id, state.result),
        "Dráha bola odpojená bez zmeny polohy.",
        [I.pathKey(id)],
      );
    } catch (error) {
      toast(error.message, true);
    }
  }
