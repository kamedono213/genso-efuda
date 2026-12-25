// 召喚の演出。生贄1は共通(属性で色と粒が変わる)、生贄2と錬成は1枚ずつ別の場面(無いと tools/rite.js が落ちる)。よこ180の小さい画面にドットで描いて、大きくうつす。
// 場面を足す時は SCENE[カードのid]={len:秒,se:[[秒,音]],draw(g,t,k)} を書くだけ。k に道具(絵・粒・地面)が入っている。1.5秒まで。画面をさわると終わる
const RITE=(()=>{
 const W=180,img=(s)=>{const i=new Image();i.src=s;return i};const PIC={},need=c=>[sheet(c)[0],...c.hr?[`images/${c.hr===1?'haryu-dot.png':c.hr+'.png'}`]:[],...c.sq?[sheet(BY.kuma)[0]]:[],...c.ak?[sheet(BY.hoshiko)[0]]:[],...c.id==='gyoukou'?[sheet(BY.tateita)[0]]:[]],load=c=>need(c).map(s=>PIC[s]??=img(s));
 const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),seg=(t,a,b)=>cl((t-a)/(b-a)),out=x=>1-(1-x)**3,back=x=>1+2.7*(x-1)**3+1.7*(x-1)**2,rnd=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};
 const off=document.createElement('canvas'),og=off.getContext('2d');off.width=off.height=160;
 // モンスターを1色にそめた絵(col='',a=0 なら元の絵)
 function mon(g,c,x,y,s,col,a,flip){og.clearRect(0,0,160,160);og.globalCompositeOperation='source-over';og.imageSmoothingEnabled=false;og.drawImage(PIC[sheet(c)[0]],c.sp%NSP*96,(c.sp/NSP|0)*96,96,96,0,0,s,s);if(col&&a){og.globalCompositeOperation='source-atop';og.globalAlpha=a;og.fillStyle=col;og.fillRect(0,0,160,160);og.globalAlpha=1}
  g.save();g.translate(Math.round(x),Math.round(y));if(flip)g.scale(-1,1);g.drawImage(off,0,0,s,s,-s/2,-s,s,s);g.restore()}
 // 溶岩覇竜: 翼・体・光を別々に。open=翼の開き(0〜1)
 function haryu(g,x,y,open,col,a,glow){const N=144,L=(i,sx,ax)=>{g.save();g.translate(Math.round(x)+ax,Math.round(y));g.scale(sx,1);g.drawImage(off,0,0,N,N,-72-ax,-N,N,N);g.restore()},part=(i,f)=>{og.clearRect(0,0,160,160);og.globalCompositeOperation='source-over';og.drawImage(PIC['images/haryu-dot.png'],i*N,0,N,N,0,0,N,N);if(col&&a){og.globalCompositeOperation='source-atop';og.globalAlpha=a;og.fillStyle=col;og.fillRect(0,0,160,160);og.globalAlpha=1}f()};
  part(1,()=>L(1,open,8));part(2,()=>L(2,1,0));part(3,()=>L(3,1,0));if(glow){g.globalAlpha=glow;g.globalCompositeOperation='lighter';part(4,()=>L(4,1,0));g.globalAlpha=1;g.globalCompositeOperation='source-over'}}
 // 天輪機神: 輪(回る)・刃(open=開き)・体・光
 function tenrin(g,x,y,k){const N=144,S=k.s||1,L=(i,f)=>{og.clearRect(0,0,160,160);og.globalCompositeOperation='source-over';og.globalAlpha=1;og.drawImage(PIC['images/tenrin.png'],i*N,0,N,N,0,0,N,N);if(k.a&&i<4){og.globalCompositeOperation='source-atop';og.globalAlpha=k.a;og.fillStyle=k.col||'#fff';og.fillRect(0,0,160,160);og.globalAlpha=1}g.save();g.translate(Math.round(x),Math.round(y-82*S));g.scale(S,S);f();g.drawImage(off,0,0,N,N,-77,-62,N,N);g.restore()};
  if(k.wheel)L(1,()=>{g.scale(k.wheel,k.wheel);g.rotate(k.rot||0)});if(k.blade)L(2,()=>g.scale(k.blade,k.blade));if(k.body!==0)L(3,()=>{});if(k.glow){g.globalCompositeOperation='lighter';g.globalAlpha=k.glow;L(4,()=>{});g.globalAlpha=1;g.globalCompositeOperation='source-over'}}
 // 紅月骸竜: 月・翼(open)・骨の体・たましいの火
 function kougetsu(g,x,y,k){const N=144,L=(i,sx,sy,ax,ay)=>{if(sx<=0)return;og.clearRect(0,0,160,160);og.globalCompositeOperation='source-over';og.globalAlpha=1;og.drawImage(PIC['images/kougetsu.png'],i*N,0,N,N,0,0,N,N);if(k.a&&i<4){og.globalCompositeOperation='source-atop';og.globalAlpha=k.a;og.fillStyle=k.col||'#fff';og.fillRect(0,0,160,160);og.globalAlpha=1}g.save();g.translate(Math.round(x)+ax-72,Math.round(y)+ay-N);g.scale(sx,sy);g.drawImage(off,0,0,N,N,-ax,-ay,N,N);g.restore()};
  if(k.moon)L(1,k.moon,k.moon,80,72);if(k.wing)L(2,k.wing,1,80,75);if(k.body)L(3,1,1,72,144);if(k.glow){g.globalCompositeOperation='lighter';g.globalAlpha=k.glow;L(4,1,1,72,144);g.globalAlpha=1;g.globalCompositeOperation='source-over'}}
 // 限定の看板: 5コマの絵(全体・奥・手前・体・光)を部品ごとに。k.back / k.front=[よこ,たて,回し,軸x,軸y]
 function hero(g,id,x,y,k={}){const N=144,L=(i,q)=>{const[sx=1,sy=1,r=0,ax=72,ay=144]=q||[];if(sx<=0||sy<=0)return;og.clearRect(0,0,160,160);og.globalCompositeOperation='source-over';og.globalAlpha=1;og.drawImage(PIC[`images/${id}.png`],i*N,0,N,N,0,0,N,N);if(k.a&&i<4){og.globalCompositeOperation='source-atop';og.globalAlpha=k.a;og.fillStyle=k.col||'#fff';og.fillRect(0,0,160,160);og.globalAlpha=1}g.save();g.translate(Math.round(x)+ax-72,Math.round(y)+ay-N);g.rotate(r);g.scale(sx,sy);g.drawImage(off,0,0,N,N,-ax,-ay,N,N);g.restore()};
  if(k.back!==0)L(1,k.back);if(k.front!==0)L(2,k.front);if(k.body!==0)L(3,k.body);if(k.glow){g.globalCompositeOperation='lighter';g.globalAlpha=k.glow;L(4);g.globalAlpha=1;g.globalCompositeOperation='source-over'}}
 const px=(g,x,y,s,c)=>{g.fillStyle=c;g.fillRect(Math.round(x-s/2),Math.round(y-s/2),s,s)};
 const LAVA=['#fffad0','#ffde70','#ffb040','#ff7e28','#e8541c','#b03012','#5a1408'];
 // 場面の部品
 const ground=(g,H,a,b,gr,ln)=>{const Y=Math.round(H*.7),q=g.createLinearGradient(0,0,0,Y);q.addColorStop(0,a);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(0,0,W,Y);const z=g.createLinearGradient(0,Y,0,H);z.addColorStop(0,gr);z.addColorStop(1,'#050308');g.fillStyle=z;g.fillRect(0,Y,W,H-Y);g.fillStyle=ln;g.fillRect(0,Y,W,2);return Y};
 const bolt=(g,x,y,X,Y,s,col,w)=>{g.strokeStyle=col;g.lineWidth=w;g.lineJoin='miter';g.beginPath();g.moveTo(x,y);const n=7,d=Math.hypot(X-x,Y-y)*.09;for(let i=1;i<n;i++)g.lineTo(x+(X-x)*i/n+(rnd(i*7+s*3)-.5)*d*2,y+(Y-y)*i/n+(rnd(i*5+s*11)-.5)*d);g.lineTo(X,Y);g.stroke()};
 const puff=(g,x,y,a,col,n,w=1)=>{for(let i=0;i<n;i++)px(g,x+(rnd(i+x)-.5)*a*300*w,y-Math.sin(cl(a/.45)*3.14)*(12+rnd(i+3)*34),Math.max(1,6-a*10),col)};
 const ring=(g,x,y,r,ry,col,w)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.ellipse(x,y,Math.max(.1,r),Math.max(.1,ry),0,0,7);g.stroke()};
 const ZC={火:['#fff0a0','#ff7a28','#3a0c08'],水:['#e4faff','#2f9cf0','#061a34'],地:['#ffe8b8','#c07a30','#24140a'],風:['#e8ffe8','#34c07a','#06241a'],光:['#ffffff','#ffd23a','#3a2c08'],闇:['#f0d8ff','#8a3cf0','#140626']};
 // 錬成のはじまり: 素材の色の光が2つ、回りながら重なる → 石の紋章が左右に開く → fin(1体ずつの仕上げ)
 const ren=(len,se,fin,shake)=>({len,se:[[0,'fuse'],[.42,'gate'],...se],draw(g,t,k){const{H,c}=k,z=ZC[c.a],Y=ground(g,H,'#04120c',z[2],'#0c1a14',z[1]),cy=Y-84,col=c.re.map(r=>ZC[r[0]==='#'?'光':BY[r]?BY[r].a:r][1]);
  for(let i=0;i<12;i++){const a=i/12*6.28+t*.6;g.fillStyle=`rgba(127,255,176,${.13*seg(t,.4,.6)})`;g.beginPath();g.moveTo(90,cy);g.lineTo(90+Math.cos(a)*300,cy+Math.sin(a)*300);g.lineTo(90+Math.cos(a+.2)*300,cy+Math.sin(a+.2)*300);g.fill()}
  if(t>.44)fin(g,t,k,Y);
  const op=out(seg(t,.42,.72));if(op<1)for(const s of[-1,1]){g.save();g.translate(90+s*op*130,cy);g.globalAlpha=seg(t,.08,.25);g.beginPath();g.rect(s<0?-70:0,-70,70,140);g.clip();g.fillStyle='#4c5650';g.beginPath();g.arc(0,0,58,0,7);g.fill();g.fillStyle='#6c7a70';g.beginPath();g.arc(-2,-3,53,0,7);g.fill();g.fillStyle='#3c4640';g.beginPath();g.arc(0,0,40,0,7);g.fill();
   const q=seg(t,.2,.42);g.strokeStyle=`rgba(127,255,176,${.25+q*.75})`;g.lineWidth=4;g.beginPath();g.arc(0,0,31,0,7);g.stroke();for(let i=0;i<3;i++){g.beginPath();g.arc(Math.cos(i*2.1-1.57)*15,Math.sin(i*2.1-1.57)*15,15,0,7);g.stroke()}for(let i=0;i<8;i++)px(g,Math.cos(i*.785)*48,Math.sin(i*.785)*48,6,q>.6?'#a8ffc8':'#8a988c');g.fillStyle='#101814';g.fillRect(-1,-60,2,120);g.restore()}
  if(t<.46)for(let j=0;j<2;j++)for(let i=0;i<9;i++){const u=cl((t-i*.012)/.44),r=88*(1-u*u),a=j*3.14+u*8;px(g,90+Math.cos(a)*r,cy+Math.sin(a)*r*.8,13-i*1.2,i<2?'#fff':col[j])}
  const f=t-.42;if(f>0&&f<.16){g.fillStyle=`rgba(200,255,220,${.8*(1-f/.16)})`;g.fillRect(0,0,W,H)}},shake:t=>t>.42&&t<.55?3:shake?.(t)||0});
 // 集結のはじまり: 夜明けの地平から仲間の列が足なみをそろえて来る(who=影の絵) → 旗が立つ → fin(1体ずつ)
 const syu=(len,who,se,fin,shake,night)=>({len,se:[[0,'march'],[.5,'set'],...se],draw(g,t,k){const{H,c}=k,Y=ground(g,H,...night?['#0a0618','#3c1450','#140a1c','#a05ae0']:['#1c0a1e','#c8541c','#2a120c','#ffb84a']),up=out(seg(t,.4,.58));
  g.fillStyle=night?'#e8482c':'#ffe08a';g.beginPath();g.arc(90,Y,54,3.14,6.29);g.fill();for(let i=0;i<9;i++){const a=3.14+(i+.5)*.349;g.fillStyle='#ffd76a30';g.beginPath();g.moveTo(90,Y);g.lineTo(90+Math.cos(a-.08)*260,Y+Math.sin(a-.08)*260);g.lineTo(90+Math.cos(a+.08)*260,Y+Math.sin(a+.08)*260);g.fill()}
  const m=out(seg(t,0,.5));for(let j=0;j<3;j++)for(const s of[-1,1]){const z=34+j*16,x=90+s*(26+j*34)+s*(1-m)*70;mon(g,BY[who],x,Y+4+j*15-(t<.5?Math.abs(Math.sin(t*24+j))*5:0),z,j<2?'#3a1210':'#1c080a',.9-j*.05,s>0)}
  for(const s of[-1,1]){const x=90+s*70,h=150*up;if(h<1)continue;g.fillStyle='#6a4424';g.fillRect(x-2,Y+18-h,4,h);g.fillStyle=ZC[c.a][1];for(let i=0;i<9;i++){const w=Math.sin(t*11+i*.7)*3;g.fillRect(x-s*(4+i*4)-(s>0?4:0),Y+22-h+w,4,34-i)}g.fillStyle='#ffe28a';g.fillRect(x-4,Y+14-h,8,6)}
  if(t>.5)fin(g,t,k,Y);const f=t-.55;if(f>0&&f<.14){g.fillStyle=`rgba(255,236,170,${.7*(1-f/.14)})`;g.fillRect(0,0,W,H)}},shake:t=>t<.5&&(t*7.7%1)<.25?2:shake?.(t)||0});
 // 覚醒のはじまり: 星空の遺跡に、石になった姿が立っている → 光の玉が2つ入る → ひびが広がる → 石がくだける → fin(1体ずつ)
 const star=(g,x,y,r,col,a=0)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=col;g.beginPath();for(let i=0;i<8;i++){const q=i*.7854,s=i%2?r*.34:r;g.lineTo(Math.cos(q)*s,Math.sin(q)*s)}g.fill();g.restore()};
 const body=(g,c,x,y,s,col,a)=>c.hr?hero(g,c.hr,x,y,{col,a}):mon(g,c,x,y,s,col,a);
 const kak=(len,se,fin,shake)=>({len,se:[[.02,'magic'],[.2,'crack'],[.5,'shatter'],...se],draw(g,t,k){const{H,c}=k,z=ZC[c.a],Y=ground(g,H,'#050820','#26347a','#1a2044','#8fa8ff'),B=.52;
  for(let i=0;i<40;i++){const f=.4+.6*Math.abs(Math.sin(t*6+i));g.globalAlpha=f;px(g,rnd(i)*W,rnd(i+50)*(Y-20),i%7?1.5:3,'#fff')}g.globalAlpha=1;
  for(const x of[6,152]){g.fillStyle='#454d74';g.fillRect(x,Y-120+x/3,22,124-x/3);g.fillStyle='#6a749e';g.fillRect(x+2,Y-120+x/3,6,124-x/3);g.fillStyle='#2e3554';for(let j=0;j<5;j++)g.fillRect(x,Y-96+j*24,22,2)}
  g.fillStyle='#59628a';g.fillRect(40,Y+6,100,10);g.fillStyle='#39406a';g.fillRect(32,Y+16,116,12);g.fillStyle='#a8b4e0';g.fillRect(40,Y+6,100,2);
  if(t<B){body(g,c,90,Y+8,140,'#7d859e',.86);for(let j=0;j<2;j++){const u=cl(t/.2);if(u<1){const x=90+(j?1:-1)*92*(1-u),y=Y-60-Math.sin(u*3.14)*46;star(g,x,y,13,z[1],t*9);star(g,x,y,7,'#fff',t*9)}}
   const q=seg(t,.18,.48);if(q>0){g.fillStyle=`rgba(255,255,255,${.28*q})`;g.beginPath();g.arc(90,Y-60,64*q,0,7);g.fill();for(let i=0;i<9;i++){const a=i*.7+.3,r=70*q;g.save();g.shadowColor=z[1];g.shadowBlur=6;bolt(g,90,Y-62,90+Math.cos(a)*r,Y-62+Math.sin(a)*r,i+3,'#fff',2.5);g.restore()}}}
  else{for(let i=0;i<12;i++){const a=i*.5236+t*.5,w=150*(1-seg(t,B+.3,len));g.fillStyle=z[1]+'38';g.beginPath();g.moveTo(90,Y-62);g.lineTo(90+Math.cos(a)*(90+w),Y-62+Math.sin(a)*(90+w));g.lineTo(90+Math.cos(a+.2)*(90+w),Y-62+Math.sin(a+.2)*(90+w));g.fill()}
   fin(g,t,k,Y+8);const e=t-B;if(e<.6)for(let i=0;i<40;i++){const a=rnd(i)*6.3,v=60+rnd(i+4)*260,s=5+rnd(i+8)*11;g.save();g.translate(90+Math.cos(a)*e*v,Y-60+Math.sin(a)*e*v+e*e*330);g.rotate(e*9*(i%2?1:-1));g.fillStyle=['#8a93ac','#646c88','#b4bccf'][i%3];g.fillRect(-s/2,-s/3,s,s*.66);g.restore()}
   if(e<.16){g.fillStyle=`rgba(255,255,255,${.9*(1-e/.16)})`;g.fillRect(0,0,W,H)}}},shake:t=>t>.5&&t<.66?6:t>.3&&t<.5?1.5:shake?.(t)||0});
 // 歯車を1つかく
 const cog=(g,x,y,r,a,c1,c2)=>{if(r<=0)return;g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c1;for(let i=0;i<10;i++){g.rotate(.6283);g.fillRect(-r*.16,-r,r*.32,r*.4)}g.beginPath();g.arc(0,0,r*.78,0,7);g.fill();g.fillStyle=c2;g.beginPath();g.arc(0,0,r*.52,0,7);g.fill();g.fillStyle=c1;g.fillRect(-r*.55,-r*.09,r*1.1,r*.18);g.fillRect(-r*.09,-r*.55,r*.18,r*1.1);g.restore()};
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
  // 鎧炎竜: 赤く焼けた体に、鎧の板が左右から3枚はまって、背中の炎が開く
  gaien:{len:1.5,se:[[0,'quake'],[.42,'attack'],[.6,'attack'],[.78,'smash'],[1.02,'breath'],[1.12,'roar']],draw(g,t,{H}){const Y=ground(g,H,'#140406','#7a2208','#1c0a08','#ff8a2a'),hot=1-seg(t,.86,1.08),w=back(seg(t,1,1.2)),up=out(seg(t,.06,.4));
   for(let i=0;i<60;i++){const q=(rnd(i)+t*(.7+rnd(i+5)))%1;px(g,rnd(i+9)*W,Y+10-q*190,5-q*4,LAVA[(q*6|0)])}
   if(w>0)for(let i=0;i<70;i++){const a=3.5+rnd(i)*2.4,r=(40+rnd(i+4)*90)*w;px(g,84+Math.cos(a)*r,Y-50+Math.sin(a)*r,8*(1-r/150)+1,LAVA[(r/24|0)%6])}
   hero(g,'gaien',90,Y+10+(1-up)*150,{back:[w,w,0,80,80],front:[w,w,0,86,84],a:.92*hot,col:'#ff5a14',glow:seg(t,1.1,1.2)*(.6+.4*Math.abs(Math.sin(t*10)))});
   [[.42,-1,-68],[.6,1,-50],[.78,-1,-30]].forEach(([s,d,y],i)=>{const u=seg(t,s-.2,s);if(u>0&&u<1){g.save();g.translate(90+d*(1-u*u)*130,Y+y);g.rotate(d*(1-u)*2);g.fillStyle='#4a5a72';g.fillRect(-26,-13,52,26);g.fillStyle='#a8bcd8';g.fillRect(-23,-10,46,9);g.fillStyle='#ffd76a';g.fillRect(-26,9,52,4);g.restore()}const e=t-s;if(e>0&&e<.22)for(let j=0;j<26;j++){const a=rnd(j+i*30)*6.3,r=e*(180+rnd(j)*320);px(g,90+Math.cos(a)*r,Y+y+Math.sin(a)*r*.7,6-e*24,LAVA[j%4])}})},shake:t=>[.42,.6,.78].some(s=>t>s&&t<s+.09)?6:t>1.12&&t<1.3?4:0},
  // 毒王蛇: 毒の沼に目が2つ光り、とぐろを巻きながらのび上がり、かんむりが光る
  dokuouja:{len:1.5,se:[[0,'water'],[.3,'poison'],[.62,'poison'],[1.02,'bell'],[1.14,'breath']],draw(g,t,{H}){const Y=ground(g,H,'#0a0414','#3c1258','#1a0828','#b45aff'),u=out(seg(t,.42,.88)),fl=seg(t,1.1,1.16)*(1-seg(t,1.16,1.4));
   for(let i=0;i<7;i++)ring(g,90,Y+18,((t*.8+i/7)%1)*110,((t*.8+i/7)%1)*26,'#b45aff',2);
   for(let i=0;i<44;i++){const q=(rnd(i)+t*(.6+rnd(i+3)*.6))%1,x=rnd(i+7)*W,s=3+rnd(i+2)*8;ring(g,x+Math.sin(q*9+i)*5,Y+26-q*170,s*(1-q*.4),s*(1-q*.4),i%4?'#c77aff':'#8ff05a',2)}
   if(t<.62)for(const s of[-1,1]){const o=seg(t,.1,.24)*(1-seg(t,.5,.62));g.fillStyle=`rgba(143,240,90,${o})`;g.beginPath();g.ellipse(90+s*24,Y-34,17,8*o,s*.35,0,7);g.fill();g.fillStyle=`rgba(20,4,30,${o})`;g.fillRect(88+s*24,Y-41,4,14)}
   if(u>0){g.save();g.beginPath();g.rect(0,0,W,Y+16);g.clip();hero(g,'dokuouja',90+Math.sin(t*22)*(1-u)*16,Y+12+(1-u)*150,{back:[seg(t,.8,1.04)*.7+.3,1,0,66,86],a:.9*(1-seg(t,.84,1.06)),col:'#6a20a0',glow:seg(t,1.04,1.16)*(.5+.5*Math.abs(Math.sin(t*8)))});g.restore()}
   const e=t-1.02;if(e>0&&e<.3)for(let i=0;i<30;i++){const a=i*.21,r=30+e*320;px(g,84+Math.cos(a)*r,Y-98+Math.sin(a)*r,5-e*12,i%2?'#ffd23a':'#8ff05a')}
   if(fl>0){g.fillStyle=`rgba(180,90,255,${fl*.4})`;g.fillRect(0,0,W,H)}},shake:t=>t>.44&&t<.8?2:t>1.14&&t<1.28?5:0},
  // 嵐鯨: いなずまの嵐の海から、水しぶきを上げてはね上がり、どぶんと着水する
  rangei:{len:1.5,se:[[0,'wave'],[.2,'bolt'],[.46,'water'],[.98,'wave'],[1.04,'smash'],[1.14,'bolt']],draw(g,t,{H}){const Y=ground(g,H,'#050a18','#1c3c6a','#0a2a4c','#bfeaff'),u=seg(t,.44,1),jump=Math.sin(u*3.14)*66,in_=out(seg(t,.44,.66)),fl=[.2,.52,1.14].map(s=>t>s?Math.max(0,1-(t-s)*7):0);
   for(let i=0;i<9;i++){g.fillStyle=i%2?'#28344e':'#38486a';g.beginPath();g.ellipse(i*23-4,Y-210+rnd(i)*22+Math.sin(t*3+i)*3,34,20,0,0,7);g.fill()}for(let i=0;i<60;i++){const q=(rnd(i)+t*2.6)%1;g.fillStyle='#9fd8ff70';g.fillRect((rnd(i+4)*220-q*40)|0,q*Y|0,1.5,11)}
   fl.forEach((f,i)=>{if(f>0){bolt(g,[36,140,90][i],Y-200,[56,122,96][i],Y-(i===2?110:0),i+2,'#fff6b0',5*f+1);g.fillStyle=`rgba(220,240,255,${f*.45})`;g.fillRect(0,0,W,H)}});
   if(u>0){g.save();g.beginPath();g.rect(0,0,W,Y+14);g.clip();g.translate(90,Y+10-jump);g.rotate(Math.cos(u*3.14)*-.42*(u<1?1:0));hero(g,'rangei',0,(1-in_)*150,{front:t>1?undefined:0,back:t>1?undefined:0,a:.5*(1-seg(t,.7,.9)),col:'#0a2a5c',glow:seg(t,1.12,1.18)*(.5+.5*Math.abs(Math.sin(t*12)))});g.restore()}
   for(const s of[.44,1]){const e=t-s;if(e>0&&e<.46)for(let i=0;i<70;i++){const v=rnd(i+s*50),x=90+(rnd(i+3)-.5)*(60+e*420);px(g,x,Y+8-Math.sin(e/.46*3.14)*(40+v*110),7-e*11,['#fff','#bfeaff','#4fb4f0'][i%3])}}
   for(let r=0;r<4;r++)for(let i=-1;i<9;i++){const x=i*24+((t*50*(r%2?1:-1))%24),y=Y+12+r*18+Math.sin(t*6+i+r)*3;g.fillStyle=['#7fd0f5','#3d95cf','#22649c','#143f6c'][r];g.beginPath();g.arc(x,y+10,14,3.14,6.28);g.fill()}},shake:t=>t>1&&t<1.2?8:t>.44&&t<.54?3:0},
  // 翼樹竜: 芽が一気に木へのびて、みきが竜の体に。葉の翼が開いて花びらがまう
  yokuju:ren(1.5,[[.46,'grow'],[.7,'grow'],[1,'wind'],[1.12,'roar']],(g,t,k,Y)=>{const u=out(seg(t,.46,.8)),b=seg(t,.74,.98),w=back(seg(t,.96,1.18));
   for(let i=0;i<8;i++){const s=i%2?1:-1,h=out(seg(t,.46+i*.03,.78+i*.03));g.strokeStyle=i%3?'#6a4426':'#8a5c34';g.lineWidth=9-i*.7;g.lineCap='round';g.beginPath();g.moveTo(90,Y+12);g.quadraticCurveTo(90+s*(30+i*7),Y-10-i*5,90+s*(34+i*8)*h,Y+12-(60+i*17)*h);g.stroke();if(h>.7)for(let j=0;j<5;j++)px(g,90+s*(34+i*8)+(rnd(i*5+j)-.5)*30,Y-48-i*17+(rnd(i+j*9)-.5)*26,7*h,['#3ab05a','#7fe07a','#1c7a3c'][j%3])}
   if(b>0){g.save();g.beginPath();g.rect(0,Y+10-160*b,W,170);g.clip();hero(g,'yokuju',90,Y+8,{back:[Math.max(.04,w),1,0,69,72],a:.85*(1-seg(t,.94,1.1)),col:'#6a4426',glow:seg(t,1.08,1.2)*(.5+.5*Math.abs(Math.sin(t*8)))});g.restore()}
   if(t>.96)for(let i=0;i<54;i++){const e=(t-.96)*1.5,a=rnd(i)*6.3+e*3,r=20+e*(60+rnd(i+3)*130);g.fillStyle=['#7fe07a','#ff9cc6','#3ab05a','#ffd0e4'][i%4];g.save();g.translate(90+Math.cos(a)*r,Y-70+Math.sin(a)*r*.9);g.rotate(a*2);g.fillRect(-4,-2,8,4);g.restore()}},t=>t>1.12&&t<1.26?4:0),
  // 暁光機鳳: 朝日の中へ歯車がかみ合い、光の羽が1枚ずつ開く
  gyoukou:syu(1.5,'tateita',[[.56,'cog'],[.74,'cog'],[.92,'beam'],[1.12,'win']],(g,t,k,Y)=>{const u=back(seg(t,.52,.74)),b=out(seg(t,.66,.9)),n=seg(t,.88,1.12);
   cog(g,90,Y-78,70*u,t*3,'#ffcf5a','#7a4a14');cog(g,24,Y-30,34*u,-t*6,'#d89a34','#5a3414');cog(g,156,Y-30,34*u,-t*6+.3,'#d89a34','#5a3414');
   for(let i=0;i<12;i++){const s=i%2?1:-1,j=i>>1,q=out(cl(n*2.4-j*.25)),a=-.25-j*.27;if(q<=0)continue;g.save();g.translate(90+s*14,Y-82);g.rotate(s>0?a:3.14-a);g.fillStyle='#fff2b0';g.beginPath();g.moveTo(18,0);g.lineTo(60*q,-7);g.lineTo((104-j*5)*q,0);g.lineTo(60*q,7);g.fill();g.fillStyle='#ffb83a';g.fillRect(20,-1,(70-j*4)*q,2);g.restore()}
   if(b>0)hero(g,'gyoukou',90,Y+10-(1-b)*160,{back:[Math.max(.05,n),1,0,72,78],front:[1,Math.max(.05,n),0,72,86],a:.95*(1-seg(t,.96,1.18)),col:'#fff4c0',glow:seg(t,1.1,1.2)*(.5+.5*Math.abs(Math.sin(t*9)))});
   if(t>1.08)for(let i=0;i<40;i++){const e=t-1.08,a=i*.157,r=e*(240+rnd(i)*220);px(g,90+Math.cos(a)*r,Y-78+Math.sin(a)*r,6-e*10,i%2?'#fff':'#ffd23a')}},t=>t>1.12&&t<1.22?3:0),
  // 九灯妖狐: きつね火が9つ、輪になって1つずつともる。火が集まって狐のすがたになる
  kyubi:ren(1.5,[[.5,'bell'],[.62,'bell'],[.74,'bell'],[.98,'moan'],[1.14,'breath']],(g,t,k,Y)=>{const cy=Y-72,b=seg(t,.84,1.08);g.fillStyle=`rgba(10,6,34,${.6*out(seg(t,.44,.6))})`;g.fillRect(0,0,W,Y);
   const w=back(seg(t,1,1.2));if(b>0)hero(g,'kyubi',90,Y+8,{back:[Math.max(.1,w),Math.max(.2,w),0,59,102],front:[Math.max(.1,w),Math.max(.2,w),0,53,98],a:.95*(1-seg(t,1.02,1.2)),col:'#a8c4ff',glow:seg(t,1.12,1.22)*(.5+.5*Math.abs(Math.sin(t*8)))});
   for(let i=0;i<9;i++){const s=.48+i*.036,o=out(seg(t,s,s+.1));if(o<=0)continue;const q=seg(t,.86,1.08),a=-1.57+i*.698+q*2.4,r=78*(1-q*.62)+seg(t,1.08,1.3)*52,x=90+Math.cos(a)*r,y=cy+Math.sin(a)*r;for(let j=0;j<9;j++){const v=j/9;px(g,x+Math.sin(t*20+j+i)*2.5*v,y+6-v*24*o,(11-v*9)*o,['#ffffff','#cfe0ff','#8fb0ff','#5a7af0','#3a48c0'][j>>1])}}},t=>t>1.14&&t<1.28?3:0),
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
  // 神殿の王像: 石の大とびらが上がり、金の光の中からせり上がる
  ouzo:{len:1.35,se:[[0,'quake'],[.4,'gate'],[.98,'roar']],draw(g,t,{H,c}){const Y=ground(g,H,'#140c22','#6a4a2c','#3a2a1c','#e8c070'),u=out(seg(t,.35,.75)),r=out(seg(t,.45,.95));
   for(let i=0;i<11;i++){const a=3.14+i*.314+t*.15;g.fillStyle=`rgba(255,220,120,${.22*u})`;g.beginPath();g.moveTo(90,Y-60);g.lineTo(90+Math.cos(a)*300,Y-60+Math.sin(a)*300);g.lineTo(90+Math.cos(a+.13)*300,Y-60+Math.sin(a+.13)*300);g.fill()}
   g.fillStyle='#ffe9a0';g.fillRect(40,Y-170,100,170);g.fillStyle='#fffbe0';g.fillRect(58,Y-160,64,160);g.save();g.beginPath();g.rect(0,0,W,Y+4);g.clip();mon(g,c,90,Y+6+(1-r)*150,150,'#fff2b0',1-seg(t,.82,1.05));g.restore();
   g.save();g.beginPath();g.rect(36,Y-174,108,176);g.clip();for(let y=0;y<6;y++)for(let x=0;x<3;x++){const Q=Y-174+y*30-u*180;g.fillStyle=(x+y)%2?'#7a6448':'#8c7454';g.fillRect(36+x*36,Q,36,30);g.fillStyle='#b89a6c';g.fillRect(36+x*36,Q,36,2);g.fillStyle='#4a3a28';g.fillRect(36+x*36,Q+28,36,2);px(g,54+x*36,Q+15,6,'#e8b84a')}g.restore();
   for(const x of[14,146]){g.fillStyle='#9a8058';g.fillRect(x,Y-190,22,194);g.fillStyle='#d8b87c';g.fillRect(x+2,Y-190,5,194);g.fillStyle='#e8c070';g.fillRect(x-4,Y-196,30,9);g.fillRect(x-4,Y-3,30,9)}
   for(let i=0;i<34;i++)px(g,40+rnd(i)*100,Y-((rnd(i+4)+t*.8)%1)*170,3,i%2?'#ffd76a':'#fff');if(t<.5)for(let i=0;i<14;i++)px(g,rnd(i)*W,(rnd(i+3)+t*2)%1*Y,4,'#8c7454')},shake:t=>t>.3&&t<.8?3:t>.98&&t<1.15?5:0},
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
  // 天輪機神: 大きな輪が回りながらおりて、部品が組み上がり、刃が開いて光がはじける
  tenrin:ren(1.5,[[.48,'cog'],[.72,'smash'],[.95,'cog'],[1.1,'beam'],[1.18,'roar']],(g,t,k,Y)=>{const{H}=k,w=back(seg(t,.46,.74)),b=out(seg(t,.68,.92)),q=back(seg(t,.98,1.16)),fl=seg(t,1.1,1.16)*(1-seg(t,1.16,1.4));
   for(let i=0;i<16;i++){const a=i*.3927+t*.5;g.fillStyle=`rgba(255,226,130,${.05+.24*seg(t,.95,1.2)})`;g.beginPath();g.moveTo(90,Y-70);g.lineTo(90+Math.cos(a)*320,Y-70+Math.sin(a)*320);g.lineTo(90+Math.cos(a+.2)*320,Y-70+Math.sin(a+.2)*320);g.fill()}
   cog(g,16,Y-150,34,t*2,'#6a5428','#2c2210');cog(g,168,Y-120,44,-t*1.6,'#7c6230','#2c2210');cog(g,154,Y-196,24,t*3,'#5a4822','#2c2210');
   tenrin(g,90,Y+8-(1-w)*0,{s:1.12,wheel:Math.max(.05,w*(1+(1-b)*.35)),rot:t*5*(1-seg(t,.95,1.2)*.8),blade:q,body:0,a:.8*(1-seg(t,.8,1))});
   if(t>.62)for(let i=0;i<6;i++){const y0=[0,28,52,78,104,124][i],h=[28,24,26,26,20,20][i],u=out(seg(t,.62+i*.03,.8+i*.03)),d=(i%2?1:-1)*(1-u)*150;g.save();g.beginPath();const T=Y+8-82*1.12-62*1.12;g.rect(0,T+y0*1.12,W,h*1.12+1);g.clip();tenrin(g,90+d,Y+8,{s:1.12,a:1-seg(t,.9,1.1),col:'#d8f8ff',glow:seg(t,1.05,1.15)*(.5+.5*Math.abs(Math.sin(t*9)))});g.restore();if(u>.9&&u<1)for(let j=0;j<4;j++)px(g,60+rnd(i+j)*60,T+y0*1.12+rnd(j)*20,5,'#fff6b0')}
   if(t>1.1){const r=(t-1.1)*520;ring(g,90,Y-74,r,r*.8,`rgba(150,240,255,${1-seg(t,1.1,1.4)})`,5);ring(g,90,Y-74,r*.7,r*.56,`rgba(255,230,130,${1-seg(t,1.1,1.45)})`,4)}
   for(let i=0;i<40;i++){const a=(rnd(i)+t)%1;px(g,rnd(i+3)*W,Y+10-a*230,3,i%3?'#ffe28a':'#9cf0ff')}if(fl){g.fillStyle=`rgba(240,252,255,${fl*.8})`;g.fillRect(0,0,W,H)}},t=>t>.7&&t<.95?3:t>1.1&&t<1.3?6:0),
  // からくり巨兵: 鉄の部品が四方から飛んできて、かみ合う
  kyohei:ren(1.35,[[.5,'cog'],[.62,'smash'],[.74,'smash'],[.86,'smash'],[1.02,'stomp']],(g,t,k,Y)=>{const{c}=k,s=156,V=[[0,0,-1,-.6],[1,0,1,-.6],[0,1,-1,.1],[1,1,1,.1],[0,2,-1,.8],[1,2,1,.8]];cog(g,30,Y-140,46,t*2.4,'#4c5464','#1c2028');cog(g,150,Y-90,58,-t*1.9,'#5c6474','#1c2028');
   V.forEach(([x,y,dx,dy],i)=>{const u=out(seg(t,.5+i*.05,.68+i*.05)),d=(1-u)*170;if(!u)return;g.save();g.beginPath();g.rect(90-s/2+x*s/2+dx*d,Y+6-s+y*s/3+dy*d,s/2+.5,s/3+.5);g.clip();mon(g,c,90+dx*d,Y+6+dy*d,s,'#ffd8a0',.85*(1-seg(t,.72+i*.05,.95+i*.03)));g.restore();const e=t-.68-i*.05;if(e>0&&e<.2)for(let j=0;j<8;j++)px(g,90+(rnd(j+i)-.5)*e*500,Y-s*.8+y*s/3+(rnd(j+9)-.5)*e*300,4,j%2?'#ffe28a':'#fff')});
   if(t>1.02){puff(g,90,Y+8,t-1.02,'#aab4c4',26,1.7);for(const x of[-9,9]){g.fillStyle=`rgba(255,60,40,${seg(t,1.02,1.1)})`;g.fillRect(90+x-3,Y-134,6,4)}}},t=>[.68,.78,.88].some(a=>t>a&&t<a+.06)?3:t>1.02&&t<1.2?7:0),
  // 炎の機翼: 上から火の玉になって落ち、つばさを広げる
  kiyoku:ren(1.3,[[.5,'breath'],[.84,'quake'],[.98,'roar']],(g,t,k,Y)=>{const{c}=k,q=seg(t,.5,.84);if(q<1){const y=Y-260+q*q*240,x=170-q*80;for(let i=0;i<60;i++){const u=rnd(i);px(g,x+u*70+(rnd(i+3)-.5)*30,y-u*150+(rnd(i+5)-.5)*30,10-u*7,LAVA[Math.min(5,u*6|0)])}g.fillStyle='#fff6c0';g.beginPath();g.arc(x,y,20,0,7);g.fill()}
   else{const w=back(seg(t,.86,1.04));for(let i=0;i<70;i++){const a=3.14+rnd(i)*3.14,r=(t-.84)*(200+rnd(i+2)*380);px(g,90+Math.cos(a)*r,Y+6+Math.sin(a)*r*.8+(t-.84)**2*200,6-(t-.84)*8,LAVA[i%5])}g.save();g.translate(90,Y+8);g.scale(.25+w*.75,1);mon(g,c,0,0,152,'#ffd060',1-seg(t,.95,1.12));g.restore()}
   for(let i=0;i<30;i++)px(g,rnd(i)*W,Y+10-((rnd(i+6)+t*1.1)%1)*200,3,LAVA[1+i%3])},t=>t>.84&&t<1.04?7:0),
  // 白銀の守護像: 月の光がさし、石が下から銀にかわる
  ginzo:ren(1.35,[[.5,'gate'],[.7,'mine'],[1.02,'roar']],(g,t,k,Y)=>{const{c}=k,u=seg(t,.6,.98),s=152,b=out(seg(t,.46,.62));g.globalAlpha=.35*b;g.fillStyle='#dfe9ff';g.beginPath();g.moveTo(70,0);g.lineTo(110,0);g.lineTo(160,Y+10);g.lineTo(20,Y+10);g.fill();g.globalAlpha=1;mon(g,c,90,Y+8,s,'#3a3e50',.85);g.save();g.beginPath();g.rect(0,Y+8-s*u,W,s*u+4);g.clip();mon(g,c,90,Y+8,s,'#fff',.35*(1-seg(t,1,1.2)));g.restore();if(u>0&&u<1){g.fillStyle='#fff';g.fillRect(26,Y+8-s*u-1,128,3)}
   for(let i=0;i<30;i++){const a=(rnd(i)+t*.9)%1,x=20+rnd(i+2)*140,y=Y-a*190,z=2+rnd(i+5)*5*Math.abs(Math.sin(t*7+i));g.fillStyle=i%3?'#eaf2ff':'#fff6c0';g.fillRect(x-z,y,z*2,1.5);g.fillRect(x,y-z,1.5,z*2)}if(t>1)for(const r of[40,64,92])ring(g,90,Y+10,r*out(seg(t,1,1.25)),r*.25*out(seg(t,1,1.25)),`rgba(220,235,255,${1-seg(t,1.05,1.35)})`,3)},t=>t>1&&t<1.12?3:0),
  // 紫電の機翼: いなずまがジグザグに走り、通った先に姿が出る
  shiden:ren(1.3,[[.5,'bolt'],[.64,'bolt'],[.78,'bolt'],[1,'roar']],(g,t,k,Y)=>{const{c}=k,P=[[-10,Y-190],[150,Y-140],[26,Y-86],[90,Y-20]];for(let i=0;i<3;i++){const a=t-.5-i*.14;if(a>0&&a<.26){bolt(g,...P[i],...P[i+1],(t*30|0)+i,'#c88aff',7);bolt(g,...P[i],...P[i+1],(t*30|0)+i,'#fff',3)}if(a>0&&a<.12)mon(g,c,P[i+1][0],P[i+1][1]+46,86,'#e8c8ff',.9)}
   if(t>.88){mon(g,c,90,Y+4-Math.sin(t*8)*4,150,'#f4e4ff',1-seg(t,.94,1.12));for(let i=0;i<5;i++)if(((t*18+i*2)|0)%3===0){const a=i*1.257+t*3;bolt(g,90+Math.cos(a)*44,Y-70+Math.sin(a)*40,90+Math.cos(a)*92,Y-70+Math.sin(a)*84,(t*18|0)+i,'#d8a8ff',2)}}for(let i=0;i<26;i++)px(g,rnd(i)*W,(rnd(i+3)*Y+t*60)%Y,2,'#c88aff')},t=>[.5,.64,.78,.92].some(a=>t>a&&t<a+.07)?5:0),
  // ---- 集結
  // 歯車の大将軍: 大きな歯車がかみ合って回り、まん中からふみ出す
  daishogun:syu(1.45,'hagurumahei',[[.6,'cog'],[.86,'stomp'],[1.02,'stomp'],[1.12,'roar']],(g,t,k,Y)=>{const{c}=k,u=back(seg(t,.52,.74));cog(g,90,Y-84,82*u,t*2.2,'#d8a03c','#5a3414');cog(g,90-104*u,Y-30,40*u,-t*4,'#a87428','#3c2410');cog(g,90+104*u,Y-30,40*u,-t*4+.3,'#a87428','#3c2410');if(t>.68){const n=(t>.86)+(t>1.02),s=[112,136,160][n];mon(g,c,90,Y+4+n*8,s,'#2a0c08',.8*(1-seg(t,.8,1.1)));for(const a of[.86,1.02])if(t>a&&t<a+.4)puff(g,90,Y+14,t-a,'#ffcf80',18,1.5)}},t=>[.86,1.02].some(a=>t>a&&t<a+.12)?6:0),
  // 神殿の騎士団長: 剣の道ができ、赤いマントがかけぬけて、剣の光が十字に走る
  danchou:syu(1.4,'eihei',[[.6,'through'],[.84,'attack'],[.96,'attack'],[1.06,'roar']],(g,t,k,Y)=>{const{c}=k,u=out(seg(t,.52,.72));for(let i=0;i<4;i++)for(const s of[-1,1]){const x=90+s*(38+i*18),y=Y+6+i*13,h=(70+i*16)*u;g.save();g.translate(x,y);g.rotate(-s*.45*u);g.fillStyle='#e8f0ff';g.fillRect(-2,-h,4,h);g.fillStyle='#8a98b8';g.fillRect(1,-h,1,h);g.fillStyle='#e8b84a';g.fillRect(-7,-10,14,4);g.restore()}
   if(t>.64){const q=out(seg(t,.64,.86));mon(g,c,90,Y-24+q*36,60+q*94,'#ffe8c0',.8*(1-seg(t,.86,1.05)))}for(const[a,d]of[[.84,1],[.96,-1]]){const e=seg(t,a,a+.1),o=1-seg(t,a+.08,a+.28);if(e>0&&o>0){g.save();g.globalAlpha=o;g.translate(90,Y-70);g.rotate(d*.8);g.fillStyle='#fff';g.beginPath();g.moveTo(-150,0);g.lineTo(-150+300*e,-6);g.lineTo(-150+300*e,6);g.fill();g.restore()}}},t=>t>.96&&t<1.1?4:0),
  // 溶岩の大将: 3体の炎が1つの火柱になり、陣ばおりとかぶとで立つ
  taisho:syu(1.45,'kuma',[[.56,'breath'],[.8,'breath'],[1.04,'quake'],[1.12,'roar']],(g,t,k,Y)=>{const{c}=k,u=out(seg(t,.52,.74)),e=seg(t,1,1.14);if(t>.84)mon(g,c,90,Y+10,158,'#ffd060',1-seg(t,1,1.18));for(let i=0;i<150;i++){const q=(rnd(i)+t*1.6)%1,w=(46-q*20)*u*(1+e*3);if(e>=1)break;px(g,90+(rnd(i+7)-.5)*2*w,Y+14-q*230*u,(9-q*5)*(1-e),LAVA[Math.min(5,q*5+rnd(i+2)|0)])}
   if(t>1.02)for(let i=0;i<50;i++){const a=t-1.02,v=rnd(i)*6.28;px(g,90+Math.cos(v)*a*(120+rnd(i+4)*260),Y-60+Math.sin(v)*a*(90+rnd(i+6)*200)+a*a*260,6-a*8,LAVA[i%5])}for(let i=0;i<24;i++)px(g,rnd(i)*W,Y+10-((rnd(i+6)+t*1.1)%1)*200,3,LAVA[1+i%3])},t=>t>1.02&&t<1.22?7:0),
  // ---- 6弾 赤い月の祭り
  // 月夜の大鎌使い: 三日月が大鎌の刃になり、夜空をひとふりで切りさいて、切れ目から出てくる
  ougamabito:{len:1.45,se:[[0,'bell'],[.5,'through'],[.62,'attack'],[1.02,'roar']],draw(g,t,k){const{H,c}=k,Y=ground(g,H,'#060614','#1c1c4c','#0a0a18','#8a94ff');for(let i=0;i<40;i++)px(g,rnd(i)*W,rnd(i+9)*Y*.9,1+(i%3===0),(t*3+i|0)%3?'#8a94d8':'#fff');
   const u=seg(t,.42,.64),a=-.9+u*u*3.4,r=out(seg(t,0,.4)),cx=90,cy=Y-104;g.save();g.translate(cx+(t>.42?Math.sin(u*3.14)*30:0),cy);g.rotate(a);g.globalAlpha=1-seg(t,.7,.86);g.fillStyle='#fff6c8';g.beginPath();g.arc(0,0,48*r,.75,5.53);g.quadraticCurveTo(-34*r,0,35*r,33*r);g.fill();g.restore();g.globalAlpha=1;
   if(t>.56){const q=out(seg(t,.56,.68)),w=46*out(seg(t,.68,.98)),e=1-seg(t,1.14,1.36);g.save();g.translate(90,Y-72);g.rotate(-.62);g.fillStyle='#000';g.beginPath();g.moveTo(-170*q,0);g.quadraticCurveTo(0,-w*e*1.6,170*q,0);g.quadraticCurveTo(0,w*e*1.6,-170*q,0);g.fill();g.strokeStyle=`rgba(210,220,255,${e})`;g.lineWidth=3;g.stroke();g.restore()}
   if(t>.72){const q=out(seg(t,.72,1.04));mon(g,c,90,Y-26+q*34,70+q*80,'#0a0a20',1-seg(t,.92,1.14))}
   for(let i=0;i<20;i++){const z=((rnd(i)+t*.5)%1);px(g,rnd(i+4)*W,Y+8-z*90,3,i%2?'#5a64c8':'#2c2c70')}},shake:t=>t>.6&&t<.72?6:0},
  // 紅月骸竜: 赤い月がのぼり、骨が集まって組み上がり、つばさを広げて目に火がともる
  kougetsu:ren(1.5,[[.5,'bell'],[.62,'bone'],[.76,'bone'],[.9,'bone'],[1.06,'breath'],[1.16,'roar']],(g,t,k,Y)=>{const{H}=k,m=out(seg(t,.44,.72)),b=seg(t,.6,.94),w=back(seg(t,1,1.18)),fl=seg(t,1.12,1.17)*(1-seg(t,1.17,1.4));g.fillStyle=`rgba(120,10,24,${.55*m})`;g.fillRect(0,0,W,Y);
   const my=Y-70+(1-m)*110,R=112*m;g.fillStyle='#5c0c18';g.beginPath();g.arc(90,my,R+8,0,7);g.fill();g.fillStyle='#c8302c';g.beginPath();g.arc(90,my,R,0,7);g.fill();g.fillStyle='#e8583c';g.beginPath();g.arc(82,my-10,R*.84,0,7);g.fill();for(const[x,y,r]of[[-44,-34,17],[48,-52,11],[58,20,19],[-60,36,13],[4,-80,9]]){g.fillStyle='#a8242a';g.beginPath();g.arc(90+x*m,my+y*m,r*m,0,7);g.fill()}
   for(let i=0;i<44;i++){const d=rnd(i)*.3,u=cl((t-.56-d)/.3);if(u<=0||u>=1)continue;const a=rnd(i+3)*6.28,r=(1-u*u)*150,x=90+Math.cos(a)*r+(rnd(i+5)-.5)*60*u,y=Y-60+Math.sin(a)*r*.9+(rnd(i+8)-.5)*90*u;g.save();g.translate(x,y);g.rotate(a+t*9);g.fillStyle='#4a3a30';g.fillRect(-9,-3,18,6);g.fillStyle='#f4ead0';g.fillRect(-8,-2,16,4);for(const s of[-9,6])g.fillRect(s,-4,4,8);g.restore()}
   if(b>0){g.save();g.beginPath();g.rect(0,Y+8-150*b,W,170);g.clip();kougetsu(g,90,Y+8,{wing:Math.max(.02,w),body:1,a:.9*(1-seg(t,.94,1.12)),col:'#fff0d0',glow:seg(t,1.04,1.14)*(.6+.4*Math.abs(Math.sin(t*9)))});g.restore()}
   if(t>1.08)for(let i=0;i<36;i++){const q=((rnd(i)+t*1.4)%1);px(g,90+(rnd(i+6)-.5)*150,Y+8-q*150,5-q*4,i%3?'#b05cff':'#f0d8ff')}if(fl>0){g.fillStyle=`rgba(255,120,90,${.7*fl})`;g.fillRect(0,0,W,H)}},t=>t>1.14&&t<1.32?7:t>.6&&t<.94&&(t*12%1)<.3?2:0),
  // 大入道: 小さなかげが、画面いっぱいまでふくらむ。目だけが光る
  nyudou:ren(1.35,[[.5,'moan'],[.72,'moan'],[.98,'stomp'],[1.08,'roar']],(g,t,k,Y)=>{const{H,c}=k,u=seg(t,.48,.94),z=30+u*u*240,e=out(seg(t,.98,1.14)),s=Math.round(z*(1-e)+152*e);for(let i=0;i<16;i++){const a=i*.393+t,r=40+u*90;g.fillStyle='#1a0a2c';g.beginPath();g.arc(90+Math.cos(a)*r*1.1,Y-30+Math.sin(a)*r*.5,24+u*18,0,7);g.fill()}
   g.save();g.translate(90,Y+8+(1-e)*u*60);g.scale(s/150,s/150);mon(g,c,0,0,150,'#07030e',1-seg(t,1.04,1.24));g.restore();const l=seg(t,.6,.8)*(1-seg(t,1,1.14));if(l>0){const y=Y+8+(1-e)*u*60-s*.76;for(const q of[-1,1]){g.fillStyle=`rgba(255,220,90,${l})`;g.beginPath();g.ellipse(90+q*s*.1-s*.12,y,s*.055,s*.03*l,0,0,7);g.fill()}}
   for(let i=0;i<26;i++)px(g,rnd(i)*W,Y+10-((rnd(i+2)+t*.7)%1)*150,6-rnd(i+4)*3,i%2?'#4a2470':'#2a1244')},t=>t>.98&&t<1.14?7:0),
  // 月食の精: 太陽に黒い月が重なり、かがやく輪だけが残って、中から出てくる
  gesshoku:ren(1.4,[[.5,'gate'],[.86,'bell'],[1.02,'through']],(g,t,k,Y)=>{const{H,c}=k,u=out(seg(t,.46,.88)),cy=Y-84,e=seg(t,.88,1.02);g.fillStyle=`rgba(4,4,18,${.8*u})`;g.fillRect(0,0,W,Y);for(let i=0;i<24;i++){const a=i*.2618+t*.3,r=74+Math.sin(t*6+i*2)*10+e*40;g.fillStyle=i%2?`rgba(255,226,130,${.5-.2*e})`:`rgba(190,150,255,${.4*u})`;g.beginPath();g.moveTo(90+Math.cos(a-.09)*56,cy+Math.sin(a-.09)*56);g.lineTo(90+Math.cos(a)*r*1.3,cy+Math.sin(a)*r*1.3);g.lineTo(90+Math.cos(a+.09)*56,cy+Math.sin(a+.09)*56);g.fill()}
   g.fillStyle='#fff2b0';g.beginPath();g.arc(90,cy,62,0,7);g.fill();g.fillStyle='#ffd040';g.beginPath();g.arc(90,cy,58,0,7);g.fill();g.fillStyle='#0c0820';g.beginPath();g.arc(90+(1-u)*130,cy-(1-u)*70,57,0,7);g.fill();const f=seg(t,.86,.92)*(1-seg(t,.96,1.2));if(f>0){g.fillStyle='#fff';for(const[w,h]of[[60,5],[5,60],[24,24]]){g.beginPath();g.ellipse(134,cy-42,w*f,h*f,0,0,7);g.fill()}}
   if(t>.94){const q=out(seg(t,.94,1.14));mon(g,c,90,Y-20+q*28,60+q*90,'#fff',1-seg(t,1.04,1.24))}for(let i=0;i<30;i++){const a=rnd(i)*6.28,r=(rnd(i+3)+t*.5)%1*130;px(g,90+Math.cos(a)*r,cy+Math.sin(a)*r,3,i%2?'#ffe890':'#c8a0ff')}},t=>t>.9&&t<1?3:0),
  // 氷骨竜: 氷の柱が下からつき出し、割れて飛びちると、骨の竜が立っている
  hyoukotsu:ren(1.35,[[.52,'mine'],[.64,'mine'],[.76,'mine'],[.98,'break'],[1.08,'roar']],(g,t,k,Y)=>{const{c}=k,b=seg(t,.98,1.3);if(t>.8)mon(g,c,90,Y+8,152,'#dff6ff',b>0?.8*(1-seg(t,1.04,1.24)):.55);
   for(let i=0;i<9;i++){const o=[4,3,5,2,6,1,7,0,8][i],x=90+(o-4)*19,h=[70,104,132,158,176,152,126,98,66][o]*back(seg(t,.5+i*.04,.66+i*.04)),w=15,dx=(o-4)*b*50+(rnd(i)-.5)*b*40,dy=-b*60+b*b*260;if(h<2||b>=1)continue;g.save();g.translate(x+dx,Y+10+dy);g.rotate((o-4)*.06+(o-4)*b*.5);g.globalAlpha=(b>0?1-b:.86);g.fillStyle='#8adcff';g.beginPath();g.moveTo(-w,0);g.lineTo(-w*.8,-h*.8);g.lineTo(0,-h);g.lineTo(w*.8,-h*.74);g.lineTo(w,0);g.fill();g.fillStyle='#e8fbff';g.beginPath();g.moveTo(-w*.6,0);g.lineTo(-w*.5,-h*.76);g.lineTo(0,-h);g.lineTo(-w*.1,0);g.fill();g.fillStyle='#3a9ad8';g.beginPath();g.moveTo(w*.5,0);g.lineTo(w*.5,-h*.7);g.lineTo(w*.8,-h*.74);g.lineTo(w,0);g.fill();g.restore()}
   for(let i=0;i<34;i++)px(g,rnd(i)*W,(rnd(i+3)+t*.7)%1*Y,2+(i%4===0)*2,'#eafaff');if(b>0)puff(g,90,Y+12,b*.32,'#d8f4ff',26,1.4)},t=>t>.98&&t<1.1?6:0),
  // 鬼火の武者: 青い火が1つずつともって輪になり、赤くもえ上がって中から進み出る
  onibi:ren(1.3,[[.5,'set'],[.58,'set'],[.66,'set'],[.74,'set'],[.9,'breath'],[1.04,'roar']],(g,t,k,Y)=>{const{c}=k,e=seg(t,.88,1.02);const fire=(x,y,s,h)=>{for(let j=0;j<12;j++){const q=(rnd(j+x)+t*2.2)%1;px(g,x+(rnd(j+2)-.5)*s*(1-q),y-q*s*1.7,s*.42*(1-q)+1,(h?LAVA:['#f0fbff','#a8e4ff','#5ab4ff','#2f74e8','#1c3ca0'])[Math.min(4,q*5|0)])}};
   if(t>.9){const q=out(seg(t,.9,1.1));mon(g,c,90,Y-14+q*22,84+q*66,'#ff8a30',1-seg(t,1,1.2))}for(let i=0;i<8;i++){if(t<.48+i*.045)continue;const a=i*.785+t*2.4,r=70+e*26;fire(90+Math.cos(a)*r,Y-40+Math.sin(a)*r*.42+(Math.sin(a)>0?20:0),(22+e*20)*(1-seg(t,1.02,1.16)*.8),e>.4)}if(e>0)for(let i=0;i<60;i++){const q=(rnd(i)+t*1.7)%1;px(g,90+(rnd(i+7)-.5)*160,Y+12-q*190*e,(7-4*seg(t,1.02,1.16))*(1-q),LAVA[Math.min(5,q*6|0)])}},t=>t>.9&&t<1.02?5:0),
  // 骨の大王: 骨の山がもり上がり、その上に王が立つ
  honeou:syu(1.45,'honeinu',[[.56,'bone'],[.68,'bone'],[.8,'bone'],[1,'stomp'],[1.1,'roar']],(g,t,k,Y)=>{const{c}=k,u=out(seg(t,.52,.92));if(t>.74)mon(g,c,90,Y+14-u*24+(1-out(seg(t,.74,.98)))*90,146,'#1c0c2c',1-seg(t,.98,1.16));
   for(let i=0;i<70;i++){const l=i%7,x=90+(rnd(i)-.5)*(170-l*18),y=Y+22-l*7*u+(1-out(cl((t-.5-rnd(i+2)*.24)/.2)))*(-190);if(t<.5+rnd(i+2)*.24)continue;g.save();g.translate(x,y);g.rotate(rnd(i+5)*3.1);g.fillStyle='#5a4a3c';g.fillRect(-10,-3,20,6);g.fillStyle=i%3?'#f0e6cc':'#cfc2a4';g.fillRect(-9,-2,18,4);g.fillRect(-10,-4,4,8);g.fillRect(6,-4,4,8);g.restore()}
   if(t>1)for(let i=0;i<26;i++)px(g,rnd(i)*W,Y-((rnd(i+3)+t)%1)*160,3,i%2?'#c88aff':'#fff')},t=>t>1&&t<1.14?6:t>.54&&t<.86?2:0,1),
  // おばけの親分: たいこに合わせてちょうちんがともり、上からどすんと落ちてくる
  oyabun:syu(1.5,'shiroobake',[[.54,'drum'],[.64,'drum'],[.74,'drum'],[.84,'drum'],[1.06,'stomp'],[1.16,'roar']],(g,t,k,Y)=>{const{c}=k;for(let r=0;r<2;r++)for(let i=0;i<4;i++){const n=i+r*4,on=t>.54+i*.1,x=22+i*45.3,y=Y-196+r*44+Math.sin(t*5+i)*3+(i===1||i===2?8:0);g.fillStyle='#3a2418';g.fillRect(x-24,y-15,48,2);if(on){g.fillStyle='#ff9a4040';g.beginPath();g.arc(x,y,24,0,7);g.fill()}g.fillStyle=on?(n%2?'#ffd884':'#ee4630'):'#3a1c28';g.beginPath();g.ellipse(x,y,12,15,0,0,7);g.fill();if(on){g.fillStyle='#fff4c4';g.beginPath();g.ellipse(x-3,y-2,4,8,0,0,7);g.fill()}g.fillStyle='#241410';g.fillRect(x-6,y-16,12,3);g.fillRect(x-6,y+13,12,3)}
   if(t>.86){const q=seg(t,.86,1.06),d=t-1.06,sq=d>0?1-Math.exp(-d*9)*Math.cos(d*26)*.28:1;g.save();g.translate(90,Y+12-(1-q*q)*250);g.scale(2-sq,sq);mon(g,c,0,0,154,'#1c0634',.7*(1-seg(t,1.06,1.24)));g.restore();if(d>0&&d<.4)puff(g,90,Y+14,d,'#d8a8ff',24,1.6)}},t=>t>1.06&&t<1.22?8:0,1),
  // ---- 覚醒: はじめの0.5秒は同じ(石の封印がくだける)。そのあとは1体ずつ
  // 星辰竜: 星がつながって竜の星座になり、翼が開く
  seishin:kak(1.5,[[.72,'bell'],[.84,'bell'],[1.08,'beam'],[1.16,'roar']],(g,t,k,Y)=>{const S=[[30,-150],[58,-122],[90,-134],[122,-122],[150,-150],[132,-84],[90,-70],[48,-84],[66,-30],[114,-30]],L=[[0,1],[1,2],[2,3],[3,4],[3,5],[5,6],[6,7],[7,1],[6,8],[6,9]],w=back(seg(t,1,1.18));
   const b=seg(t,.86,1.1);if(b>0){g.globalAlpha=b;hero(g,'seishin',90,Y,{front:w>.5?undefined:0,a:.95*(1-seg(t,1.02,1.18)),col:'#cfe0ff',glow:seg(t,1.12,1.2)*(.5+.5*Math.abs(Math.sin(t*9)))});g.globalAlpha=1}
   const f=1-seg(t,1.06,1.24);if(f>0){g.globalAlpha=f;L.forEach(([a,c],i)=>{const u=seg(t,.56+i*.035,.66+i*.035);if(u>0){g.strokeStyle='#bcd0ff';g.lineWidth=2.5;g.beginPath();g.moveTo(S[a][0],Y+S[a][1]);g.lineTo(S[a][0]+(S[c][0]-S[a][0])*u,Y+S[a][1]+(S[c][1]-S[a][1])*u);g.stroke()}});S.forEach(([x,y],i)=>{const u=back(seg(t,.54+i*.03,.64+i*.03));if(u>0)star(g,x,Y+y,9*u,'#fff6c0',t*3)});g.globalAlpha=1}
   if(t>1.1)for(let i=0;i<34;i++){const e=t-1.1,a=rnd(i)*6.3;star(g,90+Math.cos(a)*e*(200+rnd(i+2)*260),Y-72+Math.sin(a)*e*(200+rnd(i+2)*260),7-e*10,i%2?'#ffe27a':'#fff',a)}},t=>t>1.14&&t<1.3?5:0),
  // 天翔鳥: 光の羽根を散らして、まっすぐ空へかけ上がり、上から舞いおりる
  amagake:kak(1.45,[[.56,'wind'],[.86,'through'],[1.1,'roar']],(g,t,k,Y)=>{const{c}=k,u=seg(t,.54,.8),d=out(seg(t,.86,1.12));if(u<1)for(let i=4;i>=0;i--){const q=seg(t-i*.025,.54,.8);g.globalAlpha=1-i*.2;mon(g,c,90,Y-q*q*330,140-q*40,'#fff',.4+i*.15)}g.globalAlpha=1;
   for(let i=0;i<5;i++){g.fillStyle='#fff6c055';const x=90+(i-2)*13;g.fillRect(x-2,0,4,Y*(1-seg(t,1,1.2)))}
   if(d>0)mon(g,c,90,Y-(1-d)*260+Math.sin(t*9)*3,150,'#fffbe0',1-seg(t,1.02,1.2));for(let i=0;i<30;i++){const q=(rnd(i)+t*.9)%1,x=rnd(i+3)*W+Math.sin(q*9+i)*14;g.save();g.translate(x,q*Y);g.rotate(Math.sin(q*9+i));g.fillStyle=i%3?'#fff':'#ffe27a';g.fillRect(-6,-2,12,4);g.restore()}},t=>t>1.1&&t<1.22?3:0),
  // 石翼の守護者: 石の板が左右に組みあがって、大きな翼になる
  ishiyoku:kak(1.45,[[.64,'set'],[.74,'set'],[.84,'set'],[.94,'set'],[1.08,'quake']],(g,t,k,Y)=>{const{c}=k;for(let i=0;i<8;i++){const j=i>>1,s=i%2?1:-1,q=back(seg(t,.56+j*.1,.7+j*.1));if(q<=0)continue;g.save();g.translate(90+s*(40+j*15+(1-q)*80),Y-78-j*20);g.rotate(s*(.5-j*.12));g.fillStyle='#6a5232';g.fillRect(-9,-14,18,74-j*5);g.fillStyle='#c8a468';g.fillRect(-9,-14,18,4);g.fillStyle='#96754a';g.fillRect(-6,-8,6,64-j*5);g.restore()}
   mon(g,c,90,Y+(t>1.06?0:-14*(1-seg(t,.95,1.06))),146,'#c8a468',.8*(1-seg(t,.9,1.12)));if(t>1.06)puff(g,90,Y+6,t-1.06,'#e0c890',30,1.7)},t=>t>1.06&&t<1.24?7:0),
  // 彗星獣: 尾をひく火の玉が空を横切り、もどって来て地面にぶつかる
  suisei:kak(1.45,[[.58,'breath'],[1,'smash'],[1.1,'roar']],(g,t,k,Y)=>{const{c}=k,q=seg(t,.56,1),P=u=>[90+Math.sin(u*6.28)*78*(1-u*.3),Y-190+u*u*180];if(q<1){for(let i=16;i>=0;i--){const u=cl(q-i*.022),[x,y]=P(u);px(g,x,y,26-i*1.3,LAVA[Math.min(6,i>>1)])}}else{const e=t-1;mon(g,c,90,Y,152,'#ffd070',1-seg(t,1.06,1.24));for(let i=0;i<54;i++){const a=3.14+rnd(i)*3.14,r=e*(120+rnd(i+3)*320);px(g,90+Math.cos(a)*r,Y+4+Math.sin(a)*r*.8+e*e*220,8-e*14,LAVA[i%5])}ring(g,90,Y+8,e*330,e*80,'#ffb040',4)}},t=>t>1&&t<1.2?9:0),
  // 天の川の竜: 空の光の川がうずをまいて流れ落ち、竜の形になる
  amanogawa:kak(1.5,[[.56,'wave'],[.8,'water'],[1.14,'roar']],(g,t,k,Y)=>{const{c}=k,u=out(seg(t,.54,1));for(let i=0;i<130;i++){const v=i/130;if(v>u)break;const a=v*9.5+t*2.4,r=(1-v)*96+8,x=90+Math.cos(a)*r,y=Y-190+v*170+Math.sin(a)*r*.25;px(g,x+(rnd(i)-.5)*9,y+(rnd(i+9)-.5)*9,2+rnd(i+5)*6,['#fff','#9fd8ff','#5a8cff','#d0b0ff'][i%4])}
   const b=seg(t,.86,1.12);if(b>0){g.save();g.beginPath();g.rect(0,Y-160*b,W,170);g.clip();mon(g,c,90,Y,150,'#bfe4ff',.95*(1-seg(t,1.06,1.24)));g.restore()}for(let r=0;r<2;r++)for(let i=-1;i<9;i++){g.fillStyle=r?'#2a5cc8':'#8fc8ff';g.beginPath();g.arc(i*24+(t*60*(r?-1:1))%24,Y+20+r*16,13,3.14,6.28);g.fill()}},t=>t>1.14&&t<1.26?4:0),
  // 夜天竜: 星が1つずつ消えて真っ暗になり、目だけが光ってから、紫の月の前に姿を出す
  yaten:kak(1.5,[[.6,'moan'],[1.04,'bell'],[1.14,'roar']],(g,t,k,Y)=>{const{c,H}=k,n=out(seg(t,.54,.76))*(1-seg(t,1.04,1.14)*.75);g.fillStyle=`rgba(4,0,14,${n})`;g.fillRect(0,0,W,H);const m=back(seg(t,1.02,1.18));if(m>0){g.fillStyle='#8a3cf0';g.beginPath();g.arc(90,Y-76,66*m,0,7);g.fill();g.fillStyle='#d8a8ff';g.beginPath();g.arc(90,Y-76,58*m,0,7);g.fill()}
   if(t<1.06)for(const s of[-1,1]){const o=seg(t,.78,.86)*(Math.abs(t-.95)<.02?0:1);g.fillStyle=`rgba(255,70,120,${o})`;g.beginPath();g.ellipse(90+s*17,Y-104,10,4.5*o,s*.4,0,7);g.fill()}else mon(g,c,90,Y,154,'#12041e',1-seg(t,1.12,1.3))
  },t=>t>1.14&&t<1.3?5:0),
  // 北辰獅子: 北の星が1つ強く光り、七つ星が落ちてきてたてがみになる
  hokushin:kak(1.5,[[.58,'bell'],[.8,'beam'],[1.02,'smash'],[1.12,'roar']],(g,t,k,Y)=>{const n=back(seg(t,.56,.72)),w=back(seg(t,.98,1.14)),b=seg(t,.84,1.02);star(g,90,Y-176,34*n*(1-seg(t,1.1,1.4)*.4),'#fff6c0',t);star(g,90,Y-176,18*n,'#fff',-t);
   if(b>0)hero(g,'hokushin',90,Y+(1-out(b))*-40,{back:[Math.max(.05,w),Math.max(.05,w),0,72,65],a:.95*(1-seg(t,1,1.16)),col:'#fff2b0',glow:seg(t,1.1,1.2)*(.5+.5*Math.abs(Math.sin(t*9)))});
   for(let i=0;i<7;i++){const u=seg(t,.7+i*.035,.94+i*.02);if(u>0&&u<1){const a=i*.9,x=90+Math.cos(a)*44*u,y=Y-176+u*u*100+Math.sin(a)*30*u;for(let j=0;j<5;j++)px(g,x,y-j*9,6-j,'#ffe27a');star(g,x,y,10,'#fff',t*8)}}const e=t-1.02;if(e>0&&e<.4)for(let i=0;i<7;i++)star(g,90+Math.cos(i*.9)*e*300,Y-76+Math.sin(i*.9)*e*300,12-e*28,'#ffe27a',t*5)},t=>t>1.02&&t<1.2?6:0),
  // 星鉄の大巨人: 流れ星の鉄が次々に落ちて体に組みあがり、こぶしを打つ
  kyojin:{len:1.45,se:[[.1,'attack'],[.28,'attack'],[.46,'attack'],[.64,'attack'],[.98,'stomp'],[1.1,'roar']],draw(g,t,{H,c}){const Y=ground(g,H,'#070a24','#3a4a9a','#20284e','#c8d8ff');for(let i=0;i<36;i++){g.globalAlpha=.4+.6*Math.abs(Math.sin(t*5+i));px(g,rnd(i)*W,rnd(i+50)*Y,i%6?1.5:3,'#fff')}g.globalAlpha=1;
   const T=[.1,.28,.46,.64],n=T.filter(a=>t>=a).length;if(n){g.save();g.beginPath();g.rect(0,Y+8-[0,40,80,116,170][n],W,180);g.clip();mon(g,c,90,Y+8,158,'#9fb4e8',1-seg(t,.78,1));g.restore()}
   T.forEach((s,i)=>{const u=seg(t,s-.1,s),x=90+(i%2?1:-1)*26,y=Y-[20,60,96,130][i];if(u>0&&u<1)for(let j=0;j<8;j++)px(g,x+(1-u)*(i%2?90:-90)+j*(i%2?7:-7),y-(1-u)*190-j*13,20-j*2,['#fff','#fff2b0','#ffc85a','#ff8a3a'][j>>1]);const e=t-s;if(e>0&&e<.24)for(let j=0;j<20;j++){const a=rnd(j+i*9)*6.3,r=e*(140+rnd(j)*240);px(g,x+Math.cos(a)*r,y+Math.sin(a)*r,6-e*22,j%2?'#ffe27a':'#fff')}});
   if(t>.98){puff(g,90,Y+10,t-.98,'#c8d4ff',30,1.8);ring(g,90,Y+12,(t-.98)*340,(t-.98)*80,'#fff2b0',4)}},shake:t=>[.1,.28,.46,.64].some(s=>t>s&&t<s+.07)?4:t>.98&&t<1.16?8:0},
 };
 const of=c=>SCENE[c.id]||(c.s===1&&!c.ex?one:null),has=c=>!!of(c);
 // 1枚の演出を流す。from=とちゅうから(短い版)。hold=その秒で止める(見本用)
 async function play(c,{again,hold}={}){const S=of(c);if(!S)return;const from=again&&S!==one?S.len-.6:0;try{await Promise.all(load(c).map(i=>i.decode()))}catch{}
  const e=document.createElement('div'),v=document.createElement('canvas'),H=Math.round(W*innerHeight/innerWidth),g=v.getContext('2d');v.width=W;v.height=H;g.imageSmoothingEnabled=false;e.className='rite';e.dataset.c=c.id;e.append(v);const n=document.createElement('div');n.className='rite__n';n.innerHTML=furi(c.name);e.append(n);document.body.append(e);
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,at=hold??(calm?S.len-.1:null),ts=[];let on=true;const t0=performance.now();
  const paint=t=>{g.setTransform(1,0,0,1,0,0);S.draw(g,t,{H,W,c,mon,haryu,px,rnd,seg,out,back,cl});const q=S.shake?.(t)||0;v.style.transform=q?`translate(${(Math.random()-.5)*q*2}px,${(Math.random()-.5)*q*2}px) scale(1.03)`:'';n.classList.toggle('on',t>=S.len-.5)};
  if(at!=null)paint(at);else{const f=()=>{if(!on)return;paint(Math.min(S.len,from+(performance.now()-t0)/1000));requestAnimationFrame(f)};f()}
  for(const[s,x]of S.se)if(s>=from)ts.push(setTimeout(()=>SE.play(x),(calm?0:s-from)*1000));
  if(hold!=null)return e;await Promise.race([wait((calm?.7:S.len-from)*1000+120),new Promise(r=>e.onclick=r)]);on=false;ts.forEach(clearTimeout);e.remove()}
 return{has,play,load,SCENE,one}})();
