/* ===== 🧱 BABELS TORN (2027-01-01) – stapla våning på våning tills tornet välter. Ren action, inga frågor. =====
   Byggs in i mallen av build_beta.py (platsen __TORN__). Spelidén (block i ett rep som man släpper) är fri att använda, men ALLT här är eget:
   namn, tema, grafik (ritas i canvas), ljud (syntas) och kod – ingenting är hämtat från något annat spel.
   Logiken (newGame/step/drop/botWant) går att köra i node: require('./torn.js').  Topplista: torn.sql (tower_submit/tower_top); utan SQL:en visas bara eget rekord. */
(function(){
"use strict";
const NAME="Babels torn";
/* ---------- logik ---------- */
const W=116,BH=46,FW=1.5,GR=2400;            // blockbredd, blockhöjd, grundens bredd (i block), tyngdkraft px/s²
const R=330,XAMP=138,PHI=Math.asin(XAMP/R);  // repets längd, hur långt blocket svänger åt sidorna
const HC=250,INERT=.15;                      // blockets mitt över tornets topp, hur mycket av farten i sidled blocket tar med sig
const LAND=.47,PERF=.075,GOOD=.2,SUP=.575;   // (andel av W) längsta snedträff som ligger kvar, perfekt, bra, stödbredd när lutningen räknas
const SWT=3.4,QW=2*Math.PI/.9,QC=2.2,IMP=3;  // tornets gungning: period, knuffens svängning/dämpning, knuff per px snedträff
const swingT=n=>Math.max(1.2,2.6-.032*n);    // repets svängtid (s) – snabbare ju högre tornet är
const swayA=(n,L)=>W*Math.min(.55,.011*Math.max(0,n-6)*(1+.8*L)); // hur mycket toppen gungar – mer ju högre och ju mer det lutar
const tier=i=>Math.min(4,Math.floor(i/10));
function newGame(rnd){return {t:0,n:0,fl:0,bl:[],pp:-Math.PI/2,hang:1,wait:0,fall:null,q:0,qv:0,lives:3,pts:0,streak:0,maxS:0,perf:0,L:0,Ld:0,Lk:-2,cam:0,deb:[],ev:[],over:null,col:null,rnd:rnd||Math.random};}
const topY=G=>G.n*BH;
const sway=G=>G.col?G.col.sw:swayA(G.n,G.L)*Math.sin(2*Math.PI*G.t/SWT)+G.q;       // toppens förskjutning just nu (fryst när tornet välter)
const disp=(G,i)=>G.n?sway(G)*Math.min(1,Math.pow((i+1)*BH/Math.max(BH,G.col?G.col.cam:G.cam),1.5)):0; // våning i:s förskjutning (mjukt när tornet växer)
const topX=G=>G.n?G.bl[G.n-1].x+sway(G):0;
function hangPos(G){const a=PHI*Math.sin(G.pp);return {x:R*Math.sin(a),y:G.cam+HC+R*(1-Math.cos(a)),a};}
function hangVx(G){return R*Math.cos(PHI*Math.sin(G.pp))*PHI*Math.cos(G.pp)*2*Math.PI/swingT(G.n);}
function drop(G){if(!G.hang||G.fall||G.over)return false;const h=hangPos(G),fd=Math.max(20,h.y-BH/2-topY(G)),tf=Math.sqrt(2*fd/GR);
  G.fall={x:h.x,y:h.y,vx:hangVx(G)*INERT,vy:0,rot:h.a,vr:-h.a/tf,i:G.n};G.hang=0;G.ev.push({k:"drop"});return true;}
// lutning: för varje fog k – ligger tyngdpunkten för allt ovanför inom stödet? L = värsta fogen (1 = välter), Lk = lägsta fogen som inte håller
function lean(G){const n=G.n,b=G.bl;let L=0,D=0,K=-2,s=0;
  for(let k=n-2;k>=-1;k--){s+=b[k+1].x;const com=s/(n-1-k)-(k<0?0:b[k].x),r=Math.abs(com)/(SUP*W*(k<0?FW:1));if(r>L){L=r;D=Math.sign(com);}if(r>=1)K=k;}
  G.L=L;G.Ld=D;G.Lk=K;}
function land(G){const f=G.fall,n=G.n,dx=f.x-topX(G),lim=(n?LAND:LAND*FW)*W;G.fall=null;
  if(Math.abs(dx)>lim){const clip=Math.abs(dx)<lim+W*.5,sg=Math.sign(dx)||1; // miss: nuddar kanten och studsar iväg, eller faller rakt förbi
    G.deb.push({x:f.x,y:f.y,vx:clip?sg*(130+Math.abs(dx)*.8):f.vx,vy:clip?200:f.vy,rot:f.rot,vr:clip?-sg*5:0,i:f.i});
    G.lives--;G.streak=0;G.ev.push({k:"miss",clip,dx,x:f.x,y:topY(G)});
    if(G.lives<=0){G.over={why:"slut",t:G.t};G.ev.push({k:"over",why:"slut"});}else G.wait=.55;return;}
  const perf=Math.abs(dx)<=PERF*W,good=Math.abs(dx)<=GOOD*W;
  G.bl.push({x:(n?G.bl[n-1].x:0)+(perf?0:dx),i:f.i});G.n++;G.fl=G.n;G.qv+=dx*IMP+f.vx*.2;
  let add=10;if(perf){G.streak++;G.perf++;G.maxS=Math.max(G.maxS,G.streak);add+=10*Math.min(5,G.streak);if(G.streak%5===0&&G.lives<3){G.lives++;G.ev.push({k:"life"});}}else{G.streak=0;if(good)add+=5;}
  G.pts+=add;const L0=G.L;lean(G);G.ev.push({k:"land",perf,good,dx,add,x:f.x,y:topY(G),st:G.streak,warn:G.L>=.72&&L0<.72});
  if(G.n%10===0)G.ev.push({k:"mile",n:G.n});
  if(G.L>=1){const k=G.Lk,b=G.bl;let s=0;for(let j=k+1;j<G.n;j++)s+=b[j].x;const dir=Math.sign(s/(G.n-1-k)-(k<0?0:b[k].x))||1,sw=sway(G);
    G.col={k,dir,th:.03,om:.25,brk:0,max:k<0?.55:1,slow:k<0?Math.sqrt(Math.min(1,6/G.n)):1,sw,cam:G.cam,all:k<0?1:0,h:G.n*BH};G.q=0;G.qv=0;G.over={why:"valte",t:G.t};G.ev.push({k:"over",why:"valte"});}
  else G.wait=.4;}
function step(G,dt){G.t+=dt;G.pp+=2*Math.PI/swingT(G.n)*dt;
  G.qv+=(-QW*QW*G.q-QC*G.qv)*dt;G.q+=G.qv*dt;
  const c=G.col;
  G.cam+=((c&&c.all&&!c.brk?topY(G)*Math.cos(Math.min(1.5,c.th)):topY(G))-G.cam)*Math.min(1,dt*5); // när allt välter följer kameran med ner mot marken
  if(!G.hang&&!G.fall&&!G.over){G.wait-=dt;if(G.wait<=0){G.hang=1;G.ev.push({k:"hang"});}}
  if(G.fall){const f=G.fall;f.vy-=GR*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.rot+=f.vr*dt;if(f.y-BH/2<=topY(G))land(G);}
  // raset i två steg: 1) allt ovanför fogen som inte håller tippar som en bit och faller isär, 2) resten av tornet följer efter (högt torn faller långsammare) – "hela alltet välter"
  if(c&&!c.brk){c.om+=(3.4*Math.sin(c.th+.12)+1.2)*c.slow*dt;c.th+=c.om*dt;
    if(c.th>c.max){const k=c.k,P=colPivot(G),a=-c.dir*c.th,w=-c.dir*c.om*(c.all?.45:.8),cs=Math.cos(a),sn=Math.sin(a),m=G.n-1-k; // hela tornet: tippar en bit och rasar sen ihop (dämpad fart → högen hamnar nära grunden)
      for(let j=k+1;j<G.n;j++){const rx=G.bl[j].x+disp(G,j)-P.x,ry=(j+.5)*BH-P.y,x=P.x+rx*cs-ry*sn,y=P.y+rx*sn+ry*cs;
        G.deb.push({x,y,vx:-w*(y-P.y)+(G.rnd()-.5)*90,vy:w*(x-P.x)+(G.rnd()-.5)*60,rot:a,vr:w*1.6+(G.rnd()-.5)*4,i:G.bl[j].i,gr:-30+BH/2+G.rnd()*Math.min(70,m*3)});}
      G.bl.length=k+1;G.n=k+1;G.ev.push({k:"crash",all:c.all?1:0});
      if(k>=0)G.col={k:-1,dir:c.dir,th:.02,om:.15,brk:0,max:.55,slow:Math.sqrt(Math.min(1,6/G.n)),sw:c.sw,cam:c.cam,all:1,h:G.n*BH};else c.brk=1;}}
  for(let i=G.deb.length-1;i>=0;i--){const d=G.deb[i];if(d.rest)continue;d.vy-=GR*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.rot+=d.vr*dt;const gr=d.gr==null?-30+BH/2:d.gr;
    if(d.y<gr){d.y=gr;if(Math.abs(d.vy)>140&&!d.hit){d.hit=1;G.ev.push({k:"thud",x:d.x});}d.vy=-d.vy*.22;d.vx*=.55;d.vr*=.4;if(Math.abs(d.vy)<60){d.rest=1;d.vy=0;d.vx=0;d.vr=0;}}
    if(Math.abs(d.x)>1400)G.deb.splice(i,1);}}
function colPivot(G){const k=G.col.k;return {x:(k<0?0:G.bl[k].x+disp(G,k))+G.col.dir*W*(k<0?FW:1)/2,y:(k+1)*BH};}
// boten (startskärmens förevisning + testerna): släpper när blocket kommer att landa `aim` px från toppens mitt
function botWant(G,aim){if(!G.hang||G.fall||G.over){G._be=null;return false;}const h=hangPos(G),fd=h.y-BH/2-topY(G);if(fd<=0)return false;const tf=Math.sqrt(2*fd/GR),t2=G.t+tf;
  const sw=G.n?swayA(G.n,G.L)*Math.sin(2*Math.PI*t2/SWT)+Math.exp(-QC/2*tf)*(G.q*Math.cos(QW*tf)+G.qv/QW*Math.sin(QW*tf)):0;
  const e=h.x+hangVx(G)*INERT*tf-((G.n?G.bl[G.n-1].x:0)+sw)-(aim||0),hit=G._be!=null&&e*G._be<=0&&Math.abs(e-G._be)<70;G._be=e;return hit;}
const L={W,BH,FW,LAND,PERF,newGame,step,drop,lean,botWant,hangPos,topX,topY,sway,disp,swingT,swayA,tier};
if(typeof module!=="undefined"&&module.exports){module.exports=L;}
if(typeof window==="undefined"||typeof document==="undefined")return;

/* ---------- lagring, databas ---------- */
const st=typeof store!=="undefined"?store:{get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const REC="vjb_torn_rec",MUTE="vjb_torn_mute";
const me=()=>{try{return typeof ME!=="undefined"&&ME&&ME.code?ME:null;}catch(e){return null;}};
const dbOn=()=>{try{return typeof DB_ON!=="undefined"&&DB_ON&&typeof rpc==="function"&&!!me();}catch(e){return false;}};
const LB={rows:null,me:null,n:0,off:0,at:0};
const noFn=e=>/function|schema|Could not find|404/i.test(String(e&&e.message||e));
async function lbLoad(force){if(!dbOn()||LB.off||(!force&&Date.now()-LB.at<20000))return;LB.at=Date.now();
  try{const r=await rpc("tower_top",{p_code:me().code,p_limit:50});LB.rows=(r&&r.rows)||[];LB.me=(r&&r.me)||null;LB.n=(r&&r.n)||LB.rows.length;
    const rc=st.get(REC);if(rc&&rc.f>0&&(!LB.me||rc.f>LB.me.f||(rc.f===LB.me.f&&rc.p>LB.me.p)))lbSend(rc.f,rc.p); // rekord som satts innan topplistan fanns
    else if(LB.me&&(!rc||LB.me.f>rc.f))st.set(REC,{f:LB.me.f,p:LB.me.p});                                             // rekord från en annan mobil
    lbNames();
  }catch(e){if(noFn(e))LB.off=1;}
  lbPaint();}
const LBPF={};
function lbNames(){try{if(typeof PROFILES==="undefined"||typeof get!=="function")return;const m=me(),need=LB.rows.map(r=>r.id).filter(id=>!PROFILES[id]&&!(m&&id===m.id)&&!LBPF[id]).slice(0,60);if(!need.length)return;need.forEach(id=>LBPF[id]=1);
  get("profiles?select=id,name,church,emoji,church_id,city,is_admin,is_tester&id=in.("+need.join(",")+")").then(r=>{(r||[]).forEach(p=>PROFILES[p.id]=p);lbPaint();}).catch(()=>{need.forEach(id=>delete LBPF[id]);});}catch(e){}} // profiler skapade efter att appen laddades
async function lbSend(f,p){if(!dbOn()||LB.off||f<1)return null;
  try{const r=await rpc("tower_submit",{p_code:me().code,p_floors:f,p_points:p});LB.at=0;await lbLoad(true);return r;}catch(e){if(noFn(e))LB.off=1;return null;}}
const nm=id=>{try{const m=me();if(m&&id===m.id)return "Du";return typeof pName==="function"?pName(id):"?";}catch(e){return "?";}};
const em=id=>{try{return typeof pEmoji==="function"?pEmoji(id):"🙂";}catch(e){return "🙂";}};
const hE=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function lbHtml(max){const m=me(),rc=st.get(REC);
  if(!dbOn()||LB.off)return "<div class='tnLb'><div class='tnLbH'>🏆 TOPPLISTA</div><div class='tnLbE'>"+(rc?"Ditt rekord: <b>"+rc.f+" våningar</b><br>":"")+"Topplistan är inte igång än – ditt rekord sparas i mobilen så länge.</div></div>";
  if(!LB.rows)return "<div class='tnLb'><div class='tnLbH'>🏆 TOPPLISTA</div><div class='tnLbE'>Hämtar…</div></div>";
  if(!LB.rows.length)return "<div class='tnLb'><div class='tnLbH'>🏆 TOPPLISTA</div><div class='tnLbE'>Ingen har byggt än – bli först!</div></div>";
  const rows=LB.rows.slice(0,max||8),inTop=m&&rows.some(r=>r.id===m.id),row=(r,i)=>"<div class='tnLbR"+(m&&r.id===m.id?" me":"")+"'><i>"+(i<3?["🥇","🥈","🥉"][i]:(i+1)+".")+"</i><span>"+hE(em(r.id)+" "+nm(r.id))+"</span><b>"+r.f+"</b><small>vån.</small></div>";
  return "<div class='tnLb'><div class='tnLbH'>🏆 TOPPLISTA <small>högsta tornet</small></div>"+rows.map(row).join("")+
    (m&&!inTop&&LB.me?"<div class='tnLbR me gap'><i>"+LB.me.rank+".</i><span>"+hE(em(m.id))+" Du</span><b>"+LB.me.f+"</b><small>vån.</small></div>":"")+
    (LB.n>rows.length?"<div class='tnLbE sm'>"+LB.n+" har byggt</div>":"")+"</div>";}
function lbPaint(){if(!el)return;el.querySelectorAll(".tnLbBox").forEach(b=>{b.innerHTML=lbHtml(+b.dataset.max||8);});}

/* ---------- ljud (syntas, inga filer) ---------- */
let AC=null,MG=null,NB=null;
function ac(){if(AC)return AC;try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return null;}
  MG=AC.createGain();MG.gain.value=.5;const cp=AC.createDynamicsCompressor();MG.connect(cp);cp.connect(AC.destination);
  NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return AC;}
function tone(f1,f2,d,ty,v,dl){const t=AC.currentTime+(dl||0),o=AC.createOscillator(),g=AC.createGain();o.type=ty||"sine";o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+d);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(MG);o.start(t);o.stop(t+d+.03);}
function noise(d,v,ty,f1,f2,dl,q){const t=AC.currentTime+(dl||0),s=AC.createBufferSource(),fl=AC.createBiquadFilter(),g=AC.createGain();s.buffer=NB;s.loop=true;fl.type=ty;fl.Q.value=q||1;
  fl.frequency.setValueAtTime(f1,t);fl.frequency.exponentialRampToValueAtTime(Math.max(30,f2||f1),t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  s.connect(fl);fl.connect(g);g.connect(MG);s.start(t);s.stop(t+d+.03);}
function snd(k,x){if(st.get(MUTE)||!ac())return;try{if(AC.state==="suspended")AC.resume();
  if(k==="drop")noise(.22,.10,"bandpass",1400,500,0,1.2);
  else if(k==="land"){tone(150,58,.16,"sine",.55);noise(.09,.22,"lowpass",900,200);}
  else if(k==="perf"){const f=660*Math.pow(2,Math.min(9,(x||1)-1)/12);tone(150,62,.14,"sine",.4);tone(f,f,.22,"triangle",.32,.03);tone(f*1.5,f*1.5,.3,"sine",.2,.09);}
  else if(k==="bad"){tone(120,45,.22,"sine",.6);noise(.16,.3,"lowpass",1400,180);noise(.07,.18,"highpass",2400,3000,.02);}
  else if(k==="miss"){tone(760,170,.5,"sine",.2);}
  else if(k==="thud"){tone(95,40,.2,"sine",.5);noise(.14,.25,"lowpass",600,120);}
  else if(k==="warn"){tone(210,150,.28,"sawtooth",.1);tone(140,205,.3,"sawtooth",.08,.2);}
  else if(k==="crash"){noise(1.3,.5,"lowpass",700,60);for(let i=0;i<6;i++)tone(120-i*9,38,.22,"sine",.45,.08+i*.13+Math.random()*.05);}
  else if(k==="tip"){noise(.9,.16,"bandpass",240,120,0,3);tone(70,52,.8,"sawtooth",.1);}
  else if(k==="mile"){tone(294,294,.16,"sawtooth",.13);tone(392,392,.34,"sawtooth",.14,.15);tone(196,196,.5,"triangle",.14,.15);}
  else if(k==="life"){[523,659,784,1047].forEach((f,i)=>tone(f,f,.16,"triangle",.24,i*.07));}
  else if(k==="ui")tone(520,640,.07,"triangle",.14);}catch(e){}}

/* ---------- grafik ---------- */
const TIERS=[ // kropp, mörkare tegel, fog, list, nisch, fris, prick i frisen
 {b:"#dcb680",b2:"#cfa66c",j:"#a8814d",c:"#f1dcac",n:"#4b3020",nm:"soltorkat lertegel"},
 {b:"#c56d3c",b2:"#b55d30",j:"#86401f",c:"#ecb882",n:"#3d2215",nm:"bränt tegel"},
 {b:"#c56d3c",b2:"#b55d30",j:"#86401f",c:"#f6d67c",n:"#2a1a12",band:"#24489c",dot:"#f3c22e",nm:"blå glasyr"},
 {b:"#efe6d2",b2:"#e2d6bc",j:"#b8aa8b",c:"#ffffff",n:"#3a2f28",band:"#1fa59c",dot:"#fdf6dc",nm:"vit kalksten"},
 {b:"#dcb64c",b2:"#cca53a",j:"#9a7a22",c:"#fff2ac",n:"#3a2a0e",band:"#7d34c2",dot:"#ffe27a",nm:"guld"}];
const SPR={};
function cv(w,h){const c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function spr(i){const t=tier(i),v=i%3,key=t*3+v;if(SPR[key])return SPR[key];const K=3,c=cv(W*K,BH*K),x=c.getContext("2d"),T=TIERS[t];x.scale(K,K);
  let sd=key*7919+13;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;
  x.fillStyle=T.b;x.fillRect(0,0,W,BH);
  const y0=8,rh=(BH-y0)/3;for(let r=0;r<3;r++){const off=r%2?9.5:0;for(let bx=-off;bx<W;bx+=19){if(rn()<.34){x.fillStyle=T.b2;x.fillRect(Math.max(0,bx),y0+r*rh,Math.min(19,W-bx),rh);}}}
  x.strokeStyle=T.j;x.lineWidth=1;x.beginPath();for(let r=0;r<3;r++){const yy=y0+r*rh;x.moveTo(0,yy);x.lineTo(W,yy);const off=r%2?9.5:0;for(let bx=19-off;bx<W;bx+=19){x.moveTo(bx,yy);x.lineTo(bx,yy+rh);}}x.stroke();
  if(T.band){x.fillStyle=T.band;x.fillRect(0,y0,W,7);x.fillStyle=T.dot;for(let bx=7;bx<W;bx+=12){x.beginPath();x.arc(bx,y0+3.5,1.7,0,7);x.fill();}}
  const nn=v===1?3:2,nw=15,gap=(W-nn*nw)/(nn+1);for(let k=0;k<nn;k++){const nx=gap+k*(nw+gap),ny=BH-25;x.fillStyle=T.n;x.beginPath();x.moveTo(nx,BH-2);x.lineTo(nx,ny+nw/2);x.arc(nx+nw/2,ny+nw/2,nw/2,Math.PI,0);x.lineTo(nx+nw,BH-2);x.closePath();x.fill();
    x.strokeStyle=T.c;x.lineWidth=1.4;x.beginPath();x.moveTo(nx-1,BH-2);x.lineTo(nx-1,ny+nw/2);x.arc(nx+nw/2,ny+nw/2,nw/2+1,Math.PI,0);x.lineTo(nx+nw+1,BH-2);x.stroke();
    if(t>=1&&rn()<.5){x.fillStyle="#ffd56a";x.globalAlpha=.85;x.fillRect(nx+4,BH-14,nw-8,10);x.globalAlpha=1;}}
  x.fillStyle=T.c;x.fillRect(0,0,W,y0-1);x.fillStyle=T.j;for(let bx=3;bx<W;bx+=8)x.fillRect(bx,y0-1,4,2);
  const g=x.createLinearGradient(0,0,W,0);g.addColorStop(0,"rgba(255,255,255,.18)");g.addColorStop(.12,"rgba(255,255,255,0)");g.addColorStop(.86,"rgba(0,0,0,0)");g.addColorStop(1,"rgba(0,0,0,.2)");x.fillStyle=g;x.fillRect(0,0,W,BH);
  x.strokeStyle="#3a2416";x.lineWidth=2;x.strokeRect(1,1,W-2,BH-2);return SPR[key]=c;}
let GND=null;const GW=390,GTOP=100,GH=620; // markbilden: rad GTOP = grundens ovansida (världens y = 0)
function ground(){if(GND)return GND;const K=2,c=cv(GW*K,GH*K),x=c.getContext("2d");x.scale(K,K);const gy=GTOP+30; // gy = marknivån
  const hill=(y,a,col,ph)=>{x.fillStyle=col;x.beginPath();x.moveTo(0,gy);for(let i=0;i<=GW;i+=10)x.lineTo(i,y-a*Math.sin(i/GW*Math.PI*2+ph)-a*.4*Math.sin(i/37+ph));x.lineTo(GW,gy);x.closePath();x.fill();};
  hill(gy-56,10,"#ecd3a4",.5);hill(gy-36,8,"#e6c78f",2.1);
  const zig=(cx,w,h,col,col2)=>{for(let s=0;s<4;s++){const ww=w*(1-s*.22),hh=h/4;x.fillStyle=s%2?col2:col;x.fillRect(cx-ww/2,gy-(s+1)*hh-6,ww,hh+.5);}x.fillStyle=col2;x.fillRect(cx-3,gy-h-14,6,8);}; // trappstegstempel långt bort
  zig(318,70,52,"#d9bc8c","#cfae7a");zig(58,46,34,"#dfc496","#d4b684");
  x.fillStyle="#6fb6de";x.beginPath();x.moveTo(0,gy-20);x.quadraticCurveTo(60,gy-22,96,gy-8);x.quadraticCurveTo(120,gy+2,150,gy+4);x.lineTo(0,gy+4);x.closePath();x.fill();
  x.fillStyle="#a6d6ee";x.beginPath();x.moveTo(0,gy-12);x.quadraticCurveTo(40,gy-12,70,gy-2);x.lineTo(0,gy);x.closePath();x.fill();
  const gr=x.createLinearGradient(0,gy,0,GH);gr.addColorStop(0,"#e3bb6e");gr.addColorStop(.25,"#d4a65c");gr.addColorStop(1,"#a97d44");x.fillStyle=gr;x.fillRect(0,gy,GW,GH-gy);
  x.fillStyle="rgba(120,84,40,.25)";for(let i=0;i<70;i++){const px=(i*97)%GW,py=gy+8+((i*53)%(GH-gy-12));x.fillRect(px,py,2+(i%3),1.5);}
  const house=(hx,w,h,col)=>{x.fillStyle=col;x.fillRect(hx,gy-h,w,h);x.fillStyle="#b98a52";x.fillRect(hx-2,gy-h-4,w+4,5);x.fillStyle="#4b3020";x.fillRect(hx+w/2-4,gy-13,8,13);x.fillRect(hx+4,gy-h+7,5,6);x.strokeStyle="#6b4a2a";x.lineWidth=1.2;x.strokeRect(hx,gy-h,w,h);};
  const palm=(px,h)=>{x.strokeStyle="#7a4e2d";x.lineWidth=4;x.beginPath();x.moveTo(px,gy);x.quadraticCurveTo(px+5,gy-h/2,px+2,gy-h);x.stroke();
    [-2.6,-2.0,-1.3,-.6,0,-3.2].forEach((a,i)=>{x.fillStyle=i%2?"#2f7d3f":"#49a64e";x.save();x.translate(px+2,gy-h);x.rotate(a);x.beginPath();x.ellipse(13,0,14,4.4,0,0,7);x.fill();x.restore();});};
  palm(30,44);house(6,34,26,"#e9d2a4");house(44,28,34,"#dfc08a");palm(100,36);
  house(300,36,30,"#e6cb98");palm(292,40);house(344,40,24,"#dcbd86");palm(378,46);
  // grunden (världens x = 0 ligger mitt i bilden)
  const fw=W*FW,fx=GW/2-fw/2;x.fillStyle="#b9ab8c";x.fillRect(fx-10,gy-14,fw+20,14);x.fillStyle="#c9bc9d";x.fillRect(fx,GTOP,fw,30);
  x.strokeStyle="#8d7f62";x.lineWidth=1;x.beginPath();for(let r=0;r<3;r++){const yy=GTOP+r*10;x.moveTo(fx,yy);x.lineTo(fx+fw,yy);for(let bx=fx+(r%2?12:24);bx<fx+fw;bx+=24){x.moveTo(bx,yy);x.lineTo(bx,yy+10);}}x.stroke();
  x.strokeStyle="#3a2416";x.lineWidth=2;x.strokeRect(fx,GTOP+1,fw,29);x.strokeRect(fx-10,gy-14,fw+20,14);
  // två byggare med tegel + en tegelhög
  const man=(mx,col,load)=>{x.fillStyle=col;x.beginPath();x.moveTo(mx-4,gy-14);x.lineTo(mx+4,gy-14);x.lineTo(mx+6,gy);x.lineTo(mx-6,gy);x.closePath();x.fill();x.fillStyle="#c98d5e";x.beginPath();x.arc(mx,gy-18,4,0,7);x.fill();if(load){x.fillStyle="#c56d3c";x.fillRect(mx-6,gy-29,12,6);x.strokeStyle="#3a2416";x.lineWidth=1;x.strokeRect(mx-6,gy-29,12,6);}};
  man(132,"#d93f39",1);man(262,"#24489c",1);man(248,"#49a64e",0);
  for(let r=0;r<3;r++)for(let j=0;j<3-r;j++){x.fillStyle=["#c56d3c","#dd8648","#dcb680"][(r+j)%3];x.fillRect(222+r*6+j*12,gy-(r+1)*7,12,7);x.strokeStyle="#3a2416";x.lineWidth=.8;x.strokeRect(222+r*6+j*12,gy-(r+1)*7,12,7);}
  return GND=c;}
const SKY=[[0,[143,199,234],[243,220,174]],[10,[92,168,226],[196,226,244]],[24,[44,98,180],[130,182,232]],[40,[38,48,122],[150,110,170]],[60,[8,12,38],[30,36,92]]];
function sky(a){let i=0;while(i<SKY.length-2&&a>SKY[i+1][0])i++;const A=SKY[i],B=SKY[i+1],f=Math.max(0,Math.min(1,(a-A[0])/(B[0]-A[0]))),m=(p,q)=>"rgb("+p.map((v,k)=>Math.round(v+(q[k]-v)*f)).join(",")+")";return [m(A[1],B[1]),m(A[2],B[2])];}
const CLD=[],STR=[];(function(){let sd=4711;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;for(let i=0;i<16;i++)CLD.push({x:rn()*560-85,a:5+rn()*58,s:.7+rn()*.8,v:4+rn()*9});for(let i=0;i<70;i++)STR.push({x:rn()*390,y:rn()*700,r:.6+rn()*1.1,p:rn()*6});})();

/* ---------- skärmen ---------- */
const CSS="#tnScr{position:fixed;inset:0;z-index:74;background:#120d08;display:none;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}#tnScr.on{display:block}"+
 "#tnCol{position:absolute;top:0;bottom:0;left:50%;transform:translateX(-50%);width:100%;max-width:520px;overflow:hidden;background:#8fc7ea}#tnCv{position:absolute;inset:0;width:100%;height:100%;display:block}"+
 "#tnScr .dhead{position:absolute;left:0;right:0;top:0;display:flex;align-items:flex-start;justify-content:space-between;padding:calc(env(safe-area-inset-top) + 8px) 10px 0;margin:0;pointer-events:none;z-index:6}#tnScr.ovl #tnFl,#tnScr.ovl #tnLv,#tnScr.ovl #tnPt,#tnScr.ovl #tnLean,#tnScr.ovl #tnHint{visibility:hidden}"+
 "#tnScr .dhead *{pointer-events:none}#tnScr .dhead button{pointer-events:auto}#tnScr .dx,#tnMu{width:42px;height:42px;border-radius:12px;border:2px solid #3a2416;background:#f1dcacee;color:#3a2416;font:800 17px var(--sans,sans-serif);padding:0;box-shadow:0 2px 0 #3a2416}"+
 "#tnLf{display:flex;flex-direction:column;align-items:flex-start;gap:8px}#tnFl{text-align:left;color:#fff;text-shadow:0 2px 0 #3a2416,0 0 10px #0006;pointer-events:none!important;line-height:1;padding-left:2px}#tnFl b{display:block;font:800 50px var(--serif,Georgia,serif);transition:transform .12s;transform-origin:left center}#tnFl b.pop{transform:scale(1.22)}#tnFl span{font:700 11px var(--sans,sans-serif);letter-spacing:2px;text-transform:uppercase}"+
 "#tnRt{display:flex;flex-direction:column;align-items:flex-end;gap:5px}#tnLv{display:flex;gap:3px;background:#3a2416cc;border-radius:10px;padding:5px 6px}#tnLv i{width:17px;height:11px;border-radius:2px;background:#c56d3c;border:1.5px solid #f1dcac;display:block}#tnLv i.off{background:#0000;border-color:#f1dcac55}"+
 "#tnPt{font:800 13px var(--sans,sans-serif);color:#fff;text-shadow:0 1px 0 #3a2416,0 0 6px #0008;padding-right:2px}"+
 "#tnLean{position:absolute;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 14px);width:150px;z-index:3;pointer-events:none;text-align:center;opacity:0;transition:opacity .3s}#tnLean.on{opacity:1}"+
 "#tnLean u{display:block;height:9px;border-radius:6px;border:2px solid #3a2416;background:linear-gradient(90deg,#d93f39,#f3c22e 28%,#49a64e 45%,#49a64e 55%,#f3c22e 72%,#d93f39);position:relative;text-decoration:none}#tnLean u i{position:absolute;top:-4px;left:50%;width:6px;height:13px;margin-left:-3px;background:#fff;border:2px solid #3a2416;border-radius:3px;transition:left .25s}"+
 "#tnLean span{font:800 10.5px var(--sans,sans-serif);letter-spacing:1.5px;color:#fff;text-shadow:0 1px 0 #3a2416}#tnLean.red span{color:#ffd0c8;animation:tnBl .5s infinite alternate}@keyframes tnBl{to{opacity:.35}}"+
 "#tnMsg{position:absolute;left:0;right:0;top:34%;text-align:center;z-index:3;pointer-events:none;font:800 30px var(--serif,Georgia,serif);color:#fff;text-shadow:0 3px 0 #3a2416,0 0 14px #0008;opacity:0}#tnMsg.go{animation:tnPop .9s ease-out}#tnMsg.big.go{animation:tnPop 1.5s ease-out}#tnMsg.big{font-size:38px;color:#ffe27a}#tnMsg.bad{color:#ffb4a6}#tnMsg small{display:block;font:700 14px var(--sans,sans-serif);letter-spacing:1px}"+
 "@keyframes tnPop{0%{opacity:0;transform:scale(.6) translateY(16px)}14%{opacity:1;transform:scale(1.12)}26%{transform:scale(1)}75%{opacity:1}100%{opacity:0;transform:translateY(-26px)}}"+
 "#tnHint{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom) + 26px);text-align:center;z-index:3;pointer-events:none;font:800 17px var(--sans,sans-serif);color:#fff;text-shadow:0 2px 0 #3a2416,0 0 10px #0008;animation:tnBl .7s infinite alternate;display:none}#tnHint.on{display:block}"+
 "#tnOv{position:absolute;inset:0;z-index:5;display:none;flex-direction:column;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top) + 58px) 18px calc(env(safe-area-inset-bottom) + 22px);overflow-y:auto;touch-action:pan-y;background:linear-gradient(#1a120bd9,#1a120bf2);color:#f3ead8;font-family:var(--sans,sans-serif);text-align:center}#tnOv.on{display:flex}#tnOv.clr{background:linear-gradient(#1a120b66,#1a120bcc 45%,#1a120bf2)}#tnOv>*{flex:none;width:100%;max-width:400px}"+
 ".tnLogo{font:800 44px/1 var(--serif,Georgia,serif);color:#ffe27a;text-shadow:0 3px 0 #3a2416,0 0 22px #f3c22e55;letter-spacing:1px}.tnLogo small{display:block;font:700 13px var(--sans,sans-serif);letter-spacing:4px;color:#f1dcac;margin-bottom:6px;text-shadow:none}"+
 ".tnTx{font-size:15px;line-height:1.45;color:#e8dcc6}.tnTx b{color:#fff}.tnBig{border:0;border-radius:16px;padding:17px;font:800 21px var(--sans,sans-serif);background:linear-gradient(#f3c860,#d9a03a);color:#2a1a0c;box-shadow:0 4px 0 #8a5a1c;width:100%}.tnBig:active{transform:translateY(3px);box-shadow:0 1px 0 #8a5a1c}"+
 ".tnBig.gr{background:#2c241b;color:#f1dcac;box-shadow:0 4px 0 #0008;font-size:16px;padding:13px;border:1px solid #6b5a44}.tnRow{display:flex;gap:10px}.tnRow>*{flex:1}"+
 ".tnHow{background:#2c241bcc;border:1px solid #6b5a44;border-radius:14px;padding:11px 14px;text-align:left;font-size:14px;line-height:1.5}.tnHow b{color:#ffe27a}"+
 ".tnRes{font:800 64px/1 var(--serif,Georgia,serif);color:#fff;text-shadow:0 3px 0 #3a2416}.tnRes small{display:block;font:700 14px var(--sans,sans-serif);letter-spacing:3px;color:#f1dcac;margin-top:4px;text-transform:uppercase;text-shadow:none}"+
 ".tnNew{display:inline-block;width:auto!important;background:#ffe27a;color:#2a1a0c;border-radius:999px;padding:6px 16px;font-weight:800;font-size:14px;animation:tnBl .6s infinite alternate}"+
 ".tnLb{background:#2c241bcc;border:1px solid #6b5a44;border-radius:14px;padding:9px 12px;text-align:left}.tnLbH{font:800 12px var(--sans,sans-serif);letter-spacing:1.5px;color:#ffe27a;margin-bottom:4px}.tnLbH small{color:#a89c88;font-weight:600;letter-spacing:0;margin-left:6px}"+
 ".tnLbR{display:flex;align-items:center;gap:8px;padding:5px 2px;font-size:15px;border-top:1px solid #ffffff12}.tnLbR i{font-style:normal;width:30px;text-align:center;color:#a89c88;font-weight:700}.tnLbR span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tnLbR b{font-size:17px}.tnLbR small{color:#a89c88;font-size:11.5px}"+
 ".tnLbR.me{background:#f3c22e22;border-radius:8px;color:#ffe27a}.tnLbR.gap{margin-top:6px;border-top:1px dashed #6b5a44}.tnLbE{font-size:13.5px;color:#c9bda6;padding:4px 2px}.tnLbE.sm{font-size:12px;text-align:center}"+
 ".tnVs{background:#f4ead6;color:#2a1d12;border-radius:14px;padding:11px 14px;text-align:left;font-size:14px;line-height:1.45}.tnVs b{display:block;font-size:12px;letter-spacing:1px;color:#7a5a36;margin-bottom:2px}.tnVs a{color:#8a4a12;font-weight:700}";
let el=null,S=null;
const $$=id=>el.querySelector("#"+id);
function h(tag,id,html){const e=document.createElement(tag);if(id)e.id=id;if(html!=null)e.innerHTML=html;return e;}
function build(){if(el)return;const s=h("style");s.textContent=CSS;document.head.appendChild(s);el=h("div","tnScr");
  el.innerHTML="<div id='tnCol'><canvas id='tnCv'></canvas><div class='dhead'><div id='tnLf'><button class='dx' id='tnX' aria-label='Stäng'>✕</button><div id='tnFl'><b id='tnN'>0</b><span>våningar</span></div></div><div id='tnRt'><button id='tnMu' aria-label='Ljud'></button><div id='tnLv'></div><div id='tnPt'></div></div></div>"+
    "<div id='tnLean'><u><i></i></u><span>LUTNING</span></div><div id='tnMsg'></div><div id='tnHint'>👆 Tryck för att släppa blocket</div><div id='tnOv'></div></div>";
  document.body.appendChild(el);S={mode:"title",G:null,last:0,acc:0,raf:0,pt:[],shake:0,demoAim:0,hi:0,pausedAt:0};
  $$("tnX").onclick=()=>{snd("ui");if(S.mode==="play"&&S.G&&!S.G.over&&S.G.fl>0)pause(1);else if(S.mode==="over0")return;else if(S.mode==="title")close();else title();};
  $$("tnMu").onclick=()=>{st.set(MUTE,st.get(MUTE)?0:1);muBtn();snd("ui");};muBtn();
  const cvs=$$("tnCv");cvs.addEventListener("pointerdown",e=>{e.preventDefault();tap();});
  document.addEventListener("keydown",e=>{if(!el.classList.contains("on"))return;if(e.code==="Space"||e.key==="Enter"){if(S.mode==="play"){e.preventDefault();tap();}}});
  window.addEventListener("resize",fit);window.addEventListener("orientationchange",()=>setTimeout(fit,200));
  document.addEventListener("visibilitychange",()=>{if(!el.classList.contains("on"))return;if(document.hidden&&S.mode==="play"&&S.G&&!S.G.over)pause(1);S.last=0;});}
function muBtn(){$$("tnMu").textContent=st.get(MUTE)?"🔇":"🔊";}
function fit(){if(!el||!el.classList.contains("on"))return;const col=$$("tnCol"),c=$$("tnCv"),w=col.clientWidth,hh=col.clientHeight,dpr=Math.min((window.devicePixelRatio||1)*((window.VJTAB&&VJTAB.on&&VJTAB.s)||1),3);   // surfplatta: sidan är uppskalad (tab_head.js) – rita med fler punkter så det blir skarpt
  c.width=Math.round(w*dpr);c.height=Math.round(hh*dpr);S.sc=w/390;S.dpr=dpr;S.LH=hh/S.sc;S.ty=Math.max(330,Math.min(600,S.LH-250));} // S.ty = tornets topp på skärmen (logiska px): ca 5 våningar syns under toppen, blocket svänger HC ovanför
function hud(){const G=S.G;if(!G)return;const n=$$("tnN");if(n.textContent!==String(G.fl)){n.textContent=G.fl;n.classList.add("pop");setTimeout(()=>n.classList.remove("pop"),130);}
  const lv=G.lives;if(S.hl!==lv){S.hl=lv;$$("tnLv").innerHTML=[0,1,2].map(i=>"<i class='"+(i<lv?"":"off")+"'></i>").join("");}
  if(S.hp!==G.pts){S.hp=G.pts;$$("tnPt").textContent=G.pts+" p";}
  const le=$$("tnLean"),show=S.mode==="play"&&G.n>=2&&G.L>.18;le.classList.toggle("on",show);le.classList.toggle("red",G.L>=.72);le.querySelector("i").style.left=(50+Math.max(-1,Math.min(1,G.L*G.Ld))*48)+"%";}
function msg(t,cls,sub){const m=$$("tnMsg");m.className="";void m.offsetWidth;m.innerHTML=hE(t)+(sub?"<small>"+hE(sub)+"</small>":"");m.className=(cls||"")+" go";}
function dust(x,y,n,col,sp){for(let i=0;i<n;i++)S.pt.push({x:x+(Math.random()-.5)*W*.9,y,vx:(Math.random()-.5)*(sp||160),vy:30+Math.random()*(sp||160)*.6,l:.45+Math.random()*.35,r:2.5+Math.random()*4,c:col||"#e9d6ae"});}
function events(G,quiet){const now=performance.now();for(const e of G.ev.splice(0)){
  if(e.k==="drop"){if(!quiet)snd("drop");}
  else if(e.k==="land"){dust(e.x,e.y-BH,e.perf?14:8,e.perf?"#ffe27a":"#e9d6ae",e.perf?220:150);if(quiet)continue;
    if(e.perf){snd("perf",e.st);msg(e.st>1?"PERFEKT ×"+e.st:"PERFEKT!","","+"+e.add+" p");buzz(12);}else if(e.good){snd("land");}else{snd("bad");S.shake=Math.min(12,4+Math.abs(e.dx)*.12);msg("SNETT!","bad");buzz(30);}
    if(e.warn){setTimeout(()=>{if(S.G===G&&!G.over){snd("warn");msg("⚠️ TORNET LUTAR","bad","lägg nästa åt andra hållet");}},520);}
    if(S.rec&&!S.recHit&&G.fl>S.rec.f){S.recHit=1;setTimeout(()=>{if(S.G===G&&!G.over){snd("life");msg("NYTT REKORD!","big",G.fl+" våningar");}},750);}}
  else if(e.k==="miss"){if(quiet)continue;snd("miss");S.shake=5;msg(e.clip?"KANTEN!":"MISS!","bad",G.lives>0?G.lives+" tegel kvar":"");buzz([30,50,30]);}
  else if(e.k==="thud"){dust(e.x,-30,7,"#d9b98a",200);if(!quiet&&now-(S.thudAt||0)>110){S.thudAt=now;snd("thud");}}
  else if(e.k==="life"){if(!quiet){snd("life");setTimeout(()=>msg("+1 🧱","","5 perfekta i rad"),650);}}
  else if(e.k==="mile"){if(!quiet){snd("mile");setTimeout(()=>{if(S.G===G&&!G.over)msg(e.n+" VÅNINGAR","big",TIERS[tier(e.n)].nm&&e.n<=40?"nu: "+TIERS[tier(e.n)].nm:"");},700);}}
  else if(e.k==="over"){if(quiet)continue;if(e.why==="valte"){snd("tip");buzz([60,40,120]);msg("DET VÄLTER!","bad");S.overAt=0;S.waitCol=1;}else S.overAt=now+1100;}
  else if(e.k==="crash"){S.shake=e.all?20:14;if(!quiet){snd("crash");buzz([90,40,160]);}}}}
function buzz(p){try{navigator.vibrate&&navigator.vibrate(p);}catch(e){}}
function tap(){if(S.mode!=="play"||!S.G)return;if(drop(S.G)){$$("tnHint").classList.remove("on");}}
function draw(now){const c=$$("tnCv"),x=c.getContext("2d"),G=S.G,K=S.dpr*S.sc,LH=S.LH,ty=S.ty;if(!G||!K)return;
  x.setTransform(K,0,0,K,0,0);const alt=G.cam/BH,sk=sky(alt),g=x.createLinearGradient(0,0,0,LH);g.addColorStop(0,sk[0]);g.addColorStop(1,sk[1]);x.fillStyle=g;x.fillRect(0,0,390,LH);
  const night=Math.max(0,Math.min(1,(alt-36)/22));
  if(night>0){x.fillStyle="#fff";for(const s of STR){x.globalAlpha=night*(.5+.5*Math.sin(now/700+s.p));x.beginPath();x.arc(s.x,s.y%LH,s.r,0,7);x.fill();}x.globalAlpha=night;x.fillStyle="#f6f1dc";x.beginPath();x.arc(306,214,26,0,7);x.fill();x.fillStyle=sk[0];x.beginPath();x.arc(317,207,23,0,7);x.fill();x.globalAlpha=1;}
  if(alt<30){x.globalAlpha=Math.max(0,1-alt/30)*.9;x.fillStyle="#fff3c4";x.beginPath();x.arc(322,118+alt*6,30,0,7);x.fill();x.globalAlpha*=.35;x.beginPath();x.arc(322,118+alt*6,44,0,7);x.fill();x.globalAlpha=1;}
  let sx=0,sy=0;if(S.shake>.3){sx=(Math.random()-.5)*S.shake;sy=(Math.random()-.5)*S.shake;S.shake*=.88;}
  const cxT=G.col&&G.col.all?G.col.dir*Math.min(170,60+G.col.h*.22):0;S.cx=(S.cx||0)+(cxT-(S.cx||0))*.06;if(Math.abs(S.cx)<.3&&!cxT)S.cx=0; // när hela tornet faller glider bilden åt det hållet
  x.save();x.translate(195+sx-S.cx,ty+sy); // origo: tornets mitt i sidled, tornets (mjuka) topp i höjdled; världens y uppåt = skärmens y nedåt med minus
  const Y=wy=>G.cam-wy;
  for(const cl of CLD){const cy=(G.cam-cl.a*BH)*.8;if(cy<-ty-60||cy>LH-ty+60)continue;const cx=((cl.x+now/1000*cl.v+300)%700)-350;x.globalAlpha=.86-night*.5;x.fillStyle="#fff";
    x.beginPath();x.ellipse(cx,cy,44*cl.s,15*cl.s,0,0,7);x.ellipse(cx-24*cl.s,cy+5*cl.s,26*cl.s,12*cl.s,0,0,7);x.ellipse(cx+26*cl.s,cy+6*cl.s,30*cl.s,11*cl.s,0,0,7);x.ellipse(cx+6*cl.s,cy-9*cl.s,24*cl.s,13*cl.s,0,0,7);x.fill();}
  x.globalAlpha=1;
  const gy=Y(0);if(gy-GTOP<LH-ty+10){if(S.cx){const gr=x.createLinearGradient(0,gy+30,0,gy-GTOP+GH);gr.addColorStop(0,"#e3bb6e");gr.addColorStop(.25,"#d4a65c");gr.addColorStop(1,"#a97d44");x.fillStyle=gr;x.fillRect(-195-200,gy+30,390+400,GH-GTOP-30);x.fillStyle="#e6c78f";x.fillRect(-395,gy-8,790,38);}
    x.drawImage(ground(),-195,gy-GTOP,GW,GH);}
  if(gy-GTOP+GH<LH-ty){x.fillStyle="#a97d44";x.fillRect(-395,gy-GTOP+GH-1,790,LH);}
  if(S.mode==="play"||S.mode==="over0"){const m=me(),marks=[];if(S.rec&&S.rec.f>G.fl)marks.push([S.rec.f,"DITT REKORD","#ffe27a"]);
    if(LB.rows&&!LB.off)for(const r of LB.rows){if(m&&r.id===m.id)continue;if(r.f>G.fl)marks.push([r.f,nm(r.id).split(" ")[0]+" · "+r.f,"#ffffff"]);}
    marks.sort((a,b)=>a[0]-b[0]);let lastY=1e9;x.font="800 11px sans-serif";x.textAlign="right";
    for(const mk of marks.slice(0,4)){const yy=Y(mk[0]*BH);if(yy<-ty+70||yy>10||lastY-yy<16)continue;lastY=yy;x.globalAlpha=.8;x.strokeStyle=mk[2];x.lineWidth=1.5;x.setLineDash([7,6]);x.beginPath();x.moveTo(-190,yy);x.lineTo(190,yy);x.stroke();x.setLineDash([]);
      x.fillStyle="#3a2416";x.fillText(mk[1],189,yy-4);x.fillStyle=mk[2];x.fillText(mk[1],188,yy-5);}
    x.globalAlpha=1;x.textAlign="left";}
  // tornet
  const col=G.col&&!G.col.brk?G.col:null,P=col?colPivot(G):null,i0=Math.max(0,Math.floor((G.cam-(LH-ty))/BH)-1);
  for(let i=i0;i<G.n;i++){const b=G.bl[i],d=disp(G,i),rot=i?Math.atan((d-disp(G,i-1))/BH):0,px=b.x+d,py=Y((i+.5)*BH);
    x.save();if(col&&i>col.k){x.translate(P.x,Y(P.y));x.rotate(col.dir*col.th);x.translate(px-P.x,py-Y(P.y));}else x.translate(px,py);
    if(rot)x.rotate(rot);x.drawImage(spr(b.i),-W/2,-BH/2,W,BH);x.restore();}
  for(const d of G.deb){const py=Y(d.y);if(py>LH-ty+80||py<-ty-120)continue;x.save();x.translate(d.x,py);x.rotate(-d.rot);x.drawImage(spr(d.i),-W/2,-BH/2,W,BH);x.restore();}
  // repet + blocket som hänger / faller
  const hp=hangPos(G),pvx=0,pvy=Y(G.cam+HC+R);
  if(!G.over||G.hang){const hx=hp.x,hy=Y(hp.y);x.strokeStyle="#5a4028";x.lineWidth=3;x.beginPath();x.moveTo(pvx,pvy);const ex=hx-Math.sin(hp.a)*(BH/2+14),ey=hy-Math.cos(hp.a)*(BH/2+14);x.lineTo(ex,ey);x.stroke();
    x.fillStyle="#8d5c34";x.beginPath();x.arc(ex,ey,4.5,0,7);x.fill();
    if(G.hang){const age=Math.min(1,(S.hangAt?now-S.hangAt:999)/160);x.save();x.translate(hx,hy);x.rotate(-hp.a);x.strokeStyle="#5a4028";x.lineWidth=2;x.beginPath();x.moveTo(0,-BH/2-14);x.lineTo(-W/2+8,-BH/2);x.moveTo(0,-BH/2-14);x.lineTo(W/2-8,-BH/2);x.stroke();
      x.globalAlpha=age;x.scale(.7+.3*age,.7+.3*age);x.drawImage(spr(G.n),-W/2,-BH/2,W,BH);x.restore();}}
  if(G.fall){const f=G.fall;x.save();x.translate(f.x,Y(f.y));x.rotate(-f.rot);x.drawImage(spr(f.i),-W/2,-BH/2,W,BH);x.restore();}
  for(const p of S.pt){x.globalAlpha=Math.max(0,Math.min(1,p.l*2.2));x.fillStyle=p.c;x.beginPath();x.arc(p.x,Y(p.y),p.r,0,7);x.fill();}
  x.globalAlpha=1;x.restore();}
function loop(now){S.raf=0;if(!el||!el.classList.contains("on"))return;S.raf=requestAnimationFrame(loop);const G=S.G;if(!G)return;
  let dt=S.last?Math.min(.1,(now-S.last)/1000):0;S.last=now;
  if(S.mode==="pause")dt=0;
  S.acc+=dt;const H=1/120;while(S.acc>=H){S.acc-=H;
    if(S.mode==="title"||S.mode==="over0"){if(S.mode==="title"){if(G.hang&&S.demoAim==null)S.demoAim=(Math.random()-.5)*W*(.18+Math.min(.5,G.n*.03));if(botWant(G,S.demoAim)){drop(G);S.demoAim=null;}if(!G.hang&&!G.fall)S.demoAim=null;}}
    step(G,H);}
  for(let i=S.pt.length-1;i>=0;i--){const p=S.pt[i];p.l-=dt;p.vy-=520*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.l<=0)S.pt.splice(i,1);}
  const had=G.hang;events(G,S.mode!=="play"&&S.mode!=="over0");if(G.hang&&!S.hadHang)S.hangAt=now;S.hadHang=G.hang;
  if(S.mode==="play"||S.mode==="over0")hud();
  if(S.mode==="title"&&G.over&&(!G.col||G.col.brk)&&now>(S.demoEnd||(S.demoEnd=now+1900))){S.G=newGame();S.demoEnd=0;S.demoAim=null;S.cx=0;}
  if(S.mode==="play"&&G.over){S.mode="over0";}
  if(S.waitCol&&G.col&&G.col.brk){S.waitCol=0;S.overAt=now+1500;} // hela raset klart → resultatet strax efter
  if(S.mode==="over0"&&S.overAt&&now>=S.overAt){S.overAt=0;finish();}
  draw(now);}
const VS=[["1 Mos 11:1–4","Hela jorden hade samma språk. På slätten i Shinar sa människorna: ”Kom, vi bygger en stad och ett torn som når ända upp till himlen!”"],
 ["1 Mos 11:3","De brände tegel och använde det som sten, och jordbeck fick bli murbruk."],
 ["1 Mos 11:4–8","De ville göra sitt namn stort. Men Herren förbistrade deras språk så att de inte förstod varandra – och bygget stannade av."],
 ["1 Mos 11:9","Staden fick namnet Babel, för där förbistrade Herren hela jordens språk och spred människorna över jorden."]];
function vsBox(){const v=VS[Math.floor(Math.random()*VS.length)];let url="https://www.bible.com/bible/1223/GEN.11.SFB15";try{if(typeof YV_VERSION!=="undefined")url="https://www.bible.com/bible/"+YV_VERSION+"/GEN.11.SFB15";}catch(e){}
  return "<div class='tnVs'><b>📖 BERÄTTELSEN · "+v[0]+"</b>"+hE(v[1])+"<br><a href='"+url+"' target='_blank' rel='noopener'>Läs 1 Mosebok 11 i Bibeln →</a></div>";}
function ov(html,clr){const o=$$("tnOv");o.innerHTML=html;o.className=(clr?"clr ":"")+"on";o.scrollTop=0;el.classList.add("ovl");}
function ovOff(){$$("tnOv").className="";el.classList.remove("ovl");}
function title(){S.mode="title";S.G=newGame();S.demoAim=null;S.demoEnd=0;S.overAt=0;S.waitCol=0;S.cx=0;S.pt=[];S.hl=S.hp=null;const rc=st.get(REC);$$("tnLean").classList.remove("on");$$("tnHint").classList.remove("on");
  ov("<div class='tnLogo'><small>VERSJAKTEN</small>BABELS TORN</div><div class='tnTx'>Stapla våning på våning – hur högt kan du bygga innan allt välter?</div>"+
    "<button class='tnBig' id='tnGo'>▶ BYGG</button>"+(rc?"<div class='tnTx'>Ditt rekord: <b>"+rc.f+" våningar</b></div>":"")+
    "<div class='tnHow'><b>👆 Tryck</b> för att släppa blocket.<br><b>Rakt</b> = stadigt. <b>Snett</b> = tornet lutar.<br>Lutar det för mycket <b>välter allt</b>!<br>Tre missar och teglet är slut. <b>5 perfekta i rad</b> ger ett tegel tillbaka.</div>"+
    "<div class='tnLbBox' data-max='8'>"+lbHtml(8)+"</div>",1);
  $$("tnGo").onclick=()=>{snd("ui");start();};lbLoad();}
function start(){S.G=newGame();S.mode="play";S.acc=0;S.last=0;S.pt=[];S.overAt=0;S.waitCol=0;S.cx=0;S.rec=st.get(REC);S.recHit=0;S.hl=S.hp=null;S.hangAt=0;S.hadHang=0;ovOff();$$("tnN").textContent="0";
  $$("tnHint").classList.toggle("on",(st.get("vjb_torn_n")||0)<3);st.set("vjb_torn_n",(st.get("vjb_torn_n")||0)+1);hud();try{ac()&&AC.state==="suspended"&&AC.resume();}catch(e){}}
function pause(on){if(on){if(S.mode!=="play")return;S.mode="pause";ov("<div class='tnLogo' style='font-size:38px'>PAUS</div><div class='tnTx'>"+S.G.fl+" våningar hittills</div><button class='tnBig' id='tnRe'>▶ FORTSÄTT</button><button class='tnBig gr' id='tnQu'>Avsluta – räkna resultatet</button>");
    $$("tnRe").onclick=()=>pause(0);$$("tnQu").onclick=()=>{S.mode="over0";S.G.over={why:"slut",t:S.G.t};finish();};}
  else{S.mode="play";S.last=0;ovOff();}}
function finish(){const G=S.G,f=G.fl,p=G.pts,old=st.get(REC),rec=f>0&&(!old||f>old.f||(f===old.f&&p>old.p));S.mode="over";if(rec)st.set(REC,{f,p,t:Date.now()});const best=rec?{f,p}:old;
  ov("<div class='tnLogo' style='font-size:30px'>"+(G.over.why==="valte"?"TORNET VÄLTE!":"BYGGET STANNADE")+"</div><div class='tnRes'>"+f+"<small>"+(f===1?"våning":"våningar")+"</small></div>"+
    "<div class='tnTx'>⭐ "+p+" p"+(G.perf?" · "+G.perf+" perfekta":"")+(G.maxS>1?" · bästa svit ×"+G.maxS:"")+"</div>"+
    (rec&&old?"<div class='tnNew'>🏆 Nytt rekord!</div>":best&&!rec?"<div class='tnTx'>Ditt rekord: <b>"+best.f+" våningar</b></div>":"")+
    "<button class='tnBig' id='tnAg'>↻ BYGG IGEN</button><div class='tnRow'><button class='tnBig gr' id='tnSh'>📤 Utmana en vän</button><button class='tnBig gr' id='tnMe'>Till menyn</button></div>"+
    "<div class='tnLbBox' data-max='8'>"+lbHtml(8)+"</div>"+vsBox());
  $$("tnAg").onclick=()=>{snd("ui");start();};$$("tnMe").onclick=()=>{snd("ui");title();};
  $$("tnSh").onclick=()=>{const b=st.get(REC)||{f},txt="🧱 Jag byggde "+f+" våningar i Babels torn"+(b.f>f?" (rekord "+b.f+")":"")+" i Versjakten – kan du bygga högre? "+url();try{if(typeof shareText==="function"){shareText(txt);return;}}catch(e){}try{navigator.clipboard.writeText(txt);}catch(e){}};
  if(f>0)lbSend(f,p);else lbLoad();}
function url(){try{if(typeof g8Url==="function")return g8Url("?torn");}catch(e){}return location.origin+location.pathname+"?torn";}
function open(){build();el.classList.add("on");document.body.classList.add("drawing");fit();title();S.last=0;if(!S.raf)S.raf=requestAnimationFrame(loop);}
function close(){if(!el)return;el.classList.remove("on");document.body.classList.remove("drawing");S.mode="title";S.G=null;ovOff();}
window.tornOpen=open;window.TORN={L,NAME,get S(){return S;},LB,start,title,finish,pause,tap,snd,lbLoad,close};
})();
