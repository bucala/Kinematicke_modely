export async function checkSelectionTools(view,check){
 await view.evaluate(async()=>{await kinmoStorageReady;const K=Kinematics,S=KinmoShapeBody,body=S.create([{x:0,y:0},{x:240,y:0},{x:240,y:180},{x:0,y:180}],'Nosné teleso'),guide={...K.makeElement('slot',300,50),curveKind:'polyline',controls:[{x:10,y:15},{x:110,y:15}],name:'Voľná kulisa'};await replaceProject(K.validateProject({...K.preset('custom'),name:'Kontrola pohyblivosti',elements:[body,guide]}));state.snap=false;state.angleSnap=false;selectTarget(KinmoInteraction.pathKey(guide.id));fitView();renderScene();});
 const ids=await view.evaluate(()=>({body:state.project.elements[0].id,guide:state.project.elements[1].id}));
 await view.locator('#selection-summary [data-action="mobility"]').click();await view.locator('#mobility-form [name="mode"]').selectOption('free');await view.locator('#mobility-form button:not([type]),#mobility-form button[type="submit"]').last().click();
 check('Uvoľnená kulisa má skutočné tri voľnosti',await view.evaluate(({guide})=>state.project.elements.find(e=>e.id===guide).movableGuide&&!KinmoInteraction.fixed(state.project,{elementId:guide,point:'a'})&&KinmoEditor.freedom(state.project,state.result).free===6,ids));
 check('Presun telesa nezobrazuje náhodné riadiace body',await view.locator('#mechanism-canvas [data-element-control]').count()===0);
 await view.evaluate(({body,guide})=>{selectTarget(KinmoInteraction.elementKey(body));selectTarget(KinmoInteraction.pathKey(guide),true);},ids);
 await view.locator('#selection-summary [data-action="mount-guide"]').click();await view.locator('#guide-mount-form [name="align"]').selectOption('c');await view.locator('#guide-mount-form summary').click();await view.locator('#guide-mount-form [name="angle"]').fill('0');await view.locator('#guide-mount-form button:not([type]),#guide-mount-form button[type="submit"]').last().click();
 check('Spojenie zarovná A kulisy na C telesa a nechá voľnú zostavu',await view.evaluate(({body,guide})=>Kinematics.distance(state.result.poses[body].c,state.result.poses[guide].a)<.001&&KinmoEditor.freedom(state.project,state.result).free===3,ids));
 const before=await view.evaluate(({body,guide})=>({body:state.result.poses[body].a,path:state.result.poses[guide].path}),ids);
 const knob=await view.locator('#mechanism-canvas [data-edit-handle="move-x"] circle').evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,width:r.width};});
 await view.mouse.move(knob.x,knob.y);await view.mouse.down();await view.mouse.move(knob.x+42,knob.y,{steps:8});await view.mouse.up();
 const moved=await view.evaluate(({body,guide})=>({body:state.result.poses[body].a,path:state.result.poses[guide].path}),ids),dx=moved.body.x-before.body.x;
 check('Úchyt X presunie celý celok bez zmeny vzájomnej polohy',Math.abs(dx)>5&&Math.abs(moved.path[0].x-before.path[0].x-dx)<.001&&Math.abs(moved.body.y-before.body.y)<.001&&knob.width>=10&&knob.width<=14,JSON.stringify({knob,before,moved,dx}));
 await view.locator('#selection-summary [data-action="edit-geometry"]').click();
 const handle=view.locator('#mechanism-canvas [data-element-control="0"] rect'),rect=await handle.evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,width:r.width};});
 const original=await view.evaluate(({body,guide})=>({point:state.project.elements.find(e=>e.id===guide).controls[0],root:state.result.poses[body].a}),ids);
 await view.mouse.move(rect.x+8,rect.y);await view.mouse.down();await view.mouse.move(rect.x+30,rect.y+18,{steps:8});await view.mouse.up();
 check('Riadiaci bod sa chytí aj za väčšiu zásahovú plochu a nepohne nosičom',await view.evaluate(({ids,original})=>Kinematics.distance(state.result.poses[ids.body].a,original.root)<.001&&Kinematics.distance(state.project.elements.find(e=>e.id===ids.guide).controls[0],original.point)>1,{ids,original}));
 await view.evaluate(()=>{const v=state.view;state.view={...v,width:v.width/2,height:v.height/2};renderScene();});
 const zoomed=await handle.evaluate(e=>e.getBoundingClientRect().width);check('Uchopovač má rovnakých 10 px aj po zmene zoomu',Math.abs(rect.width-10)<.2&&Math.abs(zoomed-10)<.2);
 await view.locator('#selection-summary [data-action="finish-geometry"]').click();check('Dokončenie úpravy tvaru opäť skryje vrcholy',await view.locator('#mechanism-canvas [data-element-control]').count()===0);
 const simulated = await view.evaluate(({body, guide}) => {
   setMode('simulate');
   fitView();
   renderScene();
   const path = state.result.poses[guide].path;
   const matrix = document.querySelector('#mechanism-canvas').getScreenCTM();
   const midpoint = new DOMPoint((path[0].x + path[1].x) / 2, (path[0].y + path[1].y) / 2);
   return { screen: midpoint.matrixTransform(matrix).toJSON(), scale: matrix.a, body: state.result.poses[body].a, guide: path[0], project: JSON.stringify(state.project) };
 }, ids);
 await view.mouse.move(simulated.screen.x, simulated.screen.y);
 await view.mouse.down();
 await view.mouse.move(simulated.screen.x + 30, simulated.screen.y, {steps: 6});
 await view.mouse.up();
 check('V Simulácii sa voľná zostava dá presunúť bez zmeny uloženého návrhu', await view.evaluate(({ ids, simulated }) => {
   const shift = 30 / simulated.scale;
   return Math.abs(state.result.poses[ids.body].a.x - simulated.body.x - shift) < .1 && Math.abs(state.result.poses[ids.guide].path[0].x - simulated.guide.x - shift) < .1 && JSON.stringify(state.project) === simulated.project;
 }, { ids, simulated }));
 await view.evaluate(async()=>{const K=Kinematics,a={...K.makeElement('link',0,0),name:'Spodné teleso'},b={...K.makeElement('link',0,0),name:'Horné teleso'};await replaceProject(K.validateProject({...K.preset('custom'),name:'Prekrytie',elements:[a,b]}));state.snap=false;fitView();renderScene();});
 const at=await view.evaluate(()=>{const p=state.result.poses[state.project.elements[0].id],m=document.querySelector('#mechanism-canvas').getScreenCTM(),x=(p.a.x+p.b.x)/2,y=(p.a.y+p.b.y)/2;return {x:m.a*x+m.e,y:m.d*y+m.f};});
 await view.keyboard.down('Control');await view.mouse.click(at.x,at.y);await view.keyboard.up('Control');await view.waitForSelector('#overlap-picker:not([hidden])');
 const picker=await view.locator('#overlap-picker').textContent();check('Ctrl zobrazí pomenovaný výber prekrytých telies',picker.includes('Spodné teleso')&&picker.includes('Horné teleso'));
 await view.locator('#overlap-picker button[data-key]').filter({hasText:'Spodné teleso'}).click();check('Spodnú vrstvu možno vybrať priamo podľa názvu',await view.evaluate(()=>KinmoInteraction.target(state.project,state.selectedElementIds.at(-1)).element.name==='Spodné teleso'));
 const endpoint = await view.evaluate(() => {
   const a = state.result.poses[state.project.elements[0].id].a;
   const matrix = document.querySelector('#mechanism-canvas').getScreenCTM();
   return new DOMPoint(a.x, a.y).matrixTransform(matrix).toJSON();
 });
 await view.keyboard.down('Control');
 await view.mouse.click(endpoint.x, endpoint.y);
 await view.keyboard.up('Control');
 const upperPoint = view.locator('#overlap-picker button[data-key^="n:"]').filter({ hasText: 'Horné teleso · bod A' });
 await upperPoint.click();
 check('Prekrytý montážny bod sa dá vybrať podľa telesa a písmena', await view.evaluate(() => {
   const target = KinmoInteraction.target(state.project, state.selectedElementIds.at(-1));
   return target.type === 'node' && target.point === 'a' && target.element.name === 'Horné teleso';
 }));

}
