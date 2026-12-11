/* Manual display cover: the casing and J-slot are fixed; the pin belongs to the moving cover.
   The operator selects the staged path; one pin alone does not impose that sequence mechanically. */
(function (global) {
  'use strict';
  const K = global.Kinematics, KIND = 'panel-cover', NAME = 'Zakrytovanie displeja ovládacieho panelu';
  const defaults = {
    modelVersion: 2, frameLength: 500, frameHeight: 55, panelLength: 340, panelThickness: 6,
    coverHeight: 88, slotMargin: 28, curveRadius: 20, hookDepth: 40,
    slotWidth: 12, bearingRadius: 5, pinX: 80, pinY: 0,
    displayX: 65, displayLength: 220, closedAngle: 180, openAngle: 0,
    turnStart: 55, travelMin: 0, travelMax: 100, openingOrder: 'slide-turn',
  };
  const types = { 'guide-plate':'ground', 'console-frame': 'ground', 'console-stand': 'ground', 'console-display': 'ground', 'console-controls': 'ground', 'display-cover': 'panel', 'cover-slot': 'slot', 'cover-pin': 'bearing' };
  const roles = { 'guide-plate':'guidePlate', 'console-frame': 'consoleFrame', 'console-stand': 'consoleStand', 'console-display': 'display', 'console-controls': 'controls', 'display-cover': 'cover', 'cover-slot': 'coverSlot', 'cover-pin': 'guidePin' };
  const names = { 'guide-plate':'Pevné plechové krytovanie s kulisou', 'console-frame': 'Pevný ovládací panel', 'console-stand': 'Stojan panela', 'console-display': 'Displej', 'console-controls': 'Tlačidlá a núdzové zastavenie', 'display-cover': 'Preklápací kryt displeja', 'cover-slot': 'Drážka J · pevná na plechovom krytovaní', 'cover-pin': 'Vodiaci čap · pevne na pohyblivom kryte' };
  const provenance = { estimated: true, source: 'Tri dodané CAD pohľady krytu ovládacieho panela bez rozmerových kót.', reference: './projects/panel-cover-reference.svg', note: 'Odhadovaný ručne ovládaný kryt s čapom vo fixovanej drážke J. Pevný plech a pohyblivý kryt sú samostatné tuhé celky. Poradie posuvu a preklopenia určuje operátor, nie samotný čap. Schéma predlohy zobrazuje tento model, nie pôvodný CAD.' };
  const smooth = t => t * t * t * (10 + t * (-15 + 6 * t));
  const rect = (x,y,w,h) => [{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
  function localSlot(p) {
    const left={x:p.slotMargin,y:0}, bend=p.panelLength-p.slotMargin-p.curveRadius, r=p.curveRadius;
    const points=[left,{x:bend,y:0}];
    for(let i=1;i<=64;i++){const a=i/64*Math.PI/2;points.push({x:bend+r*Math.sin(a),y:-r+r*Math.cos(a)});}
    points.push({x:p.panelLength-p.slotMargin,y:-p.hookDepth});
    return points;
  }
  function prepare(project) {
    const p=project.parameters,path=localSlot(p).map(v=>({x:p.pinX+v.x-p.slotMargin,y:p.pinY+v.y+p.hookDepth})), lengths=[0];
    for(let i=1;i<path.length;i++)lengths.push(lengths[i-1]+K.distance(path[i-1],path[i]));
    const length=lengths.at(-1);
    const at = u => {
      const s=K.clamp(u,0,1)*length;let i=1;while(i<lengths.length-1&&lengths[i]<s)i++;
      const t=(s-lengths[i-1])/(lengths[i]-lengths[i-1]||1);
      return {x:K.lerp(path[i-1].x,path[i].x,t),y:K.lerp(path[i-1].y,path[i].y,t)};
    };
    return {kind:KIND,path,length,at};
  }
  function outline(p) {
    const L=p.panelLength,h=p.coverHeight/2,top=-Math.max(h,p.hookDepth+p.slotWidth+8);
    return [{x:0,y:-h+8},{x:8,y:-h},{x:L*.72,y:-h},{x:L*.78,y:top},{x:L-14,y:top},{x:L,y:-h},{x:L,y:h-6},{x:L-6,y:h},{x:6,y:h},{x:0,y:h-6}];
  }
  function create() {
    const p={version:1,id:K.uid(),name:NAME,kind:KIND,parameters:{...K.copy(K.defaults),...defaults},controls:null,elements:[],connections:[],dimensions:[],trajectories:[],simulation:{...K.simulationDefaults,mode:'kinematic'},provenance:K.copy(provenance)};
    const z={'guide-plate':2,'console-frame':0,'console-stand':-1,'console-display':1,'console-controls':2,'display-cover':1.5,'cover-slot':4,'cover-pin':5};
    for(const [id,type] of Object.entries(types))p.elements.push({...K.makeElement(type),id,name:names[id],role:roles[id],primary:true,locked:!['display-cover','cover-pin','cover-slot'].includes(id),drive:false,z:z[id],color:id==='console-display'?'#568c30':id==='cover-pin'?'#b27931':'#66717c',plane:['display-cover','cover-slot','cover-pin'].includes(id)?1:0});
    Object.assign(p.elements.find(e=>e.id==='cover-pin'),{parentId:'display-cover',parentPoint:'a',x:defaults.slotMargin,y:0,radius:defaults.bearingRadius});
    Object.assign(p.elements.find(e=>e.id==='cover-slot'),{parentId:'guide-plate',parentPoint:'a'});
    p.connections=[{id:'cover-pin-in-slot',a:{elementId:'cover-pin',point:'a'},b:{elementId:'cover-slot',point:'curve'},type:'point-path',value:0,name:'Čap krytu v pevnej kulise J',builtin:true}];
    return p;
  }
  function migrate(input) {
    if(input.parameters?.modelVersion===2)return input;
    const base=create(),copy=K.copy(input);copy.parameters={...copy.parameters,modelVersion:2};
    const required=new Set(Object.keys(types));copy.elements=[...base.elements,...copy.elements.filter(e=>!required.has(e.id))];
    copy.connections=[...base.connections,...copy.connections.filter(j=>!j.builtin)];return copy;
  }
  function validate(p) {
    if(p.modelVersion!==2||p.travelMin!==0||p.travelMax!==100||!['slide-turn','turn-slide'].includes(p.openingOrder)||p.turnStart<10||p.turnStart>90||p.frameLength<200||p.frameHeight<20||p.panelLength<100||p.panelLength>p.frameLength-100||p.coverHeight<30||p.panelThickness>p.coverHeight/2||p.slotMargin<p.slotWidth/2+3||p.panelLength<=2*p.slotMargin+2*p.curveRadius||p.curveRadius<=p.slotWidth/2+1||p.hookDepth<p.curveRadius+1||p.hookDepth>p.coverHeight||p.slotWidth<2*p.bearingRadius+1||p.coverHeight/2<p.slotWidth/2+4||p.displayX<0||p.displayLength<40||p.displayX+p.displayLength>p.frameLength-100||p.pinX<0||p.pinX>p.frameLength||p.closedAngle!==180||p.openAngle!==0)throw new Error('Neplatné rozmery krytu. Skontrolujte dĺžku panela a krytu, polomer ohybu, šírku drážky, priemer čapu a hranicu fáz 10–90 %.');
  }
  function phases(project) {
    const p=project.parameters;
    return [{motion:0,name:'Zakryté'},{motion:p.turnStart,name:p.openingOrder==='slide-turn'?'Vysunuté':'Preklopené'},{motion:100,name:'Odkryté'}];
  }
  function solve(project,motion,options={}) {
    const p=project.parameters,profile=options.profile?.kind===KIND?options.profile:prepare(project),q=K.clamp(motion,0,100),first=q<=p.turnStart;
    const u=smooth(first?q/p.turnStart:(q-p.turnStart)/(100-p.turnStart)),slideFirst=p.openingOrder==='slide-turn';
    const slide=slideFirst?(first?u:1):(first?0:u),turn=slideFirst?(first?0:u):(first?u:1);
    const manual=options.coverPose,slideProgress=manual?K.clamp(manual.slide,0,1):slide;
    const angle=manual?K.clamp(manual.angle,0,180):K.lerp(p.closedAngle,p.openAngle,turn),pin=profile.at(1-slideProgress),localPin={x:p.slotMargin,y:0},offset=K.rotate(localPin,angle);
    const origin={x:pin.x-offset.x,y:pin.y-offset.y},world=v=>K.worldPoint({a:origin,angle},v),path=profile.path,cover=outline(p).map(world);
    const displayY=p.pinY-24,displayOutline=rect(p.displayX,displayY,p.displayLength,12);
    const frameY=p.pinY+p.hookDepth+18,frameOutline=rect(0,frameY,p.frameLength,p.frameHeight),standX=p.frameLength*.55,standOutline=[{x:standX-60,y:frameY+p.frameHeight},{x:standX+60,y:frameY+p.frameHeight},{x:standX+40,y:frameY+p.frameHeight+28},{x:standX+25,y:frameY+p.frameHeight+100},{x:standX-25,y:frameY+p.frameHeight+100},{x:standX-40,y:frameY+p.frameHeight+28}];
    const plateOrigin={x:p.pinX-18,y:p.pinY-18},plateOutline=rect(plateOrigin.x,plateOrigin.y,p.panelLength-2*p.slotMargin+36,p.hookDepth+36);
    const controlsOutline=rect(p.frameLength-90,p.pinY-28,75,28),linePose=(a,b,extra={})=>({a,b,angle:K.angleOf(a,b),length:K.distance(a,b),...extra});
    const poses={
      'guide-plate':linePose(plateOutline[0],plateOutline[1],{outline:plateOutline}),
      'console-frame':linePose({x:0,y:frameY},{x:p.frameLength,y:frameY},{outline:frameOutline}),
      'console-stand':linePose(standOutline[0],standOutline[1],{outline:standOutline}),
      'console-display':linePose(displayOutline[0],displayOutline[1],{outline:displayOutline}),
      'console-controls':linePose(controlsOutline[0],controlsOutline[1],{outline:controlsOutline}),
      'display-cover':linePose(origin,world({x:p.panelLength,y:0}),{angle,outline:cover,c:pin,controlOrigin:origin}),
      'cover-slot':linePose(path[0],path.at(-1),{path,angle:0,controlOrigin:plateOrigin}),
      'cover-pin':{a:pin,b:pin,angle,length:0},
    };
    const error=K.nearestOnPath(pin,path).distance,issues=[],invalid=[];
    if(error>K.toleranceOf(project)){issues.push('Vodiaci čap opustil drážku krytu.');invalid.push('cover-pin','cover-slot');}
    const covered=displayOutline.every(v=>K.pointInPolygon(v,cover));
    if(!manual&&q===0&&!covered){issues.push('Kryt v zatvorenej polohe nezakrýva celý displej. Upravte rozmery alebo polohu displeja.');invalid.push('display-cover','console-display');}
    return {poses,profile,angle,displacement:profile.length*slideProgress,residual:error,issues,invalid,collisions:[],collisionIssues:[],phase:manual?'manual':first?(slideFirst?'slide':'turn'):(slideFirst?'turn':'slide'),phaseLabel:manual?'Ručné ovládanie · dve súradnice':first?(slideFirst?'Vysúvanie krytu':'Preklápanie krytu'):(slideFirst?'Preklápanie krytu':'Zasunutie pod panel'),slotProgress:slideProgress,turnProgress:(180-angle)/180,pinLocal:localPin,guideErrors:{pin:error,mount:K.distance(world(localPin),pin)},mobility:{physical:2,manualInputs:['Posuv čapu v kulise','Otočenie krytu okolo čapu']},displayCovered:covered,estimated:true};
  }
  function bounds(project) {
    const p=project.parameters,r=p.panelLength+p.coverHeight+p.hookDepth;
    return [{x:Math.min(-p.panelLength,p.pinX-r),y:p.pinY-r},{x:Math.max(p.frameLength+30,p.pinX+p.panelLength*2),y:p.frameHeight+p.hookDepth+180}];
  }
  global.PanelCover=Object.freeze({KIND,NAME,defaults,provenance,create,migrate,validate,prepare,solve,phases,bounds,outline});
  K.registerProject({kind:KIND,defaults,types,roles,provenance,locks:{'display-cover':false,'cover-pin':false,'cover-slot':false},attachments:p=>({'cover-pin':{parentId:'display-cover',parentPoint:'a',x:p.slotMargin,y:0,angle:0},'cover-slot':{parentId:'guide-plate',parentPoint:'a',x:0,y:0,angle:0}}),create,migrate,validate,prepare,solve,phases,bounds,range:()=>({min:0,max:100,unit:'%',label:'Otvorenie krytu'})});
})(globalThis);
