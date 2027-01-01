// 戦いの中の数え(ミッションと実績に使う)。本体(ui.js)とVR(vr/battle.js)が、同じこの部品で数える。
// g()=いまの試合 v()=自分の番号 add(名前)=1つ足す。wrap(ui) で、見せ方の呼び出しに数えを付ける。毒だけは、画面をかき直すたびに poison() で見る
const KAZOE=(g,v,add)=>{let last=null,poi=new Map();const me=i=>i===v(),mine=m=>g().ctrl(m)?.i===v(),flag=k=>{try{localStorage[k]=1}catch{}};
 const KAN=['kuma','nushi','arumi','suiran','shippu','tenrin','taisho','kougetsu','gesshoku','seishin','watabake','gaga','enchoryu','senju','oocho','roou','kinryu','hasha','kawaryu','kotsuryu','tokeitou','sangogame','monryu','kamihami','uminoou','shihai','hajimari'];
 const C={
 say:t=>{if(t==='もう1度召喚できる'&&me(g().active))add('twice')},
 hit:i=>{if(g().P[i].lp<=0&&!me(i)&&last?.id==='kuma')add('kumafin')},
 show:(c,t)=>{if(t.startsWith('あなた')){if(/召喚/.test(t)){if(KAN.includes(c.id))add(c.id);if(c.hy)add('hyo');if(c.kh)add('kyo');if(c.sn)add('shin');if(c.sho)add('rise');if(c.dai)add('daisho');if(c.fate){add('fate');if(c.fn===3)add('omote3')}if(c.f==='森の民'){add('mori');if(g().zoku(g().P[v()],1).size>3)add('iro5')}if(c.ak)add('kak');else if(c.re)add('ren');else if(c.sq)add('syu');else if(c.s)add('big');if(c.god)add('god')}else{add(c.t==='罠'?'trap':'magic');if(c.k==='装備')add('equip');if(c.id==='encore')add('encore')}}last=c},
 fight:m=>{last=m.c},
 crack:(m,i)=>{if(!me(i))add('hibi')},
 clash:(m,t,a,b,s)=>{if(mine(m)){if(!t)add('direct');else if(s?a<b:a>b)add('destroy')}},
 tide:(m,i)=>{if(!me(i))add('tide')},
 agaru:(m,c,i)=>{if(me(i))add('agaru')},
 yomi:(c,i)=>{if(me(i)){flag('ge_yo');add('yomi')}},
 hiraku:(c,i)=>{if(me(i))add('kokugen')},
 gattai:(l,c,i)=>{if(me(i)){flag('ge_gt');add('gattai')}},
 chikara:(i,a)=>{if(me(i))add('chikara')},
 saigo:(x,c,z,i)=>{if(me(i)){flag('ge_ha');add('saigo')}},
 kaien:(c,i)=>{if(me(i)){flag('ge_ka');add('kaien')}},
 irekae:l=>{if(me(g().active))for(const m of l)if(!mine(m))add('irekae')},
 tane:i=>{if(me(i)){flag('ge_ta');add('tane')}},
 kawaru:(m,c,i)=>{if(me(i)){flag('ge_so');add('sou');const G=g();if(G.s20?.t!==G.turn)G.s20={t:G.turn,n:0};if(++G.s20.n===2)add('sou2')}},
 freeze:(m,i)=>{if(me(i))add('freeze')},
 shatter:(m,i)=>{if(me(i))add('shatter')},
 mill:i=>{if(me(i))add('nagasu')},
 voice:m=>{if(mine(m))add('koe')},
 under:(m,c,i)=>{if(me(i))add('kasane')},
 remain:(m,i)=>{if(me(i))add('nokoru')},
 peel:m=>{if(mine(m))add('hagu')}};
 return{C,reset(){last=null;poi=new Map()},
 poison(){const now=new Map();for(const p of g().P)for(const m of p.mon)if(m){now.set(m.u,!!m.poison);if(m.face&&m.poison&&!poi.get(m.u)&&!me(p.i))add('poison')}poi=now},
 wrap(ui){for(const k in C){const f=ui[k];if(f)ui[k]=function(...a){C[k](...a);return f.apply(this,a)}}return ui}}};
