
import asyncio,json,re,os,sys
from playwright.async_api import async_playwright
BASE=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8765/'
R='/workspace/oge-physics-miniapp'
async def main():
    refs=[]; problems=[]
    for n in range(1,23):
        for t in json.load(open(f'{R}/data/l/{n}.json')):
            for f in ('html','sol'):
                for tag in re.findall(r'<img\b[^>]*>',t.get(f) or ''):
                    s=re.search(r'src="([^"]*)"',tag).group(1)
                    refs.append((t['id'],n,f,s))
                    p=s.split('?')[0].split('#')[0]
                    if re.match(r'^(https?:)?//|^/|^data:',s) or p.startswith('assets/') is False: problems.append(('nonlocal',t['id'],s))
                    fp=os.path.join(R,p)
                    if not os.path.isfile(fp) or os.path.getsize(fp)==0: problems.append(('missing',t['id'],s))
                    elif open(fp,'rb').read(2)==b'\x1f\x8b': problems.append(('gzipped',t['id'],s))
    uniq=sorted(set(x[3] for x in refs))
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        page=await b.new_page()
        errs=[]
        page.on('requestfailed',lambda r: errs.append(r.url))
        page.on('response',lambda r: errs.append((r.status,r.url)) if r.status>=400 and 'favicon' not in r.url else None)
        await page.goto(BASE); await page.wait_for_selector('.hero')
        res=await page.evaluate("""async (urls)=>{const out=[];for(const u of urls){const ok=await new Promise(res=>{const i=new Image();i.onload=()=>res(i.naturalWidth>0);i.onerror=()=>res(false);i.src=u});out.push([u,ok])}return out}""",uniq)
        bad=[u for u,ok in res if not ok]
        # render every task condition + solution in DOM and check decoded images
        dom=await page.evaluate("""async ()=>{const bad=[];let n=0;const box=document.createElement('div');box.style.cssText='position:absolute;left:0;top:0;width:380px';document.body.appendChild(box);
          for(let k=1;k<=22;k++){const arr=await (await fetch('data/l/'+k+'.json')).json();for(const t of arr){box.innerHTML=(t.html||'')+(t.sol||'');const ims=[...box.querySelectorAll('img')];ims.forEach(i=>{i.loading='eager'});await Promise.all(ims.map(i=>i.decode().catch(()=>{})));n+=ims.length;ims.forEach(i=>{if(!(i.complete&&i.naturalWidth>0))bad.push([t.id,i.getAttribute('src')])})}}
          box.remove();return {n,bad}}""")
        await b.close()
    print('img tags',len(refs),'unique files',len(uniq))
    print('static problems',len(problems),problems[:10])
    print('browser decode failures (unique)',len(bad),bad[:10])
    print('DOM rendered imgs',dom['n'],'broken',len(dom['bad']),dom['bad'][:10])
    print('network errors',len(errs),errs[:5])
asyncio.run(main())
