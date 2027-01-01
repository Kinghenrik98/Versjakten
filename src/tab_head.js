/* ===== SURFPLATTA / iPad: hela sidan skalas upp (2027-01-01, flaggan TAB9 – BARA BETAN) =====
   Läggs in i <head> direkt efter viewport-taggen av build_beta.py (platsen __TABHEAD__). Layouten finns i tab.css, ritytan i tab.js.
   Idé: på en surfplatta ritas sidan 640 px bred i stående läge (i liggande lika många gånger större) och webbläsaren
   förstorar den så att den fyller skärmen – då blir ALLA skärmar större utan att var och en behöver göras om.
   Det görs med viewport-taggen (width=…), så för sidan själv ser det ut som en vanlig, lite bredare skärm:
   innerWidth, 100dvh, pekpunkter och mediafrågor räknas i de nya måtten.
   - Bara pekskärmar med kortsida ≥ 704 px (skala ≥ 1,1). Mobiler, små plattor och datorer rörs inte.
   - Skalan = kortsidan / 640, högst 1,5 (iPad 10,9": 1,28 · iPad mini: 1,16 · iPad Pro 12,9": 1,5). Samma i båda riktningarna.
   - Fönstrets verkliga bredd mäts när sidan INTE är skalad (start). När den redan är skalad räknas bredden fram ur
     visualViewport (bredd × skala). Räknar webbläsaren skalan från 1 går det inte – då mäts det om från början när plattan vrids
     (remeasure: vanlig storlek en kort stund, mät, skala igen).
   - Skydd: blev layoutbredden inte den vi bad om (check) eller ändras taggen om och om igen (loop) → vanlig storlek.
     iPadOS 16.4–16.7 har ett WebKit-fel (bugg 258663) där en smalare bredd än skärmen struntas i; det fångas av check().
     Minns felet i vjb_tabfail i 14 dagar så det inte blinkar vid varje start. Prova igen med ?scale i adressen, stäng av med ?noscale.
   window.VJTAB = {flag, on, s (skala), w (sidans bredd), rw (fönstrets bredd), fail} läses av tab.js, torn.js m.fl. */
(function(){
  var TAB9=__IS_BETA__;
  var H=document.documentElement,m=document.querySelector('meta[name="viewport"]');
  var T=window.VJTAB={flag:!!TAB9,on:false,s:1,w:0,rw:0,fail:false,fit:function(){}};
  if(!TAB9||!m)return;
  H.classList.add('tab9');
  var ORIG=m.getAttribute('content'),BASE=640,KEY='vjb_tabfail',DAY=864e5;
  var sh=Math.min(screen.width||0,screen.height||0);
  var touch=(navigator.maxTouchPoints||0)>0||('ontouchstart' in window);
  var S0=Math.min(1.5,sh/BASE),q=location.search;
  try{
    if(/[?&]scale\b/.test(q))localStorage.removeItem(KEY);
    var f=(localStorage.getItem(KEY)||'').split('|');
    if(f.length===2&&f[0]===navigator.userAgent&&Date.now()-(+f[1])<14*DAY)T.fail=true;
  }catch(e){}
  if(/[?&]noscale\b/.test(q))T.fail=true;
  function setMeta(c){if(m.getAttribute('content')!==c)m.setAttribute('content',c);}
  function off(){setMeta(ORIG);T.on=false;T.s=1;T.w=0;T.rw=0;H.classList.remove('tab9s');}
  function giveUp(){T.fail=true;off();try{localStorage.setItem(KEY,navigator.userAgent+'|'+Date.now());}catch(e){}}
  var tm=0,dt=0,bad=0,busy=false,ow0=0,log=[];
  // fönstrets verkliga bredd när sidan redan är skalad; null = webbläsaren säger det inte (räknar skalan från 1)
  function est(){var v=window.visualViewport;if(!v||!(v.width>0)||!(v.scale>0))return null;if(Math.abs(v.scale-1)<.02)return null;return v.width*v.scale;}
  function apply(rw){
    if(rw<600){off();return;}                      // smalt delat fönster: som en mobil
    var w=Math.round(rw/S0);
    if(T.on&&Math.abs(w-T.w)<3){T.rw=rw;return;}
    var now=Date.now();log.push(now);while(log.length&&now-log[0]>4000)log.shift();
    if(log.length>8){giveUp();return;}            // taggen ändras om och om igen – något stämmer inte
    var s=Math.round(rw/w*1e4)/1e4;
    T.on=true;T.w=w;T.s=s;T.rw=rw;ow0=window.outerWidth||0;H.classList.add('tab9s');
    setMeta('width='+w+',initial-scale='+s+',minimum-scale='+s+',maximum-scale='+s+',viewport-fit=cover');
    clearTimeout(tm);tm=setTimeout(check,700);
  }
  function fit(){
    if(T.fail||!touch||S0<1.1)return off();
    if(busy)return;
    if(!T.on){var rw=H.clientWidth||window.innerWidth||0;if(rw>0)apply(rw);return;}
    clearTimeout(dt);dt=setTimeout(refit,160);     // redan skalad: vänta tills storleken stått still en stund (fönster som dras i storlek)
  }
  function refit(){
    if(T.fail||busy||!T.on)return;
    var e=est();
    if(e===null){if(ow0>0&&Math.abs((window.outerWidth||0)-ow0)>12)remeasure();return;}
    if(Math.abs(e-T.rw)>12)apply(e);
  }
  // mät om från början: vanlig storlek en kort stund, vänta tills layoutbredden har ändrats och står still, skala igen
  function remeasure(){
    if(busy||T.fail||!T.on)return;busy=true;var old=T.w,n=0,last=-1;setMeta(ORIG);
    (function poll(){var cw=H.clientWidth||0;n++;
      if(cw>0&&Math.abs(cw-old)>8&&cw===last){busy=false;T.on=false;apply(cw);return;}
      if(n>14){busy=false;off();return;}          // kom aldrig tillbaka till vanlig storlek → låt bli att skala tills sidan laddas om
      last=cw;setTimeout(poll,60);})();
  }
  // blev layoutbredden den vi bad om? Annars: börja om en gång, och ge sedan upp (vanlig storlek)
  function check(){
    if(!T.on||busy)return;
    if(document.visibilityState==='hidden'){clearTimeout(tm);tm=setTimeout(check,1500);return;}
    var cw=H.clientWidth;if(!(cw>0))return;
    if(Math.abs(cw-T.w)<=4){bad=0;return;}
    if(++bad<2){off();setTimeout(fit,250);return;}
    giveUp();
  }
  T.fit=fit;fit();
  var later=function(){fit();setTimeout(fit,300);setTimeout(fit,900);};
  addEventListener('resize',fit);
  addEventListener('orientationchange',function(){if(T.on&&est()===null)setTimeout(remeasure,120);else later();});
  addEventListener('pageshow',later);
  document.addEventListener('DOMContentLoaded',fit);
  if(window.visualViewport)visualViewport.addEventListener('resize',fit);
})();
