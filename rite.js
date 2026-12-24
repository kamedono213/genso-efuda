// 召喚の演出。生贄1は共通(属性で色と粒が変わる)、生贄2と錬成は1枚ずつ別の場面(無いと tools/rite.js が落ちる)。よこ180の小さい画面にドットで描いて、大きくうつす。
// 場面を足す時は SCENE[カードのid]={len:秒,se:[[秒,音]],draw(g,t,k)} を書くだけ。k に道具(絵・粒・地面)が入っている。1.5秒まで。画面をさわると終わる
const RITE=(()=>{
 const W=180,img=(s)=>{const i=new Image();i.src=s;return i};let SP,HR;const load=()=>{SP??=img('sprites.png?v=10');HR??=img('images/haryu.png')};
 const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),seg=(t,a,b)=>cl((t-a)/(b-a)),out=x=>1-(1-x)**3,back=x=>1+2.7*(x-1)**3+1.7*(x-1)**2,rnd=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};
 const off=document.createElement('canvas'),og=off.getContext('2d');off.width=off.height=160;
 // モンスターを1色にそめた絵(col='',a=0 なら元の絵)
 function mon(g,c,x,y,s,col,a,flip){og.clearRect(0,0,160,160);og.globalCompositeOperation='source-over';og.imageSmoothingEnabled=false;og.drawImage(SP,c.sp%NSP*96,(c.sp/NSP|0)*96,96,96,0,0,s,s);if(col&&a){og.globalCompositeOperation='source-atop';og.globalAlpha=a;og.fillStyle=col;og.fillRect(0,0,160,160);og.globalAlpha=1}
  g.save();g.translate(Math.round(x),Math.round(y));if(flip)g.scale(-1,1);g.drawImage(off,0,0,s,s,-s/2,-s,s,s);g.restore()}
 // 溶岩覇竜: 翼・体・光を別々に。open=翼の開き(0〜1)
 function haryu(g,x,y,open,col,a,glow){const N=144,L=(i,sx,ax)=>{g.save();g.translate(Math.round(x)+ax,Math.round(y));g.scale(sx,1);g.drawImage(off,0,0,N,N,-72-ax,-N,N,N);g.restore()},part=(i,f)=>{og.clearRect(0,0,160,160);og.globalCompositeOperation='source-over';og.drawImage(HR,i*N,0,N,N,0,0,N,N);if(col&&a){og.globalCompositeOperation='source-atop';og.globalAlpha=a;og.fillStyle=col;og.fillRect(0,0,160,160);og.globalAlpha=1}f()};
  part(1,()=>L(1,open,14));part(2,()=>L(2,open,-2));part(3,()=>L(3,1,0));if(glow){g.globalAlpha=glow;g.globalCompositeOperation='lighter';part(4,()=>L(4,1,0));g.globalAlpha=1;g.globalCompositeOperation='source-over'}}
 const px=(g,x,y,s,c)=>{g.fillStyle=c;g.fillRect(Math.round(x-s/2),Math.round(y-s/2),s,s)};
 const LAVA=['#fffad0','#ffde70','#ffb040','#ff7e28','#e8541c','#b03012','#5a1408'];
 // 場面の部品
 const ground=(g,H,a,b,gr,ln)=>{const Y=Math.round(H*.7),q=g.createLinearGradient(0,0,0,Y);q.addColorStop(0,a);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(0,0,W,Y);const z=g.createLinearGradient(0,Y,0,H);z.addColorStop(0,gr);z.addColorStop(1,'#050308');g.fillStyle=z;g.fillRect(0,Y,W,H-Y);g.fillStyle=ln;g.fillRect(0,Y,W,2);return Y};
 const bolt=(g,x,y,X,Y,s,col,w)=>{g.strokeStyle=col;g.lineWidth=w;g.lineJoin='miter';g.beginPath();g.moveTo(x,y);const n=7,d=Math.hypot(X-x,Y-y)*.09;for(let i=1;i<n;i++)g.lineTo(x+(X-x)*i/n+(rnd(i*7+s*3)-.5)*d*2,y+(Y-y)*i/n+(rnd(i*5+s*11)-.5)*d);g.lineTo(X,Y);g.stroke()};
 const puff=(g,x,y,a,col,n,w=1)=>{for(let i=0;i<n;i++)px(g,x+(rnd(i+x)-.5)*a*300*w,y-Math.sin(cl(a/.45)*3.14)*(12+rnd(i+3)*34),Math.max(1,6-a*10),col)};
 const ring=(g,x,y,r,ry,col,w)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.ellipse(x,y,Math.max(.1,r),Math.max(.1,ry),0,0,7);g.stroke()};
 const ZC={火:['#fff0a0','#ff7a28','#3a0c08'],水:['#e4faff','#2f9cf0','#061a34'],地:['#ffe8b8','#c07a30','#24140a'],風:['#e8ffe8','#34c07a','#06241a'],光:['#ffffff','#ffd23a','#3a2c08'],闇:['#f0d8ff','#8a3cf0','#140626']};
 // 錬成のはじまり: 素材の色の光が2つ、回りながら重なる → 石の紋章が左右に開く → fin(1体ずつの仕上げ)
 const ren=(len,se,fin,shake)=>({len,se:[[0,'fuse'],[.42,'gate'],...se],draw(g,t,k){const{H,c}=k,z=ZC[c.a],Y=ground(g,H,'#04120c',z[2],'#0c1a14',z[1]),cy=Y-84,col=c.re.map(r=>ZC[BY[r]?BY[r].a:r][1]);
  for(let i=0;i<12;i++){const a=i/12*6.28+t*.6;g.fillStyle=`rgba(127,255,176,${.13*seg(t,.4,.6)})`;g.beginPath();g.moveTo(90,cy);g.lineTo(90+Math.cos(a)*300,cy+Math.sin(a)*300);g.lineTo(90+Math.cos(a+.2)*300,cy+Math.sin(a+.2)*300);g.fill()}
  if(t>.44)fin(g,t,k,Y);
  const op=out(seg(t,.42,.72));if(op<1)for(const s of[-1,1]){g.save();g.translate(90+s*op*130,cy);g.globalAlpha=seg(t,.08,.25);g.beginPath();g.rect(s<0?-70:0,-70,70,140);g.clip();g.fillStyle='#4c5650';g.beginPath();g.arc(0,0,58,0,7);g.fill();g.fillStyle='#6c7a70';g.beginPath();g.arc(-2,-3,53,0,7);g.fill();g.fillStyle='#3c4640';g.beginPath();g.arc(0,0,40,0,7);g.fill();
   const q=seg(t,.2,.42);g.strokeStyle=`rgba(127,255,176,${.25+q*.75})`;g.lineWidth=4;g.beginPath();g.arc(0,0,31,0,7);g.stroke();for(let i=0;i<3;i++){g.beginPath();g.arc(Math.cos(i*2.1-1.57)*15,Math.sin(i*2.1-1.57)*15,15,0,7);g.stroke()}for(let i=0;i<8;i++)px(g,Math.cos(i*.785)*48,Math.sin(i*.785)*48,6,q>.6?'#a8ffc8':'#8a988c');g.fillStyle='#101814';g.fillRect(-1,-60,2,120);g.restore()}
  if(t<.46)for(let j=0;j<2;j++)for(let i=0;i<9;i++){const u=cl((t-i*.012)/.44),r=88*(1-u*u),a=j*3.14+u*8;px(g,90+Math.cos(a)*r,cy+Math.sin(a)*r*.8,13-i*1.2,i<2?'#fff':col[j])}
  const f=t-.42;if(f>0&&f<.16){g.fillStyle=`rgba(200,255,220,${.8*(1-f/.16)})`;g.fillRect(0,0,W,H)}},shake:t=>t>.42&&t<.55?3:shake?.(t)||0});
 // 生贄1: 生贄の光の粒 → 魔法陣 → 属性の色の柱から出てくる(共通・0.75秒)
 const one={len:.75,se:[[0,'one']],draw(g,t,k){const{H,c}=k,z=ZC[c.a],Y=ground(g,H,'#07060c',z[2],'#0c0a12',z[1]),q=out(seg(t,.08,.3)),p=out(seg(t,.24,.42))*(1-seg(t,.58,.75)*.6);
  for(const[r,a]of[[74,1],[60,.7],[36,1]])ring(g,90,Y+14,r*q,r*q*.27,z[a===1?1:0],r>70?4:2);for(let i=0;i<8;i++){const a=i*.785+t*4;px(g,90+Math.cos(a)*67*q,Y+14+Math.sin(a)*18*q,5,z[0])}
  if(p>0){const w=56*p;for(const[f,o]of[[1,.35],[.72,.5],[.4,.75]]){g.globalAlpha=o;g.fillStyle=z[f<.5?0:1];g.fillRect(90-w*f,0,w*2*f,Y+14)}g.globalAlpha=1}
  if(t>.26)mon(g,c,90,Y+18-(1-out(seg(t,.26,.44)))*-30,132,z[0],1-seg(t,.42,.6));
  for(let i=0;i<34;i++){const u=seg(t,rnd(i)*.08,.26+rnd(i)*.06);if(u>=1||u<=0)continue;px(g,90+(1-u)*(rnd(i+4)-.5)*170,Y+14-Math.sin(u*3.14)*(30+rnd(i+8)*50)+(1-u)*40,5,z[i%2])}
  if(t>.28)for(let i=0;i<34;i++){const a=(t-.28)*(.8+rnd(i)*.8),x=90+(rnd(i+3)-.5)*150,v=rnd(i+6);let y=Y-a*(150+v*170);
   if(c.a==='火')px(g,x+Math.sin(a*14+i)*5,y,5-a*5,LAVA[i%4]);else if(c.a==='水')ring(g,x,y,2+v*4,2+v*4,z[i%2],1.5);else if(c.a==='地')px(g,x,Y+10-Math.sin(cl(a/.55)*3.14)*(30+v*80),5+v*4,['#8a5a30','#c89a60','#5a3818'][i%3]);
   else if(c.a==='風'){const b=a*12+i;g.fillStyle=z[i%2];g.fillRect(90+Math.cos(b)*(40+v*40)|0,y|0,14,2)}else if(c.a==='光'){g.fillStyle=z[i%2];const s=4+v*5;g.fillRect(x-s,y,s*2,1.5);g.fillRect(x,y-s,1.5,s*2)}else{g.globalAlpha=.75;px(g,x+Math.sin(a*8+i)*14,y,9-a*7,i%2?'#5a1c9c':'#1c0834');g.globalAlpha=1}}},shake:t=>t>.26&&t<.38?2:0};
 const SCENE={
  // 地面が割れて、溶岩から立ち上がる
  iwao:{len:1.45,se:[[0,'quake'],[.34,'gate'],[.95,'roar']],draw(g,t,{H,c}){
   const Y=Math.round(H*.7),cx=W/2,op=out(seg(t,.3,.62)),gap=op*46,flash=seg(t,.92,.98)*(1-seg(t,.98,1.2));
   const b=g.createLinearGradient(0,0,0,Y);b.addColorStop(0,'#120408');b.addColorStop(.6,'#3a0a0a');b.addColorStop(1,op>.1?'#c2400f':'#5a140c');g.fillStyle=b;g.fillRect(0,0,W,H);
   for(let i=0;i<14;i++){const a=i/14*Math.PI-Math.PI,q=op*(.12+.08*Math.sin(t*9+i*2));g.fillStyle=`rgba(255,150,50,${q})`;g.beginPath();g.moveTo(cx,Y);g.lineTo(cx+Math.cos(a)*300,Y+Math.sin(a)*300);g.lineTo(cx+Math.cos(a+.09)*300,Y+Math.sin(a+.09)*300);g.fill()}
   // 溶岩の池
   const l=g.createLinearGradient(0,Y-4,0,H);l.addColorStop(0,LAVA[0]);l.addColorStop(.12,LAVA[1]);l.addColorStop(.35,LAVA[3]);l.addColorStop(1,LAVA[5]);g.fillStyle=l;g.fillRect(0,Y-3,W,H-Y+3);
   for(let i=0;i<26;i++){g.fillStyle=LAVA[i%3];g.fillRect(((rnd(i)*W+t*30*(i%2?1:-1))%W+W)%W|0,Y+rnd(i+40)*(H-Y)|0,6+rnd(i+9)*12|0,1)}
   // 竜: 影のまま上がってきて、色がつき、翼が開く
   if(t>.42){const up=out(seg(t,.42,.86)),y=Y+16+(1-up)*140,w=seg(t,.66,.96);g.save();g.beginPath();g.rect(0,0,W,Y+3);g.clip();haryu(g,cx,y,.22+back(w)*.78,'#ff9a30',1-seg(t,.72,1),.35+.65*Math.abs(Math.sin(t*7)));g.restore()}
   // 割れた地面(左右の板がかたむいて開く)
   for(const s of[-1,1]){g.save();g.translate(cx+s*gap*.75,Y);g.rotate(s*op*.13);g.scale(s,1);const e=[[0,0],[5,14],[-2,27],[7,44],[1,62],[8,90],[8,150]];g.fillStyle='#1c1016';g.beginPath();g.moveTo(130,-2);e.forEach(([x,y])=>g.lineTo(x,y));g.lineTo(130,150);g.fill();g.fillStyle='#4a3038';g.fillRect(1,-3,130,4);g.fillStyle='#8a5a50';g.fillRect(1,-4,130,1);
    for(let i=0;i<22;i++){g.fillStyle=i%3?'#2c1a22':'#3a242c';g.fillRect(8+rnd(i+s*50)*110|0,4+rnd(i+70)*90|0,5+rnd(i)*14|0,2+rnd(i+3)*5|0)}
    g.strokeStyle=LAVA[3];g.lineWidth=2;g.beginPath();e.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
    const cr=out(seg(t,.02,.32));g.strokeStyle=LAVA[2];g.lineWidth=1.5;for(let i=0;i<5;i++){g.beginPath();let x=0,y=8+i*16;g.moveTo(x,y);for(let j=0;j<7*cr;j++){x+=7+rnd(i*9+j)*9;y+=(rnd(i*7+j+s)-.42)*14;g.lineTo(x,y)}g.stroke()}g.restore()}
   // ふき出す溶岩と岩
   for(let i=0;i<90;i++){const t0=.28+rnd(i)*.75,a=t-t0;if(a<0||a>.75)continue;const big=i%9===0,vx=(rnd(i+7)-.5)*(big?150:190),vy=-(130+rnd(i+13)*210),x=cx+(rnd(i+5)-.5)*gap*1.6+vx*a,y=Y+vy*a+330*a*a;if(y>Y+6&&a>.2)continue;if(big){px(g,x,y,8,'#1a0d12');px(g,x-1,y-1,5,'#54363c')}else px(g,x,y,a<.3?4:a<.5?3:2,LAVA[Math.min(6,a*8|0)])}
   if(t>.95){const r=(t-.95)*420;g.strokeStyle=`rgba(255,226,140,${.8*(1-seg(t,.95,1.4))})`;g.lineWidth=5;g.beginPath();g.ellipse(cx,Y-62,r,r*.62,0,0,7);g.stroke()}
   if(flash){g.fillStyle=`rgba(255,240,190,${flash*.55})`;g.fillRect(0,0,W,H)}
  },shake:t=>(t<.62?3:t>.95&&t<1.25?5:0)},
  // ---- 生贄2
  // 雷雲の翼竜: 雷が3本おち、最後の1本と一緒におりてくる
  ryu:{len:1.35,se:[[.12,'bolt'],[.38,'bolt'],[.66,'bolt'],[.95,'roar']],draw(g,t,k){const{H,c}=k,Y=ground(g,H,'#070a18','#26305a','#10131f','#3c4670');
   for(let i=0;i<30;i++){const y=rnd(i)*H*.3,x=((rnd(i+50)*260+t*(20+i%5*14))%260)-40;g.fillStyle=['#1b2140','#2b3560','#39457a'][i%3];g.fillRect(x|0,y|0,40+rnd(i+9)*50|0,9+rnd(i+3)*9|0)}
   for(const[at,x]of[[.12,34],[.38,148],[.66,90]]){const a=t-at;if(a>0&&a<.2){bolt(g,x+20,0,x,Y,at*90|0,'#dff0ff',at>.6?6:4);bolt(g,x+20,0,x,Y,at*90|0,'#ffffff',2);g.fillStyle=`rgba(190,215,255,${.5*(1-a/.2)})`;g.fillRect(0,0,W,H)}if(a>0&&a<.4)puff(g,x,Y,a,'#aebcf0',10)}
   if(t>.68){const u=out(seg(t,.68,.95)),y=Y-14-(1-u)*150+Math.sin(t*9)*4;mon(g,c,90,y,140,'#e8f4ff',1-seg(t,.86,1.05));for(let i=0;i<4;i++)if(((t*14+i)|0)%3==0)bolt(g,90+(i%2?52:-52),y-110+i*14,90+(i%2?80:-80),y-50+i*20,(t*14|0)+i,'#bfe0ff',2)}
   for(let i=0;i<22;i++){const q=(rnd(i)+t*1.9)%1;g.fillStyle='#9fb4ff66';g.fillRect((q*240-30)|0,(rnd(i+7)*H)|0,16,1)}},shake:t=>[.12,.38,.66].some(a=>t>a&&t<a+.14)?5:0},
  // 煉獄竜: 炎のうずが、まん中から割れる
  youryu:{len:1.3,se:[[0,'breath'],[.35,'breath'],[.72,'roar']],draw(g,t,k){const{H,c}=k,Y=ground(g,H,'#1a0410','#5c1016','#1c0a0e','#a83214'),sp=out(seg(t,.68,.95));
   if(t>.5)mon(g,c,90,Y+8,142,'#ffc040',1-seg(t,.8,1.05));
   for(let i=0;i<230;i++){const q=(rnd(i)+t*.9)%1,y=Y+12-q*(H*.72),a=i*2.4+t*13+q*7,r=(12+q*34)*(.4+seg(t,0,.35)*.6)+sp*120,z=Math.sin(a);if(sp>.96)break;const s=(z>0?8:5)*(1-sp*.5);px(g,90+Math.cos(a)*r+(sp?Math.sign(Math.cos(a))*sp*30:0),y,s,LAVA[Math.min(5,(z>0?0:2)+q*3.4|0)])}
   for(let i=0;i<40;i++){const q=(rnd(i+90)+t*.8)%1;px(g,rnd(i+30)*W,Y-q*H*.7,2,LAVA[1+i%3])}},shake:t=>t>.68&&t<.95?4:1},
  // 多頭毒竜: 毒の沼から、首が1本ずつのびる
  hydra:{len:1.45,se:[[.05,'poison'],[.25,'water'],[.45,'poison'],[.65,'water'],[1.02,'roar']],draw(g,t,k){const{H,c}=k,Y=ground(g,H,'#0d0418','#3a1452','#2a0c40','#a24ee0');
   const all=seg(t,.95,1.1);g.save();g.beginPath();g.rect(0,0,W,Y+6);g.clip();
   if(all>=1)mon(g,c,90,Y+10,150);else[[0,.24,.1],[.76,1,.27],[.24,.42,.44],[.6,.76,.6],[.42,.6,.76]].forEach(([a,b,at])=>{const u=back(seg(t,at,at+.26));if(t<at)return;g.save();g.beginPath();g.rect(15+a*150,0,(b-a)*150+.5,H);g.clip();mon(g,c,90+Math.sin(t*12+at*9)*2*(1-all),Y+10+(1-u)*150,150,'#b45cff',.75*(1-all));g.restore()});g.restore();
   for(let i=0;i<34;i++){const q=(rnd(i)+t*1.1)%1,x=rnd(i+20)*W,y=Y+4+rnd(i+4)*(H-Y)-q*26;g.strokeStyle=i%2?'#d49cff':'#8a3cd0';g.lineWidth=1.5;g.beginPath();g.arc(x,y,1+q*5,0,7);g.stroke()}
   for(const[x,at]of[[30,.1],[150,.27],[64,.44],[116,.6],[90,.76]])if(t>at&&t<at+.45)puff(g,x,Y+4,t-at,'#b45cff',9)},shake:t=>t>1.02&&t<1.25?4:0},
  // 千年樹: 光の種がおちて、根がのび、いっきに大木になる
  taiju:{len:1.35,se:[[.18,'set'],[.38,'grow'],[1,'quake']],draw(g,t,k){const{H,c}=k,Y=ground(g,H,'#06170f','#2c5a34','#2a1a10','#5c8a34');
   if(t<.24){const y=Y*seg(t,0,.2);px(g,90,y,9,'#fff8b0');for(let i=1;i<9;i++)px(g,90,y-i*9,6-i*.5,'#d8ff80')}
   const gr=out(seg(t,.22,.62));g.lineCap='round';for(let i=0;i<9;i++){const a=(i/8-.5)*2.5;g.strokeStyle=i%2?'#6a4420':'#8a5c2c';g.lineWidth=5-i%3;g.beginPath();g.moveTo(90,Y);g.quadraticCurveTo(90+a*50*gr,Y+6,90+a*82*gr,Y+(8+i%3*16)*gr+4);g.stroke()}
   if(t>.36){const u=back(seg(t,.36,.86));g.save();g.translate(90,Y+6);g.scale(Math.max(.05,.35+u*.65),Math.max(.05,u));mon(g,c,0,0,152,'#e6ffa0',1-seg(t,.7,.95));g.restore()}
   for(let i=0;i<46;i++){const a=t-.6-rnd(i)*.3;if(a<0)continue;px(g,90+(rnd(i+5)-.5)*180+Math.sin(a*6+i)*9,Y-130*rnd(i+8)-20+a*80,4,['#8fe050','#4fa83a','#e6ff90'][i%3])}
   if(t>1)for(const x of[-9,7]){g.fillStyle=`rgba(255,250,120,${seg(t,1,1.1)*.9})`;g.fillRect(90+x-3,Y-111,8,5)}},shake:t=>t>1&&t<1.2?3:0},
  // 霜の巨人: ぶあつい氷のかべを、なぐって砕く
  kyojin3:{len:1.35,se:[[.18,'smash'],[.42,'smash'],[.68,'ice'],[.95,'roar']],draw(g,t,k){const{H,c}=k,Y=ground(g,H,'#071428','#3a78a8','#a8d8ec','#f0fcff'),br=t-.68,n=t<.18?0:t<.42?1:2,hit=[.18,.42,.68].some(a=>t>a-.06&&t<a+.06)?1:0;
   mon(g,c,90,Y+8+(hit?-4:0),146+hit*12,br<0?'#2a5a84':'#fff',br<0?.65:.8*(1-seg(t,.7,.9)));
   for(let y=0;y<8;y++)for(let x=0;x<5;x++){const i=y*5+x,X=x*36,yy=y*Y/7.4,s=Y/7.4;let dx=0,dy=0,r=0;if(br>0){const a=(rnd(i)-.5);dx=(X+18-90)*br*6+a*60*br;dy=(rnd(i+3)-.75)*260*br+420*br*br;r=a*14*br}
    g.save();g.translate(X+18+dx,yy+s/2+dy);g.rotate(r);const w=18,h=s/2;g.globalAlpha=br>0?1-seg(br,.3,.6):.82;for(const[p,q]of[[[-w,-h,w,-h,-w,h],0],[[w,-h,w,h,-w,h],1]]){g.fillStyle=['#8ad4f4','#5cb0e0','#b8ecff','#74c4ea'][(i*3+q)%4];g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[2],p[3]);g.lineTo(p[4],p[5]);g.fill()}g.fillStyle='#ffffffaa';g.fillRect(-w,-h,w*1.2,1.5);g.restore()}
   if(br<0)for(let i=0;i<n*7;i++){const a=i/(n*7)*6.28+n;bolt(g,90,Y*.55,90+Math.cos(a)*(45+n*35),Y*.55+Math.sin(a)*(60+n*40),i+n*20,'#ffffff',2)}
   for(let i=0;i<34;i++)px(g,(rnd(i)*W+t*40)%W,(rnd(i+9)*H+t*70)%H,2,'#f4feff')},shake:t=>[.18,.42,.68].some(a=>t>a&&t<a+.12)?6:0},
  // 荒海の主: 大波が画面をのみこみ、引いた後に立っている
  arumi:{len:1.45,se:[[0,'wave'],[.6,'wave'],[1,'roar']],draw(g,t,k){const{H,c}=k,Y=ground(g,H,'#04101f','#15507c','#0b3a66','#4ac0f0'),up=t<.55?out(seg(t,.02,.5)):1-out(seg(t,.62,1.05));
   if(t>.5)mon(g,c,90,Y+14,154,'#8ae0ff',1-seg(t,.9,1.12));
   for(let j=0;j<3;j++){const top=Y+16-j*-10-up*(H*.95-j*26);g.fillStyle=['#0b4a86','#1470b4','#2a9cdc'][j];g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=4)g.lineTo(x,top+Math.round(Math.sin(x*.05+t*8+j*2)*7+Math.sin(x*.13-t*11)*3));g.lineTo(W,H);g.fill();for(let x=0;x<W;x+=4){const y=top+Math.round(Math.sin(x*.05+t*8+j*2)*7+Math.sin(x*.13-t*11)*3);g.fillStyle='#e8fbff';g.fillRect(x,y-2,4,3+rnd(x+j)*4|0)}}
   for(let i=0;i<60;i++){const a=t-.5-rnd(i)*.5;if(a<0||a>.6)continue;px(g,rnd(i+4)*W,Y-60-rnd(i+2)*110+a*a*330,3,i%2?'#dff8ff':'#6cd0ff')}
   for(let i=0;i<30;i++){g.fillStyle='#bfe8ff55';g.fillRect((rnd(i)*W-t*60+W)%W|0,(rnd(i+5)*H+t*620)%H|0,1,12)}},shake:t=>t>.4&&t<.62?4:0},
  // 大地の巨象: 遠くから、地ひびきを立てて歩いてくる
  kyozo:{len:1.4,se:[[.12,'stomp'],[.4,'stomp'],[.68,'stomp'],[.96,'quake']],draw(g,t,k){const{H,c}=k,Y=ground(g,H,'#2a1608','#c8823c','#5a3418','#e8b060'),st=[.12,.4,.68,.96],n=st.filter(a=>t>=a).length,ls=st[n-1]??-1,a=t-ls,s=[24,44,74,112,158][n]*(n<4?1+.35*Math.min(1,a/.28)*(ls<0?.4:1):1),y=Y+4+n*4-(n<4?Math.sin(Math.min(1,a/.28)*Math.PI)*9:0);
   g.fillStyle='#ffd88a';g.beginPath();g.arc(90,Y-66,40,0,7);g.fill();for(let i=0;i<5;i++){g.fillStyle='#7a4a24';g.beginPath();g.moveTo(i*46-30,Y);g.lineTo(i*46-4,Y-24-i%3*13);g.lineTo(i*46+26,Y);g.fill()}
   if(n<4)for(let i=0;i<4;i++)px(g,90,Y-6,0,'#000');mon(g,c,90,y,Math.round(s),'#3a1c0c',.75*(1-n/4));
   if(n&&a<.42){for(const z of[-1,1])for(let i=0;i<14;i++)px(g,90+z*(s*.3+rnd(i)*a*220),y-rnd(i+4)*46*Math.sin(Math.min(1,a/.42)*Math.PI),4+n,['#e8c890','#b8854c','#8a5a30'][i%3]);for(let i=0;i<16;i++)px(g,rnd(i+n*20)*W,H-20-rnd(i)*70-Math.sin(Math.min(1,a/.34)*Math.PI)*(18+n*9),5,'#3c2210');for(let i=0;i<7;i++)bolt(g,90,Y+10,rnd(i+n)*W,H,i+n*9,'#2a1408',2)}},shake:t=>[.12,.4,.68,.96].some((a,i)=>t>a&&t<a+.12+i*.03)?(t>.9?8:4):0},
  // ---- 錬成: はじめの0.5秒は同じ(2つの光が重なり、石の紋章が開く)。そのあとは1体ずつ
  // 翠嵐竜: 竜巻のわが広がり、葉がまう
  suiran:ren(1.35,[[.72,'wind'],[.95,'roar']],(g,t,k,Y)=>{const{c}=k,u=out(seg(t,.5,.85));mon(g,c,90,Y+30-u*24,40+u*110,'#d8ffe0',1-seg(t,.75,1));
   for(let i=0;i<9;i++){const q=(i/9+t*1.5)%1;ring(g,90,Y+6-q*170,(20+q*66)*u,(6+q*15)*u,`rgba(150,255,190,${(1-q)*.9})`,3)}for(let i=0;i<60;i++){const q=(rnd(i)+t)%1,a=i+t*9,r=(25+q*80)*u;px(g,90+Math.cos(a)*r,Y-q*170+Math.sin(a)*12,4,['#9cf06a','#3fb06a','#e8ffb0'][i%3])}}),
  // 疾風トカゲ: 目にもとまらない速さで左右にかけぬけて、まん中で止まる
  shippu:ren(1.3,[[.5,'through'],[.66,'through'],[.82,'through'],[1,'roar']],(g,t,k,Y)=>{const{c}=k,run=[[.5,.64,-60,240],[.66,.8,240,-60]];
   for(const[a,b,x0,x1]of run)if(t>=a&&t<b+.1)for(let i=5;i>=0;i--){const q=seg(t-i*.012,a,b);if(q<=0||q>=1)continue;g.globalAlpha=1-i*.16;mon(g,c,x0+(x1-x0)*q,Y-(x0<0?0:26),104,i?'#ff8a30':'#fff',i?.9:.2,x1<x0);g.globalAlpha=1}
   if(t>.82){const u=back(seg(t,.82,1));mon(g,c,-60+150*u,Y+6,146,'#d8ffe8',.8*(1-seg(t,.95,1.1)));for(let i=0;i<20;i++){const a=t-.98;if(a>0)px(g,90+(rnd(i)*110+a*120)*(i%2?1:-1),Y+2-rnd(i+4)*50*Math.sin(cl(a/.4)*3.1),5,LAVA[1+i%4])}}
   for(let i=0;i<34;i++){const q=(rnd(i)+t*3.2)%1,d=t<.65||t>.82?q:1-q;g.fillStyle=i%3?'#c8ffe0aa':'#ffb060cc';g.fillRect(d*260-50|0,rnd(i+8)*Y|0,34,i%3?1:2)}},t=>t>.98&&t<1.15?4:0),
  // 森羅の巨獣: 森がいっきに生え、上から落ちてきて着地する
  shinra:ren(1.35,[[.5,'grow'],[.92,'quake'],[1.02,'roar']],(g,t,k,Y)=>{const{c}=k;for(let i=0;i<14;i++){const u=back(seg(t,.48+rnd(i)*.2,.74+rnd(i)*.2)),x=i%2?rnd(i)*62-6:W-rnd(i)*62+6,h=(46+rnd(i+3)*90)*u,z=9+i%3*3;if(u<=0)continue;g.fillStyle='#4a3018';g.fillRect(x-3,Y+8-h*.5,6,h*.5);for(let j=0;j<4;j++){g.fillStyle=['#134a26','#1e6a34','#2f8a44'][(i+j)%3];g.beginPath();g.moveTo(x-z*(1.9-j*.36),Y+8-h*(.25+j*.2));g.lineTo(x,Y+8-h*(.56+j*.16));g.lineTo(x+z*(1.9-j*.36),Y+8-h*(.25+j*.2));g.fill()}}
   if(t>.72){const q=seg(t,.72,.92),y=Y+8-(1-q*q)*320;mon(g,c,90,y,150,'#eaffb0',.5*(1-seg(t,.92,1.1)));if(t>.92)puff(g,90,Y+8,t-.92,'#c8e890',26,1.7)}},t=>t>.92&&t<1.15?7:0),
  // 双翼の嵐鷲: 左右に2本の雷。ななめ上から急降下して、舞い上がる
  arashiwashi:ren(1.35,[[.5,'wind'],[.9,'bolt'],[1.02,'roar']],(g,t,k,Y)=>{const{c}=k,q=seg(t,.5,.9),x=-50+140*q+Math.sin(q*3.14)*62,y=Y-210+q*q*230-seg(t,.86,1.1)*42;for(let i=4;i>0;i--){const p=seg(t-i*.02,.5,.9);if(t<.98&&p>0){g.globalAlpha=.2;mon(g,c,-50+140*p+Math.sin(p*3.14)*62,Y-210+p*p*230,60+p*84,'#bfe0ff',1)}}g.globalAlpha=1;if(q>0)mon(g,c,x,y,60+q*84,'#fff',.7*(1-seg(t,.88,1.05)));
   if(t>.9)for(const s of[24,156])if(((t*22|0)+s)%3)bolt(g,s,0,s+(s<90?14:-14),Y,(t*22|0)+s,'#e4f2ff',4);for(let i=0;i<16;i++){const a=(rnd(i)+t*1.3)%1;g.save();g.translate(rnd(i+5)*W,a*Y);g.rotate(a*7+i);g.fillStyle=i%2?'#8ab8ff':'#e8f2ff';g.fillRect(-6,-1.5,12,3);g.restore()}},t=>t>.9&&t<1.1?4:0),
  // 深緑の大蛇: 泉の水がわき、体をくねらせてのぼってくる
  shinryoku:ren(1.35,[[.5,'water'],[.7,'water'],[1.02,'roar']],(g,t,k,Y)=>{const{c}=k,u=out(seg(t,.52,.95)),s=150;g.save();g.beginPath();g.rect(0,0,W,Y+6);g.clip();for(let j=0;j<15;j++){g.save();const y=Y+10+(1-u)*150;g.beginPath();g.rect(0,y-s+j*10,W,10.5);g.clip();mon(g,c,90+Math.sin(t*13+j*.6)*13*(1-seg(t,.8,1.05)),y,s,'#d0ffd8',.7*(1-seg(t,.8,1)));g.restore()}g.restore();
   for(let i=0;i<5;i++){const q=(i/5+t*1.6)%1;ring(g,90,Y+7,20+q*86,5+q*16,`rgba(150,240,255,${1-q})`,2)}for(let i=0;i<54;i++){const a=(rnd(i)+t*1.5)%1;px(g,90+(rnd(i+3)-.5)*170*a,Y+4-Math.sin(a*3.14)*(50+rnd(i+8)*80),3,i%3?'#9ce8ff':'#c8ff90')}}),
  // 夜翼の獣: 大きな月の前を影が横ぎり、まいおりる
  kokuyoku:ren(1.4,[[.52,'wind'],[.86,'poison'],[1.02,'roar']],(g,t,k,Y)=>{const{c}=k,m=out(seg(t,.46,.7));g.fillStyle='#e8d8ff';g.beginPath();g.arc(90,Y-104,62*m,0,7);g.fill();g.fillStyle='#c8b0f0';for(const[x,y,r]of[[70,-120,9],[112,-90,13],[88,-74,6]]){g.beginPath();g.arc(x,Y+y,r*m,0,7);g.fill()}
   const q=seg(t,.52,.82);if(q>0&&q<1)mon(g,c,230-280*q,Y-60-Math.sin(q*3.14)*34,92,'#170428',1,true);if(t>.84){const u=out(seg(t,.84,1.02));mon(g,c,90,Y+8-(1-u)*170,148,'#1c0634',1-seg(t,.98,1.16))}
   for(let i=0;i<13;i++){const a=(rnd(i)+t*.9)%1,x=rnd(i+3)*W+Math.sin(a*8+i)*20,y=Y-a*200,f=(t*16+i|0)%2?3:-3;g.fillStyle='#2a0c48';g.beginPath();g.moveTo(x-9,y-f);g.lineTo(x,y+3);g.lineTo(x+9,y-f);g.lineTo(x,y-1);g.fill()}for(let i=0;i<30;i++)px(g,rnd(i)*W,Y+8-((rnd(i+2)+t)%1)*70,4,i%2?'#7a34c0':'#3c1264')},t=>t>1&&t<1.15?4:0),
 };
 const of=c=>SCENE[c.id]||(c.s===1&&!c.re?one:null),has=c=>!!of(c);
 // 1枚の演出を流す。from=とちゅうから(短い版)。hold=その秒で止める(見本用)
 async function play(c,{again,hold}={}){const S=of(c);if(!S)return;const from=again&&S!==one?S.len-.6:0;load();try{await Promise.all([SP.decode(),HR.decode()])}catch{}
  const e=document.createElement('div'),v=document.createElement('canvas'),H=Math.round(W*innerHeight/innerWidth),g=v.getContext('2d');v.width=W;v.height=H;g.imageSmoothingEnabled=false;e.className='rite';e.dataset.c=c.id;e.append(v);const n=document.createElement('div');n.className='rite__n';n.innerHTML=furi(c.name);e.append(n);document.body.append(e);
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,at=hold??(calm?S.len-.1:null),ts=[];let on=true;const t0=performance.now();
  const paint=t=>{g.setTransform(1,0,0,1,0,0);S.draw(g,t,{H,W,c,mon,haryu,px,rnd,seg,out,back,cl});const q=S.shake?.(t)||0;v.style.transform=q?`translate(${(Math.random()-.5)*q*2}px,${(Math.random()-.5)*q*2}px) scale(1.03)`:'';n.classList.toggle('on',t>=S.len-.5)};
  if(at!=null)paint(at);else{const f=()=>{if(!on)return;paint(Math.min(S.len,from+(performance.now()-t0)/1000));requestAnimationFrame(f)};f()}
  for(const[s,x]of S.se)if(s>=from)ts.push(setTimeout(()=>SE.play(x),(calm?0:s-from)*1000));
  if(hold!=null)return e;await Promise.race([wait((calm?.7:S.len-from)*1000+120),new Promise(r=>e.onclick=r)]);on=false;ts.forEach(clearTimeout);e.remove()}
 return{has,play,load,SCENE,one}})();
