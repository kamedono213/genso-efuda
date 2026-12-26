// VRの試作の入口: 画面・VRのはじまりと終わり・コントローラー。戦いは battle.js
import * as THREE from './lib/three.module.js';
import{load,artOf,drawArt,monster}from'./vox.js';
import{ME,FOE}from'./decks.js';
import{battle}from'./battle.js';
import{LIFT}from'./arena.js';
const $=q=>document.querySelector(q),Q=new URLSearchParams(location.search);
const R=new THREE.WebGLRenderer({antialias:true});R.setPixelRatio(1);R.setSize(innerWidth,innerHeight);R.xr.enabled=true;R.xr.setReferenceSpaceType('local-floor');R.xr.setFoveation(1);R.outputColorSpace=THREE.SRGBColorSpace;$('#xr').append(R.domElement);
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(80,innerWidth/innerHeight,.05,90);cam.position.set(0,1.6,0);scene.add(cam);
addEventListener('resize',()=>{if(!R.xr.isPresenting){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();R.setSize(innerWidth,innerHeight)}});
// ---- 手(光線)
const hands=[0,1].map(i=>{const ray=R.xr.getController(i),grip=R.xr.getControllerGrip(i);scene.add(ray,grip);
 const line=new THREE.Mesh(new THREE.BoxGeometry(.004,.004,1).translate(0,0,-.5),new THREE.MeshBasicMaterial({color:0xfff0b0,transparent:true,opacity:.75}));ray.add(line);
 const dot=new THREE.Mesh(new THREE.SphereGeometry(.014,10,8),new THREE.MeshBasicMaterial({color:0xffd23c,depthTest:false}));dot.renderOrder=20;scene.add(dot);
 const body=new THREE.Mesh(new THREE.BoxGeometry(.04,.03,.13),new THREE.MeshLambertMaterial({color:0x6b5a98}));grip.add(body);
 const h={i,ray,line,dot,src:null,on:false,trig:0,b:false,down:false,back:false};ray.addEventListener('connected',e=>{h.src=e.data;h.on=true});ray.addEventListener('disconnected',()=>{h.src=null;h.on=false});return h});
const read=()=>{for(const h of hands){const g=h.src?.gamepad,t=g?.buttons[0]?.value||0,b=!!(g?.buttons[5]?.pressed||g?.buttons[1]?.pressed);h.down=h.trig<=.5&&t>.5;h.trig=t;h.back=b&&!h.b;h.b=b;h.line.visible=h.on;h.dot.visible=false}};
const V=new THREE.Vector3(),D=new THREE.Vector3(),q4=new THREE.Quaternion(),rc=new THREE.Raycaster();
const ray=h=>{h.ray.getWorldPosition(V);h.ray.getWorldQuaternion(q4);rc.set(V,D.set(0,0,-1).applyQuaternion(q4));rc.far=30;return rc};
export const buzz=(h,v=.4,ms=40)=>{try{h?.src?.gamepad?.hapticActuators?.[0]?.pulse?.(v,ms)}catch{}};
export const app={THREE,R,scene,cam,hands,ray,buzz,head:()=>R.xr.getCamera().getWorldPosition(new THREE.Vector3()),end:()=>ses?.end()};
// ---- 入口の画面
const pick={me:ME[0],foe:FOE[0]};
$('#t1').innerHTML=furi('自分のデッキ');$('#t2').innerHTML=furi('相手');$('#back').innerHTML=furi('もとのゲームにもどる');
$('#how').innerHTML=['カードやモンスターを光で指して、人さし指のトリガーで選ぶ','攻撃は、自分のモンスター → 相手のモンスターの順に選ぶ','横のにぎるボタン(またはB)で、ひとつもどる'].map(t=>`<li>${furi(t)}</li>`).join('');
const rows=()=>{for(const[k,l]of[['me',ME],['foe',FOE]]){const E=$('#'+k);E.innerHTML='';for(const d of l){const b=document.createElement('button');b.className=pick[k]===d?'on':'';b.dataset.id=d.id;const c=document.createElement('canvas');c.width=c.height=144;drawArt(c.getContext('2d'),BY[d.face],0,0,144,144);b.append(c);b.insertAdjacentHTML('beforeend',`<span>${furi(d.name)}${d.stars?'<br>'+'★'.repeat(d.stars):''}</span>`);b.onclick=()=>{pick[k]=d;rows()};E.append(b)}}};
const cardsOf=d=>Object.entries(d).map(([id,n])=>({...BY[id],n}));
let ses=null,B=null,lastT=0;
const arts=new Set(['images/card-back.png','images/atk.svg','images/def.svg']);for(const d of[...ME,...FOE]){arts.add(artOf(BY[d.face])[0])}
await Promise.all([...arts].map(load));rows();
const btn=$('#vr'),say=t=>$('#msg').innerHTML=furi(t);btn.innerHTML=furi('VRではじめる');
const ok=await(navigator.xr?.isSessionSupported?.('immersive-vr').catch(()=>false)??false);
if(ok)btn.disabled=false;else say('このページは、Meta Quest のブラウザで開くと遊べます。');
btn.onclick=async()=>{if(ses)return;btn.disabled=true;try{const me=cardsOf(pick.me.deck),foe=cardsOf(pick.foe.deck);
  const s=navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor']});// 押した時にすぐ頼む(先に待つと断られる)
  ses=await s;await Promise.all([...new Set([...me,...foe,...CARDS.filter(c=>c.tok)].flatMap(artOf))].map(load));for(const c of new Set([...me,...foe]))if(c.god)monster(c)/* 神は点が多いので、先に立体を作っておく */;await R.xr.setSession(ses);R.xr.setReferenceSpace(R.xr.getReferenceSpace().getOffsetReferenceSpace(new XRRigidTransform({x:0,y:-LIFT,z:0})));document.body.classList.add('in-xr');say('');
  ses.addEventListener('end',()=>{B?.stop();B=null;ses=null;SE.music('');document.body.classList.remove('in-xr');btn.disabled=false});
  B=battle(app,{me,foe,who:pick.foe,miss:pick.foe.miss})}catch(e){ses?.end?.().catch?.(()=>{});ses=null;btn.disabled=false;say('はじめられませんでした。もう一度おしてください。');console.warn(e)}};
R.setAnimationLoop((t,f)=>{const now=t/1000,dt=Math.min(.05,Math.max(.001,now-lastT));lastT=now;if(!ses||!B)return;read();B.update(dt,now);R.render(scene,cam);if(Q.has('iwer'))window.VI={calls:R.info.render.calls,tri:R.info.render.triangles,geo:R.info.memory.geometries,tex:R.info.memory.textures}});
if(Q.has('iwer'))window.VAPP=app;
window.VREADY=true;
