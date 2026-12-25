// VRの1対1の戦い。決まりの計算は engine.js のまま。ここは見せ方と操作だけ
import * as THREE from './lib/three.module.js';
import{got,drawArt,monster}from'./vox.js';
import{Panel,text,sprite,rr,FONT}from'./ui.js';
import{arena,POS,LIFT}from'./arena.js';
const AC={火:'#d8432a',水:'#2f7fd6',地:'#9a6a2c',風:'#2f9a5c',光:'#d9a514',闇:'#7440a8'},FX={fire:[0xffe27a,0xff8a1e,0xd8300e],lava:[0xffe27a,0xff6a1a,0x7a1408],bubble:[0xe6fbff,0x6cc6ff,0x2f7fd6],wind:[0xe6ffe0,0x86e08a,0x2f9a5c],light:[0xffffff,0xfff0a0,0xffc93c],dark:[0xd9b0ff,0x8a4ad0,0x2c1450],poison:[0xd9ff9a,0x7fd03c,0x5a2a8a],zap:[0xffffff,0xffef6a,0x6ac0ff]},GOLD=[0xfff6d0,0xffd46a,0xc98a22],ROCK=[0xcabfae,0x8a7a68,0x4c4238];
const wmap={claw:ROCK,spike:ROCK,bite:ROCK,tackle:ROCK,rock:ROCK},fxOf=c=>FX[c.w]||wmap[c.w]||{火:FX.fire,水:FX.bubble,風:FX.wind,光:FX.light,闇:FX.dark,地:ROCK}[c.a]||GOLD;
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
const SG={};const slab=(w,d,c,hid)=>{const g=SG[w+'/'+d]??=new THREE.BoxGeometry(w,w*1.453,d);return new THREE.Mesh(g,[EDGE,EDGE,EDGE,EDGE,hid&&!c?bm(back()):c?bm(face(c)):bm(back()),bm(back())])};// +z がおもて
const glowTex=()=>cvTex(8,64,(x,W,H)=>{const q=x.createLinearGradient(0,0,0,H);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(1,'rgba(255,255,255,1)');x.fillStyle=q;x.fillRect(0,0,W,H)}),ringTex=()=>cvTex(128,128,x=>{x.strokeStyle='#fff';x.lineWidth=9;x.beginPath();x.arc(64,64,54,0,7);x.stroke();x.lineWidth=3;x.beginPath();x.arc(64,64,42,0,7);x.stroke()}),blobTex=()=>cvTex(64,64,x=>{const q=x.createRadialGradient(32,32,4,32,32,31);q.addColorStop(0,'rgba(0,0,0,.62)');q.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=q;x.fillRect(0,0,64,64)});

export function battle(app,o){const{scene}=app,root=new THREE.Group(),A=arena();scene.add(root);root.add(A.g);scene.fog=new THREE.Fog(0x241a3a,14,46);
 const SP=()=>window.VSPD??1;let dead=false,G=null,MY=false,busy=true,SEL=null,resolveTurn=null,fail=null,T=0,hov=null,ended=false;
 // ---- 時間(コマに合わせて進む)と、待っている約束(やめた時に全部ほどく)
 const tws=new Set(),waits=new Set();
 const pend=f=>new Promise((ok,ng)=>{if(dead)return ng(new Over());const w={ng};waits.add(w);f(v=>{waits.delete(w);ok(v)})});
 const tw=(ms,f)=>pend(ok=>tws.add({t:0,ms:Math.max(1,ms*SP()),f,ok})),wait=ms=>tw(ms,()=>{});
 const later=(ms,f)=>tw(ms,()=>{}).then(f).catch(()=>{}),play=(ms,f)=>tw(ms,f).catch(()=>{});
 // ---- 粒
 const PN=900,pm=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial(),PN),P=[],ob=new THREE.Object3D(),CO=new THREE.Color();pm.frustumCulled=false;root.add(pm);let pi=0;for(let i=0;i<PN;i++){P.push({l:0});ob.scale.setScalar(0);ob.updateMatrix();pm.setMatrixAt(i,ob.matrix);pm.setColorAt(i,CO.set(0xffffff))}
 const burst=(p,cols,n=40,sp=2,size=.05,o={})=>{for(let k=0;k<n;k++){const i=pi++%PN,a=Math.random()*6.283,u=Math.random()*2-1,r=Math.sqrt(1-u*u),v=sp*(.35+Math.random()*.65);Object.assign(P[i],{x:p.x+(Math.random()-.5)*(o.w||.2),y:p.y+(Math.random()-.5)*(o.h||.2),z:p.z+(Math.random()-.5)*(o.w||.2),vx:Math.cos(a)*r*v,vy:(o.up||0)+Math.abs(u)*v*(o.up?.3:1),vz:Math.sin(a)*r*v,l:1,d:1/(o.life||.8),s:size*(.6+Math.random()*.8),g:o.g??4.5});const c=cols[Math.random()*cols.length|0];Array.isArray(c)?CO.setRGB(c[0]/255,c[1]/255,c[2]/255,THREE.SRGBColorSpace):CO.set(c);pm.setColorAt(i,CO)}pm.instanceColor.needsUpdate=true};
 const parts=dt=>{for(let i=0;i<PN;i++){const q=P[i];if(q.l<=0){if(q.z0)continue;q.z0=1;ob.scale.setScalar(0)}else{q.z0=0;q.l-=dt*q.d;q.vy-=q.g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;if(q.y<.02&&q.g>0){q.y=.02;q.vy*=-.35;q.vx*=.7;q.vz*=.7}ob.position.set(q.x,q.y,q.z);ob.rotation.set(q.l*5,q.l*7,0);ob.scale.setScalar(Math.max(0,q.s*Math.min(1,q.l*2)))}ob.updateMatrix();pm.setMatrixAt(i,ob.matrix)}pm.instanceMatrix.needsUpdate=true};
 const gt=glowTex(),rt=ringTex(),bt=blobTex(),blobM=new THREE.MeshBasicMaterial({map:bt,transparent:true,depthWrite:false});
 const beamG=new THREE.CylinderGeometry(1,1,1,24,1,true).translate(0,.5,0),flat=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
 const add=(t,c,s)=>new THREE.MeshBasicMaterial({map:t,color:c,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:s||THREE.DoubleSide,fog:false});
 // 光の柱と輪
 const beam=(p,c,r,h,ms)=>{const m=new THREE.Mesh(beamG,add(gt,c));m.position.copy(p);root.add(m);play(ms,k=>{const e=out(Math.min(1,k*2.2));m.scale.set(r*(1.15-.35*k),h*e,r*(1.15-.35*k));m.material.opacity=k<.55?.62:.62*(1-(k-.55)/.45)}).then(()=>{root.remove(m);m.material.dispose()})};
 const ring=(p,c,r,ms)=>{const m=new THREE.Mesh(flat,add(rt,c));m.position.copy(p);m.position.y+=.04;root.add(m);play(ms,k=>{m.scale.setScalar(.2+r*2*out(k));m.rotation.y=k*2;m.material.opacity=1-k}).then(()=>{root.remove(m);m.material.dispose()})};
 const se=n=>{try{SE.play(n)}catch{}};
 // ---- 板
 const panels=new Set();const place=(p,az,y,r,tilt=0)=>{const a=az*Math.PI/180;p.mesh.position.set(Math.sin(a)*r,y+LIFT,-Math.cos(a)*r);p.mesh.rotation.set(0,-a,0,'YXZ');p.mesh.rotation.x=tilt;return p};
 const mk=(n,w,h,px)=>{const p=new Panel(n,w,h,px);panels.add(p);root.add(p.mesh);if(n==='menu'||n==='grid'){p.mesh.renderOrder=12;p.mesh.material.depthTest=false}return p},drop=p=>{panels.delete(p);p.free()};
 const msgP=mk('msg',3.4,.5,300);msgP.mesh.scale.setScalar(1.5);msgP.mesh.position.set(0,4.75,-8.2);let msgT=0;
 const log=t=>{msgP.draw((c,W,H)=>{rr(c,4,4,W-8,H-8,26);c.fillStyle='rgba(22,16,36,.82)';c.fill();let s=46;const w=t=>{c.font=`800 ${s}px ${FONT}`;return c.measureText(t).width};while(w(t)>W-70&&s>28)s-=2;text(c,t,W/2,w(t)>W-60?0:H/2-s*1.15,{size:s,align:'center',maxW:W-60,lh:1.5})});msgT=T+3.2;msgP.mesh.visible=true};
 const LP=[8000,8000];const lifeN=(c,v,x,y,s,col)=>text(c,String(Math.round(v)),x,y,{size:s,align:'center',ruby:false,color:col,edge:'#1a1028'});
 const foeL=mk('flife',2.1,.62,320);foeL.mesh.scale.setScalar(1.75);foeL.mesh.position.set(0,3.6,-8.2);const dF=()=>foeL.draw((c,W,H)=>{text(c,o.who.name,W/2,0,{size:44,align:'center',color:'#ffd0c0',edge:'#1a1028'});lifeN(c,LP[1],W/2,72,112,LP[1]<=2000?'#ff7a5a':'#fff')});
 const side=place(mk('side',.46,.42,980),47,1.04,1.02,-.14);const dS=()=>side.draw((c,W,H)=>{side.bg();text(c,'自分のライフ',W/2,6,{size:26,align:'center',color:'#bfe0ff'});lifeN(c,LP[0],W/2,58,92,LP[0]<=2000?'#ff7a5a':'#fff');if(MY&&!busy&&!SEL)side.button('end',24,176,W-48,130,'ターン終了',{main:true,size:44});else text(c,MY?'':'相手のターン',W/2,196,{size:34,align:'center',color:'#c9bfe6'});side.button('quit',24,320,W-48,74,'やめる',{size:28})});
 const info=place(mk('info',.52,.44,900),47,1.55,1.08);info.mesh.visible=false;let infoC=null;
 const dI=(c,m)=>{const k=c?(c.key||c.id)+(m?G.atk(m)+'/'+G.def(m):''):null;if(k===infoC)return;infoC=k;info.mesh.visible=!!c;if(c)info.draw((x,W,H)=>{info.bg();text(x,c.name,W/2,8,{size:36,align:'center',color:'#ffd46a',maxW:W-40});if(c.t==='モンスター')text(x,`攻撃 ${m?G.atk(m):c.p}　守備 ${m?G.def(m):c.g}`,W/2,74,{size:27,align:'center'});else text(x,c.t+(c.k?'・'+c.k:''),W/2,74,{size:27,align:'center'});text(x,c.tx||'とくべつな力はないが、力が強い。',26,132,{size:24,maxW:W-52,lh:1.8})})};
 // ---- えらぶ窓。返すのは番号(やめるは -1)
 // 窓は重ねられる(罠を聞かれている間でも、やめる窓を上に出せる)。いちばん上だけ見えて、押せる
 let ask=null,asks=[];const top=()=>{ask=asks.at(-1)||null;for(const a of asks)a.p.mesh.visible=a===ask},push=a=>{const i=asks.findIndex(x=>x.quit);i>=0&&!a.quit?asks.splice(i,0,a):asks.push(a);top();return a},rm=a=>{asks=asks.filter(x=>x!==a);drop(a.p);top()};
 const menu=(t,c,note,bs,{cancel=true,az=-20,y=1.42,q=false}={})=>pend(ok=>{const w=c?.92:.74,h=Math.max(c?.6:0,.2+(note?.1:0)+bs.length*.135+(cancel?.12:0)),p=place(mk('menu',w,h,860),az,y,.92);const L=c?.36*860:0;
  p.draw((x,W,H)=>{p.bg();if(c){x.save();x.translate(26,40);x.scale(1.06,1.06);paint(x,c,256,372);x.restore()}const X=L+24,ww=W-X-28;let y=text(x,t,X+ww/2,8,{size:30,align:'center',maxW:ww,color:'#ffd46a'})+12;if(note)y=text(x,note,X+ww/2,y-6,{size:22,align:'center',maxW:ww,color:'#ffb49a'})+10;bs.forEach((b,i)=>{p.button('b'+i,X,y,ww,98,b,{main:i===0,size:32});y+=112});if(cancel)p.button('x',X,y,ww,78,'やめる',{size:28})});
  const done=v=>{if(!asks.includes(me))return;rm(me);ok(v)},me=push({p,cancel:cancel?()=>done(-1):null,press:id=>done(id==='x'?-1:+id.slice(1)),quit:q})});
 // カードをならべて選ぶ
 const grid=(t,opts,cancel=false)=>pend(ok=>{let pg=0;const N=10,p=place(mk('grid',1.5,.98,760),0,1.5,1.28);const cd=o=>o.c||(o.b?.face&&o.b.c);
  const dr=()=>p.draw((x,W,H)=>{p.bg();text(x,t,W/2,8,{size:34,align:'center',color:'#ffd46a',maxW:W-60});const l=opts.slice(pg*N,pg*N+N),tx=l.some(o=>!cd(o));if(tx)l.forEach((o,i)=>p.button('g'+(pg*N+i),60,100+i*112,W-120,98,cd(o)?.name||o.no||'伏せカード',{size:32}));
   else{const cw=182,gh=264,n=Math.min(5,l.length);l.forEach((o,i)=>{const X=W/2-n*(cw+22)/2+i%5*(cw+22)+11,Y=(l.length>5?92:200)+(i/5|0)*(gh+22),id='g'+(pg*N+i),hid=o.face===false&&o.owner!==undefined&&G.ctrl(o)?.i!==0;x.save();x.translate(X,Y);if(p.hov===id){x.fillStyle='#fff6d0';rr(x,-8,-8,cw+16,gh+16,14);x.fill()}x.scale(cw/256,cw/256);if(hid)x.drawImage(back().image,0,0,256,372);else paint(x,cd(o),256,372);x.restore();if(o.pos&&!hid)text(x,o.owner!==undefined&&G.ctrl(o)?.i===1?'相手':'自分',X+cw/2,Y+gh-60,{size:24,align:'center',edge:'#000'});p.btns.push({id,x:X,y:Y,w:cw,h:gh})})}
   if(opts.length>N)p.button('n',W-210,H-86,180,68,'つぎ',{size:28});if(cancel)p.button('x',W/2-110,H-86,220,68,'やめる',{size:28})});dr();
  const done=v=>{if(!asks.includes(me))return;rm(me);ok(v)},me=push({p,cancel:cancel?()=>done(-1):null,press:id=>{if(id==='n'){pg=(pg+1)%Math.ceil(opts.length/N);dr()}else done(id==='x'?-1:+id.slice(1))}})});
 const banner=async(t,col,ms=900)=>{const s=sprite(3.2,.8,300,(c,W,H)=>text(c,t,W/2,H*.08,{size:118,align:'center',color:col,edge:'#1a1028'}));s.position.set(0,2.2,-4);root.add(s);await tw(ms,k=>{const e=k<.2?out(k/.2):1;s.scale.set(3.2*(.6+.4*e),.8*(.6+.4*e),1);s.material.opacity=k<.8?e:1-(k-.8)/.2}).finally(()=>s.userData.free())};
 // ---- 場の物。u(番号)で見分けて、engine の様子に合わせる
 const units=new Map(),setsM=new Map(),handM=new Map(),killed=new Set(),sac=new Set();
 const vpos=(m,i,s)=>m.c.god?new THREE.Vector3(i?0:-6.2,0,i?-11.2:-6.4):new THREE.Vector3(...POS.mon(i,s)),yaw=(m,i)=>m.c.god?(i?0:.55):i?Math.PI+.62:.62;
 const labelDraw=u=>{const m=u.m,k=[G.atk(m),G.def(m),m.pos,m.poison,m.lock>=G.turn&&m.ice,m.god].join();if(u.lk===k)return;u.lk=k;u.label.userData.draw((c,W,H)=>{rr(c,2,2,W-4,H-4,18);c.fillStyle='rgba(18,12,30,.8)';c.fill();const d=m.pos==='def';text(c,(d?'守':'攻')+(d?G.def(m):G.atk(m)),W/2,H/2-37,{size:52,align:'center',ruby:false,color:d?'#a9d4ff':G.atk(m)>m.c.p?'#9aff9a':G.atk(m)<m.c.p?'#ff9a8a':'#ffe0a0'});if(m.poison){c.fillStyle='#9be04a';c.beginPath();c.arc(18,18,11,0,7);c.fill()}})};
 function makeUnit(m,i,s){const g=new THREE.Group(),u={m,i,s,g,u:m.u,c:m.c,face:m.face,pos:m.pos,busy:0,ph:Math.random()*6,k:'mon'};u.home=vpos(m,i,s);g.position.copy(u.home);
  u.card=slab(.56,.035,m.face?m.c:null,!m.face);u.cg=new THREE.Group();u.cg.position.copy(new THREE.Vector3(...POS.mon(i,s)));u.cg.add(u.card);root.add(u.cg);
  u.box=new THREE.Mesh(new THREE.BoxGeometry(.9,1,.7),new THREE.MeshBasicMaterial({visible:false}));u.box.userData.pick=u;root.add(u.box);
  u.mark=new THREE.Mesh(flat,add(rt,0xffd46a));u.mark.scale.setScalar(1.15);u.mark.position.copy(u.cg.position);u.mark.position.y=.03;u.mark.visible=false;root.add(u.mark);
  if(m.face)body(u);root.add(g);return u}
 function body(u){const M=u.mon=monster(u.c),d=M.userData;u.d=d;u.face=true;M.rotation.y=yaw(u.m,u.i);u.g.add(M);u.blob=new THREE.Mesh(flat,blobM);u.blob.position.y=.05;u.blob.scale.set(d.w*1.25,1,d.w*.95);u.g.add(u.blob);const s=u.c.god?5.5:u.i?1.5:1;u.label=sprite(.56*s,.2*s,300/s);u.label.position.set(0,d.h+.17*s,0);u.label.material.depthTest=!u.i;u.g.add(u.label);u.lk='';labelDraw(u);
  const w=Math.max(.8,Math.min(1.3,d.w));u.box.scale.set(u.c.god?6:w/.9,u.c.god?7:Math.max(.6,d.h),u.c.god?3:1);if(u.c.god)A.setDim(.45)}
 function lay(u){const r=u.card,m=u.m;const f=u.face;u.cg.rotation.set(f?-Math.PI/2:-1.05,0,0);u.cg.position.set(...POS.mon(u.i,u.s));u.cg.position.y=f?.035:.42;u.card.rotation.z=m.pos==='def'||!f?Math.PI/2:u.i?Math.PI:0}
 function freeUnit(u){for(const o of[u.g,u.cg,u.box,u.mark])root.remove(o);u.mark.material.dispose();u.label?.userData.free();units.delete(u.u);if(u.c.god&&![...units.values()].some(x=>x.c.god))A.setDim(0)}
 const mid=u=>{const v=u.g.position.clone();v.y+=u.d?u.d.h*.5:.4;return v};
 function die(u,how){units.delete(u.u);u.gone=true;u.box.visible=false;u.mark.visible=false;const v=mid(u);if(u.label)u.label.visible=false;
  if(how==='sac'){beam(new THREE.Vector3(u.g.position.x,0,u.g.position.z),0xffe6a0,.4,2.4,600);burst(v,GOLD,30,.6,.035,{up:2,g:-1,life:.8,h:.6});play(480,k=>{if(u.mon)u.mon.scale.set(1-k,1+k,1-k)}).then(()=>freeUnit(u));return}
  if(how==='back'){se('flip');play(420,k=>{u.g.position.y=k*1.2;u.g.scale.setScalar(1-k);u.cg.scale.setScalar(1-k)}).then(()=>freeUnit(u));return}
  se('destroy');const S=u.d?.S||.6,pal=u.d?u.d.pal:ROCK;
  // 体がゆれて、点にくだける
  play(u.c.god?900:170,k=>{if(u.mon)u.mon.position.x=Math.sin(k*40)*.04*S}).then(()=>{if(u.mon)u.mon.visible=false;if(u.blob)u.blob.visible=false;burst(v,pal,u.c.god?420:Math.min(190,90+S*50|0),1.4+S*.7,u.c.god?.2:.028+.018*S,{w:.5*S,h:.8*S,life:1.25});ring(new THREE.Vector3(v.x,0,v.z),0xffffff,.6*S+.3,420);play(260,k=>u.cg.scale.setScalar(1-k)).then(()=>freeUnit(u))})}
 function sync(){if(!G||dead)return;const live=new Set();
  for(const p of G.P)p.mon.forEach((m,s)=>{if(!m)return;live.add(m.u);let u=units.get(m.u);if(u&&u.c!==m.c){burst(mid(u),fxOf(m.c),50,1.6,.045);freeUnit(u);u=null}
   if(!u){u=makeUnit(m,p.i,s);units.set(m.u,u);lay(u);if(m.face){u.born=1;if(u.mon)u.mon.visible=false,u.label.visible=false}else{se('set');u.cg.scale.setScalar(.01);play(320,k=>u.cg.scale.setScalar(out(k)))}later(1400,()=>appear(u))}
   u.m=m;if(u.i!==p.i||u.s!==s){u.i=p.i;u.s=s;u.home=vpos(m,p.i,s);u.mark.position.set(...POS.mon(p.i,s));u.mark.position.y=.03;if(u.mon)u.mon.rotation.y=yaw(m,p.i);if(!u.busy)play(360,k=>u.g.position.lerp(u.home,k))}
   if(m.face&&!u.face){u.cg.remove(u.card);u.card=slab(.56,.035,m.c);u.cg.add(u.card);body(u)}lay(u);if(u.label&&!u.born)labelDraw(u);u.box.position.set(u.home.x,u.c.god?3.5:u.d?Math.max(.3,u.d.h/2):.42,u.home.z)});
  for(const u of[...units.values()])if(!live.has(u.u)){const o=G.P[u.m.owner],inHand=o.hand.some(h=>h.c===u.c&&!handM.has(h.u)&&!oldHand.has(h.u))||!G.P.some(p=>p.grave.some(h=>h.c===u.c))&&!u.c.tok;die(u,sac.has(u.u)?'sac':inHand?'back':'')}
  // 魔法・罠。伏せは、ういた石のカード
  const ls=new Set();for(const p of G.P)p.back.forEach((b,s)=>{if(!b)return;ls.add(b.u);let q=setsM.get(b.u);if(q&&q.face!==!!b.face){root.remove(q.g);setsM.delete(b.u);q=null}if(!q){const g=new THREE.Group(),c=slab(b.face?.34:.4,.05,b.face?b.c:null,!b.face);g.add(c);const bl=new THREE.Mesh(flat,blobM);root.add(bl);bl.scale.set(.6,1,.6);q={k:'set',b,i:p.i,g,c,bl,face:!!b.face,ph:Math.random()*6};c.userData.pick=q;setsM.set(b.u,q);root.add(g);if(!b.face)se('set');play(380,k=>g.scale.setScalar(out(k)))}
   q.b=b;q.i=p.i;q.s=s;const[x,,z]=POS.back(p.i,s);q.g.position.set(x,b.face?.2:.3,z);q.bl.position.set(x,.03,z);q.y=q.g.position.y;q.g.rotation.x=b.face?-1.05:-1.12});
  for(const[k,q]of setsM)if(!ls.has(k)){setsM.delete(k);root.remove(q.bl);play(220,k=>q.g.scale.setScalar(1-k)).then(()=>root.remove(q.g))}
  hands();piles();for(const i of[0,1]);side.f&&dS()}
 const oldHand=new Set();
 // 手札は左に横ならび。相手の手札は奥に裏向き
 const AZ=-58*Math.PI/180,hr=new THREE.Vector3(Math.cos(AZ),0,Math.sin(AZ)),hc=new THREE.Vector3(Math.sin(AZ)*1.02,1.1+LIFT,-Math.cos(AZ)*1.02);
 function hands(){const l=new Set();for(const p of G.P){const n=p.hand.length;p.hand.forEach((h,k)=>{l.add(h.u);let q=handM.get(h.u);if(!q){q={k:'hand',h,i:p.i,g:new THREE.Group(),f:0};q.c=slab(p.i?.3:.17,.006,p.i?null:h.c,!!p.i);q.g.add(q.c);q.c.userData.pick=q;q.g.position.copy(p.i?new THREE.Vector3(3.2,1,-7):deckP);if(!p.i)q.g.rotation.y=-.9;root.add(q.g);handM.set(h.u,q);if(!p.i&&G.turn)se('draw')}
   if(p.i)q.to=new THREE.Vector3((k-(n-1)/2)*.36,1.35+Math.sin(k*1.7)*.03,-7.1),q.ry=0;else{const st=Math.min(.186,1.16/Math.max(1,n));q.to=hc.clone().addScaledVector(hr,(k-(n-1)/2)*st);q.to.addScaledVector(new THREE.Vector3(-Math.sin(AZ),0,Math.cos(AZ)),k*.004);q.ry=-AZ}})}
  for(const[k,q]of handM)if(!l.has(k)){handM.delete(k);root.remove(q.g)}for(const p of G.P)for(const h of p.hand)oldHand.add(h.u)}
 // 右にデッキと墓地
 const deckP=new THREE.Vector3(1.34,.84+LIFT,-.42),grP=new THREE.Vector3(1.42,.8+LIFT,-.06),pile=(p,w,ry)=>{const g=new THREE.Group();g.position.copy(p);g.rotation.y=ry;const m=new THREE.Mesh(new THREE.BoxGeometry(w,1,w*1.453),[EDGE,EDGE,bm(back()),EDGE,EDGE,EDGE]);g.add(m);const st=new THREE.Mesh(new THREE.BoxGeometry(w*1.35,.8,w*1.8),new THREE.MeshLambertMaterial({color:0x5c5274}));st.position.y=-.4;g.add(st);const n=sprite(w*1.1,w*.5,500);n.position.y=w*.55;g.add(n);root.add(g);return{g,m,n,v:-1,w}};
 const PL=[[pile(deckP,.18,-1),0,'deck'],[pile(grP,.18,-1.2),0,'grave'],[pile(new THREE.Vector3(3.3,.8,-6.6),.4,0),1,'deck'],[pile(new THREE.Vector3(3.95,.8,-6.6),.4,0),1,'grave']];
 function piles(){for(const[q,i,k]of PL){const l=G.P[i][k],n=l.length;if(n===q.v)continue;q.v=n;const h=Math.max(.001,n*.0032*(q.w/.18));q.m.scale.y=h;q.m.position.y=h/2;q.m.visible=n>0;q.m.material=[EDGE,EDGE,bm(k==='grave'&&n?face(l.at(-1).c):back()),EDGE,EDGE,EDGE];q.n.userData.draw((c,W,H)=>text(c,(k==='grave'?'墓地':'')+n,W/2,H*.1,{size:k==='grave'?30:46,align:'center',edge:'#1a1028'}))}}
 // ---- 召喚の見せ方。生贄0=小さい輪 1=光の柱 2=大きな柱と地ひびき 神=空が暗くなり、地面からせり上がる
 async function appear(u){if(!u||!u.born||u.gone)return;u.born=0;const c=u.c,F=fxOf(c),p=u.home.clone(),S=u.d.S;u.mon.visible=true;u.busy++;
  if(c.god){se('roar');A.setDim(1);for(let k=0;k<4;k++)later(k*380,()=>{ring(p,F[1],3+k,900);burst(p,F,70,3.5,.16,{up:5,w:5,life:1.3})});beam(p,F[1],2.6,14,2400);u.mon.position.y=-u.d.h;await tw(2300,k=>{u.mon.position.y=-u.d.h*(1-out(k));u.mon.position.x=Math.sin(k*60)*.05*(1-k)});se('roar');A.setDim(.45)}
  else if(c.s>1||c.ex){se('big');ring(p,F[1],1.7,900);beam(p,F[1],.85,6,1100);for(let k=0;k<6;k++){const a=k/6*6.283;later(k*70,()=>burst(new THREE.Vector3(p.x+Math.cos(a)*.8,.05,p.z+Math.sin(a)*.8),F,16,.8,.06,{up:3.4,life:.8}))}await tw(850,k=>{const e=out(k);u.mon.scale.setScalar(.15+.85*e);u.mon.position.y=(1-e)*2.2});se('smash');burst(p,[...F,...ROCK],70,2.6,.06);ring(p,0xffffff,1.6,420)}
  else if(c.s){se('big');ring(p,F[1],1.05,650);beam(p,F[1],.5,3.4,720);await tw(560,k=>{const e=out(k);u.mon.scale.set(e,.2+.8*e,e);u.mon.position.y=(1-e)*.9});burst(p,F,36,1.7,.05)}
  else{se('summon');ring(p,F[1],.6,480);burst(p,F,18,1.2,.035,{up:1.3});await tw(360,k=>{const e=k<.7?out(k/.7)*1.12:1.12-.12*(k-.7)/.3;u.mon.scale.setScalar(Math.max(.02,e))})}
  u.mon.scale.setScalar(1);u.mon.position.set(0,0,0);u.busy--;u.label.visible=true;u.lk='';labelDraw(u)}
 const num=(p,t,col,s=1)=>{const q=sprite(1.1*s,.4*s,300/s,(c,W,H)=>text(c,t,W/2,H*.05,{size:86,align:'center',ruby:false,color:col,edge:'#1a1028'}));q.position.copy(p);root.add(q);play(1000,k=>{q.position.y=p.y+.45*s*out(k);q.material.opacity=k<.7?1:(1-k)/.3}).then(()=>q.userData.free())};
 const bigCard=async(c,t,i)=>{const s=slab(.95,.03,c);s.position.set(0,2.2,-2.9);root.add(s);se(c.t==='罠'?'trap':'magic');const F=c.t==='罠'?FX.dark:FX.light;burst(s.position,F,40,1.6,.035,{g:.5});await tw(1050,k=>{const e=out(Math.min(1,k/.3));s.rotation.y=(1-e)*3.1;s.scale.setScalar(k>.85?Math.max(.01,1-(k-.85)/.15):.3+.7*e);s.position.y=2.05+.15*e}).finally(()=>root.remove(s))};
 const uOf=m=>units.get(m?.u);
 const life=async(i,to)=>{const a=LP[i];await tw(Math.min(700,200+Math.abs(to-a)*.25),k=>{const v=a+(to-a)*k;if(Math.abs(v-LP[i])>40||k===1){LP[i]=v;i?dF():dS()}});LP[i]=to;i?dF():dS()};
 const strike=new THREE.Vector3(0,1.1,-1.7);
 const F0={draw:async()=>{sync()},
  say:async t=>{log(t);await wait(/セットした|ドロー/.test(t)?420:640)},
  toss:async i=>{sync();await banner(i?'相手が先攻':'あなたが先攻','#ffd46a',1300)},
  turn:async i=>{MY=false;sync();se('mine');await banner(i?'相手のターン':'あなたのターン',i?'#ff9a8a':'#9fe0ff',900)},
  show:async(c,t)=>{sync();if(c.t==='モンスター'&&/召喚/.test(t)){log(`${c.name}　${t.replace(/が.*?(..召喚|召喚)した$/,'の$1')}`);const l=[...units.values()].filter(u=>u.born);await Promise.all(l.map(appear));return}log(`${t}「${c.name}」`);await bigCard(c,t)},
  hit:async(i,n)=>{const p=i?new THREE.Vector3(0,2.9,-7.6):new THREE.Vector3(.9,1.35+LIFT,-1.05);se(n<0?'damage':'heal');num(p,(n<0?'−':'+')+Math.abs(n),n<0?'#ff8a6a':'#9aff9a',i?1.7:.55);if(n<0&&!i)for(const h of app.hands)app.buzz(h,.7,120);await life(i,G.P[i].lp)},
  reveal:async m=>{const u=uOf(m);if(!u||u.face)return;se('flip');await tw(300,k=>{u.cg.rotation.x=-1.05+k*2.6;u.cg.position.y=.42+k*.3});u.m.face=true;m.face=true;u.cg.remove(u.card);u.card=slab(.56,.035,m.c);u.cg.add(u.card);body(u);lay(u);burst(mid(u),fxOf(m.c),24,1.3,.04);await wait(180)},
  fight:async(m,t,i)=>{const u=uOf(m);if(!u?.mon)return;sync();se('tap');u.busy++;const d=(t&&uOf(t)?uOf(t).home:i?new THREE.Vector3(0,0,-7.2):strike).clone().sub(u.home).setY(0).normalize();u.dir=d;u.mark.visible=true;u.mark.material.color.set(0xff6a4a);await tw(300,k=>{u.mon.position.copy(d).multiplyScalar(-.3*Math.min(1,u.d.S)*ease(k));u.mon.scale.set(1+.06*k,1-.08*k,1+.06*k)})},
  clash:async(m,t,a,b)=>{const u=uOf(m),v=t&&uOf(t);if(!u?.mon)return;u.busy++;const g=u.c.god,i=u.i,to=v?v.home.clone():i?strike.clone().setY(0):new THREE.Vector3(0,0,-7),from=u.home.clone(),dir=to.clone().sub(from).setY(0),L=dir.length();dir.normalize();const stop=from.clone().addScaledVector(dir,Math.max(0,L-(v?.42+.2*(u.d.S+(v.d?.S||.6)):g?2:.5))),F=fxOf(m.c);
   if(!t)num(mid(u),String(a),'#ffe0a0',i?1.2:.9);else{num(mid(u),String(a),'#ffe0a0',i?1.2:.9);num(mid(v),String(b),t.pos==='def'?'#a9d4ff':'#ffe0a0',v.i?1.2:.9)}
   if(g){// 神は動かず、光をうちおろす
    se('beam');const s=mid(u),e=v?mid(v):to.clone().setY(1.3);for(let k=0;k<14;k++)later(k*34,()=>burst(s.clone().lerp(e,k/13),F,20,1.2,.13,{g:0,life:.5}));await wait(560)}
   else{se('attack');await tw(v?260:360,k=>{const e=k*k;u.g.position.lerpVectors(from,stop,e);u.g.position.y=Math.sin(k*Math.PI)*.22;u.mon.position.set(0,0,0);u.mon.scale.set(1,1,1)})}
   const h=v?mid(v).lerp(mid(u),.3):to.clone().setY(i?1:1.5);se(v?'smash':'direct');burst(h,F,g?120:v?64:80,3.2,g?.14:.055,{life:.7});ring(new THREE.Vector3(h.x,0,h.z),F[1],1.1,380);if(v?.mon)play(260,k=>{v.mon.position.copy(dir).multiplyScalar(Math.sin(k*Math.PI)*.22)});await wait(150);
   if(!g){play(380,k=>{u.g.position.lerpVectors(stop,u.home,ease(k));u.g.position.y=Math.sin(k*Math.PI)*.12}).then(()=>{u.busy=0;u.g.position.copy(u.home)});await wait(200)}else u.busy=0;u.mon.scale.setScalar(1);u.mon.position.set(0,0,0)},
  crack:async m=>{const u=uOf(m);if(!u)return;se('crack');burst(mid(u),ROCK,140,3,.17,{w:3,h:3,life:1.3});await tw(500,k=>{u.mon.position.x=Math.sin(k*50)*.09*(1-k)})},
  freeze:async m=>{const u=uOf(m);if(u){se('crack');burst(mid(u),[0xffffff,0xbfeaff,0x7ac8f0],50,1.2,.05);await wait(260)}},
  pay:async(i,n)=>{se('direct');await life(i,G.P[i].lp)},
  pick:async(t,opts,pi)=>{sync();return grid(t,opts)},
  yes:async(t,c,pi)=>{sync();se('trap');return await menu(t,c,'',['発動する','発動しない'],{cancel:false,az:-8})===0},
  over:async w=>{if(dead)return;busy=true;MY=false;ended=true;sync();SE.music('');se(w===0?'win':'lose');await banner(w===0?'勝利！':'敗北…',w===0?'#ffd46a':'#a9b4ff',1900);const r=await menu(w===0?'あなたの勝ち！':'あなたの負け',null,'',['もう1回','おわる'],{cancel:false,az:0,y:1.5});r===0?start():app.end()}};
 const ui=new Proxy(F0,{get:(f,k)=>k in f?f[k]:k==='auto'||k==='then'||typeof k==='symbol'?undefined:async()=>{sync()}});
 // ---- 自分の番
 async function human(){busy=false;MY=true;sync();await new Promise(r=>resolveTurn=r);busy=true;MY=false;SEL=null;dS();if(fail){const e=fail;fail=null;throw e}}
 async function act(f,hand){if(busy)return;const p=G.P[0];if(hand&&p.fought&&!p.main2){if(G.mons(p).some(m=>G.canAttack(p,m))&&await menu('まだ攻撃できるモンスターがいます',null,'',['メインフェイズ2へ'])!==0)return;G.toMain2(p)}busy=true;SEL=null;sync();try{await f()}catch(e){fail=e;resolveTurn?.();return}busy=false;sync()}
 const why=(p,c)=>c.t==='モンスター'?(!G.canCall(p)?'召喚は1ターンに1回です':G.need(p,c)>G.offer(p).length?`生贄が足りません(あと${G.need(p,c)-G.offer(p).length}体)`:'場がいっぱいです'):c.t==='罠'?'魔法・罠の場所がいっぱいです':'今は使えません';
 // 場の子を順に選ぶ
 const choose=(t,list,n,col)=>pend(ok=>{log(t);const got=[];SEL={list,col,got,pick(m){const k=got.indexOf(m);k<0?got.push(m):got.splice(k,1);se('tap');if(got.length>=n){SEL=null;dS();ok(got)}},cancel(){SEL=null;dS();ok(null)}};dS()});
 async function tapHand(h){const p=G.P[0],c=h.c,b=[],f=[];if(G.canSummon(p,h)){b.push(c.s?`生贄${G.need(p,c)}体で召喚`:'召喚する','裏で守りにおく');f.push(true,false)}if(G.canMagic(p,c)){b.push('発動する');f.push('m')}if(G.canSet(p,h)){b.push('ふせる');f.push('s')}
  const i=await menu(c.name,c,b.length?'':why(p,c),b,{az:-24});if(i<0||busy)return;if(f[i]==='m')return act(()=>G.magic(p,h),c.k!=='速攻');if(f[i]==='s')return act(()=>G.set(p,h),1);
  const n=G.need(p,c);let of=[];if(n){const all=G.offer(p);of=all.length===n?[...all]:await choose(`生贄にするモンスターを${n}体えらぶ`,all,n,0xffe6a0);if(!of||busy)return}return act(()=>G.summon(p,h,f[i],of),1)}
 async function tapMon(m){const p=G.P[0],atk=G.canAttack(p,m),turn=G.canTurn(p,m);if(!atk&&!turn){const r=!m.face?'裏側なので攻撃できません':m.pos==='def'?'守備表示なので攻撃できません':G.turn<=1?'最初のターンは攻撃できません':p.main2?'メインフェイズ2では攻撃できません':m.attacks?'もう攻撃しました':'このターンは動けません';await menu(m.c.name,m.c,r,[],{az:-14});return}
  const b=[],f=[];if(atk){b.push('攻撃する');f.push('a')}if(turn){b.push(!m.face?'表にする':m.pos==='atk'?'守備表示にする':'攻撃表示にする');f.push('t')}const i=await menu(m.c.name,m.c,'',b,{az:-14});if(i<0||busy)return;if(f[i]==='t')return act(()=>G.flip(p,m),1);
  const ts=G.targets(p),dir=!ts.length||G.sneak(p,m);if(!ts.length)return act(()=>G.attack(p,m,null));
  const r=await choose('攻撃する相手をえらぶ',dir?[...ts,'life']:ts,1,0xff6a4a);if(!r||busy)return;return act(()=>G.attack(p,m,r[0]==='life'?null:r[0]))}
 async function tapSet(b){const p=G.P[0];if(b.face)return;const c=G.canBack(p,b),i=await menu(b.c.name,b.c,c?'':b.c.t==='罠'?'相手の動きに合わせて、発動できる時に聞かれます':'今は使えません',c?['発動する']:[],{az:-14});if(i===0&&!busy)return act(()=>G.magic(p,b))}
 const lifeBox=new THREE.Mesh(new THREE.BoxGeometry(2.4,1.2,.4),new THREE.MeshBasicMaterial({visible:false}));lifeBox.scale.set(1.5,1.1,1);lifeBox.position.set(0,3.5,-8.1);lifeBox.userData.pick={k:'life'};root.add(lifeBox);const lifeRing=sprite(2.7,1,200,(c,W,H)=>{rr(c,8,8,W-16,H-16,40);c.lineWidth=12;c.strokeStyle='#ff6a4a';c.stroke()});lifeRing.scale.set(3.9,1.3,1);lifeRing.position.set(0,3.55,-8.15);lifeRing.visible=false;root.add(lifeRing);
 const safe=f=>f?.catch?.(e=>{if(!(e instanceof Over)){console.error(e);window.VERR=String(e.stack||e)}});
 function press(q){if(SEL){const x=q.k==='life'?'life':q.k==='mon'?q.m:null;if(x&&SEL.list.includes(x))SEL.pick(x);return}if(busy||!MY||ask)return;se('tap');if(q.k==='hand'&&!q.i)safe(tapHand(q.h));else if(q.k==='mon'&&!q.i)safe(tapMon(q.m));else if(q.k==='set'&&!q.i)safe(tapSet(q.b))}
 async function quit(){if(asks.some(a=>a.quit))return;ask?.cancel?.();const r=await menu('対戦をやめますか？(負けになります)',null,'',['つづける','やめる'],{cancel:false,az:18,q:true});if(r===1)app.end()}
 // ---- 光線
 let main=app.hands[1];
 function input(){const ms=[...panels].filter(p=>p.mesh.visible&&(p.btns.length||p===ask?.p)).map(p=>p.mesh);for(const p of panels)p._h=null;hov=null;let used=false;
  for(const h of app.hands)if(h.down)main=h;for(const h of app.hands){if(!h.on)continue;const rc=app.ray(h);h.line.scale.z=5;if(h.back){if(ask?.cancel)ask.cancel();else if(SEL)SEL.cancel()}
   let hit=ms.length&&rc.intersectObjects(ms,false)[0];if(ask&&hit&&hit.object!==ask.p.mesh&&hit.object!==side.mesh)hit=null;
   if(hit){const p=hit.object.userData.panel,b=p.at(hit.uv);h.dot.visible=true;h.dot.position.copy(hit.point);h.line.scale.z=hit.distance;if(b){p._h=b.id;if(p.hov!==b.id)app.buzz(h,.2,15)}if(h.down&&b&&!used){used=true;app.buzz(h);se('tap');if(p===side)b.id==='end'?(MY&&!busy&&!SEL&&!ask&&(se('end'),resolveTurn())):safe(quit());else if(ask?.p===p)ask.press(b.id)}continue}
   if(ask){if(h.down&&ask.cancel)ask.cancel();continue}
   const L=[lifeBox,...[...units.values()].map(u=>u.box),...[...setsM.values()].map(q=>q.c),...[...handM.values()].filter(q=>!q.i).map(q=>q.c)].filter(o=>SEL?(o.userData.pick.k==='mon'?SEL.list.includes(o.userData.pick.m):o===lifeBox&&SEL.list.includes('life')):o!==lifeBox);
   const x=rc.intersectObjects(L,false)[0];if(x){const q=x.object.userData.pick;h.dot.visible=true;h.dot.position.copy(x.point);h.line.scale.z=x.distance;if(h===main||!hov)hov=q;if(h.down&&!used){used=true;app.buzz(h);press(q)}}}
  for(const p of panels)p.hover(p._h)}
 side.mesh.renderOrder=info.mesh.renderOrder=8;let hk=null;
 function update(dt,t){T=t;for(const w of[...tws]){w.t+=dt*1000;const k=Math.min(1,w.t/w.ms);w.f(k);if(k===1){tws.delete(w);w.ok()}}
  if(!ended||ask)input();const p=G?.P[0],my=MY&&!busy&&!ask;
  if(hov!==hk){hk=hov;if(hov)se('tap')}
  {const q=hov;if(!G||!q||q.k==='life')dI(null);else if(q.k==='hand')dI(q.h.c);else if(q.k==='mon')(q.face||!q.i)?dI(q.c,q.face?q.m:null):dI(null);else(q.face||!q.i)?dI(q.b.c):dI(null)}
  for(const q of handM.values()){const on=q===hov;q.f+=((on?1:0)-q.f)*Math.min(1,dt*14);const w=q.to.clone();if(!q.i){w.y+=q.f*.05;w.addScaledVector(new THREE.Vector3(-Math.sin(AZ),0,Math.cos(AZ)),q.f*.07)}q.g.position.lerp(w,Math.min(1,dt*7));q.g.rotation.y+=(q.ry-q.g.rotation.y)*Math.min(1,dt*7);q.g.rotation.x=q.i?0:-.22;q.g.scale.setScalar(1+q.f*.12);
   if(!q.i){const can=my&&!SEL&&(G.canSummon(p,q.h)||G.canMagic(p,q.h.c)||G.canSet(p,q.h));if(!q.e){q.e=new THREE.Mesh(new THREE.PlaneGeometry(.186,.263),new THREE.MeshBasicMaterial({color:0xffd46a}));q.e.position.z=-.0045;q.g.add(q.e)}q.e.visible=can||on;q.e.material.color.set(on?0xffffff:0xffd46a)}}
  for(const u of units.values()){const S=u.d?.S||1,k=t*(u.c.god?.9:2.1)+u.ph;if(u.mon&&!u.born&&!u.busy&&!(u.m.ice&&u.m.lock>=G.turn)){const b=Math.sin(k)*.022,df=u.m.pos==='def'?.86:1;u.mon.scale.set(1-b*.5,(1+b)*df,1-b*.5);if(!u.c.god){const h=Math.max(0,Math.sin(k*.5+1)-.86)*7;u.mon.position.y=h*.05*S;u.mon.rotation.z=Math.sin(k*.5)*.018}
    if(u.d.wing){u.d.wing.rotation.x=Math.sin(k*1.4)*.16}if(u.d.tail)u.d.tail.rotation.y=Math.sin(k*.8)*.07;if(u.d.glow)u.d.glow.opacity=.35+.3*Math.sin(k*1.2)}
   const sel=SEL?.list.includes(u.m),sl=SEL?.got.includes(u.m),on=hov===u,can=my&&!SEL&&!u.i&&G.canAttack(p,u.m);if(!u.busy||sel){u.mark.visible=!u.born&&(!!sel||on||can);u.mark.material.color.set(sl?0x7aff8a:sel?SEL.col:on?0xffffff:0xffd46a)}u.mark.rotation.y=t*.7;u.mark.scale.setScalar((u.c.god?1.6:1.15)*(sel||on?1.12+.05*Math.sin(t*6):1));u.mark.material.opacity=on||sel?1:.6;if(!u.face)u.cg.position.y=.42+Math.sin(t*1.5+u.ph)*.03}
  for(const q of setsM.values()){q.g.position.y=q.y+Math.sin(t*1.5+q.ph)*.025;q.c.scale.setScalar(q===hov?1.12:1)}
  lifeRing.visible=!!SEL?.list.includes('life');if(lifeRing.visible)lifeRing.material.opacity=hov?.k==='life'?1:.6;
  if(msgT&&T>msgT&&!SEL){msgT=0;msgP.mesh.visible=false}
  // 相手の神が立っている時は、相手のライフを横へよける
  {const gd=i=>[...units.values()].some(u=>u.i===i&&u.c.god),gx=gd(1)?(gd(0)?5.2:-5.4):0;for(const q of[foeL.mesh,lifeBox,lifeRing])q.position.x+=(gx-q.position.x)*Math.min(1,dt*4)}
  parts(dt);A.update(t);
  if(window.VAPP)window.VDBG=()=>({hov:hov&&[hov.k,hov.h?.c.id||hov.c?.id||hov.b?.c.id],turn:G?.turn,my:MY,busy,ended,ask:ask&&{t:ask.p.name,b:ask.p.btns.map(b=>b.id)},sel:SEL&&SEL.list.map(m=>m==='life'?m:m.u),lp:LP.map(Math.round),hand:G?.P.map(p=>p.hand.length),units:[...units.values()].map(u=>({u:u.u,i:u.i,id:u.c.id,face:u.face,busy:u.busy,born:u.born,p:u.g.position.toArray(),b:u.box.position.toArray()})),err:window.VERR})}
 window.VT={btn:(n,id)=>{const p=[...panels].filter(p=>p.name===n).at(-1);return p?.btnWorld(id)?.toArray()},hand:k=>{const h=G.P[0].hand[k];return h&&handM.get(h.u).g.position.toArray()},unit:u=>units.get(u)?.box.position.toArray(),life:()=>lifeBox.position.toArray(),set:k=>{const b=G.P[0].back.filter(Boolean)[k];return b&&setsM.get(b.u).g.position.toArray()},G:()=>G,sync,units,ray:()=>{const h=app.hands.find(h=>h.src?.handedness==='right'),r=app.ray(h);return{i:h.i,on:h.on,o:r.ray.origin.toArray(),d:r.ray.direction.toArray(),p:r.intersectObjects([...panels].map(p=>p.mesh),false).map(x=>[x.object.userData.panel.name,x.distance]),c:r.intersectObjects([...handM.values()].map(q=>q.c),false).map(x=>x.distance)}}};
 function start(){for(const u of[...units.values()])freeUnit(u);for(const q of setsM.values())root.remove(q.g,q.bl);setsM.clear();for(const q of handM.values())root.remove(q.g);handM.clear();oldHand.clear();LP[0]=LP[1]=8000;ended=false;busy=true;MY=false;fail=null;SEL=null;dF();dS();SE.music(['bgm/cyber44','bgm/fantasy12','bgm/8bit25'][Math.random()*3|0]);
  G=new Game(CARDS,ui,Object.assign(Object.create(AI),{miss:o.miss||0}),undefined,[o.me,o.foe]);if(window.VFIRST!==undefined)G.first=window.VFIRST;const s=G.summon;G.summon=function(p,h,f,of,at){for(const m of of)sac.add(m.u);return s.call(this,p,h,f,of,at)};safe(G.run(human))}
 start();
 return{update,stop(){dead=true;fail=new Over();resolveTurn?.();for(const w of waits)w.ng(new Over());waits.clear();tws.clear();ask=null;asks=[];scene.remove(root);scene.fog=null;for(const p of panels)p.free();root.traverse(m=>{if(m.isInstancedMesh)m.dispose()})}}}
