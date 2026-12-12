import test from 'node:test';import assert from 'node:assert/strict';
import '../engine.js';import '../double-drawer.js';import '../panel-cover.js';import '../editor.js';import '../mechanics.js';import '../interaction.js';import '../workbench.js';import '../physics.js';import '../slot-outline.js';import '../exports.js';import '../workflow.js';
const K=Kinematics,C=PanelCover,E=KinmoEditor,X=KinmoExport,P=KinmoPhysics;
const model=patch=>K.validateProject({...C.create(),parameters:{...K.defaults,...C.defaults,...patch}});
const near=(a,b,tol=1e-5)=>assert(Math.abs(a-b)<tol,`${a} differs from ${b}`),point=(a,b)=>near(K.distance(a,b),0);
test('Display cover is an independent registered project with fresh IDs and a percentage input',()=>{
 const p=model();assert.notEqual(p.id,model().id);assert.equal(p.name,C.NAME);assert.equal(K.driveRange(p).unit,'%');assert.deepEqual(K.projectPhases(p).map(v=>v.motion),[0,55,100]);assert.equal(K.preset('double-drawer').kind,'double-drawer');assert(p.provenance.estimated);assert(p.elements.every(e=>e.primary&&!e.drive));
});
for(const openingOrder of ['slide-turn','turn-slide'])test(`Display cover ${openingOrder}: the moving cover pin stays on the stationary J-slot through the complete cycle`,()=>{
 const p=model({openingOrder}),before=JSON.stringify(p),samples=K.sample(p,301,{collisions:true}),first=samples[0],local=C.prepare(p).path;
 for(const r of samples){assert.equal(r.blocked,false,r.issues.join('\n'));near(r.guideErrors.pin,0);assert.deepEqual(r.poses['cover-slot'].path,first.poses['cover-slot'].path);point(r.poses['cover-pin'].a,r.poses['display-cover'].c);near(K.distance(r.poses['display-cover'].a,r.poses['cover-pin'].a),p.parameters.slotMargin);for(const id of ['console-frame','console-stand','console-display','console-controls','guide-plate'])assert.deepEqual(r.poses[id],first.poses[id]);const path=r.poses['cover-slot'].path;for(let i=1;i<path.length;i++)near(K.distance(path[i-1],path[i]),K.distance(local[i-1],local[i]));near(r.poses['display-cover'].length,p.parameters.panelLength);}
 assert.equal(first.displayCovered,true);assert.equal(samples.at(-1).displayCovered,false);near(first.angle,180);near(samples.at(-1).angle,0);assert.equal(JSON.stringify(p),before);
});
test('Display cover stages independently hold angle or pin position and opening can reverse exactly',()=>{
 const p=model(),a=K.solve(p,20),b=K.solve(p,40);near(a.angle,180);near(b.angle,180);assert(K.distance(a.poses['cover-pin'].a,b.poses['cover-pin'].a)>20);
 const c=K.solve(p,65),d=K.solve(p,85);point(c.poses['cover-pin'].a,d.poses['cover-pin'].a);assert(c.angle>d.angle);const forward=new Map([0,30,55,75,100].map(q=>[q,K.solve(p,q).poses]));for(const q of [100,75,55,30,0])assert.deepEqual(K.solve(p,q).poses,forward.get(q));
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
for(const motion of [0,30,55,77,100])test(`Display cover editable copy at ${motion}% retains the fixed guide plate, attached slot and moving cover pin`,()=>{
 const p=model(),r=K.solve(p,motion),copy=E.editableCopy(p,motion),shown=E.design(copy,0);assert.equal(copy.kind,'custom');assert.equal(copy.source.kind,C.KIND);assert.equal(copy.elements.find(e=>e.id==='cover-slot').parentId,'guide-plate');assert.equal(copy.elements.find(e=>e.id==='cover-pin').parentId,'display-cover');point(shown.poses['cover-pin'].a,r.poses['cover-pin'].a);for(const id of ['display-cover','cover-slot']){point(shown.poses[id].a,r.poses[id].a);point(shown.poses[id].b,r.poses[id].b);}assert(copy.provenance.estimated);
});
test('Display cover CAD includes real polygons and slot contours and force estimation refuses a percentage input',()=>{
 const p=model(),r=K.solve(p,75),cad=X.cadSnapshot(p,r,{slotOutlines:true,dimensions:false});assert(cad.entities.some(e=>e.elementId==='display-cover'&&e.closed&&e.points.length===10));assert(cad.entities.some(e=>e.elementId==='cover-slot'&&e.layer==='SLOT'));assert(cad.entities.some(e=>e.elementId==='cover-slot'&&e.layer==='SLOT_REFERENCE_OUTLINE'));assert.throws(()=>P.prepare(p),/Ručné ovládanie/);
});
test('Percentage input supports numeric expressions without accepting physical length units',()=>{
 const W=KinmoWorkbench;assert.equal(W.parseNumber('100/2 %','%'),50);assert.equal(W.parseNumber('37,5%','%'),37.5);assert.throws(()=>W.parseNumber('25 mm','%'));assert.throws(()=>W.parseNumber('25%','mm'));
});

test('Display cover uses a fixed sheet guide and moving pin with two physical manual coordinates',()=>{
 const p=model(),a=K.solve(p,0),b=K.solve(p,55);assert.equal(p.elements.find(e=>e.id==='cover-pin').parentId,'display-cover');assert.equal(p.elements.find(e=>e.id==='cover-slot').parentId,'guide-plate');assert.equal(p.elements.find(e=>e.id==='display-cover').locked,false);assert(K.distance(a.poses['cover-pin'].a,b.poses['cover-pin'].a)>200);assert.deepEqual(a.poses['guide-plate'],b.poses['guide-plate']);assert.deepEqual(a.poses['cover-slot'].path,b.poses['cover-slot'].path);assert.equal(E.freedom(E.editableCopy(p,55),K.solve(E.editableCopy(p,55),0,{collisions:false})).free,2);
});
test('Manual cover coordinates respect the same fixed guide, mount and rigid cover as playback',()=>{
 const p=model();for(const slide of [0,.2,.5,.9,1])for(const angle of [0,32,90,144,180]){const r=K.solve(p,50,{coverPose:{slide,angle},collisions:false});assert(!r.blocked);near(r.guideErrors.pin,0);near(r.guideErrors.mount,0);near(r.angle,angle);near(r.slotProgress,slide);near(K.distance(r.poses['display-cover'].a,r.poses['cover-pin'].a),p.parameters.slotMargin);const c=E.editableCopy(p,50,{result:r}),shown=E.design(c,0);point(shown.poses['cover-pin'].a,r.poses['cover-pin'].a);}
});
test('Legacy cover projects migrate idempotently without losing identity, dimensions or extra user geometry',()=>{
 const raw=model({panelLength:360});delete raw.parameters.modelVersion;raw.elements=raw.elements.filter(e=>e.id!=='guide-plate');raw.elements.push({...K.makeElement('node',12,34),id:'user-node',name:'Môj bod'});const before=JSON.stringify(raw),p=K.validateProject(raw);assert.equal(p.id,raw.id);assert.equal(p.parameters.panelLength,360);assert(p.elements.some(e=>e.id==='user-node'));assert(p.elements.some(e=>e.id==='guide-plate'));assert.deepEqual(K.validateProject(p),p);assert.equal(JSON.stringify(raw),before);
});
