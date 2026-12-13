// Real pointer and keyboard regression: polygon -> carried guide -> rigid movement -> separation.
export async function checkShapeTools(view, check) {
  await view.evaluate(async () => {
    await kinmoStorageReady;
    await replaceProject(Kinematics.preset("custom"));
    state.snap = false;
  });
  await view.locator('#palette [data-action="draw-shape"]').click();
  const points = await view.evaluate(() => {
    const v = state.view,
      x = v.x + v.width * 0.3,
      y = v.y + v.height * 0.3,
      w = v.width * 0.25,
      h = v.height * 0.25;
    return [
      { x, y },
      { x: x + w, y },
      { x: x + w, y: y + h * 0.4 },
      { x: x + w * 0.65, y: y + h * 0.4 },
      { x: x + w * 0.65, y: y + h },
      { x, y: y + h },
    ];
  });
  const screen = async (world) =>
    view.evaluate((points) => {
      const m = document.querySelector("#mechanism-canvas").getScreenCTM();
      return points.map((p) => ({
        x: m.a * p.x + m.c * p.y + m.e,
        y: m.b * p.x + m.d * p.y + m.f,
      }));
    }, world);
  const pixels = await screen(points);
  for (const p of pixels) await view.mouse.click(p.x, p.y);
  const pending = await view.evaluate(() => ({
    draft: state.shapeDraft.points.length,
    bodies: state.project.elements.length,
    history: state.history.length,
  }));
  check(
    "Tvarové teleso je pred uzavretím iba návrh",
    pending.draft === 6 && pending.bodies === 0 && pending.history === 0,
  );
  await view.keyboard.press("Enter");
  const created = await view.evaluate(() => ({
    shape: state.project.elements[0]?.shapeBody,
    vertices: state.project.elements[0]?.outline.length,
    history: state.history.length,
    draft: state.shapeDraft,
  }));
  check(
    "Enter vytvorí uzavreté tvarové teleso jedným krokom",
    created.shape &&
      created.vertices === 6 &&
      created.history === 1 &&
      !created.draft,
  );
  await view.keyboard.press("Control+z");
  check(
    "Späť odstráni celé nové teleso",
    await view.evaluate(() => !state.project.elements.length),
  );
  await view.keyboard.press("Control+y");
  const pair = await view.evaluate(() => {
    const body = state.project.elements[0],
      at = state.result.poses[body.id].a;
    addElement("slot", { x: at.x + 30, y: at.y + 30 });
    const guide = state.project.elements.at(-1);
    guide.curveKind = "polyline";
    guide.controls = [
      { x: 0, y: 0 },
      { x: 80, y: 0 },
    ];
    state.project = Kinematics.validateProject(state.project);
    recalculate(false);
    selectTarget(KinmoInteraction.elementKey(body.id));
    selectTarget(KinmoInteraction.pathKey(guide.id), true);
    return { body: body.id, guide: guide.id };
  });
  await view.locator('#selection-summary [data-action="mount-guide"]').click();
  await view.locator('#guide-mount-form button:not([type]),#guide-mount-form button[type="submit"]').last().click();
  const before = await view.evaluate(
    ({ body, guide }) => ({
      body: state.result.poses[body],
      guide: state.result.poses[guide],
      group: state.project.elements.find((e) => e.id === body).rigidAssemblyId,
      free: KinmoEditor.freedom(state.project, state.result).free,
    }),
    pair,
  );
  check(
    "Teleso s dráhou vytvoria pohyblivú pevnú zostavu",
    !!before.group && before.free === 3,
  );
  // Select only the guide, then drag its middle. The body must move by the same world delta.
  await view.evaluate(
    ({ guide }) => selectTarget(KinmoInteraction.pathKey(guide)),
    pair,
  );
  const mid = {
      x: (before.guide.path[0].x + before.guide.path.at(-1).x) / 2,
      y: (before.guide.path[0].y + before.guide.path.at(-1).y) / 2,
    },
    [at] = await screen([mid]);
  await view.mouse.move(at.x, at.y);
  await view.mouse.down();
  await view.mouse.move(at.x + 55, at.y + 35, { steps: 8 });
  await view.mouse.up();
  const translated = await view.evaluate(
    ({ body, guide }) => ({
      a: state.result.poses[body].a,
      path: state.result.poses[guide].path,
    }),
    pair,
  );
  const dx = translated.a.x - before.body.a.x,
    dy = translated.a.y - before.body.a.y;
  check(
    "Ťahanie samotnej dráhy presunie aj spojené teleso",
    Math.hypot(dx, dy) > 10 &&
      Math.abs(translated.path[0].x - before.guide.path[0].x - dx) < 0.001 &&
      Math.abs(translated.path[0].y - before.guide.path[0].y - dy) < 0.001,
  );
  const rotation = await view.evaluate(
    ({ body, guide }) => ({
      pivot: state.result.poses[body].a,
      point: {
        x:
          (state.result.poses[guide].path[0].x +
            state.result.poses[guide].path.at(-1).x) /
          2,
        y: state.result.poses[guide].path[0].y,
      },
      angle: state.result.poses[body].angle,
      local: state.result.poses[guide].path.map((p) =>
        Kinematics.localPoint(state.result.poses[body], p),
      ),
    }),
    pair,
  );
  const v = {
      x: rotation.point.x - rotation.pivot.x,
      y: rotation.point.y - rotation.pivot.y,
    },
    end = { x: rotation.pivot.x - v.y, y: rotation.pivot.y + v.x },
    [startPixel, endPixel] = await screen([rotation.point, end]);
  await view.keyboard.down("Control");
  await view.keyboard.down("Shift");
  await view.mouse.move(startPixel.x, startPixel.y);
  await view.mouse.down();
  await view.mouse.move(endPixel.x, endPixel.y, { steps: 12 });
  await view.mouse.up();
  await view.keyboard.up("Shift");
  await view.keyboard.up("Control");
  const rotated = await view.evaluate(
    ({ body, guide }) => ({
      angle: state.result.poses[body].angle,
      local: state.result.poses[guide].path.map((p) =>
        Kinematics.localPoint(state.result.poses[body], p),
      ),
    }),
    pair,
  );
  check(
    "Ctrl+Shift a ťahanie otočí zostavu bez zmeny montáže",
    Math.abs(rotated.angle - rotation.angle) > 30 &&
      rotated.local.every(
        (p, i) =>
          Math.hypot(p.x - rotation.local[i].x, p.y - rotation.local[i].y) <
          0.001,
      ),
  );
  await view.evaluate(({ guide }) => {
    selectTarget(KinmoInteraction.pathKey(guide));
    rigidAssemblyModal(true, guide);
  }, pair);
  await view
    .locator(
      '#rigid-assembly-form button[type="submit"],#rigid-assembly-form button:not([type])',
    )
    .last()
    .click();
  check(
    "Rozpojenie obnoví dva samostatné diely",
    await view.evaluate(() =>
      state.project.elements.every((e) => !e.rigidAssemblyId && !e.parentId),
    ),
  );
  // The new menu is also reachable from the header and leaves text inputs to the browser.
  await view.locator(".app-header .brand").click({ button: "right" });
  await view.waitForSelector(".canvas-context-menu:not([hidden])");
  check(
    "Pravý klik v hlavičke ponúka projektové príkazy",
    await view
      .locator(".canvas-context-menu")
      .evaluate(
        (e) =>
          e.textContent.includes("Možnosti pracovného priestoru") &&
          e.textContent.includes("Uložiť"),
      ),
  );
  await view.keyboard.press("Escape");
  await view.locator('#palette [data-action="draw-shape"]').click();
  const [draftPoint] = await screen([points[0]]);
  await view.mouse.click(draftPoint.x, draftPoint.y);
  const count = await view.evaluate(() => state.project.elements.length);
  await view.keyboard.press("Escape");
  check(
    "Escape zahodí iba nedokončený obrys",
    await view.evaluate(
      (n) => !state.shapeDraft && state.project.elements.length === n,
      count,
    ),
  );
}

export async function checkShapeTouch(view,check){
 await view.evaluate(async()=>{await kinmoStorageReady;await replaceProject(Kinematics.preset('custom'));state.snap=false;});
 await view.locator('[data-action="toggle-sidebar"]:visible').click();await view.locator('#palette [data-action="draw-shape"]').click();
 const points=await view.evaluate(()=>{const v=state.view,m=document.querySelector('#mechanism-canvas').getScreenCTM();return [[.3,.25],[.7,.25],[.5,.5]].map(([x,y])=>({x:m.a*(v.x+v.width*x)+m.e,y:m.d*(v.y+v.height*y)+m.f}));});
 for(const p of points)await view.touchscreen.tap(p.x,p.y);
 const count=await view.evaluate(()=>state.shapeDraft?.points.length);
 await view.locator('#shape-tools [data-action="shape-finish"]').click();
 check('Dotyk nakreslí teleso bez zakrývajúceho panela prvkov',count===3&&await view.evaluate(()=>state.project.elements.length===1&&state.project.elements[0].shapeBody&&!document.querySelector('.sidebar').classList.contains('mobile-open')&&document.documentElement.scrollWidth<=innerWidth));
 await view.locator('#selection-summary [data-action="mobile-selection"]').click();await view.locator('#modal [data-action="edit-geometry"]').click();
 check('Mobil sprístupní vrcholy cez Upraviť tvar',await view.locator('#mechanism-canvas [data-outline-control]').count()===3);
 await view.locator('#selection-summary [data-action="mobile-selection"]').click();await view.locator('#modal [data-action="finish-geometry"]').click();
 await view.evaluate(()=>{const e=Kinematics.makeElement('slot',100,100);state.project=Kinematics.validateProject({...state.project,elements:[...state.project.elements,e]});changed(false);selectTarget(KinmoInteraction.pathKey(e.id));});
 await view.locator('#selection-summary [data-action="mobile-selection"]').click();await view.locator('#modal [data-action="mobility"]').click();await view.locator('#mobility-form button:not([type])').click();
 check('Mobil uvoľní kulisu cez nastavenie pohyblivosti',await view.evaluate(()=>state.project.elements.find(e=>e.type==='slot').movableGuide&&document.documentElement.scrollWidth<=innerWidth));

}
