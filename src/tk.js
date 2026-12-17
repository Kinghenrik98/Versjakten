/* ===== ⚔️ TIDERNAS KRIG (2026-12-17) – actionläge i Flash-stil, efter Age of War. Allt lokalt, ingen SQL. =====
   Byggs in i mallen av build_beta.py (platsen __TK__). Logiken (tkLogic) går att köra i node: src/tk_sim.js. */
(function(){
"use strict";
const NAME="Tidernas krig";
const W=700,BW=840,BX=[54,W-54],BR=30;
const SC=[1,1.8,3.2,5.6,9.8,17,29,50];      // styrka per tidsålder
const CO=[1,1.7,2.8,4.6,7.5,12,19,30];                  // kostnad per tidsålder
const UT=[{cost:15,hp:62,dmg:10,cd:.85,rng:38,spd:31,bt:.8},   // närstrid
          {cost:25,hp:40,dmg:8,cd:1.15,rng:135,spd:29,bt:1.1},  // avstånd
          {cost:100,hp:310,dmg:30,cd:1.25,rng:42,spd:25,bt:2.2}];// tung
const XPN=CO.slice(0,7).map(c=>520*c);
const BHP=SC.map(s=>Math.round(1100*s)),EHP=SC.map(s=>Math.round(720*s));
const TUR={cost:95,dmg:7,cd:.8,rng:215};
const AIINC=8.5,PINC=6,BOUNTY=.3,SPD=95,SPCD=70,SPDMG=48;
// inc = datorns inkomst (köper hela tiden), evo = sekunder tills fienden själv går in i nästa tid om basen står kvar, van = förtrupp när en ny fiende kommer
const DIFF={easy:{n:"Lätt",inc:.9,evo:120,van:3,sg:2,hp:.8,k:1,tur:1},med:{n:"Medel",inc:.97,evo:105,van:4,sg:3,hp:.9,k:1.02,tur:1},hard:{n:"Svår",inc:1.03,evo:90,van:5,sg:4,hp:1,k:1.05,tur:2}};
const SK="#e3b38a",SK2="#c89468";
// u: [namn, vapen, huvud, {sh sköld, big storlek, mt riddjur, br skägg}]
const P=[
 {n:"Urtiden",f:"Sets släkt",c:"#c9a26b",c2:"#8a6238",hc:"#5a3d22",sh:"#9a7448",sp:["Kerubens svärd","1 Mos 3:24","sweep","sword"],tn:"Stenkastare",
  u:[["Herde","staff","hair"],["Stenkastare","stone","band"],["Väktare","club","hair",{big:1.18,br:1}]]},
 {n:"Noas tid",f:"Noas ätt",c:"#4f9a8a",c2:"#2c5d52",hc:"#6a4a2a",sh:"#a07a48",sp:["Floden","1 Mos 7","sweep","wave"],tn:"Bågskytt",
  u:[["Timmerman","axe","band",{br:1}],["Bågskytt","bow","hair"],["Spjutkämpe","spear","band",{sh:1,big:1.15,br:1}]]},
 {n:"Abrahams tid",f:"Abrahams män",c:"#e6d2a0",c2:"#a8562c",hc:"#f2ead8",sh:"#b08850",sp:["Eld och svavel","1 Mos 19:24","rain","fire"],tn:"Bågskytt",
  u:[["Tjänare","sword","turb"],["Bågskytt","bow","turb"],["Kamelryttare","spear","turb",{mt:"camel",br:1}]]},
 {n:"Moses tid",f:"Israels folk",c:"#d8d0c0",c2:"#3f5fa8",hc:"#c9b89a",sh:"#8a6a48",sp:["Hagel och eld","2 Mos 9:23","rain","hail"],tn:"Slungare",
  u:[["Krigare","sword","hood",{br:1}],["Slungare","sling","hood"],["Sköldbärare","spear","hood",{sh:1,big:1.18,br:1}]]},
 {n:"Josuas tid",f:"Josuas här",c:"#b8583a",c2:"#f0d9a0",hc:"#f0d9a0",sh:"#c9a050",sp:["Basunerna","Jos 6:20","shock","horn"],tn:"Bågskytt",
  u:[["Svärdsman","sword","band",{sh:1}],["Bågskytt","bow","band"],["Kalebs kämpe","sword","helm",{big:1.25,sh:1,br:1}]]},
 {n:"Domarnas tid",f:"Domarnas folk",c:"#7a9a4a",c2:"#f0e0a0",hc:"#e8dcc0",sh:"#a88848",sp:["Facklor och krukor","Dom 7:20","stun","torch"],tn:"Slungare",
  u:[["Gideons man","torch","turb"],["Vänsterhänt slungare","sling","band"],["Simson","jaw","long",{big:1.32,br:1}]]},
 {n:"Davids tid",f:"Davids här",c:"#3f62b8",c2:"#f2d060",hc:"#b8bcc4",sh:"#c8a040",sp:["Davids slunga","1 Sam 17:49","snipe","sling"],tn:"Bågskytt",
  u:[["Svärdsman","sword","helm",{sh:1}],["Slungare","sling","band"],["Davids hjälte","spear","plume",{big:1.25,sh:1,br:1}]]},
 {n:"Kungarnas tid",f:"Juda rike",c:"#7a3fa0",c2:"#f2c040",hc:"#d8b040",sh:"#e0b848",sp:["Herrens ängel","2 Kung 19:35","sweep","angel"],tn:"Bågskytt",
  u:[["Spjutsoldat","spear","helm",{sh:1}],["Bågskytt","bow","helm"],["Stridsvagn","spear","plume",{mt:"char"}]]}
];
const E=[
 {n:"Kains släkt",c:"#8a4a3a",c2:"#3a2218",hc:"#2a1a12",sh:"#6a4a30",tn:"Stenkastare",
  u:[["Klubbman","club","hair",{br:1}],["Stenkastare","stone","hair"],["Jätte","club","hair",{big:1.55,br:1}]]},
 {n:"Nimrods folk",c:"#6a4a8a",c2:"#d8a840",hc:"#d8a840",sh:"#8a6a3a",tn:"Bågskytt",
  u:[["Jägare","spear","band",{br:1}],["Bågskytt","bow","band"],["Tornbyggare","hammer","band",{big:1.25,br:1}]]},
 {n:"De fyra kungarna",c:"#b0402e",c2:"#f0c860",hc:"#f0c860",sh:"#7a5a3a",tn:"Bågskytt",
  u:[["Soldat","sword","cone",{br:1}],["Bågskytt","bow","cone"],["Kungens garde","curved","crown",{big:1.28,sh:1,br:1}]]},
 {n:"Egypten",c:"#f4efe2",c2:"#2a7ab0",hc:"#e0b030",sh:"#c08a3a",tn:"Bågskytt",
  u:[["Spjutsoldat","spear","nemes",{sh:1}],["Bågskytt","bow","nemes"],["Stridsvagn","bow","nemes",{mt:"char"}]]},
 {n:"Kanaaneerna",c:"#a06a2a",c2:"#4a2a1a",hc:"#8a8a90",sh:"#7a4a2a",tn:"Bågskytt",
  u:[["Soldat","sword","helm",{sh:1,br:1}],["Bågskytt","bow","band"],["Anakit","spear","helm",{big:1.5,br:1}]]},
 {n:"Midjaniterna",c:"#3a3a4a",c2:"#c04a3a",hc:"#c04a3a",sh:"#5a4a3a",tn:"Bågskytt",
  u:[["Rövare","curved","turb",{br:1}],["Bågskytt","bow","turb"],["Kamelryttare","curved","turb",{mt:"camel",br:1}]]},
 {n:"Filisteerna",c:"#2a8a7a",c2:"#e8e0d0",hc:"#d04030",sh:"#b07a30",tn:"Bågskytt",
  u:[["Soldat","sword","feath",{sh:1}],["Bågskytt","bow","feath"],["Stridsvagn","spear","feath",{mt:"char"}]],
  boss:["Goliat","spear","plume",{big:2.05,sh:1,br:1}]},
 {n:"Assyrien och Babylon",c:"#2a4aa0",c2:"#e0b040",hc:"#b0b4bc",sh:"#c09030",tn:"Bågskytt",
  u:[["Soldat","spear","cone",{sh:1,br:1}],["Bågskytt","bow","cone",{br:1}],["Murbräcka","ram","cone",{mt:"ram"}]]}
];
const FAC=[P,E];
function look(s,a,i,boss){const f=FAC[s][a],u=boss?f.boss:f.u[i];return {n:u[0],wp:u[1],hd:u[2],o:u[3]||{},f};}
function rad(s,a,i,boss){const o=look(s,a,i,boss).o;return o.mt==="char"?18:o.mt==="camel"?14:o.mt==="ram"?18:Math.round(8*(o.big||1)+1);}
const r5=x=>Math.max(5,Math.round(x/5)*5);
const cost=(a,i)=>r5(UT[i].cost*CO[a]),tcost=a=>r5(TUR.cost*CO[a]);

/* ---------- logik (ingen DOM) ---------- */
function side(s,g){return {s,a:0,gold:g,xp:0,hp:BHP[0],mhp:BHP[0],u:[],q:[],tur:[null,null]};}
function newGame(diff,rnd){const D=DIFF[diff]||DIFF.med;
  const G={t:0,diff,D,rnd:rnd||Math.random,over:0,n:0,ev:[],fx:[],pr:[],S:[side(0,175),side(1,40)],st:{k:0,l:0},sp:{cd:20},ai:{wait:2.5,want:null,ta:0,tur:0,boss:0}};G.S[1].hp=G.S[1].mhp=Math.round(EHP[0]*D.hp);return G;}
function buy(G,s,i){const S=G.S[s],c=cost(S.a,i);if(G.over||S.gold<c||S.q.length>=5)return 0;S.gold-=c;S.q.push({i,a:S.a,t:0,T:UT[i].bt});return 1;}
function spawn(G,s,i,a,boss){const d=s?-1:1,U=UT[i],k=s===1?G.D.k:1,m=SC[a]*(boss?3:1)*k,r=rad(s,a,i,boss);
  const u={id:++G.n,s,a,i,boss:boss?1:0,x:BX[s]+d*(BR+r-4),hp:Math.round(U.hp*m),cd:.4,at:0,ph:G.rnd()*6,stun:0,r,ln:(G.rnd()-.5)*7,dmg:U.dmg*SC[a]*(boss?1.5:1)*k,k,hit:0};
  u.mhp=u.hp;G.S[s].u.push(u);return u;}
function canTur(G,s){const S=G.S[s];let k=S.tur.indexOf(null);if(k<0){k=-1;let lo=S.a;S.tur.forEach((t,j)=>{if(t.a<lo){lo=t.a;k=j;}});}return k;}
function turret(G,s,free){const S=G.S[s],k=canTur(G,s),c=tcost(S.a);if(G.over||k<0||(!free&&S.gold<c))return 0;if(!free)S.gold-=c;S.tur[k]={a:S.a,cd:.5};G.ev.push({k:"tur",s});return 1;}
function evolve(G,s){const S=G.S[s];if(G.over||S.a>=7||(s===0&&(S.xp<XPN[S.a]||S.a>G.S[1].a)))return 0;S.xp=Math.max(0,S.xp-XPN[S.a]);S.a++;const d=BHP[S.a]-S.mhp;S.mhp+=d;S.hp+=d;G.ev.push({k:"evo",s,a:S.a});return 1;}
function special(G){if(G.over||G.sp.cd>0)return 0;const a=G.S[0].a,sp=P[a].sp,D=SPDMG*SC[a],en=G.S[1].u;G.sp.cd=SPCD;G.ev.push({k:"sp",a});
  if(sp[2]==="sweep")G.fx.push({k:"sweep",v:sp[3],t:0,T:1.7,D,hit:{}});
  else if(sp[2]==="rain")G.fx.push({k:"rain",v:sp[3],t:0,T:3,D,nx:0});
  else if(sp[2]==="shock"){G.fx.push({k:"shock",v:sp[3],t:0,T:1.2});en.forEach(u=>{hurt(G,u,D*.75);u.x=Math.min(BX[1]-BR-u.r+4,u.x+42);u.stun=Math.max(u.stun,1.3);});}
  else if(sp[2]==="stun"){G.fx.push({k:"stun",v:sp[3],t:0,T:5.5});en.forEach(u=>{hurt(G,u,D*.4);u.stun=Math.max(u.stun,5.5);});}
  else if(sp[2]==="snipe"){en.slice().sort((x,y)=>y.hp-x.hp).slice(0,5).forEach((u,j)=>G.pr.push({s:0,x0:BX[0],y0:70,tg:u,t:-j*.12,T:.55,dmg:u.boss?u.hp+1:D*4,kind:"big"}));}
  return 1;}
function hurt(G,u,d,by){u.hp-=d;u.hit=.12;if(by!=null&&by!==u.s&&Math.abs(u.x-BX[u.s])<BR+u.r+8)hurtBase(G,u.s,d*.5);}
function hurtBase(G,s,d){const S=G.S[s];if(G.over||G.clr||(s===1&&G.ai.gr>0))return;S.hp-=d;S.bh=.15;if(S.hp>0)return;S.hp=0;
  if(s===0||S.a>=7){G.over=s===1?1:2;G.ev.push({k:"over",w:G.over});return;}
  G.clr=1;} // bytet görs sist i tick (nextEnemy), inte mitt i enhetsloopen
function nextEnemy(G){const S=G.S[1];G.clr=0;
  // nästa fiende: gamla armén flyr, ny bas, lite vila och belöning
  const P0=G.S[0];let bon=cost(S.a,2)*2;
  // din armé går hem (60 % av värdet tillbaka som guld) så att varje ny fiende börjar med en ny strid på mitten
  for(const u of P0.u)bon+=cost(u.a,u.i)*Math.max(0,u.hp/u.mhp)*.6;bon=Math.round(bon);G.ev.push({k:"home",us:P0.u});P0.u=[];G.fx=[];
  for(const u of S.u)G.ev.push({k:"die",x:u.x,s:1,g:0,u,fl:1});G.st.k+=S.u.length;S.u=[];S.q=[];S.tur=[null,null];G.pr=[];
  P0.gold+=bon;if(P0.a<7)P0.xp=P0.a<=S.a?Math.max(P0.xp,XPN[P0.a]):P0.xp+XPN[P0.a]*.25;/* fälld fiende = du får alltid gå in i nästa tid */P0.hp=Math.min(P0.mhp,P0.hp+P0.mhp*.15);G.ev.push({k:"clear",a:S.a,bon});S.a++;S.gold=0;S.hp=S.mhp=Math.round(EHP[S.a]*G.D.hp);S.gold=cost(S.a,2)*G.D.sg;Object.assign(G.ai,{ta:0,tur:0,wait:1.5,want:null,gr:4});[2,0,1,0,1,0,2,1,0,1,2,0,1,0].slice(0,G.D.van).forEach(i=>{const u=spawn(G,1,i,S.a);u.x-=G.rnd()*60;});}
function front(G,s){const L=G.S[s].u;let f=null;for(const u of L)if(u.hp>0&&(!f||(s?u.x<f.x:u.x>f.x)))f=u;return f;}
function tick(G,dt){
  G.t+=dt;if(G.sp.cd>0)G.sp.cd=Math.max(0,G.sp.cd-dt);
  const P0=G.S[0];P0.gold+=PINC*CO[P0.a]*dt;
  for(let s=0;s<2;s++){const S=G.S[s],d=s?-1:1,o=1-s,O=G.S[o];
    // träning
    const q=S.q[0];if(q){q.t=Math.min(q.T,q.t+dt);if(q.t>=q.T){let back=null;for(const u of S.u)if(!back||(s?u.x>back.x:u.x<back.x))back=u;
      const r=rad(s,q.a,q.i),sx=BX[s]+d*(BR+r-4);let gate=0;for(const u of S.u)if(Math.abs(u.x-sx)<24)gate++;if(!back||Math.abs(back.x-sx)>=back.r+r+2||gate<4){spawn(G,s,q.i,q.a);S.q.shift();}}}
    // enheter, främst först
    S.u.sort((x,y)=>s?x.x-y.x:y.x-x.x);const ef=front(G,o);
    for(let j=0;j<S.u.length;j++){const u=S.u[j],U=UT[u.i];if(u.hit>0)u.hit-=dt;if(u.at>0)u.at=Math.max(0,u.at-dt/.32);if(u.cd>0)u.cd-=dt;
      if(u.stun>0){u.stun-=dt;continue;}
      let tg=null;const dE=ef?Math.abs(ef.x-u.x)-ef.r-u.r:1e9,dB=Math.abs(BX[o]-u.x)-BR-u.r;
      if(dE<=U.rng)tg=ef;else if(dB<=U.rng)tg="base";
      if(tg&&u.cd<=0){u.cd=U.cd*(u.boss?1.3:1);u.at=1;
          if(u.i===1)G.pr.push({s,x0:u.x+d*6,y0:30*(look(s,u.a,1).o.mt?1.5:1),tg,t:0,T:Math.max(.18,(tg==="base"?dB+BR:dE)/330),dmg:u.dmg,kind:look(s,u.a,1).wp}),G.ev.push({k:"shoot",wp:look(s,u.a,1).wp});
          else{if(tg==="base")hurtBase(G,o,u.dmg);else hurt(G,tg,u.dmg,s);G.ev.push({k:"hit",x:u.x+d*u.r,wp:look(s,u.a,u.i,u.boss).wp});}}
      {let lim=BX[o]-d*(BR+u.r);if(ef){const l2=ef.x-d*(ef.r+u.r);lim=s?Math.max(lim,l2):Math.min(lim,l2);}
        if(j>0){const a=S.u[j-1],l3=a.x-d*(a.r+u.r+2);lim=s?Math.max(lim,l3):Math.min(lim,l3);}
        const nx=u.x+d*U.spd*dt,x2=s?Math.max(nx,Math.min(lim,u.x)):Math.min(nx,Math.max(lim,u.x));u.mv=Math.abs(x2-u.x)>.01?1:0;if(u.mv)u.ph+=dt*9;u.x=x2;}}
    // torn
    S.tur.forEach((t,k)=>{if(!t)return;if(t.cd>0)t.cd-=dt;if(t.at>0)t.at-=dt*3;if(ef&&t.cd<=0&&Math.abs(ef.x-BX[s])-ef.r<=TUR.rng){t.cd=TUR.cd;t.at=1;
      G.pr.push({s,x0:BX[s]-d*(31+k*14),y0:k?100:74,tg:ef,t:0,T:Math.max(.2,Math.abs(ef.x-BX[s])/360),dmg:TUR.dmg*SC[t.a],kind:FAC[s][t.a].tn==="Slungare"||FAC[s][t.a].tn==="Stenkastare"?"stone":"bow"});}});
    if(S.bh>0)S.bh-=dt;
  }
  // skott
  for(const p of G.pr){p.t+=dt;if(p.t>=p.T&&!p.done){p.done=1;if(p.tg==="base")hurtBase(G,1-p.s,p.dmg);else if(p.tg.hp>0){hurt(G,p.tg,p.dmg,p.s);if(p.kind==="big")G.ev.push({k:"boom",x:p.tg.x});}}}
  G.pr=G.pr.filter(p=>!p.done);
  // specialare
  for(const f of G.fx){f.t+=dt;const en=G.S[1].u;
    if(f.k==="sweep"){const fx=BX[0]+(BX[1]-BX[0])*f.t/f.T;f.x=fx;for(const u of en)if(u.x<=fx+10&&!f.hit[u.id]){f.hit[u.id]=1;hurt(G,u,f.D);}}
    else if(f.k==="rain"){while(f.nx<=f.t&&f.nx<f.T-.3){f.nx+=.13;const live=en.filter(u=>u.hp>0),tu=live.length&&G.rnd()<.8?live[Math.floor(G.rnd()*live.length)]:null,x=tu?tu.x+(G.rnd()-.5)*10:BX[0]+80+G.rnd()*(W-260);
        G.ev.push({k:"strike",x,v:f.v});for(const u of en)if(Math.abs(u.x-x)<26)hurt(G,u,f.D*.3);}}}
  G.fx=G.fx.filter(f=>f.t<f.T);
  // döda
  for(let s=0;s<2;s++){const S=G.S[s],O=G.S[1-s];if(!S.u.some(u=>u.hp<=0))continue;
    for(const u of S.u)if(u.hp<=0){const c=cost(u.a,u.i)*(u.boss?6:1)*(u.k||1),g=s===1?Math.round(c*BOUNTY):0;O.gold+=g;O.xp+=c*.5;S.xp+=c*.15;if(s===1)G.st.k++;else G.st.l++;
      G.ev.push({k:"die",x:u.x,s,g:s===1?g:0,u});}
    S.u=S.u.filter(u=>u.hp>0);}
  if(G.clr)nextEnemy(G);
  // datorn
  if(!G.over){const A=G.ai,En=G.S[1],D=G.D;A.ta+=dt;if(A.gr>0)A.gr-=dt;
    En.gold+=AIINC*CO[En.a]*D.inc*Math.min(1,.5+G.t/180)*(En.a>=7?Math.max(.6,1-Math.max(0,A.ta-60)/400):1)*dt; // mjukstart första 90 sekunderna
    // fienden går själv in i nästa tid om basen står kvar för länge (som i Age of War) – högst en tid före dig
    if(En.a<7&&A.ta>=D.evo){if(En.a<=P0.a){const fr=En.hp/En.mhp;En.a++;En.mhp=Math.round(EHP[En.a]*D.hp);En.hp=Math.max(1,Math.round(En.mhp*Math.min(1,fr+.15)));En.tur=[null,null];A.ta=0;A.tur=0;G.ev.push({k:"evo",s:1,a:En.a});}else A.ta=D.evo-25;}
    if(A.tur<D.tur&&A.ta>=(En.a?3:14)+A.tur*25){turret(G,1,1);A.tur++;}
    if(En.a===6&&!A.boss&&A.ta>16){A.boss=1;spawn(G,1,2,6,1);G.ev.push({k:"boss"});}
    A.wait-=dt;if(A.wait<=0){if(A.want==null){const r=G.rnd();A.want=r<.45?0:r<.76?1:2;if(A.want===2&&G.t<25)A.want=0;}
      if(buy(G,1,A.want)){A.want=null;A.wait=.3+G.rnd()*1.1;}}}
}
function step(G,dt){dt=Math.min(dt,.25);while(dt>1e-6&&!G.over){const d=Math.min(dt,.04);tick(G,d);dt-=d;}}
// spara/ladda en match (skott pekar på enheter via id)
function save(G){return JSON.stringify(Object.assign({},G,{w:W,rnd:0,D:0,ev:[],pr:G.pr.map(p=>Object.assign({},p,{tg:p.tg==="base"?"base":p.tg.id}))}));}
function load(str){const G=JSON.parse(str),m={};G.rnd=Math.random;G.D=DIFF[G.diff]||DIFF.med;G.S.forEach(s=>s.u.forEach(u=>m[u.id]=u));
  G.pr=G.pr.filter(p=>p.tg==="base"||m[p.tg]);G.pr.forEach(p=>{if(p.tg!=="base")p.tg=m[p.tg];});G.ev=[];if(!G.S||G.S.length!==2||G.over||G.w!==W)throw new Error("save");return G;}
const L={save,load,W,BX,BR,SC,CO,UT,XPN,BHP,TUR,DIFF,P,E,FAC,cost,tcost,look,rad,newGame,buy,turret,canTur,evolve,special,step,front,SPCD,NAME};
if(typeof module!=="undefined"&&module.exports){module.exports=L;return;}

/* ---------- ritning ---------- */
const TAU=Math.PI*2,OL="#1a120a";
function ln(c,x1,y1,x2,y2){c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();}
function circ(c,x,y,r,f,st){c.beginPath();c.arc(x,y,r,0,TAU);if(f){c.fillStyle=f;c.fill();}if(st!==0)c.stroke();}
function poly(c,p,f,st){c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();if(f){c.fillStyle=f;c.fill();}if(st!==0)c.stroke();}
function ell(c,x,y,rx,ry,f,st){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);if(f){c.fillStyle=f;c.fill();}if(st!==0)c.stroke();}
function weapon(c,wp,hx,hy,wa,F,at,tm){c.save();c.translate(hx,hy);c.rotate(wa);c.lineCap="round";
  const stick=(l,w,col)=>{c.strokeStyle=OL;c.lineWidth=w+1.6;ln(c,0,0,l,0);c.strokeStyle=col;c.lineWidth=w;ln(c,0,0,l,0);};
  if(wp==="club"){stick(13,3,"#7a5230");c.strokeStyle=OL;c.lineWidth=1.2;circ(c,15,0,4,"#8a5c34");}
  else if(wp==="jaw"){c.strokeStyle=OL;c.lineWidth=5;c.beginPath();c.arc(8,-4,9,.3,2.4);c.stroke();c.strokeStyle="#f4ecd8";c.lineWidth=3.2;c.beginPath();c.arc(8,-4,9,.3,2.4);c.stroke();}
  else if(wp==="staff"){c.translate(-9,0);stick(30,2,"#8a6238");c.strokeStyle="#8a6238";c.lineWidth=2;c.beginPath();c.arc(30,-3,3,-1.5,1.6);c.stroke();}
  else if(wp==="spear"){c.translate(-12,0);stick(32,1.8,"#8a6238");c.strokeStyle=OL;c.lineWidth=1;poly(c,[31,-2.6,39,0,31,2.6],"#c8ccd4");}
  else if(wp==="sword"){stick(4,2,"#6a4a2a");c.strokeStyle=OL;c.lineWidth=1;poly(c,[4,-1.8,17,-1.2,20,0,17,1.2,4,1.8],"#d4d8e0");ln(c,4,-4,4,4);}
  else if(wp==="curved"){stick(4,2,"#6a4a2a");c.strokeStyle=OL;c.lineWidth=1;c.beginPath();c.moveTo(4,-1.5);c.quadraticCurveTo(14,-7,21,-1);c.quadraticCurveTo(13,-1,4,2);c.closePath();c.fillStyle="#d4d8e0";c.fill();c.stroke();}
  else if(wp==="axe"){stick(15,2.2,"#7a5230");c.strokeStyle=OL;c.lineWidth=1;poly(c,[11,-1,13,-8,19,-6,18,-1],"#b0b4bc");}
  else if(wp==="hammer"){stick(15,2.4,"#7a5230");c.strokeStyle=OL;c.lineWidth=1;c.fillStyle="#8a8a90";c.fillRect(12,-6,7,12);c.strokeRect(12,-6,7,12);}
  else if(wp==="torch"){stick(12,2.2,"#7a5230");const fl=1+Math.sin(tm*18)*.2;c.strokeStyle=OL;c.lineWidth=.8;ell(c,15,0,5*fl,3.4,"#ff8a1e");ell(c,14,0,2.6*fl,1.8,"#ffe25a",0);}
  c.restore();}
function mount(c,mt,F,ph,at){c.lineWidth=1.4;c.strokeStyle=OL;c.lineCap="round";const sw=Math.sin(ph)*4;
  if(mt==="camel"){const col="#c9a063";c.lineWidth=3.6;c.strokeStyle=OL;[[-10,sw],[-6,-sw],[8,-sw],[12,sw]].forEach(l=>ln(c,l[0],-14,l[0]+l[1],0));
    c.lineWidth=2.2;c.strokeStyle=col;[[-10,sw],[-6,-sw],[8,-sw],[12,sw]].forEach(l=>ln(c,l[0],-14,l[0]+l[1],0));c.strokeStyle=OL;c.lineWidth=1.4;
    ell(c,0,-20,16,8,col);ell(c,-2,-28,6,5,col);c.lineWidth=6;ln(c,13,-22,20,-36);c.strokeStyle=col;c.lineWidth=4;ln(c,13,-22,20,-36);c.strokeStyle=OL;c.lineWidth=1.4;ell(c,23,-38,5,3.2,col);circ(c,24,-39,.8,OL,0);
    c.fillStyle=F.c2;c.fillRect(-9,-27,14,5);c.strokeRect(-9,-27,14,5);return 13;}
  if(mt==="char"){const hc="#8a5a34";c.lineWidth=3;c.strokeStyle=OL;[[12,sw],[16,-sw],[26,-sw],[30,sw]].forEach(l=>ln(c,l[0],-12,l[0]+l[1],0));
    c.lineWidth=1.4;ell(c,21,-16,12,6,hc);c.lineWidth=5.5;ln(c,30,-18,35,-28);c.strokeStyle=hc;c.lineWidth=3.6;ln(c,30,-18,35,-28);c.strokeStyle=OL;c.lineWidth=1.4;ell(c,38,-29,5,3,hc);circ(c,39,-30,.8,OL,0);
    c.strokeStyle=OL;c.lineWidth=1.6;ln(c,-2,-12,12,-14);poly(c,[-20,-10,-4,-10,-2,-22,-8,-22,-10,-14,-20,-14],F.c2);
    c.lineWidth=1.6;circ(c,-12,-7,7,"#b08a50");c.save();c.translate(-12,-7);c.rotate(ph*.7);for(let i=0;i<4;i++){c.rotate(Math.PI/4);ln(c,-7,0,7,0);}c.restore();circ(c,-12,-7,1.6,OL,0);return 12;}
  if(mt==="ram"){const k=at>0?Math.sin(at*Math.PI)*8:0;c.lineWidth=1.6;c.fillStyle="#7a5a3a";c.fillRect(-20,-30,34,22);c.strokeRect(-20,-30,34,22);poly(c,[-22,-30,-3,-40,16,-30],"#5a4028");
    for(let i=-14;i<12;i+=7)ln(c,i,-30,i,-8);c.lineWidth=5.5;c.strokeStyle=OL;ln(c,-6+k,-19,24+k,-19);c.strokeStyle="#8a6238";c.lineWidth=4;ln(c,-6+k,-19,24+k,-19);c.strokeStyle=OL;c.lineWidth=1.2;poly(c,[23+k,-23,31+k,-19,23+k,-15],"#c09030");
    [-12,6].forEach(x=>{circ(c,x,-6,6,"#b08a50");c.save();c.translate(x,-6);c.rotate(ph*.7);ln(c,-6,0,6,0);ln(c,0,-6,0,6);c.restore();});return 0;}
  return 0;}
function head(c,hd,F,o){c.strokeStyle=OL;c.lineWidth=1.3;const hair="#3a2616";
  if(hd==="long"){c.beginPath();c.moveTo(-2,-47);c.quadraticCurveTo(-13,-44,-11,-27);c.lineTo(-6,-28);c.lineTo(-4,-40);c.closePath();c.fillStyle=hair;c.fill();c.stroke();}
  if(hd==="hood"){c.beginPath();c.moveTo(5,-46);c.quadraticCurveTo(-9,-50,-8,-32);c.lineTo(-2,-33);c.closePath();c.fillStyle=F.hc;c.fill();c.stroke();}
  if(hd==="nemes"){poly(c,[-7,-45,6,-47,8,-41,-3,-39,-7,-30,-10,-31],F.hc);c.strokeStyle=F.c2;c.lineWidth=.9;ln(c,-8,-40,-4,-41);ln(c,-9,-35,-5,-36);c.strokeStyle=OL;c.lineWidth=1.3;}
  circ(c,1,-40,6.3,SK);
  if(o.br){c.beginPath();c.arc(2,-39,6.3,.15,2.6);c.quadraticCurveTo(1,-30,7,-37);c.closePath();c.fillStyle=o.big>1.4?"#2a1a10":hair;c.fill();c.stroke();}
  circ(c,4.2,-41.5,.9,OL,0);
  if(hd==="hair"||hd==="band"||hd==="long"){c.beginPath();c.arc(1,-40,6.4,Math.PI*.95,Math.PI*1.9);c.quadraticCurveTo(0,-44,-5,-39);c.closePath();c.fillStyle=hair;c.fill();c.stroke();}
  if(hd==="band"){c.strokeStyle=F.c2;c.lineWidth=2;ln(c,-5,-42.5,7,-43.5);c.strokeStyle=OL;c.lineWidth=1.3;}
  if(hd==="turb"){ell(c,0,-45,7.6,4.4,F.hc);c.beginPath();c.arc(1,-45,4,3.4,5.6);c.stroke();}
  if(hd==="helm"||hd==="plume"){c.beginPath();c.arc(1,-41,6.8,Math.PI,TAU);c.closePath();c.fillStyle=F.hc;c.fill();c.stroke();if(hd==="plume"){c.beginPath();c.arc(-1,-47,6,Math.PI*1.05,Math.PI*1.95);c.lineWidth=3.6;c.strokeStyle=OL;c.stroke();c.lineWidth=2.2;c.strokeStyle="#d83a2a";c.stroke();c.strokeStyle=OL;c.lineWidth=1.3;}}
  if(hd==="cone")poly(c,[-6,-42,1,-55,8,-42],F.hc);
  if(hd==="crown")poly(c,[-5,-44,-5,-51,-2,-47,1,-52,4,-47,7,-51,7,-44],"#f2c230");
  if(hd==="feath"){c.strokeStyle=OL;c.lineWidth=3;for(let i=-2;i<=2;i++)ln(c,1+i*2.2,-45,1+i*3.4,-53+Math.abs(i));c.strokeStyle=F.hc;c.lineWidth=1.7;for(let i=-2;i<=2;i++)ln(c,1+i*2.2,-45,1+i*3.4,-53+Math.abs(i));c.strokeStyle="#e8e0d0";c.lineWidth=2.2;ln(c,-5,-44.5,7,-45.5);c.strokeStyle=OL;c.lineWidth=1.3;}}
// figur med fötterna i origo, vänd åt höger
function fig(c,Lk,ph,at,tm,mv){const o=Lk.o,F=Lk.f,z=o.big||1,wp=Lk.wp;c.save();c.scale(z,z);c.lineJoin="round";c.lineCap="round";
  let ry=0;if(o.mt){ry=mount(c,o.mt,F,ph,at);if(o.mt==="ram"){c.restore();return;}c.translate(o.mt==="char"?-10:-2,-ry);}
  const bob=mv&&!o.mt?Math.abs(Math.sin(ph))*1.2:0;c.translate(0,-bob);
  if(!o.mt){const sw=mv?Math.sin(ph)*5:1.5;c.strokeStyle=OL;c.lineWidth=4.6;ln(c,-2,-15,-2-sw,bob);ln(c,2,-15,2+sw,bob);c.strokeStyle=SK2;c.lineWidth=3;ln(c,-2,-15,-2-sw,bob);ln(c,2,-15,2+sw,bob);}
  // arm + vapen
  const a=at>0?1-at:-1;let th,wa,hx,hy;const sx=2,sy=-30;
  if(wp==="bow"){th=-.1;}else if(wp==="spear"){th=.35;}else if(a>=0)th=-1.9+a*2.5;else th=.75+(mv?Math.sin(ph)*.22:0);
  let ext=0;if(wp==="spear"&&a>=0)ext=Math.sin(a*Math.PI)*7;
  hx=sx+Math.cos(th)*10+ext;hy=sy+Math.sin(th)*10;
  // kropp
  c.strokeStyle=OL;c.lineWidth=1.4;poly(c,[-6,-33,6,-33,8,-13,-8,-13],F.c);c.strokeStyle=F.c2;c.lineWidth=2.2;ln(c,-7,-21,7,-21);
  head(c,Lk.hd,F,o);
  if(wp==="spear"||wp==="staff")weapon(c,wp,hx,hy,wp==="staff"?-1.35:-.06,F,at,tm);
  else if(wp==="bow"){c.strokeStyle=OL;c.lineWidth=3.2;c.beginPath();c.arc(hx-3,hy,10,-1.15,1.15);c.stroke();c.strokeStyle="#8a5a2a";c.lineWidth=1.8;c.beginPath();c.arc(hx-3,hy,10,-1.15,1.15);c.stroke();
    const pull=a>=0&&a<.6?5*(1-a/.6):0;c.strokeStyle="#f4ecd8";c.lineWidth=.8;c.beginPath();c.moveTo(hx+1.1,hy-9.1);c.lineTo(hx+1-pull,hy);c.lineTo(hx+1.1,hy+9.1);c.stroke();}
  else if(wp==="sling"){const sp=a>=0?a*14:tm*3;c.strokeStyle="#5a4028";c.lineWidth=1;const ex=hx+Math.cos(sp)*9,ey=hy-3+Math.sin(sp)*9;ln(c,hx,hy,ex,ey);c.strokeStyle=OL;circ(c,ex,ey,1.8,"#9a9a9a");}
  else if(wp==="stone"){if(a<0||a<.5){c.strokeStyle=OL;c.lineWidth=1;circ(c,hx+1,hy-2,2.4,"#9a9a9a");}}
  else weapon(c,wp,hx,hy,th-1.25,F,at,tm);
  c.strokeStyle=OL;c.lineWidth=4.4;ln(c,sx,sy,hx,hy);c.strokeStyle=SK;c.lineWidth=2.8;ln(c,sx,sy,hx,hy);
  if(o.sh){c.strokeStyle=OL;c.lineWidth=1.4;ell(c,7,-24,5,8.5,F.sh);circ(c,7,-24,1.6,F.c2,0);}
  c.restore();}

/* bakgrund */
const BG=[["#6ec6ff","#d6f3ff","#7fbf78","#55a052","#84c95e","#5f9c42"],["#5d9bcf","#cfe6f5","#86a6b6","#5f946c","#72b166","#4f8a48"],
 ["#f3a552","#fde6ae","#dcab6c","#c68f58","#e4c27c","#c7a05c"],["#ef9c52","#ffe2ac","#cc7450","#b45e40","#e8bc7c","#cf9c5c"],
 ["#86cff4","#e4f6ff","#a2c57e","#80ae5e","#c9cf70","#a7ae52"],["#ffc968","#fff0c4","#cbb25c","#b49641","#e5c55c","#c2a03a"],
 ["#78c4f8","#ddf2ff","#82b86c","#5c9a50","#8ec862","#68a244"],["#f08462","#ffd8a0","#bb8c6c","#a47456","#dab878","#b8945a"]];
function hills(c,w,y,amp,seed,col){c.beginPath();c.moveTo(0,y+200);for(let x=0;x<=w;x+=10)c.lineTo(x,y-amp*(.5+.5*Math.sin(x*.011+seed)+.35*Math.sin(x*.027+seed*2.3)));c.lineTo(w,y+200);c.closePath();c.fillStyle=col;c.fill();c.strokeStyle="rgba(0,0,0,.35)";c.lineWidth=1.5;c.stroke();}
function cloud(c,x,y,s){c.fillStyle="rgba(255,255,255,.9)";[[0,0,16],[14,-6,13],[28,0,15],[14,5,14]].forEach(p=>{c.beginPath();c.arc(x+p[0]*s,y+p[1]*s,p[2]*s,0,TAU);c.fill();});}
function drawBg(c,a,H,gy){c.save();c.translate(-(BW-W)/2,0);const p=BG[a],g=c.createLinearGradient(0,0,0,gy);g.addColorStop(0,p[0]);g.addColorStop(1,p[1]);c.fillStyle=g;c.fillRect(0,0,BW,H);
  c.strokeStyle=OL;c.lineWidth=1.5;const sunx=[640,150,700,420,600,200,560,720][a],suny=a===2||a===7?gy-70:70;circ(c,sunx,suny,26,a===2||a===7?"#ffd070":"#fff2a0",0);c.globalAlpha=.25;circ(c,sunx,suny,38,"#fff6c0",0);c.globalAlpha=1;
  if(a===1){[["#e85a5a",0],["#f0a050",5],["#f2e060",10],["#70c070",15],["#5a90e0",20],["#9a6ad0",25]].forEach(r=>{c.beginPath();c.arc(430,gy+40,300-r[1],Math.PI,TAU);c.strokeStyle=r[0];c.lineWidth=5.5;c.globalAlpha=.75;c.stroke();});c.globalAlpha=1;}
  cloud(c,110,62,1);cloud(c,360,48,.8);cloud(c,560,86,1.1);if(a!==3)cloud(c,740,52,.7);
  hills(c,BW,gy-28,58,a*1.7+.4,p[2]);
  c.strokeStyle=OL;c.lineWidth=1.3;
  if(a===1){poly(c,[560,gy-52,610,gy-128,660,gy-52],"#8fa9b8");poly(c,[596,gy-106,610,gy-128,624,gy-106,612,gy-100,604,gy-110],"#fff");poly(c,[598,gy-131,624,gy-131,620,gy-124,602,gy-124],"#7a5230");c.fillStyle="#9a6a3a";c.fillRect(605,gy-137,12,6);c.strokeRect(605,gy-137,12,6);}
  if(a===3){poly(c,[590,gy-40,640,gy-104,690,gy-40],"#e0c080");poly(c,[660,gy-40,694,gy-84,728,gy-40],"#d2b070");
    c.fillStyle="rgba(255,255,255,.85)";for(let i=0;i<7;i++){c.beginPath();c.arc(150+Math.sin(i*1.3)*7,gy-50-i*17,13+i*1.4,0,TAU);c.fill();}}
  if(a===7){c.fillStyle="#8a6a52";for(let i=0;i<9;i++){const x=300+i*28,h=18+((i*7)%5)*7;c.fillRect(x,gy-40-h,22,h+10);c.strokeRect(x,gy-40-h,22,h+10);}c.fillStyle="#d8b040";c.fillRect(410,gy-92,34,10);c.strokeRect(410,gy-92,34,10);}
  hills(c,BW,gy-6,26,a*.9+2,p[3]);
  if(a===2||a===4||a===6){[[250,1],[470,.8],[610,1.1]].forEach(t=>{const x=t[0],s=t[1];c.fillStyle="#6a4426";c.fillRect(x-3*s,gy-36*s,6*s,34*s);c.strokeRect(x-3*s,gy-36*s,6*s,34*s);circ(c,x,gy-44*s,17*s,a===2?"#5f8a3a":"#4f9a44");circ(c,x-11*s,gy-36*s,10*s,a===2?"#6a963f":"#58a64c");});}
  if(a===5){c.strokeStyle="#a88420";c.lineWidth=1.2;for(let x=120;x<BW-120;x+=9){const h=10+((x*13)%7);ln(c,x,gy+2,x+2,gy-h);}c.strokeStyle=OL;}
  if(a===0){[[230,1],[520,1.2],[660,.9]].forEach(t=>{const x=t[0],s=t[1];c.fillStyle="#6a4426";c.fillRect(x-3*s,gy-30*s,6*s,30*s);c.strokeRect(x-3*s,gy-30*s,6*s,30*s);circ(c,x,gy-42*s,18*s,"#3f9a48");circ(c,x+9*s,gy-36*s,2.5*s,"#e83a3a");circ(c,x-8*s,gy-46*s,2.5*s,"#e83a3a");});}
  if(a===6){c.strokeStyle="#bfe6ff";c.lineWidth=5;c.beginPath();c.moveTo(380,gy+4);c.quadraticCurveTo(420,gy+30,400,H);c.stroke();c.strokeStyle=OL;c.lineWidth=1.3;}
  const gg=c.createLinearGradient(0,gy,0,H);gg.addColorStop(0,p[4]);gg.addColorStop(1,p[5]);c.fillStyle=gg;c.fillRect(0,gy-2,BW,H-gy+2);c.strokeStyle=OL;c.lineWidth=2;ln(c,0,gy-2,BW,gy-2);
  c.fillStyle="rgba(0,0,0,.12)";for(let i=0;i<26;i++){const x=(i*97+a*31)%BW,y=gy+8+((i*53)%Math.max(10,H-gy-12));c.fillRect(x,y,10+(i%4)*5,2);}c.restore();}
/* baser: delar ritas kring origo (marken y=0), vända åt höger */
function tent(c,x,w,h,col){poly(c,[x-w/2,0,x,-h,x+w/2,0],col);poly(c,[x-w*.12,0,x,-h*.55,x+w*.12,0],"#3a2a1a");ln(c,x,-h,x,-h-5);}
function hut(c,x,w,h,col){c.fillStyle=col;c.fillRect(x-w/2,-h,w,h);c.strokeRect(x-w/2,-h,w,h);c.fillStyle="rgba(0,0,0,.25)";c.fillRect(x-w/2-2,-h-4,w+4,5);c.strokeRect(x-w/2-2,-h-4,w+4,5);c.fillStyle="#2a1a10";c.fillRect(x-4,-13,8,13);}
function wall(c,x,w,h,col){c.fillStyle=col;c.fillRect(x-w/2,-h,w,h);c.strokeRect(x-w/2,-h,w,h);const n=Math.max(3,Math.round(w/9));for(let i=0;i<n;i+=2){const bx=x-w/2+i*w/n;c.fillRect(bx,-h-5,w/n,5);c.strokeRect(bx,-h-5,w/n,5);}
  c.save();c.strokeStyle="rgba(0,0,0,.22)";c.lineWidth=1;for(let y=-h+8;y<0;y+=8)ln(c,x-w/2,y,x+w/2,y);c.restore();}
function gate(c,x,w,h){c.beginPath();c.moveTo(x-w/2,0);c.lineTo(x-w/2,-h+w/2);c.arc(x,-h+w/2,w/2,Math.PI,TAU);c.lineTo(x+w/2,0);c.closePath();c.fillStyle="#2a1a10";c.fill();c.stroke();}
function flag(c,x,y,col){ln(c,x,y,x,y-16);poly(c,[x,y-16,x+11,y-13,x,y-9],col);}
function palm(c,x,h){c.save();c.strokeStyle=OL;c.lineWidth=5.5;c.beginPath();c.moveTo(x,0);c.quadraticCurveTo(x+5,-h/2,x,-h);c.stroke();c.strokeStyle="#8a6238";c.lineWidth=3.6;c.stroke();c.restore();
  for(let i=0;i<6;i++){const an=-2.9+i*.56;c.beginPath();c.moveTo(x,-h);c.quadraticCurveTo(x+Math.cos(an)*16,-h+Math.sin(an)*16-5,x+Math.cos(an)*23,-h+Math.sin(an)*10+6);c.lineWidth=4.5;c.strokeStyle=OL;c.stroke();c.lineWidth=3;c.strokeStyle="#4f9a3a";c.stroke();}c.strokeStyle=OL;c.lineWidth=1.4;}
function drawBase(c,s,a,tm){c.lineWidth=1.4;c.strokeStyle=OL;c.lineJoin="round";
  if(s===0){
    if(a===0){tent(c,-12,36,34,"#b98d5e");c.fillStyle="#9a9a9a";[[8,0],[16,0],[24,0],[12,-6],[20,-6]].forEach(p=>{c.fillRect(p[0],p[1]-6,8,6);c.strokeRect(p[0],p[1]-6,8,6);});c.fillStyle="rgba(255,255,255,.7)";for(let i=0;i<4;i++){c.beginPath();c.arc(20+Math.sin(tm*1.4+i)*3,-18-i*9-((tm*8)%9),4+i,0,TAU);c.fill();}}
    else if(a===1){poly(c,[-30,-18,30,-18,24,0,-24,0],"#8a5a30");c.fillStyle="#a8703c";c.fillRect(-18,-36,36,18);c.strokeRect(-18,-36,36,18);poly(c,[-22,-36,0,-46,22,-36],"#6a4426");c.fillStyle="#2a1a10";c.fillRect(-4,-30,8,8);ln(c,-28,-9,28,-9);}
    else if(a===2){tent(c,-8,52,36,"#e0c890");c.save();c.strokeStyle="#a8562c";c.lineWidth=2;ln(c,-21,-18,-27,0);ln(c,5,-18,11,0);c.restore();c.fillStyle="#6a4426";c.fillRect(20,-38,6,38);c.strokeRect(20,-38,6,38);circ(c,23,-46,15,"#4f8a3a");}
    else if(a===3){c.fillStyle="#f2efe6";c.fillRect(-30,-16,60,16);c.strokeRect(-30,-16,60,16);for(let x=-30;x<=30;x+=10)ln(c,x,-20,x,0);c.fillStyle="#b04a3a";c.fillRect(-12,-34,26,34);c.strokeRect(-12,-34,26,34);c.fillStyle="#3f5fa8";c.fillRect(-4,-22,10,22);c.strokeRect(-4,-22,10,22);c.fillStyle="#d8b040";c.fillRect(-12,-37,26,4);c.strokeRect(-12,-37,26,4);}
    else if(a===4){tent(c,-14,34,32,"#d0a070");tent(c,12,28,26,"#c08a5a");c.fillStyle="#a8a8a8";for(let i=0;i<6;i++){c.fillRect(-30+i*11,-7-(i%2)*3,8,7+(i%2)*3);c.strokeRect(-30+i*11,-7-(i%2)*3,8,7+(i%2)*3);}}
    else if(a===5){palm(c,-14,62);tent(c,10,40,30,"#e8dcc0");}
    else if(a===6){wall(c,0,60,38,"#b8b0a0");wall(c,-18,22,58,"#c8c0b0");gate(c,10,16,24);flag(c,-18,-63,"#3f62b8");}
    else{wall(c,0,62,36,"#e0d4b8");c.fillStyle="#f0e6cc";c.fillRect(-16,-60,34,24);c.strokeRect(-16,-60,34,24);c.fillStyle="#d8b040";c.fillRect(-19,-65,40,6);c.strokeRect(-19,-65,40,6);[[-10],[10]].forEach(p=>{c.fillStyle="#c09030";c.fillRect(p[0]-3,-58,6,58);c.strokeRect(p[0]-3,-58,6,58);});gate(c,0,10,20);}
  }else{
    if(a===0){hut(c,-12,32,28,"#8a6248");hut(c,14,24,20,"#7a5540");}
    else if(a===1){for(let i=0;i<5;i++){const w=62-i*11,h=14;c.fillStyle=i%2?"#c9a070":"#b88c5c";c.fillRect(-w/2,-(i+1)*h,w,h);c.strokeRect(-w/2,-(i+1)*h,w,h);}c.fillStyle="#2a1a10";c.fillRect(-4,-12,8,12);ln(c,6,-70,12,-76);ln(c,0,-70,0,-78);}
    else if(a===2){wall(c,0,58,34,"#b0563e");wall(c,16,20,50,"#c0664a");gate(c,-10,14,22);flag(c,16,-55,"#f0c860");}
    else if(a===3){poly(c,[-36,0,-2,-64,32,0],"#e3c27a");c.save();c.strokeStyle="rgba(0,0,0,.2)";c.lineWidth=1;for(let y=-10;y>-60;y-=10)ln(c,-36-y*.53,y,32+y*.53,y);c.restore();c.fillStyle="#2a7ab0";c.fillRect(18,-34,8,34);c.strokeRect(18,-34,8,34);poly(c,[16,-34,22,-42,28,-34],"#e0b030");}
    else if(a===4){wall(c,0,64,42,"#c8ad84");wall(c,-22,18,56,"#d4b990");wall(c,22,18,56,"#d4b990");gate(c,0,16,26);}
    else if(a===5){tent(c,-14,34,30,"#3a3a4a");tent(c,12,30,26,"#4a4a5a");flag(c,-14,-35,"#c04a3a");}
    else if(a===6){wall(c,0,60,40,"#6a7a7a");wall(c,16,22,60,"#7a8a8a");gate(c,-10,16,26);flag(c,16,-65,"#d04030");flag(c,-22,-45,"#d04030");}
    else{wall(c,0,64,54,"#2a4aa0");gate(c,0,20,36);c.save();c.strokeStyle="#e0b040";c.lineWidth=2.4;c.beginPath();c.arc(0,-26,13,Math.PI,TAU);c.stroke();ln(c,-32,-44,32,-44);c.restore();wall(c,-26,14,66,"#3a5ab0");wall(c,26,14,66,"#3a5ab0");}
  }}

/* ---------- ljud ---------- */
let AC=null,MUTE=0,MG=null,MM=null,NB=null,lastHit=-1,CUR=null,KG={};
const VOL={hit:6,shoot:9,die:7,buy:7,no:6,coin:5,boom:3.5,bossdie:2.5,boss:1.3,tur:1.3,evo:1.6,clear:1.4,win:1.5,spsling:9,spsword:3.5,sptorch:.5,spfire:.8};
function ac(){if(!AC){AC=window.TK_CTX?window.TK_CTX():new (window.AudioContext||window.webkitAudioContext)();MG=AC.createGain();MG.gain.value=.9;MM=AC.createGain();MM.gain.value=.32;KG={};const cp=AC.createDynamicsCompressor();MG.connect(cp);MM.connect(cp);cp.connect(AC.destination);
    NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
  if(AC.state==="suspended")AC.resume();return AC;}
function tone(f1,f2,d,ty,v,dl,out,at){const t=(at||AC.currentTime)+(dl||0),o=AC.createOscillator(),g=AC.createGain();o.type=ty||"square";o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+d);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);g.connect(out||CUR||MG);o.start(t);o.stop(t+d+.03);}
function noise(d,v,type,f1,f2,q,dl,att,out,at){const t=(at||AC.currentTime)+(dl||0),s=AC.createBufferSource(),fl=AC.createBiquadFilter(),g=AC.createGain();s.buffer=NB;s.loop=true;fl.type=type;fl.frequency.setValueAtTime(f1,t);fl.frequency.exponentialRampToValueAtTime(Math.max(30,f2||f1),t+d);fl.Q.value=q||1;
  if(att){g.gain.setValueAtTime(.0008,t);g.gain.exponentialRampToValueAtTime(v,t+att);}else g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(fl);fl.connect(g);g.connect(out||CUR||MG);s.start(t,Math.random()*.5);s.stop(t+d+.03);}
// rytande: två sågtänder + brus genom lågpass, darrar med 26 Hz
function roar(d,v,f){const t=AC.currentTime,lp=AC.createBiquadFilter(),g=AC.createGain(),am=AC.createGain(),lfo=AC.createOscillator(),lg=AC.createGain();lp.type="lowpass";lp.frequency.setValueAtTime(900,t);lp.frequency.exponentialRampToValueAtTime(300,t+d);
  g.gain.setValueAtTime(.0008,t);g.gain.exponentialRampToValueAtTime(v,t+.12);g.gain.setValueAtTime(v,t+d*.6);g.gain.exponentialRampToValueAtTime(.0008,t+d);lfo.frequency.value=26;lg.gain.value=.45;am.gain.value=.6;lfo.connect(lg);lg.connect(am.gain);
  [f,f*1.5,f*2.02].forEach((x,i)=>{const o=AC.createOscillator();o.type="sawtooth";o.frequency.setValueAtTime(x*1.25,t);o.frequency.exponentialRampToValueAtTime(x*.7,t+d);const og=AC.createGain();og.gain.value=i?.35:.7;o.connect(og);og.connect(lp);o.start(t);o.stop(t+d+.05);});
  lp.connect(am);am.connect(g);g.connect(CUR||MG);lfo.start(t);lfo.stop(t+d+.05);noise(d,v*.5,"lowpass",700,250,1,0,.1);}
function horn(f,d,dl,v){const t=AC.currentTime+(dl||0),o=AC.createOscillator(),lp=AC.createBiquadFilter(),g=AC.createGain();o.type="sawtooth";o.frequency.setValueAtTime(f*.94,t);o.frequency.linearRampToValueAtTime(f,t+.09);lp.type="lowpass";lp.frequency.value=1100;
  g.gain.setValueAtTime(.0008,t);g.gain.exponentialRampToValueAtTime(v||.11,t+.06);g.gain.setValueAtTime(v||.11,t+d-.1);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(lp);lp.connect(g);g.connect(CUR||MG);o.start(t);o.stop(t+d+.03);}
function cheer(d,v,dl){noise(d,v,"bandpass",900,1500,.7,dl,d*.35);noise(d,v*.6,"bandpass",2200,2600,1,dl,d*.4);}
const METAL={sword:1,curved:1,spear:1,axe:1};
function snd(k,x){if(MUTE)return;try{ac();const R=Math.random(),vk=k==="sp"?"sp"+x:k;if(!KG[vk]){KG[vk]=AC.createGain();KG[vk].gain.value=VOL[vk]||1;KG[vk].connect(MG);}CUR=KG[vk];
  if(k==="hit"){const n=AC.currentTime;if(n-lastHit<.07)return;lastHit=n;
    if(METAL[x]){tone(1900+R*700,1700+R*500,.17,"triangle",.05);tone(2900+R*500,2800,.1,"square",.014);noise(.045,.05,"highpass",3500);}
    else if(x==="ram"){tone(90,40,.3,"sine",.2);noise(.2,.1,"lowpass",500,200);}
    else{tone(170+R*40,60,.1,"sine",.13);noise(.06,.07,"lowpass",1000,400);}}
  else if(k==="shoot"){if(x==="bow"){noise(.16,.045,"bandpass",2600,700,3);tone(330,190,.05,"triangle",.035);}else noise(.11,.12,"bandpass",1200,3600,2);}
  else if(k==="die"){tone(250+R*70,95,.24,"sawtooth",.04);noise(.1,.06,"lowpass",600,200,1,.16);}
  else if(k==="bossdie"){tone(120,35,.7,"sawtooth",.14);noise(.6,.2,"lowpass",500,90,1,.25);cheer(2.2,.09,.5);}
  else if(k==="buy")tone(520,780,.07,"square",.035);else if(k==="no")tone(140,110,.12,"square",.035);
  else if(k==="coin"){tone(1250,1250,.05,"triangle",.03);tone(1660,1660,.09,"triangle",.03,.05);}
  else if(k==="tur"){tone(140,70,.1,"sine",.12);tone(160,80,.1,"sine",.12,.14);noise(.05,.05,"lowpass",1200,500,1,.14);}
  else if(k==="evo"){[392,494,587,784].forEach((f,i)=>horn(f,.24,i*.13,.07));horn(784,.6,.52,.08);cheer(1.4,.05,.3);}
  else if(k==="clear"){[523,659,784].forEach((f,i)=>horn(f,.2,i*.12,.07));horn(1047,.7,.36,.08);cheer(2.4,.1,.1);noise(.9,.16,"lowpass",400,80,1,0);}
  else if(k==="boss"){roar(1.7,.3,62);}
  else if(k==="boom"){tone(120,35,.3,"sine",.16);noise(.25,.1,"lowpass",700,150);}
  else if(k==="win"){[523,659,784,1047,784,1047].forEach((f,i)=>horn(f,.25,i*.15,.08));horn(1047,1,.9,.09);cheer(3,.11,.2);}
  else if(k==="lose"){[294,262,233,196].forEach((f,i)=>horn(f,.42,i*.34,.09));tone(70,40,1.4,"sine",.15,1.2);}
  else if(k==="sp"){ // x = sorten
    if(x==="wave"){noise(2,.22,"lowpass",300,1400,.8,0,.9);noise(1.2,.1,"highpass",2500,4000,1,.7,.4);}
    else if(x==="sword"){noise(1.7,.12,"bandpass",500,2400,2,0,.2);tone(220,880,1.5,"sawtooth",.035);}
    else if(x==="fire"){noise(3,.12,"lowpass",900,500,1,0,.3);for(let i=0;i<10;i++)noise(.05,.07,"highpass",2000,2000,1,i*.28+R*.1);}
    else if(x==="hail"){noise(3,.1,"highpass",3000,5000,1,0,.3);tone(70,30,1.6,"sine",.2,.2);noise(1.5,.16,"lowpass",250,80,1,.2);}
    else if(x==="horn"){horn(196,.5,0,.13);horn(294,1.1,.45,.14);horn(147,1.5,0,.07);noise(1,.14,"lowpass",300,70,1,1);}
    else if(x==="torch"){for(let i=0;i<6;i++)noise(.08,.1,"highpass",1800,900,1,i*.07);horn(330,.7,.2,.09);cheer(1.6,.08,.3);}
    else if(x==="sling"){for(let i=0;i<5;i++)noise(.14,.07,"bandpass",900,4200,5,i*.12);}
    else{[523,659,784,1047].forEach((f,i)=>{tone(f,f,2,"sine",.045,i*.05);tone(f*1.003,f*1.003,2,"sine",.03,i*.05);});noise(1.8,.05,"highpass",5000,7000,1,0,.6);}}
  }catch(e){}CUR=null;}
/* musik: ljud/tk_musik.mp3 om den finns, annars en enkel slinga (D hijaz, handtrumma) */
const MU={on:0,iv:0,nx:0,i:0,el:{},ok:{},want:null,cur:null,last:null};
const SCL=[146.83,155.56,185,196,220,233.08,261.63,293.66,311.13,369.99,392],
 MEL=[0,-1,3,4,5,4,3,-1,4,5,7,5,4,3,2,-1,0,-1,3,4,5,7,8,7,5,4,3,2,3,-1,0,-1,7,-1,8,7,5,4,5,-1,7,8,10,8,7,5,4,-1,3,4,5,4,3,2,0,-1,2,3,2,0,-1,-1,0,-1],DRM="D..T.DT.D.DT.T.T";
function muTick(){if(!AC||!MU.on)return;const now=AC.currentTime;if(MU.nx<now)MU.nx=now+.05;while(MU.nx<now+.35){const i=MU.i++,t=MU.nx,m=MEL[i%MEL.length],d=DRM[i%16];
    if(m>=0){tone(SCL[m]*2,SCL[m]*2,.26,"triangle",.05,0,MM,t);tone(SCL[m]*4,SCL[m]*4,.1,"sine",.012,0,MM,t);}
    if(i%8===0)tone(i%32<16?73.42:(i%32<24?98:110),i%32<16?73.42:(i%32<24?98:110),1.5,"triangle",.07,0,MM,t);
    if(d==="D")tone(120,55,.16,"sine",.16,0,MM,t);else if(d==="T")noise(.045,.035,"bandpass",2400,2400,2,0,0,MM,t);
    MU.nx+=.19;}}
// spår: meny (startskärmen), strid (matchen), slut (från Filisteerna). Saknas filen: slut = strid, strid = menylåten på lägre volym (annars syntad slinga).
const MUF={meny:"tk_meny.mp3",strid:"tk_musik.mp3",slut:"tk_slut.mp3"};
function muEl(k){if(!MU.el[k]){const a=new Audio();a.loop=true;a.preload="auto";a.volume=k==="meny"?.5:.4;
    a.addEventListener("canplaythrough",()=>{MU.ok[k]=1;if(MU.want)muApply();},{once:true});a.addEventListener("error",()=>{MU.ok[k]=-1;},{once:true});
    a.src=(typeof siteBase==="function"?siteBase():"")+"ljud/"+MUF[k];MU.el[k]=a;}return MU.el[k];}
function muApply(){const k=MU.want;let use=null;if(k&&!MUTE){muEl(k);if(MU.ok[k]===1)use=k;else if(k==="slut"){muEl("strid");if(MU.ok.strid===1)use="strid";}
    if(!use&&k!=="meny"){muEl("meny");use=MU.ok.meny===1?"meny":"synt";} // ingen stridslåt än: menylåten fortsätter, lite lägre
    if(MU.el[use])MU.el[use].volume=use==="meny"?(k==="meny"?.5:.28):.4;}
  if(use===MU.cur)return;for(const x in MU.el)if(x!==use)MU.el[x].pause();clearInterval(MU.iv);MU.iv=0;MU.on=0;const prev=MU.cur;MU.cur=use;if(!use)return;
  if(use==="synt"){ac();MU.on=1;MU.nx=0;MU.iv=setInterval(muTick,90);muTick();}
  else{const a=MU.el[use];if(MU.last!==use)try{a.currentTime=0;}catch(e){}MU.last=use;a.play().catch(()=>{if(MU.cur===use)MU.cur=null;});}}
function music(k){MU.want=k||null;try{muApply();}catch(e){}}
function trk(){return S.mode==="play"?(S.G&&S.G.S[1].a>=6?"slut":"strid"):"meny";}

/* ---------- skärm ---------- */
const st=typeof store!=="undefined"?store:{get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const CSS="#tkScr{position:fixed;inset:0;z-index:74;background:#000;display:none;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}#tkScr.on{display:block}"+
"#tkSt{position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden;font-family:Impact,'Anton','Arial Black',sans-serif;color:#fff;background:#6ec6ff}#tkCv{position:absolute;left:0;top:0;width:100%;height:100%}"+
"#tkScr button{font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}"+
".tkTop{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:6px;padding:5px 8px;background:linear-gradient(#3a2a18ee,#3a2a1899);border-bottom:2px solid #1a120a}"+
"#tkScr .dhead{display:contents}.tkib{width:36px;height:30px;border-radius:8px;border:2px solid #1a120a;background:linear-gradient(#f6e2a8,#c9a050);color:#1a120a;font-size:13px;line-height:1;flex:none;padding:0}"+
".tkgold{font-size:19px;color:#ffe25a;text-shadow:0 2px 0 #1a120a,1px 0 0 #1a120a,-1px 0 0 #1a120a;min-width:74px;white-space:nowrap}"+
".tkxp{flex:1;height:20px;border:2px solid #1a120a;border-radius:10px;background:#2a1d10;position:relative;overflow:hidden;min-width:60px}.tkxp i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#8fe86a,#3fa838);width:0}.tkxp span{position:absolute;inset:0;text-align:center;font-size:12px;line-height:16px;letter-spacing:.5px;text-shadow:0 1px 0 #000}"+
".tkage{font-size:13px;letter-spacing:.5px;text-shadow:0 1px 0 #000;white-space:nowrap;text-align:right;line-height:1.05}.tkage small{display:block;font-size:10px;color:#ffd9a0;font-weight:400}"+
".tkBot{position:absolute;left:0;right:0;bottom:0;display:flex;gap:5px;padding:5px 8px calc(5px + env(safe-area-inset-bottom));align-items:stretch;background:linear-gradient(#3a2a1800,#3a2a18cc 30%)}"+
".tkb{flex:1;min-width:0;height:58px;border-radius:10px;border:2.5px solid #1a120a;background:linear-gradient(#ffe9a8,#e0a838 55%,#b87a20);color:#1a120a;display:flex;align-items:center;gap:3px;padding:2px 5px;position:relative;box-shadow:0 3px 0 #1a120a;text-align:left;overflow:hidden}"+
".tkb:active{transform:translateY(2px);box-shadow:0 1px 0 #1a120a}.tkb.off{filter:grayscale(.85) brightness(.72)}.tkb canvas{width:44px;height:48px;flex:none}.tkb b{display:block;font-size:12px;font-weight:400;line-height:1.05;letter-spacing:.2px}.tkb em{display:block;font-style:normal;font-size:15px;color:#1a120a}.tkb.poor{filter:brightness(.8)}.tkb.poor em{color:#d81414}"+
".tkb .tx{min-width:0;flex:1}.tkb.sp{background:linear-gradient(#ffd0a0,#e8603a 55%,#a82a18);color:#fff}.tkb.sp b,.tkb.sp em{color:#fff;text-shadow:0 1px 0 #1a120a}.tkb.sp i{position:absolute;left:0;bottom:0;top:0;background:rgba(0,0,0,.5);pointer-events:none}"+
".tkb.tu{background:linear-gradient(#e6eef6,#9ab0c4 55%,#6a8098)}.tkb.ev{background:linear-gradient(#d8ffb0,#5fc840 55%,#2f8a20);flex:.9;justify-content:center;text-align:center}.tkb.ev.go{animation:tkP .7s infinite alternate}@keyframes tkP{to{filter:brightness(1.35);transform:scale(1.04)}}"+
".tkq{position:absolute;left:8px;top:46px;display:flex;gap:3px;align-items:center}.tkq i{width:13px;height:13px;border:2px solid #1a120a;border-radius:4px;background:#2a1d10}.tkq i.on{background:#ffe25a}.tkq u{display:block;width:70px;height:9px;border:2px solid #1a120a;border-radius:5px;background:#2a1d10;overflow:hidden;margin-left:3px}.tkq u b{display:block;height:100%;background:#8fe86a;width:0}"+
".tkBan{position:absolute;left:50%;top:26%;transform:translate(-50%,-50%) scale(.6);opacity:0;pointer-events:none;text-align:center;font-size:30px;letter-spacing:1px;color:#ffe25a;-webkit-text-stroke:1.5px #1a120a;text-shadow:0 4px 0 #1a120a;transition:opacity .25s,transform .25s;white-space:nowrap}.tkBan.on{opacity:1;transform:translate(-50%,-50%) scale(1)}.tkBan small{display:block;font-size:15px;color:#fff;-webkit-text-stroke:.8px #1a120a;text-shadow:0 2px 0 #1a120a}.tkBan.red{color:#ff6a4a}"+
".tkOv{position:absolute;inset:0;background:rgba(20,12,4,.62);display:none;flex-direction:column;align-items:center;justify-content:safe center;gap:7px;padding:8px 10px;text-align:center;overflow:auto}.tkOv.on{display:flex}.tkOv.ti{background:linear-gradient(rgba(20,12,4,.15),rgba(20,12,4,.55))}"+
".tkLogo{font-size:54px;line-height:.95;letter-spacing:2px;color:#ffd23a;-webkit-text-stroke:2.5px #1a120a;text-shadow:0 5px 0 #1a120a,0 9px 14px rgba(0,0,0,.5);transform:rotate(-3deg)}.tkLogo small{display:block;font-size:17px;letter-spacing:1px;color:#fff;-webkit-text-stroke:1px #1a120a;text-shadow:0 2px 0 #1a120a;margin-top:6px}"+
".tkBig{font-size:26px;padding:8px 34px;border-radius:14px;border:3px solid #1a120a;background:linear-gradient(#d8ffb0,#5fc840 55%,#2f8a20);color:#fff;-webkit-text-stroke:1px #1a120a;text-shadow:0 2px 0 #1a120a;box-shadow:0 4px 0 #1a120a;letter-spacing:1px}.tkBig:active{transform:translateY(3px);box-shadow:0 1px 0 #1a120a}.tkBig small{display:block;font-family:system-ui,sans-serif;font-size:11px;letter-spacing:0;-webkit-text-stroke:0;text-shadow:0 1px 1px #000;font-weight:600}.tkBig.gr{background:linear-gradient(#f6e2a8,#c9a050);font-size:17px;padding:6px 20px}"+
".tkDf{display:flex;gap:7px}.tkDf button{font-size:16px;padding:5px 16px;border-radius:10px;border:2.5px solid #1a120a;background:linear-gradient(#e6eef6,#9ab0c4);color:#1a120a;box-shadow:0 3px 0 #1a120a}.tkDf button.on{background:linear-gradient(#ffe9a8,#e0a838);transform:translateY(2px);box-shadow:0 1px 0 #1a120a}"+
".tkTx{font-family:system-ui,sans-serif;font-size:12.5px;line-height:1.3;max-width:520px;color:#fff;text-shadow:0 1px 2px #000}.tkTx b{color:#ffe25a}.tkRot{position:absolute;right:10px;top:8px;font-family:system-ui,sans-serif;font-size:12px;background:#1a120acc;border-radius:8px;padding:4px 8px}"+
".tkEnd{font-size:50px;letter-spacing:2px;-webkit-text-stroke:2.2px #1a120a;text-shadow:0 5px 0 #1a120a}.tkEnd.w{color:#8fe86a}.tkEnd.l{color:#ff6a4a}.tkX{position:absolute;left:8px;top:6px}";
let el=null,S=null; // S = skärmens tillstånd
function h(tag,cls,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
function build(){if(el)return;const s=h("style");s.textContent=CSS;document.head.appendChild(s);el=h("div");el.id="tkScr";
  el.innerHTML="<div id='tkSt'><canvas id='tkCv'></canvas>"+
   "<div class='tkTop' id='tkTop'><span class='dhead'><button class='tkib dx' id='tkX' aria-label='Stäng'>✕</button></span><span class='tkgold' id='tkGold'>🪙 0</span><span class='tkxp'><i id='tkXpI'></i><span id='tkXpT'></span></span><span class='tkage' id='tkAge'></span>"+
   "<button class='tkib' id='tkSpd' aria-label='Fart'>1x</button><button class='tkib' id='tkMu' aria-label='Ljud'>🔊</button><button class='tkib' id='tkPa' aria-label='Paus'>⏸</button></div>"+
   "<div class='tkq' id='tkQ'></div><div class='tkBan' id='tkBan'></div><div class='tkBot' id='tkBot'></div><div class='tkOv' id='tkOv'></div></div>";
  document.body.appendChild(el);
  S={cv:el.querySelector("#tkCv"),stg:el.querySelector("#tkSt"),G:null,diff:st.get("vjb_tk_diff")||"med",spd:1,pause:0,mode:"title",fl:[],pt:[],tm:0,bgA:-1,sh:0};
  MUTE=st.get("vjb_tk_mute")?1:0;
  const $=id=>el.querySelector("#"+id);S.$=$;
  $("tkX").onclick=()=>{if(S.mode==="play"&&!S.G.over)pause(1);else close();};
  $("tkPa").onclick=()=>{if(S.mode==="play"&&!S.G.over)pause(!S.pause);};
  $("tkMu").onclick=()=>{MUTE=MUTE?0:1;st.set("vjb_tk_mute",MUTE);$("tkMu").textContent=MUTE?"🔇":"🔊";music(MUTE||S.pause||(S.G&&S.G.over&&S.mode==="play")?null:trk());};
  $("tkSpd").onclick=()=>{S.spd=S.spd===1?2:1;$("tkSpd").textContent=S.spd+"x";};
  $("tkMu").textContent=MUTE?"🔇":"🔊";
  addEventListener("resize",fit);addEventListener("orientationchange",()=>setTimeout(fit,250));
  document.addEventListener("visibilitychange",()=>{if(!S||!el.classList.contains("on"))return;if(document.hidden){if(S.mode==="play"&&!S.G.over)pause(1);else music(null);}else if(S.mode==="title")music("meny");});}
function fit(){if(!el||!el.classList.contains("on"))return;const vw=innerWidth,vh=innerHeight,rot=vw<vh,w=rot?vh:vw,hh=rot?vw:vh,sg=S.stg;
  sg.style.width=w+"px";sg.style.height=hh+"px";sg.style.transform=rot?"translate("+vw+"px,0) rotate(90deg)":"none";S.rot=rot;
  const dpr=Math.min(2,window.devicePixelRatio||1);S.cv.width=Math.round(w*dpr);S.cv.height=Math.round(hh*dpr);S.k=S.cv.width/W;S.H=S.cv.height/S.k;
  const bar=(S.$("tkBot").offsetHeight||70)*dpr/S.k;S.gy=Math.round(S.H-bar-16);S.bgA=-1;const r=el.querySelector(".tkRot");if(r)r.style.display=rot?"":"none";}
function banner(t,sub,red,ms){const b=S.$("tkBan");b.innerHTML=t+(sub?"<small>"+sub+"</small>":"");b.className="tkBan on"+(red?" red":"");clearTimeout(b._h);b._h=setTimeout(()=>b.classList.remove("on"),ms||2300);}
function mini(cv,s,a,i,tur){const c=cv.getContext("2d");cv.width=88;cv.height=96;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,88,96);const Lk=look(s,a,i),z=Lk.o.big||1,m=Lk.o.mt;
  c.translate(m==="char"?34:m?40:40,90);const k=m==="char"?1.15:m?1.3:Math.min(1.75,1.75/z*1.05);c.scale(k,k);
  if(tur){c.lineWidth=1.4;c.strokeStyle=OL;c.fillStyle="#b8b0a0";c.fillRect(-13,-22,26,22);c.strokeRect(-13,-22,26,22);for(let x=-13;x<13;x+=10){c.fillRect(x,-27,6,5);c.strokeRect(x,-27,6,5);}c.translate(0,-10);c.scale(.8,.8);}
  fig(c,Lk,0,0,0,0);}
function botBar(){const G=S.G,a=G.S[0].a,B=S.$("tkBot"),f=P[a];B.innerHTML=[0,1,2].map(i=>"<button class='tkb' data-u='"+i+"'><canvas></canvas><span class='tx'><b>"+f.u[i][0]+"</b><em>🪙 "+cost(a,i)+"</em></span></button>").join("")+
   "<button class='tkb tu' data-t='1'><canvas></canvas><span class='tx'><b>Torn</b><em id='tkTc'></em></span></button>"+
   "<button class='tkb sp' data-s='1'><i id='tkSpI'></i><span class='tx' style='position:relative'><b>"+f.sp[0]+"</b><em id='tkSpT'></em></span></button>"+
   "<button class='tkb ev' data-e='1'><span class='tx'><b id='tkEvT'>NÄSTA TID</b><em id='tkEvS'>⭐</em></span></button>";
  B.querySelectorAll("[data-u]").forEach(b=>{mini(b.querySelector("canvas"),0,a,+b.dataset.u);b.onclick=()=>{if(S.pause)return;snd(buy(G,0,+b.dataset.u)?"buy":"no");};});
  const tb=B.querySelector("[data-t]");mini(tb.querySelector("canvas"),0,a,1,1);tb.onclick=()=>{if(S.pause)return;if(!turret(G,0))snd("no");};
  B.querySelector("[data-s]").onclick=()=>{if(S.pause)return;if(special(G)){snd("sp",f.sp[3]);S.sh=.5;banner(f.sp[0]+"!",f.sp[1]);}else snd("no");};
  B.querySelector("[data-e]").onclick=()=>{if(S.pause)return;if(!evolve(G,0)){snd("no");const p=G.S[0];if(p.a<7&&p.xp>=XPN[p.a]&&p.a>G.S[1].a)banner("DU LIGGER REDAN EN TID FÖRE","Du kan gå vidare när fienden har bytt tid",1);}};
  ageLbl();S.ui={};}
function ageLbl(){const G=S.G;S.$("tkAge").innerHTML=P[G.S[0].a].n+"<small>mot "+E[G.S[1].a].n+" · "+(G.S[1].a+1)+"/8</small>";}
function setTxt(k,id,v){if(S.ui[k]!==v){S.ui[k]=v;const e=S.$(id);if(e)e.textContent=v;}}
function hud(){const G=S.G,p=G.S[0],a=p.a,B=S.$("tkBot");setTxt("g","tkGold","🪙 "+Math.floor(p.gold));
  const need=a<7?XPN[a]:0,fr=a<7?Math.min(1,p.xp/need):1,lock=a<7&&a>G.S[1].a;S.$("tkXpI").style.width=(fr*100)+"%";setTxt("xp","tkXpT",a<7?(fr>=1?(lock?"FULL – DU LIGGER REDAN EN TID FÖRE":"REDO FÖR NÄSTA TID!"):"NÄSTA TID "+Math.floor(fr*100)+" %"):"SISTA TIDEN");
  B.querySelectorAll("[data-u]").forEach(b=>{const po=p.gold<cost(a,+b.dataset.u);b.classList.toggle("poor",po);b.classList.toggle("off",!po&&p.q.length>=5);});
  const tk=canTur(G,0),tb=B.querySelector("[data-t]");tb.classList.toggle("off",tk<0);tb.classList.toggle("poor",tk>=0&&p.gold<tcost(a));setTxt("tc","tkTc",tk<0?"Fullt":"🪙 "+tcost(a));
  const sb=B.querySelector("[data-s]");sb.classList.toggle("off",G.sp.cd>0);S.$("tkSpI").style.width=(G.sp.cd/SPCD*100)+"%";setTxt("sp","tkSpT",G.sp.cd>0?Math.ceil(G.sp.cd)+" s":"REDO!");
  const eb=B.querySelector("[data-e]");eb.classList.toggle("go",a<7&&fr>=1&&!lock);eb.classList.toggle("off",!(a<7&&fr>=1&&!lock));setTxt("ev","tkEvT",a<7?"NÄSTA TID":"SISTA");setTxt("es","tkEvS",a<7?(fr>=1?(lock?"🔒 du leder":"⭐ TRYCK!"):"⭐ "+Math.floor(fr*100)+" %"):"👑");
  const q=p.q,k=q.length+":"+(q[0]?Math.floor(q[0].t/q[0].T*20):0);if(S.ui.q!==k){S.ui.q=k;S.$("tkQ").innerHTML=q.length?[0,1,2,3,4].map(i=>"<i class='"+(i<q.length?"on":"")+"'></i>").join("")+"<u><b style='width:"+(q[0].t/q[0].T*100)+"%'></b></u>":"";}}
function events(){const G=S.G;for(const e of G.ev){
    if(e.k==="shoot"){if(Math.random()<.6)snd("shoot",e.wp);}
    else if(e.k==="hit"){snd("hit",e.wp);S.pt.push({x:e.x,y:S.gy-26,t:0,T:.18,k:"hit"});}
    else if(e.k==="tur")snd("tur");
    else if(e.k==="die"){if(!e.fl)snd(e.u.boss?"bossdie":"die");if(e.u.boss&&!e.fl)banner("GOLIAT FÖLL!","Striden är Herrens – 1 Sam 17:47",0,3000);S.pt.push({x:e.x,y:S.gy,t:0,T:.6,k:"die",u:e.u});if(e.g){S.fl.push({x:e.x,y:S.gy-52,t:0,tx:"+"+e.g});snd("coin");}}
    else if(e.k==="evo"){if(e.s===0){snd("evo");banner(P[e.a].n.toUpperCase(),"Du är nu "+P[e.a].f);botBar();S.bgA=-1;S.sh=.3;}
      else{banner("FIENDEN GÅR IN I NY TID!",E[e.a-1].n+" → "+E[e.a].n,1,3000);snd("boss");S.sh=.4;ageLbl();}}
    else if(e.k==="clear"){snd("clear");S.sh=.6;banner("SEGER ÖVER "+E[e.a].n.toUpperCase()+"!","Armén går hem (+"+e.bon+" guld) · Nästa fiende: "+E[e.a+1].n,0,3400);S.fl.push({x:BX[1],y:S.gy-70,t:0,tx:"+"+e.bon});ageLbl();setTimeout(()=>{if(S.mode==="play"&&!S.pause&&S.G&&!S.G.over)music(trk());},1800);}
    else if(e.k==="boss"){banner("GOLIAT KOMMER!","1 Sam 17 – jätten från Gat",1,3200);snd("boss");S.sh=.6;}
    else if(e.k==="strike"){S.pt.push({x:e.x,y:S.gy,t:0,T:.45,k:"strike",v:e.v});if(Math.random()<.4)snd("boom");}
    else if(e.k==="boom"){S.pt.push({x:e.x,y:S.gy-20,t:0,T:.4,k:"boom"});snd("boom");S.sh=.25;}
    else if(e.k==="over")finish(e.w);}
  G.ev.length=0;}
function drawUnit(c,u,tm){const d=u.s?-1:1,Lk=look(u.s,u.a,u.i,u.boss);c.save();c.translate(u.x,S.gy+8+u.ln);if(u.hit>0)c.translate((Math.random()-.5)*2,0);c.scale(d,1);
  c.fillStyle="rgba(0,0,0,.22)";c.beginPath();c.ellipse(0,1,u.r+3,3.2,0,0,TAU);c.fill();
  if(u.s===1&&!S.fl1){c.filter="none";}
  fig(c,Lk,u.ph,u.at,tm+u.id,u.mv);c.restore();
  if(u.hp<u.mhp){const w=u.boss?40:20,y=S.gy+8+u.ln-(Lk.o.mt?66:50*(Lk.o.big||1))-9;c.fillStyle=OL;c.fillRect(u.x-w/2-1,y-1,w+2,5);c.fillStyle=u.s?"#e8503a":"#5fd048";c.fillRect(u.x-w/2,y,w*Math.max(0,u.hp/u.mhp),3);}
  if(u.stun>0){c.fillStyle="#ffe25a";c.font="12px sans-serif";c.fillText("✦",u.x-8+Math.sin(tm*8)*4,S.gy-52*(Lk.o.big||1));c.fillText("✦",u.x+2-Math.sin(tm*8)*4,S.gy-56*(Lk.o.big||1));}}
function render(dt){const c=S.cv.getContext("2d"),G=S.G,k=S.k,gy=S.gy,tm=S.tm;
  const pa=G?G.S[0].a:S.demoA;if(S.bgA!==pa||!S.bg){S.bgA=pa;S.bg=S.bg||document.createElement("canvas");S.bg.width=S.cv.width;S.bg.height=S.cv.height;const b=S.bg.getContext("2d");b.setTransform(k,0,0,k,0,0);drawBg(b,pa,S.H,gy);}
  c.setTransform(1,0,0,1,0,0);let ox=0,oy=0;if(S.sh>0){S.sh-=dt;ox=(Math.random()-.5)*8*k*S.sh;oy=(Math.random()-.5)*8*k*S.sh;}c.drawImage(S.bg,ox,oy);c.setTransform(k,0,0,k,ox,oy);
  if(!G)return;
  for(let s=0;s<2;s++){const Sd=G.S[s];c.save();c.translate(BX[s],gy+6);if(Sd.bh>0)c.translate((Math.random()-.5)*3,0);c.scale(s?-1.3:1.3,1.3);
    Sd.tur.forEach((t,j)=>{if(!t)return;const tx=-24-j*11,ty=-(46+j*20);c.lineWidth=1.4;c.strokeStyle=OL;c.fillStyle='#7a5230';c.fillRect(tx-2,ty,4,-ty);c.strokeRect(tx-2,ty,4,-ty);});
    drawBase(c,s,Sd.a,tm);
    Sd.tur.forEach((t,j)=>{if(!t)return;c.save();c.translate(-24-j*11,-(46+j*20));c.lineWidth=1.3;c.strokeStyle=OL;c.fillStyle="#8a6238";c.fillRect(-9,-2,18,5);c.strokeRect(-9,-2,18,5);c.scale(.62,.62);c.translate(0,8);
      const f=FAC[s][t.a],Lk={n:"",wp:f.tn==="Bågskytt"?"bow":f.tn==="Slungare"?"sling":"stone",hd:f.u[1][2],o:{mt:"x"},f};c.save();c.beginPath();c.rect(-20,-60,44,47);c.clip();c.translate(0,0);figT(c,Lk,t.at>0?t.at:0,tm);c.restore();c.restore();});
    c.restore();
    const w=70,x=BX[s]-w/2,y=gy-112;c.fillStyle=OL;c.fillRect(x-2,y-2,w+4,11);c.fillStyle="#3a2a18";c.fillRect(x,y,w,7);c.fillStyle=s?"#e8503a":"#5fd048";c.fillRect(x,y,w*Math.max(0,Sd.hp/Sd.mhp),7);
    c.font="bold 9px sans-serif";c.textAlign="center";c.fillStyle="#fff";c.strokeStyle=OL;c.lineWidth=2.5;const tx=Math.ceil(Sd.hp)+"";c.strokeText(tx,BX[s],y-5);c.fillText(tx,BX[s],y-5);}
  const all=G.S[0].u.concat(G.S[1].u).sort((a,b)=>a.ln-b.ln);for(const u of all)drawUnit(c,u,tm);
  // skott
  for(const p of G.pr){if(p.t<0)continue;const f=Math.min(1,p.t/p.T),tx=p.tg==="base"?BX[1-p.s]:p.tg.x,x=p.x0+(tx-p.x0)*f,y0=gy-p.y0,y1=gy-(p.tg==="base"?34:24),arc=p.kind==="bow"?18:p.kind==="big"?60:34,y=y0+(y1-y0)*f-Math.sin(f*Math.PI)*arc;
    c.strokeStyle=OL;c.lineWidth=1;if(p.kind==="bow"){const an=Math.atan2((y1-y0)-Math.cos(f*Math.PI)*Math.PI*arc,tx-p.x0);c.save();c.translate(x,y);c.rotate(an);c.lineWidth=2.4;ln(c,-8,0,5,0);c.strokeStyle="#e8d8a8";c.lineWidth=1.1;ln(c,-8,0,5,0);c.restore();}
    else if(p.kind==="big"){circ(c,x,y,5,"#b0b0b0");c.globalAlpha=.4;circ(c,x-(tx-p.x0)*.03,y+3,4,"#fff",0);c.globalAlpha=1;}else circ(c,x,y,2.6,"#a0a0a0");}
  // specialare
  for(const f of G.fx){const pr=f.t/f.T;
    if(f.k==="sweep"){const x=f.x||BX[0];if(f.v==="wave"){c.fillStyle="rgba(60,140,230,.75)";c.beginPath();c.moveTo(BX[0]+30,gy+10);for(let xx=BX[0]+30;xx<=x;xx+=12)c.lineTo(xx,gy-18-Math.sin(xx*.06+tm*10)*5-(xx>x-70?(1-(x-xx)/70)*46:0));c.lineTo(x+14,gy+10);c.closePath();c.fill();c.strokeStyle="#fff";c.lineWidth=2.5;c.stroke();
        c.fillStyle="#fff";for(let i=0;i<6;i++)circ(c,x-6+Math.sin(tm*20+i)*8,gy-58+i*9,3.5,"#fff",0);}
      else if(f.v==="sword"){c.save();c.translate(x,gy-48);c.rotate(tm*16);c.shadowColor="#ff9a2a";c.shadowBlur=18;c.strokeStyle="#ff7a1a";c.lineWidth=9;ln(c,-30,0,30,0);c.strokeStyle="#fff2a0";c.lineWidth=4;ln(c,-30,0,30,0);c.restore();for(let i=0;i<5;i++)circ(c,x-12-i*13,gy-48+Math.sin(tm*14+i)*20,6-i,"rgba(255,150,40,"+(.7-i*.12)+")",0);}
      else{c.save();c.translate(x,gy-64+Math.sin(tm*8)*4);c.shadowColor="#fff";c.shadowBlur=26;c.fillStyle="rgba(255,255,255,.95)";poly(c,[-12,26,0,-14,12,26],"#fff",0);circ(c,0,-20,8,"#fff",0);poly(c,[-6,-6,-44,-28,-34,4],"rgba(255,255,255,.85)",0);poly(c,[6,-6,44,-28,34,4],"rgba(255,255,255,.85)",0);c.strokeStyle="#ffe25a";c.lineWidth=2;c.beginPath();c.ellipse(0,-32,8,2.5,0,0,TAU);c.stroke();c.restore();c.fillStyle="rgba(255,255,220,.25)";c.fillRect(BX[0],0,x-BX[0],gy+10);}}
    else if(f.k==="shock"){for(let i=0;i<4;i++){c.beginPath();c.arc(BX[0],gy-40,40+pr*700-i*45,-.5,.5);c.strokeStyle="rgba(255,226,90,"+Math.max(0,.9-pr)+")";c.lineWidth=7-i;c.stroke();}}
    else if(f.k==="stun"&&f.t<1.2){c.fillStyle="rgba(255,150,40,"+(.4*(1-f.t/1.2))+")";c.fillRect(0,0,W,S.H);for(let i=0;i<9;i++)circ(c,150+i*70,gy-70+Math.sin(tm*9+i)*10,9,"rgba(255,200,60,.9)",0);}
    else if(f.k==="rain"){c.strokeStyle=f.v==="fire"?"rgba(255,140,40,.9)":"rgba(230,245,255,.95)";c.lineWidth=f.v==="fire"?3:2.2;for(let i=0;i<34;i++){const x=(i*71+tm*260)%(W-140)+90,y=((i*53+tm*620)%(gy+30));ln(c,x,y,x-7,y+16);}}}
  // partiklar
  for(const p of S.pt){p.t+=dt;const f=p.t/p.T;if(p.k==="hit"){c.strokeStyle="rgba(255,255,255,"+(1-f)+")";c.lineWidth=2;for(let i=0;i<5;i++){const an=i*1.26;ln(c,p.x+Math.cos(an)*3,p.y+Math.sin(an)*3,p.x+Math.cos(an)*(6+f*9),p.y+Math.sin(an)*(6+f*9));}}
    else if(p.k==="die"){c.save();c.globalAlpha=1-f;c.translate(p.x,S.gy+8);c.scale(p.u.s?-1:1,1);c.rotate(-f*1.5);c.translate(0,-f*6);fig(c,look(p.u.s,p.u.a,p.u.i,p.u.boss),0,0,0,0);c.restore();for(let i=0;i<4;i++)circ(c,p.x+(i-1.5)*9,S.gy-4-f*22,5*(1-f)+1,"rgba(240,230,210,"+(.7*(1-f))+")",0);}
    else if(p.k==="strike"){if(p.v==="fire"){circ(c,p.x,p.y-6,10+f*16,"rgba(255,120,30,"+(.9*(1-f))+")",0);circ(c,p.x,p.y-8,5+f*8,"rgba(255,230,90,"+(1-f)+")",0);}else{circ(c,p.x,p.y-4,5+f*10,"rgba(235,248,255,"+(1-f)+")",0);c.strokeStyle="rgba(255,240,120,"+(1-f)+")";c.lineWidth=2.5;c.beginPath();c.moveTo(p.x+8,0);c.lineTo(p.x-4,p.y*.5);c.lineTo(p.x+5,p.y*.55);c.lineTo(p.x,p.y);c.stroke();}}
    else if(p.k==="boom"){circ(c,p.x,p.y,8+f*26,"rgba(255,240,200,"+(.9*(1-f))+")",0);}}
  S.pt=S.pt.filter(p=>p.t<p.T);
  c.font="bold 15px Impact,sans-serif";c.textAlign="center";for(const f of S.fl){f.t+=dt;c.globalAlpha=Math.max(0,1-f.t/1.1);c.lineWidth=3;c.strokeStyle=OL;c.strokeText(f.tx,f.x,f.y-f.t*26);c.fillStyle="#ffe25a";c.fillText(f.tx,f.x,f.y-f.t*26);}c.globalAlpha=1;S.fl=S.fl.filter(f=>f.t<1.1);}
// tornskytt: bara överkroppen
function figT(c,Lk,at,tm){c.save();c.lineJoin="round";c.lineCap="round";const F=Lk.f;c.strokeStyle=OL;c.lineWidth=1.4;poly(c,[-6,-33,6,-33,8,-13,-8,-13],F.c);head(c,Lk.hd,F,{});
  const hx=12,hy=-31;if(Lk.wp==="bow"){c.lineWidth=3.2;c.beginPath();c.arc(hx-3,hy,10,-1.15,1.15);c.stroke();c.strokeStyle="#8a5a2a";c.lineWidth=1.8;c.beginPath();c.arc(hx-3,hy,10,-1.15,1.15);c.stroke();}else{c.lineWidth=1;circ(c,hx+1,hy-2-at*8,2.4,"#9a9a9a");}
  c.strokeStyle=OL;c.lineWidth=4.4;ln(c,2,-30,hx,hy);c.strokeStyle=SK;c.lineWidth=2.8;ln(c,2,-30,hx,hy);c.restore();}
function loop(now){if(!el||!el.classList.contains("on")){S.raf=0;return;}S.raf=requestAnimationFrame(loop);const dt=Math.min(.1,(now-(S.last||now))/1000);S.last=now;S.tm+=dt;
  if(S.mode==="play"&&S.G){if(!S.pause&&!S.G.over){L.step(S.G,dt*S.spd);events();S.svT=(S.svT||0)+dt;if(S.svT>2){S.svT=0;keep();}}hud();}
  else if(S.mode==="title"&&S.G){L.step(S.G,dt);demoAI();S.G.ev.length=0;if(S.G.over||S.G.t>70)demo();}
  render(dt);}
function demoAI(){const G=S.G,p=G.S[0];p.gold+=9*CO[p.a]*1.1*(1/60);if(Math.random()<.02)buy(G,0,Math.random()<.5?0:Math.random()<.6?1:2);}
function demo(){S.demoA=Math.floor(Math.random()*8);S.G=newGame("med");const a=S.demoA;S.G.S.forEach(s=>{s.a=a;s.mhp=s.hp=BHP[a];s.gold=cost(a,2)*2;});S.G.ai.ta=30;S.bgA=-1;}
function wake(on){try{if(on&&!S.wl&&navigator.wakeLock)navigator.wakeLock.request("screen").then(l=>S.wl=l).catch(()=>{});else if(!on&&S.wl){S.wl.release();S.wl=null;}}catch(e){}}
function ui(on){["tkTop","tkBot","tkQ"].forEach(i=>S.$(i).style.display=on?"":"none");}
function title(){keep();S.mode="title";S.pause=0;music("meny");ui(0);demo();const o=S.$("tkOv"),rec=st.get("vjb_tk_rec")||{},sv=saved();o.className="tkOv on ti";
  const recT=Object.keys(DIFF).filter(d=>rec[d]).map(d=>DIFF[d].n+" "+fmt(rec[d])).join(" · ");
  o.innerHTML="<button class='tkib tkX' id='tkTX' aria-label='Stäng'>✕</button><span class='tkRot'>↺ Vrid mobilen på sidan</span>"+
   "<div class='tkLogo'>"+NAME.toUpperCase()+"<small>FRÅN SET TILL BABYLON</small></div>"+
   "<div class='tkDf'>"+Object.keys(DIFF).map(d=>"<button data-d='"+d+"' class='"+(d===S.diff?"on":"")+"'>"+DIFF[d].n+"</button>").join("")+"</div>"+
   (sv?"<button class='tkBig' id='tkRs'>▶ FORTSÄTT<small>"+P[sv.a].n+" · mot "+E[sv.e].n+" · "+fmt(sv.t)+" · "+DIFF[sv.diff].n+"</small></button><div class='tkDf'><button id='tkGo'>Nytt spel</button><button id='tkHow'>Så spelar du</button></div>"
     :"<button class='tkBig' id='tkGo'>▶ SPELA</button><button class='tkBig gr' id='tkHow'>Så spelar du</button>")+
   (recT?"<div class='tkTx'>🏆 Ditt rekord: <b>"+recT+"</b></div>":"");
  o.querySelector("#tkTX").onclick=close;o.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{S.diff=b.dataset.d;st.set("vjb_tk_diff",S.diff);o.querySelectorAll("[data-d]").forEach(x=>x.classList.toggle("on",x===b));snd("buy");});
  o.querySelector("#tkGo").onclick=start;o.querySelector("#tkHow").onclick=how;if(sv)o.querySelector("#tkRs").onclick=resume;fit();}
function how(){const o=S.$("tkOv");o.className="tkOv on";o.innerHTML="<div class='tkLogo' style='font-size:30px'>SÅ SPELAR DU</div><div class='tkTx'>Din bas står till <b>vänster</b>, fiendens till <b>höger</b>. Riv fiendens bas innan de river din!<br><br>"+
  "🪙 Köp <b>soldater</b> – de går själva mot fienden. Du får guld för varje fiende som faller.<br>🏹 Bygg <b>torn</b> som skyddar basen.<br>🔥 <b>Specialaren</b> laddas om på "+SPCD+" sekunder – spara den till när det är trångt.<br>"+
  "⭐ När mätaren är full: tryck <b>NÄSTA TID</b>. Du börjar som Sets släkt och går via Noa, Abraham, Mose, Josua, domarna och David till kungarnas tid.<br><br>Åtta fiender i rad: Kains släkt, Nimrod, de fyra kungarna, Egypten, Kanaaneerna, Midjaniterna, Filisteerna (akta dig för Goliat!) och sist Assyrien och Babylon. <b>Står en bas kvar för länge går fienden själv in i nästa tid</b> och blir starkare – hinn före! När en bas faller går din armé hem (du får guld tillbaka) och nästa fiende kommer.</div><button class='tkBig' id='tkOk'>OK</button>";
  o.querySelector("#tkOk").onclick=title;}
const SVK="vjb_tk_save";
function keep(){try{const G=S.G;if(S.mode==="play"&&G&&!G.over)st.set(SVK,{v:1,at:Date.now(),a:G.S[0].a,e:G.S[1].a,t:G.t,diff:G.diff,g:L.save(G)});}catch(e){}}
function saved(){const x=st.get(SVK);return x&&x.v===1&&x.g?x:null;}
function resume(){const x=saved();let G=null;try{G=L.load(x.g);}catch(e){st.set(SVK,null);title();return;}
  S.G=G;S.diff=G.diff;S.mode="play";S.spd=1;S.$("tkSpd").textContent="1x";S.fl=[];S.pt=[];ui(1);botBar();fit();wake(1);pause(1);}
function start(){S.G=newGame(S.diff);S.mode="play";S.pause=0;S.spd=1;S.$("tkSpd").textContent="1x";S.fl=[];S.pt=[];ui(1);S.$("tkOv").className="tkOv";botBar();fit();wake(1);snd("evo");music("strid");
  banner("URTIDEN","Sets släkt mot Kains släkt");}
function pause(on){S.pause=on?1:0;music(on?null:trk());if(on)keep();const o=S.$("tkOv");S.$("tkBan").classList.remove("on");if(!on){o.className="tkOv";return;}o.className="tkOv on";o.innerHTML="<div class='tkLogo' style='font-size:36px'>PAUS</div><button class='tkBig' id='tkRe'>▶ FORTSÄTT</button><button class='tkBig gr' id='tkQu'>Avsluta matchen</button>";
  o.querySelector("#tkRe").onclick=()=>pause(0);o.querySelector("#tkQu").onclick=title;}
function fmt(s){s=Math.round(s);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");}
function finish(w){const G=S.G,win=w===1;st.set(SVK,null);music(null);snd(win?"win":"lose");wake(0);let nr=0;if(win){const rec=st.get("vjb_tk_rec")||{};if(!rec[G.diff]||G.t<rec[G.diff]){rec[G.diff]=G.t;st.set("vjb_tk_rec",rec);nr=1;}}
  setTimeout(()=>{if(S.G!==G)return;const o=S.$("tkOv");o.className="tkOv on";o.innerHTML="<div class='tkEnd "+(win?"w":"l")+"'>"+(win?"SEGER!":"NEDERLAG")+"</div>"+
   "<div class='tkTx'>"+(win?"Du rev fiendens bas i <b>"+P[G.S[0].a].n.toLowerCase()+"</b>.":"Din bas föll mot <b>"+E[G.S[1].a].n+"</b>.")+"<br>⏱ Tid <b>"+fmt(G.t)+"</b> · "+DIFF[G.diff].n+" · ⚔️ Besegrade <b>"+G.st.k+"</b> · Förlorade <b>"+G.st.l+"</b>"+(nr?"<br>🏆 <b>Nytt rekord!</b>":"")+"</div>"+
   "<button class='tkBig' id='tkAg'>↻ SPELA IGEN</button><button class='tkBig gr' id='tkMe'>Till menyn</button>";o.querySelector("#tkAg").onclick=start;o.querySelector("#tkMe").onclick=title;},1300);}
function open(){build();el.classList.add("on");document.body.classList.add("drawing");title();fit();S.last=0;if(!S.raf)S.raf=requestAnimationFrame(loop);}
function close(){if(!el)return;keep();el.classList.remove("on");document.body.classList.remove("drawing");wake(0);S.G=null;S.mode="title";music(null);}
window.tkOpen=open;window.TK={L,get S(){return S;},start,title,finish,snd,_au:{tick:muTick,MU,reset(){AC=null;lastHit=-1;}}};
})();
