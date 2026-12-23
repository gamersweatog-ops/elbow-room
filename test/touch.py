# Real touch events (down, move, up) through the browser for every control type.
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox']); cx=b.new_context(viewport={'width':393,'height':852},has_touch=True,is_mobile=True); pg=cx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300])); pg.goto('file:///root/elbow/dist/index.html'); pg.wait_for_timeout(500); cd=cx.new_cdp_session(pg)
    ev=pg.evaluate
    def T(kind,pts): cd.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
    def start(g,seats="['h','b','-','-']",o='{}'):
        ev(f"(()=>{{M&&toHome();DB.set.ads=0;DB.seats={seats};play(BY['{g}'],{{...cfgOf(BY['{g}']),rounds:1,lv:0}});Object.assign(M.o,{o});M.cd=0;}})()"); pg.wait_for_timeout(60)
    def drag(a,b,n=8,ms=16,hold=0,up=True):
        T('touchStart',[a])
        for i in range(1,n+1): T('touchMove',[(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n)]); pg.wait_for_timeout(ms)
        pg.wait_for_timeout(hold); 
        if up: T('touchEnd',[])
    V=lambda e:ev(f"(()=>{{const [x,y]={e};return [OX+x*SC,OY+y*SC]}})()"); R=[]
    def ok(n,c,x=''): R.append((n,bool(c))); print(('ok  ' if c else 'FAIL'),n,x)
    # tap
    start('sumo'); v0=ev("hypot(M.P[0].vx,M.P[0].vy)"); T('touchStart',[(200,780)]); v1=ev("hypot(M.P[0].vx,M.P[0].vy)"); T('touchEnd',[]); ok('tap: sumo dash',v1>200,v1)
    # hold
    start('freeze'); y0=ev("M.P[0].y"); T('touchStart',[(200,780)]); pg.wait_for_timeout(500); y1=ev("[M.P[0].y,M.P[0].hold]"); T('touchEnd',[]); ok('hold: freeze run',y1[0]<y0 and y1[1] and not ev("M.P[0].hold"),(y0,y1))
    # left / right, one person and the flipped top seat
    start('trails'); T('touchStart',[(60,780)]); d=ev("M.P[0].dir"); T('touchEnd',[]); T('touchStart',[(330,780)]); e=ev("M.P[0].dir"); T('touchEnd',[]); ok('left/right: trails',(d,e)==(-1,1),(d,e))
    start('trails',"['h','h','-','-']"); T('touchStart',[(60,60)]); d=ev("[M.P[0].dir,M.P[1].dir]"); T('touchEnd',[]); ok('left/right: far player mirrored',d==[0,1],d)
    # stick, two fingers for two people
    start('coins',"['h','h','-','-']"); T('touchStart',[(200,780),(200,70)]); T('touchMove',[(260,780),(140,70)]); pg.wait_for_timeout(60); s=ev("[M.P[0].sx,M.P[1].sx]"); T('touchEnd',[]); ok('stick: two players at once',s[0]>.8 and s[1]<-.8,s); ok('stick: released',ev("M.P[0].sx")==0)
    # swipe
    start('snakes'); drag((200,760),(260,760),up=False); q=ev("[M.P[0].d,M.P[0].q]"); T('touchEnd',[]); ok('swipe: snake turns',[1,0] in ([q[0]]+q[1]),q)
    # drag paddle
    start('quadpong'); a=ev("M.P[0].pos"); drag((200,780),(280,780)); ok('drag: paddle',ev("M.P[0].pos")>a+40,(a,ev("M.P[0].pos")))
    # quick tap bomb while stick game
    # nobody moves: without a tap you survive, with a quick tap your own bomb goes off under you
    start('blast',"['h','b','-','-']"); pg.wait_for_timeout(2700); a=ev("M.P[0].alive"); start('blast',"['h','b','-','-']"); T('touchStart',[(200,780)]); pg.wait_for_timeout(40); T('touchEnd',[]); pg.wait_for_timeout(2700); z=ev("M.P[0].alive"); ok('quick tap: bomb',a and not z,(a,z))
    # touch field
    start('balloons'); pg.wait_for_timeout(2500); s0=ev("M.P[0].pts"); 
    for y in range(690,140,-28):
        for x in range(30,380,40): T('touchStart',[(x,y)]); T('touchEnd',[])
    ok('touch: balloons',ev("M.P[0].pts+M.P[1].pts")>s0,ev("M.P.map(p=>p.pts)"))
    # split tap: right answer
    start('maths'); xy=ev("(()=>{const p=M.P[0],k=p.q.k,a=p.pan,u=8+k%2*94+45,v=138+Math.floor(k/2)*44+19;return [OX+(a.cx+(u-a.dw/2)*a.s)*SC,OY+(a.cy+(v-(a.dh-a.HD)/2)*a.s)*SC]})()"); pg.touchscreen.tap(*xy); ok('split tap: math answer',ev("M.P[0].pts")==1)
    start('maths',"['h','h','h','h']"); xy=ev("(()=>{const p=M.P[3],k=p.q.k,a=p.pan,u=8+k%2*94+45,v=138+Math.floor(k/2)*44+19;return [OX+(a.cx-(u-a.dw/2)*a.s)*SC,OY+(a.cy-(v-(a.dh-a.HD)/2)*a.s)*SC]})()"); pg.touchscreen.tap(*xy); ok('split tap: far corner of four',ev("M.P.map(p=>p.pts)")==[0,0,0,1],ev("M.P.map(p=>p.pts)"))
    # split swipe
    start('merge'); b0=ev("M.P[0].b.join()"); drag((200,600),(290,600)); drag((200,600),(200,690)); ok('split swipe: merge tiles',ev("M.P[0].b.join()")!=b0)
    start('merge',"['h','h','-','-']"); b0=ev("M.P[1].b.join()"); drag((200,200),(110,200)); drag((200,200),(200,110)); ok('split swipe: far player',ev("M.P[1].b.join()")!=b0)
    # split drag
    start('circle'); c=ev("(()=>{const a=M.P[0].pan;return [OX+a.cx*SC,OY+(a.cy+(110-(a.dh-a.HD)/2)*a.s)*SC,a.s*SC]})()"); import math; T('touchStart',[(c[0]+62*c[2],c[1])])
    for i in range(1,49): T('touchMove',[(c[0]+math.cos(i*math.tau/48)*62*c[2],c[1]+math.sin(i*math.tau/48)*62*c[2])]); pg.wait_for_timeout(8)
    T('touchEnd',[]); pg.wait_for_timeout(80); ok('split draw: circle',ev("M.P[0].sc")>90,ev("M.P[0].sc"))
    start('blockfit'); pg.wait_for_timeout(60); d=ev("(()=>{const p=M.P[0],a=p.pan,f=(u,v)=>[OX+(a.cx+(u-a.dw/2)*a.s)*SC,OY+(a.cy+(v-(a.dh-a.HD)/2)*a.s)*SC];return [f(33,218),f(100,130)]})()"); drag(d[0],d[1]); ok('split drag: block placed',ev("M.P[0].pts")>0,ev("M.P[0].pts"))
    # flicks
    start('knockout'); pg.wait_for_timeout(500); t0=ev("M.turn"); a=V("(()=>{const z=Math.min(380,M.H-40);return [200-1.5*z*.13+M.ax*0,M.ay+(M.H-z)/2+z*.83]})()"); drag((a[0],a[1]),(a[0],a[1]+60)); w=0
    while ev("M.turn")==t0 and w<40: pg.wait_for_timeout(100); w+=1
    ok('flick: disc shot, turn passes',t0==0 and ev("M.turn")!=0,(t0,ev("M.turn"),f'{w/10}s'))
    start('golf'); pg.wait_for_timeout(200); drag((200,500),(200,600)); pg.wait_for_timeout(200); ok('flick: putt counted',ev("M.act.hud(M.P[0])")==1,ev("M.act.hud(M.P[0])"))
    start('bowling'); pg.wait_for_timeout(200); drag((200,760),(204,560),n=6,ms=12); pg.wait_for_timeout(5200); ok('flick: bowl',ev("M.P[0].pts")>0,ev("M.P[0].pts"))
    # board from-to
    start('checkers'); pg.wait_for_timeout(450); m=ev("M.act.legal[0]"); f=lambda i:ev(f"(()=>{{const z=Math.min(372/8,(M.H-18)/8),X=(400-z*8)/2,Y=M.ay+(M.H-z*8)/2;return [OX+(X+({i}%8+.5)*z)*SC,OY+(Y+(Math.floor({i}/8)+.5)*z)*SC]}})()"); pg.touchscreen.tap(*f(m['f'])); pg.wait_for_timeout(60); pg.touchscreen.tap(*f(m['t'])); pg.wait_for_timeout(100); ok('board: pick up and move',ev("M.act.s.b[%d]"%m['f'])==0)
    # table button
    start('pig'); pg.wait_for_timeout(500); xy=ev("[OX+100*SC,OY+(M.ay+M.H-60)*SC]"); pg.touchscreen.tap(*xy); pg.wait_for_timeout(100); ok('table: roll button',ev("M.bz")>0)
    # pass the phone
    start('eights',"['h','h','-','-']"); pg.wait_for_timeout(500); a=ev("M.veil"); pg.touchscreen.tap(200,500); ok('pass the phone screen',a and not ev("M.veil"))
    print('failed',[n for n,c in R if not c],'errors',errs); b.close()
