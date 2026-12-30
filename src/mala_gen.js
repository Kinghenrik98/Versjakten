// Genererar tre svårare Måla-bilder (lvl 3). Körs: node gen.js > scenes.json ; etiketterna räknas sedan ut i headless Chrome (label.py)
const f=n=>Math.round(n*10)/10;
const pt=(cx,cy,r,a)=>[f(cx+r*Math.cos(a)),f(cy+r*Math.sin(a))];
function sector(cx,cy,r0,r1,a0,a1){const A=pt(cx,cy,r1,a0),B=pt(cx,cy,r1,a1),C=pt(cx,cy,r0,a1),D=pt(cx,cy,r0,a0),lg=(a1-a0)>Math.PI?1:0;
  return "<path d='M"+A+"A"+r1+" "+r1+" 0 "+lg+" 1 "+B+"L"+C+(r0>0?"A"+r0+" "+r0+" 0 "+lg+" 0 "+D:"")+"Z'/>";}
const rect=(x,y,w,h,rx)=>"<rect x='"+f(x)+"' y='"+f(y)+"' width='"+f(w)+"' height='"+f(h)+"'"+(rx?" rx='"+rx+"'":"")+"/>";
const circ=(x,y,r)=>"<circle cx='"+f(x)+"' cy='"+f(y)+"' r='"+f(r)+"'/>";
const ell=(x,y,rx,ry,rot)=>"<ellipse cx='"+f(x)+"' cy='"+f(y)+"' rx='"+f(rx)+"' ry='"+f(ry)+"'"+(rot?" transform='rotate("+rot+" "+f(x)+" "+f(y)+")'":"")+"/>";
const poly=p=>"<path d='M"+p.map(q=>f(q[0])+" "+f(q[1])).join("L")+"Z'/>";
const TAU=Math.PI*2;
// ---------- 1. Kyrkfönstret ----------
function fonster(){const r=[],C=160;
  r.push([1,rect(0,0,320,320)]);
  for(let i=0;i<24;i++)r.push([i%2?3:2,sector(C,C,128,150,i*TAU/24-Math.PI/2,(i+1)*TAU/24-Math.PI/2)]);
  for(let i=0;i<12;i++)r.push([i%2?5:4,sector(C,C,98,124,i*TAU/12-Math.PI/2,(i+1)*TAU/12-Math.PI/2)]);
  for(let i=0;i<12;i++)r.push([i%2?7:6,sector(C,C,66,94,(i+.5)*TAU/12-Math.PI/2,(i+1.5)*TAU/12-Math.PI/2)]);
  for(let i=0;i<12;i++){const a=(i+.5)*TAU/12-Math.PI/2+TAU/24,p=pt(C,C,80,a);r.push([i%2?4:5,circ(p[0],p[1],7.5)]);}
  for(let i=0;i<8;i++)r.push([i%2?2:3,sector(C,C,40,62,i*TAU/8-Math.PI/2,(i+1)*TAU/8-Math.PI/2)]);
  r.push([8,circ(C,C,36)]);
  r.push([5,rect(C-7,C-28,14,56,2)]);r.push([5,rect(C-21,C-15,42,13,2)]);
  [[26,26],[294,26],[26,294],[294,294]].forEach((p,i)=>{r.push([i%2?6:7,circ(p[0],p[1],19)]);r.push([5,circ(p[0],p[1],8)]);});
  return {id:"fonster",e:"⛪",n:"Kyrkfönstret",ref:[42,8,12],t:"Jesus sa: Jag är världens ljus. Den som följer mig ska inte vandra i mörkret.",
    pal:[["#8d8f98","grå"],["#2f4fb0","blå"],["#7b4bb8","lila"],["#d9433d","röd"],["#f2c230","guld"],["#3fa35b","grön"],["#7fc8ee","ljusblå"],["#fbf6e6","vit"]],r};}
// ---------- 2. Betlehem om natten ----------
function betlehem(){const r=[];
  // himmel i band
  [[0,60,1],[60,50,2],[110,50,1],[160,50,2]].forEach(b=>r.push([b[2],rect(0,b[0],320,b[1]+1)]));
  // stjärnan: 8 strålar + mitt
  const sx=214,sy=58;for(let i=0;i<8;i++){const a=i*TAU/8-Math.PI/2,L=i%2?26:46;r.push([i%2?4:3,poly([pt(sx,sy,9,a-.42),pt(sx,sy,L,a),pt(sx,sy,9,a+.42)])]);}
  r.push([4,circ(sx,sy,11)]);
  // måne (skära) + småstjärnor
  r.push([4,"<path d='M52 26A24 24 0 1 0 76 62A19 19 0 1 1 52 26Z'/>"]);
  [[22,92],[104,30],[136,72],[96,118],[160,22],[286,28],[300,96],[258,128],[34,150],[150,140]].forEach(p=>r.push([3,poly([[p[0],p[1]-7],[p[0]+5,p[1]],[p[0],p[1]+7],[p[0]-5,p[1]]])]));
  // kullar
  r.push([5,"<path d='M0 214Q70 170 150 204Q230 176 320 210V320H0Z'/>"]);
  r.push([6,"<path d='M0 250Q90 222 180 246Q250 232 320 252V320H0Z'/>"]);
  // väg
  r.push([7,"<path d='M132 320Q150 280 148 252L170 250Q176 284 198 320Z'/>"]);
  // hus: [x, marknivå, bredd, höjd, tak: 0 platt 1 kupol, färg]
  const H=[[8,246,40,44,1,8],[52,238,34,50,0,7],[92,244,30,38,1,8],[196,242,34,46,1,7],[234,236,38,54,0,8],[276,246,38,40,1,7]];
  H.forEach((h,k)=>{const [x,g,w,hh,roof,col]=h,y=g-hh;
    if(roof)r.push([9,"<path d='M"+f(x+4)+" "+y+"A"+f(w/2-4)+" "+f(w/2-4)+" 0 0 1 "+f(x+w-4)+" "+y+"Z'/>"]);else r.push([9,rect(x-2,y-7,w+4,8)]);
    r.push([col,rect(x,y,w,hh)]);
    r.push([10,"<path d='M"+f(x+w/2-6)+" "+g+"V"+f(g-16)+"A6 6 0 0 1 "+f(x+w/2+6)+" "+f(g-16)+"V"+g+"Z'/>"]);
    r.push([4,rect(x+5,y+7,9,10,1)]);r.push([4,rect(x+w-14,y+7,9,10,1)]);});
  // stallet i mitten
  r.push([10,poly([[122,212],[160,188],[198,212]])]);r.push([7,rect(128,212,64,38)]);r.push([3,rect(146,222,28,28,2)]);r.push([4,circ(160,236,7)]);
  // palmer
  [[16,319],[304,319]].forEach((p,k)=>{r.push([10,poly([[p[0]-4,p[1]],[p[0]-2,p[1]-44],[p[0]+3,p[1]-44],[p[0]+5,p[1]]])]);
    [-150,-110,-70,-30,-180,0].forEach((d,i)=>{const a=d*Math.PI/180,c=pt(p[0],p[1]-46,15,a);r.push([i%2?11:12,ell(c[0],c[1],16,5.5,d)]);});});
  // får på kullen
  [[78,290],[104,300],[232,294],[258,304]].forEach(p=>{r.push([13,ell(p[0],p[1],11,7.5)]);r.push([10,circ(p[0]+11,p[1]-3,4.5)]);});
  return {id:"betlehem",e:"🌟",n:"Betlehem om natten",ref:[32,5,2],t:"Från lilla Betlehem skulle han komma som ska vara herde för Guds folk.",
    pal:[["#22306e","mörkblå"],["#35489a","blå"],["#ffd84a","gul"],["#fff2b0","ljusgul"],["#5c8a52","grön"],["#7fa860","ljusgrön"],["#d9b98a","sand"],["#eed9b4","ljus sand"],["#b5533c","tegel"],["#7a4e2d","brun"],["#2f7d3f","mörkgrön"],["#58a34d","palmgrön"],["#f4f1ea","vit"]],r};}
// ---------- 3. Skapelsen ----------
function skapelsen(){const r=[];
  [[0,50,1],[50,45,2],[95,45,1]].forEach(b=>r.push([b[2],rect(0,b[0],320,b[1]+1)]));
  // sol + strålar
  const sx=66,sy=58;for(let i=0;i<12;i++){const a=i*TAU/12;r.push([i%2?4:3,poly([pt(sx,sy,24,a-.2),pt(sx,sy,i%2?40:50,a),pt(sx,sy,24,a+.2)])]);}
  r.push([3,circ(sx,sy,22)]);r.push([4,circ(sx,sy,11)]);
  // moln
  [[170,34],[258,62]].forEach(p=>{r.push([5,circ(p[0]-17,p[1]+4,12)]);r.push([5,circ(p[0],p[1]-3,16)]);r.push([5,circ(p[0]+18,p[1]+4,12)]);});
  // fåglar
  [[120,88],[128,22]].forEach(p=>{r.push([13,ell(p[0],p[1],10,5)]);r.push([4,poly([[p[0]-4,p[1]-3],[p[0]+2,p[1]-15],[p[0]+7,p[1]-3]])]);});
  // berg + snö
  [[150,138,56,62],[222,138,70,84],[292,138,52,56]].forEach((m,k)=>{const [x,b,w,h]=m;r.push([k%2?7:6,poly([[x-w,b+4],[x,b-h],[x+w,b+4]])]);
    r.push([5,poly([[x-w*.3,b-h*.7],[x,b-h],[x+w*.3,b-h*.7],[x+w*.12,b-h*.6],[x,b-h*.7],[x-w*.12,b-h*.6]])]);});
  // kullar
  r.push([8,"<path d='M0 150Q60 118 130 142Q210 124 320 140V330H0Z'/>"]);
  r.push([9,"<path d='M0 186Q80 160 170 184Q250 170 320 188V330H0Z'/>"]);
  // sjö med vågband + fiskar
  r.push([2,"<path d='M150 236Q230 214 320 232V330H110Q120 262 150 236Z'/>"]);
  r.push([1,"<path d='M132 270Q220 252 320 266V330H112Q118 290 132 270Z'/>"]);
  [[226,250,1],[280,290,-1],[176,296,1]].forEach((p,k)=>{const [x,y,d]=p;r.push([k%2?4:10,ell(x,y,14,7)]);r.push([k%2?10:4,poly([[x-d*12,y],[x-d*24,y-8],[x-d*24,y+8]])]);});
  // träd
  [[34,236,1],[96,214,0],[20,170,0]].forEach((t,k)=>{const [x,y,big]=t,s=big?1.25:1;r.push([11,rect(x-4*s,y-30*s,8*s,34*s)]);
    r.push([12,circ(x-12*s,y-36*s,13*s)]);r.push([8,circ(x+12*s,y-36*s,13*s)]);r.push([12,circ(x,y-52*s,14*s)]);
    r.push([10,circ(x-6*s,y-38*s,4.2*s)]);r.push([10,circ(x+8*s,y-46*s,4.2*s)]);});
  // blommor
  [[58,290],[92,296],[30,298],[72,262],[112,250],[136,206]].forEach((p,k)=>{r.push([12,rect(p[0]-3,p[1],6,17)]);
    for(let i=0;i<5;i++){const c=pt(p[0],p[1],7.5,i*TAU/5-Math.PI/2);r.push([[10,13,4][k%3],circ(c[0],c[1],5.4)]);}
    r.push([3,circ(p[0],p[1],4.4)]);});
  return {id:"skapelsen",e:"🌍",n:"Skapelsen",ref:[0,1,31],t:"Gud såg på allt som han hade gjort, och det var mycket gott.",
    pal:[["#8fd0f4","ljusblå"],["#5aaee6","blå"],["#ffd23f","gul"],["#f79a2e","orange"],["#ffffff","vit"],["#8a8fa3","grå"],["#a9adbd","ljusgrå"],["#6fbf5c","ljusgrön"],["#4f9c4a","grön"],["#e8534a","röd"],["#8b5a34","brun"],["#2f7d3f","mörkgrön"],["#b46fd0","lila"]],r};}
// ---------- 4. Under havet (extra svår, 20 färger) ----------
function havet(){const r=[],P=(c,s)=>r.push([c,s]);
  // vatten i vågiga band
  P(1,rect(0,0,320,320));
  P(2,"<path d='M0 48Q40 38 80 48T160 48T240 48T320 48V320H0Z'/>");
  P(3,"<path d='M0 118Q40 108 80 118T160 118T240 118T320 118V320H0Z'/>");
  P(4,"<path d='M0 190Q40 180 80 190T160 190T240 190T320 190V320H0Z'/>");
  // sol vid ytan
  for(let i=0;i<7;i++){const a=(i+.5)*Math.PI/7;P(i%2?6:5,sector(276,0,22,40,a-Math.PI/14,a+Math.PI/14));}
  P(5,"<path d='M254 0A22 22 0 0 0 298 0Z'/>");
  // båt
  P(16,"<path d='M22 34H96L84 54H36Z'/>");P(7,rect(26,30,66,7));P(17,poly([[56,3],[56,28],[30,28]]));P(8,poly([[61,3],[61,28],[86,28]]));P(16,rect(56,2,5,30));
  // val
  P(12,"<path d='M112 84Q118 56 158 58Q196 60 210 84Q216 88 226 76L238 66Q240 82 228 92Q214 108 180 108Q122 110 112 84Z'/>");
  P(17,"<path d='M114 88Q140 98 176 96Q170 108 150 108Q122 106 114 88Z'/>");
  P(13,"<path d='M160 92Q176 98 180 114Q162 114 154 100Z'/>");P(18,circ(130,80,4));
  P(1,"<path d='M150 57Q140 46 146 38Q153 40 154 47Q157 40 164 38Q168 48 157 57Z'/>");
  // berg i bakgrunden
  P(19,"<path d='M0 214Q26 176 54 204Q72 188 92 222V290H0Z'/>");P(12,"<path d='M226 236Q246 190 274 212Q300 182 320 206V290H226Z'/>");
  // havsbotten
  P(14,"<path d='M0 262Q60 238 130 258Q220 236 320 260V320H0Z'/>");P(15,"<path d='M0 292Q80 274 160 290Q240 274 320 290V320H0Z'/>");
  // tång
  const kelp=(x,b,n,c1,c2)=>{for(let i=0;i<n;i++)P(i%2?c1:c2,ell(x+(i%2?6:-6),b-i*12,10,5.4,i%2?-35:35));};
  kelp(12,270,8,10,11);kelp(306,268,9,11,10);kelp(206,262,5,10,11);
  // koraller
  const coral=(x,b,c,d)=>{[[-13,-20,-28],[13,-22,28],[0,-32,0]].forEach(q=>P(c,ell(x+q[0],b+q[1],6,15,q[2])));P(c,rect(x-6,b-16,12,20,4));[[-19,-32],[19,-34],[0,-45]].forEach(q=>P(d,circ(x+q[0],b+q[1],5.6)));};
  coral(38,268,7,8);coral(268,262,20,9);
  // rörkorall
  [[80,16],[99,20],[118,15]].forEach((q,i)=>{P(i%2?9:20,rect(q[0]-6,280-q[1],12,q[1]+4,3));P(18,ell(q[0],280-q[1],8.5,5));});
  // fiskar: x,y,skala,riktning,kropp,rand,fena
  [[50,96,1,1,6,17,7],[262,82,1,-1,5,12,6],[64,150,1.15,-1,7,17,5],[246,136,1.2,1,20,5,9],[286,150,.95,-1,8,17,20],[128,132,.95,1,10,5,11],[176,226,1,-1,6,13,7],[24,128,.85,1,9,17,8]].forEach(q=>{const [x,y,s,d,c,b,t]=q,X=v=>x+v*s*d,Y=v=>y+v*s;
    P(t,poly([[X(-14),Y(0)],[X(-29),Y(-12)],[X(-24),Y(0)],[X(-29),Y(12)]]));
    P(t,poly([[X(-9),Y(-8)],[X(-3),Y(-20)],[X(9),Y(-8)]]));
    P(c,ell(x,y,20*s,12*s));
    P(b,"<path d='M"+f(X(-6))+" "+f(Y(-11.3))+"Q"+f(X(-1))+" "+f(y)+" "+f(X(-6))+" "+f(Y(11.3))+"L"+f(X(2))+" "+f(Y(11.8))+"Q"+f(X(7))+" "+f(y)+" "+f(X(2))+" "+f(Y(-11.8))+"Z'/>");
    P(18,circ(X(12),Y(-2.5),3.6));});
  // sköldpadda
  [[-29,-17,35],[29,-17,-35],[-27,20,-35],[27,20,35]].forEach(q=>P(11,ell(160+q[0],166+q[1],13,6.5,q[2])));
  P(11,circ(160,132,9));P(10,circ(160,166,30));
  P(16,poly([0,1,2,3,4,5].map(i=>pt(160,166,10,i*TAU/6))));
  for(let i=0;i<6;i++)P(i%2?14:15,sector(160,166,12,22,i*TAU/6+.12,(i+1)*TAU/6-.12));
  // bläckfisk
  [[-26,18,50],[-15,25,20],[0,28,0],[15,25,-20],[26,18,-50]].forEach((q,i)=>P(i%2?8:9,ell(98+q[0],206+q[1],5.6,14,q[2])));
  P(9,"<path d='M76 214Q70 176 98 176Q126 176 120 214Q98 226 76 214Z'/>");
  P(17,circ(88,200,8.5));P(17,circ(108,200,8.5));P(18,circ(90.5,202,3.6));P(18,circ(105.5,202,3.6));P(8,circ(98,184,4.4));
  // manet
  [226,236,246].forEach((x,i)=>P(i%2?20:8,rect(x-4,188,8,26,4)));P(20,"<path d='M214 192A22 24 0 0 1 258 192Z'/>");P(17,circ(230,182,4.4));P(17,circ(243,182,4.4));
  // sjöstjärnor
  const star=(x,y,R,c,d)=>{for(let i=0;i<5;i++){const a=i*TAU/5-Math.PI/2;P(c,poly([pt(x,y,R*.42,a-.63),pt(x,y,R,a),pt(x,y,R*.42,a+.63)]));}P(d,circ(x,y,R*.42));};
  star(150,282,19,6,5);star(36,300,17,20,8);
  // skattkista
  P(16,rect(222,284,52,26,2));P(19,"<path d='M222 284Q222 266 248 266Q274 266 274 284Z'/>");P(5,rect(243,280,10,13,2));P(5,rect(227,284,7,26));P(5,rect(262,284,7,26));
  // snäckor
  [[92,300,8],[190,302,9],[300,300,20]].forEach(q=>{for(let i=0;i<5;i++)P(i%2?17:q[2],sector(q[0],q[1]+8,4,18,Math.PI+i*Math.PI/5,Math.PI+(i+1)*Math.PI/5));P(q[2],circ(q[0],q[1]+8,5));});
  // bubblor
  [[108,112,6],[196,128,6.5],[206,146,5],[18,178,6],[214,14,6],[290,112,6],[130,18,6],[140,234,6],[196,186,5.5],[284,184,6]].forEach(q=>P(17,circ(...q)));
  return {id:"havet",e:"🐠",n:"Under havet",ref:[18,104,25],t:"Havet är stort och vitt och fullt av liv – fler djur än någon kan räkna.",
    pal:[["#bfe9f7","isblå"],["#7cc9ea","ljusblå"],["#3f9fd6","blå"],["#1f6fae","havsblå"],["#ffd83d","gul"],["#f7932b","orange"],["#e4403a","röd"],["#f78fb3","rosa"],["#8e4fc0","lila"],["#7ccb4f","ljusgrön"],["#2f8a45","grön"],["#5b6fa8","blågrå"],["#2b3a6b","mörkblå"],["#f0d79a","sand"],["#d1a45c","mörk sand"],["#8a5a33","brun"],["#fffdf5","vit"],["#2a2a2e","svart"],["#7d7f8c","grå"],["#17a79a","turkos"]],r};}
console.log(JSON.stringify([fonster(),betlehem(),skapelsen(),havet()]));
