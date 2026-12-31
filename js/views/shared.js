/* ==========================================================================
   views/shared.js — read-only tournament opened from a share link
   Nothing here can write: the tournament comes from the URL, not the device.
   ========================================================================== */
(function (root) {
  "use strict";
  const EFTM = root.EFTM;
  const ui = EFTM.ui;
  const icons = EFTM.icons;

  function render(rootEl, params) {
    const data = EFTM.share.unpack(params.payload);
    if (!data) {
      rootEl.innerHTML = ui.empty({
        icon: "alert",
        title: "اللينك غير صالح",
        text: "اللينك ناقص أو اتعدّل. اطلب من صاحب البطولة يبعته تاني كامل.",
        actions: '<a class="btn btn--ghost" href="#/">الرئيسية</a>'
      });
      return;
    }
    EFTM.share.applyGlobals(data.players);
    document.title = data.t.name + " — عرض للقراءة فقط";
    EFTM.views.tournament.renderShared(rootEl, data.t);
  }

  EFTM.views = EFTM.views || {};
  EFTM.views.shared = render;
})(window);
