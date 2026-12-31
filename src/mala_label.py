import asyncio,json
from playwright.async_api import async_playwright
# Räknar ut var siffran får plats i varje fält (största inskrivna cirkeln bland de synliga pixlarna) och hur stor den får vara: scenes.json → big.json.
# Bilder med "multi":1 (Babels torn): en siffra i VARJE synlig del av ett fält (inte bara den största), fler siffror i stora fält och dubbel upplösning.
# De äldre bilderna räknas precis som förut (samma siffror som innan). Skriver ut fält som är för små (r < 2,9) och fält som är helt dolda (får inte finnas).
S=json.load(open('scenes.json'))
JS="""
async(P)=>{const K=P.multi?2:1,N=320*K,PX=3/K*1;
 document.body.innerHTML="<svg id='s' viewBox='0 0 320 320' width='960' height='960' style='position:absolute;left:0;top:0' stroke='#3a3a3a' stroke-width='3'>"+P.r.map((r,i)=>"<g data-i='"+i+"' fill='#fff'>"+r[1]+"</g>").join("")+"</svg>";
 const own=new Int16Array(N*N).fill(-1);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const e=document.elementFromPoint((x+.5)*PX,(y+.5)*PX),g=e&&e.closest&&e.closest('[data-i]');own[y*N+x]=g?+g.dataset.i:-1;}
 const d=new Float32Array(N*N).fill(1e9);
 const diff=(a,b)=>own[a]!==own[b];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;if(x==0||y==0||x==N-1||y==N-1)d[i]=1;else if(diff(i,i-1)||diff(i,i+1)||diff(i,i-N)||diff(i,i+N))d[i]=1;}
 for(let y=1;y<N;y++)for(let x=1;x<N-1;x++){const i=y*N+x;d[i]=Math.min(d[i],d[i-1]+1,d[i-N]+1,d[i-N-1]+1.414,d[i-N+1]+1.414);}
 for(let y=N-2;y>=0;y--)for(let x=N-2;x>0;x--){const i=y*N+x;d[i]=Math.min(d[i],d[i+1]+1,d[i+N]+1,d[i+N+1]+1.414,d[i+N-1]+1.414);}
 if(!P.multi){const out=P.r.map(()=>({a:0,r:0,x:0,y:0}));
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const o=own[y*N+x];if(o<0)continue;const R=out[o];R.a++;if(d[y*N+x]>R.r){R.r=d[y*N+x];R.x=x;R.y=y;}}
  return out.map(o=>[o]);}
 // sammanhängande delar per fält
 const comp=new Int32Array(N*N).fill(-1),cs=[],st=new Int32Array(N*N);
 for(let s0=0;s0<N*N;s0++){if(comp[s0]>=0||own[s0]<0)continue;const o=own[s0],c={o,a:0,r:0,x:0,y:0,px:[]},id=cs.length;cs.push(c);let n=0;st[n++]=s0;comp[s0]=id;
  while(n){const i=st[--n],x=i%N,y=(i-x)/N;c.a++;c.px.push(i);if(d[i]>c.r){c.r=d[i];c.x=x;c.y=y;}
   if(x>0&&comp[i-1]<0&&own[i-1]===o){comp[i-1]=id;st[n++]=i-1;}if(x<N-1&&comp[i+1]<0&&own[i+1]===o){comp[i+1]=id;st[n++]=i+1;}
   if(y>0&&comp[i-N]<0&&own[i-N]===o){comp[i-N]=id;st[n++]=i-N;}if(y<N-1&&comp[i+N]<0&&own[i+N]===o){comp[i+N]=id;st[n++]=i+N;}}}
 const out=P.r.map(()=>[]);
 cs.forEach(c=>{const L={a:c.a/K/K,r:c.r/K,x:c.x/K,y:c.y/K};out[c.o].push(L);
  // stora delar: fler siffror, långt ifrån varandra
  if(L.a>1500){const got=[[c.x,c.y]];for(let k=0;k<3;k++){let best=-1,bi=-1;for(const i of c.px){if(d[i]<5.5*K)continue;const x=i%N,y=(i-x)/N;let m=1e9;for(const g of got)m=Math.min(m,Math.hypot(x-g[0],y-g[1]));
      if(m<80*K)continue;const sc=Math.min(d[i],9*K)*1000+m;if(sc>best){best=sc;bi=i;}}
    if(bi<0)break;const x=bi%N,y=(bi-x)/N;got.push([x,y]);out[c.o].push({a:0,r:d[bi]/K,x:x/K,y:y/K,extra:1});}}});
 out.forEach(a=>a.sort((p,q)=>q.r-p.r));
 return out;}
"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':1000,'height':1000}); await pg.goto('about:blank')
        res=[]
        for P in S:
            L=await pg.evaluate(JS,P); multi=P.pop('multi',0)
            hid=[i for i,l in enumerate(L) if not l or l[0]['a']==0 and not l[0].get('extra')]
            bad=[(i,l[0]) for i,l in enumerate(L) if l and l[0]['r']<2.9]
            print(P['id'],len(L),'fält, min r',round(min(l[0]['r'] for l in L if l),2),'| helt dolda:',hid,'| små:',[(i,P['r'][i][0],round(l['r'],2),round(l['x']),round(l['y'])) for i,l in bad])
            orphan=[];nl=0
            for i,(r,ls) in enumerate(zip(P['r'],L)):
                lab=[]
                for k,l in enumerate(ls):
                    if k and l['r']<3.0:
                        if l['a']>6: orphan.append((i,r[0],round(l['a']),round(l['r'],1),round(l['x']),round(l['y'])))
                        continue
                    fs=max(4.5,min(13,round(l['r']*1.25,1)))
                    lab.append([round(l['x']+(.25 if multi else .5),1),round(l['y']+(.25 if multi else .5)+fs*.36,1),fs])
                nl+=len(lab); r.append(lab)
            if multi: print('  siffror:',nl,'| delar utan siffra (fält, färg, yta, r, x, y):',orphan)
            P['lvl']=3; res.append(P)
        json.dump(res,open('big.json','w'),ensure_ascii=False,separators=(',',':'))
        await b.close()
asyncio.run(main())
