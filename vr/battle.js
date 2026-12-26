// VRの1対1の戦い。決まりの計算は engine.js のまま。ここは見せ方と操作だけ
import * as THREE from './lib/three.module.js';
import{got,drawArt,monster}from'./vox.js';
import{Panel,text,sprite,rr,FONT}from'./ui.js';
import{arena,perch,POS}from'./arena.js';
import{set,keep,HAND,view,clampView,clampHand,clampPos}from'./prefs.js';
import{graveyard}from'./grave.js';
import{gaze}from'./gaze.js';
import{effects,fxOf,ROCK,GOLD,FX}from'./fx.js';
import{fighter}from'./fight.js';
import{cries}from'./cry.js';
const AC={火:'#d8432a',水:'#2f7fd6',地:'#9a6a2c',風:'#2f9a5c',光:'#d9a514',闇:'#7440a8'};
const ease=k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2,out=k=>1-Math.pow(1-k,3);
// カードのおもて・うら
const faces={};let backT=null;
const cvTex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
const tcol=c=>c.t==='モンスター'?AC[c.a]||'#777':c.t==='魔法'?'#1f8f86':'#a83a78';
function paint(x,c,W,H){rr(x,0,0,W,H,16);x.fillStyle='#1b1526';x.fill();rr(x,6,6,W-12,H-12,12);x.fillStyle=tcol(c);x.fill();x.fillStyle='rgba(12,8,22,.72)';x.fillRect(14,14,W-28,44);let s=30;x.font=`800 ${s}px ${FONT}`;while(x.measureText(c.name).width>W-40&&s>14){s--;x.font=`800 ${s}px ${FONT}`}text(x,c.name,W/2,36-s*.62,{size:s,align:'center',ruby:false});
 x.fillStyle='#241c36';x.fillRect(14,62,W-28,W-28);drawArt(x,c,20,68,W-40,W-40);const y=W+40;x.fillStyle='rgba(12,8,22,.78)';x.fillRect(14,y,W-28,H-y-14);
 if(c.t==='モンスター'){text(x,'攻'+c.p,24,y+2,{size:33,color:'#ffd9a0',ruby:false});text(x,'守'+c.g,W-24,y+2,{size:33,color:'#bfe0ff',align:'right',ruby:false});if(c.s)for(let i=0;i<c.s;i++){x.fillStyle='#ffd46a';x.beginPath();x.arc(W/2+(i-(c.s-1)/2)*22,y+58,8,0,7);x.fill()}else text(x,c.a,W/2,y+40,{size:24,align:'center',ruby:false})}else text(x,c.t+(c.k&&c.k!=='通常'?'・'+c.k:''),W/2,y+16,{size:30,align:'center',ruby:false})}
const face=c=>faces[(c.key||c.id)]??=cvTex(256,372,(x,W,H)=>paint(x,c,W,H));
const back=()=>backT??=cvTex(256,372,(x,W,H)=>{rr(x,0,0,W,H,16);x.clip();const i=got['images/card-back.png'];x.imageSmoothingEnabled=false;x.fillStyle='#33254f';x.fillRect(0,0,W,H);if(i)x.drawImage(i,0,0,W,H);x.lineWidth=12;x.strokeStyle='#c9973c';x.strokeRect(4,4,W-8,H-8)});
const EDGE=new THREE.MeshLambertMaterial({color:0xb89a5c}),matF={},bm=t=>matF[t.uuid]??=new THREE.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.35});
const UB=new THREE.BoxGeometry(.9,1,.7),HM=new THREE.MeshBasicMaterial({visible:false}),HE=new THREE.PlaneGeometry(.186,.263);
const SG={};const slab=(w,d,c,hid)=>{let g=SG[w+'/'+d];if(!g){g=SG[w+'/'+d]=new THREE.BoxGeometry(w,w*1.453,d);g.clearGroups();g.addGroup(0,24,0);g.addGroup(24,6,1);g.addGroup(30,6,2)/* ふち4面を1回で描く */}return new THREE.Mesh(g,[EDGE,bm(c?face(c):back()),bm(back())])};// +z がおもて
const blobTex=()=>cvTex(64,64,x=>{const q=x.createRadialGradient(32,32,4,32,32,31);q.addColorStop(0,'rgba(0,0,0,.62)');q.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=q;x.fillRect(0,0,64,64)});

export function battle(app,o){const{scene}=app,base=new THREE.Group(),root=new THREE.Group(),me=new THREE.Group(),A=arena();scene.add(base);base.add(root,me);root.add(A.g);me.add(perch());scene.fog=new THREE.Fog(0x241a3a,14,46);
 const SP=()=>window.VSPD??1;let dead=false,G=null,MY=false,busy=true,SEL=null,resolveTurn=null,fail=null,T=0,hov=null,ended=false;
 // ---- 時間(コマに合わせて進む)と、待っている約束(やめた時に全部ほどく)
 const tws=new Set(),waits=new Set();
 const pend=f=>new Promise((ok,ng)=>{if(dead)return ng(new Over());const w={ng};waits.add(w);f(v=>{waits.delete(w);ok(v)})});
 const tw=(ms,f)=>pend(ok=>tws.add({t:0,ms:Math.max(1,ms*SP()),f,ok})),wait=ms=>tw(ms,()=>{});
 const later=(ms,f)=>tw(ms,()=>{}).then(f).catch(()=>{}),play=(ms,f)=>tw(ms,f).catch(()=>{});let duel=0,FF=1;
 // ---- 見る所。盤のほうを段で動かす(暗くしてから切りかえるので、酔いにくい)
 const Y=new THREE.Vector3(0,1,0),HD=new THREE.Vector3(),HQ=new THREE.Quaternion(),CZ=-3.75;let hy=0,hyT=0,facing=[];
 // 動いている間だけ、見えるはしを暗くする(酔いにくくする)
 const veil=(()=>{const g=new THREE.SphereGeometry(1,32,24),p=g.attributes.position,c=new Float32Array(p.count*4);for(let i=0;i<p.count;i++){const a=Math.acos(Math.max(-1,Math.min(1,-p.getZ(i))))*57.3,k=Math.max(0,Math.min(1,(a-27)/20));c.set([.035,.025,.08,k*k*(3-2*k)],i*4)}g.setAttribute('color',new THREE.BufferAttribute(c,4));return new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,transparent:true,opacity:0,depthTest:false,depthWrite:false,fog:false}))})();veil.renderOrder=99;veil.visible=false;veil.frustumCulled=false;scene.add(veil);
 let VW=view();
 const applyView=()=>{const a=VW.az*Math.PI/180;root.rotation.y=-a;const v=new THREE.Vector3(0,0,CZ).applyAxisAngle(Y,-a);root.position.set(-v.x-VW.x,hy-VW.e,-v.z-VW.d);me.position.y=hy-1.6;for(const m of facing)m.rotation.y=a;foeL.mesh.position.y=lifeBox.position.y=lifeRing.position.y=Math.max(VW.e,2.45);base.updateMatrixWorld(true)};
 // 頭の高さと向きに合わせる(すわっていても、立っていても、同じ見え方)
 const recenter=()=>{const c=app.headCam();c.getWorldPosition(HD);if(HD.y<.3)return false;c.getWorldQuaternion(HQ);const f=new THREE.Vector3(0,0,-1).applyQuaternion(HQ);base.position.set(HD.x,0,HD.z);base.rotation.y=Math.hypot(f.x,f.z)>.2?Math.atan2(-f.x,-f.z):0;hy=HD.y;applyView();return true};
 // 左スティック=歩く(前後左右) 右スティック=見る角度(上下)・盤のまわり(左右)。ゆっくり動きだして、ゆっくり止まる
 const vel=[0,0,0,0];let moved=false;const RD=Math.PI/180;
 const walk=(dt,w)=>{let sp=0;for(let i=0;i<4;i++){vel[i]+=(w[i]-vel[i])*Math.min(1,dt*(w[i]?3.5:9));if(!w[i]&&Math.abs(vel[i])<.02)vel[i]=0;sp=Math.max(sp,Math.abs(vel[i]))}
  if(sp){const v={...VW};v.x+=vel[0]*1*dt;v.d+=vel[1]*1.1*dt;v.az+=vel[2]*26*dt;if(vel[3]){const r=Math.hypot(v.e,v.d),a=Math.max(14*RD,Math.min(56*RD,Math.atan2(v.e,v.d)-vel[3]*15*RD*dt));v.e=r*Math.sin(a);v.d=r*Math.cos(a)}VW=clampView(v);applyView();moved=true}
  else if(moved){moved=false;set.view={e:+VW.e.toFixed(3),d:+VW.d.toFixed(3),x:+VW.x.toFixed(3),az:+VW.az.toFixed(1)};keep()}
  const o=veil.material.opacity+(Math.min(1,sp*1.4)*.92-veil.material.opacity)*Math.min(1,dt*7);veil.material.opacity=o;veil.visible=o>.02};
 // ---- 粒・技・鳴き声・戦いの動き(どれも、カードの決まりを知らない部品)
 const EF=effects(root,{tw,play,later,wait:ms=>play(ms,()=>{})},()=>root.worldToLocal(HD.clone())),{burst,ring,beam,rt,flat}=EF,CR=app.cries??=cries();CR.open();
 const bt=blobTex(),blobM=new THREE.MeshBasicMaterial({map:bt,transparent:true,depthWrite:false});
 const add=EF.add;
 const se=n=>{try{CR.sfx(n)||SE.play(n)}catch{}};
 const buzzAll=(v,ms)=>{for(const h of app.hands)app.buzz(h,Math.min(1,v),ms)},godOn=()=>[...units.values()].some(u=>u.c.god);
 const cry=(u,m,v)=>CR.play({kind:u.d.kind,S:u.d.S,id:u.c.id},m,root.localToWorld(mid(u)),v);
 const FT=fighter({T:{tw,play,later,wait:ms=>play(ms,()=>{})},fx:EF,cry,se,buzz:buzzAll,dim:v=>A.setDim(Math.max(v,godOn()?.45:0))});
 // 戦いの間、その子を「うごき中」にする
 const engage=u=>{if(!u.fg){u.fg=1;u.busy++}u.def=u.face&&u.m.pos==='def'};
 const settle=()=>{for(const u of units.values())if(u.fg&&!u.ep)FT.calm(u)};
 // ---- 板
 const panels=new Set();/* 動かせる板。下の金の棒をつかむ。動かした物は、その場所をおぼえる */const MOV=new Set(['side','info','msg','menu','grid','mic']),TILT=(y,r)=>-Math.atan2(1.56-y,r)*.8,GB=new THREE.BoxGeometry(.2,.018,.012),GE=new THREE.BoxGeometry(.03,.034,.02),GH=new THREE.BoxGeometry(.32,.075,.05),bm0=[0xc9973c,0xfff0b0].map(c=>new THREE.MeshBasicMaterial({color:c,depthTest:false,transparent:true,fog:false}));
 const handle=(p,k=1)=>{const g=new THREE.Group();for(const x of[0,-.1,.1]){const m=new THREE.Mesh(x?GE:GB,bm0[0]);m.position.x=x;g.add(m)}g.scale.setScalar(k);g.position.set(0,-p.h/2-.036*k,.004);const box=new THREE.Mesh(GH,new THREE.MeshBasicMaterial({visible:false}));box.userData.pick={k:'bar',nm:p.name,p};g.add(box);p.bar=g;p.box=box;p.mesh.add(g);return p};
 const place=(p,az,y,r,tilt=0)=>{p.def=[az,y,r,tilt];const s=MOV.has(p.name)&&set.pos[p.name];if(s){({az,y,r}=clampPos(p.name,s));tilt=TILT(y,r)}const a=az*Math.PI/180;p.mesh.position.set(Math.sin(a)*r,y,-Math.cos(a)*r);p.mesh.rotation.set(0,-a,0,'YXZ');p.mesh.rotation.x=tilt;return p};
 const mk=(n,w,h,px)=>{const p=new Panel(n,w,h,px);panels.add(p);(n==='flife'||n==='act'?root:me).add(p.mesh);if(n==='menu'||n==='grid'||n==='act'||n==='info'){p.mesh.renderOrder=12;p.mesh.material.depthTest=false}if(MOV.has(n)){handle(p,n==='msg'?3.6:1);p.bar.traverse(m=>m.renderOrder=p.mesh.renderOrder+1)}return p},drop=p=>{panels.delete(p);p.free()};
 const msgP=mk('msg',3.4,.5,300);msgP.mesh.scale.setScalar(.56);place(msgP,0,2.02,3);msgP.mesh.visible=false;let msgT=0;
 const log=t=>{msgP.draw((c,W,H)=>{rr(c,4,4,W-8,H-8,26);c.fillStyle='rgba(22,16,36,.82)';c.fill();let s=46;const w=t=>{c.font=`800 ${s}px ${FONT}`;return c.measureText(t).width};while(w(t)>W-70&&s>28)s-=2;text(c,t,W/2,w(t)>W-60?0:H/2-s*1.15,{size:s,align:'center',maxW:W-60,lh:1.5})});msgT=T+3.2;msgP.mesh.visible=true};
 const LP=[8000,8000];const lifeN=(c,v,x,y,s,col)=>text(c,String(Math.round(v)),x,y,{size:s,align:'center',ruby:false,color:col,edge:'#1a1028'});
 const foeL=mk('flife',2.1,.62,320);foeL.mesh.scale.setScalar(1.75);foeL.mesh.position.set(0,3.6,-8.2);const dF=()=>foeL.draw((c,W,H)=>{text(c,o.who.name,W/2,0,{size:44,align:'center',color:'#ffd0c0',edge:'#1a1028'});lifeN(c,LP[1],W/2,72,112,LP[1]<=2000?'#ff7a5a':'#fff')});
 const side=place(mk('side',.46,.42,980),52,1.02,1.02,-.4);const dS=()=>side.draw((c,W,H)=>{side.bg();text(c,'自分のライフ',W/2,6,{size:26,align:'center',color:'#bfe0ff'});lifeN(c,LP[0],W/2,58,92,LP[0]<=2000?'#ff7a5a':'#fff');if(MY&&!busy&&!SEL)side.button('end',24,176,W-48,130,'ターン終了',{main:true,size:44});else text(c,MY?'':'相手のターン',W/2,196,{size:34,align:'center',color:'#c9bfe6'});side.button('set',24,320,W/2-32,74,'設定',{size:28});side.button('quit',W/2+8,320,W/2-32,74,'やめる',{size:28})});
 // くわしい表示: 大きなカードと、効果の全文
 const info=mk('info',.94,.56,860);info.mesh.visible=false;let infoC=null;
 const dI=(c,m,az=30)=>{const k=c?(c.key||c.id)+(m?G.atk(m)+'/'+G.def(m)+m.pos:''):null;if(k===infoC)return;const was=infoC;infoC=k;info.mesh.visible=!!c;if(!c)return;place(info,az,1.64,1.12);if(!was)play(130,q=>info.mesh.scale.setScalar(.75+.25*out(q)));
  info.draw((x,W,H)=>{info.bg();x.save();x.translate(24,26);x.scale(1.16,1.16);paint(x,c,256,372);x.restore();const X=344,ww=W-X-26;let y=18;
   if(c.t==='モンスター'){const a=m?G.atk(m):c.p,g=m?G.def(m):c.g,cl=(v,o)=>v>o?'#9aff9a':v<o?'#ff9a8a':'#fff';text(x,'攻',X,y,{size:34,color:'#ffd9a0',ruby:false});text(x,a,X+42,y-6,{size:46,color:cl(a,c.p),ruby:false});text(x,'守',X+ww/2,y,{size:34,color:'#bfe0ff',ruby:false});text(x,g,X+ww/2+42,y-6,{size:46,color:cl(g,c.g),ruby:false});y+=62}
   else{text(x,c.t+(c.k?'・'+c.k:''),X,y,{size:34,color:'#ffd46a',ruby:false});y+=58}
   if(m&&m.pos==='def'){text(x,'守備表示',X,y-8,{size:24,color:'#a9d4ff'});y+=44}
   const T=c.tx||'とくべつな力はないが、力が強い。',mm=document.createElement('canvas').getContext('2d');let z=42;while(z>20&&text(mm,T,0,0,{size:z,maxW:ww,lh:1.72})>H-y-24)z--;text(x,T,X,y,{size:z,maxW:ww,lh:1.72})})};
 // ---- えらぶ窓。返すのは番号(やめるは -1)
 // 窓は重ねられる(罠を聞かれている間でも、やめる窓を上に出せる)。いちばん上だけ見えて、押せる
 let ask=null,asks=[];const top=()=>{ask=asks.at(-1)||null;for(const a of asks)a.p.mesh.visible=a===ask},push=a=>{const i=asks.findIndex(x=>x.quit);i>=0&&!a.quit?asks.splice(i,0,a):asks.push(a);top();return a},rm=a=>{asks=asks.filter(x=>x!==a);drop(a.p);top()};
 const menu=(t,c,note,bs,{cancel=true,az=-20,y=1.36,q=false}={})=>pend(ok=>{const w=c?.92:.74,h=Math.max(c?.6:0,.2+(note?.1:0)+bs.length*.135+(cancel?.12:0)),p=place(mk('menu',w,h,860),az,y,.92);const L=c?.36*860:0;
  p.draw((x,W,H)=>{p.bg();if(c){x.save();x.translate(26,40);x.scale(1.06,1.06);paint(x,c,256,372);x.restore()}const X=L+24,ww=W-X-28;let y=text(x,t,X+ww/2,8,{size:30,align:'center',maxW:ww,color:'#ffd46a'})+12;if(note)y=text(x,note,X+ww/2,y-6,{size:22,align:'center',maxW:ww,color:'#ffb49a'})+10;bs.forEach((b,i)=>{p.button('b'+i,X,y,ww,98,b,{main:i===0,size:32});y+=112});if(cancel)p.button('x',X,y,ww,78,'やめる',{size:28})});
  const done=v=>{if(!asks.includes(me))return;rm(me);ok(v)},me=push({p,cancel:cancel?()=>done(-1):null,press:id=>done(id==='x'?-1:+id.slice(1)),quit:q})});
 // カードをならべて選ぶ
 const grid=(t,opts,cancel=false)=>pend(ok=>{let pg=0;const N=10,p=place(mk('grid',1.5,.98,760),0,1.42,1.28);const cd=o=>o.c||(o.b?.face&&o.b.c);
  const dr=()=>p.draw((x,W,H)=>{p.bg();text(x,t,W/2,8,{size:34,align:'center',color:'#ffd46a',maxW:W-60});const l=opts.slice(pg*N,pg*N+N),tx=l.some(o=>!cd(o));if(tx)l.forEach((o,i)=>p.button('g'+(pg*N+i),60,100+i*112,W-120,98,cd(o)?.name||o.no||'伏せカード',{size:32}));
   else{const cw=182,gh=264,n=Math.min(5,l.length);l.forEach((o,i)=>{const X=W/2-n*(cw+22)/2+i%5*(cw+22)+11,Y=(l.length>5?92:200)+(i/5|0)*(gh+22),id='g'+(pg*N+i),hid=o.face===false&&o.owner!==undefined&&G.ctrl(o)?.i!==0;x.save();x.translate(X,Y);if(p.hov===id){x.fillStyle='#fff6d0';rr(x,-8,-8,cw+16,gh+16,14);x.fill()}x.scale(cw/256,cw/256);if(hid)x.drawImage(back().image,0,0,256,372);else paint(x,cd(o),256,372);x.restore();if(o.pos&&!hid)text(x,o.owner!==undefined&&G.ctrl(o)?.i===1?'相手':'自分',X+cw/2,Y+gh-60,{size:24,align:'center',edge:'#000'});p.btns.push({id,x:X,y:Y,w:cw,h:gh})})}
   if(opts.length>N)p.button('n',W-210,H-86,180,68,'つぎ',{size:28});if(cancel)p.button('x',W/2-110,H-86,220,68,'やめる',{size:28})});dr();
  const done=v=>{if(!asks.includes(me))return;rm(me);ok(v)},me=push({p,cancel:cancel?()=>done(-1):null,press:id=>{if(id==='n'){pg=(pg+1)%Math.ceil(opts.length/N);dr()}else done(id==='x'?-1:+id.slice(1))}})});
 const banner=async(t,col,ms=900)=>{const s=sprite(3.2,.8,300,(c,W,H)=>text(c,t,W/2,H*.08,{size:118,align:'center',color:col,edge:'#1a1028'}));s.position.set(0,1.72,-3.4);me.add(s);await tw(ms,k=>{const e=k<.2?out(k/.2):1;s.scale.set(3.2*(.6+.4*e),.8*(.6+.4*e),1);s.material.opacity=k<.8?e:1-(k-.8)/.2}).finally(()=>s.userData.free())};
 // ---- 場の物。u(番号)で見分けて、engine の様子に合わせる
 const units=new Map(),setsM=new Map(),handM=new Map(),killed=new Set(),sac=new Set();
 const vpos=(m,i,s)=>m.c.god?new THREE.Vector3(i?0:-6.2,0,i?-11.2:-6.4):new THREE.Vector3(...POS.mon(i,s)),yaw=u=>u.c.god?(u.i?0:.55):FT.yawTo(u,new THREE.Vector3(0,0,u.i?1:-1),.95);
 const labelDraw=u=>{const m=u.m,k=[G.atk(m),G.def(m),m.pos,m.poison,m.lock>=G.turn&&m.ice,m.god].join();if(u.lk===k)return;u.lk=k;u.label.userData.draw((c,W,H)=>{rr(c,2,2,W-4,H-4,18);c.fillStyle='rgba(18,12,30,.8)';c.fill();const d=m.pos==='def';text(c,(d?'守':'攻')+(d?G.def(m):G.atk(m)),W/2,H/2-37,{size:52,align:'center',ruby:false,color:d?'#a9d4ff':G.atk(m)>m.c.p?'#9aff9a':G.atk(m)<m.c.p?'#ff9a8a':'#ffe0a0'});if(m.poison){c.fillStyle='#9be04a';c.beginPath();c.arc(18,18,11,0,7);c.fill()}})};
 function makeUnit(m,i,s){const g=new THREE.Group(),u={m,i,s,g,u:m.u,c:m.c,face:m.face,pos:m.pos,busy:0,ph:Math.random()*6,k:'mon',pw:m.c.god?3:m.c.s>1||m.c.ex||m.c.hr?2:m.c.s?1:0};u.g_s=()=>u.sz?u.zk:1;u.free=()=>{if(u.fg){u.fg=0;u.busy--}};u.home=vpos(m,i,s);g.position.copy(u.home);
  u.card=slab(.56,.035,m.face?m.c:null,!m.face);u.cg=new THREE.Group();u.cg.position.copy(new THREE.Vector3(...POS.mon(i,s)));u.cg.add(u.card);root.add(u.cg);
  u.box=new THREE.Mesh(UB,HM);u.box.userData.pick=u;root.add(u.box);
  u.mark=new THREE.Mesh(flat,add(rt,0xffd46a));u.mark.scale.setScalar(1.15);u.mark.position.copy(u.cg.position);u.mark.position.y=.03;u.mark.visible=false;root.add(u.mark);
  if(m.face)body(u);root.add(g);return u}
 function body(u){const M=u.mon=monster(u.c),d=M.userData;u.d=d;u.face=true;M.rotation.y=u.rest=yaw(u);CR.warm(d.kind,d.S);M.traverse(q=>{if(q.isMesh&&q.material.isMeshLambertMaterial)q.renderOrder=1});u.rs=u.c.god?1:Math.min(1,.98/d.w,(u.i?1:.8)/d.h);u.zk=u.born||u.c.god?1:u.rs;u.sz=new THREE.Group();u.sz.scale.setScalar(u.zk);u.g.add(u.sz);u.sz.add(M);u.blob=new THREE.Mesh(flat,blobM);u.blob.position.y=.05;u.blob.scale.set(d.w*1.25,1,d.w*.95);u.sz.add(u.blob);const s=u.c.god?5.5:u.i?1.6:1.25;u.label=sprite(.56*s,.2*s,300/s);u.label.position.set(0,d.h+.17*s,0);u.label.material.depthTest=!u.i;u.g.add(u.label);u.lk='';labelDraw(u);
  u.box.scale.set(u.c.god?6:1,u.c.god?7:Math.max(.6,d.h*u.rs),u.c.god?3:1);if(u.c.god)A.setDim(.45)}
 function lay(u){const r=u.card,m=u.m;const f=u.face;u.cg.rotation.set(f?-Math.PI/2:-1.05,0,0);u.cg.position.set(...POS.mon(u.i,u.s));u.cg.position.y=f?.035:.42;u.card.rotation.z=m.pos==='def'||!f?Math.PI/2:u.i?Math.PI:0}
 function freeUnit(u){for(const o of[u.g,u.cg,u.box,u.mark])root.remove(o);u.mark.material.dispose();u.label?.userData.free();units.delete(u.u);if(u.c.god&&![...units.values()].some(x=>x.c.god))A.setDim(0)}
 const mid=u=>{const v=u.g.position.clone();v.y+=u.d?u.d.h*.5*u.zk:.4;return v};
 function die(u,how){units.delete(u.u);u.gone=true;u.box.visible=false;u.mark.visible=false;const v=mid(u);if(u.label)u.label.visible=false;
  if(how==='sac'){beam(new THREE.Vector3(u.g.position.x,0,u.g.position.z),0xffe6a0,.4,2.4,600);burst(v,GOLD,30,.6,.035,{up:2,g:-1,life:.8,h:.6});if(!u.c.tok)later(420,()=>soul(v,u.m.owner));play(480,k=>{if(u.mon)u.mon.scale.set(1-k,1+k,1-k)}).then(()=>freeUnit(u));return}
  if(how==='back'){se('flip');play(420,k=>{u.g.position.y=k*1.2;u.g.scale.setScalar(1-k);u.cg.scale.setScalar(1-k)}).then(()=>freeUnit(u));return}
  if(!u.mon){se('destroy');burst(v,ROCK,60,1.8,.04);play(260,k=>u.cg.scale.setScalar(1-k)).then(()=>freeUnit(u));if(!u.c.tok)later(180,()=>soul(v,u.m.owner));return}
  se('destroy');play(500,k=>u.blob.scale.multiplyScalar(1-k*.1));FT.crumble(u).then(()=>{play(260,k=>u.cg.scale.setScalar(1-k)).then(()=>freeUnit(u))});if(!u.c.tok)later(u.pw>1?800:420,()=>soul(v,u.m.owner))}
 // 光の玉が、お墓へ吸いこまれる
 const orbG=new THREE.SphereGeometry(.09,10,8);function soul(v,i){const m=new THREE.Mesh(orbG,new THREE.MeshBasicMaterial({color:0xdff4ff,transparent:true,opacity:.95,fog:false}));root.add(m);const a=v.clone(),b=GY[i].g.position.clone().setY(.45),c=a.clone().lerp(b,.4).setY(2.1),t=new THREE.Vector3();let n=0;play(760,k=>{const e=k*k*(1.6-.6*k);t.copy(a).lerp(c,e);m.position.copy(t.lerp(c.clone().lerp(b,e),e));m.scale.setScalar(1.3-.8*e);if(n++%2)burst(m.position,[0xe8fbff,0x7fd6ff],1,.25,.03,{g:0,life:.4,w:.05,h:.05})}).then(()=>{root.remove(m);m.material.dispose();burst(b,[0xe8fbff,0x7fd6ff,0x3f7dff],14,.8,.03,{g:-.6,life:.6})})}
 function sync(){if(!G||dead)return;const live=new Set();
  for(const p of G.P)p.mon.forEach((m,s)=>{if(!m)return;live.add(m.u);let u=units.get(m.u);if(u&&u.c!==m.c){burst(mid(u),fxOf(m.c),50,1.6,.045);freeUnit(u);u=null}
   if(!u){u=makeUnit(m,p.i,s);units.set(m.u,u);lay(u);if(m.face){u.born=1;u.zk=1;if(u.mon)u.mon.visible=false,u.label.visible=false}else{se('set');u.cg.scale.setScalar(.01);play(320,k=>u.cg.scale.setScalar(out(k)))}later(1400,()=>appear(u))}
   u.m=m;if(u.i!==p.i||u.s!==s){u.i=p.i;u.s=s;u.home=vpos(m,p.i,s);u.mark.position.set(...POS.mon(p.i,s));u.mark.position.y=.03;if(u.mon)u.mon.rotation.y=u.rest=yaw(u);if(!u.busy)play(360,k=>u.g.position.lerp(u.home,k))}
   if(m.face&&!u.face){u.cg.remove(u.card);u.card=slab(.56,.035,m.c);u.cg.add(u.card);body(u)}lay(u);if(u.label&&!u.born)labelDraw(u);u.box.position.set(u.home.x,u.c.god?3.5:u.d?Math.max(.3,u.d.h*u.rs/2):.42,u.home.z)});
  for(const u of[...units.values()])if(!live.has(u.u)){const o=G.P[u.m.owner],inHand=o.hand.some(h=>h.c===u.c&&!handM.has(h.u)&&!oldHand.has(h.u))||!G.P.some(p=>p.grave.some(h=>h.c===u.c))&&!u.c.tok;die(u,sac.has(u.u)?'sac':inHand?'back':'')}
  // 魔法・罠。伏せは、ういた石のカード
  const ls=new Set();for(const p of G.P)p.back.forEach((b,s)=>{if(!b)return;ls.add(b.u);let q=setsM.get(b.u);if(q&&q.face!==!!b.face){root.remove(q.g);setsM.delete(b.u);q=null}if(!q){const g=new THREE.Group(),c=slab(b.face?.34:.4,.05,b.face?b.c:null,!b.face);g.add(c);const bl=new THREE.Mesh(flat,blobM);root.add(bl);bl.scale.set(.6,1,.6);q={k:'set',b,i:p.i,g,c,bl,face:!!b.face,ph:Math.random()*6};c.userData.pick=q;setsM.set(b.u,q);root.add(g);if(!b.face)se('set');play(380,k=>g.scale.setScalar(out(k)))}
   q.b=b;q.i=p.i;q.s=s;const[x,,z]=POS.back(p.i,s);q.g.position.set(x,b.face?.2:.3,z);q.bl.position.set(x,.03,z);q.y=q.g.position.y;q.g.rotation.x=b.face?-1.05:-1.12});
  for(const[k,q]of setsM)if(!ls.has(k)){setsM.delete(k);root.remove(q.bl);play(220,k=>q.g.scale.setScalar(1-k)).then(()=>root.remove(q.g))}
  hands();piles();for(const i of[0,1]);side.f&&dS()}
 const oldHand=new Set();
 // 手札は左に横ならび。はしの金の棒をつかむと、好きな所へ動かせる。相手の手札は奥に裏向き
 const HG=new THREE.Group();HG.rotation.order='YXZ';me.add(HG);const deckP=new THREE.Vector3(1.3,.86,.16);
 const bar=new THREE.Group();{const g=new THREE.BoxGeometry(.2,.018,.018),m=new THREE.MeshBasicMaterial({color:0xc9973c});bar.add(new THREE.Mesh(g,m));for(const x of[-.1,.1])bar.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(.03,.034,.034),m),{})).children.at(-1).position.x=x;bar.position.set(0,-.185,.02);HG.add(bar);bar.userData.m=m}
 const barBox=new THREE.Mesh(new THREE.BoxGeometry(.3,.075,.06),new THREE.MeshBasicMaterial({visible:false}));barBox.userData.pick={k:'bar',nm:'hand'};bar.add(barBox);
 const layHand=()=>{const h=clampHand(set.hand||HAND),a=h.az*Math.PI/180;HG.position.set(Math.sin(a)*h.r,h.y,-Math.cos(a)*h.r);HG.rotation.set(-Math.atan2(1.56-h.y,h.r)*.8,-a,0)};layHand();
 function hands(){const l=new Set();for(const p of G.P){const n=p.hand.length;p.hand.forEach((h,k)=>{l.add(h.u);let q=handM.get(h.u);if(!q){q={k:'hand',h,i:p.i,g:new THREE.Group(),f:0};q.c=slab(p.i?.3:.17,.006,p.i?null:h.c,!!p.i);q.g.add(q.c);q.c.userData.pick=q;if(p.i){q.g.position.set(3.2,1,-7);root.add(q.g)}else{HG.add(q.g);q.g.position.copy(HG.worldToLocal(me.localToWorld(deckP.clone())));q.g.rotation.y=-.9}handM.set(h.u,q);if(!p.i&&G.turn)se('draw')}
   if(p.i)q.to=new THREE.Vector3((k-(n-1)/2)*.36,1.35+Math.sin(k*1.7)*.03,-7.1),q.ry=0;else{const st=Math.min(.186,1.16/Math.max(1,n));q.to=new THREE.Vector3((k-(n-1)/2)*st,0,k*.004);q.ry=0}})}
  for(const[k,q]of handM)if(!l.has(k)){handM.delete(k);q.g.removeFromParent()}for(const p of G.P)for(const h of p.hand)oldHand.add(h.u)}
 // 右にデッキ。お墓は、盤の右(自分)と左(相手)
 const pile=(p,w,ry,par)=>{const g=new THREE.Group();g.position.copy(p);g.rotation.y=ry;const m=new THREE.Mesh(new THREE.BoxGeometry(w,1,w*1.453),[EDGE,EDGE,bm(back()),EDGE,EDGE,EDGE]);g.add(m);const st=new THREE.Mesh(new THREE.BoxGeometry(w*1.35,.8,w*1.8),new THREE.MeshLambertMaterial({color:0x5c5274}));st.position.y=-.4;g.add(st);const n=sprite(w*1.1,w*.5,500);n.position.y=w*.55;g.add(n);par.add(g);return{g,m,n,v:-1,w}};
 const PL=[[pile(deckP,.18,-1.4,me),0],[pile(new THREE.Vector3(3.3,.8,-6.6),.4,0,root),1]],GY=[0,1].map(i=>{const y=graveyard(i);y.g.position.set(i?-3.15:3.05,0,i?-4.7:-3.3);y.g.scale.setScalar(i?1.15:1);y.g.rotation.y=i?.3:-.35;root.add(y.g);y.n=sprite(.46,.26,300);y.n.position.set(0,1.02,0);y.g.add(y.n);y.v=-1;return y});
 function piles(){for(const[q,i]of PL){const n=G.P[i].deck.length;if(n===q.v)continue;q.v=n;const h=Math.max(.001,n*.0032*(q.w/.18));q.m.scale.y=h;q.m.position.y=h/2;q.m.visible=n>0;q.n.userData.draw((c,W,H)=>text(c,n,W/2,H*.1,{size:46,align:'center',edge:'#1a1028'}))}
  for(const y of GY){const n=G.P[y.pick.userData.pick.i].grave.length;if(n===y.v)continue;y.v=n;y.set(n);y.n.visible=n>0;y.n.userData.draw((c,W,H)=>text(c,n,W/2,-H*.12,{size:64,align:'center',ruby:false,color:'#d6ecff',edge:'#14203c'}))}}
 // お墓の中のカードが飛び出して、弓なりにならぶ。新しい物が手前
 const FN=7,FG=new THREE.Group();me.add(FG);let fan=null;const fanBg=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({visible:false}));fanBg.userData.pick={k:'fan'};FG.add(fanBg);
 const fanP=mk('fan',.62,.13,860);fanP.mesh.visible=false;
 const gpos=i=>me.worldToLocal(root.localToWorld(GY[i].g.position.clone().setY(.5)));
 function fanDeal(){const f=fan;for(const q of f.c)q.g.removeFromParent();f.c=[];const l=f.l.slice(f.pg*FN,f.pg*FN+FN),a0=f.az*Math.PI/180;l.forEach((h,k)=>{const o=h.b?.face!==undefined?h.b:h,c=o.c,g=new THREE.Group(),m=slab(.155,.006,c),a=a0+(k-(l.length-1)/2)*.166;g.add(m);const q={k:'gc',c,h,g,m,t:-k*.035,f:0,a:gpos(f.i),b:new THREE.Vector3(Math.sin(a)*1.02,1.5-Math.abs(k-(l.length-1)/2)*.012,-Math.cos(a)*1.02),ry:-a};m.userData.pick=q;g.position.copy(q.a);g.scale.setScalar(.01);FG.add(g);f.c.push(q)});
  fanBg.position.set(Math.sin(a0)*1.06,1.5,-Math.cos(a0)*1.06);fanBg.rotation.y=-a0;fanBg.scale.set(Math.max(.3,l.length*.18),.34,1);const pn=Math.ceil(f.l.length/FN);fanP.mesh.visible=pn>1||!!f.ok;place(fanP,f.az,1.27,.98,-.2);
  fanP.draw((c,W,H)=>{if(pn>1){fanP.button('l',6,8,130,H-16,'◀',{size:40});fanP.button('r',W-136,8,130,H-16,'▶',{size:40})}text(c,(f.pg+1)+' / '+pn,W/2,H/2-44,{size:40,align:'center',ruby:false,edge:'#1a1028'})})}
 const fanOpen=(i,o={})=>{const l=o.l||[...G.P[i].grave].reverse();if(!l.length||fan)return;se('draw');fan={i,l,pg:0,c:[],az:i?-24:24,keep:T,out:0,...o};GY[i].hot(1);fanDeal()};
 const fanTurn=d=>{const n=Math.ceil(fan.l.length/FN);if(n<2)return;fan.pg=(fan.pg+d+n)%n;se('tap');fanDeal()};
 const fanShut=()=>{const f=fan;if(!f)return;fan=null;fanP.mesh.visible=false;GY[f.i].hot(0);se('flip');for(const q of f.c){const p=q.g.position.clone(),e=gpos(f.i);q.m.userData.pick=null;play(230,k=>{q.g.position.lerpVectors(p,e,k*k);q.g.scale.setScalar(Math.max(.01,1-k))}).then(()=>q.g.removeFromParent())}};
 // お墓から1枚えらぶ
 const fromGrave=(t,opts,i)=>pend(ok=>{if(fan)fanShut();log(t);msgT=0;fanOpen(i,{l:[...opts].reverse(),ok:h=>{fanShut();ok(opts.indexOf(h))}})});
 // ---- 召喚の見せ方。生贄0=小さい輪 1=光の柱 2=大きな柱と地ひびき 神=空が暗くなり、地面からせり上がる
 async function appear(u){if(!u||!u.born||u.gone)return;u.born=0;const mine1=u.pw>0;if(mine1)duel++;const c=u.c,F=fxOf(c),p=u.home.clone(),S=u.d.S;u.mon.visible=true;u.busy++;
  if(c.god){se('roar');A.setDim(1);for(let k=0;k<4;k++)later(k*380,()=>{ring(p,F[1],3+k,900);burst(p,F,70,3.5,.16,{up:5,w:5,life:1.3})});beam(p,F[1],2.6,14,2400);u.mon.position.y=-u.d.h;await tw(2300,k=>{u.mon.position.y=-u.d.h*(1-out(k));u.mon.position.x=Math.sin(k*60)*.05*(1-k)});se('roar');A.setDim(.45)}
  else if(c.s>1||c.ex){se('big');ring(p,F[1],1.7,900);beam(p,F[1],.85,6,1100);for(let k=0;k<6;k++){const a=k/6*6.283;later(k*70,()=>burst(new THREE.Vector3(p.x+Math.cos(a)*.8,.05,p.z+Math.sin(a)*.8),F,16,.8,.06,{up:3.4,life:.8}))}await tw(850,k=>{const e=out(k);u.mon.scale.setScalar(.15+.85*e);u.mon.position.y=(1-e)*2.2});se('smash');burst(p,[...F,...ROCK],70,2.6,.06);ring(p,0xffffff,1.6,420)}
  else if(c.s){se('big');ring(p,F[1],1.05,650);beam(p,F[1],.5,3.4,720);await tw(560,k=>{const e=out(k);u.mon.scale.set(e,.2+.8*e,e);u.mon.position.y=(1-e)*.9});burst(p,F,36,1.7,.05)}
  else{se('summon');ring(p,F[1],.6,480);burst(p,F,18,1.2,.035,{up:1.3});await tw(360,k=>{const e=k<.7?out(k/.7)*1.12:1.12-.12*(k-.7)/.3;u.mon.scale.setScalar(Math.max(.02,e))})}
  u.mon.scale.setScalar(1);u.mon.position.set(0,0,0);u.label.visible=true;u.lk='';labelDraw(u);const g=FT.greet(u).finally(()=>u.busy--);if(u.pw>1)await g;if(mine1&&!--duel)FF=1}
 const num=(p,t,col,s=1,par=root)=>{const q=sprite(1.1*s,.4*s,300/s,(c,W,H)=>text(c,t,W/2,H*.05,{size:86,align:'center',ruby:false,color:col,edge:'#1a1028'}));q.position.copy(p);par.add(q);play(1000,k=>{q.position.y=p.y+.45*s*out(k);q.material.opacity=k<.7?1:(1-k)/.3}).then(()=>q.userData.free())};
 const bigCard=async(c,t,i)=>{const s=slab(.95,.03,c);s.position.set(0,1.6,-2.5);me.add(s);se(c.t==='罠'?'trap':'magic');const F=c.t==='罠'?FX.dark:FX.light;burst(root.worldToLocal(s.getWorldPosition(new THREE.Vector3())),F,40,1.6,.035,{g:.5});await tw(1050,k=>{const e=out(Math.min(1,k/.3));s.rotation.y=(1-e)*3.1;s.scale.setScalar(k>.85?Math.max(.01,1-(k-.85)/.15):.3+.7*e);s.position.y=1.45+.15*e}).finally(()=>s.removeFromParent())};
 const uOf=m=>units.get(m?.u);
 const life=async(i,to)=>{const a=LP[i];await tw(Math.min(700,200+Math.abs(to-a)*.25),k=>{const v=a+(to-a)*k;if(Math.abs(v-LP[i])>40||k===1){LP[i]=v;i?dF():dS()}});LP[i]=to;i?dF():dS()};
 const strikeP=()=>root.worldToLocal(me.localToWorld(new THREE.Vector3(0,.9,-.75)));
 const F0={draw:async()=>{sync()},
  say:async t=>{log(t);await wait(/セットした|ドロー/.test(t)?420:640)},
  toss:async i=>{sync();await banner(i?'相手が先攻':'あなたが先攻','#ffd46a',1300)},
  turn:async i=>{MY=false;sync();se('mine');await banner(i?'相手のターン':'あなたのターン',i?'#ff9a8a':'#9fe0ff',900)},
  show:async(c,t)=>{sync();if(c.t==='モンスター'&&/召喚/.test(t)){log(`${c.name}　${t.replace(/が.*?(..召喚|召喚)した$/,'の$1')}`);const l=[...units.values()].filter(u=>u.born);await Promise.all(l.map(appear));return}log(`${t}「${c.name}」`);await bigCard(c,t)},
  hit:async(i,n)=>{const p=i?new THREE.Vector3(0,2.9,-7.6):new THREE.Vector3(.5,1.4,-1.05);se(n<0?'damage':'heal');num(p,(n<0?'−':'+')+Math.abs(n),n<0?'#ff8a6a':'#9aff9a',i?1.7:.55,i?root:me);if(n<0&&!i)for(const h of app.hands)app.buzz(h,.7,120);await life(i,G.P[i].lp)},
  reveal:async m=>{const u=uOf(m);if(!u||u.face)return;se('flip');await tw(300,k=>{u.cg.rotation.x=-1.05+k*2.6;u.cg.position.y=.42+k*.3});u.m.face=true;m.face=true;u.cg.remove(u.card);u.card=slab(.56,.035,m.c);u.cg.add(u.card);body(u);lay(u);burst(mid(u),fxOf(m.c),24,1.3,.04);await wait(180)},
  fight:async(m,t,i)=>{const u=uOf(m),v=t&&uOf(t);if(!u?.mon)return;sync();se('tap');await u.ep;await v?.ep;engage(u);if(v?.mon)engage(v);u.mark.visible=true;u.mark.material.color.set(0xff6a4a);await FT.ready(u,v,v?v.home:i?new THREE.Vector3(0,0,-7):strikeP())},
  clash:async(m,t,a,b)=>{const u=uOf(m),v=t&&uOf(t);if(!u?.mon)return;await u.ep;await v?.ep;engage(u);if(v?.mon)engage(v);u.mark.visible=false;const i=u.i;const hi=u=>mid(u).setY(Math.min(1.5,(u.d?u.d.h*u.zk:.4)+.22));num(hi(u),String(a),'#ffe0a0',i?1.2:.9);if(v)num(hi(v),String(b),t.pos==='def'?'#a9d4ff':'#ffe0a0',v.i?1.2:.9);
   const me0=strikeP(),me1=root.worldToLocal(me.localToWorld(new THREE.Vector3(0,1,-1.75))),df=t&&t.pos==='def',res=!t?'direct':df?(a>b?'break':'hold'):a>b?'win':a<b?'lose':'tie',o=v?{to:v.home.clone()}:i?{to:me1.clone().setY(Math.max(0,me1.y-1)),hit:me1.clone(),gap:.55+.4*Math.min(2,u.d.S),gy:me1.y-1,k:.62}:{to:new THREE.Vector3(0,0,-7),hit:new THREE.Vector3(0,1.5,-7),k:1.4};
   if(res==='break'&&G.pierce(m))o.pierce=v.i?new THREE.Vector3(v.home.x*.4,1.2,-7):me0;duel++;try{await FT.strike(u,v||null,res,o)}finally{if(!--duel)FF=1}await tw(1,()=>{})},
  crack:async m=>{const u=uOf(m);if(!u)return;se('crack');burst(mid(u),ROCK,140,3,.17,{w:3,h:3,life:1.3});if(u.mon){await u.ep;u.busy++;await FT.flinch(u,1).finally(()=>u.busy--)}},
  freeze:async m=>{const u=uOf(m);if(u){se('crack');burst(mid(u),[0xffffff,0xbfeaff,0x7ac8f0],50,1.2,.05);if(u.mon&&!u.busy){u.busy++;FT.flinch(u,.6).finally(()=>u.busy--)}await wait(260)}},
  pay:async(i,n)=>{se('direct');await life(i,G.P[i].lp)},
  pick:async(t,opts,pi)=>{sync();const i=[0,1].find(i=>opts.length&&opts.every(o=>G.P[i].grave.includes(o)));return i>=0?fromGrave(t,opts,i):grid(t,opts)},
  yes:async(t,c,pi)=>{sync();se('trap');return await menu(t,c,'',['発動する','発動しない'],{cancel:false,az:-8})===0},
  over:async w=>{if(dead)return;busy=true;MY=false;ended=true;sync();SE.music('');se(w===0?'win':'lose');await banner(w===0?'勝利！':'敗北…',w===0?'#ffd46a':'#a9b4ff',1900);const r=await menu(w===0?'あなたの勝ち！':'あなたの負け',null,'',['もう1回','おわる'],{cancel:false,az:0,y:1.5});r===0?start():app.end()}};
 const ui=new Proxy(F0,{get:(f,k)=>k in f?f[k]:k==='auto'||k==='then'||typeof k==='symbol'?undefined:async()=>{sync()}});
 // ---- 自分の番
 async function human(){busy=false;MY=true;sync();await new Promise(r=>resolveTurn=r);busy=true;MY=false;SEL=null;dS();if(fail){const e=fail;fail=null;throw e}}
 async function act(f,hand){if(busy)return;const p=G.P[0];if(hand&&p.fought&&!p.main2){if(G.mons(p).some(m=>G.canAttack(p,m))&&await menu('まだ攻撃できるモンスターがいます',null,'',['メインフェイズ2へ'])!==0)return;G.toMain2(p)}busy=true;SEL=null;sync();try{await f()}catch(e){fail=e;resolveTurn?.();return}busy=false;sync()}
 const why=(p,c)=>c.t==='モンスター'?(!G.canCall(p)?'召喚は1ターンに1回です':G.need(p,c)>G.offer(p).length?`生贄が足りません(あと${G.need(p,c)-G.offer(p).length}体)`:'場がいっぱいです'):c.t==='罠'?'魔法・罠の場所がいっぱいです':'今は使えません';
 // 場の子を順に選ぶ。x.pre=先にえらんだ子 x.p=いっしょに出す小さいボタン x.m=攻撃する子
 const choose=(t,list,n,col,x={})=>pend(ok=>{if(t)log(t);const got=[...x.pre||[]],end=v=>{if(SEL!==me)return;SEL=null;if(x.p)drop(x.p);if(!t)msgT=T;dS();ok(v)},me=SEL={list,col,got,p:x.p,m:x.m,pick(m){const k=got.indexOf(m);k<0?got.push(m):got.splice(k,1);se('tap');if(got.length>=n)end(got)},press:id=>end(id==='x'?null:id),cancel:()=>end(null)};if(n&&got.length>=n)return end(got);dS()});
 // 選んだモンスターのすぐ手前に出る、小さいボタン
 const actP=(m,note,bs)=>{const[x,,z]=POS.mon(0,G.P[0].mon.indexOf(m)),h=(note?.2:0)+bs.length*.2+.03,p=mk('act',.98,h,420);p.mesh.position.set(x,.1+h/2,z+.72);p.draw((c,W,H)=>{let y=8;if(note){rr(c,2,2,W-4,80,18);c.fillStyle='rgba(22,16,36,.9)';c.fill();text(c,note,W/2,4,{size:27,align:'center',color:'#ffb49a',maxW:W-16,lh:1.5});y=90}bs.forEach(([id,t],i)=>{p.button(id,6,y,W-12,76,t,{size:36,main:id==='dir'});y+=84})});p.face=true;return p};
 const WAIT0={k:'wait'};
 async function call(h,face,at,pre){const p=G.P[0],n=G.need(p,h.c);let of=[];if(n){const all=G.offer(p);of=at===undefined&&all.length===n?[...all]:await choose(`生贄にするモンスターを${n}体えらぶ`,all,n,0xffe6a0,{pre});if(!of||busy)return}return act(()=>G.summon(p,h,face,of,at),1)}
 async function tapHand(h){const p=G.P[0],c=h.c,b=[],f=[];if(G.canSummon(p,h)){b.push(c.s?`生贄${G.need(p,c)}体で召喚`:'召喚する','裏で守りにおく');f.push(true,false)}if(G.canMagic(p,c)){b.push('発動する');f.push('m')}if(G.canSet(p,h)){b.push('ふせる');f.push('s')}
  const i=await menu(c.name,c,b.length?'':why(p,c),b,{az:-22});if(i<0||busy)return;if(f[i]==='m')return act(()=>G.magic(p,h),c.k!=='速攻');if(f[i]==='s')return act(()=>G.set(p,h),1);return call(h,f[i])}
 const foes=(p,m)=>{const ts=G.targets(p),dir=!ts.length||G.sneak(p,m);return{dir,l:dir?[...ts,'life']:ts}};
 async function tapMon(m){const p=G.P[0],atk=G.canAttack(p,m),turn=G.canTurn(p,m),r=atk?'':!m.face?'裏側なので攻撃できません':m.pos==='def'?'守備表示なので攻撃できません':G.turn<=1?'最初のターンは攻撃できません':p.main2?'メインフェイズ2では攻撃できません':m.attacks?'もう攻撃しました':'このターンは動けません';
  const F=atk?foes(p,m):{l:[]},b=[];if(F.dir)b.push(['dir','ダイレクト攻撃']);if(turn)b.push(['turn',!m.face?'表にする':m.pos==='atk'?'守備表示にする':'攻撃表示にする']);
  const v=await choose(atk?'攻撃する相手をえらぶ':'',F.l,1,0xff6a4a,{m,p:r||b.length?actP(m,r,b):null});if(!v||busy)return;if(v==='turn')return act(()=>G.flip(p,m),1);return act(()=>G.attack(p,m,v==='dir'||v[0]==='life'?null:v[0]))}
 async function tapSet(b){const p=G.P[0];if(b.face)return;const c=G.canBack(p,b),i=await menu(b.c.name,b.c,c?'':b.c.t==='罠'?'相手の動きに合わせて、発動できる時に聞かれます':'今は使えません',c?['発動する']:[],{az:-14});if(i===0&&!busy)return act(()=>G.magic(p,b))}
 const lifeBox=new THREE.Mesh(new THREE.BoxGeometry(2.4,1.2,.4),new THREE.MeshBasicMaterial({visible:false}));lifeBox.scale.set(1.5,1.1,1);lifeBox.position.set(0,3.5,-8.1);lifeBox.userData.pick={k:'life'};root.add(lifeBox);const lifeRing=sprite(2.7,1,200,(c,W,H)=>{rr(c,8,8,W-16,H-16,40);c.lineWidth=12;c.strokeStyle='#ff6a4a';c.stroke()});lifeRing.scale.set(3.9,1.3,1);lifeRing.position.set(0,3.55,-8.15);lifeRing.visible=false;root.add(lifeRing);
 const safe=f=>f?.catch?.(e=>{if(!(e instanceof Over)){console.error(e);window.VERR=String(e.stack||e)}});
 function press(q){if(q.k==='gc'){if(fan?.ok)fan.ok(q.h);return}if(SEL){const x=q.k==='life'?'life':q.k==='mon'?q.m:null;if(x&&SEL.list.includes(x))SEL.pick(x);else if(SEL.m&&x!=='life'){const o=SEL.m;SEL.cancel();if(q.k==='mon'&&q.m!==o&&!q.i||q.k==='hand'||q.k==='set')later(1,()=>press(q))}return}if(busy||!MY||ask)return;se('tap');if(q.k==='hand'&&!q.i)safe(tapHand(q.h));else if(q.k==='mon'&&!q.i)safe(tapMon(q.m));else if(q.k==='set'&&!q.i)safe(tapSet(q.b))}
 // ---- にぎる・投げる
 const HX=[null,null],DN=22,dm=[0,1].map(()=>{const m=new THREE.InstancedMesh(new THREE.SphereGeometry(.03,6,5),new THREE.MeshBasicMaterial({transparent:true,opacity:.9,fog:false}),DN);m.frustumCulled=false;m.visible=false;root.add(m);return m}),D0=new THREE.Object3D();
 // 光の弧(root の中の場所で a から b へ)
 const arc=(i,a,b,col,t,up=.5)=>{const m=dm[i],c=a.clone().lerp(b,.5);c.y=Math.max(a.y,b.y)+up;const u=new THREE.Vector3(),w=new THREE.Vector3();m.visible=true;m.material.color.set(col);for(let k=0;k<DN;k++){const q=(k+t*3%1)/DN;u.copy(a).lerp(c,q);w.copy(c).lerp(b,q);D0.position.copy(u.lerp(w,q));D0.scale.setScalar(.35+q*1.1);D0.updateMatrix();m.setMatrixAt(k,D0.matrix)}m.instanceMatrix.needsUpdate=true};
 const slotM=[0,1].map(()=>{const m=new THREE.Mesh(flat,add(rt,0x7affc0));m.visible=false;root.add(m);return m});
 const LO=new THREE.Vector3(),LD=new THREE.Vector3();
 // 光が、盤のどこをさしているか(root の中)。空を向いていれば null
 const aimAt=h=>{const rc=app.ray(h);LO.copy(rc.ray.origin);LD.copy(rc.ray.direction).add(LO);root.worldToLocal(LO);root.worldToLocal(LD).sub(LO).normalize();if(LD.y>-.05)return null;const t=(.1-LO.y)/LD.y;return t>14?null:LO.clone().addScaledVector(LD,t)};
 // 手首を返したか(まっすぐ前を軸にした、ひねり)
 const rolled=(h,was)=>{const q=h.ray.getWorldQuaternion(new THREE.Quaternion()),f=new THREE.Vector3(0,0,-1).applyQuaternion(q),u=new THREE.Vector3(0,1,0).applyQuaternion(q),w=new THREE.Vector3(0,1,0).addScaledVector(f,-f.y);if(w.length()<.15)return was;const c=u.dot(w.normalize());return was?c<.55:c<.26};
 const idle=()=>MY&&!busy&&!ask&&!SEL&&!ended;
 function slotsFor(X){const p=G.P[0],h=X.q.h,c=h.c,flip=X.flip,L=[];X.mode=null;
  if(c.t==='モンスター'){if(!G.canSummon(p,h))return L;X.mode=flip?'def':'sum';const n=G.need(p,c),of=n?G.offer(p):[];p.mon.forEach((m,s)=>{if(!m||of.includes(m))L.push({s,m,p:POS.mon(0,s)})});return L}
  const m=G.canMagic(p,c),t=G.canSet(p,h);X.mode=t&&(flip||!m)?'set':m?'m':null;if(!X.mode)return L;const any=X.mode==='m'&&c.k!=='装備'&&c.k!=='永続';p.back.forEach((b,s)=>{if(!b||any)L.push({s,p:POS.back(0,s)})});return L}
 function shake(u){se('crack');if(!u?.mon||u.nd)return;u.nd=1;u.mark.visible=true;play(330,k=>{u.mon.position.x=Math.sin(k*28)*.05*(1-k);u.no=1-k}).then(()=>{u.mon.position.x=0;u.nd=0;u.no=0})}
 function grab(h,q){if(HX[0]?.q===q||HX[1]?.q===q)return false;
  if(q.k==='bar'){const a=app.ray(h).ray.origin.clone();HX[h.i]={k:'bar',q,d:Math.max(.2,a.distanceTo((q.p?q.p.bar:bar).getWorldPosition(new THREE.Vector3())))};app.buzz(h);return true}
  if(SEL?.m&&(q.k==='hand'&&!q.i||q.k==='mon'&&!q.i))SEL.cancel();if(!idle())return false;
  if(q.k==='hand'&&!q.i){const X=HX[h.i]={k:'card',q,flip:false,fy:0,slot:null,last:null,lt:-9};q.held=true;base.attach(q.g);se('draw');app.buzz(h);return true}
  if(q.k==='mon'&&!q.i){if(!q.face||!G.canAttack(G.P[0],q.m)){shake(q);app.buzz(h,.7,90);return true}HX[h.i]={k:'atk',q,...foes(G.P[0],q.m),t:null,lt:-9};se('tap');app.buzz(h);return true}return false}
 const back1=X=>{const q=X.q;q.held=false;if(handM.get(q.h.u)===q)HG.attach(q.g);X.over=true;se('flip')};
 // 手をはなした。置ける所があれば飛んでいく(飛んでいる間は、Bかにぎるボタンでもどせる)
 async function letGo(h,X){HX[h.i]=null;dm[h.i].visible=false;slotM[h.i].visible=false;
  if(X.k==='bar'){keep();return}const fast=h.V.length()>.75,use=X.k==='card'?X.slot||(fast&&T-X.lt<.45?X.last:null):X.t||(fast&&T-X.lt<.45?X.last:null);
  if(X.k==='atk'){if(use&&idle()){se('attack');return act(()=>G.attack(G.P[0],X.q.m,use==='life'?null:use))}se('flip');return}
  if(!use||!X.mode||!idle())return back1(X);
  FLY=X;X.fly=true;se('wind');app.buzz(h,.5,60);const g=X.q.g,a=g.position.clone(),qa=g.quaternion.clone(),b=base.worldToLocal(root.localToWorld(new THREE.Vector3(...use.p).setY(X.mode==='sum'||X.mode==='m'?.5:.3))),qb=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-1.1);if(X.mode==='def'||X.mode==='set')qb.multiply(new THREE.Quaternion().setFromAxisAngle(Y,Math.PI));const n=Math.max(1,X.q.g.scale.x);
  await tw(430,k=>{if(X.stop)return;const e=ease(k);g.position.lerpVectors(a,b,e);g.position.y+=Math.sin(k*Math.PI)*.35;g.quaternion.slerpQuaternions(qa,qb,out(k));g.scale.setScalar(n+(1.9-n)*e)});if(FLY===X)FLY=null;if(X.stop||!idle())return back1(X);
  const hc=X.q.h,p=G.P[0];if(X.mode==='m')await act(()=>G.magic(p,hc,undefined,use.s),hc.c.k!=='速攻');else if(X.mode==='set')await act(()=>G.set(p,hc,use.s),1);else await call(hc,X.mode==='sum',use.s,use.m?[use.m]:[]);
  if(!dead&&p.hand.includes(hc)&&X.q.held)back1(X)}
 let FLY=null;const W1=new THREE.Vector3(),W2=new THREE.Vector3(),fq=new THREE.Quaternion(),mq=new THREE.Matrix4();
 function carry(h,X,dt){const rc=app.ray(h),o=rc.ray.origin,d=rc.ray.direction;h.line.scale.z=.35;
  if(X.k==='bar'){const n=X.q.nm,P=X.q.p;if(P&&!panels.has(P))return;h.line.scale.z=X.d;if(Math.abs(h.y)>.3)X.d=Math.max(.2,Math.min(n==='msg'?3.6:1.8,X.d-h.y*dt*.9));const p=me.worldToLocal(o.clone().addScaledVector(d,X.d)),r=Math.hypot(p.x,p.z);if(P){set.pos[n]=clampPos(n,{az:Math.atan2(p.x,-p.z)*180/Math.PI,y:p.y+(P.h/2+.036)*P.mesh.scale.x,r});place(P,...P.def);if(P===info)info.t=T;if(P===msgP)msgT=T+1.5;return}set.hand=clampHand({az:Math.atan2(p.x,-p.z)*180/Math.PI,y:p.y+.185,r});layHand();return}
  const aim=aimAt(h);
  if(X.k==='card'){const f=rolled(h,X.flip);if(f!==X.flip){X.flip=f;se('flip');app.buzz(h,.35,30)}const L=slotsFor(X);X.fy+=((X.flip?Math.PI:0)-X.fy)*Math.min(1,dt*14);const g=X.q.g;W1.copy(o).addScaledVector(d,.17);W1.y+=.05;base.worldToLocal(W1);g.position.lerp(W1,Math.min(1,dt*20));app.headCam().getWorldPosition(W2);base.worldToLocal(W2);mq.lookAt(W2,g.position,Y);fq.setFromRotationMatrix(mq).multiply(new THREE.Quaternion().setFromAxisAngle(Y,X.fy));g.quaternion.slerp(fq,Math.min(1,dt*18));g.scale.setScalar(1.15);
   let b=null,bd=1.15;if(aim)for(const s of L){const v=Math.hypot(aim.x-s.p[0],aim.z-s.p[2])-(X.slot?.s===s.s?.12:0);if(v<bd){bd=v;b=s}}if((b?.s)!==(X.slot?.s)&&b)app.buzz(h,.25,18);X.slot=b;if(b&&h.V.length()<1.1||b&&!X.last){X.last=b;X.lt=T}else if(b)X.lt=T;const m=slotM[h.i];m.visible=!!b;const col=X.mode==='def'||X.mode==='set'?0x7ac0ff:0xffd46a;if(b){m.position.set(b.p[0],.06,b.p[2]);m.scale.setScalar((c=>c?1.25:.85)(X.q.h.c.t==='モンスター')*(1+.06*Math.sin(T*8)));m.material.color.set(col);arc(h.i,root.worldToLocal(g.getWorldPosition(new THREE.Vector3())),new THREE.Vector3(...b.p).setY(.08),col,T)}else dm[h.i].visible=false;return}
  // 攻撃: 光の矢印を相手へのばす。いちばん近い、ねらえる相手に吸いつく
  let b=null,bd=9;for(const t of X.l){const v=t==='life'?lifeBox:units.get(t.u)?.box;if(!v)continue;const a=v.getWorldPosition(W1).sub(o).normalize().angleTo(d)*57.3-(X.t===t?2.5:0)-(t==='life'?5:0);if(a<(t==='life'?14:11)&&a<bd){bd=a;b=t}}if(b!==X.t&&b)app.buzz(h,.35,25);X.t=b;if(b){if(h.V.length()<1.1||!X.last)X.last=b;X.lt=T}
  const e=b==='life'?lifeBox.position.clone():b?units.get(b.u).box.position.clone():aim||root.worldToLocal(o.clone().addScaledVector(d,5));arc(h.i,mid(X.q),e,b?0xff5a3a:0xffc08a,T,.7)}
 async function quit(){if(asks.some(a=>a.quit))return;ask?.cancel?.();const r=await menu('対戦をやめますか？(負けになります)',null,'',['つづける','やめる'],{cancel:false,az:18,q:true});if(r===1)app.end()}
 // ---- 設定
 // 開いている間は、くわしい表示の見本も出す(金の棒で、置き場所をかえられる)
 let cfg=false;const infoZ=n=>{info.mesh.renderOrder=n;info.bar.traverse(m=>m.renderOrder=n+1)};const home=()=>{set.pos={};set.hand=null;layHand();for(const p of panels)if(p.def&&MOV.has(p.name))place(p,...p.def);infoC=null;keep()};
 async function config(){if(ask)return;cfg=true;infoZ(9);try{for(;;){log('お知らせは、ここに出ます');msgT=T+600;
  const L=[['板と手札を、はじめの場所にもどす',home],['見る場所を、はじめにもどす',()=>{set.view=null;VW=view();vel.fill(0);applyView();keep()}],[`見つめて開く: ${set.gaze?'入':'切'}`,()=>{set.gaze=set.gaze?0:1;keep()}],...(set.gaze?[[`見つめる長さ: ${['はやい','ふつう','ゆっくり'][set.gt]}`,()=>{set.gt=(set.gt+1)%3;keep()}]]:[]),['🔄 こうしん (v'+app.ver+')',0]];
  const r=await menu('設定',null,'金の棒をつかむと、板や手札を動かせます',L.map(x=>x[0]),{az:22,y:1.42});if(r<0)return;if(L[r][1])L[r][1]();else if(await menu('対戦をやめて、こうしんしますか？',null,'',['つづける','こうしんする'],{cancel:false,az:18})===1)return app.update()}}finally{cfg=false;infoZ(14);msgT=T;infoC&&dI(null)}}
 // ---- ターン終了: 左右のスティックを、いっしょに1秒おしこむ
 const left=()=>G.mons(G.P[0]).filter(m=>G.canAttack(G.P[0],m)),endTurn=()=>{if(!idle())return;se('end');resolveTurn()};
 const rings=app.hands.map(h=>{const g=new THREE.RingGeometry(.062,.08,48,1,Math.PI/2,-Math.PI*2),m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xffd46a,side:THREE.DoubleSide,transparent:true,depthTest:false,fog:false}));m.renderOrder=25;m.visible=false;m.position.z=-.05;h.ray.add(m);return m});let endK=0,endL=false;
 function sticks(dt){const[a,b]=app.hands,both=a.st&&b.st&&a.on&&b.on;if(!both)endL=false;endK=both&&!endL&&idle()?endK+dt:Math.max(0,endK-dt*4);rings.forEach(m=>{m.visible=endK>.04;m.geometry.setDrawRange(0,Math.round(Math.min(1,endK)*48)*6)});if(endK>.04&&both)for(const h of app.hands)app.buzz(h,.15+.4*endK,20);if(endK>=1){endK=0;endL=true;for(const h of app.hands)app.buzz(h,1,120);endTurn()}
  const w=[0,0,0,0],dz=v=>Math.abs(v)<.22?0:Math.sign(v)*Math.pow((Math.abs(v)-.22)/.78,1.4);if(!a.st&&!b.st&&!ask)for(const h of app.hands){if(!h.on||HX[h.i]?.k==='bar')continue;if(h.src?.handedness==='left'){w[0]=dz(h.x);w[1]=dz(h.y);continue}/* ななめにたおした時は、大きいほうだけ */const x=Math.abs(h.x)>=Math.abs(h.y);if(fan&&Math.ceil(fan.l.length/FN)>1){if(Math.abs(h.x)<.4)h.arm=true;else if(Math.abs(h.x)>.7&&h.arm&&x){h.arm=false;fanTurn(h.x>0?1:-1)}}else if(x)w[2]=dz(h.x);else w[3]=dz(h.y)}walk(dt,w)}
 // ---- 🎤 A(X)をおしている間だけ聞く。言えるのは「ターン終了」
 let MIC=null,vol0=null;const micP=mk('mic',.56,.2,700);micP.mesh.visible=false;place(micP,0,1.2,.95);const micS=(t,col='#fff')=>{micP.mesh.visible=true;micP.draw((c,W,H)=>{micP.bg();text(c,'🎤',44,H/2-52,{size:52,align:'center',ruby:false});text(c,t,W/2+36,H/2-46,{size:32,align:'center',color:col,maxW:W-110,lh:1.4})})};
 const micOff=(ms=900)=>{if(vol0!==null){SE.vol.bgm=vol0;SE.music('');SE.music(BG);vol0=null}later(ms,()=>{if(!MIC)micP.mesh.visible=false})};
 function voice(){if(!app.listen||!set.mic)return;const on=app.hands.some(h=>h.mic);if(on&&!MIC&&idle()){micS('聞いています…');vol0=SE.vol.bgm;SE.music('');const L={held:true};MIC=L;L.r=app.listen({text:t=>micS('「'+t+'」'),hit:()=>{MIC=null;micS('ターン終了','#9aff9a');micOff();safe(sayEnd())},err:t=>{MIC=null;micS(t,'#ffb49a');micOff(1800)},end:()=>{if(MIC===L){MIC=null;micOff(1400)}}});if(!L.r&&MIC===L){MIC=null;micOff()}}
  else if(!on&&MIC?.held){MIC.held=false;MIC.r?.stop();const L=MIC;later(4000,()=>{if(MIC===L){L.r?.kill();MIC=null;micOff(0)}})}}
 async function sayEnd(){if(!idle())return;if(left().length&&await menu('まだ攻撃できるモンスターがいます。終わりますか？',null,'',['つづける','ターン終了'],{cancel:false,az:0,y:1.3})!==1)return;endTurn()}
 // ---- 光線
 let main=app.hands[1],foeSide=false;const pend1=[null,null];
 // 相手の場をさしている時は、手前の自分の子より、相手を先にえらぶ
 const best=(rc,L)=>{const l=rc.intersectObjects(L,false).filter(x=>x.object.userData.pick);if(l.length<2)return l[0];LO.copy(rc.ray.origin);LD.copy(rc.ray.direction).add(LO);root.worldToLocal(LO);root.worldToLocal(LD).sub(LO);const z=LD.y<-.01?LO.z+LD.z*(.25-LO.y)/LD.y:-9;return z<CZ-.25&&l.find(x=>{const q=x.object.userData.pick;return(q.k==='mon'||q.k==='set')&&q.i===1})||l[0]};
 function input(){const ms=[...panels].filter(p=>p.mesh.visible&&(p.btns.length||p===ask?.p)).map(p=>p.mesh);for(const p of panels)p._h=null;hov=null;foeSide=false;let used=false,onFan=false;
  sticks(dtN);voice();
  for(const h of app.hands)if(h.down||h.gd)main=h;for(const h of app.hands){const X=HX[h.i];if(!h.on){if(X){if(X.k==='card')back1(X);HX[h.i]=null;dm[h.i].visible=slotM[h.i].visible=false}pend1[h.i]=null;continue}const rc=app.ray(h);h.line.scale.z=5;
   if(h.back||h.gd){if(FLY){FLY.stop=true;continue}}
   if(X){if(h.back){if(X.k==='card')back1(X);if(X.k==='bar')keep();HX[h.i]=null;dm[h.i].visible=slotM[h.i].visible=false;continue}carry(h,X,dtN);if(h[X.by]){/* 長くおしても、動かさずにはなしたら「えらんだ」 */if(X.d0&&X.k!=='bar'&&X.d0.angleTo(app.ray(h).ray.direction)*57.3<6){HX[h.i]=null;dm[h.i].visible=slotM[h.i].visible=false;if(X.k==='card')back1(X);press(X.q)}else safe(letGo(h,X))}continue}
   if(h.back){if(ask?.cancel)ask.cancel();else if(SEL)SEL.cancel();else if(fan&&!fan.ok)fanShut()}
   let hit=ms.length&&rc.intersectObjects(ms,false)[0];if(ask&&hit&&hit.object!==ask.p.mesh&&hit.object!==side.mesh)hit=null;
   {const z=pend1[h.i]?null:rc.intersectObjects([...panels].filter(p=>p.bar&&p.mesh.visible).map(p=>p.box).concat(barBox),false)[0],bp=z?.object.userData.pick;if(z&&!(hit&&bp.p!==hit.object.userData.panel&&!(ask&&bp.p===ask.p)&&(hit.object===ask?.p.mesh||hit.distance<z.distance))){hov=bp;h.dot.visible=true;h.dot.position.copy(z.point);h.line.scale.z=z.distance;if(bp.p===info)info.t=T;if(bp.p===msgP)msgT=Math.max(msgT,T+.6);if((h.down||h.gd)&&!used){used=true;if(grab(h,bp))HX[h.i].by=h.gd?'gu':'up'}continue}}
   if(hit&&!pend1[h.i]){const p=hit.object.userData.panel,b=p.at(hit.uv);h.dot.visible=true;h.dot.position.copy(hit.point);h.line.scale.z=hit.distance;if(p===fanP)onFan=true;if(b){p._h=b.id;if(p.hov!==b.id)app.buzz(h,.2,15)}if(h.down&&b&&!used){used=true;app.buzz(h);se('tap');if(p===side)b.id==='end'?(!ask&&endTurn()):b.id==='set'?safe(config()):safe(quit());else if(p===fanP)fanTurn(b.id==='r'?1:-1);else if(SEL?.p===p)SEL.press(b.id);else if(ask?.p===p)ask.press(b.id)}if(b||p!==SEL?.p)continue}
   if(ask){if(h.down&&ask.cancel)ask.cancel();continue}
   const S=SEL,L=[lifeBox,fanBg,...GY.map(y=>y.pick),...(fan?.c||[]).map(q=>q.m),...[...units.values()].map(u=>u.box),...[...setsM.values()].map(q=>q.c),...[...handM.values()].filter(q=>!q.i&&!q.held).map(q=>q.c)].filter(o=>{const q=o.userData.pick;if(!q||o===fanBg&&!fan)return false;if(o===lifeBox)return!!S?.list.includes('life');if(!S)return true;return q.k==='mon'&&S.list.includes(q.m)||!!S.m&&(q.k==='hand'||q.k==='mon'&&!q.i)||q.k==='bar'});
   const x=best(rc,L),q=x?.object.userData.pick;if(!x&&info.mesh.visible&&T-(info.t0||0)<2.5&&rc.intersectObject(info.mesh,false).length)info.t=T;if(x){h.dot.visible=true;h.dot.position.copy(x.point);h.line.scale.z=x.distance;if(h===main||!hov)hov=q;if(q.k==='fan'||q.k==='gc')onFan=true}
   {const a=aimAt(h);if(a&&a.z<CZ-.2&&Math.abs(a.x)<3.2)foeSide=true}
   // にぎるボタン=すぐ持つ。トリガーは、長くおすか動かすと持つ・短くおすと選ぶ
   if(h.gd&&q&&(q.k==='hand'||q.k==='mon'||q.k==='bar')){if(grab(h,q)&&HX[h.i])HX[h.i].by='gu';else if(!HX[h.i]&&q.k==='hand')press(q);continue}
   if(h.gd&&SEL){SEL.cancel();continue}
   if(h.down&&q&&!used){used=true;app.buzz(h);const can=q.k==='bar'||(q.k==='hand'||q.k==='mon')&&!q.i&&(idle()||SEL?.m);if(can)pend1[h.i]={q,t:0,d:rc.ray.direction.clone()};else press(q)}
   else if(h.down&&!q&&SEL?.m)SEL.cancel();
   const P=pend1[h.i];if(P){P.t+=dtN;const mv=P.d.angleTo(rc.ray.direction)*57.3;if(h.up){pend1[h.i]=null;if(P.q.k!=='bar')press(P.q)}else if(P.t>.28||mv>5||P.q.k==='bar'){pend1[h.i]=null;if(grab(h,P.q)&&HX[h.i])Object.assign(HX[h.i],{by:'up',d0:P.d})}}}
  if(HX.some(X=>X?.k==='atk')||SEL?.list.some(m=>m==='life'||m.owner!==undefined&&G.ctrl(m)?.i===1))foeSide=true;
  // お墓: 光を当てると開き、はなすと閉じる
  const hg=hov?.k==='grave'?hov:null;for(const y of GY)y.t=hg?.i===y.pick.userData.pick.i&&!SEL?(y.t||0)+dtN:0;if(!fan)for(const y of GY)if(y.t>.22)fanOpen(y.pick.userData.pick.i);
  if(fan){if(onFan||hg?.i===fan.i||fanGz)fan.keep=T;if(!fan.ok&&(T-fan.keep>.7||SEL||HX.some(Boolean)))fanShut()}
  for(const p of panels)p.hover(p._h)}
 // ---- 見つめるカーソル
 const GZ=gaze();scene.add(GZ.g);let seen=null,seenT=0,fanGz=false,hovT=0,dtN=.016;const grc=new THREE.Raycaster();
 const look=(P,D)=>{grc.set(P,D);grc.far=20;const x=best(grc,[...GY.map(y=>y.pick),...(fan?[fanBg,...fan.c.map(q=>q.m)]:[]),...[...units.values()].filter(u=>u.face||!u.i).map(u=>u.box),...[...setsM.values()].filter(q=>q.face||!q.i).map(q=>q.c),...[...handM.values()].filter(q=>!q.i&&!q.held).map(q=>q.c)]);const q=x?.object.userData.pick;return q?{q:q.k==='fan'||q.k==='grave'&&!GY[q.i].v?null:q,d:x.distance,fan:q.k==='fan'||q.k==='gc'}:null};
 function gazeUp(dt){const free=idle()&&!HX.some(Boolean)&&!pend1.some(Boolean)&&!FLY;let raw=null;GZ.update(app.headCam(),dt,free,(P,D)=>raw=look(P,D),q=>{if(q.k==='grave'){if(!fan)fanOpen(q.i);fan&&(fan.keep=T+.8)}else{seen=q;seenT=T;se('tap')}});fanGz=!!(raw&&(raw.fan||raw.q?.k==='grave'&&fan&&raw.q.i===fan.i));if(seen&&(GZ.lock!==seen||!free))seen=null}
 side.mesh.renderOrder=8;infoZ(14);facing=[foeL.mesh];let hk=null,mumT=12;const EA=new THREE.Vector3();applyView();
 function update(dt,t){T=t;dtN=dt;if(!hy&&!recenter())return;app.headCam().getWorldPosition(HD);veil.position.copy(HD);app.headCam().getWorldQuaternion(veil.quaternion);if(Math.abs(HD.y-hy)>.2){if((hyT+=dt)>1.5){hy=HD.y;hyT=0;applyView()}}else hyT=0;for(const w of[...tws]){w.t+=dt*1000*FF;const k=Math.min(1,w.t/w.ms);w.f(k);if(k===1){tws.delete(w);w.ok()}}
  if(!ended||ask)input();if(duel&&!ask&&app.hands.some(h=>h.down||h.gd||h.back))FF=5;gazeUp(dt);const p=G?.P[0],my=MY&&!busy&&!ask;
  if(hov!==hk){hk=hov;if(hov)se('tap')}
  {const H=HX.find(X=>X&&X.k!=='bar'),q=H?H.q:hov&&hov.k!=='life'&&hov.k!=='bar'&&hov.k!=='grave'&&hov.k!=='fan'?hov:seen;const ha=(set.hand||HAND).az,g=q===seen&&!H;let c=null,m=null,az=30;if(G&&q&&!duel&&!(ask&&!H)){if(q.k==='hand'&&!q.i){c=q.h.c;if(Math.abs(ha-az)<48)az=ha>0?ha-52:ha+52}else if(q.k==='gc'){c=q.c;az=fan&&fan.az>0?-32:32}else if(q.k==='mon'&&(q.face||!q.i)){c=q.c;m=q.face?q.m:null}else if(q.k==='set'&&(q.face||!q.i))c=q.b.c;if(g&&q.k!=='gc'&&q.k!=='hand'){app.headCam().getWorldQuaternion(HQ);const f=new THREE.Vector3(0,0,-1).applyQuaternion(HQ).applyAxisAngle(Y,-base.rotation.y),e=Math.atan2(f.x,-f.z)*57.3;az=e>8?e-34:e+34}}
   if(c){info.t=info.t0=T;info.lg=q===seen&&!H?.16:1;dI(c,m,Math.round(az/4)*4)}else if(cfg){const e=G.P[0].hand[0]?.c||CARDS[0];dI(e,null,-36)}else if(!HX.some(X=>X?.q.p===info)&&(T-(info.t||0)>(H||SEL||hov?.k==='life'?.16:info.lg)||ask||duel))dI(null)}
  for(const q of handM.values()){if(q.held)continue;const on=q===hov;q.f+=((on?1:0)-q.f)*Math.min(1,dt*14);const w=q.to.clone();if(!q.i){w.y+=q.f*.05;w.z+=q.f*.07}q.g.position.lerp(w,Math.min(1,dt*7));{const e=1-Math.min(1,dt*7);q.g.rotation.set(q.g.rotation.x*e,q.ry+(q.g.rotation.y-q.ry)*e,q.g.rotation.z*e)}q.g.scale.setScalar(1+q.f*.12);
   if(!q.i){const can=my&&!SEL&&(G.canSummon(p,q.h)||G.canMagic(p,q.h.c)||G.canSet(p,q.h));if(!q.e){q.e=new THREE.Mesh(HE,new THREE.MeshBasicMaterial({color:0xffd46a}));q.e.position.z=-.0045;q.g.add(q.e)}q.e.visible=can||on;q.e.material.color.set(on?0xffffff:0xffd46a)}}
  bar.userData.m.color.set(hov===barBox.userData.pick||HX.some(X=>X?.q===barBox.userData.pick)?0xfff0b0:0xb98a35);bar.scale.setScalar(hov===barBox.userData.pick?1.15:1);for(const p of panels)if(p.bar){const on=hov===p.box.userData.pick||HX.some(X=>X?.q.p===p);if(on!==p.hot){p.hot=on;for(const m of p.bar.children)if(m!==p.box)m.material=bm0[on?1:0]}}
  if(fan)for(const q of fan.c){q.t+=dt;const e=out(Math.max(0,Math.min(1,q.t/.28)));q.f+=((hov===q||seen===q?1:0)-q.f)*Math.min(1,dt*14);q.g.position.lerpVectors(q.a,q.b,e);q.g.position.y+=q.f*.03+Math.sin(e*Math.PI)*.12;q.g.rotation.y=q.ry+(1-e)*4;q.g.scale.setScalar(Math.max(.01,e)*(1+q.f*.16))}
  if(SEL?.p?.face){const m=SEL.p.mesh;m.lookAt(HD)}
  for(const y of GY){y.hot(hov?.k==='grave'&&hov.i===y.pick.userData.pick.i||fan?.i===y.pick.userData.pick.i?1:0);y.update(t,dt)}
  for(const u of units.values()){const S=u.d?.S||1,k=t*(u.c.god?.9:2.1)+u.ph;if(u.sz){const w=u.fg&&!u.pw?1.4:u.busy||u.born?1:u.rs;u.zk+=(w-u.zk)*Math.min(1,dt*(w>u.zk?16:5));u.sz.scale.setScalar(u.zk);if(u.i||u.c.god)u.label.position.y=u.d.h*u.zk+(u.c.god?.93:.16);else u.label.position.set(0,.13,.56);/* 自分の子の数字は足もとに(うしろの相手をかくさない) */const fo=foeSide&&!u.i&&!u.busy&&!u.c.god?.32:1;u.al=(u.al??1)+(fo-(u.al??1))*Math.min(1,dt*10);const mt=u.d.mat,tr=u.al<.97;if(mt.transparent!==tr){mt.transparent=tr;mt.needsUpdate=true}mt.opacity=tr?u.al:1;u.label.material.opacity=Math.max(.45,u.al);u.label.visible=!u.born&&!u.fg}
   if(u.mon&&!u.born&&!u.busy&&!u.nd&&!(u.m.ice&&u.m.lock>=G.turn)){const b=Math.sin(k)*.022,df=u.m.pos==='def'?.86:1;u.mon.scale.set(1-b*.5,(1+b)*df,1-b*.5);if(!u.c.god){const h=Math.max(0,Math.sin(k*.5+1)-.86)*7;u.mon.position.y=h*.05*S;u.mon.rotation.z=Math.sin(k*.5)*.018}
    // 飛ぶ子は羽ばたき、はう子はうねる
    const rq=u.d.R.ra.value,mv=u.d.move,fl=mv==='fly'&&!u.d.wing;rq.w=fl?.55:0;rq.z=mv==='slither'?.45:mv==='swim'||mv==='glide'?.3:0;rq.y=k*(fl?3:1.1);if(fl&&!u.c.god)u.mon.position.y=(.1+.05*Math.sin(k*3))*S}
   if(u.mon&&!u.born){const k2=k*(u.busy?3:1);if(u.d.wing){u.d.wing.rotation.x=Math.sin(k2*1.4)*(u.busy?.32:.16)}if(u.d.tail)u.d.tail.rotation.y=Math.sin(k2*.8)*.07;if(u.d.glow)u.d.glow.opacity=.35+.3*Math.sin(k*1.2)}
   const sel=SEL?.list.includes(u.m),sl=SEL?.got.includes(u.m)||SEL?.m===u.m||HX.some(X=>X?.q===u||X?.t===u.m),on=hov===u,can=my&&!SEL&&!u.i&&G.canAttack(p,u.m);if(!u.busy||sel){u.mark.visible=!u.born&&(!!sel||on||can||sl||!!u.nd);u.mark.material.color.set(u.nd?0xff3a2a:sl?0x7aff8a:sel?SEL.col:on?0xffffff:0xffd46a)}u.mark.rotation.y=t*.7;u.mark.scale.setScalar((u.c.god?1.6:1.15)*(sel||on||sl||endK>.04&&can?1.12+.07*Math.sin(t*(endK>.04?16:6)):1));u.mark.material.opacity=on||sel?1:.6;if(!u.face)u.cg.position.y=.42+Math.sin(t*1.5+u.ph)*.03}
  for(const q of setsM.values()){q.g.position.y=q.y+Math.sin(t*1.5+q.ph)*.025;q.c.scale.setScalar(q===hov?1.12:1)}
  lifeRing.visible=!!SEL?.list.includes('life')||HX.some(X=>X?.k==='atk'&&X.dir);if(lifeRing.visible)lifeRing.material.opacity=hov?.k==='life'||HX.some(X=>X?.t==='life')?1:.6;
  if(msgT&&T>msgT&&!SEL){msgT=0;msgP.mesh.visible=false}
  // 相手の神が立っている時は、相手のライフを横へよける
  {const gd=i=>[...units.values()].some(u=>u.i===i&&u.c.god),gx=gd(1)?(gd(0)?5.2:-5.4):0;for(const q of[foeL.mesh,lifeBox,lifeRing])q.position.x+=(gx-q.position.x)*Math.min(1,dt*4)}
  EF.update(dt*(FF>1?2:1));A.update(t);{app.headCam().getWorldQuaternion(HQ);CR.ear(HD,EA.set(0,0,-1).applyQuaternion(HQ))}
  // ときどき、だれかが小さく鳴く
  if(duel)mumT=Math.max(mumT,t+7);if(!duel&&t>mumT){mumT=t+13+Math.random()*12;const l=[...units.values()].filter(u=>u.mon&&!u.busy&&!u.born&&!u.gone);if(l.length)FT.mumble(l[Math.random()*l.length|0])}
  if(window.VAPP)window.VDBG=()=>({hov:hov&&[hov.k,hov.h?.c.id||hov.c?.id||hov.b?.c.id],turn:G?.turn,my:MY,busy,ended,ask:ask&&{t:ask.p.name,b:ask.p.btns.map(b=>b.id)},sel:SEL&&SEL.list.map(m=>m==='life'?m:m.u),lp:LP.map(Math.round),hand:G?.P.map(p=>p.hand.length),units:[...units.values()].map(u=>({u:u.u,i:u.i,id:u.c.id,face:u.face,busy:u.busy,born:u.born,p:u.g.position.toArray(),b:u.box.position.toArray(),z:u.zk,al:u.al})),err:window.VERR,hold:HX.map(X=>X&&{k:X.k,slot:X.slot?.s,mode:X.mode,flip:X.flip,t:X.t==='life'?'life':X.t?.u}),fly:!!FLY,info:infoC,fan:fan&&{i:fan.i,n:fan.c.length,all:fan.l.length,pg:fan.pg,ok:!!fan.ok},gaze:[GZ.k,GZ.lock?.k,seen?.k],view:[VW.e,VW.d,VW.x,VW.az],pos:set.pos,veil:veil.visible?veil.material.opacity:0,mon:G?.P.map(p=>p.mon.map(m=>m&&m.c.id+(m.face?'':'*'))),back:G?.P.map(p=>p.back.map(b=>b&&b.c.id)),mic:!!MIC,end:endK,duel,ff:FF,cry:CR.log&&CR.log.slice(-12),fg:[...units.values()].filter(u=>u.fg).length})}
 if(window.VAPP){const wp=o=>o&&o.getWorldPosition(new THREE.Vector3()).toArray(),rl=(x,y,z)=>root.localToWorld(new THREE.Vector3(x,y,z)).toArray();CR.log=[];window.VT={FT,F0,CR,EF,settle,ray:()=>[hov&&[hov.k,hov.h?.c.id||hov.c?.id],pend1.map(p=>p&&p.q.k),T-lastT],btn:(n,id)=>{const p=[...panels].filter(p=>p.name===n&&p.mesh.visible).at(-1);return p?.btnWorld(id)?.toArray()},hand:k=>{const h=G.P[0].hand[k];return h&&wp(handM.get(h.u).g)},unit:u=>wp(units.get(u)?.box),life:()=>wp(lifeBox),set:k=>{const b=G.P[0].back.filter(Boolean)[k];return b&&wp(setsM.get(b.u).g)},slot:(k,s,i=0)=>rl(...POS[k](i,s)),bar:n=>n?wp([...panels].filter(p=>p.name===n&&p.mesh.visible).at(-1)?.box):wp(bar),pan:n=>wp([...panels].filter(p=>p.name===n&&p.mesh.visible).at(-1)?.mesh),grave:i=>wp(GY[i].pick),gc:k=>wp(fan?.c[k]?.g),handG:()=>me.worldToLocal(HG.getWorldPosition(new THREE.Vector3())).toArray(),G:()=>G,sync,units,look:()=>{const c=app.headCam(),P=c.getWorldPosition(new THREE.Vector3()),D=new THREE.Vector3(0,0,-1).applyQuaternion(c.getWorldQuaternion(new THREE.Quaternion()));const x=look(P,D);return x&&[x.q?.k,x.d]},GY,rolled:i=>rolled(app.hands[i],false)}}
 let BG='',lastT=0;function start(){if(fan)fanShut();HX[0]=HX[1]=null;for(const u of[...units.values()])freeUnit(u);for(const q of setsM.values())root.remove(q.g,q.bl);setsM.clear();for(const q of handM.values())q.g.removeFromParent();handM.clear();oldHand.clear();LP[0]=LP[1]=8000;ended=false;busy=true;MY=false;fail=null;SEL=null;dF();dS();SE.music(BG=['bgm/cyber44','bgm/fantasy12','bgm/8bit25'][Math.random()*3|0]);
  G=new Game(CARDS,ui,Object.assign(Object.create(AI),{miss:o.miss||0}),undefined,[o.me,o.foe]);if(window.VFIRST!==undefined)G.first=window.VFIRST;const s=G.summon;const bt0=G.battle;G.battle=async function(...x){try{return await bt0.apply(this,x)}finally{settle()}};G.summon=function(p,h,f,of,at){for(const m of of)sac.add(m.u);return s.call(this,p,h,f,of,at)};safe(G.run(human))}
 app.onReset=()=>{hy=0};start();
 return{update,stop(){dead=true;fail=new Over();resolveTurn?.();for(const w of waits)w.ng(new Over());waits.clear();tws.clear();ask=null;asks=[];MIC?.r?.kill();MIC=null;for(const m of rings)m.removeFromParent();scene.remove(base,veil,GZ.g);scene.fog=null;for(const p of panels)p.free();root.traverse(m=>{if(m.isInstancedMesh)m.dispose()});EF.free()}}}
