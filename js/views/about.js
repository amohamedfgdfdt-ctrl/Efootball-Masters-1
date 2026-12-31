/* ==========================================================================
   views/about.js — حول الموقع
   ========================================================================== */
(function (root) {
  "use strict";
  const EFTM = root.EFTM;
  const ui = EFTM.ui;
  const icons = EFTM.icons;

  const FEATURES = [
    { icon: "trophy", title: "ستة أنظمة بطولات", text: "دوري، كأس، دوري أبطال أوروبا، كأس عالم، يورو، وكأس مخصص — كل نظام بقواعده الكاملة." },
    { icon: "bracket", title: "براكيت يعمل فعليًا", text: "الفائز ينتقل تلقائيًا للدور التالي، مع دعم الذهاب والعودة وركلات الترجيح." },
    { icon: "layers", title: "مجموعات وقرعة", text: "توزيع عشوائي على المجموعات، ترتيب لكل مجموعة، وتأهل تلقائي للأدوار الإقصائية." },
    { icon: "table", title: "ترتيب وإحصائيات", text: "نقاط وفارق أهداف وهدافون وأفضل دفاع — كل رقم محسوب من نتائجك الحقيقية." },
    { icon: "crown", title: "سجل وقاعة مشاهير", text: "كل بطولة مكتملة تُحفظ مع بطلها وجوائزها، وكل بطولة محذوفة تبقى نسخة من بياناتها." },
    { icon: "database", title: "بياناتك على جهازك", text: "حفظ محلي موثوق مع نسخ احتياطي واستعادة، ومزامنة سحابية اختيارية." }
  ];

  function render(rootEl) {
    const db = loadDB();
    rootEl.innerHTML =
      '<div class="card"><div class="about-hero">' +
        '<img src="./assets/brand-lockup.svg" alt="Efootball Masters">' +
        '<p class="hero__tag">بطولات احترافية .. منافسة أقوى .. متعة أكبر</p>' +
        '<p class="muted" style="max-width:60ch">Efootball Masters منصة لإدارة بطولات إيفوتبول بين الأصدقاء: أنشئ البطولة، وزّع اللاعبين، سجّل النتائج، وتابع الترتيب والإحصائيات والسجل وقاعة المشاهير في مكان واحد.</p>' +
        '<div class="row gap-10 wrap">' +
          '<a class="btn btn--primary" href="#/create">' + icons.get("plus", 16) + "بطولة جديدة</a>" +
          '<a class="btn btn--ghost" href="#/tournaments">' + icons.get("trophy", 16) + "البطولات</a>" +
        "</div>" +
      "</div></div>" +

      '<section class="section"><div class="section__head"><h2 class="section__title">' + icons.get("sparkle", 19) + "المميزات</h2></div>" +
        '<div class="about-features">' + FEATURES.map(f =>
          '<div class="feature"><span class="feature__icon">' + icons.get(f.icon, 19) + "</span>" +
          '<div class="feature__title">' + ui.esc(f.title) + "</div>" +
          '<div class="feature__text">' + ui.esc(f.text) + "</div></div>").join("") + "</div></section>" +

      '<section class="section"><div class="grid grid--2">' +
        '<div class="card"><div class="card__head"><span class="card__title">' + icons.get("play", 17) + "كيف تبدأ</span></div>" +
          '<div class="card__body stack gap-10">' +
            ["أضف اللاعبين من صفحة متحف اللاعب.",
             "اضغط «بطولة جديدة» واختر الاسم والنوع.",
             "اختر اللاعبين ثم إعدادات المنافسة.",
             "سجّل نتائج كل مباراة وتابع الترتيب."].map((step, i) =>
              '<div class="row gap-10"><span class="rank-pill">' + ui.num(i + 1) + "</span><span class=\"small\">" + ui.esc(step) + "</span></div>").join("") +
          "</div></div>" +
        '<div class="card"><div class="card__head"><span class="card__title">' + icons.get("info", 17) + "معلومات</span></div>" +
          '<div class="card__body">' +
            '<div class="kv"><span class="kv__k">الإصدار</span><span class="kv__v">2.3.0</span></div>' +
            '<div class="kv"><span class="kv__k">الهوية</span><span class="kv__v">Midnight Gold</span></div>' +
            '<div class="kv"><span class="kv__k">اللاعبون المسجّلون</span><span class="kv__v">' + ui.num(db.players.length) + "</span></div>" +
            '<div class="kv"><span class="kv__k">البطولات</span><span class="kv__v">' + ui.num(db.tournaments.length) + "</span></div>" +
            '<div class="kv"><span class="kv__k">المستودع</span><a class="link ltr" href="https://github.com/amohamedfgdfdt-ctrl/Efootball-Masters-1" target="_blank" rel="noopener">GitHub</a></div>' +
            '<div class="kv"><span class="kv__k">التقنية</span><span class="kv__v">HTML · CSS · JavaScript</span></div>' +
          "</div></div>" +
      "</div></section>" +

      '<section class="section"><div class="card card--pad center">' +
        '<p class="small muted">كل البيانات محفوظة محليًا على جهازك بمفتاح <span class="ltr">eftm_database_v1</span>. لا يتم إرسال أي شيء إلى أي خادم إلا إذا فعّلت المزامنة السحابية بنفسك.</p>' +
      "</div></section>";
  }

  EFTM.views = EFTM.views || {};
  EFTM.views.about = render;
})(window);
