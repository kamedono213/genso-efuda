// 右手のAを0.5秒おし続けると決まる(光の輪がたまる)。対戦の「ターン終了」と、店・家から出る時で同じ物を使う
import * as THREE from './lib/three.module.js';
export function holdA(app){let k=0,lock=true;/* 前の画面から押したままのAは、はなすまで数えない */
 const rings=app.hands.map(h=>{const g=new THREE.RingGeometry(.066,.094,48,1,Math.PI/2,-Math.PI*2),m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xffd46a,side:THREE.DoubleSide,transparent:true,depthTest:false,fog:false}));m.renderOrder=25;m.visible=false;m.position.z=-.05;h.ray.add(m);return m});
 return{get k(){return k},
  // free=今、数えてよいか。だめな時に押したAは、はなすまで数えない
  update(dt,free,done){const R=app.hands.find(h=>h.on&&h.src?.handedness==='right'),a=!!R?.a;if(!a)lock=false;else if(!free)lock=true;k=a&&!lock?k+dt*2:Math.max(0,k-dt*8);
   rings.forEach((m,i)=>{m.visible=app.hands[i]===R&&k>.04;m.geometry.setDrawRange(0,Math.round(Math.min(1,k)*48)*6)});if(k>.04&&a&&!lock)app.buzz(R,.15+.4*k,20);
   if(k>=1){k=0;lock=true;for(const m of rings)m.visible=false;app.buzz(R,1,120);done()}},
  free(){for(const m of rings){m.removeFromParent();m.geometry.dispose();m.material.dispose()}}}}
