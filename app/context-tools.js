/* Context menus outside the canvas use the same commands as their visible controls. Native text editing is preserved. */
"use strict";
  function workspaceContextItems(scope, source) {
    const item = (action, label) => ({ id: `ui:${action}`, label });
    if (scope === "project")
      return [
        item("load-saved", "Otvoriť uložený projekt"),
        item("duplicate-project", "Duplikovať projekt"),
        item("delete-project", "Odstrániť projekt…"),
      ];
    if (scope === "palette")
      return [
        item(
          source?.dataset.action === "draw-shape"
            ? "draw-shape"
            : "context-add-element",
          "Vložiť tento prvok",
        ),
        item("mechanism-kit", "Zostavy"),
        item("help", "Pomoc a klávesové skratky"),
      ];
    if (scope === "playback")
      return [
        item("play", state.playing ? "Pozastaviť" : "Spustiť prehrávanie"),
        item("reset", "Na začiatok pohybu"),
        item("loop", "Opakovať prehrávanie"),
        item("timelineVisible", "Skryť prehrávanie"),
      ];
    if (scope === "profile")
      return [
        item("view-analysis", "Analýza celého pohybu"),
        item("profileVisible", "Skryť pohybový profil"),
        item("export", "Exportovať…"),
      ];
    if (scope === "inspector")
      return [
        item("properties-overview", "Vlastnosti prvku…"),
        item("open-full-properties", "Pokročilé vlastnosti…"),
        item("selection-settings", "Spojenia / uloženie…"),
        item("toggle-inspector", "Skryť vlastnosti"),
      ];
    if (scope === "analysis")
      return [
        item("view-editor", "Späť do editora"),
        item("diagnostics", "Diagnostika konkrétnych väzieb"),
        item("export", "Exportovať…"),
      ];
    return [
      item("projects", "Projekty"),
      item("save", "Uložiť"),
      item("export", "Exportovať…"),
      item("settings", "Nastavenia, vzhľad a export"),
      item("shortcuts", "Pomoc a klávesové skratky"),
    ];
  }
  function onWorkspaceContextMenu(event) {
    if (
      event.defaultPrevented ||
      state.gifExport ||
      state.storageLoading ||
      event.target?.closest?.("input,textarea,select,code,[contenteditable],a")
    )
      return false;
    const target = event.target,
      project = target.closest?.('[data-action="load-saved"]'),
      palette = target.closest?.(".component-card");
    const scope = project
      ? "project"
      : palette
        ? "palette"
        : target.closest?.("#playback-panel")
          ? "playback"
          : target.closest?.("#motion-profile-panel")
            ? "profile"
            : target.closest?.("#properties-panel")
              ? "inspector"
              : target.closest?.("#analysis-workspace")
                ? "analysis"
                : target.closest?.(".app-header,.context-bar")
                  ? "workspace"
                  : null;
    if (!scope) return false;
    event.preventDefault();
    event.stopPropagation();
    const source = project || palette;
    state.contextMenuState = {
      isOpen: true,
      targetId: null,
      targetType: scope,
      uiData: { ...(source?.dataset || {}) },
    };
    contextMenu.open({
      x: event.clientX,
      y: event.clientY,
      title: "Možnosti pracovného priestoru",
      items: workspaceContextItems(scope, source),
    });
    return true;
  }
