// マイハウスのモンスター。カードを持っている子を、手でつかんで部屋に置く。歩く・ねる・あそぶ・鳴く・なでると喜ぶ。
// 置いた場所(おうち)だけを記録し(本体の setPets)、そのまわりで気ままにすごす。泳ぐ子は水そう、飛ぶ子は空中
import * as THREE from './lib/three.module.js';
import{V,cl,ease,cvs,C3,builder}from'./build.js';
import{Panel,text,rr}from'./ui.js';
import{load,artOf,drawArt,monster}from'./vox.js';
import{kindOf,moveOf}from'./kind.js';
import{getSave,refresh,actions,EVERY_CARD,PET_MAX,petsOf,syncNow}from'./data.js';
const rnd=(a,b)=>a+Math.random()*(b-a),SPD={run:.55,walk:.3,scuttle:.5,slither:.26,hop:.4,glide:.34,roll:.42,fly:.6,swim:.22},AT=['','火','水','風','地','光','闇'];
/** 部屋での大きさ(高さの目安) */const tall=c=>c.god?.98:c.s>1||c.ex?.66:c.hr?.58:c.s?.48:.36;
const FLOAT=c=>/アヒル|ペンギン|カモ/.test(c.name);// 水の上にうかぶ子
export const swims=c=>FLOAT(c)||kindOf(c)==='sakana'&&moveOf(c)==='swim';
export function pets(app,W,{R,COL,TK,CB,HC,HQ,EF,tw,se,near:headFree}){
 const G=new THREE.Group();W.add(G);const PM=new THREE.MeshBasicMaterial({visible:false}),UNIT=new THREE.BoxGeometry(1,1,1),L=[],HX=[null,null];let dead=false,ready=false,T=0,busy=0;
 const inv=new THREE.Quaternion(),q0=new THREE.Quaternion(),q1=new THREE.Quaternion(),P0=V(),P1=V(),hd=V();
 // ---- 水そう。TK=[x,z,横(z方向の長さ),奥行(x方向),台の高さ,水の高さ]
 const[tx,tz,tl,td,ty,th]=TK;{const b=builder(),k=C3(0x5a341e),lt=C3(0x9a6038);b.box(tx,ty/2,tz,td+.04,ty,tl+.04,k);for(const s of[-1,1])b.box(tx-td/2-.022,ty/2,tz+s*tl/4,.02,ty-.1,tl/2-.06,lt);b.box(tx,ty+.02,tz,td,.04,tl,C3(0xf0dca8));for(let i=0;i<9;i++)b.box(tx+rnd(-.2,.2),ty+.05,tz+rnd(-.45,.45)*tl,.05,.04,.05,C3([0x8a8a96,0xb0a890,0x6a7a8a][i%3]),{ry:i});for(let i=0;i<7;i++){const x=tx+.16+rnd(-.05,.05),z=tz+(i-3)*tl/8;for(let j=0;j<5;j++)b.box(x+Math.sin(j+i)*.012,ty+.07+j*.07,z,.022,.075,.03,C3(j%2?0x3fa455:0x2f8a46),{ry:j})}
  for(const[a,c]of[[-1,-1],[1,-1],[-1,1],[1,1]])b.box(tx+a*td/2,ty+th/2+.02,tz+c*tl/2,.018,th+.04,.018,C3(0x2a2140));for(const s of[-1,1]){b.box(tx+s*td/2,ty+th+.045,tz,.022,.022,tl+.02,C3(0x2a2140));b.box(tx,ty+th+.045,tz+s*tl/2,td,.022,.022,C3(0x2a2140))}G.add(b.mesh(new THREE.MeshLambertMaterial({vertexColors:true})))}
 const water=new THREE.Mesh(new THREE.BoxGeometry(td-.02,th-.03,tl-.02),new THREE.MeshBasicMaterial({color:0x58bdf0,transparent:true,opacity:.26,depthWrite:false}));water.position.set(tx,ty+th/2+.02,tz);water.renderOrder=3;G.add(water);const top=new THREE.Mesh(new THREE.PlaneGeometry(td-.02,tl-.02).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xc8f0ff,transparent:true,opacity:.4,depthWrite:false}));top.position.set(tx,ty+th+.005,tz);top.renderOrder=4;G.add(top);
 const tPk=new THREE.Mesh(UNIT,PM);tPk.position.set(tx,ty+th/2,tz);tPk.scale.set(td+.06,th+.25,tl+.06);G.add(tPk);
 // ---- えらぶ板(右のかべ)。CB=[x,z]
 const CP=new Panel('pets',1.24,1.0,900);CP.mesh.position.set(CB[0],1.42,CB[1]);CP.mesh.rotation.y=-Math.PI/2;G.add(CP.mesh);{const b=builder(),m=new THREE.Matrix4().makeRotationY(-Math.PI/2).setPosition(R,0,CB[1]);b.box(0,1.42,.02,1.32,1.08,.03,C3(0x5a341e),{m});b.box(0,.42,.19,1.3,.06,.36,C3(0xa8703e),{m});b.box(0,.2,.19,1.24,.4,.32,C3(0x7a4a2c),{m});for(const[x,c]of[[-.4,0xd8643a],[0,0x3f8fae],[.4,0x8c5ab0]]){b.box(x,.49,.2,.34,.09,.26,C3(c),{m});b.box(x,.55,.2,.24,.05,.18,C3(0xf4e6c0),{m})}G.add(b.mesh(new THREE.MeshLambertMaterial({vertexColors:true})))}
 let tab='',pg=0,ids=[],ck='',hv='';const cc=document.createElement('canvas');cc.width=CP.W;cc.height=CP.H;const own=id=>getSave().collection[id]||0,out=id=>L.filter(p=>p.c.id===id).length+HX.filter(X=>X&&X.p.c.id===id&&X.isNew).length;
 const PP=15,cellOf=i=>[30+i%5*213,122+(i/5|0)*216],list=()=>{ids=EVERY_CARD.map(c=>c.id).filter(id=>BY[id]?.t==='モンスター'&&own(id)>0&&(!tab||BY[id].a===tab));/* いま家にいる子を前へ */const h=new Set(L.map(p=>p.c.id));ids=[...ids.filter(i=>h.has(i)),...ids.filter(i=>!h.has(i))]};
 const draw=()=>{const last=Math.max(0,Math.ceil(ids.length/PP)-1);pg=cl(pg,0,last);const l=ids.slice(pg*PP,pg*PP+PP),key=l.join();if(ck!==key){ck=key;const x=cc.getContext('2d'),go=()=>{x.clearRect(0,0,cc.width,cc.height);l.forEach((id,i)=>{const[X,Y]=cellOf(i);rr(x,X,Y,202,206,16);x.fillStyle='#362b52';x.fill();drawArt(x,BY[id],X+24,Y+4,154,154);const n=BY[id].name;text(x,n,X+101,Y+146,{size:Math.min(30,184/[...n].length),align:'center'})})};go();void Promise.all(l.flatMap(i=>artOf(BY[i])).map(load)).then(()=>{if(!dead&&ck===key){go();CP.draw()}})}
  CP.draw((c,w,h,p)=>{CP.bg();AT.forEach((a,i)=>p.button('a'+a,26+i*112,20,104,84,a||'全部',{size:a?44:32,main:a===tab}));const n=L.length;text(c,'🏠',w-268,34,{size:44,ruby:false});text(c,n+'／'+PET_MAX,w-36,34,{size:46,align:'right',ruby:false,color:n>=PET_MAX?'#ff9a8a':'#9affb0'});c.drawImage(cc,0,0);l.forEach((id,i)=>{const[X,Y]=cellOf(i),b='m'+id,k=out(id);if(k){c.lineWidth=8;c.strokeStyle='#9affb0';rr(c,X,Y,202,206,16);c.stroke()}if(k>=own(id)){c.fillStyle='rgba(14,8,24,.5)';rr(c,X,Y,202,206,16);c.fill()}if(p.hov===b){c.lineWidth=9;c.strokeStyle='#ffe07a';rr(c,X,Y,202,206,16);c.stroke()}p.btns.push({id:b,x:X,y:Y,w:202,h:206})});
   if(pg>0)p.button('p-',30,h-122,190,96,'◀',{size:48});if(pg<last)p.button('p+',w-220,h-122,190,96,'▶',{size:48});text(c,pg+1+'／'+(last+1),w/2,h-104,{size:36,align:'center',ruby:false})})};
 // ---- かげ・ねむりの印・ハート
 const sm=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:cvs(64,64,x=>{const q=x.createRadialGradient(32,32,4,32,32,31);q.addColorStop(0,'rgba(30,14,10,.5)');q.addColorStop(1,'rgba(30,14,10,0)');x.fillStyle=q;x.fillRect(0,0,64,64)})}),sg=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),emo=(t,s)=>new THREE.SpriteMaterial({transparent:true,depthWrite:false,map:cvs(64,64,x=>{x.font='800 '+s+'px sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=7;x.strokeStyle='#fff';x.strokeText(t,32,34);x.fillStyle=t==='♥'?'#ff5a86':'#5a6ad0';x.fillText(t,32,34)})}),hM=emo('♥',52),zM=emo('Z',40),HS=[...Array(10)].map(()=>{const s=new THREE.Sprite(hM);s.visible=false;s.userData.l=0;G.add(s);return s});
 const heart=(p,n=1)=>{for(let i=0;i<n;i++){const s=HS.find(s=>s.userData.l<=0);if(!s)return;s.userData.l=1.2;s.position.set(p.x+rnd(-.1,.1),p.y+rnd(0,.08),p.z+rnd(-.1,.1));s.visible=true}};
 // ---- 動ける所
 const free=(x,z,r)=>Math.abs(x)<R-.2-r&&Math.abs(z)<R-.2-r&&!COL.some(([a,b,c,d])=>x>a-r&&x<b+r&&z>c-r&&z<d+r),clear=(x,z,a,b,r)=>{const n=Math.ceil(Math.hypot(a-x,b-z)/.1);for(let i=1;i<=n;i++)if(!free(x+(a-x)*i/n,z+(b-z)*i/n,r))return false;return true};
 const rad=p=>Math.min(.24,p.w*.4);
 /** いちばん近い、立てる所 */const stand=(x,z,r)=>{x=cl(x,-R+.25+r,R-.25-r);z=cl(z,-R+.25+r,R-.25-r);if(free(x,z,r))return[x,z];for(let d=.1;d<4;d+=.1)for(let a=0;a<16;a++){const u=x+Math.cos(a*.3927)*d,w=z+Math.sin(a*.3927)*d;if(free(u,w,r))return[u,w]}return[0,.6]};
 const inTank=p=>[tx,tz,(td-p.d)/2-.03,(tl-p.w)/2-.03];
 // ---- 1ぴき
 const make=(id,x,z,r)=>{const c=BY[id],m=monster(c),u=m.userData,sw=swims(c);let k=tall(c)/Math.max(u.h,u.w*.8);if(sw)k=Math.min(k,.3/u.h,.42/u.w);m.scale.setScalar(k);const g=new THREE.Group();g.add(m);G.add(g);const sh=new THREE.Mesh(sg,sm);sh.renderOrder=1;G.add(sh);
  const p={id,c,m,u,g,sh,k,h:u.h*k,w:Math.max(.12,u.w*k),d:.2*u.S*k,home:[x,z],mv:sw?'swim':u.move==='swim'?'glide':u.move,sw,fl:FLOAT(c),fly:!sw&&u.move==='fly',yaw:r||0,ty:r||0,st:'idle',t:rnd(.5,3),tg:V(),ph:rnd(0,9),hop:0,cry:rnd(0,4),met:false,love:0,sp:0,held:false,y:0,z:null,turn:0};const s=sw?[cl(x,tx-.05,tx+.05),cl(z,tz-tl*.3,tz+tl*.3)]:stand(x,z,rad(p));if(sw){p.home=s}g.position.set(s[0],sw?ty+th*.5:p.fly?1.5+rnd(0,.4):0,s[1]);p.y=g.position.y;
  const pk=new THREE.Mesh(UNIT,PM);pk.scale.set(Math.max(.16,p.w),Math.max(.16,p.h),Math.max(.16,Math.min(p.w,.4)));pk.userData.pet=p;G.add(pk);p.pk=pk;app.cries?.warm(u.kind,u.S);return p};
 const drop0=p=>{p.g.removeFromParent();p.sh.removeFromParent();p.pk.removeFromParent();p.z?.removeFromParent();p.m.userData.mat.dispose();p.m.userData.glow?.dispose()};
 const save=()=>{refresh();actions.setPets(L.map(p=>[p.c.id,+p.home[0].toFixed(2),+p.home[1].toFixed(2),+p.ty.toFixed(2)]));void syncNow()};
 const wp=p=>W.localToWorld(P1.copy(p.g.position).setY(p.g.position.y+p.h*.6)).clone(),say=(p,m='call',v=.55)=>app.cries?.play({kind:p.u.kind,S:p.u.S,id:p.c.id},m,wp(p),v);
 const goTo=(p,x,z,y)=>{p.st='walk';p.tg.set(x,y??0,z);p.t=9};
 const think=p=>{const[hx,hz]=p.home,k=Math.random(),at=p.g.position;p.z&&(p.z.visible=false);
  if(p.sw){const[cx,cz,a,b]=inTank(p);return goTo(p,cx+rnd(-a,a),cz+rnd(-b,b),p.fl?ty+th-p.h*.3:ty+.06+rnd(.05,Math.max(.06,th-p.h-.08)))}
  if(p.fly){if(k<.25){p.st='idle';p.t=rnd(1.5,4);return}for(let i=0;i<9;i++){const x=cl(hx+rnd(-1.5,1.5),-1.9,1.9),z=cl(hz+rnd(-1.5,1.5),-1.9,1.9);if(Math.hypot(x-hd.x,z-hd.z)>.9+p.w)return goTo(p,x,z,rnd(1.35,2.2-p.h*.6))}p.st='idle';p.t=2;return}
  if(k<.2){p.st='sleep';p.t=rnd(9,20);return}if(k<.42){p.st='idle';p.t=rnd(1.5,5);p.ty=rnd(-3,3);return}
  // 近くにだれかいたら、あいさつに行く
  const o=k<.6&&L.find(q=>q!==p&&!q.sw&&!q.fly&&!q.held&&q.st!=='sleep'&&q.g.position.distanceTo(at)<1.8);if(o){const a=Math.atan2(at.x-o.g.position.x,at.z-o.g.position.z),D=rad(p)+rad(o)+.16,x=o.g.position.x+Math.sin(a)*D,z=o.g.position.z+Math.cos(a)*D;if(free(x,z,rad(p))&&clear(at.x,at.z,x,z,rad(p)*.8)){goTo(p,x,z);p.pal=o;return}}
  for(let i=0;i<12;i++){const x=hx+rnd(-1.1,1.1),z=hz+rnd(-1.1,1.1);if(free(x,z,rad(p))&&Math.hypot(x-hd.x,z-hd.z)>.6&&clear(at.x,at.z,x,z,rad(p)*.8))return goTo(p,x,z)}p.st='idle';p.t=2};
 const look=(p,to)=>p.ty=Math.atan2(to.x-p.g.position.x,to.z-p.g.position.z);
 const happy=(p,n=2)=>{p.love=1;if(p.hop<=0)p.hop=1;heart(P0.copy(p.g.position).setY(p.g.position.y+p.h),n)};
 // ---- ボール。投げると、走る子が追いかける
 const ball=new THREE.Mesh(new THREE.IcosahedronGeometry(.075,2),new THREE.MeshLambertMaterial({map:cvs(64,32,(c)=>{['#e8402e','#fff6e0','#2f8ff0','#fff6e0','#ffcf3a','#fff6e0'].forEach((k,i)=>{c.fillStyle=k;c.fillRect(i*10.7,0,11,32)})})})),bv=V();ball.position.set(1.0,.075,1.2);G.add(ball);const bPk=new THREE.Mesh(UNIT,PM);bPk.scale.setScalar(.2);G.add(bPk);let bT=0,bh=null;
 const stepBall=dt=>{const b=ball.position;if(bh)return;bv.y-=9*dt;b.addScaledVector(bv,dt);if(b.y<.075){b.y=.075;if(bv.y<-.6){se('tap');bv.y*=-.62}else bv.y=0;const f=Math.exp(-dt*1.5);bv.x*=f;bv.z*=f}const m=R-.12;for(const a of['x','z'])if(Math.abs(b[a])>m){b[a]=Math.sign(b[a])*m;bv[a]*=-.6}if(b.y>2.5){b.y=2.5;bv.y=-Math.abs(bv.y)*.5}
  for(const[x0,x1,z0,z1,h]of COL)if(b.x>x0-.07&&b.x<x1+.07&&b.z>z0-.07&&b.z<z1+.07&&b.y<h){const d=[[b.x-x0+.07,'x',-1],[x1+.07-b.x,'x',1],[b.z-z0+.07,'z',-1],[z1+.07-b.z,'z',1]].filter(([,a,s])=>Math.abs(b[a]+s*.2)<R-.1).sort((a,b)=>a[0]-b[0])[0];if(d){b[d[1]]+=d[2]*d[0];bv[d[1]]=d[2]*Math.max(.3,Math.abs(bv[d[1]])*.5)}}
  ball.rotation.x+=bv.z*dt*13;ball.rotation.z-=bv.x*dt*13;bT=Math.max(0,bT-dt)};
 // ---- 毎コマ
 const step=(p,dt)=>{const g=p.g.position,R4=p.u.R,ra=R4.ra.value,rb=R4.rb.value;p.t-=dt;p.love=Math.max(0,p.love-dt*.8);p.cry-=dt;let sp=0;const d2=Math.hypot(g.x-hd.x,g.z-hd.z);
  if(!p.held){
   // 近づくと、こちらを向いて鳴く
   if(d2<1.25&&!p.met&&!p.sw){p.met=true;if(p.st!=='chase'){p.st='greet';p.t=2.6;look(p,hd);if(p.cry<=0){say(p,'call',.5);p.cry=9}p.hop=1}}else if(d2>1.9)p.met=false;
   if(p.st==='chase'){const b=ball.position;if(bh||bT<=0){p.st='idle';p.t=1}else{const D=Math.hypot(b.x-g.x,b.z-g.z);if(D<rad(p)+.13){const a=rnd(-.9,.9)+Math.atan2(b.x-g.x,b.z-g.z);bv.set(Math.sin(a)*1.5,1.6,Math.cos(a)*1.5);bT=Math.min(bT,5);happy(p,1);se('set');if(p.cry<=0){say(p,'win',.45);p.cry=3}p.st='idle';p.t=.7}else if(b.y<.6){p.tg.set(b.x,0,b.z);sp=SPD[p.mv]*1.9}else look(p,b)}}
   if(p.st==='walk')sp=SPD[p.mv];
   if(sp){const dx=p.tg.x-g.x,dz=p.tg.z-g.z,D=Math.hypot(dx,dz);if(p.st==='walk'&&(D<.05||p.t<0)){p.st='idle';p.t=p.sw?rnd(0,1.5):rnd(1,4);if(p.pal){const o=p.pal;p.pal=null;look(p,o.g.position);look(o,g);if(o.st!=='chase'&&!o.held){o.st='idle';o.t=2.5}p.hop=o.hop=1;p.t=2.5;if(p.cry<=0){say(p,'idle',.6);p.cry=8}}}else{p.ty=Math.atan2(dx,dz);const s=Math.min(D,sp*dt*(p.mv==='hop'||p.mv==='roll'?Math.max(0,Math.sin(p.ph*3))*1.8:1)),nx=g.x+dx/(D||1)*s,nz=g.z+dz/(D||1)*s;/* あるいていて、人にぶつからない・家具に入らない */if(p.sw||p.fly||(free(nx,nz,rad(p)*.7)||!free(g.x,g.z,rad(p)*.7))&&(Math.hypot(nx-hd.x,nz-hd.z)>.45||Math.hypot(nx-hd.x,nz-hd.z)>d2)){g.x=nx;g.z=nz}else if(p.st==='walk'){p.st='idle';p.t=.6}if(p.sw||p.fly)p.y+=cl(p.tg.y-p.y,-dt*.3,dt*.3)}}
   // 飛ぶ子は、顔の前をふさがないように、はなれて飛ぶ
   if(p.fly&&p.st!=='fall'){const m=.75+p.w*.7;if(d2<m){const a=dt*1.3/(d2||1),x=cl(g.x+(g.x-hd.x||.01)*a,-2.1,2.1),z=cl(g.z+(g.z-hd.z)*a,-2.1,2.1);if(Math.hypot(x-g.x,z-g.z)<dt*.3){/* かべぎわなら、横へ */g.x=cl(g.x-(g.z-hd.z)*a*1.4,-2.1,2.1);g.z=cl(g.z+(g.x-hd.x)*a*1.4,-2.1,2.1)}else{g.x=x;g.z=z}if(p.st==='walk'&&Math.hypot(p.tg.x-hd.x,p.tg.z-hd.z)<m){p.st='idle';p.t=.4}}}
   if(p.t<0&&p.st!=='walk'&&p.st!=='chase')think(p);
   if(p.st==='idle'&&p.cry<-14&&Math.random()<dt*.05){say(p,'idle',.5);p.cry=0}
   // 重なったら、少しよける
   if(!p.sw&&!p.fly)for(const o of L)if(o!==p&&!o.sw&&!o.fly&&!o.held){const dx=g.x-o.g.position.x,dz=g.z-o.g.position.z,D=Math.hypot(dx,dz),m=(rad(p)+rad(o))*.8;if(D<m){const a=D>.01?dt*.5/D:0,nx=g.x+(dx*a||dt*.2),nz=g.z+dz*a;if(free(nx,nz,rad(p)*.7)){g.x=nx;g.z=nz}}}
   if(!p.sw&&!p.fly)p.y=Math.max(0,p.y-dt*3)}
  // 体の動き
  p.sp+=((sp?1:0)-p.sp)*Math.min(1,dt*7);const sl=p.st==='sleep'&&!p.held,mv=p.mv;p.ph+=dt*(1+p.sp*(mv==='scuttle'?2.6:1.6)+(p.held?1.5:0));let dy=((p.ty-p.yaw+Math.PI)%6.2832+6.2832)%6.2832-Math.PI;const tr=cl(dy*5,-4,4);p.yaw+=tr*dt;if(Math.abs(dy)<.01)p.yaw=p.ty;
  p.hop=Math.max(0,p.hop-dt*1.3);const hb=p.hop>0?Math.abs(Math.sin(p.hop*Math.PI*2))*.07:0,bob=mv==='glide'?.09+.03*Math.sin(p.ph*2):p.fly?.05*Math.sin(p.ph*2.4):p.sw?.015*Math.sin(p.ph*1.7):(mv==='hop'||mv==='roll')?Math.max(0,Math.sin(p.ph*3))*.09*p.sp:0;if(!p.held)g.y=p.y+bob+(p.sw?0:hb);
  const leg=mv==='run'||mv==='walk'||mv==='scuttle';ra.x=leg?p.sp:p.held?.6:0;ra.y=p.ph*(p.fly?9:leg?7:3);ra.z=mv==='slither'?.25+.5*p.sp:p.sw||mv==='glide'?.3:.04;ra.w=p.fly&&!p.u.wing?.7:0;if(p.u.wing)p.u.wing.scale.x=1;rb.x+=((sl?.55:0)-rb.x)*Math.min(1,dt*3);rb.y+=((p.love>.3?.35:0)-rb.y)*Math.min(1,dt*6);rb.w=0;
  const br=1+.02*Math.sin(T*(sl?1.6:3)+p.ph*.2);p.m.scale.set(p.k*(2-br),p.k*br*(sl?.86:1),p.k*(2-br));/* 横を向いた絵の子は、頭の向きが進む向き */p.m.rotation.y=p.u.f?-p.u.f*Math.PI/2:0;p.m.rotation.z=0;p.g.rotation.y=p.yaw;if(!p.held)p.g.rotation.x=p.g.rotation.z=0;
  p.sh.visible=!p.sw&&!p.held&&g.y<2.4;if(p.sh.visible){const s=p.w*1.15*(1-cl(g.y/3.2));p.sh.position.set(g.x,.018,g.z);p.sh.scale.set(s,1,s*.8)}p.pk.position.set(g.x,g.y+p.h/2,g.z);p.pk.rotation.y=p.yaw;
  if(sl){p.z??=(()=>{const s=new THREE.Sprite(zM);G.add(s);return s})();const k=(T*.5+p.ph*.01)%1;p.z.visible=true;p.z.position.set(g.x+.05+k*.08,g.y+p.h+.03+k*.18,g.z);p.z.scale.setScalar(.05+.05*k)}else if(p.z)p.z.visible=false};
 // ---- 手
 const dot=(h,x)=>{h.dot.visible=true;h.dot.position.copy(x.point);h.line.scale.z=x.distance};
 const take=(h,p,isNew,btn)=>{p.held=true;p.st='held';HX[h.i]={p,isNew,btn,t:0,s:0};if(p.z)p.z.visible=false;se('draw');app.buzz(h,.5,40);say(p,'call',.6);p.cry=4};
 const pull=async(id,h,btn)=>{if(busy||HX[h.i])return;if(L.length+HX.filter(X=>X?.isNew).length>=PET_MAX||out(id)>=own(id)){se('crack');app.buzz(h,.7,120);return}busy=1;await Promise.all(artOf(BY[id]).map(load));busy=0;if(dead||HX[h.i])return;const p=make(id,CB[0]-.4,CB[1],0);h.ray.getWorldPosition(P0);p.g.position.copy(W.worldToLocal(P0));take(h,p,true,btn);if(btn==='g'?h.sq<=.5:h.trig<=.5)HX[h.i].tap=1;/* 読んでいる間にはなしていた時は、もう1回おすまで持っている */draw()};
 const aimFloor=h=>{const o=W.worldToLocal(h.ray.getWorldPosition(V())),d=V(0,0,-1).applyQuaternion(h.ray.getWorldQuaternion(q0)).applyQuaternion(q1.copy(W.quaternion).invert());if(d.y<-.08){const s=-o.y/d.y;if(s<7)return[cl(o.x+d.x*s,-R,R),cl(o.z+d.z*s,-R,R)]}return[o.x+d.x*.25,o.z+d.z*.25]};
 const mark=new THREE.Mesh(new THREE.RingGeometry(.15,.2,36).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x9affb0,transparent:true,opacity:.85,depthWrite:false}));mark.visible=false;G.add(mark);
 const overP=h=>{const r=app.ray(h);r.far=3;return r.intersectObject(CP.mesh,false)[0]};
 const release=(h,X)=>{HX[h.i]=null;const p=X.p;p.held=false;p.met=true;if(overP(h)){/* 板の上ではなすと、カードへもどる */if(!X.isNew)L.splice(L.indexOf(p),1);drop0(p);se('gate');if(!X.isNew)save();list();return draw()}
  const[x,z]=aimFloor(h);if(p.sw){p.home=[cl(x,tx-.05,tx+.05),cl(z,tz-tl*.3,tz+tl*.3)];const a=p.g.position.clone(),b=V(tx,ty+th*.55,p.home[1]);p.st='fall';p.t=9;void tw(430,k=>{p.g.position.lerpVectors(a,b,ease(k));p.g.position.y+=Math.sin(k*Math.PI)*.45;p.y=p.g.position.y}).then(()=>{if(dead)return;p.st='idle';p.t=.3;se('set');EF.burst(V(tx,ty+th,p.home[1]),[0xe6fbff,0x6cc6ff,0xffffff],26,1.2,.016,{up:1.4})})}
  else{const s=stand(x,z,rad(p)),a=p.g.position.clone(),b=V(s[0],p.fly?cl(a.y,1.35,2):0,s[1]);p.home=s;p.ty=p.yaw;p.st='fall';p.t=9;p.y=b.y;void tw(320,k=>{p.g.position.lerpVectors(a,b,ease(k));p.y=p.g.position.y}).then(()=>{if(dead)return;p.y=b.y;p.st='greet';p.t=2;look(p,hd);happy(p,1);se(p.fly?'gate':'set')})}
  if(X.isNew)L.push(p);save();list();draw()};
 const stroke=(p,h,dt)=>{p.rub=(p.rub||0)+dt;if(p.st==='sleep'||p.st==='walk'||p.st==='idle'){p.st='greet';if(p.z)p.z.visible=false}p.t=Math.max(p.t,1.6);look(p,hd);if(p.rub>.35){p.rub=0;happy(p,1);app.buzz(h,.25,45);if(p.cry<=0){say(p,'win',.5);p.cry=3.2}}};
 const hand=(h,dt)=>{if(!ready)return false;const X=HX[h.i];
  if(X){h.line.visible=false;X.t+=dt;const p=X.p;h.ray.getWorldPosition(P0);h.ray.getWorldQuaternion(q0);P1.set(0,-.02-p.h*.45,-.16-p.w*.35).applyQuaternion(q0).add(P0);W.worldToLocal(P1);p.g.position.lerp(P1,Math.min(1,dt*16));const f=V(0,0,-1).applyQuaternion(q0).applyQuaternion(q1.copy(W.quaternion).invert());p.ty=Math.atan2(-f.x,-f.z)+(p.u.f?Math.PI*.35:0);p.g.rotation.z=.12*Math.sin(X.t*7);
   if(p.sw){tPk.getWorldPosition(P0);mark.visible=true;mark.position.set(tx,ty+th+.02,tz);mark.material.color.set(0x7ad8ff)}else if(!overP(h)){const s=stand(...aimFloor(h),rad(p));mark.visible=true;mark.position.set(s[0],.025,s[1]);mark.material.color.set(0x9affb0)}
   if(X.tap?(h.down||h.gd):X.btn==='g'?h.gu:h.up)release(h,X);return true}
  if(bh===h){h.line.visible=false;h.ray.getWorldPosition(P0);h.ray.getWorldQuaternion(q0);ball.position.copy(W.worldToLocal(P1.set(0,0,-.1).applyQuaternion(q0).add(P0)));if(h.bb==='g'?h.gu:h.up){bh=null;const v=h.P.clone().applyQuaternion(q1.copy(W.quaternion).invert());bv.copy(v).multiplyScalar(1.5).clampLength(0,6);bT=9;const l=L.filter(p=>!p.sw&&!p.fly&&!p.held).sort((a,b)=>a.g.position.distanceTo(ball.position)-b.g.position.distanceTo(ball.position)).slice(0,3);l.forEach(p=>{p.st='chase';p.pal=null;if(p.z)p.z.visible=false});if(l[0]&&l[0].cry<=0){say(l[0],'call',.5);l[0].cry=4}}return true}
  // 手がじかにさわる: なでる
  h.ray.getWorldPosition(P0);const hp=W.worldToLocal(P0.clone());for(const p of L){if(p.held)continue;const c=P1.copy(p.g.position).setY(p.g.position.y+p.h*.6);if(hp.distanceTo(c)<Math.max(.17,p.w*.55)){h.line.visible=false;if(h.gd||h.down){take(h,p,false,h.gd?'g':'t');return true}if(h.V.length()>.08)stroke(p,h,dt);return true}}
  const r=app.ray(h);r.far=6;const x=r.intersectObjects([...L.filter(p=>!p.held).map(p=>p.pk),CP.mesh,bPk],false)[0];if(!x)return false;
  if(x.object===CP.mesh){if(x.distance>2.4)return false;dot(h,x);const b=CP.at(x.uv);if(b){hv=b.id;if(h.down||h.gd){const k=b.id[0],v=b.id.slice(1);if(k==='a'){tab=v;pg=0;se('tap');list();draw()}else if(k==='p'){pg+=v==='+'?1:-1;se('flip');draw()}else void pull(v,h,h.gd?'g':'t')}}return true}
  dot(h,x);if(x.object===bPk){if(h.down||h.gd){bh=h;h.bb=h.gd?'g':'t';se('draw');app.buzz(h,.4,30)}return true}
  /* 光でさして: にぎる=だっこ・トリガー=なでる */const p=x.object.userData.pet;tip={p,h};if(h.gd)take(h,p,false,'g');else if(h.trig>.5)stroke(p,h,dt);return true};
 // ---- 名前
 const NM=new Panel('petn',.34,.09,900);NM.mesh.visible=false;G.add(NM.mesh);let tip=null,nm='';
 const begin=()=>{hv='';tip=null;mark.visible=false},end=()=>{CP.hover(hv||null);NM.mesh.visible=!!tip;if(tip){const p=tip.p;if(nm!==p.c.id){nm=p.c.id;NM.draw((c,w,h)=>{rr(c,3,3,w-6,h-6,24);c.fillStyle='rgba(30,24,46,.88)';c.fill();text(c,p.c.name,w/2,2,{size:Math.min(38,(w-30)/[...p.c.name].length),align:'center'})})}NM.mesh.position.copy(p.g.position);NM.mesh.position.y+=p.h+.1;NM.mesh.lookAt(HC);NM.mesh.scale.setScalar(cl(P0.copy(p.g.position).distanceTo(hd)*.8,.8,2.2))}};
 const update=(dt,t)=>{T=t;hd.copy(HC);W.worldToLocal(hd);app.cries?.ear(HC,P0.set(0,0,-1).applyQuaternion(HQ));if(!ready)return;stepBall(dt);bPk.position.copy(ball.position);for(const p of L)step(p,dt);for(const X of HX)if(X?.isNew)step(X.p,dt);top.position.y=ty+th+.005+.004*Math.sin(t*1.7);for(const s of HS){const u=s.userData;if(u.l<=0)continue;u.l-=dt;s.position.y+=dt*.28;s.scale.setScalar(.09*Math.min(1,u.l*3));s.visible=u.l>0}};
 void(async()=>{const l=petsOf(getSave());await Promise.all(l.flatMap(([id])=>artOf(BY[id])).map(load));for(const[id,x,z,r]of l){if(dead)return;L.push(make(id,x,z,r));await tw(30,()=>{})}if(dead)return;list();draw();ready=true})().catch(e=>{console.warn(e);window.VERR=String(e.stack||e)});
 return{hand,begin,end,update,tank:tPk,get hold(){return HX.some(Boolean)||!!bh},
  st:()=>({ready,n:L.length,hold:HX.map(X=>X&&X.p.c.id),ball:ball.position.toArray(),tab,pg,ids:ids.length,list:L.map(p=>({id:p.c.id,st:p.st,at:p.g.position.toArray(),home:p.home,sw:p.sw,fly:p.fly,mv:p.mv,h:p.h,love:p.love,ok:p.sw?Math.abs(p.g.position.x-tx)<td/2&&Math.abs(p.g.position.z-tz)<tl/2:free(p.g.position.x,p.g.position.z,0)}))}),
  pos:{pet:i=>L[i].pk.getWorldPosition(V()).toArray(),btn:id=>CP.btnWorld(id)?.toArray(),ball:()=>ball.getWorldPosition(V()).toArray(),floor:(x,z)=>W.localToWorld(V(x,0,z)).toArray(),panel:()=>CP.mesh.getWorldPosition(V()).toArray(),find:id=>{const i=ids.indexOf(id);return i<0?null:i/PP|0}},force:(i,s,t=9)=>{L[i].st=s;L[i].t=t},
  stop(){dead=true;/* 新しく出したばかりで、まだ置いていない子は、カードにもどる。だっこしていた子は、前のおうちのまま */for(const X of HX)if(X?.isNew)drop0(X.p);for(const p of L)drop0(p);CP.free();NM.free();G.removeFromParent()}}}
