import test from "node:test";
import assert from "node:assert/strict";
import "../engine.js";
import "../shape-body.js";
import "../editor.js";
import "../mechanics.js";
import "../interaction.js";
import "../workbench.js";
import "../physics.js";
import "../slot-outline.js";
import "../exports.js";
import "../workflow.js";
const K = Kinematics,
  S = KinmoShapeBody,
  E = KinmoEditor,
  I = KinmoInteraction,
  W = KinmoWorkbench,
  X = KinmoExport;
const outline = [
  { x: 100, y: 100 },
  { x: 120, y: 60 },
  { x: 210, y: 60 },
  { x: 210, y: 80 },
  { x: 250, y: 80 },
  { x: 250, y: 130 },
  { x: 100, y: 130 },
];
const project = (...elements) =>
  K.validateProject({ ...K.preset("custom"), elements });
const point = (a, b) =>
  assert(K.distance(a, b) < 1e-6, JSON.stringify({ a, b }));
test("Concave shape preserves clicked world vertices, first-edge anchors and three rigid freedoms", () => {
  const p = project(S.create(outline)),
    e = p.elements[0],
    r = E.design(p, 0);
  assert(e.shapeBody && e.type === "panel");
  outline.forEach((v, i) => point(v, r.poses[e.id].outline[i]));
  point(r.poses[e.id].a, outline[0]);
  point(r.poses[e.id].b, outline[1]);
  assert.equal(E.freedom(p, r).free, 3);
  assert.equal(p.elements.length, 1);
});
test("Shape rejects crossings, repeated vertices, fewer than three points and out-of-range values atomically", () => {
  for (const points of [
    [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ],
    [
      { x: 0, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
      { x: 10, y: 0 },
    ],
    [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 0, y: 0 },
    ],
    [
      { x: 6000, y: 0 },
      { x: 6100, y: 0 },
      { x: 6000, y: 10 },
    ],
  ])
    assert.throws(() => S.create(points));
  assert.throws(() => project({ ...K.makeElement("panel"), shapeBody: true }));
});
test("Shape native file and CAD retain the polygon and subtype through storage", () => {
  const p = project(S.create(outline)),
    restored = X.parseNative(X.serializeNative(p)).project,
    r = E.design(restored, 0);
  assert(restored.elements[0].shapeBody);
  assert.deepEqual(restored.elements[0].outline, p.elements[0].outline);
  const geometry = X.geometry(restored, r);
  assert(
    geometry.some(
      (line) =>
        line.kind === "polyline" &&
        line.closed &&
        line.points.length === outline.length,
    ),
  );
});
test("Unlocked shape and guide choose the rigid body as host independently of selection order", () => {
  for (const reverse of [false, true]) {
    const body = S.create(outline),
      guide = { ...K.makeElement("slot", 130, 90), angle: 23 },
      p = project(body, guide),
      r = E.design(p, 0),
      keys = [I.elementKey(body.id), I.pathKey(guide.id)];
    if (reverse) keys.reverse();
    const joined = I.bindRigid(p, keys, "Kryt", r),
      host = joined.elements.find((e) => e.id === body.id);
    assert(!host.parentId);
    assert.equal(
      joined.elements.find((e) => e.id === guide.id).parentId,
      body.id,
    );
    assert.equal(E.freedom(joined, E.design(joined, 0)).free, 3);
  }
});
test("Explicit moving assembly releases selected locks and restores them on separation", () => {
  const body = { ...S.create(outline), locked: true },
    guide = { ...K.makeElement("slot", 130, 90), locked: true },
    p = project(body, guide),
    joined = I.bindRigid(
      p,
      [I.elementKey(body.id), I.pathKey(guide.id)],
      "Voľná",
      E.design(p, 0),
      { free: true },
    );
  assert(!joined.elements.find((e) => e.id === body.id).locked);
  const native = X.parseNative(X.serializeNative(joined)).project,
    released = I.unbindRigid(native, body.id, E.design(native, 0));
  assert(released.elements.every((e) => e.locked));
  assert(
    !released.elements.some((e) => e.rigidRootOriginal || e.rigidAssemblyId),
  );
});
test("Guide remains rigid while its assembly translates and rotates, with one active external guide joint", () => {
  const body = S.create(outline),
    guide = K.makeElement("slot", 130, 90),
    pin = { ...K.makeElement("node", 130, 90), id: "pin" },
    p = project(body, guide, pin);
  p.connections = [
    {
      id: "guide-joint",
      a: { elementId: pin.id, point: "a" },
      b: { elementId: guide.id, point: "curve" },
      type: "point-path",
      value: 0,
    },
  ];
  let joined = I.bindRigid(
      p,
      [I.elementKey(body.id), I.pathKey(guide.id)],
      "Kryt",
      E.design(p, 0),
    ),
    r = E.design(joined, 0),
    local = r.poses[guide.id].path.map((v) =>
      K.localPoint(r.poses[body.id], v),
    );
  joined = W.transform(
    joined,
    [I.pathKey(guide.id)],
    { dx: 70, dy: -30, angle: 73, pivot: r.poses[body.id].a },
    r,
  );
  r = E.design(joined, 0);
  local.forEach((v, i) =>
    point(v, K.localPoint(r.poses[body.id], r.poses[guide.id].path[i])),
  );
  assert.equal(joined.connections[0].id, "guide-joint");
  assert(!joined.connections[0].rigidAssemblyId);
  const released = I.unbindRigid(joined, guide.id, r),
    after = E.design(released, 0);
  r.poses[guide.id].path.forEach((v, i) =>
    point(v, after.poses[guide.id].path[i]),
  );
});
test("Reparenting an existing carried guide preserves its world path without carrying the old stand", () => {
  const stand = K.makeElement("ground", 0, 0),
    body = S.create(outline),
    guide = { ...K.makeElement("slot", 20, 30), parentId: stand.id, angle: 34 },
    p = project(stand, body, guide),
    r = E.design(p, 0),
    mounted = S.mountGuide(p, guide.id, body.id, r);
  assert.equal(
    mounted.elements.find((e) => e.id === guide.id).parentId,
    body.id,
  );
  assert(!mounted.elements.find((e) => e.id === stand.id).parentId);
  const after = E.design(mounted, 0);
  r.poses[guide.id].path.forEach((v, i) =>
    point(v, after.poses[guide.id].path[i]),
  );
  const moved = W.transform(
      mounted,
      [I.elementKey(body.id)],
      { dx: 80, dy: 35, angle: -46, pivot: r.poses[body.id].a },
      after,
    ),
    shown = E.design(moved, 0),
    detached = S.unmountGuide(moved, guide.id, shown);
  shown.poses[guide.id].path.forEach((v, i) =>
    point(v, E.design(detached, 0).poses[guide.id].path[i]),
  );
  assert.equal(
    S.guidePair(p, [I.elementKey(body.id), I.pathKey(guide.id)]).body.id,
    body.id,
  );
  assert.equal(S.guidePair(mounted,[I.elementKey(body.id),I.pathKey(guide.id)]),null);
});
test("Vertex insertion stays on the nearest polygon edge and invalid edits keep the original", () => {
  const p = project(S.create(outline)),
    before = JSON.stringify(p),
    id = p.elements[0].id,
    next = S.insertVertex(p, id, { x: 160, y: 59 }, E.design(p, 0));
  assert.equal(next.elements[0].outline.length, outline.length + 1);
  assert.equal(JSON.stringify(p), before);
  assert.throws(() =>
    I.setControlPoint(p, id, 1, p.elements[0].outline[0], true),
  );
});

for(const mode of ['rotary','linear'])test(`A ${mode} shape drive carries the complete rigid guide assembly through simulation`,()=>{
 const body=S.create(outline),guide=K.makeElement('slot',130,90),p=project(body,guide),mounted=S.mountGuide(p,guide.id,body.id,E.design(p,0));
 const driven=I.setDriver(mounted,{elementId:body.id,point:'a'},{enabled:true,mode,speed:45,min:0,max:mode==='rotary'?360:300},E.design(mounted,0)),samples=K.sample(driven,31,{collisions:false}),base=samples[0].poses[guide.id].path.map(p=>K.localPoint(samples[0].poses[body.id],p));
 for(const r of samples){assert(!r.blocked);r.poses[guide.id].path.forEach((v,i)=>point(base[i],K.localPoint(r.poses[body.id],v)));assert.equal(E.freedom(driven,r).free,0);}
});
test('A linear body can be joined to another free part without inventing internal sliding',()=>{
 const body={...S.create(outline),drive:true,driveMode:'linear',stroke:200},guide=K.makeElement('slot',130,90),p=project(body,guide),joined=I.bindRigid(p,[I.elementKey(body.id),I.pathKey(guide.id)],'Posuv',E.design(p,0));
 const a=K.solve(joined,0,{collisions:false}),b=K.solve(joined,100,{collisions:false});assert(Math.abs(b.poses[guide.id].a.x-a.poses[guide.id].a.x)>20);point(K.localPoint(a.poses[body.id],a.poses[guide.id].a),K.localPoint(b.poses[body.id],b.poses[guide.id].a));
});
