# Real in-game pictures for the menu: each game plays itself for a few seconds, then gets photographed.
import sys, io, json, base64, pathlib
from playwright.sync_api import sync_playwright
from PIL import Image
root=pathlib.Path(__file__).resolve().parent.parent; only=sys.argv[1:]
SEC={'sumo':1.6,'quickdraw':4,'tug':4,'beam':3.2,'trails':6,'riders':6,'snakes':7,'stars':3,'chess':14,'checkers':14,'reversi':16,'four':12,'ttt':3.5,'five':16,'hex':9,'dots':14,'morris':12,'nim':2,'cookie':2,'fox':6,'flood':9,'wallrace':6,'floors':14,'twist':12,'gobble':6,'alike':12,'minehunt':14,'treasure':5,'xonly':3,'joust':3,'mazerush':2,'cliff':2.2,'freeze':3,'tower':9,'knives':5,'pump':3,'numbers':5,'slide':3,'pipes':12,'sudoku':20,'picture':16,'merge':20,'group':3,'sorting':4,'hanoi':4,'knight':9,'queens':12,'crates':3,'blockfit':20,'pegs':5,'codebreak':28,'circle':2.6,'halves':2,'cups':3.4,'recall':1,'wordhunt':20,'wordguess':30,'scramble':3,'yacht':3.2,'ladders':1,'ludo':14,'dominoes':9,'klondike':1,'memory':8,'war':1.2,'seabattle':20,'eights':3,'hockey':4,'pool':9,'golf':.3,'bowling':.4,'shuffle':12,'darts':6,'archery':9,'penalties':1,'swarm':12,'bugs':5,'land':14,'paint':8,'potato':3,'bombtag':4,'tanks':4,'balloons':6,'sheep':5,'meteor':9,'hills':1.2,'liars':6,'gofish':6,'coins':3,'hill':3,'swarm':12,'moles':3,'konane':12,'icebreak':10,'mancala':3,'chain':16,'blob':12,'arrowq':10,'planks':8,'triangle':6,'viking':8,'pawnrush':9,'mega':14,'hoops':1.6,'rps':.4,'snap':5,'whoops':2.0,'wgoal':1.4,'wvolley':1.5,'wbox':1.6,'rooftop':2.6,'slope':7.5,'tunnel':2.9,'lanes3':3.4,'corner':5,'spikes':7,'climber':5,'swing':2.2,'hillride':3,'gates':1.1,'planets':30,'bricks':22,'bubbles':3,'helix':4,'rowdrop':13,'crumbs':9}
JS=r"""async([id,sec])=>{QUIET=true;AIT=.05;onMatchEnd=()=>{};for(const s of ['#home','#adbar','#pz'])document.querySelector(s).hidden=true;const q=BY[id];const N=q.k==='split'?Math.max(1,q.p[0]):q.p[1],s=range(4,i=>i<N?'b':'-');
 for(let tr=0;tr<12;tr++){startMatch(q,s,{lv:2,spd:1,rounds:3,o:cfgOf(q).o});M.cd=0;if(q.k==='split'){const p=M.P[0];M.hum=1;p.pan={...p.pan};}let f=0;while(!M.over&&f<sec*60){step(1/60);f++;if(f%300===0)await new Promise(r=>setTimeout(r,0))}if(!M.over)break}
 M.msgT=0;M.over=false;paused=true;render();render();const k=q.k;let x,y,z;if(k==='arena'){z=Math.min(M.W,M.H);x=M.ax+(M.W-z)/2;y=M.ay+(M.H-z)/2;if(q.side)y=M.ay+M.H-z}else if(k==='split'){const p=M.P[0],a=p.pan;z=Math.min(a.dw,a.dh)*a.s;x=a.cx-z/2;y=a.cy-(a.dh-a.HD)/2*a.s+(a.dh*a.s-z)/2}else if(k==='board'){z=392;x=4;y=M.ay+M.H/2-z/2}else{z=392;x=4;y=M.ay+(q.c==='spt'?-4:M.H/2-z/2)}
 return [OX+x*SC,OY+y*SC,z*SC]}"""
out=json.loads((root/'thumbs.json').read_text()) if (root/'thumbs.json').exists() and only else {}
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox']); pg=b.new_page(viewport={'width':393,'height':531},device_scale_factor=2); pg.on('pageerror',lambda e:print('ERR',str(e)[:200])); pg.goto((root/'dist/index.html').as_uri()); pg.wait_for_timeout(500)
    for i in pg.evaluate("GAMES.map(q=>q.id)"):
        if only and i not in only: continue
        x,y,z=pg.evaluate(JS,[i,SEC.get(i,5)]); im=Image.open(io.BytesIO(pg.screenshot(clip={'x':x,'y':max(0,y),'width':z,'height':z}))).convert('RGB').resize((216,216),Image.LANCZOS); f=io.BytesIO(); im.save(f,'WEBP',quality=60,method=6); out[i]='data:image/webp;base64,'+base64.b64encode(f.getvalue()).decode(); pg.evaluate('paused=false')
    b.close()
(root/'thumbs.json').write_text(json.dumps(out)); print(len(out),'thumbs',sum(map(len,out.values()))//1024,'KB')
ims=[Image.open(io.BytesIO(base64.b64decode(v.split(',')[1]))) for v in out.values()]; w=96; S=Image.new('RGB',(16*(w+4),(len(ims)+15)//16*(w+4)),'#F1EFFA')
for k,m in enumerate(ims): S.paste(m.resize((w,w),Image.LANCZOS),(k%16*(w+4),k//16*(w+4)))
S.save('/tmp/thumbs.png')
