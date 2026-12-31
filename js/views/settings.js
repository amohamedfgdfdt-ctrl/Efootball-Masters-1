const ViewSettings = (function(){
  function init(params){

  const DB = EFTM_DB, UI = EFTM_UI;
  function refreshToggles(){
    const db = DB.loadDB();
    const bellOnIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M18 8a6 6 0 0 0-12 0c0 6-2.5 7-2.5 7h17S18 14 18 8Z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>`;
    const bellOffIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M18 8a6 6 0 0 0-9.5-4.9M6 6.3C5.2 7.6 4.9 9.1 4.9 8c0 6-2.4 7-2.4 7H15"/><path d="M10 20a2 2 0 0 0 4 0"/><path d="M3 3l18 18"/></svg>`;
    const sparkleIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M12 3l1.8 4.7L18 9.5l-4.2 1.8L12 16l-1.8-4.7L6 9.5l4.2-1.8Z"/><path d="M19 15l.8 2.1L22 18l-2.2.9L19 21l-.8-2.1L16 18l2.2-.9Z"/></svg>`;
    document.getElementById("sound-toggle").innerHTML = db.settings.sound !== false ? `${bellOnIcon} مفعّل` : `${bellOffIcon} معطّل`;
    document.getElementById("fx-toggle").innerHTML = db.settings.effects !== false ? `${sparkleIcon} مفعّل` : `${sparkleIcon} معطّلة`;
  }
  refreshToggles();
  
  document.getElementById("sound-toggle").onclick = () => {
    const db = DB.loadDB();
    db.settings.sound = db.settings.sound === false ? true : false;
    DB.saveDB(); refreshToggles();
    if (db.settings.sound) UI.Sound.click();
  };
  document.getElementById("fx-toggle").onclick = () => {
    const db = DB.loadDB();
    db.settings.effects = db.settings.effects === false ? true : false;
    DB.saveDB(); refreshToggles();
    UI.toast(db.settings.effects ? "تم تفعيل التأثيرات" : "تم تعطيل التأثيرات", "✨");
  };
  
  document.getElementById("export-backup").onclick = () => {
    const blob = new Blob([DB.exportBackupJSON()], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "eftm-backup.json";
    link.click();
    localStorage.setItem("eftm_last_backup_ts", String(Date.now()));
    UI.toast("تم تصدير النسخة الاحتياطية", "💾");
  };
  
  document.getElementById("import-backup-btn").onclick = () => document.getElementById("import-file").click();
  document.getElementById("import-file").onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        DB.importBackupJSON(reader.result);
        UI.toast("تم استيراد النسخة الاحتياطية بنجاح", "✅");
        setTimeout(() => location.reload(), 800);
      } catch (err) {
        UI.toast("ملف النسخة الاحتياطية غير صالح", "⚠️");
      }
    };
    reader.readAsText(file);
  };
  
  document.getElementById("reset-btn").onclick = () => {
    if (!confirm("هل أنت متأكد؟ سيتم حذف كل البيانات نهائيًا ولا يمكن التراجع.")) return;
    DB.resetDatabase();
    UI.toast("تم حذف كل البيانات", "🗑");
    setTimeout(() => navigate("home"), 800);
  };
  
  const notifs = DB.loadDB().notifications.slice(0, 20);
  document.getElementById("notif-list").innerHTML = notifs.length ? notifs.map(n => `
    <div style="display:flex;gap:8px;padding:8px 0;border-bottom:1px solid var(--border);font-size:13px;">
      <span>${UI.glyphIcon(n.icon,14)}</span><span>${UI.escapeHtml(n.text)}</span>
    </div>`).join("") : `<div class="page-sub">لا توجد إشعارات بعد</div>`;

  /* ---------------------------------------------------------------------
     Cloud sync card — accounts (Google) + real-time sync across devices.
     Purely UI here; all the actual sync logic lives in EFTM_DB (see the
     "Cloud sync (accounts)" section of the data layer).
  --------------------------------------------------------------------- */
  function renderCloudSyncBody(status) {
    const host = document.getElementById("cloud-sync-body");
    if (!host) return;
    const config = DB.getFirebaseConfig();
    const user = DB.getCloudUser();

    if (!config) {
      host.innerHTML = `
        <p class="page-sub">اربط الموقع بحساب جوجل عشان بياناتك تتزامن أوتوماتيك بين كل أجهزتك. الخطوة دي اختيارية تمامًا — من غيرها الموقع شغال محليًا زي ما هو.</p>
        <button class="btn btn-sm btn-primary" id="cloud-setup-btn" style="margin-top:8px;">${UI.glyphIcon("⚙️",14)} إعداد المزامنة السحابية</button>
        <div id="cloud-setup-form" style="display:none; margin-top:12px;">
          <p class="page-sub" style="margin-bottom:6px;">الصق إعدادات Firebase من Project settings، وأضف databaseURL كما هو ظاهر في Realtime Database → Data إذا لم يكن موجودًا في الإعدادات:</p>
          <textarea id="cloud-config-input" rows="6" style="width:100%; font-family:monospace; font-size:12px;" placeholder='{"apiKey": "...", "authDomain": "...", "databaseURL": "...", "projectId": "...", ...}'></textarea>
          <button class="btn btn-sm btn-primary btn-block" id="cloud-config-save" style="margin-top:8px;">حفظ وتفعيل</button>
        </div>`;
      document.getElementById("cloud-setup-btn").onclick = () => {
        document.getElementById("cloud-setup-form").style.display = "block";
      };
      document.getElementById("cloud-config-save").onclick = () => {
        const raw = document.getElementById("cloud-config-input").value.trim();
        if (!raw) return;
        let parsed;
        try { parsed = JSON.parse(raw); }
        catch (e) {
          try { parsed = Function('"use strict"; return (' + raw + ")")(); }
          catch (e2) { UI.toast("صيغة الإعدادات مش صحيحة", "⚠️"); return; }
        }
        if (!parsed || !parsed.apiKey || !parsed.authDomain || !parsed.projectId || !parsed.databaseURL) { UI.toast("الإعدادات ناقصة — تأكد من apiKey و authDomain و projectId و databaseURL", "⚠️"); return; }
        DB.setFirebaseConfig(parsed);
        UI.toast("تم الحفظ — جاري التفعيل", "☁️");
        DB.initCloudSyncIfConfigured();
      };
      return;
    }

    if (status === "connecting") {
      host.innerHTML = `<p class="page-sub">${UI.glyphIcon("☁️",14)} جاري تسجيل الدخول وفحص النسختين قبل المزامنة...</p>`;
      return;
    }

    if (status === "conflict") {
      host.innerHTML = `
        <div class="page-sub" style="margin-bottom:10px;">وجدنا بيانات مختلفة على هذا الجهاز وفي السحابة. لم نستبدل أي نسخة. اختر النسخة التي تريد اعتمادها.</div>
        <div style="display:grid;gap:8px;">
          <button class="btn btn-primary btn-block" id="cloud-use-device">الاحتفاظ ببيانات هذا الجهاز ورفعها</button>
          <button class="btn btn-block" id="cloud-use-remote">استعادة بيانات السحابة على هذا الجهاز</button>
        </div>`;
      document.getElementById("cloud-use-device").onclick = () => {
        if (!confirm("سيتم اعتماد بيانات هذا الجهاز كنسخة الحساب السحابية، مع حفظ نسخة احتياطية محلية. متابعة؟")) return;
        if (DB.resolveCloudConflict("device")) UI.toast("تم اعتماد بيانات الجهاز وبدء المزامنة", "☁️");
      };
      document.getElementById("cloud-use-remote").onclick = () => {
        if (!confirm("سيتم استبدال بيانات هذا الجهاز بنسخة السحابة، مع حفظ نسخة الجهاز الحالية احتياطيًا. متابعة؟")) return;
        if (DB.resolveCloudConflict("cloud")) {
          UI.toast("تمت استعادة بيانات السحابة", "☁️");
          if (typeof renderRoute === "function") renderRoute();
        }
      };
      return;
    }

    if (user) {
      host.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px;">
          ${user.photoURL ? `<img src="${user.photoURL}" alt="" style="width:38px;height:38px;border-radius:50%;">` : ""}
          <div style="flex:1;">
            <div style="font-weight:700;font-size:14px;">${UI.escapeHtml(user.displayName || user.email || "")}</div>
            <div class="page-sub" style="margin:0;">${status === "error" ? "حصل خطأ في المزامنة" : "متزامن الآن عبر كل أجهزتك"}</div>
          </div>
        </div>
        <button class="btn btn-sm" id="cloud-signout-btn" style="margin-top:10px;">تسجيل الخروج</button>`;
      document.getElementById("cloud-signout-btn").onclick = async () => {
        await DB.signOutCloud();
        UI.toast("تم تسجيل الخروج — البيانات هتفضل محلية على الجهاز ده", "👋");
      };
      return;
    }

    // configured, but signed out
    host.innerHTML = `
      <p class="page-sub">${status === "error" ? "تعذر تحميل مكتبة المزامنة — تحقق من الاتصال بالإنترنت." : "سجّل دخولك بجوجل عشان تفعّل المزامنة بين أجهزتك."}</p>
      <button class="btn btn-sm btn-primary" id="cloud-signin-btn" style="margin-top:8px;">${UI.glyphIcon("🔐",14)} تسجيل الدخول بجوجل</button>
      <button class="btn btn-sm" id="cloud-forget-btn" style="margin-top:8px;">إلغاء إعداد المزامنة</button>`;
    document.getElementById("cloud-signin-btn").onclick = async () => {
      try {
        await DB.signInWithGoogle();
      } catch (e) {
        console.error(e);
        UI.toast("فشل تسجيل الدخول", "⚠️");
      }
    };
    document.getElementById("cloud-forget-btn").onclick = () => {
      if (!confirm("هيتم إلغاء إعداد المزامنة السحابية، وبياناتك هتفضل محلية بس على الجهاز ده. متأكد؟")) return;
      DB.clearFirebaseConfig();
      renderCloudSyncBody("not-configured");
    };
  }

  DB.onCloudStatusChange((status) => renderCloudSyncBody(status));
  renderCloudSyncBody(DB.getFirebaseConfig() ? (DB.getCloudUser() ? "synced" : "signed-out") : "not-configured");

  }
  return { init };
})();

