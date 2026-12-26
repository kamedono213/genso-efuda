// VRだけの設定(本体のセーブとは別の名前。本体の記録にはさわらない)
// 版2(v56)から: 見つめるは はじめ切。見る場所は段でなく view={e:目の高さ,d:盤の真ん中までの遠さ,x:横,az:まわる角度}。pos=板の置き場所
const K='mrvr_set',NO=2,D={no:NO,view:null,hand:null,pos:{},gaze:0,gt:1,mic:0,/* 対戦で見る場所の動き 1=少しずつカクッと */step:0};
export const set={...D,pos:{}};try{const o=JSON.parse(localStorage.getItem(K)||'{}');if((o.no||1)<2){delete o.gaze;for(const k of['el','di','az'])delete o[k]}delete o.warp;/* 左スティックで横へずらした分は、もう直せないので真ん中へ */if(o.view)o.view.x=0;Object.assign(set,o,{no:NO})}catch{}
set.gt=Math.min(2,Math.max(0,set.gt|0));if(!set.pos||typeof set.pos!=='object')set.pos={};
export const HAND={az:-60,y:1.04,r:.95};
export const keep=()=>{try{localStorage.setItem(K,JSON.stringify(set))}catch{}};
// はじめに見る場所。自分のモンスターの列が約30度、魔法・罠の列が約36度下
export const VIEW={e:2.6,d:5.6,x:0,az:0};
const lim=(v,a,b)=>Math.min(b,Math.max(a,+v||0)),RAD=Math.PI/180;
// 行ける所: 見下ろす角度14〜56度。盤の上には乗らない(CZ=盤の真ん中の z)
export function clampView(v,CZ=-3.75){const o={e:lim(v.e,1.4,5),d:lim(v.d,3,7.4),x:lim(v.x,-3,3),az:lim(v.az,-60,60)},c=Math.cos(o.az*RAD),s=Math.sin(o.az*RAD);
 for(let i=0;i<80;i++){const x=c*o.x+s*o.d,z=CZ-s*o.x+c*o.d;if(Math.abs(x)<3.1&&z<-.75&&z>-6.8)o.d+=.05;else break}
 o.e=lim(o.e,Math.tan(14*RAD)*o.d,Math.tan(56*RAD)*o.d);return o}
export const view=()=>clampView(set.view||VIEW);
// 板の置ける所
export const clampPos=(n,p)=>({az:lim(p.az,-110,110),y:lim(p.y,.5,2.4),r:lim(p.r,.5,n==='msg'?3.2:1.7)});
// 手札の置ける所(近すぎず、遠すぎず、盤のじゃまになりすぎない範囲)
export const clampHand=h=>({az:Math.max(-100,Math.min(100,h.az)),y:Math.max(.55,Math.min(1.75,h.y)),r:Math.max(.5,Math.min(1.35,h.r))});
