// 効果の演出(12/25)。盤面の絵を描くたびに、前の盤面とくらべて「引いた・すてた・拾った・よみがえった・強くなった…」を見つけ、
// 効果のもと(G.moto)から光を飛ばして見せる。決まりの計算はしない・進行も止めない(重なって流れる)。2台対戦は両方の画面で同じ比べ方をするので、送る物は増えない
const KO=(()=>{
 let zone=null,cnt=null,hand=new Map,back=new Map,pos=new Map,jobs=new Set,fast=false,roll=new Map,fly=new Set,skip=new Set,mute=0,atk=null,lit=new Map,batch=0;
 // 時間どおりに動く用事。画面をさわると、残りをすぐ終わらせる
 const later=(ms,f)=>{if(fast||!ms)return f();const j={f,t:setTimeout(()=>{jobs.delete(j);f()},ms)};jobs.add(j)};
 const flush=()=>{if(!jobs.size)return;fast=true;const l=[...jobs];jobs.clear();for(const j of l){clearTimeout(j.t);j.f()}fast=false;for(const e of document.querySelectorAll('.ke'))e.getAnimations({subtree:true}).forEach(a=>{try{a.finish()}catch{}})};
 addEventListener('pointerdown',()=>flush(),true);
 const P=(x,y,s='')=>`translate3d(${x}px,${y}px,0) ${s}`,mk=(cls,h='',css='')=>{const e=document.createElement('div');e.className='ke '+cls;e.innerHTML=h;if(css)e.style.cssText=css;document.body.append(e);return e};
 const go=(e,k,o)=>{const a=e.animate(k,{fill:'both',...o,...(fast?{duration:1,delay:0}:{})});a.onfinish=()=>e.remove();return a};
 const bar=i=>i===V?0:1,cen=e=>{if(!e)return null;const r=e.getBoundingClientRect();return r.width?{x:r.left+r.width/2,y:r.top+r.height/2}:null};
 const at={d:i=>cen($(`#b${bar(i)} .dk`))||mid($('#b'+bar(i))),g:i=>cen($(`#b${bar(i)} .gv`))||mid($('#b'+bar(i))),
  h:(i,u)=>i===V?cen(document.querySelector(`#hand [data-hu="${u}"]`))||(hand.get(u)&&{x:hand.get(u).left+hand.get(u).width/2,y:hand.get(u).top+hand.get(u).height/2})||mid($('#hand')):cen($('#b1 .hb'))||mid($('#b1'))};
 // 効果のもとの場所と色。戦闘でたおれた時(mute)は、もとが無い
 const COL={魔法:'#5ff0cc',罠:'#ff7ab8'};
 function origin(){const s=G.moto?.();if(!s||s.n===mute)return null;const c=BY[s.c];if(!c)return null;const col=c.a?ZK[c.a][1]:COL[c.t],e=s.k==='g'?null:document.querySelector(`.row [data-u="${s.u}"],.row [data-b="${s.u}"]`);
  const p=cen(e)||(s.k==='s'?{x:innerWidth/2,y:innerHeight*.44}:s.k==='m'&&pos.get(s.u)||at.g(s.i));return{...p,i:s.i,c,col,n:s.n,u:s.u,k:s.k,e}}
 // もとのカードがうき上がって光る(同じ効果では1回だけ)
 function lift(o,force){if(!o||(!force&&o.k==='s'&&!o.e)||performance.now()-(lit.get(o.u)||-9999)<900)return;lit.set(o.u,performance.now());const e=mk('kl',`<i style="--c:${o.col}"></i>${spr(o.c)}`);go(e,[{transform:P(o.x,o.y,'scale(.9)'),opacity:0},{transform:P(o.x,o.y-16,'scale(1.22)'),opacity:1,offset:.35},{transform:P(o.x,o.y-16,'scale(1.22)'),opacity:1,offset:.7},{transform:P(o.x,o.y,'scale(1)'),opacity:0}],{duration:520,easing:'ease-out'})}
 // 光の玉が飛ぶ。着いたら f
 const BEAM=230;
 function beam(o,q,f,col){if(!o){f?.();return 0}col=col||o.col;const dx=q.x-o.x,dy=q.y-o.y,n=Math.hypot(dx,dy);if(n<30){f?.();return 0}const mx=o.x+dx*.5-dy/n*Math.min(40,n*.16),my=o.y+dy*.5+dx/n*Math.min(40,n*.16),r=Math.atan2(dy,dx);
  for(let k=0;k<4;k++){const e=mk('kb','',`--c:${col}`),z=(1.15-k*.22).toFixed(2);go(e,[{transform:P(o.x,o.y,`rotate(${r}rad) scale(${z*.5})`),opacity:.2},{transform:P(mx,my,`rotate(${r}rad) scale(${z})`),opacity:1,offset:.5},{transform:P(q.x,q.y,`rotate(${r}rad) scale(${z})`),opacity:1}],{duration:BEAM-k*6,delay:k*22,easing:'ease-in'})}
  later(BEAM,()=>f?.());return BEAM}
 // カードが1枚飛ぶ。face=表の絵(なければ裏のまま) turn=とちゅうで表に返る
 const CW=64;
 function card(i,a,b,{c=null,turn=false,gold=false,ms=430,bs=1,as=.4,arc=34,done}={}){const img=BK(i),e=mk('kc'+(gold?' gd':''),c&&!turn?'':`<div class=bk>${img}</div>`);
  if(c){const f=mini(c);f.removeAttribute('data-c');const w=document.createElement('div');w.className='fr';w.append(f);e.append(w);if(turn&&!fast){e.firstChild.animate([{transform:'scaleX(1)'},{transform:'scaleX(1)',offset:.48},{transform:'scaleX(0)',offset:.62},{transform:'scaleX(0)'}],{duration:ms,fill:'both'});w.animate([{transform:'scaleX(0)'},{transform:'scaleX(0)',offset:.62},{transform:'scaleX(1)',offset:.78},{transform:'scaleX(1)'}],{duration:ms,fill:'both'})}}
  const m={x:(a.x+b.x)/2,y:(a.y+b.y)/2-arc};go(e,[{transform:P(a.x,a.y,`scale(${as})`),opacity:.6},{transform:P(m.x,m.y,`scale(${(as+bs)/2+.18})`),opacity:1,offset:.5},{transform:P(b.x,b.y,`scale(${bs})`),opacity:1}],{duration:ms,easing:'cubic-bezier(.3,.1,.4,1)'});later(ms,()=>done?.())}
 const ring=(q,col,w=30)=>go(mk('kr','',`--c:${col};width:${w*2}px;height:${w*2}px;margin:${-w}px`),[{transform:P(q.x,q.y,'scale(.4)'),opacity:1},{transform:P(q.x,q.y,'scale(1.5)'),opacity:0}],{duration:360,easing:'ease-out'});
 // 強くなる=下から上へ矢印がのぼる / 弱くなる=暗い矢印がしずむ / 回復=緑の＋がうかぶ
 const ARROW=n=>`<svg viewBox="0 0 20 24"><path d="${n>0?'M10 1 19 12H13V23H7V12H1Z':'M10 23 1 12H7V1H13V12H19Z'}"/></svg>`;
 function arrows(q,n,w=60,cls=n>0?'u':'d'){for(let k=0;k<4;k++){const x=q.x+(k-1.5)*w*.27,h=n>0?1:-1;go(mk('ka '+cls,cls==='h'?'＋':ARROW(n)),[{transform:P(x,q.y+h*26,'scale(.6)'),opacity:0},{transform:P(x,q.y-h*4,'scale(1)'),opacity:1,offset:.45},{transform:P(x,q.y-h*34,'scale(.8)'),opacity:0}],{duration:430,delay:(k*37%4)*45,easing:'ease-out'})}}
 // 数字がくるくる増える・減る。描き直されても続く
 let rq=0;const rollStep=()=>{rq=0;const t=performance.now();for(const[u,r]of roll){const el=document.querySelector(`.row.m [data-u="${u}"] .n .on`),k=Math.max(0,Math.min(1,(t-r.t)/260));if(!el||!el.lastChild||t-r.t>700){roll.delete(u);if(el?.lastChild)el.lastChild.textContent=r.b;continue}el.lastChild.textContent=Math.round((r.a+(r.b-r.a)*k)/10)*10;if(k>=1){el.lastChild.textContent=r.b;if(!r.z)el.animate([{transform:'scale(1)'},{transform:'scale(1.5)'},{transform:'scale(1)'}],{duration:240});r.z=1;roll.delete(u)}}if(roll.size)rq=requestAnimationFrame(rollStep)};
 const rollTo=(u,a,b,ms)=>{if(fast||a===b)return;roll.set(u,{a,b,t:performance.now()+ms});if(!rq)rq=requestAnimationFrame(rollStep)};
 // 絵が割れて、かけらが墓地へ飛ぶ
 function shatter(r,html,g){SE.play('shatter');burst(r.left+r.width/2,r.top+r.height/2,'hit',r.width*1.5);if(fast)return;const X=[0,38,68,100],Y=[0,45,100];for(let k=0;k<6;k++){const x=k%3,y=k/3|0,j=(k*29%13)-6,e=mk('ks',html,`width:${r.width}px;height:${r.height}px;clip-path:polygon(${X[x]}% ${Y[y]}%,${X[x+1]+(x<2?j:0)}% ${Y[y]}%,${X[x+1]}% ${Y[y+1]}%,${X[x]+(x?j:0)}% ${Y[y+1]}%)`),sx=(x-1)*34+j,sy=(y?1:-1)*20;
   go(e,[{transform:P(r.left,r.top),opacity:1},{transform:P(r.left+sx,r.top+sy,`rotate(${j*6}deg)`),opacity:1,offset:.35},{transform:P(g.x-r.width/2,g.y-r.height/2,`rotate(${j*30}deg) scale(.12)`),opacity:.7}],{duration:520,delay:k*14,easing:'ease-in'})}}
 // ---- 1つずつの出来事 ----
 function drawn(i,u,c,o,t,top){fly.add(u);later(t,()=>{const a=at.d(i),b=at.h(i,u),end=()=>{fly.delete(u);const e=document.querySelector(`#hand [data-hu="${u}"]`);if(e){e.style.visibility='';if(!fast)e.animate([{filter:'brightness(2.2)'},{filter:'brightness(1)'}],{duration:220})}};SE.play('draw');glow(i);const w=i===V?(document.querySelector(`#hand [data-hu="${u}"]`)?.offsetWidth||70)/CW:.32;card(i,a,b,{c:i===V?c:null,turn:true,gold:!top,bs:w,as:.35,arc:i===V?96:-70,ms:i===V?480:420,done:end})})}
 function glow(i){const e=$(`#b${bar(i)} .dk`),q=cen(e);if(q){ring(q,'#ffe08a',34);if(!fast)e.animate([{filter:'brightness(1)'},{filter:'brightness(2.4)'},{filter:'brightness(1)'}],{duration:300})}}
 function salvage(i,u,c,o,t){fly.add(u);later(t,()=>{const a=at.g(i),b=at.h(i,u);SE.play('flip');ring(a,'#b48cff',22);card(i,a,b,{c,gold:true,bs:i===V?1.05:.5,as:.45,arc:i===V?50:-50,done:()=>{fly.delete(u);const e=document.querySelector(`#hand [data-hu="${u}"]`);if(e)e.style.visibility=''}})})}
 // 手札破壊: 攻撃が手札へ飛び、選ばれた1枚が割れて墓地へ / 自分ですてる: 割れずに墓地へすべる
 function lost(i,u,c,o,t){const r=hand.get(u),me=i===V,foe=o?o.i!==i:atk&&atk.i!==i,g=at.g(i);
  if(!foe){const a=me&&r?{x:r.left+r.width/2,y:r.top+r.height/2}:at.h(i,u);later(t,()=>{SE.play('flip');card(i,a,g,{c,as:me?1:.4,bs:.32,arc:me?26:-40,ms:400,done:()=>ring(g,'#9aa4b8',18)})});return}
  const w=me&&r?r.width:58,h=w*1.45,q=me&&r?{x:r.left+r.width/2,y:r.top+r.height/2-16}:{x:Math.min(innerWidth-60,Math.max(60,at.h(i,u).x)),y:at.h(i,u).y+74};const s=o||{...atk,col:'#ff5a4a'};
  later(t,()=>{lift(o);const f=mini(c);f.removeAttribute('data-c');const html=`<div class=fr>${f.outerHTML}</div>`,e=mk('kc hd',html,`width:${w}px;height:${h}px;margin:${-h/2}px ${-w/2}px`);const a=me&&r?{x:q.x,y:q.y+16}:at.h(i,u);e.animate([{transform:P(a.x,a.y,`scale(${me?1:.3})`)},{transform:P(q.x,q.y,'scale(1.08)')}],{duration:fast?1:170,fill:'both',easing:'ease-out'});SE.play('attack');
   beam(s,q,()=>{e.remove();shatter({left:q.x-w/2,top:q.y-h/2,width:w,height:h},html,g)},'#ff4a3a')})}
 // 場に出る: 墓地から=紫の光の柱 / デッキから=金の光
 function born(m,r,from,i,t){const q={x:r.left+r.width/2,y:r.top+r.height*.55},a=from==='g'?at.g(i):at.d(i),col=from==='g'?'#b07cff':'#ffe08a';later(t,()=>{ring(a,col,22);beam({x:a.x,y:a.y,col},q,()=>{SE.play(from==='g'?'moan':'set');go(mk('kp','',`--c:${col};width:${r.width}px;height:${r.height*1.5}px;margin:${-r.height*1.5}px ${-r.width/2}px 0`),[{transform:P(q.x,r.bottom,'scale(1,0)'),opacity:1},{transform:P(q.x,r.bottom,'scale(1,1)'),opacity:1,offset:.4},{transform:P(q.x,r.bottom,'scale(.2,1)'),opacity:0}],{duration:430,easing:'ease-out'})},col)})}
 return{fly,flush,skip:u=>skip.add(u),
  reset(){zone=cnt=null;hand=new Map;back=new Map;pos=new Map;lit=new Map;roll.clear();fly.clear();skip.clear();jobs.forEach(j=>clearTimeout(j.t));jobs.clear();mute=0;atk=null;document.querySelectorAll('.ke').forEach(e=>e.remove())},
  // 戦闘。ここから先のやぶれは、効果ではない
  fight(m){const e=unitEl(m);atk=e?{...mid(e),i:G.ctrl(m)?.i}:null},clash(){mute=G.moto?.()?.n||0},turn(){atk=null},
  // 文に名前が出たカードが場にいれば、そのカードを光らせる(もとの目印が無い、おき続けるカードなど)
  say(t){if(!SPD||/破壊され|攻撃力\d/.test(t))return;const l=G.P.flatMap(p=>[...p.mon,...p.back].filter(x=>x?.face).map(x=>[x,p.i])).filter(([x])=>x.c.name.length>1&&t.startsWith(x.c.name)||t.includes(`「${x.c.name}」`)||t.includes(x.c.name+'の力')||t.includes(x.c.name+'で、'));if(!l.length)return;const[x,i]=l[0],e=document.querySelector(`.row [data-u="${x.u}"],.row [data-b="${x.u}"]`),q=cen(e);if(q)lift({...q,i,c:x.c,col:x.c.a?ZK[x.c.a][1]:COL[x.c.t],u:x.u,k:'m',e},1)},
  // 描き直す前: 手札の場所をおぼえる
  before(){if(!SPD)return;hand=new Map([...document.querySelectorAll('#hand [data-hu]')].map(e=>[+e.dataset.hu,e.getBoundingClientRect()]))},
  // 描いた後: くらべて見せる。units=場のモンスター(now) old=前のモンスター gone/changed は ui.js の motion から
  after(now,old){const z=new Map,n=G.P.map(p=>{const f=l=>{const o={};for(const h of l)o[h.c.id]=(o[h.c.id]||0)+1;return o};p.hand.forEach(h=>z.set(h.u,['h',p.i,h.c]));p.deck.forEach(h=>z.set(h.u,['d',p.i,h.c]));p.grave.forEach(h=>z.set(h.u,['g',p.i,h.c]));return{g:f(p.grave),d:f(p.deck),top:p.deck.length}});
   const nb=new Map;document.querySelectorAll('.row.b [data-b]').forEach(e=>{const u=+e.dataset.b;let b=null;for(const p of G.P)for(const x of p.back)if(x&&x.u===u)b=[x,p.i];if(b)nb.set(u,{r:e.getBoundingClientRect(),h:e.innerHTML,k:e.className,c:b[0].c,i:b[1],eq:b[0].eq})});
   for(const[u,o]of now)pos.set(u,{x:o.r.left+o.r.width/2,y:o.r.top+o.r.height*.45});
   if(!zone||!SPD){zone=z;cnt=n;back=nb;SE.play('draw');return}
   const o=origin(),used=u=>o&&o.u===u||skip.has(u);let t=0,lead=0,nh=0;const L=[];
   for(const[u,[to,i,c]]of z){const f=zone.get(u);if(!f||f[0]===to&&f[1]===i){if(!f&&to==='h')nh=1;continue}if(to==='h'&&f[0]==='d')L.push(['draw',i,u,c]);else if(to==='h'&&f[0]==='g')L.push(['sal',i,u,c]);else if(to==='g'&&f[0]==='h'&&!used(u))L.push(['lost',i,u,c]);else if(to==='d'&&f[0]==='h')L.push(['put',i,u,c]);else if(to==='d'&&f[0]==='g')L.push(['bot',i,u,c])}
   if(o&&L.length&&L[0][0]!=='lost'){lift(o);const q=L[0][0]==='sal'||L[0][0]==='bot'?at.g(L[0][1]):L[0][0]==='put'?at.h(L[0][1],L[0][2]):at.d(L[0][1]);beam(o,q,()=>ring(q,o.col,22));lead=BEAM}
   if(nh)SE.play('draw');const gap=L.length>4?70:130;for(const[k,i,u,c]of L.slice(0,8)){const s=lead+t;t+=gap;if(k==='draw')drawn(i,u,c,o,s,!o);else if(k==='sal')salvage(i,u,c,o,s);else if(k==='lost')lost(i,u,c,o,s);else if(k==='put'){const r=hand.get(u),a=i===V&&r?{x:r.left+r.width/2,y:r.top+r.height/2}:at.h(i,u);later(s,()=>{SE.play('shuffle');card(i,a,at.d(i),{as:i===V?1:.4,bs:.32,ms:360,arc:20})})}else later(s,()=>card(i,at.g(i),at.d(i),{c,as:.45,bs:.32,ms:320,arc:i===V?40:-40}))}
   for(const u of fly){const e=document.querySelector(`#hand [data-hu="${u}"]`);if(e)e.style.visibility='hidden'}
   // 魔法・罠がこわされた・戻された
   for(const[u,b]of back)if(!nb.has(u)&&!used(u)){const w=z.get(u),r=b.r,q={x:r.left+r.width/2,y:r.top+r.height/2};if(b.eq&&old.has(b.eq)&&!now.has(b.eq))continue;const html=`<div class="${b.k}">${b.h}</div>`;
     if(w?.[0]==='g'){if(!o)continue;lift(o);const g=mk('ks',html,`width:${r.width}px;height:${r.height}px;transform:${P(r.left,r.top)}`);beam(o,q,()=>{g.remove();shatter(r,html,at.g(b.i))})}
     else if(!w&&G.P[b.i].hand.length>(cnt[b.i].hn||0)){lift(o);const h=G.P[b.i].hand.at(-1);beam(o,q,()=>{SE.play('water');burst(q.x,q.y,'bubble2',90);card(b.i,q,at.h(b.i,h?.u),{as:.8,bs:b.i===V?1:.35,arc:30})},'#5ab4ff')}}
   n.forEach((x,i)=>x.hn=G.P[i].hand.length);
   // 新しくあらわれたモンスターが、墓地・デッキから来たか
   let s=0;for(const[u,w]of now)if(!old.has(u)&&!w.m.c.ex){const i=G.ctrl(w.m)?.i,id=w.m.c.id;if(i===undefined)continue;const g=(cnt[w.m.owner]?.g[id]||0)>(n[w.m.owner].g[id]||0),d=(cnt[i].d[id]||0)>(n[i].d[id]||0);if(!g&&!d)continue;if(o&&!s){lift(o);beam(o,g?at.g(i):at.d(i))}const e=unitEl(w.m);if(e&&!fast)e.animate([{opacity:0},{opacity:0,offset:.8},{opacity:1}],{duration:(o?BEAM:0)+BEAM+80});born(w.m,w.r,g?'g':'d',i,(o?BEAM:0)+s*90);s++}
   zone=z;cnt=n;back=nb},
  // モンスターの変化。戻り値=着くまでの時間(ms)
  hit(q,f){const o=origin();if(!o)return f(),0;if(Math.hypot(o.x-q.x,o.y-q.y)>30)lift(o);else lift(o);return beam(o,q,f)},
  lag:()=>origin()?BEAM:0,
  stat(u,q,a,b,w,poi){const f=()=>{arrows(q,b-a,w,poi?'p':undefined);SE.play(b>a?'rally':poi?'poison':'moan')};const o=origin(),t=o?this.hit(q,f):(f(),0);rollTo(u,a,b,t);return t},
  ghost(r,html,f){const o=origin();if(!o)return f();const e=mk('kg',html,`width:${r.width}px;height:${r.height}px;transform:${P(r.left,r.top)}`);lift(o);beam(o,{x:r.left+r.width/2,y:r.top+r.height*.45},()=>{e.remove();SE.play('smash');f()})},
  // ライフ: 光が棒へ飛ぶ。回復は緑、ダメージは赤
  async life(i,n){const o=origin();if(!o)return;const q=cen($(`#b${bar(i)} .lp`))||mid($('#b'+bar(i)));lift(o);beam(o,q,()=>{if(n>0){arrows(q,1,90,'h');SE.play('heal')}else burst(q.x,q.y,'fire2',110)},n>0?'#7dffa0':'#ff4a3a');await wait(BEAM)},
  // 動けない・守りにされる・相手のものになる
  mark(q,k,w){const c={ice:'#a8e4ff',zap:'#ffe860',def:'#9ab8ff',own:'#ff8ad8',lock:'#c8a0ff',atk:'#ffb060'}[k];this.hit(q,()=>{ring(q,c,w*.6);SE.play(k==='ice'?'ice':k==='zap'?'bolt':'set')})}}
})();
