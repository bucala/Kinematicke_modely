import test from 'node:test';import assert from 'node:assert/strict';
import '../engine.js';import '../shape-body.js';import '../editor.js';import '../mechanics.js';import '../interaction.js';import '../workbench.js';import '../physics.js';import '../slot-outline.js';import '../exports.js';
const K=Kinematics,E=KinmoEditor,I=KinmoInteraction,S=KinmoShapeBody,W=KinmoWorkbench,X=KinmoExport;
const custom=(...elements)=>K.validateProject({...K.preset('custom'),elements});
const near=(a,b)=>assert(K.distance(a,b)<1e-5,JSON.stringify({a,b}));
test('A legacy slot stays fixed until the whole body is explicitly released, then has three freedoms',()=>{let p=custom(K.makeElement('slot',100,70)),id=p.elements[0].id;assert(I.fixed(p,{elementId:id,point:'a'}));assert.equal(E.freedom(p,E.design(p,0)).free,0);p=I.toggleBodyFixed(p,id,E.design(p,0));assert(p.elements[0].movableGuide&&!p.elements[0].locked);assert(!I.fixed(p,{elementId:id,point:'a'}));assert.equal(E.freedom(p,E.design(p,0)).free,3);p=I.toggleBodyFixed(p,id,E.design(p,0));assert.equal(E.freedom(p,E.design(p,0)).free,0);});
test('A released guide can actually solve a constraint against a fixed point',()=>{const guide={...K.makeElement('slot',0,0),curveKind:'polyline',controls:[{x:10,y:15},{x:120,y:15}]},pin={...K.makeElement('node',60,90),locked:true};let p=custom(guide,pin);p=I.setBodyMobility(p,guide.id,true,E.design(p,0));p.connections=[{id:'follow',type:'point-path',a:{elementId:pin.id,point:'a'},b:{elementId:guide.id,point:'curve'},value:0}];p=K.validateProject(p);const r=K.solve(p,0,{collisions:false});assert(!r.blocked,JSON.stringify(r.issues));assert(K.nearestOnPath(r.poses[pin.id].a,r.poses[guide.id].path).distance<.1);assert.equal(E.freedom(p,r).free,2);});
test('Whole-body release can retain or explicitly detach real external anchors',()=>{const body=K.makeElement('link',0,0),ground=K.makeElement('ground',0,0);let p=custom(body,ground);p.connections=[{id:'world',type:'fixed',a:{elementId:body.id,point:'a'},b:{elementId:ground.id,point:'a'},value:0}];p=K.validateProject(p);const retained=I.setBodyMobility(p,body.id,true,E.design(p,0));assert.equal(retained.connections.length,1);assert.equal(E.freedom(retained,E.design(retained,0)).free,0);const free=I.setBodyMobility(p,body.id,true,E.design(p,0),true);assert.equal(free.connections.length,0);assert.equal(E.freedom(free,E.design(free,0)).free,3);assert.equal(p.connections.length,1);});
test('Two guides can form a movable rigid assembly and restore their old support states',()=>{const a=K.makeElement('slot',0,0),b=K.makeElement('slot',160,70),p=custom(a,b),joined=I.bindRigid(p,[I.pathKey(a.id),I.pathKey(b.id)],'Kulisy',E.design(p,0),{free:true});assert.equal(E.freedom(joined,E.design(joined,0)).free,3);const native=X.parseNative(X.serializeNative(joined)).project,released=I.unbindRigid(native,a.id,E.design(native,0));assert.equal(E.freedom(released,E.design(released,0)).free,0);});
test('Slot mobility survives native storage and editable copies',()=>{const slot=K.makeElement('slot',0,0),p=I.setBodyMobility(custom(slot),slot.id,true,E.design(custom(slot),0)),native=X.parseNative(X.serializeNative(p)).project,copy=E.editableCopy(native,0);assert(native.elements[0].movableGuide);assert.equal(E.freedom(copy,E.design(copy,0)).free,3);});
for (const mode of ['linear', 'rotary']) test(`A movable guide supports its own ${mode} drive without shifting its initial pose`, () => {
  const slot = { ...K.makeElement('slot', 40, 20), angle: 28, curveKind: 'polyline', controls: [{ x: 10, y: 15 }, { x: 120, y: 15 }] };
  let project = custom(slot);
  project = I.setBodyMobility(project, slot.id, true, E.design(project, 0));
  const before = E.design(project, 0).poses[slot.id];
  project = I.setDriver(project, { elementId: slot.id, point: 'b' }, { enabled: true, mode, speed: 45, min: 20, max: 180 }, E.design(project, 0));
  const a = K.solve(project, 20, { collisions: false }).poses[slot.id];
  const moved = K.solve(project, 90, { collisions: false });
  const b = moved.poses[slot.id];
  near(a.a, before.a);
  near(a.b, before.b);
  if (mode === 'rotary') near(a.b, b.b);
  assert(K.distance(a.a, b.a) > 1);
  const stopped = I.setDriver(project, { elementId: slot.id, point: 'b' }, { enabled: false }, moved);
  near(E.design(stopped, 0).poses[slot.id].a, b.a);
});
test('An offset movable guide does not drift across samples or jump at the first dynamics step', () => {
  const slot = { ...K.makeElement('slot', 40, 20), angle: 28, curveKind: 'polyline', controls: [{ x: 10, y: 15 }, { x: 120, y: 15 }] };
  const fixed = K.makeElement('ground', 0, 0);
  let project = custom(slot, fixed);
  project = I.setBodyMobility(project, slot.id, true, E.design(project, 0));
  const before = E.design(project, 0).poses[slot.id];
  for (const result of K.sample(project, 8, { collisions: false })) near(result.poses[slot.id].a, before.a);
  Object.assign(project.elements.find(e => e.id === fixed.id), before.a);
  project.simulation.gravity = 9.81;
  project.connections.push({ id: 'hinge', type: 'revolute', a: { elementId: fixed.id, point: 'a' }, b: { elementId: slot.id, point: 'a' }, value: 0 });
  const context = KinmoPhysics.prepare(project, { collisions: false });
  const initial = KinmoPhysics.initialState(context);
  const first = KinmoPhysics.step(context, initial, .001);
  assert(!first.stopped);
  const shown = K.solve(project, 0, { bodyPositions: KinmoPhysics.bodyPositions(first), collisions: false }).poses[slot.id];
  assert(K.distance(shown.b, before.b) < .02);
});
test('Guide alignment places visible A, including offset controls, on body C with a relative angle',()=>{const body=S.create([{x:100,y:100},{x:100,y:250},{x:250,y:250},{x:250,y:100}]),guide={...K.makeElement('slot',300,50),controls:[{x:20,y:30},{x:60,y:30}],curveKind:'polyline'},p=custom(body,guide),r=E.design(p,0),mounted=S.mountGuide(p,guide.id,body.id,r,{align:'c',dx:10,dy:-5,angle:37}),q=E.design(mounted,0),offset=K.rotate({x:10,y:-5},r.poses[body.id].angle);near(q.poses[guide.id].a,{x:r.poses[body.id].c.x+offset.x,y:r.poses[body.id].c.y+offset.y});assert(Math.abs(q.poses[guide.id].angle-r.poses[body.id].angle-37)<1e-6);const atB=S.mountGuide(p,guide.id,body.id,r,{align:'b'});near(E.design(atB,0).poses[guide.id].a,r.poses[body.id].b);});
test('Releasing any member operates on the complete rigid group and keeps its internal joints',()=>{const a=K.makeElement('link',0,0),b=K.makeElement('panel',120,0),g=K.makeElement('ground',0,0);let p=custom(a,b,g);p.connections=[{id:'inner',type:'distance',a:{elementId:a.id,point:'a'},b:{elementId:b.id,point:'a'},value:120},{id:'outer',type:'fixed',a:{elementId:a.id,point:'a'},b:{elementId:g.id,point:'a'},value:0}];p=I.bindRigid(p,[I.elementKey(a.id),I.elementKey(b.id)],'Telesá',E.design(p,0));const free=I.setBodyMobility(p,b.id,true,E.design(p,0),true);assert(free.connections.some(j=>j.id==='inner'&&j.rigidAssemblyId));assert(!free.connections.some(j=>j.id==='outer'));assert.equal(E.freedom(free,E.design(free,0)).free,3);});
test('Handle layout stays inside the viewport and away from already placed grips',()=>{const view={x:0,y:0,width:300,height:180},occupied=[{x:284,y:164}],p=W.clearHandle({x:290,y:170},{x:1,y:1},occupied,1,30,view);assert(p.x>=16&&p.x<=284&&p.y>=16&&p.y<=164);assert(K.distance(p,occupied[0])>=20);});

test('Full release removes implicit guided bearings while preserving unrelated guides',()=>{const a=K.makeElement('slot',0,0),b=K.makeElement('slot',200,0),pin={...K.makeElement('bearing',40,0),slotId:a.id},other={...K.makeElement('bearing',240,0),slotId:b.id},p=custom(a,b,pin,other),free=I.setBodyMobility(p,a.id,true,E.design(p,0),true);assert.equal(free.elements.find(e=>e.id===pin.id).slotId,'');assert.equal(free.elements.find(e=>e.id===other.id).slotId,b.id);assert.equal(p.elements.find(e=>e.id===pin.id).slotId,a.id);});


test('Straight slot has tangent straight segments and a circular transition on either side', () => {
  for (const turn of [-90, 90]) {
    const slot = K.makeElement('straight-slot', 0, 0), sign = -Math.sign(turn);
    Object.assign(slot.straightGuide, { first: 100, second: 80, turn, radius: 20 });
    const project = custom(slot), loaded = X.parseNative(X.serializeNative(project)).project;
    const path = K.solve(loaded, 0).poses[slot.id].path;
    assert.deepEqual(loaded.elements[0].straightGuide, slot.straightGuide);
    near(path[0], { x: 0, y: 0 });
    near(path[1], { x: 80, y: 0 });
    near(path.at(-2), { x: 100, y: sign * 20 });
    near(path.at(-1), { x: 100, y: sign * 80 });
    assert(path.slice(1, -1).every(p => Math.abs(K.distance(p, { x: 80, y: sign * 20 }) - 20) < 1e-6));
    const copy = E.editableCopy(project, 0), copiedPath = K.solve(copy, 0).poses[slot.id].path;
    assert.deepEqual(copy.elements[0].straightGuide, slot.straightGuide);
    path.forEach((point, index) => near(point, copiedPath[index]));
  }
});

test('Straight slot rejects a fillet longer than either side and supports a single straight segment', () => {
  const slot = K.makeElement('straight-slot', 0, 0);
  Object.assign(slot.straightGuide, { first: 100, second: 30, turn: 90, radius: 35 });
  assert.throws(() => custom(slot), /rádius/);
  slot.straightGuide.second = 0;
  assert.deepEqual(custom(slot).elements[0].controls, [{ x: 0, y: 0 }, { x: 100, y: 0 }]);
});

test('Pin in a carried slot replaces only endpoint joints and leaves independent slide and rotation', () => {
  const shape = S.create([{ x: 0, y: 0 }, { x: 240, y: 0 }, { x: 240, y: 150 }, { x: 0, y: 150 }]);
  const slot = K.makeElement('straight-slot', 30, 60);
  Object.assign(slot.straightGuide, { first: 150, second: 50, turn: 90, radius: 15 });
  const pin = { ...K.makeElement('bearing', 100, 40), locked: true, slotId: slot.id };
  const frame = K.makeElement('ground', 100, 40);
  const a = { elementId: pin.id, point: 'a' };
  const start = custom(shape, slot, pin, frame);
  const mounted = S.mountGuide(start, slot.id, shape.id, E.design(start, 0));
  mounted.connections = [
    { id: 'old-hinge', type: 'revolute', a, b: { elementId: slot.id, point: 'a' }, value: 0 },
    { id: 'fixed-support', type: 'revolute', a, b: { elementId: frame.id, point: 'a' }, value: 0 },
  ];
  const original = JSON.stringify(mounted);
  const project = I.setPinSlot(K.validateProject(mounted), a, slot.id);
  assert.equal(JSON.stringify(mounted), original);
  assert.deepEqual(project.connections.map(j => j.type), ['revolute', 'point-path']);
  assert.equal(project.connections[0].id, 'fixed-support');
  assert.equal(project.elements.find(e => e.id === pin.id).slotId, '');
  assert.equal(project.elements.find(e => e.id === slot.id).parentId, shape.id);

  const design = E.design(project, 0), support = I.slotSupport(project, project.elements[0], design);
  assert.equal(E.freedom(project, design).free, 2);
  assert.equal(K.nearestOnPath(design.poses[pin.id].a, design.poses[slot.id].path).distance, 0);
  const from = { x: 190, y: 110 }, to = { x: 155, y: 143 };
  const slide = I.slotDragPosition(support, 0, from, to, 'slide');
  const moved = K.solve(project, 0, { bodyPositions: { [shape.id]: slide } });
  assert.equal(moved.poses[shape.id].angle, 0);
  near(moved.poses[shape.id].a, { x: design.poses[shape.id].a.x - 35, y: design.poses[shape.id].a.y });
  const shifted = I.slotSupport(project, project.elements[0], moved);
  const turn = I.slotDragPosition(shifted, 0, { x: pin.x + 120, y: pin.y }, { x: pin.x, y: pin.y - 120 }, 'rotate');
  const rotated = K.solve(project, 0, { bodyPositions: { [shape.id]: turn } });
  assert.equal(rotated.poses[shape.id].angle, 90);
  near(rotated.poses[pin.id].a, design.poses[pin.id].a);
  near(I.slotSupport(project, project.elements[0], rotated).contact, shifted.contact);
  assert(!moved.blocked && !rotated.blocked);
  const analysis = W.diagnose(project, rotated);
  assert(analysis.hints.some(text => text.includes('Posúvať aj otáčať')));
  assert(!analysis.checks.some(check => check.action === 'motor'));
  assert.equal(I.setPinSlot(project, a, slot.id).connections.length, 2);
});

test('Adding an unrestrained bearing seats it in a fixed curved slot without moving the slot', () => {
  const slot = K.makeElement('slot', 40, 60);
  const pin = K.makeElement('bearing', -10, -20);
  const original = custom(slot, pin);
  const next = I.setPinSlot(original, { elementId: pin.id, point: 'a' }, slot.id);
  const at = E.design(next, 0).poses;
  near(at[pin.id].a, K.nearestOnPath({x: pin.x, y: pin.y}, at[slot.id].path));
  assert.deepEqual(at[slot.id], E.design(original, 0).poses[slot.id]);
});

test('A combined drag keeps the contact on its branch and clamps at the end of the slot', () => {
  const pin = {x: 100, y: 30};
  const handle = I.slotDragHandle({
    pin, contact:{x:70,y:0}, path:[{x:0,y:0},{x:120,y:0}],
  }, 0, {x:70,y:60});
  const move = I.moveSlotHandle(pin, handle, {x:5,y:30});
  near(move.contact, {x:120,y:0});
  near(K.worldPoint({a:move.position, angle:move.position.angle}, move.contact), pin);
  const grip = K.worldPoint({a:move.position, angle:move.position.angle}, handle.grab);
  assert(Math.abs(K.distance(grip,pin) - Math.hypot(80,30)) < 1e-5);
  const end = I.moveSlotHandle(pin, {...handle, contact:move.contact, angle:move.position.angle}, {x:0,y:30});
  near(end.contact, move.contact);
});
