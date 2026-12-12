/* One geometric graph for analytical templates and editable models. Playback laws do not add physical constraints. */
(function (global) {
  "use strict";
  const K = global.Kinematics,
    E = global.KinmoEditor;
  const angle = (v) => ((((v + 180) % 360) + 360) % 360) - 180;
  const cache = new WeakMap();
  function graph(project) {
    const signature = JSON.stringify([
      project.kind,
      project.parameters,
      project.elements,
      project.connections,
      project.source?.kind,
    ]);
    const cached = cache.get(project);
    if (cached?.signature === signature) return cached.value;
    const reference = E.design(project, K.driveRange(project).min);
    const model =
      project.kind === "custom"
        ? project
        : E.editableCopy(project, K.driveRange(project).min, {
            result: reference,
            mechanicalGraph: true,
          });
    const assumptions = [];
    if (
      project.kind === "double-drawer" ||
      project.source?.kind === "double-drawer"
    )
      assumptions.push(
        "Uvoľnenie zadnej opory je predpísaný odhad. Vo fyzických väzbách chýba model západky alebo dorazu.",
      );
    if (
      project.kind === "panel-cover" ||
      project.source?.kind === "panel-cover"
    )
      assumptions.push(
        "Kryt má dve ručné súradnice: polohu čapu v kulise a otočenie okolo čapu. Prehrávaný cyklus predpisuje ich poradie.",
      );
    const value = {
      model,
      reference,
      assumptions,
      inputs: model.elements
        .filter((e) => e.drive)
        .map((e) => ({
          elementId: e.id,
          mode: e.driveMode === "linear" ? "linear" : "rotary",
        })),
      playback: project.kind !== "custom",
    };
    cache.set(project, { signature, value });
    return value;
  }
  function result(project, sample) {
    const poses = { ...sample.poses };
    for (const e of project.elements)
      if (e.type === "rail" && poses[e.id] && !poses[e.id].path)
        poses[e.id] = { ...poses[e.id], path: [poses[e.id].a, poses[e.id].b] };
    return { ...sample, poses };
  }
  function mobility(project, sample, options = {}) {
    const g = graph(project),
      r = result(project, sample),
      estimate = E.freedom(g.model, r, {
        ...options,
        local: project.kind === "custom" ? options.local : true,
      });
    let singular = estimate.singular;
    if (
      project.kind !== "custom" &&
      estimate.free &&
      estimate.driven &&
      !options.local
    ) {
      const range = K.driveRange(project),
        step = (range.max - range.min) * 0.002,
        nearby = [sample.motion - step, sample.motion + step].filter(
          (q) => q >= range.min && q <= range.max,
        );
      singular =
        nearby.length > 0 &&
        nearby.every(
          (q) =>
            E.freedom(
              g.model,
              result(
                project,
                K.solve(project, q, { collisions: false, forces: false }),
              ),
              { local: true },
            ).free < estimate.free,
        );
    }
    return {
      ...estimate,
      singular,
      method: "constraint-jacobian",
      inputs: g.inputs,
      playback: g.playback,
      assumptions: g.assumptions,
    };
  }
  function invariants(project, sample, g = graph(project)) {
    const rows = [],
      rest = g.reference.poses,
      poses = sample.poses,
      tolerance = K.toleranceOf(project);
    const add = (e, kind, mm, degrees) =>
      rows.push({
        id: `${kind}-${e.id}`,
        key: `e:${e.id}`,
        name: `${e.name} · ${{ rigidity: "tuhosť", attachment: "pevná montáž", grounding: "pevné uloženie" }[kind]}`,
        type: kind,
        scope: "geometry",
        mm,
        degrees,
        a: poses[e.id]?.a,
        b: null,
        prescribed: false,
        status:
          mm == null || degrees == null
            ? "missing"
            : Math.max(mm, degrees) > tolerance
              ? "error"
              : "ok",
        elementIds: [e.id, ...(e.parentId ? [e.parentId] : [])],
      });
    for (const e of g.model.elements) {
      if (!rest[e.id] || K.isElastic(e)) continue;
      const base = rest[e.id],
        pose = poses[e.id];
      if (!pose) {
        add(e, "rigidity", null, null);
        continue;
      }
      const keys = ["b", ...(e.type === "panel" ? ["c"] : [])],
        errors = [];
      for (const key of keys)
        if (base[key])
          errors.push(
            pose[key]
              ? K.distance(
                  K.worldPoint(pose, K.localPoint(base, base[key])),
                  pose[key],
                )
              : Infinity,
          );
      for (const key of ["path", "outline"])
        if (
          base[key]?.length &&
          !(
            key === "outline" &&
            e.type === "motor" &&
            !project.elements.some(
              (v) => v.id === e.parentId && v.role === "motor-housing",
            )
          )
        ) {
          const current = pose[key];
          if (!current || current.length !== base[key].length)
            errors.push(Infinity);
          else
            for (let i = 0; i < current.length; i++)
              errors.push(
                K.distance(
                  K.worldPoint(pose, K.localPoint(base, base[key][i])),
                  current[i],
                ),
              );
        }
      if (errors.length)
        add(
          e,
          "rigidity",
          errors.every(Number.isFinite) ? Math.max(...errors) : null,
          0,
        );
      if (e.parentId && !e.drive) {
        const parent = poses[e.parentId],
          parentRest = rest[e.parentId],
          origin = parent?.[e.parentPoint] || parent?.a,
          originalOrigin = parentRest?.[e.parentPoint] || parentRest?.a;
        if (parent && parentRest && origin && originalOrigin) {
          const expected = K.worldPoint(
            { a: origin, angle: parent.angle },
            K.localPoint(
              { a: originalOrigin, angle: parentRest.angle },
              base.a,
            ),
          );
          add(
            e,
            "attachment",
            K.distance(expected, pose.a),
            ["bearing", "node"].includes(e.type)
              ? 0
              : Math.abs(
                  angle(
                    pose.angle - parent.angle - (base.angle - parentRest.angle),
                  ),
                ),
          );
        } else add(e, "attachment", null, null);
      } else if (!e.parentId && !e.drive && e.locked)
        add(
          e,
          "grounding",
          K.distance(base.a, pose.a),
          Math.abs(angle(pose.angle - base.angle)),
        );
    }
    return rows;
  }
  global.KinmoMechanics = Object.freeze({
    graph,
    result,
    mobility,
    invariants,
  });
})(globalThis);
