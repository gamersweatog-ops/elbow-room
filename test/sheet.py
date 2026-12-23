# Contact sheets: play each game for a while with bots (and seats as given), then photograph it.
import sys, io
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
args=[a for a in sys.argv[1:] if not a.startswith('-')]; opt=dict(a[1:].split('=') for a in sys.argv[1:] if a.startswith('-') and '=' in a)
hum=int(opt.get('hum',1)); n=int(opt.get('n',2)); sec=float(opt.get('sec',9)); cols=int(opt.get('cols',6)); out=opt.get('out','/tmp/sheet.png'); w=int(opt.get('w',232))
JS=r"""async([id,n,hum,sec])=>{QUIET=true;AIT=.05;onMatchEnd=()=>{};const q=BY[id];document.getElementById('home').hidden=true;document.getElementById('adbar').hidden=true;
 const N=clamp(n,q.p[0],q.p[1]),seats=range(4,i=>i<N?'b':'-');startMatch(q,seats,{lv:2,spd:1,rounds:3,o:cfgOf(q).o});QUIET=false;DB.set.snd=0;DB.set.hap=0;
 let f=0;while(!M.over&&f<sec*60){step(1/60);f++;if(f%200===0)await new Promise(r=>setTimeout(r,0))}
 // hand the first seats to people so the touch layout shows
 let h=0;M.P.forEach((p,i)=>{if(i<Math.min(hum,N)){p.bot=false;Object.defineProperty(p,'h',{value:h++,configurable:true});p.name=CN[p.c]}});M.hum=h;const sv={W:M.W,H:M.H};if(M.game.k==='split')panels();placePause();document.getElementById('pz').hidden=false;paused=true;render();render();return M.over}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox']); pg=b.new_page(viewport={'width':int(opt.get('vw',393)),'height':int(opt.get('vh',852))},device_scale_factor=1); pg.on('pageerror',lambda e:print('ERR',str(e)[:300])); pg.goto('file:///root/elbow/dist/index.html'); pg.wait_for_timeout(500)
    ids=[x for x in pg.evaluate("GAMES.map(q=>[q.id,q.c,q.k])") if not args or x[0] in args or x[1] in args]; shots=[]
    for i,_,_ in ids:
        pg.evaluate(JS,[i,n,hum,sec]); shots.append((i,Image.open(io.BytesIO(pg.screenshot())).convert('RGB'))); pg.evaluate("paused=false")
    b.close()
h=int(w*int(opt.get('vh',852))/int(opt.get('vw',393))); rows=(len(shots)+cols-1)//cols; S=Image.new('RGB',(cols*(w+8),rows*(h+22)),'#888'); d=ImageDraw.Draw(S)
for k,(i,im) in enumerate(shots):
    x=k%cols*(w+8)+4; y=k//cols*(h+22); d.text((x+4,y+4),i,fill='white'); S.paste(im.resize((w,h),Image.LANCZOS),(x,y+18))
S.save(out); print(out,S.size,len(shots))
