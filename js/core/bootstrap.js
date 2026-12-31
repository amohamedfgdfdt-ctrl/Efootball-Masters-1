window.addEventListener("hashchange", renderRoute);
document.addEventListener("DOMContentLoaded", () => {
  EFTM_UI.applySavedTheme();
  document.getElementById("eftm-nav-host").appendChild(buildNav());
  renderRoute();
  maybeShowBackupReminder();
  maybeShowFirstRunGuide();
  EFTM_DB.initCloudSyncIfConfigured();
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("./sw.js", { scope: "./" })
      .catch(error => console.warn("Offline cache registration failed:", error));
  }
});

// Since there's no account or server sync, the only copy of a person's
// tournaments is whatever's in this browser's storage. Nudge them to export
// a backup every couple of weeks — but only once per cooldown window, not
// on every single visit, and only once they actually have data worth losing.
function maybeShowBackupReminder(){
  const TWO_WEEKS_MS = 14 * 24 * 60 * 60 * 1000;
  try {
    const db = EFTM_DB.loadDB();
    if (!db.tournaments || !db.tournaments.length) return;

    const lastBackup = Number(localStorage.getItem("eftm_last_backup_ts") || 0);
    const lastReminder = Number(localStorage.getItem("eftm_last_backup_reminder_ts") || 0);
    const now = Date.now();

    const backupIsStale = (now - lastBackup) > TWO_WEEKS_MS;
    const reminderIsDue = (now - lastReminder) > TWO_WEEKS_MS;

    if (backupIsStale && reminderIsDue) {
      setTimeout(() => {
        EFTM_UI.toast("بياناتك محفوظة على جهازك بس — يفضّل تصدّر نسخة احتياطية من الإعدادات", "💾");
      }, 1200);
      localStorage.setItem("eftm_last_backup_reminder_ts", String(now));
    }
  } catch (e) {
    // Never let a reminder check break the app.
  }
}



function maybeShowFirstRunGuide(){
  const key="eftm_first_run_guide_v1";if(localStorage.getItem(key))return;
  const overlay=document.createElement("div");overlay.className="first-run-overlay";
  overlay.innerHTML='<div class="first-run-card" role="dialog" aria-modal="true" aria-labelledby="first-run-title"><span class="first-run-step">خطوة 1 من 3</span><h2 id="first-run-title">ضيف اللاعبين</h2><p>ابدأ بإضافة أصحابك مرة واحدة، وبعدها اختارهم في أي بطولة.</p><div class="first-run-dots"><i class="active"></i><i></i><i></i></div><div class="first-run-actions"><button type="button" class="btn" id="first-run-skip">تخطي</button><button type="button" class="btn btn-primary" id="first-run-next">التالي</button></div></div>';
  document.body.appendChild(overlay);
  const steps=[["ضيف اللاعبين","ابدأ بإضافة أصحابك مرة واحدة، وبعدها اختارهم في أي بطولة."],["اعمل البطولة","اختار الاسم والنوع واللاعيبة، وبعدها اعمل القرعة."],["سجّل النتايج","سجّل كل نتيجة وتابع الترتيب والإحصائيات تلقائيًا."]];
  let index=0;const finish=()=>{localStorage.setItem(key,"1");overlay.remove();};
  const paint=()=>{overlay.querySelector(".first-run-step").textContent="خطوة "+(index+1)+" من 3";overlay.querySelector("h2").textContent=steps[index][0];overlay.querySelector("p").textContent=steps[index][1];overlay.querySelectorAll(".first-run-dots i").forEach((dot,i)=>dot.classList.toggle("active",i===index));overlay.querySelector("#first-run-next").textContent=index===2?"ابدأ الاستخدام":"التالي";};
  overlay.querySelector("#first-run-skip").onclick=finish;overlay.querySelector("#first-run-next").onclick=()=>{if(index===2)return finish();index++;paint();};paint();
}
