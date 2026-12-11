import test from 'node:test';import assert from 'node:assert/strict';
import '../engine.js';import '../double-drawer.js';import '../panel-cover.js';import '../editor.js';import '../interaction.js';import '../workbench.js';import '../physics.js';import '../slot-outline.js';import '../exports.js';import '../workflow.js';
const K=Kinematics,C=PanelCover,E=KinmoEditor,X=KinmoExport,P=KinmoPhysics;
const model=patch=>K.validateProject({...C.create(),parameters:{...K.defaults,...C.defaults,...patch}});
const near=(a,b,tol=1e-5)=>assert(Math.abs(a-b)<tol,`${a} differs from ${b}`),point=(a,b)=>near(K.distance(a,b),0);
test('Display cover is an independent registered project with fresh IDs and a percentage input',()=>{
 const p=model();assert.notEqual(p.id,model().id);assert.equal(p.name,C.NAME);assert.equal(K.driveRange(p).unit,'%');assert.deepEqual(K.projectPhases(p).map(v=>v.motion),[0,55,100]);assert.equal(K.preset('double-drawer').kind,'double-drawer');assert(p.provenance.estimated);assert(p.elements.every(e=>e.primary&&!e.drive));
});
for(const openingOrder of ['slide-turn','turn-slide'])test(`Display cover ${openingOrder}: the fixed pin stays on the rigid J-slot through the complete cycle`,()=>{
 const p=model({openingOrder}),before=JSON.stringify(p),samples=K.sample(p,301,{collisions:true}),first=samples[0],local=C.prepare(p).path;
 for(const r of samples){assert.equal(r.blocked,false,r.issues.join('\n'));near(r.guideErrors.pin,0);point(r.poses['cover-pin'].a,first.poses['cover-pin'].a);for(const id of ['console-frame','console-stand','console-display','console-controls'])assert.deepEqual(r.poses[id],first.poses[id]);const path=r.poses['cover-slot'].path;for(let i=1;i<path.length;i++)near(K.distance(path[i-1],path[i]),K.distance(local[i-1],local[i]));near(r.poses['display-cover'].length,p.parameters.panelLength);}
 assert.equal(first.displayCovered,true);assert.equal(samples.at(-1).displayCovered,false);near(first.angle,180);near(samples.at(-1).angle,0);assert.equal(JSON.stringify(p),before);
});
test('Display cover stages independently hold angle or pin position and opening can reverse exactly',()=>{
 const p=model(),a=K.solve(p,20),b=K.solve(p,40);near(a.angle,180);near(b.angle,180);assert(K.distance(a.pinLocal,b.pinLocal)>20);
 const c=K.solve(p,65),d=K.solve(p,85);point(c.pinLocal,d.pinLocal);assert(c.angle>d.angle);const forward=new Map([0,30,55,75,100].map(q=>[q,K.solve(p,q).poses]));for(const q of [100,75,55,30,0])assert.deepEqual(K.solve(p,q).poses,forward.get(q));
});
test('Display cover handoff is position and velocity continuous for both orders',()=>{
 for(const openingOrder of ['slide-turn','turn-slide']){const p=model({openingOrder}),q=p.parameters.turnStart,h=.001,a=K.solve(p,q-h),b=K.solve(p,q),c=K.solve(p,q+h);point(a.poses['display-cover'].a,b.poses['display-cover'].a);point(b.poses['display-cover'].a,c.poses['display-cover'].a);near(a.angle,b.angle);near(b.angle,c.angle);}
});
test('Display cover geometry changes rebuild the slot without altering the source model',()=>{
 const p=model(),q=model({panelLength:360,curveRadius:24,hookDepth:44}),before=JSON.stringify(p);assert(C.prepare(q).length>C.prepare(p).length);const r=K.solve(q,74);assert(!r.blocked);near(r.guideErrors.pin,0);assert.equal(JSON.stringify(p),before);
});
test('Display cover rejects pin interference, impossible J bends and invalid stage settings',()=>{
 for(const patch of [{bearingRadius:8},{curveRadius:4},{hookDepth:10},{slotMargin:2},{panelLength:50},{panelLength:450},{openingOrder:'random'},{turnStart:0},{turnStart:100},{travelMax:200}])assert.throws(()=>model(patch));
 const p=model();p.elements=p.elements.filter(e=>e.id!=='display-cover');assert.throws(()=>K.validateProject(p),/chýba riadený/);
});
test('An undersized closed cover is reported rather than silently showing a protected display',()=>{
 const p=model({displayX:0}),r=K.solve(p,0);assert(r.blocked);assert(r.invalid.includes('display-cover'));assert.match(r.issues.join(' '),/nezakrýva/);
});
test('Display cover native files preserve parameters, stage input, phase plan and provenance',()=>{
 const p=model({openingOrder:'turn-slide',turnStart:40}),r=K.solve(p,73);p.motionPlan={unit:'%',phases:[{name:'Otvoriť',from:0,to:100,duration:8,easing:'smooth'}]};const file=X.parseNative(X.serializeNative(p,{motion:73}));assert.equal(file.motion,73);assert.deepEqual(file.project.parameters,p.parameters);assert.equal(file.project.motionPlan.unit,'%');assert.deepEqual(K.solve(file.project,73).poses,r.poses);assert.equal(file.project.provenance.reference,C.provenance.reference);
});
for(const motion of [0,30,55,77,100])test(`Display cover editable copy at ${motion}% retains the outline, fixed pin and attached slot`,()=>{
 const p=model(),r=K.solve(p,motion),copy=E.editableCopy(p,motion),shown=E.design(copy,0);assert.equal(copy.kind,'custom');assert.equal(copy.source.kind,C.KIND);assert.equal(copy.elements.find(e=>e.id==='cover-slot').parentId,'display-cover');assert.equal(copy.elements.find(e=>e.id==='cover-pin').parentId,'console-frame');point(shown.poses['cover-pin'].a,r.poses['cover-pin'].a);for(const id of ['display-cover','cover-slot']){point(shown.poses[id].a,r.poses[id].a);point(shown.poses[id].b,r.poses[id].b);}assert(copy.provenance.estimated);
});
test('Display cover CAD includes real polygons and slot contours and force estimation refuses a percentage input',()=>{
 const p=model(),r=K.solve(p,75),cad=X.cadSnapshot(p,r,{slotOutlines:true,dimensions:false});assert(cad.entities.some(e=>e.elementId==='display-cover'&&e.closed&&e.points.length===10));assert(cad.entities.some(e=>e.elementId==='cover-slot'&&e.layer==='SLOT'));assert(cad.entities.some(e=>e.elementId==='cover-slot'&&e.layer==='SLOT_REFERENCE_OUTLINE'));assert.throws(()=>P.prepare(p),/Ručné ovládanie/);
});
test('Percentage input supports numeric expressions without accepting physical length units',()=>{
 const W=KinmoWorkbench;assert.equal(W.parseNumber('100/2 %','%'),50);assert.equal(W.parseNumber('37,5%','%'),37.5);assert.throws(()=>W.parseNumber('25 mm','%'));assert.throws(()=>W.parseNumber('25%','mm'));
});
