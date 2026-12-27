// VRの試作の入口: 画面・VRのはじまりと終わり・コントローラー。戦いは battle.js
import * as THREE from './lib/three.module.js';
import{load,artOf,drawArt,monster}from'./vox.js';
import{ME}from'./decks.js';
import{shop}from'./shop.js';
import{home}from'./home.js';
import{town}from'./town.js';
import{books,bookArt}from'./books.js';
import{area}from'./area.js';
import{loadCases}from'./case.js';
import{GOODS,refresh,cpusOf,GODS,PACK_SERIES,STARTER_DECKS,toBattle,getSave,validateDeck,actions,cpuReward,isCpuPersonaUnlocked,isGodOpen,pending,cloud,pull,setAway,syncNow,slot,lastBook,openBook}from'./data.js';
import{idBox,askFork}from'./id.js';
import{battle}from'./battle.js';
import{listen,has as hasVoice}from'./voice.js';
import{set,keep}from'./prefs.js';
import{cries}from'./cry.js';
const $=q=>document.querySelector(q),Q=new URLSearchParams(location.search);
const R=new THREE.WebGLRenderer({antialias:true});R.setPixelRatio(1);R.setSize(innerWidth,innerHeight);R.xr.enabled=true;R.xr.setReferenceSpaceType('local-floor');R.xr.setFoveation(1);R.outputColorSpace=THREE.SRGBColorSpace;$('#xr').append(R.domElement);
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(80,innerWidth/innerHeight,.05,90);cam.position.set(0,1.6,0);scene.add(cam);
addEventListener('resize',()=>{if(!R.xr.isPresenting){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();R.setSize(innerWidth,innerHeight)}});
// ---- 手(光線)
const hands=[0,1].map(i=>{const ray=R.xr.getController(i),grip=R.xr.getControllerGrip(i);scene.add(ray,grip);
 const line=new THREE.Mesh(new THREE.BoxGeometry(.004,.004,1).translate(0,0,-.5),new THREE.MeshBasicMaterial({color:0xfff0b0,transparent:true,opacity:.75}));ray.add(line);
 const dot=new THREE.Mesh(new THREE.SphereGeometry(.014,10,8),new THREE.MeshBasicMaterial({color:0xffd23c,depthTest:false}));dot.renderOrder=20;scene.add(dot);
 const body=new THREE.Mesh(new THREE.BoxGeometry(.04,.03,.13),new THREE.MeshLambertMaterial({color:0x6b5a98}));grip.add(body);
 const h={i,ray,line,dot,src:null,on:false,trig:0,sq:0,b:false,down:false,up:false,back:false,gd:false,gu:false,x:0,y:0,st:false,mic:false,V:new THREE.Vector3(),P:new THREE.Vector3(),L:null};ray.addEventListener('connected',e=>{h.src=e.data;h.on=true});ray.addEventListener('disconnected',()=>{h.src=null;h.on=false});return h});
// down/up=トリガー gd/gu=にぎるボタン back=B(Y) a=A(X)をおしている間 ad=おした時 mic=左手のX st=スティックのおしこみ x,y=スティック
const HP=new THREE.Vector3();
const read=dt=>{for(const h of hands){const g=h.src?.gamepad,B=g?.buttons||[],v=k=>B[k]?.value||(B[k]?.pressed?1:0),t=v(0),q=v(1),b=!!B[5]?.pressed;h.down=h.trig<=.5&&t>.5;h.up=h.trig>.5&&t<=.5;h.gd=h.sq<=.5&&q>.5;h.gu=h.sq>.5&&q<=.5;h.trig=t;h.sq=q;h.back=b&&!h.b;h.b=b;{const a=!!B[4]?.pressed;h.ad=a&&!h.a;h.a=a;h.mic=a&&h.src?.handedness==='left'}h.st=!!B[3]?.pressed;const A=g?.axes||[];h.x=A[2]||0;h.y=A[3]||0;
 h.ray.getWorldPosition(HP);if(h.L)h.V.lerp(HP.clone().sub(h.L).divideScalar(dt),.45);/* 直前の、いちばん速い動き(はなすのが少しおくれても、投げたと分かる) */h.P.multiplyScalar(Math.exp(-dt*8));if(h.V.lengthSq()>h.P.lengthSq())h.P.copy(h.V);h.L=HP.clone();h.line.visible=h.on;h.dot.visible=false}};
const V=new THREE.Vector3(),D=new THREE.Vector3(),q4=new THREE.Quaternion(),rc=new THREE.Raycaster();
const ray=h=>{h.ray.getWorldPosition(V);h.ray.getWorldQuaternion(q4);rc.set(V,D.set(0,0,-1).applyQuaternion(q4));rc.far=30;return rc};
export const buzz=(h,v=.4,ms=40)=>{try{h?.src?.gamepad?.hapticActuators?.[0]?.pulse?.(v,ms)}catch{}};
export const app={THREE,R,scene,cam,hands,ray,buzz,headCam:()=>R.xr.getCamera(),end:()=>ses?.end(),/* 外へ出る: 家と店からは地図へ */leave:()=>go('map'),go:(k,o)=>go(k,o),update:()=>{sessionStorage.setItem('mrvr_up','1');ses?.end()},listen:hasVoice?listen:null,ver:window.VRV,onReset:null};
// ---- 入口の画面
// 場所: 家(はじめる所)→ 地図 → カードショップ・バトルエリア。どれも同じVRの中で、暗くなっている間に入れかえる
// 前にえらんだ本(記録)で開く
if(lastBook()!==slot())openBook(lastBook());
const NS=PACK_SERIES.length,deckOf=d=>({id:'my-'+d.id,name:d.name,face:BY[d.heroCardId]?d.heroCardId:'kuma',deck:d.cardCounts,case:d.caseId,own:d}),mine=()=>(SV=>SV.decks.filter(d=>validateDeck(d.cardCounts,SV.collection).valid).sort((a,b)=>(b.id===SV.activeDeckId)-(a.id===SV.activeDeckId)))(getSave()).map(deckOf),SAMPLE=ME.filter(d=>d.id!=='hajime'),HAJIME=ME.find(d=>d.id==='hajime');
let MINE=mine();const openN=()=>{let n=1;while(n<NS&&actions.setOpen(n+1))n++;return n};const trial=n=>[HAJIME,...STARTER_DECKS.filter(d=>d.expansion===n).map(d=>({id:d.id,name:d.name,face:d.hero,deck:d.deck})),...cpusOf(n).filter(p=>p.champion).map(p=>({id:'try-'+p.id,name:p.deckName,face:p.face,deck:p.deck})),...(n===1?SAMPLE.slice(0,1):n===21?SAMPLE.slice(1):[])],foes=n=>[...cpusOf(n),...(n===21?GODS:[])];
const pick={auto:!MINE[0],me:MINE[0]||HAJIME,foe:cpusOf(1)[0],n:1};
$('#back').innerHTML=furi('もとのゲームにもどる');
$('#how').innerHTML=[['📚','はじめに、だれの記録で遊ぶかを本でえらぶ。家のドアの横の本からも、かえられる'],['🏠','自分の家。まどの前の机でデッキを直したり、モンスターを出して遊んだりできる。右手のAを長くおすと、地図へ'],['👉','光で指して、人さし指のトリガーで決める。床を指すと、そこへ移る'],['✊','カード・デッキ・売り物は、にぎって持てる'],['🃏','対戦では、カードを場へポイッと投げる'],['🔄','カードを持ったまま、A(左手はX)か人さし指のボタンで、攻撃と守備(裏)を切りかえ'],['⚔️','モンスターをにぎって、相手へ投げると攻撃'],['✨','左の金の山が光ったら、おすと特別な召喚。モンスターを仲間に重ねてもできる'],['🕹️','右スティックで、向きをかえる'],['✋','金の棒をつかむと、手札や板を好きな場所へ動かせる'],['⏱️','対戦では、右手のAを長くおすと、ターン終了']].map(([i,t])=>`<li><b>${i}</b><span>${furi(t)}</span></li>`).join('');
// 本体と同じ決まりで、その相手と本番の対戦ができるか
const canWin=p=>{const done=Object.keys(getSave().cpuWinCounts);return actions.setOpen(p.set)&&(p.god?isGodOpen(done):isCpuPersonaUnlocked(p.id,{clearedCpuIds:done}))};
const isMine=()=>pick.me.id.startsWith('my-');
// バトルエリアが使う、相手とデッキの選び方。えらんだデッキは、本体の「使用中のデッキ」と同じ記録
const PICK={NS,pick,trial,foes,canWin,openN,isMine,decks:()=>getSave().decks.map(d=>{const v=validateDeck(d.cardCounts,getSave().collection);return{...deckOf(d),ok:v.valid,why:v.errors[0],on:d.id===getSave().activeDeckId}}),
 coins:()=>isMine()&&canWin(pick.foe)?cpuReward(pick.foe,true)+actions.dayFirst(pick.foe.id):0,use(d){if(d.own){refresh();if(getSave().activeDeckId!==d.own.id){actions.setActiveDeck(d.own.id);void syncNow()}}pick.me=d;pick.auto=false}};
// 勝ち負けのごほうび。計算・保存・弾が開く決まりは、全部 本体の物
const NEWS=c=>c.kind==='unlock'?[`第${c.set}弾が開いた！`,'#ffe07a']:c.kind==='cpu'?[`第${c.set}弾の全員に勝った！`,'#9affd0']:c.kind==='god'?['神のカードを手に入れた！','#ffd84a']:c.kind==='ending'?['3体の神がそろった！','#ffffff']:null;
const prize=p=>(win,st)=>{refresh();try{const v=localStorage.getItem('ge_save'+slot());if(v)localStorage.setItem('mrvr_bak'+slot(),v)}catch{}const a=getSave(),old=new Set(pending(a).map(c=>c.key)),first=win?actions.dayFirst(p.id):0,coins=cpuReward(p,win)+first;actions.finishCpu(p.id,win,coins,st);void syncNow();const s=getSave();return{coins,first,total:s.coins,wear:s.wearNew.length-a.wearNew.length,news:pending(s).filter(c=>!old.has(c.key)).map(NEWS).filter(Boolean)}};
// 姿がかわる子(運命・代償・双貌)と、とちゅうで出てくる子の絵も読む
const allArt=l=>[...new Set([...l,...l.flatMap(c=>c.forms||[]),...CARDS.filter(c=>c.tok)].flatMap(artOf))];
let ses=null,B=null,KIND='',lastT=0,inVR=false,synced=0,later1=false,moving=0;setAway(()=>inVR&&(KIND!=='books'||!!moving));
// 使うデッキを、記録に合わせる(使用中のデッキ → 使えるデッキ → おためし)
const syncMe=()=>{refresh();MINE=mine();/* 自分でおためしをえらんだ時は、そのまま */if(isMine()||pick.auto){pick.me=MINE[0]||HAJIME;pick.auto=!MINE[0]}};
// 記録が入れかわった時: デッキ・相手の一覧を作りなおす
const renewAll=()=>{syncMe();pick.n=openN();pick.foe=foes(pick.n).find(canWin)||foes(pick.n)[0]};
const fetchId=async ms=>{const r=await Promise.race([pull(),new Promise(r=>setTimeout(()=>r('ng'),ms))]);synced=Date.now();if(r==='got')renewAll();return r};
await Promise.all(['images/card-back.png','images/atk.svg','images/def.svg'].map(load));
const btn=$('#vr'),say=t=>$('#msg').innerHTML=furi(t);btn.innerHTML=furi('VRではじめる');
const ok=await(navigator.xr?.isSessionSupported?.('immersive-vr').catch(()=>false)??false);
const lock=v=>{btn.disabled=v};
askFork(renewAll);idBox($('#id'),renewAll);
// 自分のデッキに付けたコインの絵(おためしデッキは、はじめのコイン)
const myCoin=()=>{const d=getSave().decks.find(d=>'my-'+d.id===pick.me.id)||getSave().decks[0];return GOODS.find(g=>g.id===d?.coinId)?.image||GOODS.find(g=>g.kind==='coin').image};
// VRを始める前に、IDの新しい記録を先に読みこむ
if(cloud().id){say('IDの記録を読みこんでいます…');await fetchId(8000);say('')}renewAll();
if(ok)lock(false);else say('このページは、Meta Quest のブラウザで開くと遊べます。');
// ---- 場所を入れかえる。暗い幕は頭について動く(入れかえの間も、頭の動きには必ずついてくる)
const VEIL=new THREE.Group(),vs=new THREE.Mesh(new THREE.SphereGeometry(.6,16,12),new THREE.MeshBasicMaterial({color:0x05030a,side:THREE.BackSide,transparent:true,depthTest:false,depthWrite:false,fog:false})),vr=[...Array(8)].map((_,i)=>{const m=new THREE.Mesh(new THREE.CircleGeometry(.016,4),new THREE.MeshBasicMaterial({color:0xffd46a,transparent:true,depthTest:false,fog:false}));m.position.set(Math.sin(i*.785)*.09,Math.cos(i*.785)*.09,-.55);m.renderOrder=1001;VEIL.add(m);return m});vs.renderOrder=1000;VEIL.add(vs);VEIL.visible=false;scene.add(VEIL);let vk=0,vT=0;
// 前の場所の形と絵を、グラフィックスのメモリーから全部おろす(使いまわす物は、次に使う時に自動でのせなおされる)
const BASE=new Set();scene.traverse(o=>BASE.add(o));const sweep=f=>{const D=new Set();scene.traverse(o=>{if(BASE.has(o))return;if(o.geometry)D.add(o.geometry);if(o.isInstancedMesh)D.add(o);for(const m of[o.material].flat())if(m){D.add(m);for(const k in m)if(m[k]?.isTexture)D.add(m[k])}});f();for(const d of D)d.dispose()};
const MAKE={home:()=>home(app,PICK),map:o=>town(app,o),books:o=>books(app,{...o,renewAll}),shop:()=>shop(app),area:()=>area(app,PICK),battle:()=>battle(app,{me:toBattle(pick.me.deck),foe:toBattle(pick.foe.deck),who:pick.foe,coin:myCoin(),miss:pick.foe.miss,fin:isMine()&&canWin(pick.foe)?prize(pick.foe):null})};
const READY={books:bookArt,battle:async()=>{const l=[...toBattle(pick.me.deck),...toBattle(pick.foe.deck)];await Promise.all(allArt(l).map(load));for(const c of new Set(l))if(c.god)monster(c)/* 神は点が多いので、先に立体を作っておく */},home:()=>loadCases(getSave().decks.map(d=>d.caseId).concat(GOODS.filter(g=>g.kind==='case'&&actions.owns(g.id)).map(g=>g.id))),area:()=>loadCases([...getSave().decks.map(d=>d.caseId),'case-muji'])};
async function go(kind,o={}){if(!ses||moving)return;const me=ses,from=KIND==='battle'?'area':KIND;moving=1;vT=1;try{if(B){VEIL.visible=true;const old=B;B=null;sweep(()=>old.stop());app.onReset=null}syncMe();await READY[kind]?.();if(ses!==me)return;KIND=kind;B=MAKE[kind]({from,...o});window.VKIND=kind}catch(e){console.warn(e);window.VERR=String(e.stack||e);if(ses===me&&kind!=='map'){moving=0;return go('map')}ses?.end()}finally{moving=0;vT=0}}
const start=async kind=>{if(ses)return;if(kind!=='books'&&cloud().fork&&!later1){later1=true;return askFork.now()}lock(true);(app.cries??=cries()).open();try{  const s=navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor']});// 押した時にすぐ頼む(先に待つと断られる)
  const S=await s;if(kind!=='books'&&cloud().id&&Date.now()-synced>60e3)await fetchId(4000);inVR=true;S.addEventListener('end',()=>{if(sessionStorage.getItem('mrvr_up')){sessionStorage.removeItem('mrvr_up');renew()}});await READY[kind]?.();await R.xr.setSession(S);ses=S;R.xr.getReferenceSpace().addEventListener?.('reset',()=>app.onReset?.());document.body.classList.add('in-xr');say('');
  S.addEventListener('end',()=>{const old=B;B=null;if(old)sweep(()=>old.stop());KIND='';ses=null;app.onReset=null;SE.music('');document.body.classList.remove('in-xr');lock(false);inVR=false;later1=false;syncMe();void fetchId(15000)});
  vk=1;VEIL.visible=true;await go(kind,{first:true})}catch(e){ses?.end?.().catch?.(()=>{});ses=null;inVR=false;lock(false);say('はじめられませんでした。もう一度おしてください。');console.warn(e)}};btn.onclick=()=>start(window.VGO||'books');
R.setAnimationLoop((t,f)=>{const now=t/1000,dt=Math.min(.05,Math.max(.001,now-lastT));lastT=now;if(!ses)return;if(B){read(dt);B.update(dt,now)}
 if(VEIL.visible||vT){if(vT&&!B)vk=1;else vk=Math.max(0,vk-dt*4.5);VEIL.visible=vk>0;const c=R.xr.getCamera();c.getWorldPosition(VEIL.position);c.getWorldQuaternion(VEIL.quaternion);vs.material.opacity=vk;vr.forEach((m,i)=>{m.material.opacity=B?0:.25+.75*Math.max(0,Math.cos(now*5-i*.785));m.visible=!B})}
 R.render(scene,cam);if(Q.has('iwer'))window.VI={calls:R.info.render.calls,tri:R.info.render.triangles,geo:R.info.memory.geometries,tex:R.info.memory.textures}});
if(Q.has('iwer'))window.VAPP=app;
// ---- 🔄こうしん: 新しい版があるかを見て、控えを全部すててから開きなおす
const newest=async()=>(await(await fetch('vr/?n='+Date.now(),{cache:'no-store'})).text()).match(/VRV=(\d+)/)?.[1],again=()=>location.replace(location.pathname+'?v='+Date.now()+(Q.has('iwer')?'&iwer=1':''));
const upd=$('#upd'),wash=async()=>{try{for(const x of await navigator.serviceWorker?.getRegistrations()||[])await x.unregister();for(const k of await caches.keys())if(k.startsWith('genso-efuda-'))await caches.delete(k)}catch{}};
upd.innerHTML='🔄 '+furi('こうしん');$('#ver').textContent='v'+window.VRV;
async function renew(){upd.disabled=true;upd.classList.add('on');let v;try{v=await newest()}catch{}if(!v){upd.disabled=false;upd.classList.remove('on');return say('インターネットにつながらないので、こうしんできません')}await wash();again()}
upd.onclick=renew;
// 始めの画面にいる時、新しい版が出ていたら自動で新しくする(対戦中はしない)
const look=async()=>{if(ses)return;try{const v=await newest();if(v&&+v>+window.VRV&&!ses&&sessionStorage.getItem('mrvr_v')!==v){sessionStorage.setItem('mrvr_v',v);await wash();again()}}catch{}};document.addEventListener('visibilitychange',()=>{if(!document.hidden)look()});look();
// ---- 🎤声のためし。マイクの「ゆるす」を、VRに入る前にすませる
{const m=$('#mic'),o=$('#heard');let L=null;if(!hasVoice){$('#voice').hidden=true}else{m.innerHTML='🎤 '+furi('声のためし');const idle=()=>{L=null;m.classList.remove('on')};
 m.onclick=()=>{if(L){L.stop();return}o.className='';o.innerHTML=furi('「ターン終了」と言ってみよう');let ok=false;m.classList.add('on');L=listen({text:(t,f)=>{o.textContent='「'+t+'」'},hit:()=>{ok=true;o.className='ok';o.textContent='⭕ '+o.textContent;SE.play('win')},err:t=>{o.className='ng';o.innerHTML='❌ '+furi(t)},end:()=>{if(!ok&&!o.className&&o.textContent.startsWith('「')&&!/言/.test(o.textContent))o.textContent='❓ '+o.textContent;idle()}});if(!L)idle()};
 $('#vnote').innerHTML=furi('VRの中では、左手のXボタンをおしている間だけ聞きます。声は、文字にするためにブラウザーの会社へ送られることがあります')}}
// ---- 動き方の設定(酔いにくい方が はじめから)
const mv=()=>$('#stp').innerHTML=furi('対戦で見る場所の動き：'+(set.step?'⚡ 少しずつカクッと':'🌊 なめらか'));mv();$('#stp').onclick=()=>{set.step=set.step?0:1;keep();mv()};
if(Q.has('iwer'))window.VART=l=>Promise.all(allArt(l).map(load)),window.VDATA={getSave,cpusOf,GODS,STARTER_DECKS,toBattle,NS},window.VPICK=(m,f)=>{window.VGO='battle';pick.auto=false;const T=[...Array(NS)].flatMap((_,i)=>trial(i+1));pick.me=[...ME,...T,...MINE].find(d=>d.id===m)||pick.me;if(m?.deck)pick.me=m;const F=[...Array(NS)].flatMap((_,i)=>foes(i+1));pick.foe=F.find(d=>d.id===f)||pick.foe;pick.n=pick.foe.set||1;return[pick.me.name,pick.foe.name]};
window.VREADY=true;
