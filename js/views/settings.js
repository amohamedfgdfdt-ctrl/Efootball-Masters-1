/* ==========================================================================
   views/settings.js — الإعدادات: البيانات، النسخ الاحتياطي، السحابة، التفضيلات
   ========================================================================== */
(function (root) {
  "use strict";
  const EFTM = root.EFTM;
  const ui = EFTM.ui;
  const icons = EFTM.icons;

  function storageInfo() {
    let bytes = 0;
    try { bytes = new Blob([localStorage.getItem("eftm_database_v1") || ""]).size; } catch (e) { bytes = 0; }
    return bytes > 1024 ? (bytes / 1024).toFixed(1) + " كيلوبايت" : bytes + " بايت";
  }

  function downloadBackup() {
    try {
      const data = exportBackupJSON();
      const blob = new Blob([data], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const d = new Date();
      const stamp = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      a.href = url;
      a.download = "efootball-masters-backup-" + stamp + ".json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      ui.toast("تم تنزيل النسخة الاحتياطية", "success");
    } catch (err) {
      console.error(err);
      ui.toast("تعذر إنشاء النسخة الاحتياطية", "error");
    }
  }

  function importBackup() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json,.json";
    input.addEventListener("change", () => {
      const file = input.files && input.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          importBackupJSON(String(reader.result));
          ui.toast("تمت استعادة البيانات بنجاح", "success");
          EFTM.router.refresh();
        } catch (err) {
          console.error(err);
          ui.toast("الملف غير صالح — تأكد أنه نسخة احتياطية من الموقع", "error");
        }
      };
      reader.readAsText(file);
    });
    input.click();
  }

  function cloudPanel() {
    const config = typeof getFirebaseConfig === "function" ? getFirebaseConfig() : null;
    const user = typeof getCloudUser === "function" ? getCloudUser() : null;
    return '<div class="card"><div class="card__head"><span class="card__title">' + icons.get("cloud", 17) + "المزامنة السحابية</span>" +
      '<span class="badge ' + (config ? "badge--gold" : "") + '">' + (config ? "مفعّلة" : "غير مفعّلة") + "</span></div>" +
      '<div class="card__body stack gap-12">' +
        '<p class="hint">المزامنة اختيارية. بدونها تعمل كل البطولات على هذا الجهاز فقط. أضف إعدادات Firebase Realtime Database لمزامنة البطولات بين الأجهزة ومشاركتها مع الأصدقاء.</p>' +
        (user
          ? '<div class="review-row"><span class="k">الحساب المتصل</span><span class="v">' + ui.esc(user.email || user.displayName || "حساب جوجل") + "</span></div>" +
            '<button class="btn btn--ghost" type="button" data-act="signout">تسجيل الخروج</button>'
          : '<div class="field"><label class="label" for="fbConfig">إعدادات Firebase (JSON)</label>' +
            '<textarea class="textarea ltr" id="fbConfig" data-role="fb" dir="ltr" placeholder=\'{"apiKey":"...","databaseURL":"https://...firebaseio.com"}\'>' +
            ui.esc(config ? JSON.stringify(config, null, 2) : "") + "</textarea></div>" +
            '<div class="row gap-8 wrap">' +
              '<button class="btn btn--gold" type="button" data-act="saveconfig">' + icons.get("save", 16) + "حفظ الإعدادات</button>" +
              '<button class="btn btn--primary" type="button" data-act="signin">تسجيل الدخول بجوجل</button>' +
              (config ? '<button class="btn btn--quiet" type="button" data-act="clearconfig">مسح الإعدادات</button>' : "") +
            "</div>") +
      "</div></div>";
  }

  function render(rootEl) {
    const db = loadDB();
    const reduceMotion = !!db.settings.reduceMotion;
    document.documentElement.setAttribute("data-motion", reduceMotion ? "reduced" : "full");

    rootEl.innerHTML =
      '<div class="page-head">' +
        '<div><div class="page-head__eyebrow">' + icons.get("settings", 15) + "التحكم في الموقع</div>" +
          '<h1 class="page-head__title">الإعدادات</h1>' +
          '<p class="page-head__sub">إدارة البيانات والنسخ الاحتياطي والمزامنة وتفضيلات العرض.</p></div>' +
      "</div>" +
      '<div class="settings-grid">' +
        '<div class="card"><div class="card__head"><span class="card__title">' + icons.get("database", 17) + "البيانات والحفظ</span></div>" +
          '<div class="card__body stack gap-10">' +
            '<div class="setting-row"><div><div class="setting-row__label">نسخة احتياطية</div>' +
              '<div class="setting-row__desc">تنزيل كل البيانات كملف JSON واحد.</div></div>' +
              '<button class="btn btn--gold btn--sm" type="button" data-act="export">' + icons.get("download", 15) + "تنزيل</button></div>" +
            '<div class="setting-row"><div><div class="setting-row__label">استعادة نسخة</div>' +
              '<div class="setting-row__desc">استبدال البيانات الحالية بملف احتياطي.</div></div>' +
              '<button class="btn btn--ghost btn--sm" type="button" data-act="import">' + icons.get("upload", 15) + "اختيار ملف</button></div>" +
            '<div class="setting-row"><div><div class="setting-row__label">إعادة تعيين</div>' +
              '<div class="setting-row__desc">حذف كل البطولات واللاعبين من هذا الجهاز.</div></div>' +
              '<button class="btn btn--danger btn--sm" type="button" data-act="reset">' + icons.get("trash", 15) + "إعادة تعيين</button></div>" +
            '<div class="kv"><span class="kv__k">حجم البيانات</span><span class="kv__v">' + storageInfo() + "</span></div>" +
            '<div class="kv"><span class="kv__k">مفتاح التخزين</span><span class="kv__v ltr">eftm_database_v1</span></div>' +
            '<div class="kv"><span class="kv__k">اللاعبون / البطولات</span><span class="kv__v num">' + ui.num(db.players.length) + " / " + ui.num(db.tournaments.length) + "</span></div>" +
          "</div></div>" +

        '<div class="card"><div class="card__head"><span class="card__title">' + icons.get("sparkle", 17) + "تفضيلات العرض</span></div>" +
          '<div class="card__body stack gap-10">' +
            '<div class="setting-row"><div><div class="setting-row__label">تقليل الحركة</div>' +
              '<div class="setting-row__desc">إيقاف الانتقالات والتأثيرات الحركية.</div></div>' +
              '<label class="switch"><input type="checkbox" data-role="motion"' + (reduceMotion ? " checked" : "") + '><span class="switch__track"></span></label></div>' +
            '<div class="setting-row"><div><div class="setting-row__label">الإشعارات</div>' +
              '<div class="setting-row__desc">مسح كل الإشعارات المحفوظة.</div></div>' +
              '<button class="btn btn--ghost btn--sm" type="button" data-act="clearnotif">' + icons.get("bell", 15) + "مسح</button></div>" +
            '<div class="kv"><span class="kv__k">المظهر</span><span class="kv__v">Midnight Gold (ثابت)</span></div>' +
            '<div class="kv"><span class="kv__k">اللغة</span><span class="kv__v">العربية — RTL</span></div>' +
          "</div></div>" +

        cloudPanel() +

        '<div class="card"><div class="card__head"><span class="card__title">' + icons.get("info", 17) + "معلومات التطبيق</span></div>" +
          '<div class="card__body">' +
            '<div class="kv"><span class="kv__k">الإصدار</span><span class="kv__v">2.4.1</span></div>' +
            '<div class="kv"><span class="kv__k">آخر حفظ</span><span class="kv__v">' + ui.ago(db.createdAt) + "</span></div>" +
            '<div class="kv"><span class="kv__k">الترخيص</span><span class="kv__v">استخدام شخصي</span></div>' +
            '<div class="kv"><span class="kv__k">حول الموقع</span><a class="link" href="#/about">صفحة حول الموقع</a></div>' +
          "</div></div>" +
      "</div>";

    const q = s => rootEl.querySelector(s);
    q('[data-act="export"]').addEventListener("click", downloadBackup);
    q('[data-act="import"]').addEventListener("click", importBackup);
    q('[data-act="reset"]').addEventListener("click", () => {
      ui.confirm({
        title: "إعادة تعيين البيانات",
        text: "سيتم حذف كل اللاعبين والبطولات من هذا الجهاز نهائيًا. ننصح بتنزيل نسخة احتياطية أولًا.",
        confirmText: "حذف الكل", danger: true
      }).then(ok => {
        if (!ok) return;
        resetDatabase();
        ui.toast("تمت إعادة التعيين", "success");
        EFTM.router.refresh();
      });
    });
    const motion = q('[data-role="motion"]');
    motion.addEventListener("change", () => {
      const db2 = loadDB();
      db2.settings.reduceMotion = motion.checked;
      saveDB();
      document.documentElement.setAttribute("data-motion", motion.checked ? "reduced" : "full");
      ui.toast(motion.checked ? "تم تقليل الحركة" : "تم تفعيل الحركة", "success");
    });
    q('[data-act="clearnotif"]').addEventListener("click", () => {
      const db2 = loadDB();
      db2.notifications = [];
      saveDB();
      if (root.EFTM.refreshNotifBadge) root.EFTM.refreshNotifBadge();
      ui.toast("تم مسح الإشعارات", "success");
    });

    const saveConfig = q('[data-act="saveconfig"]');
    if (saveConfig) saveConfig.addEventListener("click", () => {
      const raw = q('[data-role="fb"]').value.trim();
      if (!raw) { ui.toast("الصق إعدادات Firebase أولًا", "error"); return; }
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") throw new Error("bad");
        setFirebaseConfig(parsed);
        ui.toast("تم حفظ الإعدادات — أعد تحميل الصفحة لتفعيل المزامنة", "success");
        render(rootEl);
      } catch (e) {
        ui.toast("صيغة JSON غير صحيحة", "error");
      }
    });
    const signIn = q('[data-act="signin"]');
    if (signIn) signIn.addEventListener("click", () => {
      if (!getFirebaseConfig()) { ui.toast("احفظ إعدادات Firebase الأول ثم سجّل الدخول", "error"); return; }
      signIn.disabled = true;
      signIn.textContent = "جاري الاتصال...";
      Promise.resolve(signInWithGoogle())
        .then(() => { ui.toast("تم تسجيل الدخول", "success"); render(rootEl); })
        .catch(err => {
          console.warn("Cloud sign-in failed:", err);
          ui.toast("تعذر تسجيل الدخول — تأكد من إعدادات Firebase", "error");
          render(rootEl);
        });
    });
    const signOut = q('[data-act="signout"]');
    if (signOut) signOut.addEventListener("click", () => {
      Promise.resolve(signOutCloud()).then(() => { ui.toast("تم تسجيل الخروج", "success"); render(rootEl); });
    });
    const clearConfig = q('[data-act="clearconfig"]');
    if (clearConfig) clearConfig.addEventListener("click", () => {
      clearFirebaseConfig();
      ui.toast("تم مسح إعدادات السحابة", "success");
      render(rootEl);
    });
  }

  EFTM.views = EFTM.views || {};
  EFTM.views.settings = render;
})(window);
