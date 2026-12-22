// Simple and professional mode: joining by dragging, modifier gestures, short menus, and one project open in two tabs.
const point = (view, x, y) => view.evaluate(([x, y]) => { const m = $('#mechanism-canvas').getScreenCTM(); return [x * m.a + m.e, y * m.d + m.f]; }, [x, y]);
const port = (view, id, key) => view.evaluate(([id, key]) => { const p = state.result.poses[id][key]; return [p.x, p.y]; }, [id, key]);
async function drag(view, from, to, key) {
  const a = await point(view, ...from), b = await point(view, ...to);
  await view.mouse.move(...a); if (key) await view.keyboard.down(key);
  await view.mouse.down(); await view.mouse.move(...b, { steps: 8 }); await view.mouse.up(); if (key) await view.keyboard.up(key);
}
const fresh = (view, level = 'basic') => view.evaluate(async (level) => {
  await kinmoStorageReady; const K = Kinematics, link = (id, y, name) => ({ ...K.makeElement('link', 100, y), id, name, length: 150, angle: 0 });
  await replaceProject(K.validateProject({ ...K.preset('custom'), elements: [{ ...K.makeElement('bearing', 0, 0), id: 'pin', locked: true, name: 'Čap' }, link('arm', 100, 'Rameno'), link('rod', 250, 'Tiahlo'), { ...K.makeElement('slot', 350, -50), id: 'slot', name: 'Kulisa' }] }));
  setDetailLevel(level); setMode('edit'); fitView(); renderScene();
}, level);
const joints = (view) => view.evaluate(() => state.project.connections.map((j) => `${j.type}:${j.a.elementId}.${j.a.point}-${j.b.elementId}.${j.b.point}`).join());
const menu = async (view, x, y) => { await view.mouse.click(...await point(view, x, y), { button: 'right' }); const items = await view.locator('.canvas-context-menu [role^="menuitem"]').allInnerTexts(); await view.keyboard.press('Escape'); await view.keyboard.press('Escape'); return items; };

export async function checkSimpleMode(view, check) {
  await fresh(view);
  await drag(view, await port(view, 'arm', 'a'), [2, 2]);
  check('Jednoduchý režim: pustenie bodu na bod ich hneď spojí', await joints(view) === 'revolute:arm.a-pin.a' && await view.locator('#snap-choices').isVisible());
  await view.locator('[data-action="quick-joint-type"][data-type="fixed"]').click();
  check('Typ spojenia sa zmení jedným klikom bez ďalšieho kroku Späť', await joints(view) === 'fixed:arm.a-pin.a' && await view.evaluate(() => state.history.length === 1));
  await view.keyboard.press('Control+z');
  check('Späť vráti presun aj spojenie naraz', await joints(view) === '' && (await port(view, 'arm', 'a'))[0] === 100);
  await view.keyboard.down('Alt'); await drag(view, await port(view, 'arm', 'a'), [2, 2]); await view.keyboard.up('Alt');
  check('Alt posúva bez prichytenia a spojenia', await joints(view) === '');
  await fresh(view); await drag(view, await port(view, 'arm', 'b'), await port(view, 'rod', 'a'), 'Shift');
  check('Shift a ťahanie spojí vzdialené body a priblíži voľné teleso', await joints(view) === 'revolute:arm.b-rod.a' && await view.evaluate(() => Kinematics.distance(state.result.poses.arm.b, state.result.poses.rod.a) < .01 && state.history.length === 1));
  await fresh(view); await drag(view, await port(view, 'pin', 'a'), await view.evaluate(() => { const p = state.result.poses.slot.path; return [p[p.length >> 1].x, p[p.length >> 1].y]; }), 'Shift');
  check('Shift a ťahanie vloží čap do kulisy', await joints(view) === 'point-path:pin.a-slot.curve');
  await fresh(view); await drag(view, [175, 100], [175, 180], 'Control');
  check('Ctrl a ťahanie presúva kópiu', await view.evaluate(() => state.project.elements.length === 5 && state.project.elements.find((e) => e.id === 'arm').y === 100 && Math.abs(state.project.elements.at(-1).y - 180) < 6 && state.history.length === 1));
  await fresh(view); const short = await menu(view, 175, 100);
  check('Krátka ponuka telesa začína spojením', short.length <= 8 && short[0].startsWith('Spojiť s') && short.some((label) => label.startsWith('Viac')), short.map((s) => s.trim().split('\n')[0]).join(' | '));
  await view.mouse.click(...await point(view, 100, 100), { button: 'right' });
  await view.locator('.canvas-context-menu [role^="menuitem"]').first().click(); await view.locator('.canvas-context-menu').getByText('Čap · A').first().click();
  check('Ponuka Spojiť s spojí najbližší diel', await joints(view) === 'revolute:arm.a-pin.a');
  await fresh(view, 'advanced'); const full = await menu(view, 175, 100);
  check('Profesionálny režim má úplnú ponuku a ručné prichytávanie', full.length > short.length && await view.evaluate(() => !snappingActive()));
  await view.evaluate(() => setDetailLevel('basic'));
}

export async function checkTwoTabs(first, second, check) {
  await first.evaluate(async () => { await kinmoStorageReady; await replaceProject({ ...Kinematics.preset('fourbar'), name: 'Dve karty' }); saveProject(true); await state.saveJob?.completion; });
  await second.reload(); await second.waitForSelector('#workspace'); await second.evaluate(() => kinmoStorageReady);
  const edit = (view, name) => view.evaluate((name) => { pushHistory(); state.project.elements[0].name = name; changed(true); return saveProject(); }, name);
  const stored = () => first.evaluate(() => readProjects().map((p) => p.elements[0]?.name));
  check('Obe karty majú otvorený ten istý projekt', await first.evaluate(() => state.project.id) === await second.evaluate(() => state.project.id));
  await second.evaluate(() => { pushHistory(); state.project.elements[0].name = 'Zmena B'; changed(true); clearTimeout(autosaveTimer); });
  await edit(first, 'Zmena A'); await second.waitForFunction(() => state.storageConflict);
  await second.evaluate(() => saveProject());
  check('Novšia verzia z inej karty sa neprepíše', (await stored()).join() === 'Zmena A' && await second.locator('#modal [data-action="conflict-copy"]').isVisible());
  await second.locator('#modal [data-action="conflict-copy"]').click();
  check('Vlastná verzia sa uloží ako kópia', (await stored()).sort().join() === 'Zmena A,Zmena B');
  await first.evaluate(() => { const p = readProjects().find((p) => p.elements[0].name === 'Zmena B'); return loadProject(p, null, true); });
  await edit(second, 'Zmena C'); await first.waitForFunction(() => state.project.elements[0].name === 'Zmena C', null, { timeout: 5000 }).catch(() => {});
  check('Karta bez zmien prevezme novšiu verziu', await first.evaluate(() => state.project.elements[0].name) === 'Zmena C');
}
