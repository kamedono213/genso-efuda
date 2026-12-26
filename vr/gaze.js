// 見つめるカーソル。顔の向き(画面の真ん中)で決める。起きるのは「見る」ことだけ
import * as THREE from './lib/three.module.js';
import{set}from'./prefs.js';
export const DWELL=[.6,1,1.6],WAIT=.3;
export function gaze(){const g=new THREE.Group(),M=(c,o)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthTest:false,depthWrite:false,fog:false,side:THREE.DoubleSide});
 const dot=new THREE.Mesh(new THREE.CircleGeometry(.0032,14),M(0xffffff,.45)),bg=new THREE.Mesh(new THREE.RingGeometry(.026,.036,48),M(0x1a1028,.55)),rg=new THREE.RingGeometry(.025,.037,48,1,Math.PI/2,-Math.PI*2),ring=new THREE.Mesh(rg,M(0xffd46a,1));g.add(dot,bg,ring);for(const m of[dot,bg,ring])m.renderOrder=30;
 const all=rg.index.count;let k=0,wait=0,tgt=null,lock=null,away=0,spd=0;const P=new THREE.Vector3(),Q=new THREE.Quaternion(),pq=new THREE.Quaternion(),D=new THREE.Vector3();let first=true;
 return{g,get k(){return k},get lock(){return lock},reset(){k=wait=0;tgt=null},
  // cam=頭 ok=今、見てよい時か find(元,向き)→{q:物,d:遠さ}
  update(cam,dt,ok,find,fire){g.visible=!!set.gaze;if(!set.gaze){k=0;return}cam.getWorldPosition(P);cam.getWorldQuaternion(Q);if(first){pq.copy(Q);first=false}const w=pq.angleTo(Q)/dt*57.3;pq.copy(Q);spd+=(w-spd)*Math.min(1,dt*12);D.set(0,0,-1).applyQuaternion(Q);
   const hit=ok?find(P,D):null,q=hit?.q||null,d=Math.max(.5,Math.min(6,hit?.d||2.2));g.position.copy(P).addScaledVector(D,d);g.quaternion.copy(Q);g.scale.setScalar(d);
   if(lock){if(q===lock||!ok)away=0;else if((away+=dt)>.35)lock=null}
   if(!ok){k=wait=0;tgt=null}
   else if(q&&q!==lock){if(q!==tgt){if(k<=0){tgt=q;wait=0}else k-=dt*3}else if(spd<40){wait+=dt;if(wait>WAIT)k+=dt/DWELL[set.gt]}else if(spd>75)k-=dt*2}
   else{k-=dt*3;if(k<=0){tgt=null;wait=0}}
   k=Math.max(0,k);if(k>=1){k=0;wait=0;lock=q;away=0;tgt=null;fire(q)}
   const e=1-Math.pow(1-k,2);ring.visible=bg.visible=k>0;rg.setDrawRange(0,Math.round(e*48)*(all/48));ring.scale.setScalar(1+.25*(1-e));bg.scale.copy(ring.scale);dot.material.opacity=ok?(q?.75:.4):.18}}}
