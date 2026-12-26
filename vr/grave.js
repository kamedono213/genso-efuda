// お墓: 土・石・枯れ木・もや・青い火。枚数がふえると、石と火がふえる。小さな箱を並べて作る
import * as THREE from './lib/three.module.js';
const box=new THREE.BoxGeometry(1,1,1),mat=new THREE.MeshLambertMaterial(),glow=new THREE.MeshBasicMaterial(),fogM=()=>new THREE.MeshBasicMaterial({color:0x9fb4e8,transparent:true,opacity:.13,depthWrite:false});
export function graveyard(i){const g=new THREE.Group();let sd=11+i*5;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,N=130,im=new THREE.InstancedMesh(box,mat,N),o=new THREE.Object3D(),c=new THREE.Color();im.frustumCulled=false;g.add(im);let n=0;
 const add=(x,y,z,w,h,d,col,rz=0,ry=0)=>{o.position.set(x,y,z);o.rotation.set(0,ry,rz);o.scale.set(w,h,d);o.updateMatrix();im.setMatrixAt(n,o.matrix);im.setColorAt(n++,c.set(col).multiplyScalar(.85+rnd()*.3))};
 // 土もり(まるく、段々に)と草
 for(let k=0;k<3;k++)for(let a=0;a<8;a++){const r=.46-k*.13,t=a/8*6.283+k*.3;add(Math.cos(t)*r,.035+k*.05,Math.sin(t)*r*.86,.3-k*.03,.07,.26,k?0x4a3a3a:0x3b2f36,0,-t)}add(0,.09,0,.62,.16,.5,0x54433f);
 for(let k=0;k<12;k++){const t=rnd()*6.283,r=.5+rnd()*.08;add(Math.cos(t)*r,.08,Math.sin(t)*r*.86,.02,.07+rnd()*.05,.02,0x5b7a54,(rnd()-.5)*.6)}
 // 枯れ木
 const T=0x3c2e38;add(-.42,.3,-.24,.075,.6,.075,T,.08);add(-.45,.68,-.24,.055,.3,.055,T,.32);add(-.33,.62,-.24,.04,.28,.04,T,-.8);add(-.56,.82,-.24,.035,.2,.035,T,.9);add(-.22,.74,-.24,.03,.16,.03,T,-.3);add(-.36,.86,-.24,.028,.2,.028,T,-.35);
 // 大きな墓石(いつもある。上がまるい形)と、光るしるし
 const S=0x8d88a6;add(.06,.2,-.12,.46,.08,.2,0x6f6a88);add(.06,.45,-.12,.36,.46,.12,S);add(.06,.7,-.12,.28,.07,.12,S);add(.06,.75,-.12,.18,.05,.12,S);add(.06,.5,-.055,.05,.24,.02,0x4c4664);add(.06,.54,-.055,.16,.05,.02,0x4c4664);
 const fix=n,st=[];// ふえる墓石
 const P=[[-.24,.2],[.32,.16],[.02,.3],[-.44,.06],[.46,-.06],[.22,.38],[-.2,.42],[.42,.32],[-.4,.3],[.08,.5]];P.forEach(([x,z],k)=>{const s=n,h=.2+(k*7%4)*.025,r=(k%3-1)*.09,q=[S,0x7c7896,0x9a95b2][k%3];add(x,.1+h/2,z,.15,h,.06,q,r);add(x-r*h*.5,.12+h,z,.1,.035,.06,q,r);st.push([s,n])});
 im.count=fix;
 // 青い火
 const F=6,E=5,fm=new THREE.InstancedMesh(box,glow,F*E),FP=[[.34,.62,-.12],[-.22,.3,.02],[-.42,1,-.24],[.5,.34,.12],[-.02,.4,.34],[-.5,.36,.2]],FC=[0xe8fbff,0x7fd6ff,0x3f7dff];fm.frustumCulled=false;g.add(fm);
 const mist=[0,1].map(k=>{const m=new THREE.Mesh(new THREE.CircleGeometry(.62-k*.1,20).rotateX(-Math.PI/2),fogM());m.position.y=.17+k*.09;g.add(m);return m});
 const pick=new THREE.Mesh(new THREE.BoxGeometry(1.15,.95,1.05),new THREE.MeshBasicMaterial({visible:false}));pick.position.y=.47;pick.userData.pick={k:'grave',i};g.add(pick);
 let v=-1,fl=1,hot=0,puff=0;
 return{g,pick,set(k){if(k===v)return;if(k>v&&v>=0)puff=1;v=k;const s=k?Math.min(P.length,Math.ceil(k/2.5)):0;im.count=s?st[s-1][1]:fix;im.instanceMatrix.needsUpdate=true;fl=k?Math.min(F,1+Math.floor(k/5)):0},stones:()=>im.count,hot(b){hot=b},
  update(t,dt){puff=Math.max(0,puff-dt*1.4);for(let a=0;a<F;a++)for(let k=0;k<E;k++){const[x,y,z]=FP[a],p=(t*.8+k/E+a*.31)%1,s=a<fl?(.085*(1-p)+.012)*(1+puff+(hot?.35:0)):0;o.position.set(x+Math.sin(t*2+k*2+a)*.02,y+p*.2,z+Math.cos(t*1.7+k)*.02);o.rotation.set(0,k+t,0);o.scale.setScalar(s);o.updateMatrix();fm.setMatrixAt(a*E+k,o.matrix);fm.setColorAt(a*E+k,c.setHex(FC[p*3|0]))}fm.instanceMatrix.needsUpdate=true;fm.instanceColor.needsUpdate=true;
   mist.forEach((m,k)=>{m.rotation.y=t*(k?-.2:.15);m.position.x=Math.sin(t*.4+k*2)*.07;m.material.opacity=.1+.05*Math.sin(t*.7+k)+puff*.2})}}}
