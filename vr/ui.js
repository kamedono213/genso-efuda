// VRの中の文字と板。文字はふりがな付きでキャンバスに書き、ボタンは光で指して押す
import * as THREE from './lib/three.module.js';
export const FONT='"Hiragino Sans","Yu Gothic UI","Noto Sans CJK JP","Noto Sans JP",sans-serif';
const segc={};
// furi() の <ruby>字<rt>よみ</rt></ruby> を [字,よみ] に
export const segs=t=>segc[t]??=(()=>{const o=[];for(const m of furi(t).matchAll(/<ruby>(.*?)<rt>(.*?)<\/rt><\/ruby>|<[^>]*>|([^<])/gsu))if(m[1])o.push([m[1],m[2]]);else if(m[3])o.push([m[3],'']);return o})();
export function text(c,t,x,y,{size=32,color='#f6efdc',weight=800,maxW=1e9,align='left',lh=1.75,ruby=true,edge=''}={}){c.save();c.textBaseline='alphabetic';const F=`${weight} ${size}px ${FONT}`,R=`700 ${Math.round(size*.46)}px ${FONT}`,L=[[]];let w=0;c.font=F;
 for(const s of ruby?segs(String(t)):[...String(t)].map(k=>[k,''])){if(s[0]==='\n'){L.push([]);w=0;continue}let k=c.measureText(s[0]).width;c.font=R;const rw=s[1]?c.measureText(s[1]).width:0;c.font=F;const W=Math.max(k,rw);if(w+W>maxW&&L.at(-1).length&&!'。、」)!?！？'.includes(s[0])){L.push([]);w=0}L.at(-1).push([s[0],s[1],k,W]);w+=W}
 let b=y+size*(ruby?1.42:1);for(const l of L){const T=l.reduce((a,s)=>a+s[3],0);let q=align==='center'?x-T/2:align==='right'?x-T:x;for(const[k,r,kw,W]of l){c.font=F;c.textAlign='center';if(edge){c.lineWidth=size*.2;c.strokeStyle=edge;c.lineJoin='round';c.strokeText(k,q+W/2,b)}c.fillStyle=color;c.fillText(k,q+W/2,b);if(r){c.font=R;if(edge){c.lineWidth=size*.12;c.strokeText(r,q+W/2,b-size*.98)}c.fillText(r,q+W/2,b-size*.98)}q+=W}b+=size*lh}c.restore();return b-size*lh+size*.4}
export const rr=(c,x,y,w,h,r)=>{c.beginPath();c.roundRect(x,y,w,h,r)};
export class Panel{constructor(name,w,h,px=900){this.name=name;this.w=w;this.h=h;this.cv=document.createElement('canvas');this.cv.width=Math.round(w*px);this.cv.height=Math.round(h*px);this.c=this.cv.getContext('2d');this.tex=new THREE.CanvasTexture(this.cv);this.tex.colorSpace=THREE.SRGBColorSpace;this.tex.anisotropy=4;
  this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:this.tex,transparent:true}));this.mesh.userData.panel=this;this.btns=[];this.hov=null}
 get W(){return this.cv.width}get H(){return this.cv.height}
 draw(f){if(f)this.f=f;this.btns=[];this.c.clearRect(0,0,this.W,this.H);this.f?.(this.c,this.W,this.H,this);this.tex.needsUpdate=true}
 bg(){const c=this.c;rr(c,6,6,this.W-12,this.H-12,26);c.fillStyle='rgba(30,24,46,.95)';c.fill();c.lineWidth=9;c.strokeStyle='#c9973c';c.stroke();c.lineWidth=2;c.strokeStyle='#ffe6a0';c.stroke()}
 button(id,x,y,w,h,t,{main=false,size=44,fill,line}={}){const c=this.c,on=this.hov===id;rr(c,x,y,w,h,18);c.fillStyle=main?(on?'#ffd977':'#c98a22'):on?'#6b5a98':fill||'#443766';c.fill();c.lineWidth=on?10:5;c.strokeStyle=on?'#fff6d0':main?'#ffe6a0':line||'#8573b4';c.stroke();text(c,t,x+w/2,y+h/2-size*1.02,{size,align:'center',maxW:w-16,color:main?'#2a1600':'#fff'});this.btns.push({id,x,y,w,h})}
 at(uv){const x=uv.x*this.W,y=(1-uv.y)*this.H;return this.btns.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)||null}
 hover(id){if(this.hov!==id){this.hov=id;this.draw()}}
 btnWorld(id){const b=this.btns.find(q=>q.id===id);if(!b)return null;this.mesh.updateWorldMatrix(true,false);return new THREE.Vector3(((b.x+b.w/2)/this.W-.5)*this.w,(.5-(b.y+b.h/2)/this.H)*this.h,0).applyMatrix4(this.mesh.matrixWorld)}
 free(){this.mesh.parent?.remove(this.mesh);this.tex.dispose();this.mesh.geometry.dispose();this.mesh.material.dispose()}}
// いつもこちらを向く板
export function sprite(w,h,px,f){const cv=document.createElement('canvas');cv.width=Math.round(w*px);cv.height=Math.round(h*px);const c=cv.getContext('2d'),tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,depthTest:false}));s.scale.set(w,h,1);s.renderOrder=5;s.userData.draw=g=>{c.clearRect(0,0,cv.width,cv.height);g(c,cv.width,cv.height);tex.needsUpdate=true};s.userData.free=()=>{s.parent?.remove(s);tex.dispose();s.material.dispose()};if(f)s.userData.draw(f);return s}
