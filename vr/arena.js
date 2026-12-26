// 遺跡の決闘場(石の床・柱・たいまつ・夜空)。全部プログラムで作る
import * as THREE from './lib/three.module.js';
const tex=(w,h,f,near=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(near)t.magFilter=THREE.NearestFilter;t.anisotropy=4;return t};
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
export const POS={mon:(i,s)=>[(s-2)*.98,0,i?-4.75:-2.75],back:(i,s)=>[(s-2)*.72,0,i?-5.85:-1.72]};
export function arena(){const g=new THREE.Group();sd=7;
 const hemi=new THREE.HemisphereLight(0xcfd4ff,0x5a4466,2.1),sun=new THREE.DirectionalLight(0xfff0d0,2.1);sun.position.set(-3,6,5);const rim=new THREE.DirectionalLight(0x8fa8ff,.9);rim.position.set(4,3,-8);g.add(hemi,sun,rim);
 const floor=tex(512,512,(c,W)=>{c.fillStyle='#3d3650';c.fillRect(0,0,W,W);const n=16,s=W/n;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const v=rnd()*16|0,o=y%2?s/2:0;c.fillStyle=`rgb(${76+v},${68+v},${96+v})`;c.fillRect(x*s+o-(o&&x===n-1?W:0)+1,y*s+1,s-3,s-3);c.fillRect(x*s+o+1,y*s+1,s-3,s-3);c.fillStyle='rgba(255,255,255,.07)';c.fillRect(x*s+o+1,y*s+1,s-3,2);for(let k=0;k<5;k++){c.fillStyle=`rgba(20,12,34,${.1+rnd()*.2})`;c.fillRect(x*s+rnd()*s|0,y*s+rnd()*s|0,3,3)}}});floor.wrapS=floor.wrapT=THREE.RepeatWrapping;floor.repeat.set(3.4,3.4);
 const fl=new THREE.Mesh(new THREE.CircleGeometry(13,40).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({map:floor}));fl.position.set(0,0,-4);g.add(fl);
 // まわりの階段と柱
 const st=new THREE.MeshLambertMaterial({color:0x6a6084}),bx=new THREE.BoxGeometry(1,1,1),L=[];
 const add=(x,y,z,w,h,d,ry=0,k=1)=>L.push([x,y,z,w,h,d,ry,k]);
 for(let i=0;i<40;i++){const a=i/40*6.283,s=Math.sin(a),c=Math.cos(a);for(let k=0;k<3;k++)add(s*(12.6+k*1.1),.25+k*.5,-4+c*(12.6+k*1.1),2.3+k*.2,.5+k*.02,1.15,a,.8+rnd()*.35)}
 const TO=[];for(let i=0;i<10;i++){const a=(i+.5)/10*6.283,s=Math.sin(a)*11.4,c=-4+Math.cos(a)*11.4,H=[5.2,4.1,5.6,2.4,5][i%5];add(s,.2,c,1.5,.4,1.5,a,1.1);for(let k=0;k<H/.7;k++)add(s+rnd()*.05,.75+k*.7,c,1-(k%2)*.06,.68,1-(k%2)*.06,a+rnd()*.06,.85+rnd()*.3);if(H>4)add(s,H+.6,c,1.5,.35,1.5,a,1.15);if(H>4){const f=.52;add(s-Math.sin(a)*f,2.6,c-Math.cos(a)*f,.62,1.9,.04,a,i%2?0x8c2f3e:0x2f5a8c);add(s-Math.sin(a)*(f+.03),2.75,c-Math.cos(a)*(f+.03),.3,.3,.04,a+.0,0xe0b04a)}if(i%2===0)TO.push([s*.88,c+(-4-c)*.12])}
 for(const[x,z]of TO)add(x,.6,z,.16,1.2,.16,0,.7),add(x,1.25,z,.4,.14,.4,0,.9);
 const im=new THREE.InstancedMesh(bx,st,L.length),o=new THREE.Object3D(),col=new THREE.Color();L.forEach(([x,y,z,w,h,d,r,k],i)=>{o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(0,r,0);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,k>9?col.setHex(k).multiplyScalar(2.6):col.setScalar(k))});im.frustumCulled=false;g.add(im);
 // 炎
 const fm=new THREE.InstancedMesh(bx,new THREE.MeshBasicMaterial(),TO.length*9);fm.frustumCulled=false;const FC=[0xfff2a0,0xffc23c,0xff7a1e];g.add(fm);
 // 場のマス
 const slot=tex(64,64,c=>{c.clearRect(0,0,64,64);c.strokeStyle='#ffdf96';c.lineWidth=3;c.strokeRect(4,4,56,56);c.lineWidth=1;c.strokeRect(9,9,46,46);c.fillStyle='rgba(255,214,120,.10)';c.fillRect(9,9,46,46)}),sm=new THREE.MeshBasicMaterial({map:slot,transparent:true,depthWrite:false,opacity:.75}),sf=new THREE.MeshBasicMaterial({map:slot,transparent:true,depthWrite:false,opacity:.75,color:0xff9a9a});
 for(const i of[0,1])for(const[k,w,h]of[['mon',.9,.95],['back',.6,.66]]){const m=new THREE.InstancedMesh(new THREE.PlaneGeometry(w,h).rotateX(-Math.PI/2),i?sf:sm,5);for(let s=0;s<5;s++){const[x,,z]=POS[k](i,s);m.setMatrixAt(s,new THREE.Matrix4().makeTranslation(x,.012,z))}m.frustumCulled=false;g.add(m)}
 // 真ん中の紋
 {const e=new THREE.Mesh(new THREE.PlaneGeometry(3.2,1.2).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.5,map:tex(256,112,(c,W,H)=>{c.strokeStyle='#ffdf96';c.lineWidth=3;c.beginPath();c.ellipse(W/2,H/2,120,48,0,0,7);c.stroke();c.lineWidth=1;c.beginPath();c.ellipse(W/2,H/2,106,40,0,0,7);c.stroke();for(let k=0;k<12;k++){const a=k*.5236;c.fillStyle='#ffdf96';c.fillRect(W/2+Math.cos(a)*113-3,H/2+Math.sin(a)*44-3,6,6)}})}));e.position.set(0,.015,-3.75);g.add(e)}
 // 空
 const sky=tex(1024,512,(c,W,H)=>{const q=c.createLinearGradient(0,0,0,H);q.addColorStop(0,'#0c0a22');q.addColorStop(.38,'#2a1f56');q.addColorStop(.5,'#8a4a6a');q.addColorStop(.56,'#2a1c38');c.fillStyle=q;c.fillRect(0,0,W,H);for(let k=0;k<420;k++){c.fillStyle=`rgba(255,250,220,${.25+rnd()*.75})`;const y=Math.pow(rnd(),.7)*H*.44|0,z=1/Math.max(.25,Math.sin(y/H*3.14));c.fillRect(rnd()*W|0,y,z,1)}});
 const sk=new THREE.Mesh(new THREE.SphereGeometry(45,24,16),new THREE.MeshBasicMaterial({map:sky,side:THREE.BackSide,fog:false}));sk.position.y=1;g.add(sk);
 const C=new THREE.Color();let dim=0;
 return{g,setDim:v=>{dim=v;hemi.intensity=2.1-1.3*v;sun.intensity=2.1-1.5*v;sk.material.color.setScalar(1-.6*v)},update(t){TO.forEach(([x,z],i)=>{for(let k=0;k<9;k++){const p=(t*1.3+k*.37+i)%1,a=k*2.4+i;o.position.set(x+Math.cos(a)*.1*(1-p),1.35+p*.62,z+Math.sin(a)*.1*(1-p));o.rotation.set(0,a,0);o.scale.setScalar(.17*(1-p)+.02);o.updateMatrix();fm.setMatrixAt(i*9+k,o.matrix);fm.setColorAt(i*9+k,C.setHex(FC[p*3|0]))}});fm.instanceMatrix.needsUpdate=true;fm.instanceColor.needsUpdate=true}}}

export function perch(){const t=tex(128,128,(c,W)=>{c.fillStyle='#4a4160';c.fillRect(0,0,W,W);for(let y=0;y<4;y++)for(let x=0;x<4;x++){const v=(x*7+y*5)%18;c.fillStyle=`rgb(${98+v},${88+v},${118+v})`;c.fillRect(x*32+1,y*32+1,29,29);c.fillStyle='rgba(255,255,255,.1)';c.fillRect(x*32+1,y*32+1,29,2)}c.strokeStyle='#c9973c';c.lineWidth=5;c.strokeRect(5,5,W-10,W-10)}),s=new THREE.MeshLambertMaterial({color:0x5c5274}),d=new THREE.Mesh(new THREE.BoxGeometry(1.7,5,1.25),[s,s,new THREE.MeshLambertMaterial({map:t}),s,s,s]);d.position.set(0,-2.5,.08);return d}
