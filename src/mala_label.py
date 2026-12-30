import asyncio,json
from playwright.async_api import async_playwright
S=json.load(open('scenes.json'))
JS="""
async(P)=>{document.body.innerHTML="<svg id='s' viewBox='0 0 320 320' width='960' height='960' style='position:absolute;left:0;top:0' stroke='#3a3a3a' stroke-width='3'>"+P.r.map((r,i)=>"<g data-i='"+i+"' fill='#fff'>"+r[1]+"</g>").join("")+"</svg>";
 const N=320,own=new Int16Array(N*N).fill(-1);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const e=document.elementFromPoint((x+.5)*3,(y+.5)*3),g=e&&e.closest&&e.closest('[data-i]');own[y*N+x]=g?+g.dataset.i:-1;}
 // avstånd till närmaste annan region (chamfer), per pixel
 const d=new Float32Array(N*N).fill(1e9);
 const diff=(a,b)=>own[a]!==own[b];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;if(x==0||y==0||x==N-1||y==N-1)d[i]=1;else if(diff(i,i-1)||diff(i,i+1)||diff(i,i-N)||diff(i,i+N))d[i]=1;}
 for(let y=1;y<N;y++)for(let x=1;x<N-1;x++){const i=y*N+x;d[i]=Math.min(d[i],d[i-1]+1,d[i-N]+1,d[i-N-1]+1.414,d[i-N+1]+1.414);}
 for(let y=N-2;y>=0;y--)for(let x=N-2;x>0;x--){const i=y*N+x;d[i]=Math.min(d[i],d[i+1]+1,d[i+N]+1,d[i+N+1]+1.414,d[i+N-1]+1.414);}
 const out=P.r.map(()=>({a:0,r:0,x:0,y:0}));
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const o=own[y*N+x];if(o<0)continue;const R=out[o];R.a++;if(d[y*N+x]>R.r){R.r=d[y*N+x];R.x=x;R.y=y;}}
 return out;}
"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':1000,'height':1000}); await pg.goto('about:blank')
        res=[]
        for P in S:
            L=await pg.evaluate(JS,P); bad=[(i,l) for i,l in enumerate(L) if l['r']<2.9]
            print(P['id'],len(L),'min r',min(l['r'] for l in L),'små:',[(i,round(l['r'],1),P['r'][i][1][:40]) for i,l in bad])
            for r,l in zip(P['r'],L):
                fs=max(4.5,min(13,round(l['r']*1.25,1)))
                r.append([[round(l['x']+.5,1),round(l['y']+.5+fs*.36,1),fs]])
            P['lvl']=3; res.append(P)
        json.dump(res,open('big.json','w'),ensure_ascii=False,separators=(',',':'))
        await b.close()
asyncio.run(main())
