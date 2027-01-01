/* ===== SURFPLATTA / iPad (2027-01-01, flaggan TAB9 – BARA BETAN) – läggs in av build_beta.py på platsen __TABJS__ =====
   Skalningen av hela sidan sköts i <head> (tab_head.js), layouten i tab.css. Här: det som måste räknas ut –
   ritytan i Rita & gissa (#drawScr/#dgScr) och bilden i Måla ska bli så stora som får plats.
   BRED = fönstret minst 600 px brett och skärmens kortsida minst 600 px (TAB_T, mobiler är aldrig med).
   LIGGANDE = BRED + minst 800 px brett och tydligt bredare än högt (tabLand). */
const TAB9=!!(window.VJTAB&&VJTAB.flag);
const TAB_T=TAB9&&window.matchMedia?matchMedia("(min-width:600px) and (min-device-width:600px) and (min-device-height:600px)"):{matches:false};   // samma villkor som BRED i tab.css
const tabPf=v=>parseFloat(v)||0;
// sidan är uppskalad på surfplatta: rita med fler punkter så att streck och 3D blir lika skarpa som förut
function tabS(){const T=window.VJTAB;return T&&T.on?T.s:1}
function cvRes(n){const T=window.VJTAB;return T&&T.on?1600:n}   // ritytans upplösning (annars 900 i skisserna, 1200 i live)
function tabLand(){if(!TAB_T.matches)return false;const d=$("drawScr"),kb=!!d&&d.classList.contains("kb");   // med tangentbordet uppe gäller höjden utan tangentbord
  const w=innerWidth,h=Math.max(innerHeight,document.documentElement.clientHeight,kb&&typeof DRKB_FULL==="number"?DRKB_FULL:0);return w>=800&&w>=h*1.15;}
// sätter läge (""/"cvp"/"cvl") och storlek på en rit-skärm; små ändringar (< 8 px) hoppas över så ytan inte rycker medan man ritar eller skriver
function tabCvSet(el,mode,s,x0,y0){const o=el._tab||{mode:"",s:0},W=innerWidth,H=el.clientHeight;
  if(o.mode===mode&&o.W===W&&o.H===H&&Math.abs(o.s-s)<8)return;
  el._tab={mode,s,W,H};el.classList.toggle("cvp",mode==="cvp");el.classList.toggle("cvl",mode==="cvl");
  if(mode){el.style.setProperty("--cv",s+"px");el.style.setProperty("--cvx",x0+"px");el.style.setProperty("--cvy",y0+"px");}
  else{el.style.removeProperty("--cv");el.style.removeProperty("--cvx");el.style.removeProperty("--cvy");}}
/* Ritytan (.dcanvas direkt i #drawScr/#dgScr):
   stående  → "cvp": så bred som får plats sedan allt annat på skärmen fått sin höjd (förslagsraden och gissningsflödet får reserverad plats)
   liggande → "cvl": ritytan till höger över hela höjden, allt annat i en spalt till vänster (minst 300 px) – gäller även med tangentbordet uppe */
function tabCvFit(){if(!TAB9)return;
  for(const id of ["drawScr","dgScr"]){const el=$(id);if(!el)continue;
    const cv=el.classList.contains("on")?[...el.children].find(c=>c.classList.contains("dcanvas")):null;
    if(!cv||!TAB_T.matches){tabCvSet(el,"",0);continue;}
    const kb=el.classList.contains("kb"),cs=getComputedStyle(el),padL=tabPf(cs.paddingLeft),padT=tabPf(cs.paddingTop),padB=tabPf(cs.paddingBottom);
    const H=el.clientHeight,cw=el.clientWidth-2*padL,gap=tabPf(cs.rowGap);
    if(tabLand()&&cw-316>=240){tabCvSet(el,"cvl",Math.floor(Math.min(H-padT-padB,cw-316)),padL,padT);continue;}
    if(kb){tabCvSet(el,"",0);continue;}            // stående med tangentbord: drKb bestämmer storleken
    let used=padT+padB,n=0;
    for(const c of el.children){if(c===cv)continue;const d=getComputedStyle(c);if(d.display==="none"||d.position==="absolute"||d.position==="fixed")continue;
      let h=(tabPf(d.flexGrow)>0?0:c.offsetHeight)+tabPf(d.marginTop)+tabPf(d.marginBottom);
      if(c.id==="drSugs")h=Math.max(h,88);else if(c.id==="drHint")h=Math.max(h,18);else if(c.classList.contains("dfeed"))h=Math.max(h,$("drIn")?22:40);
      used+=h;n++;}
    used+=gap*n;
    const base=Math.min(cw,520,cv.classList.contains("skc")?innerHeight*.48:1e9);
    tabCvSet(el,"cvp",Math.floor(Math.min(cw,Math.max(H-used,Math.min(base,300)))),padL,padT);}}
/* Måla (#s-kids > #kidsBody > .ml-wrap): bilden så stor som får plats.
   stående  → "mlp": bredden --mlw = det som blir över när zoomraden och färgknapparna fått sin höjd
   liggande → "mll": bilden till höger över hela höjden, rubrik, zoomrad och färger i en spalt till vänster */
function tabMlSet(sc,mode,s){const o=sc._tab||{mode:"",s:0},W=innerWidth,H=innerHeight;
  if(o.mode===mode&&o.W===W&&o.H===H&&Math.abs(o.s-s)<8)return false;
  sc._tab={mode,s,W,H};sc.classList.toggle("mlp",mode==="mlp");sc.classList.toggle("mll",mode==="mll");
  if(mode)sc.style.setProperty("--mlw",s+"px");else sc.style.removeProperty("--mlw");return o.mode!==mode;}
function tabMlFit(){if(!TAB9)return false;const sc=$("s-kids"),body=$("kidsBody");if(!sc||!body)return false;
  const wrap=sc.classList.contains("on")?[...body.children].find(c=>c.classList.contains("ml-wrap")):null;
  if(!wrap||!TAB_T.matches)return tabMlSet(sc,"",0);
  const cs=getComputedStyle(sc),padL=tabPf(cs.paddingLeft),padB=tabPf(cs.paddingBottom),H=sc.clientHeight;
  if(tabLand()&&innerWidth-2*padL-316>=240)return tabMlSet(sc,"mll",Math.floor(Math.min(H-10-padB,innerWidth-2*padL-316)));
  if(sc.classList.contains("mll"))return tabMlSet(sc,"mlp",Math.floor(Math.min(innerWidth,620)-2*padL));   // nyss vänt från liggande: mät om nästa varv
  const cw=body.clientWidth;let used=tabPf(getComputedStyle(body).paddingBottom);
  for(const c of body.children){if(c===wrap)continue;const d=getComputedStyle(c);if(d.display==="none")continue;used+=c.offsetHeight+tabPf(d.marginTop)+tabPf(d.marginBottom);}
  // minst 45 % av höjden; när bilden är klar 62 % (då får knapparna under den rullas fram i stället för att bilden krymper)
  return tabMlSet(sc,"mlp",Math.floor(Math.min(cw,Math.max(body.clientHeight-used-2,Math.min(cw,H*(typeof ML!=="undefined"&&ML&&ML.done?.62:.45))))));}
let TAB_RAF=0;
function tabFitAll(){try{tabCvFit();}catch(e){}try{if(tabMlFit())tabMlFit();}catch(e){}}
function tabSoon(){if(!TAB9||TAB_RAF)return;TAB_RAF=requestAnimationFrame(()=>{TAB_RAF=0;tabFitAll();});}
if(TAB9){try{
  const mo=new MutationObserver(tabSoon),ro=window.ResizeObserver?new ResizeObserver(tabSoon):null;
  for(const id of ["drawScr","dgScr","kidsBody"]){const e=$(id);if(!e)continue;mo.observe(e,{childList:true,subtree:true,attributes:true,attributeFilter:["class"]});if(ro)ro.observe(e);}
  addEventListener("resize",tabSoon);if(window.visualViewport)visualViewport.addEventListener("resize",tabSoon);
}catch(e){}}
// felsökning på en riktig platta: lägg till ?tabinfo i adressen så visas måtten i en ruta längst ner (skicka en skärmbild)
if(TAB9&&/[?&]tabinfo\b/.test(location.search)){const b=document.createElement("div");b.style.cssText="position:fixed;left:6px;right:6px;bottom:6px;z-index:99999;background:rgba(0,0,0,.85);color:#9f9;font:11px/1.35 monospace;padding:6px 8px;border-radius:8px;pointer-events:none;white-space:pre-wrap;word-break:break-all";
  const upd=()=>{const v=window.visualViewport,T=VJTAB,m=document.querySelector('meta[name="viewport"]');b.textContent="skärm "+screen.width+"×"+screen.height+" · fönster "+innerWidth+"×"+innerHeight+" · yttre "+outerWidth+"×"+outerHeight+" · html "+document.documentElement.clientWidth+
    "\nvv "+(v?Math.round(v.width)+"×"+Math.round(v.height)+" skala "+(+v.scale).toFixed(3):"saknas")+" · dpr "+devicePixelRatio+" · pek "+navigator.maxTouchPoints+" · BRED "+TAB_T.matches+" · LIGG "+tabLand()+
    "\nVJTAB på="+T.on+" s="+T.s+" w="+T.w+" rw="+Math.round(T.rw)+" fel="+T.fail+" · "+(m?m.content:"")+"\n"+navigator.userAgent.slice(0,150);};
  const add=()=>{document.body.appendChild(b);upd();setInterval(upd,700);};if(document.body)add();else document.addEventListener("DOMContentLoaded",add);}
