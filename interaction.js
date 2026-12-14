/* Canvas identities and atomic editing operations. No DOM or project mutation. */
(function (global) {
  'use strict';
  const K = global.Kinematics, E = global.KinmoEditor;
  const nodeKey = (r) => `n:${r.elementId}:${r.point}`;
  const elementKey = (id) => `e:${id}`;
  const jointKey = (id) => `j:${id}`;
  const dimensionKey = (id) => `d:${id}`;
  const controlKey = (id, index) => `p:${id}:control:${index}`;
  const outlineKey = (id, index) => `p:${id}:outline:${index}`;
  const pathKey = (id) => `p:${id}:path`;
  const same = (a, b) => a?.elementId === b?.elementId && a?.point === b?.point;
  const pointKeys = K.pointKeys;
  const poseOf = (p) => E.design(p, K.driveRange(p).min);
  const controlPoints = (p, e) => e?.primary && p.kind === 'drawer' && e.id === 'slot-1' ? p.controls || K.defaultControls(p.parameters) : e?.controls || [];
  const mutable = (e) => {
    if (!e || e.primary) throw new Error('Pôvodná šablóna je chránená. Najskôr vytvorte voľnú kópiu.');
    return e;
  };
  function validateEdit(p) {
    const groups = new Set(p.elements.filter(e => e.rigidAssemblyId && !e.rigidOriginal).map(e => e.rigidAssemblyId));
    for (const e of p.elements) if (e.rigidAssemblyId && !groups.has(e.rigidAssemblyId)) { delete e.rigidAssemblyId; delete e.rigidOriginal; delete e.rigidAssemblyName; }
    for (const j of p.connections) if (j.rigidAssemblyId && !groups.has(j.rigidAssemblyId)) delete j.rigidAssemblyId;
    if(p.driveProgram){p.driveProgram.tracks=p.driveProgram.tracks.filter(t=>p.elements.some(e=>e.id===t.elementId&&e.drive));if(!p.driveProgram.tracks.length)delete p.driveProgram;}
    if (p.motionPlan && (p.motionPlan.unit !== K.driveRange(p).unit || p.kind === 'custom' && !p.elements.some((e) => e.drive))) p.motionPlan = null;
    return K.validateProject(p);
  }
  function target(project, key) {
    if (!key) return null;
    if (key.startsWith('d:')) {
      const dimension = project.dimensions.find((d) => d.id === key.slice(2));
      return dimension ? { type: 'dimension', id: dimension.id, dimension } : null;
    }
    if (key.startsWith('j:')) {
      const joint = project.connections.find((j) => j.id === key.slice(2));
      return joint ? { type: 'joint', id: joint.id, joint } : null;
    }
    if (key.startsWith('n:')) {
      const [, elementId, point] = key.split(':'), element = project.elements.find((e) => e.id === elementId);
      return element && pointKeys(element).includes(point) ? { type: 'node', id: key, elementId, point, element } : null;
    }
    if (key.startsWith('p:')) {
      const [, elementId, kind, value] = key.split(':'), element = project.elements.find((e) => e.id === elementId), index = Number(value);
      if (!element) return null;
      if (kind === 'path') return element.type === 'slot' ? { type: 'path', id: key, elementId, element } : null;
      if (kind === 'control' && element.straightGuide) return null;
      const points = kind === 'control' && element.type === 'slot' ? controlPoints(project, element) : kind === 'outline' ? element.outline : null;
      return points && Number.isInteger(index) && index >= 0 && index < points.length ? { type: kind, id: key, elementId, element, index } : null;
    }
    const id = key.startsWith('e:') ? key.slice(2) : key, element = project.elements.find((e) => e.id === id);
    return element ? { type: 'link', id, elementId: id, element } : null;
  }
  const validSelection = (p, ids) => [...new Set(ids)].filter((id) => target(p, id));
  const select = (ids, key, additive = false) => !key ? [] : !additive ? [key] : ids.includes(key) ? ids.filter((id) => id !== key) : [...ids, key];
  const reference = (t) => t?.type === 'node' ? { elementId: t.elementId, point: t.point } : t?.type === 'joint' ? K.copy(t.joint.a.point === 'curve' ? t.joint.b : t.joint.a) : null;
  function root(project, e) {
    return rootReference(project, e).body;
  }
  function rootReference(project, e, point) {
    while (e?.parentId) { point = e.parentPoint; e = project.elements.find((v) => v.id === e.parentId); }
    return { body: e, point };
  }
  const railDriven = (p, e, point) => {
    if (e?.movingRail) return e.drive && ['a', 'b'].includes(point);
    return e?.primary && (e.role === 'carrier' || p.kind === 'drawer' && point === 'b') || (e?.drive || e?.primary) && K.carriagePoints.includes(point);
  };
  // Shaft coupling transfers angle; a support or an eccentric pin permits rotation.
  // Drawing order: explicit z takes precedence. Custom guides sit above plates, below pins and nodes.
  // A motor housing sits behind the parts mounted on its shaft, so a cam on the shaft is visible.
  const layerOf = (e) => Number.isFinite(e.z) ? e.z : e.role === 'motor-housing' ? 1.5 : ({ ground: 0, slot: e.primary ? 1 : 4.5, cam: 2, rail: 2, link: 3, motor: 3.5, panel: 4, bearing: 5, node: 6, 'spring-compression': 4, 'spring-extension': 4, 'piston-push': 4, 'piston-pull': 4 })[e.type] ?? 3;
  function drawOrder(project) {
    return project.elements.map((e, index) => ({ e, index })).sort((a, b) => layerOf(a.e) - layerOf(b.e) || a.index - b.index).map(({ e }) => e);
  }
  // Moves one element a step forward/backward among the parts drawn over it, or to the front/back. Writes explicit z to all.
  function restack(project, id, how) {
    const p = K.copy(project), order = drawOrder(p), index = order.findIndex((e) => e.id === id);
    if (index < 0) throw new Error('Vyberte prvok.');
    const [e] = order.splice(index, 1), to = how === 'front' ? order.length : how === 'back' ? 0 : K.clamp(index + (how === 'forward' ? 1 : -1), 0, order.length);
    if (to === index && ['forward', 'backward'].includes(how)) throw new Error(how === 'forward' ? 'Prvok je už navrchu.' : 'Prvok je už úplne vzadu.');
    order.splice(to, 0, e);
    order.forEach((v, i) => { v.z = i; });
    return K.validateProject(p);
  }
  // Motor output: the shaft with a lever (end B connectable) or the shaft alone.
  function setMotorOutput(project, id, output) {
    const p = K.copy(project), e = p.elements.find((v) => v.id === id && v.type === 'motor');
    if (!e) throw new Error('Vyberte elektromotor.');
    if (output === 'shaft') {
      const onLever = (r) => r?.elementId === id && r.point === 'b';
      const joints = p.connections.filter((j) => onLever(j.a) || onLever(j.b)).length, marks = (p.dimensions || []).filter((d) => [d.a, d.b, d.control].some(onLever)).length + (p.trajectories || []).filter((t) => onLever(t.reference)).length;
      if (joints || marks) throw new Error(`Na páku motora (bod B) je pripojených ${joints} väzieb a ${marks} kót alebo dráh. Presuňte ich na hriadeľ A alebo ich odstráňte.`);
      e.motorOutput = 'shaft';
    } else delete e.motorOutput;
    return K.validateProject(p);
  }
  // The motor shaft axis and the housing centre coincide. A part that should turn with the motor (cam, lever, plate)
  // belongs on the shaft; frames, guides and pins belong on the housing. Lower ranks first among coinciding points.
  function mountRank(project, source, target) {
    const element = project.elements.find((e) => e.id === target?.elementId);
    const turning = source && !source.locked && !source.primary && source.role !== 'motor-housing' && !K.isElastic(source) && !['ground', 'rail', 'slot', 'bearing', 'node'].includes(source.type);
    const shaft = element?.type === 'motor' && target.point === 'a', housing = element?.role === 'motor-housing' && target.point === 'c';
    return shaft ? (turning ? 0 : 2) : housing ? (turning ? 2 : 0) : 1;
  }
  function suggestJoint(project, a, b) {
    const element = r => project.elements.find(e => e.id === r.elementId);
    const guide = [a, b].find(r => r.point === 'curve');
    if (guide) return element(guide)?.type === 'cam' ? 'cam-contact' : element(guide)?.type === 'rail' ? 'prismatic' : 'point-path';
    if ([a, b].some(r => element(r)?.role === 'motor-housing')) return 'fixed';
    const shaft = [a, b].find(r => element(r)?.type === 'motor' && r.point === 'a');
    if (!shaft) return 'revolute';
    const other = element(shaft === a ? b : a), body = root(project, other);
    return body && !body.locked && !body.primary && !['ground', 'bearing', 'node', 'slot', 'rail'].includes(body.type) && !K.isElastic(body) ? 'fixed' : 'revolute';
  }
  function fixed(project, r, visited = new Set()) {
    const identity = nodeKey(r); if (visited.has(identity)) return false; visited.add(identity);
    const e = project.elements.find((v) => v.id === r.elementId), { body, point: rootPoint } = rootReference(project, e, r.point);
    let member = e, port = r.point;
    while (member) {
      if (member.type === 'motor' && member.drive && port !== 'a') return false;
      port = member.parentPoint; member = project.elements.find(v => v.id === member.parentId);
    }
    if (K.isElastic(e)) {
      const mounts = [e[r.point === 'a' ? 'mountA' : 'mountB'], ...project.connections.filter((j) => (j.type || 'revolute') === 'revolute' && [j.a, j.b].some((v) => same(v, r))).map((j) => same(j.a, r) ? j.b : j.a)].filter(Boolean);
      return mounts.some((other) => fixed(project, other, visited));
    }
    if (!body) return false;
    if (body.type === 'rail' && !body.primary) {
      const carriage = K.carriagePoints.includes(rootPoint);
      if (body.movingRail ? carriage : !carriage) return true;
      // A locked guide does not lock its passive carriage (and vice versa).
    } else if (body.type === 'rail' && !railDriven(project, body, rootPoint)) return true;
    if (body.type === 'ground' || (!body.primary && body.locked && !body.drive && body.type !== 'rail') || body.type === 'slot'&&!body.movableGuide) return true;
    if (e === body && body.drive && body.driveMode === 'rotary' && r.point === body.drivePivot) return true;
    return project.connections.some((j) => ['revolute', 'fixed'].includes(j.type || 'revolute') && [j.a, j.b].some((a, i) => {
      if (!same(a, r)) return false;
      const otherRef = [j.b, j.a][i], other = root(project, project.elements.find((v) => v.id === otherRef.elementId));
      if (other?.type === 'rail') return fixed(project, otherRef, visited);
      return other?.type === 'ground' || (!other?.primary && other?.locked);
    }));
  }
  // A passive body can be dragged around a single fixed revolute support, including a hinge on a rigid child.
  function supportPivot(project, body, result) {
    const points = [];
    for (const joint of project.connections) {
      if (joint.rigidAssemblyId || joint.type !== 'revolute') continue;
      const a = root(project, project.elements.find(e => e.id === joint.a.elementId));
      const b = root(project, project.elements.find(e => e.id === joint.b.elementId));
      const other = a === body && b !== body ? joint.b : b === body && a !== body ? joint.a : null;
      if (!other || !fixed(project, other)) continue;
      const point = K.point(result, other);
      if (point && !points.some(p => K.distance(p, point) <= K.TOLERANCE)) points.push(point);
    }
    return points.length === 1 ? points[0] : null;
  }
  function slotJoint(project, body) {
    if (!body || body.primary || body.locked || body.drive || body.type === 'slot' && !body.movableGuide) return null;
    const supports = [];
    for (const joint of project.connections) {
      if (joint.rigidAssemblyId || joint.type !== 'point-path') continue;
      const guide = joint.a.point === 'curve' ? joint.a : joint.b;
      const follower = guide === joint.a ? joint.b : joint.a;
      const slot = project.elements.find(e => e.id === guide.elementId);
      if (slot?.type !== 'slot' || root(project, slot) !== body) continue;
      if (root(project, project.elements.find(e => e.id === follower.elementId)) === body || !fixed(project, follower)) continue;
      supports.push({ guide, follower });
    }
    return supports.length === 1 ? supports[0] : null;
  }
  // One fixed pin on a moving slot leaves two independent coordinates: track position and rotation.
  function slotSupport(project, body, result) {
    const support = slotJoint(project, body);
    if (!support) return null;
    const pose = result.poses[body.id], path = result.poses[support.guide.elementId]?.path, pin = K.point(result, support.follower);
    if (!pose || !pin || !path?.length) return null;
    const frame = { a: pose.controlOrigin || pose.a, angle: pose.angle };
    const local = path.map(point => K.localPoint(frame, point));
    return { pin, path: local, contact: K.nearestOnPath(K.localPoint(frame, pin), local) };
  }
  function slotDragPosition(support, angle, start, pointer, mode) {
    const { pin, path, contact } = support;
    let local = contact;
    if (mode === 'rotate') {
      angle += K.angleOf(pin, pointer) - K.angleOf(pin, start);
    } else {
      const delta = K.rotate({ x: pointer.x - start.x, y: pointer.y - start.y }, -angle);
      local = K.nearestOnPath({ x: contact.x - delta.x, y: contact.y - delta.y }, path);
    }
    const offset = K.rotate(local, angle);
    return { x: pin.x - offset.x, y: pin.y - offset.y, angle };
  }
  function slotDragHandle(support, angle, start) {
    const { pin, path, contact } = support;
    const grab = K.worldPoint({ a: contact, angle: -angle }, { x: start.x - pin.x, y: start.y - pin.y });
    const track = [path[0]];
    for (let i = 1; i < path.length; i++) {
      const closest = K.nearestOnSegment(grab, path[i - 1], path[i]);
      // Split at the closest point so the distance to the grab point is monotone on each interval.
      if (closest.t > 0 && closest.t < 1) track.push({ x: closest.x, y: closest.y });
      track.push(path[i]);
    }
    return { grab, track, contact: K.nearestOnPath(contact, track), angle };
  }
  function moveSlotHandle(pin, handle, pointer) {
    const { grab, track, contact } = handle;
    const radius = K.distance(pin, pointer);
    const distance = point => K.distance(grab, point);
    // Follow the current branch in either direction until the grab radius matches or reaches a local extremum.
    function seek(direction) {
      let point = contact, segment = contact.segment, travel = 0, error = Math.abs(distance(point) - radius);
      for (let i = contact.segment + (direction > 0 ? 1 : 0); i >= 0 && i < track.length && error > 1e-8; i += direction) {
        const end = track[i], length = K.distance(point, end);
        if (length < 1e-8) continue;
        const startRadius = distance(point), endRadius = distance(end);
        if ((startRadius - radius) * (endRadius - radius) <= 0) {
          // A radius match places the grabbed point exactly under the pointer after rotation.
          let lo = 0, hi = 1;
          const at = t => ({ x: K.lerp(point.x, end.x, t), y: K.lerp(point.y, end.y, t) });
          for (let pass = 0; pass < 30; pass++) {
            const mid = (lo + hi) / 2;
            if ((distance(at(mid)) < radius) === (startRadius < endRadius)) lo = mid;
            else hi = mid;
          }
          const t = (lo + hi) / 2;
          return { point: { ...at(t), segment: direction > 0 ? i - 1 : i }, travel: travel + length * t, error: 0 };
        }
        const nextError = Math.abs(endRadius - radius);
        if (nextError > error) break;
        point = end; segment = direction > 0 ? i - 1 : i; travel += length; error = nextError;
      }
      return { point: { ...point, segment }, travel, error };
    }
    const forward = seek(1), backward = seek(-1);
    const closest = forward.error === backward.error ? (forward.travel < backward.travel ? forward : backward)
      : forward.error < backward.error ? forward : backward;
    const local = closest.point;
    let angle = handle.angle;
    if (radius > 1e-8 && distance(local) > 1e-8) {
      const turn = K.angleOf(pin, pointer) - K.angleOf(local, grab) - angle;
      angle += ((turn % 360 + 540) % 360) - 180;
    }
    const offset = K.rotate(local, angle);
    return { contact: local, position: { x: pin.x - offset.x, y: pin.y - offset.y, angle } };
  }
  function status(project, r, samples = []) {
    let member = project.elements.find(v => v.id === r.elementId), port = r.point;
    while (member) {
      if (member.type === 'motor' && member.drive && port !== 'a') return 'driven';
      port = member.parentPoint; member = project.elements.find(v => v.id === member.parentId);
    }
    const { body: e, point } = rootReference(project, project.elements.find((v) => v.id === r.elementId), r.point);
    if (e?.type === 'rail' ? railDriven(project, e, point) : e?.drive || e?.primary && ['input', 'carrier'].includes(e.role)) return 'driven';
    if (e?.primary && samples.length) {
      const first = K.point(samples[0], r);
      return first && samples.every((s) => K.point(s, r) && K.distance(first, K.point(s, r)) < K.TOLERANCE) ? 'fixed' : 'free';
    }
    return fixed(project, r) ? 'fixed' : 'free';
  }
  function removeConnections(p, ids) {
    const removed = new Set(ids);
    const records = p.connections.filter((v) => removed.has(v.id));
    for (const j of records) if (j.builtin) throw new Error('Vstavanú väzbu upravujte vo voľnej kópii.');
    p.connections = p.connections.filter((j) => !removed.has(j.id));
    for (const j of records) {
      if (![j.a.point, j.b.point].includes('curve')) continue;
      const guide = j.a.point === 'curve' ? j.a : j.b, r = j.a.point === 'curve' ? j.b : j.a, e = p.elements.find((e) => e.id === r.elementId);
      if (e?.slotId === guide.elementId && !p.connections.some((j) => (same(j.a, r) && same(j.b, guide)) || (same(j.b, r) && same(j.a, guide)))) e.slotId = '';
    }
    for (const d of p.dimensions) if (removed.has(d.constraintId)) d.constraintId = '';
  }
  function cleanAnchors(p) {
    const used = (id) => p.connections.some((j) => [j.a, j.b].some((r) => r.elementId === id)) ||
      p.elements.some((e) => e.parentId === id || [e.mountA, e.mountB].some((r) => r?.elementId === id)) ||
      p.dimensions.some((d) => [d.a, d.b, d.control].some((r) => r?.elementId === id)) || p.trajectories.some((t) => t.reference.elementId === id);
    p.elements = p.elements.filter((e) => e.role !== 'canvas-anchor' || used(e.id));
  }
  function anchor(p, r, at) {
    const e = { ...K.makeElement('node', at.x, at.y), locked: true, visible: false, radius: 3, role: 'canvas-anchor', name: 'Ukotvenie uzla' };
    p.elements.push(e);
    p.connections.push({ id: K.uid(), a: K.copy(r), b: { elementId: e.id, point: 'a' }, type: 'revolute', value: 0, builtin: false, name: 'Pevný bod, voľné otáčanie' });
  }
  function detach(p, e, poses) {
    if(e.rigidOriginal)throw new Error('Diel patrí do pevnej zostavy. Najskôr použite Rozpojiť zostavu.');
    if (!e.parentId) return;
    const pose = poses[e.id];
    e.x = (pose.controlOrigin || pose.a).x; e.y = (pose.controlOrigin || pose.a).y; e.angle = pose.angle; e.parentId = ''; e.parentPoint = 'a';
  }
  function storePose(e, result) {
    const pose = result.poses[e.id], parent = result.poses[e.parentId], origin = pose.controlOrigin || pose.a;
    const at = parent ? K.rotate({ x: origin.x - parent[e.parentPoint].x, y: origin.y - parent[e.parentPoint].y }, -parent.angle) : origin;
    e.x = at.x; e.y = at.y; e.angle = pose.angle - (parent?.angle || 0);
    if (e.type === 'rail') e.carriageOffset = K.localPoint({ a: pose.a, angle: pose.angle }, pose.c).x;
  }
  function setRailMotion(project, id, moving, result = poseOf(project)) {
    const p = K.copy(project), e = mutable(p.elements.find((v) => v.id === id));
    if (e.type !== 'rail' || e.parentId || p.kind !== 'custom') throw new Error('Režim samostatného vedenia upravte vo vlastnom modeli alebo vo voľnej kópii.');
    if (!p.driveProgram && p.elements.some((v) => v.drive && v.id !== id)) throw new Error('Vedenie potrebuje jediný lineárny pohon. Najskôr vypnite druhý pohon.');
    storePose(e, result); e.movingRail = !!moving; e.drive = true; e.locked = false;
    // Rebase the drive so switching modes retains the displayed geometry at the current input.
    const range = K.driveRange(p), travel = K.railTravel(p, e, result.motion ?? range.min);
    if (moving) { const offset = K.along({ x: 0, y: 0 }, travel, e.angle); e.x += offset.x; e.y += offset.y; }
    e.carriageOffset -= travel;
    const released = moving ? ['a', 'b'] : K.carriagePoints;
    removeConnections(p, p.connections.filter((j) => ['revolute', 'fixed'].includes(j.type) && [j.a, j.b].some((r, i) => {
      if (r.elementId !== id || !released.includes(r.point)) return false;
      const other = root(p, p.elements.find((v) => v.id === [j.b, j.a][i].elementId));
      return other?.locked || other?.type === 'ground';
    })).map((j) => j.id));
    cleanAnchors(p); return validateEdit(p);
  }
  function addNode(project, at, locked = false) {
    const p = K.copy(project);
    p.elements.push({ ...K.makeElement('node', at.x, at.y), length: 1, radius: 3, locked, name: locked ? 'Pevný bod' : 'Voľný uzol' });
    return validateEdit(p);
  }
  function disconnect(project, r, result = poseOf(project)) {
    const p = K.copy(project), e = mutable(p.elements.find((v) => v.id === r.elementId));
    removeConnections(p, p.connections.filter((j) => same(j.a, r) || same(j.b, r)).map((j) => j.id));
    if (['bearing', 'node'].includes(e.type)) { detach(p, e, result.poses); e.slotId = ''; }
    cleanAnchors(p);
    return validateEdit(p);
  }
  function disconnectBody(project, id, result = poseOf(project)) {
    const p = K.copy(project), e = mutable(p.elements.find((v) => v.id === id)), family = new Set([id]);
    for (let pass = 0; pass < p.elements.length; pass++) for (const child of p.elements) if (family.has(child.parentId)) family.add(child.id);
    removeConnections(p, p.connections.filter((j) => [j.a, j.b].some((r) => family.has(r.elementId))).map((j) => j.id));
    detach(p, e, result.poses);
    for (const member of p.elements.filter((v) => family.has(v.id))) if (member.type === 'bearing') member.slotId = '';
    cleanAnchors(p);
    return validateEdit(p);
  }
  function setBodyMobility(project, id, free, result = poseOf(project), disconnect = false) {
    const p = K.copy(project), selected = mutable(p.elements.find(e => e.id === id));
    const body = selected.rigidAssemblyId ? root(p, selected) : selected;
    if (K.isElastic(body) || body.type === 'rail') {
      throw new Error('Tento prvok má vnútorný pohyb. Upravte jeho montážne body alebo vozík.');
    }
    detach(p, body, result.poses);
    storePose(body, result);
    body.drive = false;
    body.locked = !free;
    if (body.type === 'slot') {
      body.movableGuide = free;
      if (free && body.mass <= 0) body.mass = .1;
    }
    if (free && body.type === 'ground') body.type = 'link';
    if (free) {
      const family = new Set([body.id]);
      for (let pass = 0; pass < p.elements.length; pass++) {
        const size = family.size;
        for (const e of p.elements) if (family.has(e.parentId)) family.add(e.id);
        if (size === family.size) break;
      }
      const outside = p.connections.filter(j => {
        const a = family.has(j.a.elementId), b = family.has(j.b.elementId);
        if (a === b) return false;
        const other = p.elements.find(e => e.id === (a ? j.b.elementId : j.a.elementId));
        return disconnect || other?.role === 'canvas-anchor';
      });
      removeConnections(p, outside.map(j => j.id));
      if (disconnect) {
        for (const e of p.elements) {
          if (e.slotId && family.has(e.id) !== family.has(e.slotId)) e.slotId = '';
        }
      }
    }
    cleanAnchors(p);
    return validateEdit(p);
  }
  function toggleBodyFixed(project, id, result = poseOf(project)) {
    const e = project.elements.find(e => e.id === id);
    const body = e?.rigidAssemblyId ? root(project, e) : e;
    const fixed = body?.locked || body?.type === 'ground' || body?.type === 'slot' && !body.movableGuide;
    return setBodyMobility(project, id, !!fixed, result);
  }
  function setJoint(project, r, options) {
    if (options.type === 'free') return disconnect(project, r);
    const p = K.copy(project);
    mutable(p.elements.find((e) => e.id === r.elementId));
    const other = options.other;
    if (!other || other.elementId === r.elementId) throw new Error('Vyberte bod alebo vedenie na inom telese.');
    let j = options.id ? p.connections.find((v) => v.id === options.id) : p.connections.find((v) => (same(v.a, r) && same(v.b, other)) || (same(v.b, r) && same(v.a, other)));
    if (j?.builtin) throw new Error('Vstavanú väzbu upravujte vo voľnej kópii.');
    if (!j) { j = { id: K.uid() }; p.connections.push(j); }
    else if (j.type !== options.type || !((same(j.a, r) && same(j.b, other)) || (same(j.a, other) && same(j.b, r)))) {
      removeConnections(p, [j.id]); p.connections.push(j); j.limitMin = null; j.limitMax = null;
    } else if (j.type === 'revolute' && !same(j.a, r) && j.limitMin != null) {
      [j.limitMin, j.limitMax] = [-j.limitMax, -j.limitMin];
    }
    Object.assign(j, { a: K.copy(r), b: K.copy(other), type: options.type, value: options.value ?? 0, name: E.constraintNames[options.type], builtin: false });
    cleanAnchors(p);
    K.fitElasticRanges(p, [r.elementId, other.elementId]);
    return validateEdit(p);
  }
  // Replace only the endpoint joint between this bearing and slot. Other supports remain active.
  function setPinSlot(project, pin, slotId, jointId = '') {
    const bearing = project.elements.find(e => e.id === pin.elementId);
    const guide = project.elements.find(e => e.id === slotId);
    if (bearing?.type !== 'bearing' || pin.point !== 'a' || guide?.type !== 'slot' || root(project, bearing) === root(project, guide)) {
      throw new Error('Vyberte čap a kulisu na rôznych telesách.');
    }
    const samePair = j => [j.a, j.b].some(r => same(r, pin)) && [j.a, j.b].some(r => r.elementId === slotId);
    const previous = project.connections.find(j => j.id === jointId) || project.connections.find(j => samePair(j) && j.type === 'point-path');
    if (previous?.rigidAssemblyId) throw new Error('Najskôr rozpojte tuhú zostavu.');
    const next = K.copy(project);
    removeConnections(next, next.connections.filter(j => samePair(j) && j.id !== previous?.id && ['revolute', 'fixed', 'point-path'].includes(j.type)).map(j => j.id));
    const editedPin = next.elements.find(e => e.id === bearing.id);
    if (editedPin.slotId === slotId) editedPin.slotId = '';
    const pinRoot = root(next, editedPin), guideRoot = root(next, next.elements.find(e => e.id === slotId));
    const canAlign = body => {
      if (body.primary || body.locked || body.drive || ['ground', 'rail'].includes(body.type) || body.type === 'slot' && !body.movableGuide) return false;
      const family = new Set(next.elements.filter(e => root(next, e) === body).map(e => e.id));
      if (next.elements.some(e => e.slotId && family.has(e.id) !== family.has(e.slotId) || [e.mountA, e.mountB].some(r => family.has(r?.elementId)))) return false;
      return !next.connections.some(j => !j.rigidAssemblyId && j.id !== previous?.id && family.has(j.a.elementId) !== family.has(j.b.elementId));
    };
    const design = poseOf(next), at = K.point(design, pin);
    const nearest = K.nearestOnPath(at, design.poses[slotId].path);
    // Seat a loose pin or guide without changing its angle. The solver handles already constrained assemblies.
    if (nearest.distance > K.toleranceOf(next)) {
      const moving = canAlign(pinRoot) ? pinRoot : canAlign(guideRoot) ? guideRoot : null;
      if (moving) {
        const sign = moving === pinRoot ? 1 : -1;
        moving.x += sign * (nearest.x - at.x);
        moving.y += sign * (nearest.y - at.y);
      }
    }
    return setJoint(next, pin, { other: { elementId: slotId, point: 'curve' }, type: 'point-path', id: previous?.id });
  }
  function toggleFixed(project, references, result = poseOf(project)) {
    const rail = references.length === 1 && project.elements.find((e) => e.id === references[0].elementId);
    if (rail?.type === 'rail' && !rail.primary && fixed(project, references[0])) {
      if (['a', 'b'].includes(references[0].point)) return setRailMotion(project, rail.id, true, result);
      if (rail.movingRail && K.carriagePoints.includes(references[0].point)) return setRailMotion(project, rail.id, false, result);
    }
    const p = K.copy(project), shouldFix = !references.every((r) => fixed(project, r));
    // Stopping a motor freezes its displayed pose and retains its ground pivot.
    for (const driver of p.elements.filter((e) => e.drive && !e.primary)) {
      if (!shouldFix || !references.some((r) => root(p, p.elements.find((e) => e.id === r.elementId))?.id === driver.id &&
        (driver.driveMode === 'linear' || K.distance(K.point(result, r), result.poses[driver.id][driver.drivePivot]) > K.EPS))) continue;
      const pivot = { elementId: driver.id, point: driver.drivePivot };
      const supported = p.connections.some((j) => ['revolute', 'fixed'].includes(j.type) && (same(j.a, pivot) || same(j.b, pivot)) && fixed(p, same(j.a, pivot) ? j.b : j.a));
      storePose(driver, result); driver.drive = false;
      if (driver.driveMode === 'rotary' && !supported) anchor(p, pivot, K.point(result, pivot));
    }
    for (const r of references) {
      const e = mutable(p.elements.find((v) => v.id === r.elementId));
      if (shouldFix && fixed(p, r)) continue;
      if (!shouldFix && !fixed(p, r)) continue;
      const parent = root(p, e);
      if ((shouldFix && !e.parentId) || (e.drive && e.driveMode === 'rotary' && e.drivePivot === r.point)) storePose(e, result);
      if (!shouldFix && e.parentId && (parent.locked || parent.type === 'ground') && ['node', 'bearing'].includes(e.type)) detach(p, e, result.poses);
      if (!shouldFix && e.type === 'rail' && K.carriagePoints.includes(r.point)) {
        if (p.kind !== 'custom' || p.elements.some((v) => v.drive && v.id !== e.id)) throw new Error('Obnovenie vozíka vyžaduje vlastný model bez ďalšieho nezávislého pohonu.');
        e.drive = true;
      } else if (['node', 'bearing'].includes(e.type) && !e.parentId) { e.locked = shouldFix; if (shouldFix) e.drive = false; }
      else if (shouldFix) {
        if (e.drive) e.drive = false;
        anchor(p, r, K.point(result, r));
      } else {
        if (e.drive && e.driveMode === 'rotary' && e.drivePivot === r.point) e.drive = false;
        if (e.locked || e.type === 'ground'||e.type==='slot'&&!e.movableGuide) {
          if (e.type==='rail') throw new Error('Vedenie je pevné teleso. Uvoľnite pripojený posúvač, nie samotné vedenie.');
          if(e.type==='slot')e.movableGuide=true;
          e.locked = false;
          if (e.type === 'ground') e.type = 'link';
          for (const key of pointKeys(e).filter((key) => key !== r.point)) anchor(p, { elementId: e.id, point: key }, result.poses[e.id][key]);
        }
      }
      if (!shouldFix) removeConnections(p, p.connections.filter((j) => {
        if (!['revolute', 'fixed'].includes(j.type) || (!same(j.a, r) && !same(j.b, r))) return false;
        const other = root(p, p.elements.find((v) => v.id === (same(j.a, r) ? j.b : j.a).elementId));
        return other?.locked || other?.type === 'ground';
      }).map((j) => j.id));
    }
    cleanAnchors(p);
    return validateEdit(p);
  }
  function deleteSelection(project, keys, result = poseOf(project)) {
    const p = K.copy(project), removed = new Set(), joints = [], dimensions = new Set(), parts = [];
    for (const key of new Set(keys)) {
      const t = target(p, key); if (!t) continue;
      if (t.type === 'joint') joints.push(t.id);
      else if (t.type === 'dimension') dimensions.add(t.id);
      else if (['control', 'outline'].includes(t.type)) parts.push(t);
      else removed.add(mutable(t.element).id);
    }
    const assemblies=new Set([...removed].map(id=>p.elements.find(e=>e.id===id)?.rigidAssemblyId).filter(Boolean)),family=new Set(p.elements.filter(e=>assemblies.has(e.rigidAssemblyId)).map(e=>e.id));
    for(let pass=0;pass<p.elements.length;pass++)for(const e of p.elements)if(family.has(e.parentId))family.add(e.id);
    for(const id of family)removed.add(id);
    for (const t of parts.sort((a, b) => b.index - a.index)) if (!removed.has(t.elementId)) erasePart(mutable(p.elements.find((e) => e.id === t.elementId)), t.index, t.type === 'outline');
    const owned = p.dimensions.filter((d) => dimensions.has(d.id)).map((d) => d.constraintId).filter(Boolean);
    p.dimensions = p.dimensions.filter((d) => !dimensions.has(d.id));
    joints.push(...owned.filter((id) => !p.dimensions.some((d) => d.constraintId === id) && p.connections.some((j) => j.id === id && !j.builtin)));
    removeConnections(p, [...joints, ...p.connections.filter((j) => [j.a, j.b].some((r) => removed.has(r.elementId))).map((j) => j.id)]);
    for (const e of p.elements) {
      if (!removed.has(e.id) && removed.has(e.parentId)) detach(p, e, result.poses);
      if (removed.has(e.slotId)) e.slotId = '';
      for (const key of ['mountA', 'mountB']) if (removed.has(e[key]?.elementId)) e[key] = null;
    }
    p.elements = p.elements.filter((e) => !removed.has(e.id));
    p.dimensions = p.dimensions.filter((d) => ![d.a, d.b, d.control].some((r) => removed.has(r?.elementId)));
    p.trajectories = p.trajectories.filter((t) => !removed.has(t.reference.elementId));
    cleanAnchors(p);
    return validateEdit(p);
  }
  function coordinates(p, r, at, result) {
    const e = mutable(p.elements.find((v) => v.id === r.elementId)), pose = result.poses[e.id];
    if (!pose?.[r.point] || !Number.isFinite(at.x) || !Number.isFinite(at.y) || (at.z != null && at.z !== 0)) throw new Error('Zadajte platné X a Y; v 2D musí byť Z = 0.');
    const parent = result.poses[e.parentId], parentAngle = parent?.angle || 0;
    const housing = e.type === 'motor' && r.point === 'a' && p.elements.find(v => v.id === e.parentId && v.role === 'motor-housing');
    if (housing) {
      if (housing.locked) throw new Error('Najskôr uvoľnite kryt motora.');
      const host = result.poses[housing.parentId], delta = K.rotate({ x: at.x - pose.a.x, y: at.y - pose.a.y }, -(host?.angle || 0));
      housing.x += delta.x; housing.y += delta.y; return;
    }
    const localOrigin = (point) => parent ? K.rotate({ x: point.x - parent[e.parentPoint].x, y: point.y - parent[e.parentPoint].y }, -parentAngle) : point;
    if (e.type === 'rail' && K.carriagePoints.includes(r.point)) {
      const delta = { x: at.x - pose[r.point].x, y: at.y - pose[r.point].y }, axis = K.along({ x: 0, y: 0 }, 1, pose.angle);
      const travel = delta.x * axis.x + delta.y * axis.y;
      if (!e.drive && !e.movingRail) e.carriageOffset = K.clamp(e.carriageOffset + travel, 0, e.length);
      else {
        // Repositioning a driven guide by its mounting point is a geometry edit.
        e.carriageOffset += travel;
        const v = K.rotate({ x: delta.x - travel * axis.x, y: delta.y - travel * axis.y }, -parentAngle);
        e.x += v.x; e.y += v.y;
      }
      return;
    }
    if (K.isElastic(e) && K.elasticMount(p, e, r.point)) throw new Error('Montážny bod je pripojený. Najskôr ho odpojte alebo upravte nosné teleso.');
    if (e.type === 'slot') {
      e.controls[r.point === 'a' ? 0 : e.controls.length - 1] = K.localPoint({ a: pose.controlOrigin, angle: pose.angle }, at);
      if (e.curveSemicircle) e.curveRadius = K.distance(e.controls[0], e.controls[1]) / 2;
    } else if (['bearing', 'node'].includes(e.type) || ['cam', 'motor'].includes(e.type) && r.point === 'a') {
      const v = localOrigin(at); e.x = v.x; e.y = v.y;
    } else if (r.point === 'c') e.localC = K.localPoint(pose, at);
    else {
      const a = r.point === 'a' ? at : pose.a, b = r.point === 'b' ? at : pose.b, v = localOrigin(a);
      e.x = v.x; e.y = v.y;
      if (e.type.startsWith('piston-')) K.resizePiston(e, K.distance(a, b)); else e.length = K.distance(a, b);
      e.angle = K.angleOf(a, b) - parentAngle;
    }
    for (const j of p.connections.filter((j) => same(j.a, r) || same(j.b, r))) {
      const other = p.elements.find((v) => v.id === (same(j.a, r) ? j.b : j.a).elementId);
      if (other?.role === 'canvas-anchor') { other.x = at.x; other.y = at.y; }
    }
  }
  function erasePart(e, index, outline = false) {
    const points = outline ? e.outline : e.controls, minimum = outline ? 3 : e.curveKind === 'spline' ? 4 : 2;
    if (!outline && e.type !== 'slot' || !points || !Number.isInteger(index) || index < 0 || index >= points.length) throw new Error('Vyberte existujúci riadiaci bod alebo vrchol.');
    if (points.length <= minimum) throw new Error(`Profil musí mať aspoň ${minimum} body. Tento bod už nemožno odstrániť.`);
    points.splice(index, 1);
    if (outline) K.validateOutline(points);
  }
  function removeControl(project, id, index) {
    const p = K.copy(project), e = mutable(p.elements.find((e) => e.id === id));
    erasePart(e, index); return validateEdit(p);
  }
  function setControlPoint(project, id, index, at, outline = false) {
    const p = K.copy(project), e = mutable(p.elements.find((e) => e.id === id)), points = outline ? e.outline : e.controls;
    if (!outline && e.type !== 'slot' || !points || !Number.isInteger(index) || index < 0 || index >= points.length || !Number.isFinite(at?.x) || !Number.isFinite(at?.y)) throw new Error('Vyberte existujúci bod a platné lokálne X/Y.');
    points[index] = { x: at.x, y: at.y };
    if (outline) K.validateOutline(points);
    else if (e.curveSemicircle) e.curveRadius = K.distance(points[0], points[1]) / 2;
    return validateEdit(p);
  }
  function insertControl(project, id, at = null, index = null, result = poseOf(project)) {
    const p = K.copy(project), e = mutable(p.elements.find((e) => e.id === id)), pose = result.poses[id], points = e.controls;
    if (e.type !== 'slot' || e.curveKind === 'arc' || points.length >= (e.curveKind === 'polyline' ? 1001 : 32)) throw new Error('Do oblúka bod nepridávajte; Bézier a spline majú najviac 32 bodov.');
    if (index == null) {
      let fraction = .5, minimum = Infinity;
      if (at) for (let i = 1; i < pose.path.length; i++) {
        const nearest = K.nearestOnSegment(at, pose.path[i - 1], pose.path[i]);
        if (nearest.distance < minimum) { minimum = nearest.distance; fraction = (i - 1 + nearest.t) / (pose.path.length - 1); }
      }
      index = Math.max(1, Math.min(points.length - 1, Math.floor(fraction * (points.length - 1)) + 1));
    }
    if (!Number.isInteger(index) || index < 0 || index > points.length) throw new Error('Poradie nového riadiaceho bodu je neplatné.');
    let local;
    if (at) {
      if (!Number.isFinite(at.x) || !Number.isFinite(at.y)) throw new Error('Bod musí mať platné X/Y.');
      local = K.localPoint({ a: pose.controlOrigin || pose.a, angle: pose.angle }, at);
    } else {
      const a = points[Math.max(0, index - 1)], b = points[Math.min(points.length - 1, index)], adjacent = index === points.length ? points.at(-2) : points[1];
      local = index === 0 || index === points.length ? { x: a.x + (a.x - adjacent.x) / 2, y: a.y + (a.y - adjacent.y) / 2 } : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
    points.splice(index, 0, local);
    return validateEdit(p);
  }
  function semicircle(project, id, radius = null, side = null, result = poseOf(project)) {
    const p = K.copy(project), e = mutable(p.elements.find((e) => e.id === id));
    if (e.type !== 'slot') throw new Error('Na polkruh možno previesť vodiacu kulisu.');
    const a = e.controls[0], b = e.controls.at(-1), length = K.distance(a, b);
    if (length < K.EPS || radius != null && (!Number.isFinite(radius) || radius <= 0 || radius > 5000)) throw new Error('Polkruh potrebuje rôzne konce a kladný polomer do 5000 mm.');
    radius ??= length / 2;
    if (side == null) {
      const pose = result.poses[id], mid = K.localPoint({ a: pose.controlOrigin || pose.a, angle: pose.angle }, pose.path[Math.floor(pose.path.length / 2)]);
      side = e.curveSemicircle ? e.curveSide : (b.x - a.x) * (mid.y - a.y) - (b.y - a.y) * (mid.x - a.x) < 0 ? -1 : 1;
    }
    if (![1, -1].includes(side)) throw new Error('Vyberte jednu z dvoch strán tetivy.');
    e.controls = [{ ...a }, { x: a.x + (b.x - a.x) * 2 * radius / length, y: a.y + (b.y - a.y) * 2 * radius / length }];
    e.curveKind = 'arc'; e.curveRadius = radius; e.curveSide = side; e.curveSemicircle = true;
    return validateEdit(p);
  }
  function setCoordinates(project, r, at, result = poseOf(project)) {
    const p = K.copy(project); coordinates(p, r, at, result); return validateEdit(p);
  }
  function transformPoints(project, references, transform, result = poseOf(project)) {
    let p = K.copy(project);
    const desired = references.map((r) => ({ r, at: transform(K.point(result, r), r) }));
    const depth = (r) => {
      let e = project.elements.find((v) => v.id === r.elementId), n = 0;
      while (e?.parentId) { n++; e = project.elements.find((v) => v.id === e.parentId); }
      return n;
    };
    desired.sort((a, b) => depth(a.r) - depth(b.r));
    for (const { r, at } of desired) coordinates(p, r, at, E.design(p, result.motion ?? K.driveRange(p).min));
    return validateEdit(p);
  }
  function translate(project, keys, delta, result = poseOf(project)) {
    let p = K.copy(project);
    const bodies = new Set(keys.map((key) => target(p, key)).filter((t) => ['link', 'path'].includes(t?.type)).map((t) => t.elementId));
    for (const id of [...bodies]) {
      const e = p.elements.find(v => v.id === id), housing = e.type === 'motor' && p.elements.find(v => v.id === e.parentId && v.role === 'motor-housing');
      if (housing) { bodies.delete(id); bodies.add(housing.id); }
    }
    for (const id of [...bodies]) { const e = p.elements.find(v => v.id === id); if (e.rigidAssemblyId) { bodies.delete(id); bodies.add(root(p,e).id); } }
    const carried = (e) => {
      while (e?.parentId) {
        if (bodies.has(e.parentId)) return true;
        e = project.elements.find((v) => v.id === e.parentId);
      }
      return false;
    };
    for (const id of bodies) {
      const e = mutable(p.elements.find((v) => v.id === id));
      if (e.locked || e.type === 'ground' || carried(e) || K.isElastic(e) && ['a', 'b'].some((key) => K.elasticMount(p, e, key))) continue;
      const parent = result.poses[e.parentId], v = parent ? K.rotate(delta, -parent.angle) : delta;
      e.x += v.x; e.y += v.y;
    }
    const refs = keys.map((key) => reference(target(project, key))).filter((r) => r && !bodies.has(r.elementId) && !carried(project.elements.find((e) => e.id === r.elementId)) && !fixed(project, r));
    if (refs.length) p = transformPoints(p, refs, (at) => ({ x: at.x + delta.x, y: at.y + delta.y }), result);
    return validateEdit(p);
  }
  function setDriver(project, r, options, result = poseOf(project)) {
    if (project.kind !== 'custom') throw new Error('Zmenu pohonu vykonajte vo voľnej kópii šablóny.');
    const p = K.copy(project), e = mutable(p.elements.find((v) => v.id === r.elementId));
    const housing = e.type === 'motor' && p.elements.find(v => v.id === e.parentId && v.role === 'motor-housing');
    if (e.parentId && !housing || K.isElastic(e) || (e.type==='ground'||e.type==='slot'&&!e.movableGuide)) throw new Error('Vyberte samostatný pohyblivý uzol alebo rameno.');
    if (!options.enabled) { if (['rail', 'slot'].includes(e.type) || housing) storePose(e, result); e.drive = false; return validateEdit(p); }
    if(['cam','motor'].includes(e.type)){r={elementId:e.id,point:'a'};for(const j of p.connections){if(j.type!=='fixed')continue;const other=same(j.a,r)?j.b:same(j.b,r)?j.a:null;const body=other&&p.elements.find(v=>v.id===other.elementId);if(body&&(body.type==='ground'||body.locked)){j.type='revolute';j.value=0;}}}
    const linear = options.mode === 'linear', min = options.min, max = options.max;
    if (!Number.isFinite(options.speed) || !(max > min)) throw new Error('Pohon vyžaduje konečnú rýchlosť a zoradené limity.');
    if (!linear && !(['link', 'panel', 'cam', 'motor'].includes(e.type)||e.type==='slot'&&e.movableGuide)) throw new Error('Otočný pohon vyžaduje rameno, panel alebo vačku.');
    if (linear && ['cam','motor'].includes(e.type)) throw new Error('Vačka používa otočný pohon.');
    if (linear && min < 0) throw new Error('Začiatok lineárneho zdvihu nesmie byť záporný.');
    delete p.driveProgram;
    for (const body of p.elements) body.drive = false;
    Object.assign(e, { drive: true, locked: false, driveMode: linear ? 'linear' : 'rotary', drivePivot: linear ? 'a' : r.point, driveSpeed: options.speed, continuous: ['cam','motor'].includes(e.type)&&(options.continuous==null?e.continuous===true:options.continuous===true), driveAngle: options.angle || 0 });
    if (linear) {
      p.parameters.travelMin = min; p.parameters.travelMax = max; e.stroke = max - min;
      const at = result.poses[e.id].controlOrigin || result.poses[e.id].a;
      e.x = at.x; e.y = at.y;
      if (e.type === 'rail') e.carriageOffset = K.localPoint({ a: result.poses[e.id].a, angle: result.poses[e.id].angle }, result.poses[e.id].c).x;
    } else {
      p.parameters.rotationMin = min; p.parameters.rotationMax = max;
      const support=['cam','motor'].includes(e.type)&&p.connections.find(j=>['revolute','fixed'].includes(j.type)&&[j.a,j.b].some(ref=>same(ref,r))&&(()=>{const other=same(j.a,r)?j.b:j.a,body=root(p,p.elements.find(v=>v.id===other.elementId));return body&&(body.locked||body.type==='ground');})());
      const pivot = support ? K.point(result, same(support.a, r) ? support.b : support.a) : K.point(result, r);
      const local = e.type === 'slot'
        ? e.controls[r.point === 'b' ? e.controls.length - 1 : 0]
        : r.point === 'c' ? e.localC || { x: e.bearingOffset, y: 0 } : { x: r.point === 'b' ? e.length : 0, y: 0 };
      e.angle = result.poses[e.id].angle - min;
      const v = K.rotate(local, e.angle); e.x = pivot.x - v.x; e.y = pivot.y - v.y;
      if (housing) {
        const parent = result.poses[housing.id], at = K.localPoint({ a: parent[e.parentPoint], angle: parent.angle }, pivot);
        e.x = at.x; e.y = at.y; e.angle -= parent.angle;
      }
    }
    return validateEdit(p);
  }
  // The housing is a real rigid member: its mounting joints never constrain rotor angle.
  // Keep the rotor ID so existing shaft joints, dimensions and traces remain valid.
  function separateMotor(project, id) {
    const p = K.copy(project), e = mutable(p.elements.find(v => v.id === id));
    if (e.type !== 'motor') throw new Error('Vyberte elektromotor.');
    if (p.elements.find(v => v.id === e.parentId)?.role === 'motor-housing') return validateEdit(p);
    if (p.elements.length >= 120) throw new Error('Na kryt motora je potrebné jedno voľné miesto v projekte.');
    const diameter = e.motorDiameter, span = diameter * .7, offset = K.rotate({ x: span / 2, y: 0 }, e.angle);
    const housing = { ...K.makeElement('panel', e.x - offset.x, e.y - offset.y),
      name: `${e.name} · kryt`, role: 'motor-housing', angle: e.angle, length: span, width: diameter,
      localC: { x: span / 2, y: 0 }, bearingOffset: span / 2, parentId: e.parentId, parentPoint: e.parentPoint,
      locked: e.locked, group: e.group, plane: e.plane, color: e.color, mass: e.mass,
      outline: Array.from({ length: 48 }, (_, i) => ({ x: span / 2 + diameter / 2 * Math.cos(i * Math.PI / 24), y: diameter / 2 * Math.sin(i * Math.PI / 24) })) };
    p.elements.splice(p.elements.indexOf(e), 0, housing);
    Object.assign(e, { parentId: housing.id, parentPoint: 'c', x: 0, y: 0, angle: 0, locked: false, mass: 0 });
    return validateEdit(p);
  }
  function resizeMotorHousing(project, id) {
    const p = K.copy(project), motor = p.elements.find(e => e.id === id);
    if (motor?.type !== 'motor') throw new Error('Vyberte elektromotor.');
    const housing = p.elements.find(e => e.id === motor.parentId && e.role === 'motor-housing');
    if (housing && Math.abs(housing.width - motor.motorDiameter) > K.EPS) {
      const ratio = motor.motorDiameter / housing.width, center = housing.localC || {x:housing.bearingOffset,y:0};
      const offset = K.rotate({x:center.x*(1-ratio),y:center.y*(1-ratio)},housing.angle);
      housing.x += offset.x; housing.y += offset.y;
      housing.length *= ratio; housing.bearingOffset *= ratio; housing.width = motor.motorDiameter;
      housing.localC = {x:center.x*ratio,y:center.y*ratio};
      housing.outline = housing.outline.map(p => ({x:p.x*ratio,y:p.y*ratio}));
    }
    return validateEdit(p);
  }
  function rigidMembers(project, keys) {
    const ids = keys.map(key => target(project,key)).flatMap(t => t?.elementId ? [t.elementId] : t?.joint ? [t.joint.a.elementId,t.joint.b.elementId] : []);
    return [...new Set(ids.map(id => root(project,project.elements.find(e=>e.id===id))?.id).filter(Boolean))];
  }
  function bindRigid(project, keys, name = 'Pevná zostava', result = poseOf(project), options = {}) {
    if (project.kind !== 'custom') throw new Error('Pevnú zostavu vytvorte vo vlastnom modeli alebo vo voľnej kópii.');
    const p = K.copy(project), ids = rigidMembers(p,keys), members = ids.map(id => mutable(p.elements.find(e=>e.id===id)));
    if (members.length < 2) throw new Error('Vyberte aspoň dve samostatné telesá.');
    if (members.some(e=>K.isElastic(e)||e.type==='rail')) throw new Error('Pružina, piest a vedenie obsahujú pohyblivé časti. Vyberte ich montážne telesá.');
    if (members.some(e=>e.rigidAssemblyId)) throw new Error('Najskôr rozpojte pôvodnú pevnú zostavu.');
    if (project.driveProgram && members.some(e=>e.drive)) throw new Error('Pred pevným spojením vypnite časový program vybraných pohonov.');
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 60) throw new Error('Názov zostavy musí mať 1 až 60 znakov.');
    if(options.free&&members.some(e=>e.type==='ground'))throw new Error('Pevný rám nemôže byť súčasťou voľnej zostavy. Vyberte pohyblivé telesá.');
    members.sort((a,b)=>Number(!options.free&&(b.locked||b.type==='ground'))-Number(!options.free&&(a.locked||a.type==='ground'))||Number(b.drive)-Number(a.drive)||Number(a.type==='slot')-Number(b.type==='slot'));
    const host = members[0], pose = result.poses[host.id], group = K.uid(), family = new Set(ids);
    for(let pass=0;pass<p.elements.length;pass++) for(const e of p.elements) if(family.has(e.parentId))family.add(e.id);
    for (const e of members) {
      e.rigidAssemblyId = group; e.rigidAssemblyName = name.trim();
      if (e === host){if(options.free){e.rigidRootOriginal={locked:e.locked,...(e.movableGuide?{movableGuide:true}:{})};e.locked=false;if(e.type==='slot')e.movableGuide=true;}continue;}
      const shown = result.poses[e.id], local = K.localPoint(pose,shown.controlOrigin||shown.a);
      e.rigidOriginal = {locked:e.locked,drive:e.drive,...(e.movableGuide?{movableGuide:true}:{})};
      Object.assign(e,{parentId:host.id,parentPoint:'a',x:local.x,y:local.y,angle:shown.angle-pose.angle,locked:false,drive:false});
    }
    for (const j of p.connections) if (family.has(j.a.elementId) && family.has(j.b.elementId)) j.rigidAssemblyId = group;
    return validateEdit(p);
  }
  function unbindRigid(project, id, result = poseOf(project)) {
    const p = K.copy(project), selected = p.elements.find(e=>e.id===id), group = selected?.rigidAssemblyId;
    if (!group) throw new Error('Vyberte člen pevnej zostavy.');
    const restored = p.elements.filter(e=>e.rigidAssemblyId===group), busy = p.elements.some(e=>e.drive && e.rigidAssemblyId!==group);
    for (const e of restored) {
      if (e.rigidOriginal) {
        const previous = e.rigidOriginal, shown = result.poses[e.id];
        Object.assign(e,{parentId:'',parentPoint:'a',x:(shown.controlOrigin||shown.a).x,y:(shown.controlOrigin||shown.a).y,angle:shown.angle,locked:previous.locked,...(e.type==='slot'?{movableGuide:!!previous.movableGuide}:{}),drive:previous.drive&&!busy});
        if (e.drive && e.driveMode!=='linear') e.angle -= result.motion || 0;
      }
      if(e.rigidRootOriginal){e.locked=e.rigidRootOriginal.locked;if(e.type==='slot')e.movableGuide=!!e.rigidRootOriginal.movableGuide;delete e.rigidRootOriginal;}
      delete e.rigidAssemblyId; delete e.rigidAssemblyName; delete e.rigidOriginal;
    }
    for (const j of p.connections) if (j.rigidAssemblyId === group) delete j.rigidAssemblyId;
    return validateEdit(p);
  }
  function setLimits(project, min, max) {
    const p = K.copy(project), driver = p.elements.find((e) => e.drive);
    if (!driver || p.kind !== 'custom') throw new Error('Najskôr priraďte pohon vo vlastnom modeli.');
    if (driver.driveMode === 'linear' || driver.type === 'rail') {
      p.parameters.travelMin = min; p.parameters.travelMax = max; driver.stroke = max - min;
    } else { p.parameters.rotationMin = min; p.parameters.rotationMax = max; }
    return validateEdit(p);
  }
  function setProperties(project, id, properties) {
    const p = K.copy(project), e = mutable(p.elements.find((v) => v.id === id));
    for (const key of ['name', 'length', 'stiffness', 'color']) if (properties[key] != null) e[key] = properties[key];
    return validateEdit(p);
  }
  function setJointLimits(project, id, min, max) {
    const p = K.copy(project), j = p.connections.find((j) => j.id === id);
    if (!j || j.builtin) throw new Error('Vyberte editovateľný otočný alebo posuvný kĺb.');
    if (j.type === 'revolute' && !K.hasOrientation(p, j.a) && !K.hasOrientation(p, j.b)) throw new Error('Dva samostatné body nemajú relatívny uhol. Vyberte kĺb ramena.');
    j.limitMin = min; j.limitMax = max; return validateEdit(p);
  }
  function addPOI(project, id, result = poseOf(project)) {
    const p = K.copy(project), host = p.elements.find((e) => e.id === id), pose = result.poses[id];
    if (!host || !pose) throw new Error('Vyberte platný člen.');
    const e = { ...K.makeElement('node', pose.length / 2, 0), parentId: id, parentPoint: 'a', length: 1, radius: 3, name: `${host.name} · POI`, role: 'poi' };
    p.elements.push(e);
    p.trajectories.push({ id: K.uid(), reference: { elementId: e.id, point: 'a' }, space: 'world', name: e.name, color: host.color || '#4d9b91', visible: true });
    return validateEdit(p);
  }
  function addCamFollower(project, id, result = poseOf(project)) {
    const p = K.copy(project), cam = mutable(p.elements.find((e) => e.id === id)), pose = result.poses[id];
    if (cam.type !== 'cam' || !pose) throw new Error('Vyberte rotačnú vačku.');
    if (p.elements.length > 117 || p.connections.length > 238) throw new Error('Pre valček, posúvač a vedenie chýba miesto v projekte.');
    const rollerRadius = 6, extent = cam.radius + cam.camLift + rollerRadius, at = { x: pose.a.x, y: pose.a.y - extent };
    const rail = { ...K.makeElement('rail', at.x, at.y - 90), drive: false, locked: true, angle: -90, length: extent * 2 + 180, name: `${cam.name} · vedenie sledovača` };
    const slider = { ...K.makeElement('link', at.x, at.y), angle: 90, length: 70, width: 8, role: 'cam-slider', name: `${cam.name} · posúvač` };
    const roller = { ...K.makeElement('bearing', 0, 0), parentId: slider.id, parentPoint: 'a', radius: rollerRadius, role: 'cam-roller', name: `${cam.name} · valček` };
    p.elements.push(rail, slider, roller);
    p.connections.push(
      { id: K.uid(), a: { elementId: slider.id, point: 'a' }, b: { elementId: rail.id, point: 'curve' }, type: 'prismatic', value: -180, name: 'Posuvný kĺb sledovača', builtin: false },
      { id: K.uid(), a: { elementId: roller.id, point: 'a' }, b: { elementId: cam.id, point: 'curve' }, type: 'cam-contact', value: 0, name: 'Vačkový kontakt · trvalý dotyk valčeka', builtin: false },
    );
    return validateEdit(p);
  }
  function split(project, id, result = poseOf(project)) {
    const p = K.copy(project), first = mutable(p.elements.find((e) => e.id === id)), pose = result.poses[id];
    if (first.type !== 'link' || first.outline.length || first.length < 0.2) throw new Error('Rozdeliť možno jednoduché rameno dlhé aspoň 0,2 mm.');
    const mid = { x: (pose.a.x + pose.b.x) / 2, y: (pose.a.y + pose.b.y) / 2 };
    const second = { ...K.copy(first), id: K.uid(), name: `${first.name} · 2`, x: mid.x, y: mid.y, angle: pose.angle, parentId: '', parentPoint: 'a' };
    first.name += ' · 1'; first.length /= 2; first.mass /= 2; first.inertia /= 8; first.com = null;
    second.length = first.length; second.mass = first.mass; second.inertia = first.inertia; second.com = null;
    if (first.drive && first.driveMode === 'rotary' && first.drivePivot === 'b') { first.drive = false; second.drive = true; }
    else second.drive = false;
    const node = { ...K.makeElement('node', mid.x, mid.y), length: 1, radius: 3, name: 'Stredový uzol', role: 'split-node' };
    const remap = (r) => { if (r?.elementId === id && r.point === 'b') r.elementId = second.id; };
    p.connections.forEach((j) => { remap(j.a); remap(j.b); });
    p.dimensions.forEach((d) => { remap(d.a); remap(d.b); if (d.control?.elementId === id) d.control = null; });
    p.trajectories.forEach((t) => remap(t.reference));
    p.elements.forEach((e) => {
      remap(e.mountA); remap(e.mountB);
      if (e.parentId === id) {
        const child = result.poses[e.id], onSecond = e.parentPoint === 'b' || K.localPoint(pose, child.a).x > first.length;
        if (onSecond) {
          e.parentId = second.id;
          const origin = e.parentPoint === 'b' ? pose.b : mid, v = K.rotate({ x: child.a.x - origin.x, y: child.a.y - origin.y }, -pose.angle);
          e.x = v.x; e.y = v.y; e.angle = child.angle - pose.angle;
        }
      }
    });
    p.elements.push(second, node);
    for (const r of [{ elementId: first.id, point: 'b' }, { elementId: second.id, point: 'a' }]) p.connections.push({ id: K.uid(), a: r, b: { elementId: node.id, point: 'a' }, type: 'revolute', value: 0, name: 'Stredový otočný kĺb', builtin: false });
    return validateEdit(p);
  }
  function insertAssembly(project, kind, at) {
    if (!['fourbar', 'crank'].includes(kind)) throw new Error('Nepodporovaná podzostava.');
    const p = K.copy(project), assembly = E.editableCopy(K.preset(kind), 0), ids = new Map(assembly.elements.map((e) => [e.id, K.uid()]));
    const frame = assembly.elements.find((e) => e.type === 'ground'), dx = at.x - frame.x, dy = at.y - frame.y;
    const driven = project.kind !== 'custom' || p.elements.some((e) => e.drive);
    const remap = (r) => { if (r) r.elementId = ids.get(r.elementId); };
    for (const e of assembly.elements) {
      e.id = ids.get(e.id);
      if (e.parentId) e.parentId = ids.get(e.parentId);
      else { e.x += dx; e.y += dy; }
      if (e.slotId) e.slotId = ids.get(e.slotId);
      remap(e.mountA); remap(e.mountB);
      if (driven) e.drive = false;
    }
    for (const j of assembly.connections) {
      j.id = K.uid(); remap(j.a); remap(j.b);
      if (j.type === 'point-path' && assembly.elements.find((e) => e.id === (j.a.point === 'curve' ? j.a : j.b).elementId)?.type === 'rail') j.type = 'prismatic';
    }
    p.elements.push(...assembly.elements); p.connections.push(...assembly.connections);
    return validateEdit(p);
  }
  // Screen-space candidates make small nodes equally easy to hit at every zoom.
  function hitTargets(candidates, at, nodeRadius = 12, jointRadius = 8) {
    const parts = candidates.filter((c) => ['control', 'outline'].includes(c.type) && K.distance(c.at, at) <= 9).sort((a, b) => K.distance(a.at, at) - K.distance(b.at, at));
    const nodes = candidates.filter((c) => c.type === 'node' && K.distance(c.at, at) <= nodeRadius);
    nodes.sort((a, b) => K.distance(a.at, at) - K.distance(b.at, at) || (b.selected ? 1 : 0) - (a.selected ? 1 : 0) || (b.priority || 0) - (a.priority || 0));
    const joints = candidates.filter((c) => c.type === 'joint' && ((c.marker && Math.abs(K.distance(c.marker, at) - 15) <= 4) || K.nearestOnSegment(at, c.a, c.b).distance <= jointRadius));
    joints.sort((a, b) => K.nearestOnSegment(at, a.a, a.b).distance - K.nearestOnSegment(at, b.a, b.b).distance);
    const inside = (polygon) => {
      let result = false;
      for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
        const a = polygon[i], b = polygon[j];
        if ((a.y > at.y) !== (b.y > at.y) && at.x < (b.x - a.x) * (at.y - a.y) / (b.y - a.y) + a.x) result = !result;
      }
      return result;
    };
    const bodies = candidates.filter((c) => c.type === 'body').flatMap((c) => {
      let distance = c.polygon?.length >= 3 && inside(c.polygon) ? 0 : Infinity;
      const points = c.path || [];
      for (let i = 1; i < points.length; i++) distance = Math.min(distance, K.nearestOnSegment(at, points[i - 1], points[i]).distance);
      if (c.polygon?.length) for (let i = 0; i < c.polygon.length; i++) distance = Math.min(distance, K.nearestOnSegment(at, c.polygon[i], c.polygon[(i + 1) % c.polygon.length]).distance);
      return distance <= Math.max(7, c.radius || 0) ? [{ ...c, distance: distance <= c.strokeRadius ? 0 : distance }] : [];
    }).sort((a, b) => a.distance - b.distance || (b.priority || 0) - (a.priority || 0));
    return [...new Set([...parts, ...nodes, ...joints, ...bodies].map((c) => c.key))];
  }
  // Box selection in world coordinates: a window keeps bodies lying fully inside, a crossing box also bodies it touches.
  function boxSelect(project, result, corners, crossing = false, visible = (e) => e.visible !== false) {
    const rect = { x: Math.min(corners.a.x, corners.b.x), y: Math.min(corners.a.y, corners.b.y), w: Math.abs(corners.a.x - corners.b.x), h: Math.abs(corners.a.y - corners.b.y) };
    const inside = (p) => p.x >= rect.x && p.x <= rect.x + rect.w && p.y >= rect.y && p.y <= rect.y + rect.h;
    const isPoint = (p) => Number.isFinite(p?.x) && Number.isFinite(p?.y);
    return project.elements.filter(visible).filter((e) => {
      const pose = result.poses[e.id]; if (!pose) return false;
      const chains = [[pose.a, pose.b].filter(isPoint), (pose.path || []).filter(isPoint), [...(pose.outline || []), pose.outline?.[0]].filter(isPoint)];
      const points = [...chains.flat(), ...[pose.c, pose.ct, pose.cb].filter(isPoint)];
      if (!points.length) return false;
      if (!crossing) return points.every(inside);
      return points.some(inside) || chains.some((chain) => chain.some((p, i) => i > 0 && K.segmentRect(chain[i - 1], p, rect)));
    }).map((e) => (['bearing', 'node'].includes(e.type) ? nodeKey({ elementId: e.id, point: 'a' }) : elementKey(e.id)));
  }
  function hitTest(candidates, at, nodeRadius = 12, jointRadius = 8) {
    return hitTargets(candidates, at, nodeRadius, jointRadius)[0] || null;
  }
  global.KinmoInteraction = Object.freeze({
    nodeKey, elementKey, jointKey, dimensionKey, controlKey, outlineKey, pathKey, controlPoints, pointKeys, target, reference, validSelection, select, fixed, status, root, suggestJoint, hitTest, hitTargets, boxSelect, mountRank, setMotorOutput, drawOrder, restack, setRailMotion,
    addNode, disconnect, disconnectBody, toggleBodyFixed, setJoint, toggleFixed, deleteSelection, setCoordinates, transformPoints, translate,
    setBodyMobility, supportPivot, slotJoint, slotSupport, slotDragPosition, slotDragHandle, moveSlotHandle, setPinSlot, rigidMembers, bindRigid, unbindRigid, separateMotor, resizeMotorHousing, setDriver, setLimits, setJointLimits, setProperties, addPOI, addCamFollower, split, insertAssembly, removeControl, insertControl, setControlPoint, semicircle,
  });
})(globalThis);
