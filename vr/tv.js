// テレビ。コンプリートなどのお祝いを、CMのように流す。映像は、スマホ版の演出の画面をそのまま写した物(tools/cm.js)
import * as THREE from './lib/three.module.js';
import{V,C3,cvs,builder}from'./build.js';
import{Panel,text,rr}from'./ui.js';
import{actions,getSave,refresh,pending,seen,PACK_SERIES,syncNow}from'./data.js';
import{CM}from'../tv/list.js';
const SW=1.72,SH=1.29,NM={complete:'コンプリート',cpu:'全員に勝利',unlock:'新しい弾'};
const nameOf=c=>c.kind==='god'?BY[c.god].name:c.kind==='ending'?c.set===25?'最後のエンディング':'3体の神':NM[c.kind];
export function tv(app,W,{at,ry=0,EF,se}){const G=new THREE.Group();G.position.copy(at);G.rotation.y=ry;W.add(G);
 const b=builder(),k=C3(0x5a341e),g=C3(0x2a2434);b.box(0,0,-.07,SW+.16,SH+.16,.12,g);b.box(0,SH/2+.055,-.01,SW+.16,.05,.03,k);b.box(0,-SH/2-.055,-.01,SW+.16,.05,.03,k);for(const s of[-1,1]){b.box(s*(SW/2+.055),0,-.01,.05,SH+.16,.03,k);b.box(s*.3,SH/2+.22,-.08,.014,.34,.014,g,{rz:-s*.5})}b.box(0,-SH/2-.1,-.06,.5,.08,.2,g);G.add(b.mesh(new THREE.MeshLambertMaterial({vertexColors:true})));
 // うつらない時の画面: 番組の一覧(弾ごと)。さすと、見なおせる
 const P=new Panel('tv',SW,SH,469);P.mesh.position.z=.012;G.add(P.mesh);const vid=document.createElement('video');vid.muted=true;vid.playsInline=true;vid.preload='auto';const vt=new THREE.VideoTexture(vid);vt.colorSpace=THREE.SRGBColorSpace;vt.generateMipmaps=false;vt.minFilter=THREE.LinearFilter;const S=new THREE.Mesh(new THREE.PlaneGeometry(SW,SH),new THREE.MeshBasicMaterial({map:vt,fog:false}));S.position.z=.014;S.visible=false;G.add(S);
 const wh=new THREE.Mesh(S.geometry,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,fog:false,depthWrite:false}));wh.position.z=.02;G.add(wh);const lamp=new THREE.PointLight(0x9ac8ff,0,5,1.4);lamp.position.z=.7;G.add(lamp);
 const skip=new Panel('skip',.3,.13,700);skip.mesh.position.set(SW/2-.19,-SH/2+.1,.03);skip.mesh.visible=false;G.add(skip.mesh);const dS=()=>skip.draw((c,w,h,p)=>{p.button('skip',4,4,w-8,h-8,'つぎへ ▶▶',{size:34})});dS();
 let on=false,cur=null,sT=0,si=0,flash=0,menu=false,pg=0,again=false,dead=false,hint=0,q=[];
 const list=()=>seen(getSave()).filter(c=>CM[c.key]),sets=()=>[...new Set(list().map(c=>c.set))].sort((a,b)=>b-a);
 const draw=()=>P.draw((c,w,h,p)=>{rr(c,0,0,w,h,10);c.fillStyle='#120e1e';c.fill();const l=sets();if(!menu){c.fillStyle='#1c1730';c.fillRect(14,14,w-28,h-28);if(l.length){c.beginPath();c.arc(w/2,h/2,74,0,7);c.lineWidth=9;c.strokeStyle='#5a4d86';c.stroke();c.beginPath();c.moveTo(w/2-24,h/2-40);c.lineTo(w/2+46,h/2);c.lineTo(w/2-24,h/2+40);c.closePath();c.fillStyle='#8a78c4';c.fill()}return}
  const N=3,pn=Math.ceil(l.length/N);pg=Math.min(pg,Math.max(0,pn-1));l.slice(pg*N,pg*N+N).forEach((s,i)=>{const y=16+i*158,L=list().filter(q=>q.set===s),K=PACK_SERIES[s-1].show.color;rr(c,14,y,w-28,148,14);c.fillStyle=K[2];c.fill();text(c,'第'+s+'弾',28,y+34,{size:30,color:K[0]});const X=150,bw=(w-X-22)/L.length;L.forEach((q,j)=>p.button('v'+q.key,X+j*bw,y+10,bw-8,128,nameOf(q),{size:L.length>4?20:L.length>3?22:28}))});
  p.button('x',w/2-90,h-102,180,86,'けす',{size:32});if(pn>1){p.button('pp',14,h-102,150,86,'◀',{size:42});p.button('pn',w-164,h-102,150,86,'▶',{size:42})}});draw();
 const off=()=>{on=false;vid.pause();vid.removeAttribute('src');vid.load();S.visible=skip.mesh.visible=false;flash=.5};
 const finish=()=>{const c=cur;cur=null;if(!c)return;if(!again){refresh();if(!getSave().celebrated[c.key]){actions.markCelebrated(c.key);void syncNow()}}if(q.length)return start(q.shift(),again);off();draw()};
 const start=(c,re=false)=>{if(!on){se('gate');flash=1;EF?.ring?.(W.worldToLocal(G.localToWorld(V(0,0,.05))),0x9ad0ff,1.3,600);for(const h of app.hands)app.buzz(h,.3,80)}on=true;menu=false;cur=c;again=re;sT=-1;si=0;const u=`tv/${c.key}.webm?v=${window.VRV}`;vid.src=u;const go=()=>vid.play().catch(()=>{});vid.onloadeddata=()=>{if(cur===c){S.visible=skip.mesh.visible=true;sT=0;go()}};
  // 映像が読めない時も止まらない: 音だけで先へ進む(見た印は付けず、次に帰った時にもう一度)
  vid.onerror=()=>{if(cur!==c||dead)return;console.warn('CM',u);cur=null;if(q.length)start(q.shift(),re);else{off();draw()}};vid.load()};
 return{G,P,skip,get on(){return on},get busy(){return on||menu},SW,SH,
  // まだ見ていないお祝い
  waiting:()=>pending(getSave()).filter(c=>CM[c.key]),
  auto(){if(on||menu)return false;q=pending(getSave()).filter(c=>CM[c.key]);if(!q.length)return false;start(q.shift());return true},
  // さして押した時
  hit(uv,down,h){if(on){return}const b=P.at(uv);if(!menu){if(down&&sets().length){menu=true;se('tap');draw()}return null}if(b&&down){se('tap');app.buzz(h,.3,25);if(b.id==='x'){menu=false;draw()}else if(b.id==='pp'||b.id==='pn'){const n=Math.ceil(sets().length/3);pg=(pg+(b.id==='pn'?1:n-1))%n;draw()}else{const c=list().find(q=>'v'+q.key===b.id);if(c){q=[];start(c,true)}}}return b?.id||null},
  next(){if(cur){se('tap');finish()}},
  update(dt,t){flash=Math.max(0,flash-dt*2.2);wh.material.opacity=flash;wh.visible=flash>.01;lamp.intensity+=((on?2.2+Math.sin(t*9)*.35+Math.sin(t*23)*.2:0)+flash*3-lamp.intensity)*Math.min(1,dt*10);if(!cur||sT<0)return;sT=vid.currentTime||sT;const m=CM[cur.key];while(si<m.se.length&&sT>=m.se[si][0]-.02)se(m.se[si++][1]);if(vid.ended||sT>=m.t-.02&&vid.paused)finish()},
  st:()=>({on,cur:cur?.key||null,t:sT,q:q.map(c=>c.key),menu,again,shown:S.visible,si}),
  stop(){dead=true;cur=null;vid.onloadeddata=vid.onerror=null;vid.pause();vid.removeAttribute('src');vid.load();vt.dispose();P.free();skip.free()}}}
