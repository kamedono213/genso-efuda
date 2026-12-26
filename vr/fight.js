// 戦いの動き。走る・飛ぶ・はう→ためる→技→のけぞる・受け止める→くずれる・ほえる
// カードの決まりは知らない。戦う子 A は {g:立つ所(Group),mon:立体(vox の monster),d:mon.userData,c:{id,w,a},home,rest:ふだんの向き,i:0=手前 1=奥,pw:0〜3(ふつう・少し強い・看板・神)}
import * as THREE from './lib/three.module.js';
import{FX,ROCK,fxOf}from'./fx.js';
const V3=THREE.Vector3,ease=k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2,out=k=>1-Math.pow(1-k,3),lerp=(a,b,k)=>a+(b-a)*k,cl=k=>Math.max(0,Math.min(1,k));
const MELEE=new Set(['claw','bite','tackle','spike']);
// 体でぶつかる種類は、火や水の技も、体にまとってぶつかる。ほかは口や手からうつ
const BODY=new Set(['kemono','mushi','kyojin','kaeru','kame','hone','hebi','tori']);
export const styleOf=(c,kind)=>MELEE.has(c.w)?'melee':BODY.has(kind)&&!['beam','rock'].includes(c.w)?'wrap':'shot';
// T={tw(時間切れで止まる),play,wait,later} fx=effects() cry(A,場面,大きさ) se(名前) buzz(強さ,ミリ秒) shake(強さ) dim(0〜1)
export function fighter({T,fx,cry,se,buzz,dim}){
 const R=A=>A.d.R,top=A=>A.d.h*A.g_s(),up=(A,k=.55)=>new V3(A.g.position.x+A.mon.position.x*A.g_s(),A.g.position.y+A.mon.position.y*A.g_s()+top(A)*k,A.g.position.z+A.mon.position.z*A.g_s());
 // 頭の向きを、行く先へ。真横にも真正面にもせず、体が見える角度にする
 const yawTo=(A,dir,open=.6)=>{const f=A.d.f;return f?Math.atan2(-f*dir.z,f*dir.x)-f*open:Math.atan2(dir.x*.6,dir.z<-.5?-1:1)+(Math.abs(dir.x)<.5?.3:0)};
 // 正面向きの絵は、横の相手には、体を横へかたむける
 const lean=(A,dir)=>{if(!A.d.f)R(A).rk.value.x=Math.abs(dir.x)>.6?Math.sign(dir.x)*(Math.cos(yawTo(A,dir))<0?-1:1):0};
 const near=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a));
 const turn=(A,y,ms)=>{const a=A.mon.rotation.y,b=near(a,y);return T.play(ms,k=>A.mon.rotation.y=lerp(a,b,ease(k)))};
 const flat=v=>new V3(v.x,0,v.z);
 const clean=A=>{const r=R(A);r.ra.value.set(0,0,0,0);r.rb.value.set(0,0,0,0);if(!A.d.f)r.rk.value.x=0;A.mon.rotation.x=A.mon.rotation.z=0;A.mon.position.set(0,0,0);A.mon.scale.set(1,1,1)};
 const mouth=(A,dir)=>up(A,.62).addScaledVector(dir,A.d.w*A.g_s()*.42);
 // ---- 体に合った進み方。b=行く先(root の中)
 async function go(A,b,ms,{lift=0,wait=T.tw,back=false}={}){const a=A.g.position.clone(),mv=A.d.move,r=R(A),S=A.d.S*A.g_s(),d=b.clone().sub(a),L=d.length(),heavy=S>1.5,H=mv==='fly'?.55+S*.12:mv==='swim'?.35:mv==='glide'?.2:0;let st=-1;const dust=k=>{const s=Math.floor(k*(heavy?3:5));if(s!==st&&a.y<.3){st=s;fx.burst(new V3(A.g.position.x,.06,A.g.position.z),ROCK,heavy?10:4,.7,.03+.012*S,{up:.8,life:.45,w:.3*S,h:.05});if(heavy){se('stomp0');buzz(.18,30)}}};
  await wait(ms,k=>{const e=mv==='hop'?k:back?ease(k):k*k*(1.6-.6*k),n=L*6;A.g.position.lerpVectors(a,b,e);let y=lift*Math.sin(k*Math.PI);const lean=(back?-.25:.55)*Math.sin(cl(k*1.4)*Math.PI*.8);
   if(mv==='run'){r.ra.value.x=1.3;r.ra.value.y=k*n*(heavy?.6:1.1);y+=Math.abs(Math.sin(k*n*.55))*.09*S;r.rb.value.x=lean;dust(k)}
   else if(mv==='walk'){r.ra.value.x=1.1;r.ra.value.y=k*n*.55;y+=Math.abs(Math.sin(k*n*.27))*.05*S;A.mon.rotation.z=Math.sin(k*n*.27)*.07;r.rb.value.x=lean*.6;dust(k)}
   else if(mv==='fly'){r.ra.value.w=1.5;r.ra.value.y=k*n*1.5;y+=H*Math.sin(k*Math.PI*(back?1:.85));r.rb.value.x=lean*.7}
   else if(mv==='slither'){r.ra.value.z=1.5;r.ra.value.y=k*n;r.rb.value.x=lean*.4;if(Math.random()<.4)dust(k)}
   else if(mv==='scuttle'){r.ra.value.x=1.2;r.ra.value.y=k*n*2;A.mon.position.x=Math.sin(k*n*.8)*.05*S;A.mon.rotation.z=Math.sin(k*n*1.6)*.05;dust(k)}
   else if(mv==='hop'){const c=2,q=k*c%1;y+=Math.sin(q*Math.PI)*(.3+.12*S);const s=q<.15||q>.85?.8:1.08;A.mon.scale.set(2-s,s,2-s);if(Math.floor(k*c)!==st){st=Math.floor(k*c);fx.burst(new V3(A.g.position.x,.06,A.g.position.z),ROCK,6,.8,.035,{up:.7,life:.4})}}
   else if(mv==='roll'){const z=-Math.sign(d.z*.3+d.x||1)*(back?-1:1)*k*6.283,h=A.d.h*.5;A.mon.rotation.z=z;A.mon.position.set(Math.sin(z)*h,h-Math.cos(z)*h,0);y+=.12+.1*Math.sin(k*9)}
   else if(mv==='glide'){r.ra.value.z=.9;r.ra.value.y=k*8;y+=H*Math.sin(k*Math.PI)+.06;r.rb.value.x=lean*.8;if(Math.random()<.5)fx.burst(up(A,.4),fxOf(A.c),1,.2,.04*S+.02,{g:-.3,life:.5,w:S*.4,h:S*.5})}
   else if(mv==='swim'){r.ra.value.z=1.2;r.ra.value.y=k*n*.8;y+=(H+.1)*Math.sin(k*Math.PI);A.mon.rotation.z=Math.cos(k*Math.PI)*.2*(A.d.f||0);if(Math.random()<.6)fx.burst(up(A,.35),FX.bubble,2,.5,.04,{life:.5,w:S*.4})}
   A.g.position.y+=y});const q=r.ra.value;q.set(0,0,0,0);if(mv==='roll'||mv==='hop'||mv==='scuttle'){A.mon.rotation.z=0;A.mon.position.set(0,0,0);A.mon.scale.set(1,1,1)}}
 // ---- 名のり: 相手を見て、身をかがめる。ねらわれた子も、相手を見る
 async function ready(A,B,to){if(A.ep)await A.ep;const dir=flat(to).sub(flat(A.g.position)).normalize();A.dir=dir;clean(A);cry(A,'atk',.8);turn(A,yawTo(A,dir),200);if(B?.mon){if(B.ep)await B.ep;B.dir=dir.clone().negate();turn(B,yawTo(B,B.dir),240);if(B.def)T.play(260,k=>{R(B).rb.value.x=-.35*k;B.mon.scale.set(1+.08*k,1-.16*k,1+.08*k)})}
  await T.tw(280,k=>{const e=ease(k);R(A).rb.value.x=-.5*e;A.mon.scale.set(1+.07*e,1-.13*e,1+.07*e)})}
 // ---- ためる
 async function charge(A,dir,F,shot){const S=A.d.S*A.g_s(),n=A.pw,ms=[130,280,640,1150][n],p=shot?mouth(A,dir):up(A,.5);if(n>1){dim(n>2?1:.7);cry(A,'call',1);se('big');fx.beam(flat(A.g.position),F[1],A.d.w*A.g_s()*.55,top(A)*1.5,ms+300)}let c=0;
  await T.tw(ms,k=>{const r=R(A).rb.value;r.x=-.5-.2*Math.sin(k*3);r.w=n?.35*Math.max(0,Math.sin(k*ms/38))*k:.12*k;A.mon.position.x=Math.sin(k*ms/9)*.012*S*(1+n)*k;if(c++%2===0)fx.gather(p,F,2+n*2,.45*S+.25,.028+.02*S,.3)});A.mon.position.x=0;R(A).rb.value.w=0}
 // 技を出す時の、体のふり(かみつく=のびる、ひっかく=ひねる、たいあたり=つっこむ)
 const swing=(A,kind,ms=230)=>T.play(ms,k=>{const r=R(A).rb.value,p=k<.3?-k/.3*.5:k<.55?lerp(-.5,1,(k-.3)/.25):1-(k-.55)/.45;if(kind==='bite'){r.y=1.1*p;r.x=.6*p}else if(kind==='claw'){r.z=1.1*p;r.x=.55*p}else if(kind==='tackle'){r.x=.9*p;A.mon.scale.set(1+.1*p,1-.08*p,1+.1*p)}else{r.y=.6*p;r.x=.45*p}});
 // ---- 技。p=当てる所 s=大きさ。当たる時に終わる
 async function hitMelee(A,p,dir,s,F,w){const y=Math.atan2(dir.x,dir.z),el=!MELEE.has(w);const m=el?({kyojin:'tackle',kame:'tackle',hebi:'bite',mushi:'spike'}[A.d.kind]||(A.d.kind==='kemono'?'bite':'claw')):w,n=A.pw>1?3:A.pw?2:1;
  for(let i=0;i<n;i++){swing(A,m,240);await T.tw(110,()=>{});se(m==='tackle'?'smash':'attack');if(m==='bite'){fx.jaws(p,el?F[0]:0xfff6e4,s*.95,y);await T.tw(140,()=>{})}else if(m==='claw'){if(A.d.kind==='hito'||A.d.kind==='hone'||A.d.kind==='akuma'&&i)fx.slash(p,F===ROCK?0xffffff:F[0],s*1.25,i%2?2.5:.7,260);else for(const d of[-.22,0,.22])fx.slash(p.clone().add(new V3(d*s,d*s*.5,0)),F===ROCK?0xffffff:F[i%2],s*.95,i%2?2.4:.75,250,i%2?-1:1);await T.tw(70,()=>{})}
   else if(m==='spike'){fx.spikes(p,el?F[1]:0xb9a68c,s*1.05,A.pw>1?13:8);await T.tw(80,()=>{})}else{fx.flash(p,0xffffff,s*.5);await T.tw(30,()=>{})}
   if(el)fx.burst(p,F,26,2.4,.035+.025*s,{life:.6,w:.3*s,h:.4*s,g:w==='bubble'?5:.5});if(w==='zap')fx.bolt(p.clone().add(new V3(0,1.6*s,0)),p,F[1],.02*s+.01,260);if(w==='dark')fx.wave0(p,F[1],s*.8,300);if(i<n-1){fx.burst(p,F,14,2,.05,{life:.4});buzz(.35,40);await T.tw(90,()=>{})}}}
 async function hitShot(A,p,dir,s,F,w,gp){const a=mouth(A,dir),big=A.pw>1,L=a.distanceTo(p);R(A).rb.value.x=0;swing(A,'shot',300);await T.tw(90,()=>{});
  const stream=async(ms,sp,size,o={})=>{const d=p.clone().sub(a).normalize(),fly=L/sp;let c=0;const f=k=>{R(A).rb.value.y=.45;R(A).rb.value.x=.35;if(c++%1===0)fx.burst(a,F,big?7:4,sp,size,{dir:d,spread:.09,life:fly*1.15,g:0,grow:1.6,w:.08,h:.08,...o})};const run=T.tw(ms,f);await T.wait(Math.min(ms,fly*1000+60));return run};
  if(w==='fire'||w==='lava'){se('fire');if(w==='lava')fx.rocks(a,p,s*.8,big?6:3,620,0x5a1a0c);await stream(big?760:380,5.5,.07+.05*s);fx.spikes(p,F[1],s*.7,7,420);if(w==='lava')fx.ring(gp,F[1],s,500)}
  else if(w==='bubble'){se('wave');await stream(big?700:360,6.5,.06+.035*s,{spread:.05,grow:.6,g:.6});fx.ring(gp,F[1],s*1.1,480);fx.burst(gp,F,40,1.2,.05,{up:3.4,life:.7,w:.6*s})}
  else if(w==='wind'){se('wind');fx.blades(a,p,F[0],.55*s+.25,big?6:3);await T.tw(280,()=>{});fx.twist(gp,F,.45*s,1.3*s+.4,big?620:330);if(big)await T.tw(300,()=>{})}
  else if(w==='light'){se('beam');fx.flash(a,F[1],.18*s+.1);fx.beam(gp,F[1],.42*s+.15,3.4+s*1.6,big?900:560);fx.ring(gp,F[2],s,500);await T.tw(big?320:170,()=>{});if(big)for(let i=0;i<5;i++)T.later(i*70,()=>fx.beam(gp.clone().add(new V3(Math.cos(i*1.26)*.7*s,0,Math.sin(i*1.26)*.7*s)),F[0],.14*s,3,380))}
  else if(w==='dark'){se('dark');fx.orb(a,p,F,.16*s+.1+(big?.12:0),big?420:300,.15,1);await T.tw(big?420:300,()=>{});fx.gather(p,F,40,1.1*s,.06,.22);await T.tw(150,()=>{});fx.wave0(p,F[1],1.3*s,380)}
  else if(w==='poison'){se('poison');for(let i=0;i<(big?6:3);i++)T.later(i*60,()=>fx.orb(a,p.clone().add(new V3((i%3-1)*.2*s,0,0)),F,.09*s+.05,330,.55));await T.tw(big?560:400,()=>{});fx.burst(gp,F,30,.5,.07,{up:1.5,g:-.4,life:1,w:.7*s,h:.1})}
  else if(w==='zap'){se('bolt');fx.bolt(a,p,F[1],.022*s+.012,big?620:330);await T.tw(80,()=>{});for(let i=0;i<(big?5:1);i++)T.later(i*110,()=>fx.bolt(p.clone().add(new V3((i%3-1)*.5*s,3.2,-(i%2)*.4)),gp.clone().add(new V3((i%3-1)*.35*s,0,0)),F[2],.03*s+.01,240));if(big)await T.tw(440,()=>{})}
  else if(w==='beam'){se('beam');await fx.laser(a,p,F[1],.07*s+.03,big?760:420);if(big)await T.tw(330,()=>{})}
  else{se('stomp');fx.rocks(new V3(a.x,Math.max(.4,a.y),a.z),p,s*(big?1.5:1),big?9:5,big?900:620);await T.tw(big?700:470,()=>{})}}
 // 神だけの大わざ: 隕石・大津波・毒の沼からのきば。ほかの技なら、空からの光の柱
 async function hitGod(A,p,dir,F,w,gp){const a=mouth(A,dir);dim(1);if(w==='fire'||w==='lava'){se('big');for(let i=0;i<9;i++){const t=gp.clone().add(new V3((i-4)*.42,.2,(i%3-1)*.4)),s=t.clone().add(new V3(3.4*(A.i?-1:1),7,-3));T.later(i*110,()=>{fx.orb(s,t,FX.fire,.24+.12*(i%2),430);T.later(430,()=>{se('stomp');buzz(.6,70);fx.ring(flat(t),FX.fire[1],1.1,420);fx.burst(t,[...FX.fire,...ROCK],26,2.8,.09,{up:2})})})}await T.tw(1180,k=>{R(A).rb.value.y=.3*k;R(A).rb.value.x=-.4+.6*k});fx.orb(gp.clone().add(new V3(2.6*(A.i?-1:1),7.5,-2.5)),p,FX.lava,.75,360);await T.tw(360,()=>{});fx.flash(p,0xffb060,1.5,300)}
  else if(w==='bubble'){se('wave');const d=flat(gp).sub(flat(A.g.position)).setLength(3.2),s=flat(gp).sub(d);fx.tsunami(s,flat(gp).addScaledVector(d,.35),FX.bubble,5.2,2.7,1500);for(let i=0;i<12;i++)T.later(i*90,()=>fx.burst(s.clone().addScaledVector(d,i/12).setY(1.6),FX.bubble,16,1.4,.09,{w:4,h:.8,life:.7}));await T.tw(1080,k=>{R(A).rb.value.x=-.5+.9*k;R(A).ra.value.z=.5;R(A).ra.value.y=k*8});R(A).ra.value.z=0;fx.burst(gp,FX.bubble,90,2.4,.11,{up:4,w:2,life:1})}
  else if(w==='poison'){se('poison');for(let i=0;i<8;i++)T.later(i*70,()=>{fx.ring(gp,F[i%2+1],.7+i*.18,600);fx.burst(gp,FX.poison,16,.5,.1,{up:2,g:-.3,w:2.4,h:.1,life:1})});await T.tw(720,k=>R(A).rb.value.x=-.6*k);swing(A,'bite',520);await T.tw(190,()=>{});se('attack');fx.jaws(p.clone().setY(Math.max(.9,p.y)),0xe6d4ff,2.6,Math.atan2(dir.x,dir.z),480);await T.tw(230,()=>{});fx.spikes(gp,0x6a34a0,1.9,15,620)}
  else{se('beam');await fx.laser(a,p,F[1],.35,900);for(let i=0;i<8;i++)T.later(i*60,()=>fx.beam(gp.clone().add(new V3(Math.cos(i*.785),0,Math.sin(i*.785))),F[1],.3,6,500));await T.tw(480,()=>{})}}
 // ---- 受けた側
 const flashB=(B,F)=>{R(B).rc.value.set(F[0]);T.play(260,k=>R(B).rb.value.w=.72*(k<.3?1:1-(k-.3)/.7))};
 // ふきとぶ。power 大きいほど遠く
 const thrown=(B,dir,pw)=>{const a=B.g.position.clone(),sd=(B.d.f||1)*(B.i?1:-1),D=(.32+.16*pw)*Math.min(1.2,.6+.5/B.d.S);cry(B,'hurt',1);return T.play(340,k=>{const e=out(k);B.g.position.copy(a).addScaledVector(dir,D*e);B.g.position.y=a.y*(1-e)+Math.sin(k*Math.PI)*(.16+.1*pw);const r=R(B).rb.value;r.x=-1.1*Math.sin(Math.min(1,k*1.3)*Math.PI*.75);r.z=.35*Math.sin(k*9)*(1-k);B.mon.rotation.z=.32*e*sd;B.mon.scale.set(1,1-.1*Math.sin(k*3.14),1)}).then(()=>fx.burst(new V3(B.g.position.x,.06,B.g.position.z),ROCK,12,.9,.04,{up:1,life:.5,w:.5}))};
 // 起き上がって、元の場所へ
 const home=(A,ms=380)=>T.play(ms,((a,z,y,x)=>k=>{x??=near(y,A.rest);const e=ease(k);A.g.position.lerpVectors(a,A.home,e);A.mon.rotation.z=z*(1-e);A.mon.rotation.y=lerp(y,x,e);const r=R(A).rb.value;r.x*=1-e;r.y*=1-e;r.z*=1-e;A.mon.scale.lerp(new V3(1,1,1),e);A.mon.position.multiplyScalar(1-e)})(A.g.position.clone(),A.mon.rotation.z,A.mon.rotation.y)).then(()=>{if(!A.gone){clean(A);A.mon.rotation.y=A.rest;A.g.position.copy(A.home)}});
 const roar=(A,vol=.9)=>{cry(A,'win',vol);const n=A.pw,F=fxOf(A.c);if(n>1)fx.wave0(up(A,.7),F[1],.8+A.d.S*.4,520);return T.play([420,480,720,1000][n],k=>{const s=Math.sin(k*Math.PI);R(A).rb.value.x=-.7*s;R(A).rb.value.y=.25*s;R(A).ra.value.w=.8*s;R(A).ra.value.y=k*22;A.mon.position.x=Math.sin(k*60)*.012*A.d.S*s;A.mon.scale.set(1+.04*s,1+.09*s,1+.04*s)}).then(()=>{if(!A.gone)clean(A)})};
 // ---- 1回の攻撃。res: win lose tie hold(守りきった) break(守りをくずした) direct  o:{to:行く先,hit:当てる所,pierce:貫通した先}
 async function strike(A,B,res,o){const F=fxOf(A.c),S=A.d.S*A.g_s(),w=A.c.w,god=A.pw>2,st=god?'god':styleOf(A.c,A.d.kind),to=o.to.clone();let dir=flat(to).sub(flat(A.g.position)).normalize();const done=[];
  if(!A.set)await ready(A,B,to);A.set=0;
  const bs=B?.mon?B.d.S*B.g_s():1,s=Math.min(2.2,.55+.32*S+.18*bs)*(A.pw>1?1.25:1)*(o.k||1),gap=B?.mon?.16+(st==='shot'?.4:.27)*(Math.min(2.2,A.d.w*A.g_s())+Math.min(2.2,B.d.w*B.g_s())):o.gap||.55,G0=B?.def?.28:0;
  // どこで戦うか。見る人から2体とも見えるように、真ん中の広場で横に向きあう。守っている子は動かず、ななめ前から攻める
  const L=flat(to).distanceTo(flat(A.g.position)),far0=st==='shot'?.75+.25*S:0;let stop,meet=null;
  if(st==='god'||!B?.mon)stop=A.g.position.clone().lerp(to,Math.max(0,st==='shot'?Math.min(.35,1-(gap+.5)/L):1-gap/L));
  else{const sd=Math.sign(A.home.x-B.home.x)||(A.i?1:-1);if(B.def){dir.applyAxisAngle(new V3(0,1,0),sd*(A.i?-1:1)*.95);const D=gap+G0+far0;stop=to.clone().addScaledVector(dir,-D);/* 手札やお墓のうしろに、かくれない */const x=Math.max(-1.45,Math.min(1.45,stop.x));if(x!==stop.x){stop.x=x;stop.z=to.z+Math.sign(stop.z-to.z)*Math.sqrt(Math.max(.4,D*D-(x-to.x)**2));dir=flat(to).sub(flat(stop)).normalize()}}
   else{const c=A.home.clone().lerp(B.home,.5),h=(gap+far0)/2;c.x=Math.max(-1.3,Math.min(1.3,c.x));dir=new V3(-sd,0,0);stop=c.clone().addScaledVector(dir,-h);meet=c.clone().addScaledVector(dir,h);to.copy(meet)}}
  A.dir=dir;let guard=null;if(B?.def)guard=fx.shield(flat(B.g.position).addScaledVector(dir,-.36*Math.min(1.6,bs)-.12).setY(top(B)*.5||.5),dir.clone().negate(),0x8fd0ff,.42*Math.min(1.7,bs)+.2);
  const P=()=>(o.hit||(B?.mon?up(B,.5):to.clone().setY(to.y+.6))).clone(),gp=flat(to).setY(o.gy??0);
  try{
  if(st!=='god'){// 近づく
   if(A.pw>1)await charge(A,dir,F,st==='shot');se(A.d.move==='fly'?'wing':'dash');const far=stop.distanceTo(A.g.position),ms=Math.min(620,190+far*170+(S>1.5?90:0));
   if(B?.mon){turn(A,yawTo(A,dir),ms*.9);lean(A,dir)}else if(A.i&&A.d.f)turn(A,yawTo(A,dir,1.05),ms*.9);if(meet){const e=dir.clone().negate();turn(B,yawTo(B,e),ms*.9);lean(B,e);go(B,meet,ms*.95,{wait:T.play})}if(far>.05)await go(A,stop,ms)}
  else await charge(A,dir,F,true);
  if(A.pw<2)await charge(A,dir,F,st==='shot');
  if(res==='tie'&&B?.mon&&st!=='shot')swing(B,'claw',300);
  if(st==='god')await hitGod(A,P(),dir,F,w,gp);else if(st==='shot')await hitShot(A,P(),dir,s,F,w,gp);else await hitMelee(A,P(),dir,s,F,w);
  // ---- 当たった
  const p=P(),pw=A.pw;se(res==='hold'?'guard':res==='direct'?'direct':'smash');if(pw>1)se('stomp');buzz(.5+.15*pw,60+40*pw);
  if(res==='hold'){guard?.hit();fx.burst(p.clone().addScaledVector(dir,-.3),[0xffffff,0xbfe6ff,0xffe9a0],46,2.6,.035,{life:.5});fx.wave0(p.clone().addScaledVector(dir,-.25),0xbfe6ff,.7*s,300);
   if(B)T.play(240,k=>{B.g.position.copy(B.home).addScaledVector(dir,.1*Math.sin(k*Math.PI));B.mon.position.x=Math.sin(k*40)*.02*(1-k)});await T.tw(70,()=>{});guard?.end();if(st==='wrap'||st==='melee')done.push(thrown(A,dir.clone().negate(),0));else R(A).rb.value.x=-.4;await T.tw(230,()=>{})}
  else{if(guard){se('shatter');guard.break();guard=null}
   fx.flash(p,F===ROCK?0xffffff:F[0],.32*s,150);fx.burst(p,F,pw>2?150:pw>1?90:42,2.4+pw*.5,.04+.018*s,{life:.75});fx.wave0(p,F[1],.75*s,300);if(pw>1)fx.ring(gp,0xffffff,1.3*s,460);
   if(o.pierce){se('beam');fx.laser(p,o.pierce,F===ROCK?0xffffff:F[1],.09*s,430);T.later(150,()=>{fx.burst(o.pierce,F,40,2.4,.06);fx.wave0(o.pierce,0xffffff,.9,320)})}
   if(res==='direct'){const sh=fx.shield(o.hit.clone().addScaledVector(dir,-.12),dir.clone().negate(),A.i?0xff9a8a:0x9fd0ff,(A.i?.7:1.15)*(pw>1?1.25:1));sh.hit();se('crack');T.later(120,()=>sh.break());buzz(A.i?1:.5,A.i?160:70);await T.tw(pw>1?330:220,()=>{})}
   else if(B?.mon){flashB(B,F);await T.tw(60+pw*25,()=>{});// 止まる一しゅん
    if(res==='lose'){// はね返される
     swing(B,'claw',260);await T.tw(110,()=>{});const q=up(A,.5),G=fxOf(B.c);se('smash');buzz(.6,70);fx.slash(q,G===ROCK?0xffffff:G[0],.9*Math.max(.8,bs),2.3,240,-1);fx.burst(q,G,46,2.6,.05,{life:.7});flashB(A,G);done.push(thrown(A,dir.clone().negate(),1+B.pw*.6));await T.tw(340,()=>{})}
    else{done.push(thrown(B,dir,1+pw));if(res==='tie'){flashB(A,fxOf(B.c));fx.wave0(p,0xffffff,1.1*s,360);done.push(thrown(A,dir.clone().negate(),1+B.pw))}await T.tw(res==='tie'?360:300,()=>{})}}}
  }finally{guard?.end()}
  // ---- あとしまつは、うしろで進める(決まりの計算を待たせない)
  const winA=res==='win'||res==='break'||res==='direct',alive=X=>X?.mon&&!X.gone;
  if(A.pw>1)T.later(400,()=>dim(0));
  const ret=X=>(turn(X,X.rest,300),go(X,X.home.clone(),Math.min(520,220+X.g.position.distanceTo(X.home)*130),{wait:T.play,back:true})).then(()=>home(X,140));
  A.ep=Promise.all(done).then(()=>T.wait(winA?90:420)).then(async()=>{if(!alive(A))return;if(st==='god'){if(winA)await roar(A);return home(A,300)}await ret(A);if(winA&&alive(A))await roar(A,res==='direct'?.6:.9)}).finally(()=>{A.ep=null;A.free?.()});
  if(B?.mon)B.ep=Promise.all(done).then(()=>T.wait(700)).then(async()=>{if(!alive(B))return;await(meet?ret(B):home(B,320));if(alive(B)&&(res==='lose'||res==='hold'))await roar(B,.8)}).finally(()=>{B.ep=null;B.free?.()})}
 // 攻撃が止められた時
 const calm=A=>{A.set=0;if(!A.gone&&!A.ep)A.ep=home(A,260).finally(()=>{A.ep=null;A.free?.()})};
 // ---- 召喚の時のひと声と、のび
 const greet=A=>{cry(A,'call',A.pw>1?1:.8);return T.play([360,460,760,1100][A.pw],k=>{const s=Math.sin(k*Math.PI);R(A).rb.value.x=-.6*s;R(A).rb.value.y=.3*s;R(A).ra.value.w=s;R(A).ra.value.y=k*20}).then(()=>{if(!A.gone)clean(A)})};
 // ---- くずれる: ひざをつき、点になって消えていく
 const crumble=(A)=>{const S=A.d.S*A.g_s(),pal=A.d.pal,r=R(A),F=fxOf(A.c),ms=A.pw>2?1900:A.pw>1?1000:620;cry(A,'die',1);r.rc.value.set(F[0]);const x0=r.rb.value.x,z0=A.mon.rotation.z,sd=(A.d.f||1)*(A.i?1:-1);return T.play(ms,k=>{const e=k*k;r.rk.value.w=.001+cl((k-.18)/.82)*1.12;r.rb.value.x=lerp(x0,-.5,k);r.rb.value.w=.3*(1-k);A.mon.scale.set(1+.06*e,1-.22*e,1+.06*e);A.mon.rotation.z=lerp(z0,.3*sd,k);A.mon.position.x=Math.sin(k*50)*.03*S*(1-k);if(k>.15){const p=up(A,Math.min(.95,.1+k*.9));fx.burst(p,pal.length?pal:ROCK,A.pw>2?9:A.pw>1?6:3,.7+S*.25,.03+.02*S,{up:.9,g:-.2,life:.9,w:A.d.w*A.g_s()*.8,h:.2*S})}}).then(()=>{A.mon.visible=false;fx.ring(flat(A.g.position),0xffffff,.5*S+.3,380)})};
 // いやがる(動けない・凍った・ひびわれ)
 const flinch=(A,vol=.6)=>{cry(A,'hurt',vol);return T.play(320,k=>{R(A).rb.value.x=-.5*Math.sin(k*Math.PI);R(A).rb.value.w=.6*(1-k);A.mon.position.x=Math.sin(k*40)*.03*A.d.S*(1-k)}).then(()=>{if(!A.gone)clean(A)})};
 // 待っている時の、小さなひと声
 const mumble=A=>{cry(A,'idle',1);T.play(500,k=>{if(A.busy||A.gone)return;const s=Math.sin(k*Math.PI);R(A).rb.value.y=.2*s;R(A).rb.value.x=-.2*s})};
 return{ready:async(A,B,to)=>{A.set=0;await ready(A,B,to);A.set=1},strike,calm,greet,crumble,flinch,mumble,yawTo,go}}
