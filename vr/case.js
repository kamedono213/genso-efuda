// デッキケースの立体。絵はスマホと同じ物(goods/case-*.png・mcase-*.png)から、おもての所を切りだしてはる。ふたは、うしろのちょうつがいで開く
import * as THREE from './lib/three.module.js';
import{got,load,drawArt}from'./vox.js';
import{text,rr}from'./ui.js';
import{GOODS}from'./data.js';
import{back,face}from'./battle.js';
export const CASE=[.13,.182,.082];const[W,H,D]=CASE,LID=25/84,M={};
export const caseOf=id=>GOODS.find(g=>g.id===(id||'case-muji')&&g.kind==='case')||GOODS.find(g=>g.id==='case-muji');
export const loadCases=l=>Promise.all([...new Set(l.map(i=>caseOf(i).image))].map(load));
const px=(id,x,y)=>{const i=got[caseOf(id).image],c=document.createElement('canvas');c.width=c.height=1;const k=c.getContext('2d',{willReadFrequently:true});if(i)k.drawImage(i,x,y,1,1,0,0,1,1);return'#'+[...k.getImageData(0,0,1,1).data].slice(0,3).map(v=>v.toString(16).padStart(2,'0')).join('')};
/** 横の面の色 */export const caseCol=id=>px(id,66*4,60*4);
// 1枚の紙: 左240x336=おもて、右16=上から 横・上・内がわ の色
const mat=id=>{const o=caseOf(id);if(M[o.id])return M[o.id];const i=got[o.image];if(!i)return new THREE.MeshLambertMaterial({color:0x96847a});const c=document.createElement('canvas');c.width=256;c.height=336;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(i,0,32,240,336,0,0,240,336);x.fillStyle=caseCol(id);x.fillRect(240,0,16,112);x.fillStyle=px(id,40*4,4*4);x.fillRect(240,112,16,112);x.fillStyle='#1c1522';x.fillRect(240,224,16,112);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return M[o.id]=new THREE.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.22})};
// おもて(+z)だけ絵、ほかは色。面の順: +x -x +y -y +z -z
const geo=(h,y0,v0,v1,topC)=>{const g=new THREE.BoxGeometry(W,h,D).translate(0,y0+h/2,0),u=g.attributes.uv,S=y=>[248/256,1-y/336];for(let f=0;f<6;f++)for(let k=0;k<4;k++){const i=f*4+k;if(f===4)u.setXY(i,u.getX(i)*240/256,v0+(v1-v0)*u.getY(i));else{const[a,b]=S(f===2?topC:56);u.setXY(i,a,b)}}g.clearGroups();return g};
const HB=H*(1-LID),G1=geo(H,0,0,1,168),GB=geo(HB,0,0,1-LID,280),GL=geo(H*LID,-H*LID/2,1-LID,1,168).translate(0,H*LID/2,D/2);
const EG=new THREE.MeshLambertMaterial({color:0xf0e6cc}),CG=new THREE.BoxGeometry(W*.8,H*.86,D*.66);CG.clearGroups();CG.addGroup(0,24,0);CG.addGroup(24,6,1);CG.addGroup(30,6,2);
/** g.position=ケースの真ん中。g.userData.open(0〜1)でふたが開き、中のカードが出てくる。hero=いちばん手前のカード */
export function deckCase(id,hero=null){const g=new THREE.Group(),in0=new THREE.Group();in0.position.y=-H/2;g.add(in0);let m=mat(id);const one=new THREE.Mesh(G1,m);in0.add(one);let body=null,hinge=null,lid=null,cards=null;const bm=t=>new THREE.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.3});
 g.userData={id,k:0,set(n){id=g.userData.id=n;m=mat(n);one.material=m;if(body)body.material=lid.material=m},hero(h){hero=h;if(cards){cards.removeFromParent();cards=null}},
  open(k){g.userData.k=k;if(k<.01){one.visible=true;if(body)body.visible=hinge.visible=false;if(cards)cards.visible=false;return}
   if(!body){body=new THREE.Mesh(GB,m);hinge=new THREE.Group();hinge.position.set(0,HB,-D/2);lid=new THREE.Mesh(GL,m);hinge.add(lid);in0.add(body,hinge)}if(!cards&&hero){cards=new THREE.Mesh(CG,[EG,bm(face(hero)),bm(back())]);in0.add(cards)}one.visible=false;body.visible=hinge.visible=true;hinge.rotation.x=-k*1.9;if(cards){cards.visible=!g.userData.empty;cards.position.set(0,H*.45+k*H*.24,.002)}}};return g}
/** デッキの名札(主役の絵と名前)。w=横はば。返す板の userData.set(deck) で書きかえ */
export function plate(d,w=.17){const cv=document.createElement('canvas');cv.width=288;cv.height=128;const c=cv.getContext('2d'),t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w*128/288),new THREE.MeshBasicMaterial({map:t,transparent:true,fog:false}));
 m.userData.set=(d,{on=false,bad=''}={})=>{c.clearRect(0,0,288,128);rr(c,4,4,280,120,18);c.fillStyle=bad?'#4a1c22':on?'#5a3c0c':'#2a2140';c.fill();c.lineWidth=7;c.strokeStyle=bad?'#ff6a5a':on?'#ffd84a':'#8573b4';c.stroke();c.save();rr(c,12,14,100,100,12);c.clip();c.fillStyle='rgba(0,0,0,.35)';c.fillRect(0,0,200,200);drawArt(c,BY[d.face]||BY.kuma,12,14,100,100);c.restore();let s=34;const T=bad||d.name;while(s>19&&text(probe,T,0,0,{size:s,maxW:160,lh:1.5})>108)s--;const h=text(probe,T,0,0,{size:s,maxW:160,lh:1.5});text(c,T,198,Math.max(-2,(118-h)/2-s*.12),{size:s,maxW:160,lh:1.5,align:'center',color:bad?'#ffb0a0':on?'#fff3b0':'#fff'});t.needsUpdate=true};m.userData.free=()=>{m.removeFromParent();t.dispose();m.material.dispose();m.geometry.dispose()};m.userData.set(d);return m}
const probe=document.createElement('canvas').getContext('2d');
/** 決まりに合わないわけを、短く */
export const shortWhy=d=>{const n=Object.entries(d.deck).reduce((a,[i,k])=>a+(BY[i]?.ex?0:k),0);return n<40?`あと${40-n}枚`:n>40?`${n-40}枚多い`:/控え/.test(d.why)?'控えが多い':/生贄0/.test(d.why)?'生贄0がない':'カードが足りない'};
