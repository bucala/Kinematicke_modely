import test from 'node:test';import assert from 'node:assert/strict';
import '../engine.js';import '../editor.js';import '../mechanics.js';import '../interaction.js';import '../magic-import.js';import '../magic-ai.js';import '../workbench.js';import '../slot-outline.js';import '../exports.js';
const A=KinmoMagicAI,K=Kinematics,E=KinmoEditor,M=KinmoMagicImport,image={width:1000,height:600,name:'source.png'};
const data=()=>A.example(),parse=raw=>A.parse(typeof raw==='string'?raw:JSON.stringify(raw),image);
test('AI prompt contains original pixel dimensions, calibration, ownership rules and bounded user context without sending data',()=>{
 const raw=data(),scale=M.calibration(image,raw.calibration.a,raw.calibration.b,300,'distance'),prompt=A.prompt({image,scale,notes:'Drážka je pevná.',candidates:[{type:'slot',points:[{x:1,y:2},{x:5,y:2}]}]});assert.match(prompt,/1000 × 600/);assert.match(prompt,/ABSOLÚTNE PIXELY/);assert.match(prompt,/attachedTo/);assert.match(prompt,/calibration/);assert.match(prompt,/Drážka je pevná/);assert.match(prompt,/KINMO-MAGIC/);assert.match(prompt,/posuv AJ otočenie/);assert.throws(()=>A.prompt(),/obrázok/);
});
test('AI data round-trip creates independent real bodies, attached anchors and only explicitly selected joints',()=>{
 const raw=data(),before=JSON.stringify(raw),draft=parse(raw),p=A.build(draft),q=A.build(draft,{jointIds:['hinge']});assert.equal(p.connections.length,0);assert.equal(q.connections.length,1);assert.notEqual(p.id,q.id);assert.equal(JSON.stringify(raw),before);assert(q.elements.filter(e=>e.type==='node').every(e=>e.parentId));const r=K.solve(q,0,{collisions:false});assert(!r.blocked);assert.equal(E.freedom(q,r).free,1);assert(!q.elements.some(e=>e.drive));
});
test('Explicitly selected AI rotary drive rotates about its actual body anchor over the requested range',()=>{
 const p=A.build(parse(data()),{jointIds:['hinge'],driver:true}),drive=p.elements.find(e=>e.drive),start=K.solve(p,0,{collisions:false}),end=K.solve(p,60,{collisions:false});assert.equal(K.driveRange(p).unit,'°');assert(!start.blocked);assert(!end.blocked);assert(Math.abs(end.poses[drive.id].angle-start.poses[drive.id].angle-60)<1e-6);assert(K.distance(start.poses[drive.id].c,end.poses[drive.id].c)<1e-6);
});
test('AI JSON fences are accepted but scripts, oversized text and unexpected format are rejected',()=>{
 assert.equal(parse('```json\n'+JSON.stringify(data())+'\n```').bodies.length,2);for(const bad of ['alert(1)',JSON.stringify({...data(),format:'other'}),JSON.stringify({...data(),version:2}),'x'.repeat(A.MAX_BYTES+1)])assert.throws(()=>parse(bad));assert.throws(()=>parse('{"__proto__":{},"format":"KINMO-MAGIC"}'),/kľúč/);
});
test('AI data must use the exact source image and its original pixels',()=>{
 for(const change of [r=>r.image.width=500,r=>r.image.height=700,r=>r.bodies[0].points[0].x=-1,r=>r.bodies[0].points[0].y=601,r=>r.bodies[0].width=0,r=>r.bodies[0].points.pop()]){const raw=data();change(raw);assert.throws(()=>parse(raw));}
});
test('AI cannot replace the established scale or origin and cannot silently invent a missing scale',()=>{
 const raw=data(),scale=M.calibration(image,raw.calibration.a,raw.calibration.b,300,'distance');raw.calibration.distance=500;assert.throws(()=>A.parse(JSON.stringify(raw),image,scale),/kalibráciu/);raw.calibration=null;assert.throws(()=>parse(raw),/mierka/);assert.equal(A.parse(JSON.stringify(raw),image,scale).scale.distance,300);
});
test('AI rejects dangling anchors, duplicate IDs, unsupported joints, curve misuse and impossible drivers',()=>{
 for(const change of [r=>r.bodies[1].id='frame',r=>r.bodies[0].anchors.push(r.bodies[0].anchors[0]),r=>r.joints[0].a.anchor='missing',r=>r.joints[0].b.body='missing',r=>r.joints[0].type='execute',r=>r.joints[0].type='point-path',r=>r.driver.body='frame',r=>r.driver.max=-10,r=>r.bodies[0].fixed=false]){const raw=data();change(raw);assert.throws(()=>parse(raw));}
 assert.throws(()=>A.build(parse(data()),{jointIds:['missing']}));
});
test('A moving AI slot remains rigidly attached to its named body in local coordinates',()=>{
 const raw=data();raw.joints=[];raw.driver=null;raw.bodies.push({id:'guide',name:'Drážka na ramene',type:'slot',fixed:false,attachedTo:'arm',width:12,points:[{x:400,y:220},{x:500,y:180}],anchors:[]});const p=A.build(parse(raw)),slot=p.elements.find(e=>e.name==='Drážka na ramene'),arm=p.elements.find(e=>e.id===slot.parentId),r=E.design(p,0);assert.equal(arm.name,'Pohyblivé rameno');assert(K.distance(r.poses[slot.id].path[0],M.worldFromPixel(raw.bodies[2].points[0],parse(raw).scale))<1e-6);
});
test('AI point-path and prismatic connections preserve guide ownership and validate supported guide types',()=>{
 const raw=data();raw.driver=null;raw.bodies.push({id:'slot',name:'Pevná kulisa',type:'slot',fixed:true,width:12,points:[{x:250,y:300},{x:800,y:300}],anchors:[]});raw.joints=[{id:'slot_joint',name:'Čap v kulise',type:'point-path',a:{body:'arm',anchor:'pivot'},b:{body:'slot',anchor:'curve'},evidence:'Čap na pohyblivom ramene.'}];let p=A.build(parse(raw),{jointIds:['slot_joint']});assert(!K.solve(p,0,{collisions:false}).blocked);raw.joints[0].type='prismatic';assert.throws(()=>parse(raw),/rail/);raw.bodies[2].type='rail';p=A.build(parse(raw),{jointIds:['slot_joint']});assert.equal(p.connections[0].type,'prismatic');
});
test('AI attached guides cannot reference missing owners or create hidden fixed moving assemblies',()=>{
 const raw=data();raw.bodies.push({id:'slot',name:'Kulisa',type:'slot',fixed:true,attachedTo:'arm',width:12,points:[{x:250,y:300},{x:800,y:300}],anchors:[]});assert.throws(()=>parse(raw));raw.bodies[2].fixed=false;raw.bodies[2].attachedTo='missing';assert.throws(()=>parse(raw));
});
test('AI rejects a changed calibration endpoint even when the numeric pixel scale stays equal',()=>{
 const raw=data(),scale=M.calibration(image,raw.calibration.a,raw.calibration.b,300,'distance');raw.calibration.b={x:100,y:600};raw.calibration.distance=300*300/700;assert.throws(()=>A.parse(JSON.stringify(raw),image,scale),/kalibráciu/);
});
test('AI rejects a floating guide and subpixel normalized body coordinates',()=>{
 const raw=data();raw.bodies.push({id:'guide',name:'Pohyblivá kulisa bez vlastníka',type:'slot',fixed:false,width:12,points:[{x:100,y:100},{x:500,y:100}],anchors:[]});assert.throws(()=>parse(raw),/attachedTo/);const normalized=data();normalized.bodies[1].points=[{x:.25,y:.5},{x:.65,y:.25}];assert.throws(()=>parse(normalized));
});
test('AI joints on a carried rail use world orientation rather than the rail local angle',()=>{
 const raw=data();raw.driver=null;raw.joints=[];raw.bodies[1].anchors.push({id:'guide_pin',x:400,y:220,radius:5});raw.bodies.push({id:'rail',name:'Vedenie na ramene',type:'rail',fixed:false,attachedTo:'arm',width:12,points:[{x:400,y:220},{x:700,y:220}],anchors:[]},{id:'slider',name:'Vozík',type:'panel',fixed:false,width:14,points:[{x:400,y:220},{x:500,y:220}],anchors:[{id:'a',x:400,y:220,radius:5}]});raw.joints.push({id:'slide',name:'Posuvný kĺb',type:'prismatic',a:{body:'rail',anchor:'curve'},b:{body:'slider',anchor:'a'},evidence:'Vozík je vedený na ramene.'});const p=A.build(parse(raw),{jointIds:['slide']}),rows=KinmoWorkbench.constraints(p,E.design(p,0));assert.equal(rows.filter(r=>r.status==='error').length,0);
});

test('AI provenance and every unresolved assumption survive Finish and the native project round-trip',()=>{
 const raw=data();raw.unknowns=Array.from({length:24},(_,i)=>('Nejasnosť '+i+' '+ 'detail '.repeat(40)).trim());const draft=parse(raw),p=A.build(draft,{jointIds:['hinge'],driver:true}),finished=M.finish(p,image,draft.scale,'AI projekt');assert.equal(finished.source.name,'Magic import · AI');assert.deepEqual(finished.source.unknowns,raw.unknowns);assert.match(finished.source.note,/Kalibrácia/);const back=KinmoExport.parseNative(KinmoExport.serializeNative(finished,{motion:20}));assert.deepEqual(back.project.source.unknowns,raw.unknowns);assert.equal(back.project.source.name,'Magic import · AI');const invalid=K.copy(finished);invalid.source.unknowns=[7];assert.throws(()=>K.validateProject(invalid),/nejasností/);
});
