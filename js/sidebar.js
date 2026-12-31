/* Efootball Masters — accessible sidebar navigation */
(function(){
  "use strict";
  const icon = {
    home:'<svg viewBox="0 0 24 24"><path d="m3 10 9-7 9 7"/><path d="M5 9.5V21h14V9.5M9 21v-7h6v7"/></svg>',
    trophy:'<svg viewBox="0 0 24 24"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4v2a4 4 0 0 0 4 4M17 6h3v2a4 4 0 0 1-4 4"/></svg>',
    chart:'<svg viewBox="0 0 24 24"><path d="M4 19V5M4 19h17"/><path d="m7 15 4-4 3 2 5-7"/></svg>',
    settings:'<svg viewBox="0 0 24 24"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.6.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.6-.9l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.9l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.6-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.6.9l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 1.9Z"/></svg>',
    table:'<svg viewBox="0 0 24 24"><path d="M4 5h16v14H4zM4 10h16M10 5v14"/></svg>',
    medal:'<svg viewBox="0 0 24 24"><circle cx="12" cy="14" r="6"/><path d="m8 9-2-6h4l2 5M16 9l2-6h-4l-2 5M10 14l1.4 1.4L14.5 12"/></svg>',
    history:'<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/></svg>',
    chevron:'<svg class="eftm-drawer-chevron" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>',
    close:'<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>',
    menu:'<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></svg>'
  };
  const groups = [
    {id:"manage",label:"إدارة البطولة",icon:"trophy",items:[{view:"tournament",label:"البطولات",icon:"trophy"},{view:"player",label:"متحف اللاعب",icon:"medal"}]},
    {id:"results",label:"النتائج والإحصائيات",icon:"chart",items:[
      {view:"leaderboard",label:"الترتيب",icon:"table"},
      {view:"statistics",label:"الإحصائيات",icon:"chart"},
      {view:"history",label:"السجل",icon:"history"},
      {view:"halloffame",label:"قاعة المشاهير",icon:"medal"}
    ]},
    {id:"system",label:"النظام",icon:"settings",items:[{view:"settings",label:"الإعدادات",icon:"settings"}]}
  ];
  function currentView(){
    const value=(location.hash.split("?")[0]||"").replace(/^#\/?/,"");
    return ["home","tournament","leaderboard","statistics","history","settings","halloffame","player"].includes(value)?value:"home";
  }
  function activeGroup(view){return groups.find(g=>g.items.some(item=>item.view===view))?.id||"";}
  function makeLink(item,home){
    const a=document.createElement("a");
    a.className=home?"eftm-drawer-home eftm-nav-item":"eftm-drawer-link eftm-nav-item";
    a.href="#/"+item.view;
    a.dataset.view=item.view;
    a.innerHTML=icon[item.icon]+"<span>"+item.label+"</span>";
    a.addEventListener("click",closeDrawer);
    return a;
  }
  let drawer,backdrop,menuButton,closeButton;
  function syncActive(){
    const view=currentView(),group=activeGroup(view);
    drawer.querySelectorAll("[data-view]").forEach(el=>el.classList.toggle("is-active",el.dataset.view===view));
    drawer.querySelectorAll(".eftm-drawer-group").forEach(el=>{
      const open=el.dataset.group===group;
      el.classList.toggle("is-open",open);
      const trigger=el.querySelector(".eftm-drawer-group-trigger");
      trigger.setAttribute("aria-expanded",String(open));
    });
  }
  function openDrawer(){
    syncActive();
    backdrop.classList.add("is-open");
    drawer.classList.add("is-open");
    document.body.classList.add("eftm-drawer-open");
    menuButton.setAttribute("aria-expanded","true");
    window.setTimeout(()=>closeButton.focus(),30);
  }
  function closeDrawer(){
    backdrop.classList.remove("is-open");
    drawer.classList.remove("is-open");
    document.body.classList.remove("eftm-drawer-open");
    menuButton.setAttribute("aria-expanded","false");
    menuButton.focus();
  }
  function build(){
    const host=document.getElementById("eftm-nav-host");
    if(host)host.innerHTML="";
    const topbar=document.querySelector(".eftm-topbar .topbar-right");
    if(!topbar)return;
    menuButton=document.createElement("button");
    menuButton.type="button";
    menuButton.className="topbar-menu-btn";
    menuButton.setAttribute("aria-label","فتح القائمة الرئيسية");
    menuButton.setAttribute("aria-controls","eftm-side-drawer");
    menuButton.setAttribute("aria-expanded","false");
    menuButton.innerHTML=icon.menu;
    topbar.insertBefore(menuButton,topbar.firstChild);
    backdrop=document.createElement("div");
    backdrop.className="eftm-drawer-backdrop";
    backdrop.setAttribute("aria-hidden","true");
    drawer=document.createElement("aside");
    drawer.className="eftm-drawer";
    drawer.id="eftm-side-drawer";
    drawer.setAttribute("aria-label","القائمة الرئيسية");
    drawer.innerHTML=
      '<div class="eftm-drawer-head"><div class="eftm-drawer-mark"><img src="./assets/brand-mark.svg" alt="" width="30" height="30"></div>'+
      '<div class="eftm-drawer-brand"><strong>EFOOTBALL MASTERS</strong><span>TOURNAMENT CONTROL CENTER</span></div>'+
      '<button type="button" class="eftm-drawer-close" aria-label="إغلاق القائمة">'+icon.close+'</button></div>'+
      '<nav class="eftm-drawer-body" aria-label="أقسام الموقع"><div id="eftm-drawer-items"></div></nav>'+
      '<div class="eftm-drawer-foot">EFOOTBALL MASTERS</div>';
    document.body.append(backdrop,drawer);
    closeButton=drawer.querySelector(".eftm-drawer-close");
    const items=drawer.querySelector("#eftm-drawer-items");
    items.appendChild(makeLink({view:"home",label:"الرئيسية",icon:"home"},true));
    groups.forEach((group,index)=>{
      const section=document.createElement("section");
      section.className="eftm-drawer-group";
      section.dataset.group=group.id;
      const trigger=document.createElement("button");
      trigger.type="button";
      trigger.className="eftm-drawer-group-trigger";
      trigger.setAttribute("aria-expanded","false");
      trigger.innerHTML='<span class="eftm-drawer-group-label">'+icon[group.icon]+'<span>'+group.label+'</span></span>'+icon.chevron;
      const links=document.createElement("div");
      links.className="eftm-drawer-links";
      links.innerHTML='<div class="eftm-drawer-links-inner"></div>';
      group.items.forEach(item=>links.firstElementChild.appendChild(makeLink(item,false)));
      trigger.addEventListener("click",()=>{
        const wasOpen=section.classList.contains("is-open");
        drawer.querySelectorAll(".eftm-drawer-group").forEach(el=>{
          el.classList.remove("is-open");
          el.querySelector(".eftm-drawer-group-trigger").setAttribute("aria-expanded","false");
        });
        if(!wasOpen){
          section.classList.add("is-open");
          trigger.setAttribute("aria-expanded","true");
        }
      });
      section.append(trigger,links);
      items.appendChild(section);
      if(index===0){const line=document.createElement("div");line.className="eftm-drawer-divider";items.appendChild(line);}
    });
    menuButton.addEventListener("click",openDrawer);
    closeButton.addEventListener("click",closeDrawer);
    backdrop.addEventListener("click",closeDrawer);
    document.addEventListener("keydown",event=>{if(event.key==="Escape"&&drawer.classList.contains("is-open"))closeDrawer();});
    window.addEventListener("hashchange",()=>{syncActive();if(drawer.classList.contains("is-open"))closeDrawer();});
    syncActive();
  }
  function forceSingleTheme(){
    try{
      const db=window.EFTM_DB?.loadDB?.();
      if(db){db.settings.theme="dark";window.EFTM_DB.saveDB();}
      document.documentElement.setAttribute("data-mode","dark");
      const meta=document.querySelector('meta[name="theme-color"]');
      if(meta)meta.content="#090B0E";
    }catch(error){console.warn("Theme initialization skipped",error);}
  }
  document.addEventListener("DOMContentLoaded",function(){forceSingleTheme();build();});
})();