// ドット絵を、厚みのある立体(点=小さな箱)にする。ふちはうすく、体の真ん中ほどふくらむ
import * as THREE from './lib/three.module.js';
const imgs={},geos={};
export const img=src=>imgs[src]??=new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});
export const got={};// 読みおわった絵(すぐ使う)
export const load=async src=>{got[src]=await img(src);return got[src]};
export const hrFile=c=>`images/${c.hr===1?'haryu-dot':c.hr}.png`;
export const artOf=c=>c.hr?[hrFile(c)]:[SHEET[c.sh||0][0]];
// カードの絵を、キャンバスに出す
export function drawArt(ctx,c,x,y,w,h){ctx.imageSmoothingEnabled=false;if(c.hr){const i=got[hrFile(c)];if(i)ctx.drawImage(i,0,0,i.height,i.height,x,y,w,h);return}const[f]=SHEET[c.sh||0],i=got[f];if(i)ctx.drawImage(i,c.sp%16*96,(c.sp/16|0)*96,96,96,x,y,w,h)}
function pixels(c,fr){const n=c.hr?got[hrFile(c)].height:96,cv=document.createElement('canvas');cv.width=cv.height=n;const x=cv.getContext('2d',{willReadFrequently:true});x.imageSmoothingEnabled=false;
 if(c.hr)x.drawImage(got[hrFile(c)],fr*n,0,n,n,0,0,n,n);else drawArt(x,c,0,0,96,96);const d=x.getImageData(0,0,n,n).data;
 let u=n===160?1:2;if(!c.hr){u=3;out:for(let a=0;a<96;a++)for(let b=0;b<96;b++){const p=(a*96+b)*4,q=((a-a%3)*96+(b-b%3))*4;for(let k=0;k<4;k++)if(d[p+k]!==d[q+k]&&(d[p+3]||d[q+3])){u=2;break out}}}
 const N=n/u,P=new Array(N*N).fill(null);for(let a=0;a<N;a++)for(let b=0;b<N;b++){const p=((a*u+(u>>1))*n+b*u+(u>>1))*4;if(d[p+3]>110)P[a*N+b]=[d[p],d[p+1],d[p+2]]}return{N,P}}
const lin=v=>{v/=255;return v<.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)};
// thin=ふくらませない(翼など)
export function voxGeo(c,fr=0,thin=0){const key=(c.hr||(c.sh||0)+'/'+c.sp)+':'+fr;if(geos[key])return geos[key];const{N,P}=pixels(c,fr),at=(x,y)=>x<0||y<0||x>=N||y>=N?null:P[y*N+x];
 // ふちからの遠さ
 const R=N>100?2:1,D=new Int8Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(at(x,y)){let r=1;for(;r<7*R;r++){let ok=true;for(let k=-r;k<=r&&ok;k++)if(!at(x+k,y-(r-Math.abs(k)))||!at(x+k,y+(r-Math.abs(k))))ok=false;if(!ok)break}D[y*N+x]=r}
 const H=(x,y)=>at(x,y)?(thin?.9:Math.round(Math.sqrt(D[y*N+x]/R)*N/24*2/R)/2*R+.4):0;
 // 厚みの面: ふちの黒い線は、すぐ内側の体の色にする(横から見ても黒い板にならない)
 const lum=p=>p[0]*.3+p[1]*.59+p[2]*.11,side=(x,y,p)=>{if(lum(p)>62)return p;let b=null;for(let r=1;r<4&&!b;r++)for(let a=-r;a<=r;a++)for(let c=-r;c<=r;c++){const q=at(x+a,y+c);if(q&&lum(q)>62&&(!b||lum(q)<lum(b)))b=q}return b?b.map(v=>v*.8):p};
 const pos=[],nor=[],col=[],idx=[];const quad=(a,b,c2,d,n,k)=>{const i=pos.length/3;pos.push(...a,...b,...c2,...d);for(let j=0;j<4;j++){nor.push(...n);col.push(...k)}idx.push(i,i+1,i+2,i,i+2,i+3)};
 let lo=N,hi=0,l=N,r=0;for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(at(x,y)){lo=Math.min(lo,y);hi=Math.max(hi,y);l=Math.min(l,x);r=Math.max(r,x)}
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const p=at(x,y);if(!p)continue;const k=p.map(lin),h=H(x,y),X=x-N/2,Y=N-y-1,e=side(x,y,p).map(lin);
  // 表と裏は、よこに同じ色・同じ厚みがつづく所を1枚にまとめる(軽くする)
  const same=q=>{const o=at(q,y);return o&&o[0]===p[0]&&o[1]===p[1]&&o[2]===p[2]&&H(q,y)===h};if(!same(x-1)){let e=x+1;while(same(e))e++;const Z=e-N/2;quad([X,Y,h],[Z,Y,h],[Z,Y+1,h],[X,Y+1,h],[0,0,1],k);quad([Z,Y,-h],[X,Y,-h],[X,Y+1,-h],[Z,Y+1,-h],[0,0,-1],k)}
  for(const[dx,dy,n]of[[1,0,[1,0,0]],[-1,0,[-1,0,0]],[0,-1,[0,1,0]],[0,1,[0,-1,0]]]){const g=H(x+dx,y+dy);if(g>=h)continue;for(const s of g?[[g,h],[-h,-g]]:[[-h,h]]){const[a,b]=s;
   if(dx===1)quad([X+1,Y,b],[X+1,Y,a],[X+1,Y+1,a],[X+1,Y+1,b],n,e);else if(dx===-1)quad([X,Y,a],[X,Y,b],[X,Y+1,b],[X,Y+1,a],n,e);else if(dy===-1)quad([X,Y+1,b],[X+1,Y+1,b],[X+1,Y+1,a],[X,Y+1,a],n,e);else quad([X,Y,a],[X+1,Y,a],[X+1,Y,b],[X,Y,b],n,e)}}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.scale(1/N,1/N,1/N);
 g.userData={lo:(N-1-hi)/N,hi:(N-lo)/N,l:l/N-.5,r:(r+1)/N-.5,empty:!pos.length,pal:P.filter(Boolean)};return geos[key]=g}
const SIZE=c=>c.god?7:c.s>1||c.ex||c.hr?(c.s>1||c.ex?1.95:1.7):c.s?1.35:.92;
// 1体の立体。body(息)・wing(はばたき)・glow(光)
export function monster(c){const g=new THREE.Group(),S=SIZE(c),rig=new THREE.Group();g.add(rig);const mat=new THREE.MeshLambertMaterial({vertexColors:true}),parts=[];
 const base=voxGeo(c,0),foot=base.userData.lo;const add=(geo,m=mat)=>{if(geo.userData.empty)return null;const q=new THREE.Mesh(geo,m);q.position.y=-foot;rig.add(q);parts.push(q);return q};
 if(c.hr){g.userData.wing=add(voxGeo(c,1,1));g.userData.tail=add(voxGeo(c,2));add(voxGeo(c,3));const gm=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.6});const q=add(voxGeo(c,4,1),gm);if(q){q.scale.z=5.2;q.material.depthWrite=false}g.userData.glow=gm}else add(base);
 rig.scale.setScalar(S);Object.assign(g.userData,{rig,mat,S,h:(base.userData.hi-foot)*S,w:(base.userData.r-base.userData.l)*S,pal:base.userData.pal,parts});return g}
