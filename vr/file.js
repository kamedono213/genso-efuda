// カードファイル。見開きのページを手でめくる。カードはポケットから抜いて、見て、裏返して、はなせば元のポケットへもどる(数は変わらない。見るだけ)
import * as THREE from './lib/three.module.js';
import{V,cl,ease,cvs,C3}from'./build.js';
import{Panel,text,rr}from'./ui.js';
import{load,artOf,drawArt}from'./vox.js';
import{paint,slab,cardInfo}from'./battle.js';
import{getSave,idsOf,PACK_SERIES}from'./data.js';
const PW=.345,PH=.46,CX=c=>.018+c*.1,CY=r=>.014+r*.149,CW=.094,CH=CW*1.453,PX=1900,NX=14;// ページの大きさ。外がわの細い所は、めくるつまみ
export function binder(app,W,{set,eye,yaw,tw,wait,se,done}){const G=new THREE.Group(),col=PACK_SERIES[set-1].show.color,ids=idsOf(set),N=Math.ceil(ids.length/9),pages=[];let ready=false,dead=false,k=0,out0=null,turn=null,hv=null,closing=false,oN=0;
 G.position.set(eye.x-Math.sin(yaw)*.52,eye.y-.3,eye.z-Math.cos(yaw)*.52);G.rotation.set(-.62,yaw,0,'YXZ');W.add(G);
 const cover=new THREE.Mesh(new THREE.BoxGeometry(PW*2+.05,PH+.03,.012),new THREE.MeshLambertMaterial({color:C3(col[1])}));cover.position.z=-.012;const spine=new THREE.Mesh(new THREE.BoxGeometry(.03,PH+.03,.012),new THREE.MeshLambertMaterial({color:C3(col[2])}));spine.position.z=-.0105;G.add(cover,spine);
 const own=id=>(getSave().collection[id]||0)-(out0===id?1:0);
 // 1ページの絵。左のページ(even)はつまみが左、右のページは右
 const at=(p,i)=>{const c=i%3,r=i/3|0,x=(p%2?CX(c):PW-CX(2-c)-CW)*PX,y=CY(r)*PX;return[x,y,CW*PX,CH*PX]};
 const paintPage=(p,x)=>{const w=PW*PX,h=PH*PX;x.fillStyle='#e9e3f2';x.fillRect(0,0,w,h);const g=x.createLinearGradient(p%2?0:w,0,p%2?w*.12:w*.88,0);g.addColorStop(0,'rgba(40,24,70,.35)');g.addColorStop(1,'rgba(40,24,70,0)');x.fillStyle=g;x.fillRect(0,0,w,h);if(p>=N){x.fillStyle='rgba(60,40,90,.10)';x.fillRect(0,0,w,h);return}
  const ex=p%2?w-34:0;if(p%2?p<N-1:p>1){x.fillStyle=col[1];x.fillRect(ex,h*.36,34,h*.28);x.fillStyle='#fff';x.beginPath();const m=ex+17,d=p%2?8:-8;x.moveTo(m-d,h/2-18);x.lineTo(m+d,h/2);x.lineTo(m-d,h/2+18);x.fill()}
  for(let i=0;i<9;i++){const id=ids[p*9+i],[X,Y,cw,ch]=at(p,i);if(!id)continue;const n=own(id),c=BY[id];rr(x,X-4,Y-4,cw+8,ch+8,8);x.fillStyle='rgba(70,50,110,.16)';x.fill();
   if(n>0){for(let j=Math.min(2,n-1);j>0;j--){rr(x,X+j*4,Y+j*4,cw,ch,8);x.fillStyle=j%2?'#8d7440':'#b89a5c';x.fill()}x.save();x.translate(X,Y);x.scale(cw/256,ch/372);paint(x,c,256,372);x.restore();if(n>1){const t='×'+n;x.font='800 32px sans-serif';const q=Math.max(52,x.measureText(t).width+20);rr(x,X+cw-q+6,Y+28,q,42,14);x.fillStyle='#1a1028';x.fill();x.lineWidth=3;x.strokeStyle='#ffd46a';x.stroke();text(x,t,X+cw-q/2+6,Y+31,{size:32,align:'center',ruby:false,color:'#ffe9a8'})}}
   else if(out0===id){rr(x,X,Y,cw,ch,8);x.fillStyle='rgba(120,90,190,.18)';x.fill();x.setLineDash([10,8]);x.lineWidth=4;x.strokeStyle='#8a6ad0';x.stroke();x.setLineDash([])}
   else{rr(x,X,Y,cw,ch,8);x.fillStyle='#b9b1cc';x.fill();x.save();x.globalAlpha=.55;x.drawImage(shade(c),X+12,Y+34,cw-24,cw-24);x.restore()}
   // ビニールのつや
   x.save();rr(x,X,Y,cw,ch,8);x.clip();x.fillStyle='rgba(255,255,255,.13)';x.beginPath();x.moveTo(X,Y);x.lineTo(X+cw*.45,Y);x.lineTo(X,Y+ch*.5);x.fill();x.restore()}};
 const shades={},shade=c=>shades[c.id]??=(()=>{const q=document.createElement('canvas');q.width=q.height=96;const x=q.getContext('2d');drawArt(x,c,0,0,96,96);x.globalCompositeOperation='source-in';x.fillStyle='#3a3050';x.fillRect(0,0,96,96);return q})();
 const page=p=>pages[p]??=(()=>{const c=document.createElement('canvas');c.width=PW*PX;c.height=PH*PX;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;paintPage(p,c.getContext('2d'));return{t,c}})(),redo=id=>{const p=ids.indexOf(id)/9|0,q=pages[p];if(q){paintPage(p,q.c.getContext('2d'));q.t.needsUpdate=true}};
 const M=()=>new THREE.MeshBasicMaterial({side:THREE.FrontSide,fog:false}),flat=new THREE.PlaneGeometry(PW,PH),L=new THREE.Mesh(flat,M()),R=new THREE.Mesh(flat,M());L.position.set(-PW/2,0,0);R.position.set(PW/2,0,0);G.add(L,R);
 // めくれているページ(おもてと、うら)
 const mkS=()=>new THREE.PlaneGeometry(PW,PH,NX,1),SF=new THREE.Mesh(mkS(),M()),SB=new THREE.Mesh(mkS(),M());SB.geometry.setIndex([...SB.geometry.index.array].reverse());{const u=SB.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,1-u.getX(i))}SF.visible=SB.visible=false;SF.frustumCulled=SB.frustumCulled=false;G.add(SF,SB);
 const bend=th=>{let x=0,z=0;const b=Math.sin(th)*.9;for(let i=0;i<=NX;i++){for(const[m,o]of[[SF,.0012],[SB,-.0012]]){const p=m.geometry.attributes.position,a=th+(.5-i/NX)*b;for(const j of[0,1])p.setXYZ(i+j*(NX+1),x-Math.sin(a)*o,j?-PH/2:PH/2,z+.002+Math.cos(a)*o)}const a=th+(.5-(i+.5)/NX)*b;x+=Math.cos(a)*PW/NX;z+=Math.max(0,Math.sin(a))*PW/NX}SF.geometry.attributes.position.needsUpdate=SB.geometry.attributes.position.needsUpdate=true};
 const show=()=>{L.material.map=page(k*2).t;R.material.map=page(k*2+1).t;L.material.needsUpdate=R.material.needsUpdate=true};
 const BAR=new Panel('file',.7,.1,1100);BAR.mesh.position.set(0,-PH/2-.075,.02);G.add(BAR.mesh);const last=()=>Math.ceil(N/2)-1,dB=()=>BAR.draw((c,w,h,p)=>{rr(c,2,2,w-4,h-4,20);c.fillStyle='rgba(30,24,46,.95)';c.fill();const n=ids.filter(i=>getSave().collection[i]).length;if(k>0)p.button('pp',8,8,110,h-16,'◀',{size:44});if(k<last())p.button('pn',w-118,8,110,h-16,'▶',{size:44});text(c,'第'+set+'弾',138,8,{size:30,color:col[0]});text(c,n+'／'+ids.length,376,24,{size:36,align:'center',ruby:false,color:n===ids.length?'#ffd84a':'#fff'});p.button('x',w-306,8,176,h-16,'しまう',{size:32})});
 const INF=new Panel('finfo',.62,.37,860);INF.mesh.visible=false;INF.mesh.renderOrder=6;app.scene.add(INF.mesh);
 G.scale.setScalar(.001);void(async()=>{await Promise.all(ids.flatMap(i=>artOf(BY[i])).map(load));if(dead)return;show();dB();ready=true;se('flip');await tw(260,q=>G.scale.setScalar(ease(q)+.001));for(let p=0;p<N+N%2;p++){if(dead)return;page(p);await wait(15)}})();
 // d=1 次へ / -1 前へ。th: 0=右にねている π=左にねている
 const begin=(d,h=null)=>{if(turn||!ready||(d>0?k>=last():k<=0))return false;const a=d>0?k:k-1;turn={d,a,h,th:d>0?0:Math.PI,x0:null,t:0,mv:0};SF.material.map=page(a*2+1).t;SB.material.map=page(a*2+2).t;L.material.map=page(a*2).t;R.material.map=page(a*2+3).t;for(const m of[SF,SB,L,R])m.material.needsUpdate=true;SF.visible=SB.visible=true;bend(turn.th);se('flip');return true};
 const settle=async go=>{const T=turn;T.h=null;T.auto=1;const a=T.th,b=(go?T.d>0:T.d<0)?Math.PI:0;await tw(140+Math.abs(b-a)*90,q=>{T.th=a+(b-a)*ease(q);bend(T.th)});if(dead)return;k=T.a+(b?1:0);turn=null;SF.visible=SB.visible=false;show();dB();se('tap')};
 const close=()=>{if(closing)return;closing=true;se('flip');void tw(200,q=>G.scale.setScalar(1-ease(q)+.001)).then(()=>done())};
 const HX=[null,null],inv=new THREE.Matrix4(),o=V(),d=V(),q0=new THREE.Quaternion(),TL=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.38,0,0)),FL=new THREE.Quaternion(),YA=V(0,1,0),P0=V(),P1=V();
 // 光とファイルの面が交わる所(ファイルから見た場所)
 const hitAt=h=>{h.ray.getWorldPosition(o);d.set(0,0,-1).applyQuaternion(h.ray.getWorldQuaternion(q0));inv.copy(G.matrixWorld).invert();o.applyMatrix4(inv);d.transformDirection(inv);if(d.z>=-.02)return null;const s=-(o.z-.004)/d.z;return s<0||s>4?null:{x:o.x+d.x*s,y:o.y+d.y*s,s}};
 const cardAt=p=>{const L=p.x<0,pg=k*2+(L?0:1),x=((L?p.x+PW:p.x))*PX,y=(PH/2-p.y)*PX;for(let i=0;i<9;i++){const id=ids[pg*9+i],[X,Y,w,h]=at(pg,i);if(id&&x>=X&&x<=X+w&&y>=Y&&y<=Y+h)return{id,i,pg}}return null};
 const pocket=(pg,i)=>{const[X,Y,w,h]=at(pg,i);return V((X+w/2)/PX-(pg%2?0:PW),PH/2-(Y+h/2)/PX,.012)};
 const info=(id,m)=>{if(oN!==id){oN=id;INF.draw((x,w,h)=>{INF.bg();x.save();x.scale(.62,.62);cardInfo(x,BY[id],w/.62,h/.62);x.restore()})}m()};
 const glow=new THREE.Mesh(new THREE.PlaneGeometry(CW+.01,CH+.01),new THREE.MeshBasicMaterial({color:0xffe07a,transparent:true,opacity:.35,depthWrite:false,fog:false}));glow.visible=false;G.add(glow);
 return{G,get hold(){return HX.some(Boolean)},close,get turning(){return!!turn},
  // 返り値=この手をファイルが使った
  hand(h,dt){if(!ready||closing)return false;const X=HX[h.i];
   if(X){h.line.visible=false;h.ray.getWorldPosition(P0);h.ray.getWorldQuaternion(q0);P1.set(0,.07,-.12).applyQuaternion(q0).add(P0);X.fa+=((X.flip?Math.PI:0)-X.fa)*Math.min(1,dt*12);X.k=Math.min(1,X.k+dt*5);const e=ease(X.k);X.m.position.lerpVectors(X.p0,P1,e);X.m.quaternion.slerpQuaternions(X.r0,q0.multiply(TL).multiply(FL.setFromAxisAngle(YA,X.fa)),e);if(h.ad||h.back){X.flip=!X.flip;se('flip');app.buzz(h,.25,20)}
    if(X.k>.7&&!X.flip)info(X.id,()=>{INF.mesh.visible=true;const c=app.headCam().getWorldPosition(P0);INF.mesh.position.copy(G.localToWorld(P1.set(0,PH/2+.21,.1)));INF.mesh.lookAt(c)});else INF.mesh.visible=false;
    if(X.btn==='g'?h.gu:h.up){HX[h.i]=null;INF.mesh.visible=false;W.attach(X.m);const a=X.m.position.clone(),r=X.m.quaternion.clone(),same=()=>k===(X.pg>>1)&&!turn;const b=W.worldToLocal(G.localToWorld(same()?pocket(X.pg,X.i):V(0,0,.02))),rq=W.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(G.getWorldQuaternion(new THREE.Quaternion()));void tw(220,q=>{const e=ease(q);X.m.position.lerpVectors(a,b,e);X.m.quaternion.slerpQuaternions(r,rq,e)}).then(()=>{X.m.removeFromParent();if(out0===X.id){out0=null;if(!dead)redo(X.id)}se('set')})}return true}
   if(turn&&turn.h===h){const p=hitAt(h);turn.t+=dt;if(p){turn.x0??=p.x;turn.mv=Math.max(turn.mv,Math.abs(p.x-turn.x0));const th=Math.acos(cl(p.x/(PW*.94),-1,1));turn.th+=(th-turn.th)*Math.min(1,dt*18);bend(turn.th);h.dot.visible=true;h.dot.position.copy(G.localToWorld(P0.set(p.x,p.y,.01)));h.line.scale.z=p.s}if(turn.btn==='g'?h.gu:h.up){const T=turn;void settle(T.mv<.03&&T.t<.6||(T.d>0?T.th>Math.PI*.42:T.th<Math.PI*.58))}return true}
   const p=hitAt(h);if(!p)return false;
   if(p.y<-PH/2-.02&&p.y>-PH/2-.13&&Math.abs(p.x)<.36){const x=app.ray(h).intersectObject(BAR.mesh,false)[0];if(x){h.dot.visible=true;h.dot.position.copy(x.point);h.line.scale.z=x.distance;const b=BAR.at(x.uv);if(b){hv=b.id;if(h.down||h.gd){se('tap');app.buzz(h,.3,25);if(b.id==='x')close();else if(begin(b.id==='pn'?1:-1))void settle(true)}}return true}}
   if(Math.abs(p.x)>PW+.02||Math.abs(p.y)>PH/2+.015)return false;h.dot.visible=true;h.dot.position.copy(G.localToWorld(P0.set(p.x,p.y,.01)));h.line.scale.z=p.s;const c=turn?null:cardAt(p),n=c?getSave().collection[c.id]||0:0;
   if(c&&n&&out0!==c.id){glow.visible=true;glow.position.copy(pocket(c.pg,c.i));if(h.hv!==c.id){h.hv=c.id;app.buzz(h,.12,10)}if((h.down||h.gd)&&!HX.some(Boolean)){const m=slab(CW,.0016,BY[c.id]);app.scene.add(m);const X=HX[h.i]={id:c.id,pg:c.pg,i:c.i,m,btn:h.gd?'g':'t',k:0,fa:0,flip:false,p0:G.localToWorld(pocket(c.pg,c.i)),r0:G.getWorldQuaternion(new THREE.Quaternion())};out0=c.id;redo(c.id);se('draw');app.buzz(h,.4,30);X.m.position.copy(X.p0)}}
   else{h.hv=null;if((h.down||h.gd)&&!turn&&begin(p.x>0?1:-1,h))turn.btn=h.gd?'g':'t'}
   return true},
  begin(){hv=null;glow.visible=false},end(){BAR.hover(hv)},
  st:()=>({ready,k,last:last(),turn:turn&&turn.th,hold:HX.map(x=>x&&[x.id,x.flip]),pages:N,out:out0,info:INF.mesh.visible}),
  pos:{k:id=>ids.indexOf(id)/18|0,card:id=>{const j=ids.indexOf(id);return G.localToWorld(pocket(j/9|0,j%9)).toArray()},btn:id=>BAR.btnWorld(id)?.toArray(),edge:s=>G.localToWorld(V(s*(PW-.008),0,.004)).toArray(),at:(x,y)=>G.localToWorld(V(x,y,.004)).toArray()},ids,
  stop(){dead=true;for(const X of HX)X?.m.removeFromParent();for(const p of pages)p?.t.dispose();for(const m of[L,R,SF,SB,cover,spine,glow]){m.material.dispose();m.geometry.dispose()}BAR.free();INF.free();G.removeFromParent()}}}
