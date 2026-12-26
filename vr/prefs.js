// VRだけの設定(本体のセーブとは別の名前。本体の記録にはさわらない)
const K='mrvr_set',D={el:2,az:0,di:2,hand:null,gaze:1,gt:1,mic:0};
export const set={...D};try{Object.assign(set,JSON.parse(localStorage.getItem(K)||'{}'))}catch{}
for(const[k,n]of[['el',4],['di',4],['gt',2]])set[k]=Math.min(n,Math.max(0,set[k]|0));set.az=Math.min(3,Math.max(-3,set.az|0));
export const HAND={az:-60,y:1.04,r:.95};
export const keep=()=>{try{localStorage.setItem(K,JSON.stringify(set))}catch{}};
// 見る場所の段。目の高さ・盤の真ん中までの遠さ・まわる角度
export const EL=[1.95,2.4,2.9,3.6,4.5],DI=[3.2,3.7,4.2,4.8,5.5],TURN=15;
// 手札の置ける所(近すぎず、遠すぎず、盤のじゃまになりすぎない範囲)
export const clampHand=h=>({az:Math.max(-100,Math.min(100,h.az)),y:Math.max(.55,Math.min(1.75,h.y)),r:Math.max(.5,Math.min(1.35,h.r))});
