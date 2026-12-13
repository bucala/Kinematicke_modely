/* Closed polygon bodies share the panel's rigid-body mechanics and native compatibility. */
(function (global) {
  "use strict";
  const K = global.Kinematics;
  function create(points, name = "Tvarové teleso") {
    K.validateOutline(points);
    if (points.some((p) => Math.abs(p.x) > 5000 || Math.abs(p.y) > 5000))
      throw Error("Vrchol je mimo rozsahu ±5000 mm.");
    const origin = points[0],
      angle = K.angleOf(points[0], points[1]),
      local = points.map((p) =>
        K.rotate({ x: p.x - origin.x, y: p.y - origin.y }, -angle),
      );
    let area = 0,
      cx = 0,
      cy = 0;
    for (let i = 0; i < local.length; i++) {
      const a = local[i],
        b = local[(i + 1) % local.length],
        cross = a.x * b.y - b.x * a.y;
      area += cross;
      cx += (a.x + b.x) * cross;
      cy += (a.y + b.y) * cross;
    }
    return {
      ...K.makeElement("panel", origin.x, origin.y),
      shapeBody: true,
      name,
      angle,
      length: Math.max(0.1, K.distance(points[0], points[1])),
      localC: { x: cx / (3 * area), y: cy / (3 * area) },
      outline: local,
      locked: false,
      drive: false,
      color: "#b58a16",
    };
  }
  function insertVertex(project, id, world, result) {
    const next = K.copy(project),
      e = next.elements.find((e) => e.id === id);
    if (
      !e ||
      e.primary ||
      e.locked ||
      !e.outline.length ||
      e.outline.length >= 64
    )
      throw Error("Obrys musí byť odomknutý a mať menej než 64 vrcholov.");
    const pose = result.poses[id],
      p = K.localPoint(
        { a: pose.controlOrigin || pose.a, angle: pose.angle },
        world,
      );
    const edges = e.outline
        .map((a, i) => ({
          i,
          at: K.nearestOnSegment(p, a, e.outline[(i + 1) % e.outline.length]),
        }))
        .sort((a, b) => a.at.distance - b.at.distance),
      edge = edges[0];
    e.outline.splice(edge.i + 1, 0, { x: edge.at.x, y: edge.at.y });
    K.validateOutline(e.outline);
    return K.validateProject(next);
  }
  function guidePair(project, keys) {
    const I = global.KinmoInteraction,
      ids = [
        ...new Set(
          keys.map((k) => I.target(project, k)?.elementId).filter(Boolean),
        ),
      ],
      elements = ids.map((id) => project.elements.find((e) => e.id === id));
    if (elements.length !== 2) return null;
    const guide = elements.find((e) => e.type === "slot"),
      body = elements.find((e) =>
        ["panel", "link", "cam", "motor"].includes(e.type),
      );
    return guide && body && !guide.primary && !body.primary && !guide.rigidAssemblyId && !body.rigidAssemblyId
      ? { guide, body }
      : null;
  }
  function mountGuide(project, guideId, bodyId, result, options = {}) {
    const next = K.copy(project),
      guide = next.elements.find((e) => e.id === guideId),
      body = next.elements.find((e) => e.id === bodyId);
    if (
      project.kind !== "custom" ||
      guide?.type !== "slot" ||
      !body ||
      guide.primary ||
      body.primary ||
      !["panel", "link", "cam", "motor"].includes(body.type) ||
      guide.rigidAssemblyId
    )
      throw Error(
        "Vyberte samostatnú dráhu a nosné teleso vo vlastnom modeli.",
      );
    if(body.parentId)throw Error('Najskôr uvoľnite nosné teleso z pôvodnej montáže cez Pohyblivosť.');
    const p = result.poses[guideId],
      at = p.controlOrigin || p.a;
    Object.assign(guide, {
      parentId: "",
      parentPoint: "a",
      x: at.x,
      y: at.y,
      angle: p.angle,
      locked: false,
      movableGuide: true,
      drive: false,
    });
    let shown = result;
    if (options.align || options.dx || options.dy || options.angle != null) {
      const host = result.poses[bodyId];
      const angle = options.angle == null ? p.angle : host.angle + options.angle;
      const anchor = ['a', 'b', 'c'].includes(options.align) ? host[options.align] : p.a;
      if (!anchor) throw Error('Vyberte existujúci bod nosného telesa.');
      const shift = K.rotate({ x: options.dx || 0, y: options.dy || 0 }, host.angle);
      const local = K.localPoint({ a: at, angle: p.angle }, p.a);
      const offset = K.rotate(local, angle);
      Object.assign(guide, { x: anchor.x + shift.x - offset.x, y: anchor.y + shift.y - offset.y, angle });
      shown = { ...result, poses: { ...result.poses, [guideId]: K.bodyPose(guide, result.motion, next) } };
    }
    const mounted = global.KinmoInteraction.bindRigid(
      K.validateProject(next),
      [
        global.KinmoInteraction.elementKey(bodyId),
        global.KinmoInteraction.pathKey(guideId),
      ],
      "Teleso s dráhou",
      shown,
      {free:true},
    );
    return global.KinmoInteraction.restack(mounted, guideId, "front");
  }
  function unmountGuide(project, id, result) {
    const next = K.copy(project),
      guide = next.elements.find((e) => e.id === id),
      p = result.poses[id];
    if (guide?.type === "slot" && guide.rigidAssemblyId)
      return global.KinmoInteraction.unbindRigid(project, id, result);
    if (
      guide?.type !== "slot" ||
      !guide.parentId ||
      guide.primary ||
      guide.rigidAssemblyId
    )
      throw Error("Vyberte pripojenú dráhu mimo pevnej zostavy.");
    const at = p.controlOrigin || p.a;
    Object.assign(guide, {
      parentId: "",
      parentPoint: "a",
      x: at.x,
      y: at.y,
      angle: p.angle,
      locked: false,
      movableGuide: true,
    });
    return K.validateProject(next);
  }
  global.KinmoShapeBody = Object.freeze({
    create,
    insertVertex,
    guidePair,
    mountGuide,
    unmountGuide,
  });
})(globalThis);
