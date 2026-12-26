// 部屋の中の動き方。光でさして押した所へ、一瞬で移る(ワープ)だけ。左スティックでは動かない。右スティックの左右は向きをかえる(30度ずつ)。
// 右手のAを長くおすと、輪がたまって外へ出る。店と家で同じ物を使う
import * as THREE from './lib/three.module.js';
import{V}from'./build.js';
import{holdA}from'./hold.js';
const YA=V(0,1,0);
/* R=部屋の半分の広さ H=高さ COL=ぶつかる所 [x0,x1,z0,z1,高さ,(さした所,今いる所,向き)=>着く所の候補]。HC,HQ=頭の場所と向き(毎コマ書きこむ) */
export function walker(app,W,{R,H,COL,HC,HQ,tw,wait,se,at,out:goOut=()=>app.leave()}){const{scene,hands}=app,e0=new THREE.Euler(),q0=new THREE.Quaternion(),q1=new THREE.Quaternion(),NO=V();
 let[px,pz,yaw]=at,sn=0,warping=false,mh=1,gone=false;const applyW=()=>{W.rotation.y=-yaw;W.position.set(-px,0,-pz).applyAxisAngle(YA,-yaw)};applyW();
 const free=(x,z)=>Math.abs(x)<R-.35&&z>-R+.35&&z<R-.45&&!COL.some(([a,b,c,d])=>x>a-.22&&x<b+.22&&z>c-.22&&z<d+.22);
 // 暗くなっている間に移るので、景色が流れない
 const FADE=new THREE.Mesh(new THREE.SphereGeometry(.35,16,12),new THREE.MeshBasicMaterial({color:0x05030a,side:THREE.BackSide,transparent:true,opacity:0,depthTest:false,depthWrite:false,fog:false}));FADE.renderOrder=999;FADE.visible=false;scene.add(FADE);
 const MK=new THREE.Group(),mk0=(g,o)=>{const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x7affd0,transparent:true,opacity:o,depthWrite:false,fog:false}));MK.add(m);return m},mkR=mk0(new THREE.RingGeometry(.25,.33,40).rotateX(-Math.PI/2),.95),mkA=mk0(new THREE.ConeGeometry(.09,.2,4).rotateX(Math.PI),.9);mk0(new THREE.CircleGeometry(.25,32).rotateX(-Math.PI/2),.25);
 /* 着いた時に向く方 */const mkY=mk0(new THREE.CircleGeometry(.16,3).rotateX(-Math.PI/2).rotateY(Math.PI/2).scale(1.2,1,.7).translate(0,.005,-.46),.95);MK.visible=false;W.add(MK);
 const at0=()=>W.worldToLocal(HC.clone());
 // さした先 → 着く所 {x,z,y?=着いた時に向く角度}。床は、さしたその場所。棚や台は、その前。行けない所(かべなど)は null
 const spot=c=>{for(const y of[0,-.12,-.24,-.36])for(const p of c){const q={x:p.x-Math.sin(p.y)*-y,z:p.z-Math.cos(p.y)*-y,y:p.y};if(free(q.x,q.z))return q}return null};
 const reach=(o,d,obj=false,it=null)=>{const h=at0();let g=null;if(it){const b=COL.find(([a,b,c,e])=>it.x>a&&it.x<b&&it.z>c&&it.z<e);g=b&&spot(b[5](it,h,NO))}else for(let s=0;s<16;s+=.04){const x=o.x+d.x*s,z=o.z+d.z*s,y=o.y+d.y*s;const b=COL.find(([a,b,c,e,t])=>x>a&&x<b&&z>c&&z<e&&y<t);if(b){g=spot(b[5]({x,z},h,d));break}if(Math.abs(x)>R||Math.abs(z)>R||y>H)break;if(y<=0){if(obj)break;if(free(x,z))g={x,z};else for(const r of[.12,.24,.34]){for(let a=0;a<8&&!g;a++){const u=x+Math.cos(a*.785)*r,w=z+Math.sin(a*.785)*r;if(free(u,w))g={x:u,z:w}}if(g)break}break}}
  return g&&Math.hypot(g.x-h.x,g.z-h.z)>.35?g:null};
 const warp=async g=>{if(warping)return;warping=true;se('gate');for(const h of hands)app.buzz(h,.2,25);FADE.visible=true;await tw(110,k=>FADE.material.opacity=k);if(g.y!==undefined)yaw=g.y-e0.setFromQuaternion(HQ,'YXZ').y;const p=V(HC.x,0,HC.z).applyAxisAngle(YA,yaw);px=g.x-p.x;pz=g.z-p.z;applyW();W.updateMatrixWorld(true);g.done?.();await wait(50);await tw(170,k=>FADE.material.opacity=1-k);FADE.visible=false;warping=false};
 const LP=holdA(app),leave=()=>{if(gone)return;gone=warping=true;se('gate');FADE.visible=true;void tw(110,k=>FADE.material.opacity=k).then(goOut)};
 return{at0,free,warp,leave,get px(){return px},get pz(){return pz},get yaw(){return yaw},get mh(){return mh},get k(){return LP.k},get warping(){return warping},mark:()=>MK.visible&&MK.position.toArray(),
  set:(x,z,y=0)=>{px=x;pz=z;yaw=y;applyW();W.updateMatrixWorld(true)},
  turn(){const Rh=hands.find(h=>h.src?.handedness==='right'),h=at0(),r=Rh?.x||0;if(Math.abs(r)>.7&&!sn){sn=1;yaw-=Math.sign(r)*Math.PI/6;const p=V(HC.x,0,HC.z).applyAxisAngle(YA,yaw);px=h.x-p.x;pz=h.z-p.z}else if(Math.abs(r)<.35)sn=0;applyW();W.updateMatrixWorld(true)},
  hold:(dt,ok)=>LP.update(dt,ok&&!warping,leave),
  frame(t){this.t=t;FADE.position.copy(HC);MK.visible=false;/* 印は、さいごに使った手の先にだけ出す */for(const h of hands)if(h.down||h.gd)mh=h.i},
  go(h,pl,obj,it){if(warping||h.i!==mh)return null;const t=this.t,g=reach(pl,V(0,0,-1).applyQuaternion(h.ray.getWorldQuaternion(q0)).applyQuaternion(q1.copy(W.quaternion).invert()),obj,it);if(!g)return null;MK.visible=true;MK.position.set(g.x,.03,g.z);MK.rotation.y=g.y||0;mkY.visible=g.y!==undefined;mkR.scale.setScalar(1+.08*Math.sin(t*6));mkA.position.y=.34+.05*Math.sin(t*5);mkA.rotation.y=t*2;if(h.down)warp(g);return g},
  stop(){LP.free();scene.remove(FADE);FADE.geometry.dispose();FADE.material.dispose()}}}
