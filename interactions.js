/* ==========================================================================
   PTU Digital Engineering Hub — 通用交互：折叠面板与选项卡
   ========================================================================== */

(function () {
  "use strict";

  // ---------- 折叠面板 ----------
  document.querySelectorAll(".acc-trigger").forEach(function (trigger) {
    trigger.addEventListener("click", function () {
      const item = trigger.closest(".acc-item");
      if (!item) return;
      const open = item.classList.toggle("is-open");
      trigger.setAttribute("aria-expanded", String(open));
    });
  });

  // ---------- 选项卡 ----------
  document.querySelectorAll("[data-tabs]").forEach(function (tabs) {
    const buttons = Array.prototype.slice.call(
      tabs.querySelectorAll('[role="tab"]')
    );
    const panels = Array.prototype.slice.call(
      tabs.querySelectorAll("[data-panel]")
    );

    function activate(key) {
      buttons.forEach(function (btn) {
        const selected = btn.dataset.tab === key;
        btn.setAttribute("aria-selected", String(selected));
        btn.tabIndex = selected ? 0 : -1;
      });
      panels.forEach(function (panel) {
        panel.hidden = panel.dataset.panel !== key;
      });
    }

    buttons.forEach(function (btn, index) {
      btn.addEventListener("click", function () {
        activate(btn.dataset.tab);
      });
      btn.addEventListener("keydown", function (e) {
        let next = null;
        if (e.key === "ArrowRight") next = buttons[(index + 1) % buttons.length];
        if (e.key === "ArrowLeft")
          next = buttons[(index - 1 + buttons.length) % buttons.length];
        if (e.key === "Home") next = buttons[0];
        if (e.key === "End") next = buttons[buttons.length - 1];
        if (next) {
          e.preventDefault();
          next.focus();
          activate(next.dataset.tab);
        }
      });
    });

    if (buttons.length) activate(buttons[0].dataset.tab);
  });
})();
