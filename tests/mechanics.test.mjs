import test from "node:test";
import assert from "node:assert/strict";
import "../engine.js";
import "../double-drawer.js";
import "../panel-cover.js";
import "../editor.js";
import "../mechanics.js";
import "../interaction.js";
import "../workbench.js";
import "../slot-outline.js";
import "../exports.js";
const K = Kinematics,
  E = KinmoEditor,
  M = KinmoMechanics,
  W = KinmoWorkbench,
  X = KinmoExport;
const templates = () => [
  K.preset("fourbar"),
  K.preset("crank"),
  K.preset("drawer"),
  DoubleDrawer.create(),
  PanelCover.create(),
];
for (const p of templates())
  test(`${p.kind}: physical graph agrees with editable copy over the complete range`, () => {
    const before = JSON.stringify(p),
      samples = K.sample(p, 31, { collisions: false });
    for (const r of samples) {
      const copy = E.editableCopy(p, r.motion, { result: r }),
        at = E.design(copy, 0);
      assert.equal(
        E.freedom(p, r, { local: true }).free,
        E.freedom(copy, at, { local: true }).free,
      );
      assert(
        W.constraints(p, r).every((row) =>
          ["ok", "prescribed"].includes(row.status),
        ),
        JSON.stringify(
          W.constraints(p, r).filter((row) =>
            ["missing", "error"].includes(row.status),
          ),
        ),
      );
    }
    assert.equal(JSON.stringify(p), before);
  });
test("Physical graph reports two manual cover coordinates and the unresolved drawer support", () => {
  const cover = PanelCover.create(),
    drawer = DoubleDrawer.create();
  const a = E.freedom(cover, K.solve(cover, 37)),
    b = E.freedom(drawer, K.solve(drawer, 37));
  assert.equal(a.free, 2);
  assert.equal(a.driven, false);
  assert.equal(b.free, 1);
  assert(b.assumptions.some((s) => s.includes("západky")));
});
test("Independent geometry check detects a stretched member even when its two joints still coincide", () => {
  const p = K.preset("fourbar"),
    r = K.copy(K.solve(p, 37, { collisions: false }));
  r.poses["coupler-1"].b.x += 7;
  r.poses["output-1"].b.x += 7;
  const rows = W.constraints(p, r);
  assert(
    rows.some((row) => row.scope === "geometry" && row.status === "error"),
  );
  assert(
    rows
      .filter((row) => row.type === "revolute")
      .every((row) => row.status === "ok"),
  );
  const report = W.analyzeSweep(p, [K.solve(p, 20, { collisions: false }), r]);
  assert.equal(report.blocked, 1);
  assert(report.positionResidual > 1);
});
test("Fixed plates and rigid pin mountings are checked independently of a successful playback flag", () => {
  const p = PanelCover.create(),
    r = K.copy(K.solve(p, 50, { collisions: false }));
  r.poses["guide-plate"].a.x += 2;
  assert(
    W.constraints(p, r).some(
      (row) => row.type === "grounding" && row.status === "error",
    ),
  );
  const next = K.copy(K.solve(p, 50, { collisions: false }));
  next.poses["cover-pin"].a.x += 3;
  assert(
    W.constraints(p, next).some(
      (row) => row.type === "attachment" && row.status === "error",
    ),
  );
  assert(!next.blocked);
});
test("Missing poses remain visible as failed independent checks", () => {
  const p = PanelCover.create(),
    r = K.copy(K.solve(p, 50, { collisions: false }));
  delete r.poses["display-cover"];
  const report = W.analyzeSweep(p, [K.solve(p, 0, { collisions: false }), r]);
  assert.equal(report.blocked, 1);
  assert(report.joints.some((row) => row.status === "missing"));
});
test("Graph cache refreshes after parameter and connection edits", () => {
  const p = K.preset("fourbar"),
    a = M.graph(p);
  assert.equal(M.graph(p), a);
  p.parameters.crankLength += 1;
  assert.notEqual(M.graph(p), a);
  const q = E.editableCopy(p, 37),
    first = E.freedom(q, E.design(q, 0)).free;
  q.connections = [];
  assert(E.freedom(q, E.design(q, 0)).free > first);
});
test("HTML and PDF reports retain the same physical freedoms and playback assumptions", () => {
  const p = DoubleDrawer.create(),
    samples = K.sample(p, 11, { collisions: false }),
    data = X.reportData(p, samples[3], samples);
  assert.equal(data.mechanics.freedom.free, 1);
  assert.match(X.htmlReport(data), /západky/);
  assert(JSON.stringify(X.pdfReport(data)).includes("západky"));
});
test("Mechanical graph can analyze a full 120-element template without adding decorative bodies", () => {
  let p = DoubleDrawer.create();
  while (p.elements.length < 120)
    p.elements.push(
      K.makeElement("ground", 1000 + p.elements.length * 20, 500),
    );
  p = K.validateProject(p);
  assert.equal(M.graph(p).model.elements.length, 120);
  assert.equal(
    E.freedom(p, K.solve(p, 37, { collisions: false }), { local: true }).free,
    1,
  );
});

test('An undamped pendulum keeps its energy, a damped one loses it', async () => {
  await import('../physics.js');
  const K = globalThis.Kinematics, P = globalThis.KinmoPhysics;
  const swing = (degrees, damping) => {
    const base = K.preset('custom'), pin = { ...K.makeElement('bearing', 0, 0), locked: true }, arm = { ...K.makeElement('link', 0, 0), length: 200, angle: -90 + degrees, mass: 1 };
    const p = K.validateProject({ ...base, elements: [pin, arm], connections: [{ id: K.uid(), name: 'J', type: 'revolute', value: 0, a: { elementId: arm.id, point: 'a' }, b: { elementId: pin.id, point: 'a' } }] });
    p.simulation = { ...p.simulation, mode: 'dynamic', damping, friction: 0, duration: 30 };
    const context = P.prepare(K.validateProject(p), { collisions: false }); let s = P.initialState(context), peak = 0;
    for (let i = 0; i < 360 && !s.stopped; i++) { s = P.step(context, s, 1 / 60); if (i > 270) peak = Math.max(peak, Math.abs(s.bodies[arm.id].angle + 90)); }
    return peak;
  };
  for (const degrees of [30, 120]) assert(Math.abs(swing(degrees, 0) - degrees) < .5, `${degrees}°`);
  assert(swing(60, .5) < 45);
});
