/* Kinematika UI · Jednoduchý a profesionálny režim, spájanie ťahaním a krátke kontextové ponuky.
   Klasický skript bez IIFE: zdieľa najvyššiu úroveň s ostatnými app/*.js a app.js, ktorý sa načíta posledný
   a definuje stav a konštanty. Súbor obsahuje iba deklarácie funkcií, pri načítaní nič nespúšťa. */
'use strict';
  // The two modes share one model and one set of actions; only the amount shown and the automatic steps differ.
  function isSimpleMode() {
    return state.detailLevel === 'basic' && !state.magic;
  }
  // Points snap by themselves in the simple mode; the professional one keeps snapping on request.
  function snappingActive() {
    return !!state.smartSnap || isSimpleMode();
  }
  function connectableSnap(preview) {
    return !!preview && ['endpoint', 'midpoint', 'guide', 'cam-contact'].includes(preview.kind);
  }
  function jointPhrase(type) {
    return ({ revolute: 'Otočný čap', fixed: 'Napevno', prismatic: 'Posuvne', 'point-path': 'Čap v dráhe', 'cam-contact': 'Kontakt vačky' })[type] || E.constraintNames[type];
  }
  function snapReference(end) {
    return end.ref || { elementId: end.elementId, point: 'a' };
  }
  // Joint types that make sense for the pair, the suggested one first.
  function jointTypesFor(a, b) {
    const element = (r) => state.project.elements.find((e) => e.id === r.elementId), guide = [a, b].find((r) => r.point === 'curve');
    const type = I.suggestJoint(state.project, a, b);
    const types = guide ? element(guide)?.type === 'cam' ? ['cam-contact'] : element(guide)?.type === 'rail' ? ['prismatic', 'point-path'] : ['point-path']
      : [a, b].some((r) => K.isElastic(element(r))) ? ['revolute'] : ['revolute', 'fixed'];
    return [type, ...types.filter((v) => v !== type)];
  }

  // Dropping a point on another one connects them at once. The move and the joint are one Undo step and a small
  // strip next to the point changes the type; nothing has to be confirmed.
  function autoConnect(preview) {
    if (!connectableSnap(preview)) return false;
    let next;
    const type = jointTypesFor(snapReference(preview.source), snapReference(preview.target))[0];
    // Points that are already joined, or belong to one rigid body, are only aligned.
    try { next = W.connectSnap(state.project, preview, type); } catch { return false; }
    const known = new Set(state.project.connections.map((j) => j.id)), before = K.copy(state.project);
    state.project = next; state.playing = false; state.mode = 'edit'; changed(false);
    const joint = state.project.connections.find((j) => !known.has(j.id));
    if (joint) showQuickJoint(joint, preview, before);
    return true;
  }
  function showQuickJoint(joint, preview = null, before = null) {
    state.quickJoint = { id: joint.id, preview: preview && K.copy(preview), before, historyLength: state.history.length };
    renderSnapChoices();
  }
  function currentQuickJoint() {
    const quick = state.quickJoint, joint = quick && state.project.connections.find((j) => j.id === quick.id);
    return joint && quick.historyLength === state.history.length ? joint : null;
  }
  function quickJointHTML(joint) {
    const name = (r) => state.project.elements.find((e) => e.id === r.elementId)?.name || 'Prvok', quick = state.quickJoint;
    const types = jointTypesFor(joint.a, joint.b), all = types.includes(joint.type) ? types : [joint.type, ...types];
    return `<span data-i18n-user>${escape(name(joint.a))} ↔ ${escape(name(joint.b))}</span><div>${all.map((type) => `<button type="button" data-action="quick-joint-type" data-type="${type}" aria-pressed="${joint.type === type}">${jointPhrase(type)}</button>`).join('')}${quick.preview?.alternatives?.length > 1 ? '<button type="button" data-action="quick-joint-more">Iný bod…</button>' : ''}<button type="button" data-action="quick-joint-remove">Nespájať</button></div>`;
  }
  // The strip edits the joint it has just made, so the whole gesture stays one Undo step.
  function changeQuickJoint(type) {
    const joint = currentQuickJoint(); if (!joint || joint.type === type) return;
    try {
      const relative = state.result.poses[joint.b.elementId].angle - state.result.poses[joint.a.elementId].angle;
      const value = ['fixed', 'prismatic'].includes(type) ? ((relative + 540) % 360) - 180 : 0;
      state.project = I.setJoint(state.project, joint.a, { id: joint.id, type, other: joint.b, value }); changed(false); renderSnapChoices();
    } catch (error) { toast(error.message, true); }
  }
  function removeQuickJoint(pickAnother = false) {
    const joint = currentQuickJoint(), quick = state.quickJoint; if (!joint) return;
    state.project = quick.before ? K.copy(quick.before) : I.deleteSelection(state.project, [I.jointKey(joint.id)], state.result);
    state.quickJoint = null; changed(false);
    if (pickAnother && quick.preview) { state.pendingSnap = quick.preview; state.snapTransaction = { historyLength: state.history.length, project: JSON.stringify(state.project) }; }
    renderSnapChoices();
  }

  // A body that nothing holds yet can be moved to the other part; the first part of an assembly stays where it is.
  function looseBody(reference) {
    const p = state.project, body = I.root(p, p.elements.find((e) => e.id === reference.elementId));
    if (!body || body.primary || body.locked || body.drive || body.type === 'ground' || K.isElastic(body)) return false;
    const family = new Set(p.elements.filter((e) => I.root(p, e)?.id === body.id).map((e) => e.id));
    return !p.elements.some((e) => e.slotId && family.has(e.id) !== family.has(e.slotId)) && !p.connections.some((j) => !j.rigidAssemblyId && family.has(j.a.elementId) !== family.has(j.b.elementId));
  }
  // Connects two points wherever they are: a loose part is moved to the other one first, so the joint closes at once.
  function connectReferences(first, second, type = null) {
    const p = state.project, element = (r) => p.elements.find((e) => e.id === r.elementId);
    let a = K.copy(first), b = K.copy(second);
    if (!element(a) || !element(b)) throw new Error('Vybraný bod už neexistuje.');
    if (element(a).type === 'slot' && element(b).type === 'bearing') a.point = 'curve';
    if (element(b).type === 'slot' && element(a).type === 'bearing') b.point = 'curve';
    if (a.point === 'curve') [a, b] = [b, a];
    if (a.point === 'curve') throw new Error('Spojte vedenie s uzlovým bodom, nie s ďalším vedením.');
    if (I.root(p, element(a))?.id === I.root(p, element(b))?.id) throw new Error('Tieto body patria tomu istému telesu.');
    const samePair = (j) => [j.a, j.b].some((r) => sameReference(r, a)) && [j.a, j.b].some((r) => sameReference(r, b));
    if (p.connections.some(samePair)) throw new Error('Táto väzba už existuje.');
    const design = E.design(p, state.motion), from = K.point(design, a), path = design.poses[b.elementId]?.path, cam = element(b).type === 'cam';
    if (b.point === 'curve' && cam && element(a).type !== 'bearing') throw new Error('Vačku sleduje čap alebo valček.');
    const to = b.point !== 'curve' ? K.point(design, b) : cam ? K.nearestOnCam(from, design.poses[b.elementId], element(a).radius) : K.nearestOnPath(from, path);
    const mode = type || jointTypesFor(a, b)[0];
    let next = p, source = { elementId: a.elementId, ref: a, at: from }, target = { elementId: b.elementId, ref: b, at: { x: to.x, y: to.y } };
    const delta = { x: to.x - from.x, y: to.y - from.y };
    if (Math.hypot(delta.x, delta.y) > K.EPS) {
      const mover = looseBody(a) ? a : looseBody(b) ? b : null, sign = mover === a ? 1 : -1;
      if (mover) next = I.translate(p, [I.elementKey(I.root(p, element(mover)).id)], { x: sign * delta.x, y: sign * delta.y }, design);
    }
    const kind = b.point === 'curve' ? cam ? 'cam-contact' : 'guide' : 'endpoint', placed = E.design(next, state.motion), at = K.point(placed, a);
    const end = b.point === 'curve' ? target.at : K.point(placed, b);
    if (next !== p && K.distance(at, end) <= K.TOLERANCE) next = W.connectSnap(next, { kind, motion: state.motion, source, target, point: end }, mode);
    else {
      const relative = placed.poses[b.elementId].angle - placed.poses[a.elementId].angle;
      next = mode === 'point-path' && element(a).type === 'bearing' && element(b).type === 'slot' ? I.setPinSlot(next, a, b.elementId)
        : I.setJoint(next, a, { type: mode, other: b, value: ['fixed', 'prismatic'].includes(mode) ? ((relative + 540) % 360) - 180 : 0 });
    }
    const known = new Set(p.connections.map((j) => j.id));
    editCanvas(next, null);
    const joint = state.project.connections.find((j) => !known.has(j.id));
    if (joint) showQuickJoint(joint, null, null);
  }

  // Nearest parts for "Connect to": one entry per part with its closest pair of points.
  function connectionTargets(t, limit = 6) {
    const p = state.project, r = I.reference(t), own = I.root(p, t.element);
    const members = r ? [t.element] : p.elements.filter((e) => I.root(p, e)?.id === own?.id && !(own.role === 'motor-housing' && e.id !== t.elementId));
    const sources = r ? [r] : members.flatMap((e) => I.pointKeys(e).filter((point) => !['ct', 'cb'].includes(point)).map((point) => ({ elementId: e.id, point })));
    const best = new Map();
    for (const target of p.elements) {
      if (!target.visible || !viewElementVisible(target.id) || I.root(p, target)?.id === own?.id || target.primary && t.element.primary) continue;
      const pose = state.result.poses[target.id]; if (!pose) continue;
      for (const source of sources) {
        const from = K.point(state.result, source), kind = p.elements.find((e) => e.id === source.elementId); if (!from) continue;
        const points = I.pointKeys(target).filter((point) => !(kind.type === 'bearing' && target.type === 'slot')).map((point) => [point, pose[point]]);
        if (pose.path?.length && !K.isElastic(kind) && (['slot', 'rail'].includes(target.type) || target.type === 'cam' && kind.type === 'bearing')) points.splice(0, target.type === 'cam' ? 0 : points.length, ['curve', K.nearestOnPath(from, pose.path)]);
        for (const [point, at] of points) {
          if (!at) continue;
          const other = { elementId: target.id, point }, distance = K.distance(from, at);
          if (p.connections.some((j) => [j.a, j.b].some((v) => sameReference(v, source)) && [j.a, j.b].some((v) => sameReference(v, other)))) continue;
          if (!best.has(target.id) || distance < best.get(target.id).distance) best.set(target.id, { source, other, distance, name: target.name, point, element: target });
        }
      }
    }
    return [...best.values()].sort((x, y) => x.distance - y.distance).slice(0, limit);
  }
  function setJointType(joint, type) {
    if (joint.type === type) return;
    const relative = state.result.poses[joint.b.elementId].angle - state.result.poses[joint.a.elementId].angle;
    editCanvas(I.setJoint(state.project, joint.a, { id: joint.id, type, other: joint.b, value: type === 'fixed' ? ((relative + 540) % 360) - 180 : 0 }), 'Typ spojenia bol zmenený.', state.selectedElementIds);
  }
  // Selection strip of the simple mode: the same few actions as the short menu, for people who do not right-click.
  function simpleSelectionHTML(target, editable, canBind, group) {
    const e = target?.element, r = I.reference(target), buttons = [], add = (action, label, extra = '') => buttons.push(`<button data-action="${action}"${extra}>${label}</button>`);
    if (state.selectedElementIds.length > 1) {
      if (globalThis.KinmoShapeBody.guidePair(state.project, state.selectedElementIds)) add('mount-guide', 'Pripojiť dráhu k telesu');
      if (canBind) add('bind-rigid', 'Spojiť napevno');
    } else if (editable) {
      const support = r ? null : e.rigidAssemblyId ? I.root(state.project, e) : e, held = r ? I.fixed(state.project, r) : support.locked || support.type === 'ground' || support.type === 'slot' && !support.movableGuide;
      if (state.handleMode === 'geometry') add('finish-geometry', 'Hotovo');
      else {
        add('selection-connect', 'Spojiť…');
        if (e.type === 'slot' && !r) add('mobility', 'Uloženie…');
        else if (!K.isElastic(e) && e.type !== 'rail') add('selection-support', held ? 'Uvoľniť' : 'Ukotviť', ` aria-pressed="${!!held}"`);
        if (!['ground', 'slot', 'node'].includes(e.type) && !K.isElastic(e) && (!e.parentId || e.type === 'motor')) add('selection-motor', 'Pohon…');
        if (e.type === 'slot' || e.outline?.length) add('edit-geometry', 'Upraviť tvar');
      }
    }
    if (group) add('unbind-rigid', 'Rozpojiť zostavu');
    if (state.isolatedIds) add('isolate-selection', 'Zobraziť všetko');
    if (state.multiSelect) add('multi-select', 'Ukončiť výber', ' aria-pressed="true"');
    add('properties-overview', 'Vlastnosti…');
    return `${buttons.join('')}<button class="mobile-selection-button" data-action="mobile-selection" aria-haspopup="dialog">${escape(e?.name || 'Upraviť výber')}</button>`;
  }
  function connectMenu(t) {
    if (t.element?.primary) return null;
    const targets = connectionTargets(t);
    if (!targets.length) return null;
    return { label: 'Spojiť s…', items: [
      ...targets.map((c) => ({ id: `connect-to:${c.source.elementId}|${c.source.point}|${c.other.elementId}|${c.point}`, label: `${c.name} · ${c.point === 'curve' ? 'dráha' : K.pointName(c.point, c.element)}` })),
      { separator: true }, { id: 'selection-connect', label: 'Vybrať bod na plátne', shortcut: 'J' },
    ] };
  }

  // Simple menus: the few actions people use on the entity, everything else waits under "Viac…".
  function simpleMenuIds(t) {
    if (!t) return ['add-shape', 'add-node', 'add-ground', 'fit'];
    if (t.type === 'joint') return ['joint-revolute', 'joint-fixed', 'joint-prismatic', 'joint-point-path', 'limits', 'delete'];
    if (t.element?.primary || ['dimension', 'control', 'outline'].includes(t.type)) return null;
    if (I.reference(t)) return ['fix', 'motor', 'disconnect', 'inspect', 'delete'];
    if (selectedBodyCount(t) > 1) return ['mount-guide', 'bind-rigid', 'unbind-rigid', 'delete'];
    if (t.type === 'path') return ['edit-geometry', 'edit-path', 'mobility', 'unmount-guide', 'unbind-rigid'];
    return ['spin', 'fix-body', ...(['cam', 'motor'].includes(t.element.type) ? [] : [`motor-${drivePoint(t.element)}`]), 'cam-profile', 'motor-spec', 'edit-geometry', 'unbind-rigid', 'inspect', 'delete'];
  }
  // A drive turns the part around the point that is already held; A is the default.
  function drivePoint(e) {
    const held = (point) => { const r = { elementId: e.id, point }; return I.fixed(state.project, r) || state.project.connections.some((j) => ['revolute', 'fixed'].includes(j.type) && [[j.a, j.b], [j.b, j.a]].some(([v, other]) => sameReference(v, r) && I.fixed(state.project, other))); };
    return I.pointKeys(e).includes('b') && !held('a') && held('b') ? 'b' : 'a';
  }
  function simpleMenu(items, t) {
    const ids = simpleMenuIds(t); if (!ids) return items;
    const pivot = t?.element && drivePoint(t.element);
    const flat = [], labels = { [`motor-${pivot}`]: 'Pohon…', motor: 'Pohon…', inspect: 'Vlastnosti…'};
    const walk = (list) => list.forEach((item) => { if (item.items) walk(item.items); else if (item.id) flat.push(item); });
    walk(items);
    const connect = items.find((item) => item.label === 'Spojiť s…');
    const short = ids.map((id) => flat.find((item) => item.id === id && !item.disabled)).filter(Boolean).map((item) => ({ ...item, label: labels[item.id] || item.label }));
    const used = new Set(short.map((item) => item.id)), danger = short.filter((item) => item.danger), main = short.filter((item) => !item.danger);
    // Shown actions are not repeated under "Viac…".
    const prune = (list) => tidyMenu(list.filter((item) => item !== connect && !used.has(item.id)).map((item) => item.items ? { ...item, items: prune(item.items) } : item).filter((item) => !item.items || item.items.length));
    const rest = prune(items);
    return tidyMenu([connect, ...main, rest.some((item) => !item.separator) ? { label: 'Viac…', items: rest } : null, danger.length ? { separator: true } : null, ...danger].filter(Boolean));
  }

  // Shift+drag from a part pulls a connection line; Ctrl+drag moves a copy. Both start only after a real movement,
  // so the plain Shift+click and Ctrl+click keep selecting.
  function beginModifierDrag(event, kind, key, before) {
    const t = I.target(state.project, key);
    if (state.mode !== 'edit' || state.tool !== 'select' || event.button !== 0 || event.pointerType === 'touch' || !t?.element || t.element.primary || !['node', 'link', 'path'].includes(t.type)) return false;
    $('#mechanism-canvas').setPointerCapture(event.pointerId);
    state.drag = { kind, key, pointerId: event.pointerId, start: worldPoint(event), clientStart: { x: event.clientX, y: event.clientY }, selectionBefore: before, moved: false };
    return true;
  }
  function linkSource(key, point) {
    const t = I.target(state.project, key), r = I.reference(t);
    if (r) return r;
    const keys = I.pointKeys(t.element).filter((name) => state.result.poses[t.elementId]?.[name]);
    const near = keys.map((name) => ({ name, distance: K.distance(state.result.poses[t.elementId][name], point) })).sort((x, y) => x.distance - y.distance)[0];
    return near ? { elementId: t.elementId, point: near.name } : null;
  }
  // The end under the pointer: a point within reach, otherwise the track, or the nearest point of the body.
  function linkTarget(source, event, point) {
    const p = state.project, own = I.root(p, p.elements.find((e) => e.id === source.elementId))?.id, from = p.elements.find((e) => e.id === source.elementId);
    const targets = canvasHit(event, true).map((key) => I.target(p, key)).filter((t) => t?.element && I.root(p, t.element)?.id !== own);
    const guide = targets.find((t) => ['slot', 'rail'].includes(t.element.type) || t.element.type === 'cam' && from.type === 'bearing');
    const node = targets.map((t) => I.reference(t)).find(Boolean);
    if (from.type === 'bearing' && guide) return { elementId: guide.elementId, point: 'curve' };
    if (node) return node;
    if (guide && !K.isElastic(from)) return { elementId: guide.elementId, point: 'curve' };
    const body = targets.find((t) => ['link', 'path'].includes(t.type));
    return body ? linkSource(I.elementKey(body.elementId), point) : null;
  }
  function moveModifierDrag(drag, event, point) {
    if (!drag.moved && Math.hypot(event.clientX - drag.clientStart.x, event.clientY - drag.clientStart.y) < 5) return;
    if (!drag.moved) {
      drag.moved = true; state.overlapPicker = null; renderOverlapPicker();
      state.selectedElementIds = drag.selectionBefore.includes(drag.key) ? [...drag.selectionBefore] : [drag.key]; repairSelection();
      if (drag.kind === 'copy') { startCopyDrag(drag, event); return; }
      drag.source = linkSource(drag.key, drag.start);
    }
    if (drag.kind !== 'link-line' || !drag.source) return;
    drag.end = point; drag.target = linkTarget(drag.source, event, point);
    renderScene();
  }
  function startCopyDrag(drag, event) {
    const before = state.history.length, cancelProject = K.copy(state.project);
    duplicateElement();
    if (state.history.length === before) { state.drag = null; document.body.classList.remove('canvas-dragging'); return; }
    // The copy is created next to the original; it continues under the pointer as an ordinary drag of the same step.
    const project = K.copy(state.project), original = I.target(project, drag.key), pose = state.result.poses[original.elementId], id = W.bodies(project, state.selectedElementIds)[0];
    const copy = state.result.poses[id], anchor = copy.a;
    state.drag = {
      kind: 'selection', pointerId: drag.pointerId, start: { x: drag.start.x + copy.a.x - pose.a.x, y: drag.start.y + copy.a.y - pose.a.y }, clientStart: drag.clientStart, keys: [...state.selectedElementIds], mount: null,
      projectBefore: project, resultBefore: K.copy(state.result), historyBefore: state.history.slice(0, -1), historySelectionsBefore: state.historySelections.slice(0, -1), futureBefore: [], futureSelectionsBefore: [], cancelProject,
      moved: true, clickSingle: null, anchor, nodeConnection: null,
    };
    onPointerMove(event);
  }
  function finishModifierDrag(drag, event) {
    const cancelled = event.cancelled || event.type === 'pointercancel';
    if (drag.kind === 'link-line' && drag.moved && !cancelled && drag.source) {
      if (!drag.target) toast('Pustite čiaru na iný diel alebo bod.', true);
      else try { connectReferences(drag.source, drag.target); } catch (error) { toast(error.message, true); }
    }
    renderScene(); renderBindingTools(); updateToolbar();
  }
  function linkLineSVG(scale) {
    const drag = state.drag;
    if (drag?.kind !== 'link-line' || !drag.moved || !drag.source || !drag.end) return '';
    const from = K.point(state.result, drag.source), target = drag.target, pose = target && state.result.poses[target.elementId];
    const at = target ? target.point === 'curve' ? K.nearestOnPath(drag.end, pose.path) : K.point(state.result, target) : drag.end;
    const label = target ? `${jointPhrase(jointTypesFor(drag.source, target)[0])} · ${state.project.elements.find((e) => e.id === target.elementId).name}` : '';
    return `<g data-editor-overlay="link-line" class="link-line${target ? ' has-target' : ''}" pointer-events="none">${line(from, at, 'vector-effect="non-scaling-stroke"')}<circle cx="${from.x}" cy="${from.y}" r="${6 / scale}" vector-effect="non-scaling-stroke"/><circle cx="${at.x}" cy="${at.y}" r="${(target ? 10 : 5) / scale}" vector-effect="non-scaling-stroke"/>${label ? `<text x="${at.x + 15 / scale}" y="${at.y - 13 / scale}" font-size="${12 / scale}">${escape(label)}</text>` : ''}</g>`;
  }
