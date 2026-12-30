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
console.log(JSON.stringify([fonster(),betlehem(),skapelsen()]));
