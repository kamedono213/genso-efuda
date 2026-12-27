// ごはんと、えさ箱、手わたすごほうびの形。絵は goods/food-*.png(スマホ版と同じ画像置き場)から立体にする
import * as THREE from './lib/three.module.js';
import{V,C3,cvs,builder}from'./build.js';
import{got,load}from'./vox.js';
import{text,rr}from'./ui.js';
import{deckCase}from'./case.js';
import{FOODS,GOODS,getSave}from'./data.js';
export const foodSrc=id=>'goods/food-'+id+'.png',loadFoods=()=>Promise.all(FOODS.map(f=>load(foodSrc(f.id))));
const G={},FM=new THREE.MeshLambertMaterial({vertexColors:true,emissive:0x2a2420});FM.userData.keep=1;const UNIT=new THREE.BoxGeometry(1,1,1),PM=new THREE.MeshBasicMaterial({visible:false});
// 1辺1の大きさの立体(ふちはうすく、中ほどあつい)
const geo=id=>G[id]??=(()=>{const i=got[foodSrc(id)],b=builder(),pal=[];if(i){const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingEnabled=false;x.drawImage(i,0,0,16,16);const d=x.getImageData(0,0,16,16).data,at=(a,e)=>a>=0&&e>=0&&a<16&&e<16&&d[(e*16+a)*4+3]>100;
  for(let y=0;y<16;y++)for(let a=0;a<16;){if(!at(a,y)){a++;continue}const k=(y*16+a)*4,dp=q=>{let r=1;while(r<4&&at(q-r,y)&&at(q+r,y)&&at(q,y-r)&&at(q,y+r))r++;return r},D=dp(a);let e=a+1;while(at(e,y)&&d[(y*16+e)*4]===d[k]&&d[(y*16+e)*4+1]===d[k+1]&&dp(e)===D)e++;pal.push([d[k],d[k+1],d[k+2]]);b.box((a+e)/32-.5,.5-(y+.5)/16,0,(e-a)/16,1/16,.1+D*.085,new THREE.Color().setRGB(d[k]/255,d[k+1]/255,d[k+2]/255,THREE.SRGBColorSpace));a=e}}
 const g=b.mesh(FM).geometry;g.userData.pal=pal;return g})();
export const foodMesh=(id,s=.11)=>{const m=new THREE.Mesh(geo(id),FM);m.scale.setScalar(s);return m},foodCol=id=>{const p=geo(id).userData.pal;return p.length?p:[[255,220,160]]};
export const drawFood=(c,id,x,y,w)=>{const i=got[foodSrc(id)];c.imageSmoothingEnabled=false;if(i)c.drawImage(i,x,y,w,w)};
/** ごほうびの品。スリーブ=1枚のカード、コイン、デッキケース */
export function giftMesh(id){const q=GOODS.find(g=>g.id===id);if(!q)return new THREE.Group();if(q.kind==='case'){const g=deckCase(id);g.userData.free=()=>g.removeFromParent();return g}
 const i=got[q.image],c=document.createElement('canvas');c.width=i?.width||8;c.height=i?.height||8;if(i)c.getContext('2d').drawImage(i,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.NearestFilter;const g=new THREE.Group(),w=q.kind==='coin'?.13:.125,h=q.kind==='coin'?.13:.175,m=new THREE.MeshLambertMaterial({map:t,alphaTest:.4,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.35}),p=q.kind==='coin'?new THREE.CircleGeometry(w/2,32):new THREE.PlaneGeometry(w,h);for(const s of[0,1]){const f=new THREE.Mesh(p,m);f.rotation.y=s*Math.PI;f.position.z=s?-.005:.005;g.add(f)}
 const e=q.kind==='coin'?new THREE.CylinderGeometry(w/2,w/2,.0098,32,1,true).rotateX(Math.PI/2):new THREE.BoxGeometry(w,h,.0098),em=new THREE.MeshLambertMaterial({color:q.kind==='coin'?0xc98a22:0xf0e6cc});g.add(new THREE.Mesh(e,em));g.userData.free=()=>{g.removeFromParent();t.dispose();m.dispose();em.dispose();p.dispose();e.dispose()};return g}
/** えさ箱(左のかべの棚)。1マスに1つのごはん。のこりの数は、棚の前の札に出る */
export function shelf(P,{R,z}){const S=new THREE.Group();S.position.set(-R,0,z);S.rotation.y=Math.PI/2;P.add(S);const W=.96,Y=[1.24,.87,.5],b=builder(),k=C3(0x7a4a2c),dk=C3(0x5a341e),lt=C3(0x9a6038),N=FOODS.length,cellX=i=>(i%3-1)*W/3;
 b.box(0,.93,.03,W+.04,1.24,.05,dk);for(const y of[...Y,1.55])b.box(0,y-.02,.17,W+.04,.03,.3,lt);for(const s of[-1,1])b.box(s*(W/2+.02),.8,.17,.035,1.6,.32,k);b.box(0,.22,.17,W,.42,.28,k);for(const s of[-1,1])b.box(s*.24,.23,.315,.44,.32,.015,lt);
 // 上のかざり: 骨の形の看板と、お皿
 b.box(0,1.68,.14,.42,.1,.04,C3(0xfff6e0));for(const s of[-1,1])for(const u of[-1,1])b.box(s*.22,1.68+u*.045,.14,.1,.09,.045,C3(0xfff6e0));b.box(0,1.68,.163,.05,.05,.01,C3(0xe83a5a));S.add(b.mesh(new THREE.MeshLambertMaterial({vertexColors:true})));
 const cv=document.createElement('canvas');cv.width=768;cv.height=300;const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;const tm=new THREE.MeshBasicMaterial({map:t,transparent:true});Y.forEach((y,r)=>{const g=new THREE.PlaneGeometry(W,W*100/768),u=g.attributes.uv;for(let i=0;i<4;i++)u.setY(i,1-(r+1-u.getY(i))/3);const m=new THREE.Mesh(g,tm);m.position.set(0,y-.02,.328);S.add(m)});
 const picks=FOODS.map((f,i)=>{const m=foodMesh(f.id,.19);m.position.set(cellX(i),Y[i/3|0]+.13,.19);S.add(m);const p=new THREE.Mesh(UNIT,PM);p.position.copy(m.position);p.scale.set(W/3-.02,.31,.3);p.userData.food=f.id;p.userData.m=m;p.userData.y=m.position.y;S.add(p);return p});let key='';
 return{S,picks,/** out(id)=いま外に出ている数 */draw(out){const s=getSave(),n=FOODS.map(f=>f.price?Math.max(0,(s.food?.[f.id]||0)-out(f.id)):99),K=n.join();if(key===K)return;key=K;const c=cv.getContext('2d');c.clearRect(0,0,768,300);n.forEach((v,i)=>{const X=i%3*256+44,Y0=(i/3|0)*100+10;rr(c,X,Y0,168,80,20);c.fillStyle=v?'#2f2448':'#54303a';c.fill();c.lineWidth=5;c.strokeStyle=v?'#ffcf6a':'#a86a6a';c.stroke();if(!FOODS[i].price){c.strokeStyle='#9affb0';c.lineWidth=10;c.beginPath();for(let a=0;a<=60;a++){const q=a/60*6.283,k=1+Math.sin(q)**2,x=X+84+46*Math.cos(q)/k,y=Y0+40+44*Math.sin(q)*Math.cos(q)/k;a?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}else text(c,String(v),X+84,Y0-1,{size:60,align:'center',ruby:false,color:v?'#fff':'#e89a9a'});picks[i].userData.m.material=v?FM:DIM;picks[i].userData.n=v});t.needsUpdate=true},
  upd(T,hov){for(const p of picks){const m=p.userData.m,h=hov===p.userData.food;m.rotation.y=Math.sin(T*.8+p.position.x*4)*.35;m.position.y=p.userData.y+(h?.015*Math.sin(T*6)+.015:0);m.scale.setScalar(h?.215:.19)}},
  at:id=>picks.find(p=>p.userData.food===id).getWorldPosition(V()),free(){t.dispose();tm.dispose();S.removeFromParent()}}}
const DIM=new THREE.MeshLambertMaterial({color:0x3c3444});DIM.userData.keep=1;
