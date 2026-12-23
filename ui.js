const $=q=>document.querySelector(q),KC={モンスター:'#c9a35a',魔法:'#5fb3a1',罠:'#b5637f'};
const AT='<img class=ic src=images/atk.svg>',DF='<img class=ic src=images/def.svg>',SPD=new URLSearchParams(location.search).has('fast')?0:1,wait=ms=>new Promise(r=>setTimeout(r,ms*SPD));
document.querySelectorAll('#title h1,#title button,#title .bx>div,#end').forEach(e=>e.innerHTML=furi(e.innerHTML));
$('#tsp').innerHTML=['fushi','ryu','ma','kuma'].map(k=>`<i class=sp style="background-size:${NSP*100}% 100%;background-position:${BY[k].sp/(NSP-1)*100}% 0"></i>`).join('');
let G=null,resolveTurn=null,busy=true,V=0;
const spr=c=>`<i class=sp style="background-size:${NSP*100}% 100%;background-position:${c.sp/(NSP-1)*100}% 0"></i>`;
const art=c=>`<div class="a ${c.t==='魔法'?'mg':c.t==='罠'?'tr':'mo'}"><div>${spr(c)}</div></div>`;
const sac=c=>c.t==='モンスター'?`生贄 ${c.s}`:(c.k==='通常'?'':c.k)+c.t;
function mini(c,m){const e=document.createElement('div');e.className='k';e.style.setProperty('--k',KC[c.t]);
 const mon=c.t==='モンスター';let v=mon?`${AT}${c.p}<br>${DF}${c.g}`:c.t,k='';
 if(m){const a=G.atk(m);v=m.pos==='atk'?`攻${a}`:`守${G.def(m)}`;k=m.pos==='atk'?(a>c.p?'up':a<c.p?'dn':''):(m.gup?'up':'')}
 e.innerHTML=art(c)+(m?'':(mon?`<span class="sc s${c.s}"><i>生贄</i>${c.s}</span>`:''))+(m&&m.pos==='def'?'<span class=q>守備</span>':'')+(m&&G.eq(m).length?'<span class=g style="top:auto;bottom:20px">装備</span>':'')+(m&&m.poison?'<span class=g>毒</span>':'')+`<div class="v ${k}">${v}</div>`;return e}
function unit(m){const c=m.c,e=document.createElement('div'),a=G.atk(m),d=G.def(m);e.className='u'+(m.pos==='def'?' df':'');
 e.innerHTML=spr(c)+(m.pos==='def'?'<b class=sh>'+DF+'</b>':'')+(m.poison?'<b class=tg style="background:#7a3fa0">毒</b>':'')+(G.eq(m).length?'<b class="tg r">装備</b>':'')+`<div class=n><span class="${m.pos==='atk'?'on':''} ${a>c.p?'up':a<c.p?'dn':''}">${AT}${a}</span><span class="${m.pos==='def'?'on':''} ${d>c.g?'up':''}">${DF}${d}</span></div>`;return e}
// 押す・長押し・ドラッグ。デュエマの CardFace.tsx と BattleScreen.tsx のドラッグ部分を移した物
const MOVE_THRESHOLD=14,LONG_PRESS_MS=420,TOUCH_VISUAL_NUDGE=12,DROP_HIT=[[0,0],[0,-26],[0,26],[-26,0],[26,0]];
function hold(e,c,tap,drag){let t=0,on=false,long=false,moved=false,sx=0,sy=0,gx=0,gy=0;const off=()=>{clearTimeout(t);t=0};
 e.oncontextmenu=ev=>ev.preventDefault();
 // すばやく投げるように離すと、Chromeが次のタップを捨てる。指の始まりを止めて防ぎ、タップは pointerup で受ける(デュエマと同じ)
 e.addEventListener('touchstart',ev=>ev.preventDefault(),{passive:false});
 e.onpointerdown=ev=>{if(ev.button)return;on=true;long=moved=false;sx=ev.clientX;sy=ev.clientY;const r=e.getBoundingClientRect();gx=sx-r.left;gy=sy-r.top;if(drag)try{e.setPointerCapture(ev.pointerId)}catch{}
  if(!busy)log(c.name+(c.t==='モンスター'?`　${AT}${c.p} ${DF}${c.g}`:`(${sac(c)})`));t=setTimeout(()=>{if(on&&!moved&&e.isConnected){long=true;info(c)}},LONG_PRESS_MS)};
 e.onpointermove=ev=>{if(!on||long)return;if(!moved&&Math.hypot(ev.clientX-sx,ev.clientY-sy)>MOVE_THRESHOLD){off();moved=true;if(!drag?.start(gx,gy)){on=false;return}}if(moved)drag.move(ev.clientX,ev.clientY-(ev.pointerType==='mouse'?0:TOUCH_VISUAL_NUDGE))};
 const fin=(ev,ok)=>{off();if(!on)return;on=false;if(!moved){if(ok&&!long)tap()}else drag.end(ok?ev.clientX:-9999,ok?ev.clientY-(ev.pointerType==='mouse'?0:TOUCH_VISUAL_NUDGE):-9999)};
 e.onpointerup=ev=>fin(ev,true);e.onpointercancel=ev=>fin(ev,false);if(!drag)e.onpointerleave=ev=>fin(ev,false);
 e.onclick=ev=>{if(!ev.detail)tap()}}
// 指の下にある物。{u:モンスター, zone:'m0'など}
function under(x,y){for(const[dx,dy]of DROP_HIT){const el=document.elementFromPoint(x+dx,y+dy);if(!el)continue;const z=el.closest('.row,#b1'),u=el.closest('[data-u]');if(u||z)return{u:u?+u.dataset.u:0,zone:z?.id||''}}return{u:0,zone:''}}
let toastT=0;function toast(t){const e=$('#toast');e.innerHTML=furi(t);e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),2200)}
const no=t=>{SE.play('end');toast(t)};
const find=u=>G.P.flatMap(p=>G.mons(p)).find(m=>m.u===u);
let aim=null; // 落とした先のモンスター。すぐ後の「選ぶ」で自動で選ぶ(デュエマの dropTargetRef)
function back(t){const e=document.createElement('div');e.className='k bk';e.textContent=t;return e}
const big=c=>`<div class=big style="--k:${KC[c.t]}">${art(c).replace('</div></div>','</div>'+(c.t==='モンスター'?`<span class="sc s${c.s}"><i>生贄</i>${c.s}</span>`:'')+'</div>')}<h3>${furi(c.name)}</h3><div class=i>${c.t==='モンスター'?furi(`${sac(c)}　攻撃力 ${c.p}　守備力 ${c.g}`):furi(sac(c))}</div>${c.tx?`<p>${furi(c.tx)}</p>`:''}</div>`;
const nm=i=>i===0?'あなた':'相手';
let seen=new Map(),handN=[0,0];
// 前の絵とくらべて、出た・消えた・引いた時の動きと音(デュエマの slam / poof / 引く動き)
function motion(){const now=new Map();document.querySelectorAll('.row.m [data-u]').forEach(e=>{const u=e.dataset.u,r=e.getBoundingClientRect();now.set(u,{r,h:e.outerHTML});if(!seen.has(u))e.classList.add('slam')});
 for(const[u,o]of seen)if(!now.has(u)){const f=document.createElement('div');f.className='poof';f.style.cssText=`left:${o.r.left}px;top:${o.r.top}px;width:${o.r.width}px;height:${o.r.height}px`;f.innerHTML=o.h;document.body.append(f);setTimeout(()=>f.remove(),600)}
 seen=now;let d=false;G.P.forEach((p,i)=>{if(p.hand.length>handN[i])d=true;handN[i]=p.hand.length});if(d)SE.play('draw')}
function draw(){if(!G)return;for(const p of G.P){const i=p.i===V?0:1;
 $('#b'+i).innerHTML=`<span>${nm(p.i)}</span><span class=lp>ライフ <b>${LP[p.i]}</b></span><span class=r>${i?`手札 ${p.hand.length}　`:''}デッキ ${p.deck.length}　墓地 ${p.grave.length}</span>`;
 $('#b'+i).onclick=()=>p.grave.length&&view(`${nm(p.i)}の墓地`,p.grave.map(g=>g.c));
 const R=$('#m'+i),B=$('#r'+i);R.innerHTML=B.innerHTML='';
 p.mon.forEach(m=>{const s=document.createElement('div');s.className='slot';if(m){const e=m.face?unit(m):back(i?'セット':'セット');e.dataset.u=m.u;if(!i&&!busy&&G.canAttack(p,m))e.classList.add('go');if(m.face||!i)hold(e,m.c,()=>tapMon(p,m),i?null:dragMon(p,m,e));s.append(e)}R.append(s)});
 p.back.forEach(b=>{const s=document.createElement('div');s.className='slot';if(b){const e=back(b.face||!i?b.c.name:'セットカード');if(b.face){e.style.background='#23262e';e.style.borderColor=KC[b.c.t]}if(!i&&!busy&&G.canBack(p,b))e.classList.add('go');if(b.face||!i)hold(e,b.c,()=>tapBack(p,b));else e.onclick=()=>toast('相手のセットカードです');s.append(e)}B.append(s)})}
 const H=$('#hand');H.innerHTML='';const me=G.P[V];for(const h of me.hand){const e=mini(h.c);if(!busy&&(G.canSummon(me,h)||G.canMagic(me,h.c)||G.canSet(me,h)))e.classList.add('go');hold(e,h.c,()=>tapHand(h),dragHand(me,h,e));H.append(e)}
 $('#end').style.visibility=busy?'hidden':'visible';$('#end').classList.toggle('go',!busy&&!document.querySelector('#app .go'));motion()}
// 下から選ぶ小さい窓。戻り値は押したボタンの番号
const hush=()=>$('#toast').classList.remove('on');
function dlg(html,btns){hush();return new Promise(r=>{const b=$('#dlg .bx');b.className='bx';b.innerHTML=html;b.scrollTop=0;const w=document.createElement('div');w.className='bt';btns.forEach(([t,c],i)=>{const e=document.createElement('button');e.innerHTML=furi(t);if(c)e.className=c;e.onclick=()=>{$('#dlg').classList.remove('on');r(i)};w.append(e)});b.append(w);$('#dlg').classList.add('on')})}
const info=c=>dlg(big(c),[['とじる','s']]);
function grid(title,opts,cancel,by){return new Promise(r=>{const b=$('#dlg .bx');b.className='bx';b.innerHTML=`<h2>${furi(title)}</h2>`;const g=document.createElement('div');g.className='op';const done=i=>{$('#dlg').classList.remove('on');r(i)};
 opts.forEach((o,i)=>{let e;if(o.no){e=document.createElement('button');e.className='t';e.innerHTML=furi(o.no)}else e=o.face===false&&G.ctrl(o)?.i!==V?back('セット'):mini(o.c,o.pos&&o.owner!==undefined?o:null);e.dataset.o=i;if(by){const f=forecast(by,o),w=document.createElement('div');w.className='cell';w.append(e);w.insertAdjacentHTML('beforeend',`<b class="fc ${f.k}">${furi(f.t)}</b>`);w.onclick=()=>done(i);g.append(w);return}e.onclick=()=>done(i);g.append(e)});b.append(g);
 if(cancel){const e=document.createElement('button');e.className='s';e.textContent='やめる';e.onclick=()=>done(-1);b.append(e)}$('#dlg').classList.add('on')})}
function view(t,cs){const b=$('#dlg .bx');b.innerHTML=`<h2>${furi(t)}</h2>`;const g=document.createElement('div');g.className='list';cs.forEach(c=>{const e=mini(c);e.onclick=async()=>{await info(c);view(t,cs)};g.append(e)});b.append(g);const e=document.createElement('button');e.className='s';e.textContent='とじる';e.onclick=()=>$('#dlg').classList.remove('on');b.append(e);$('#dlg').classList.add('on')}
const log=t=>{$('#log span').innerHTML=furi(t)};
let LP=[START,START],last=null,first=true;
const fx=f=>SPD?f():Promise.resolve();
// ライフの増減: 数字が大きくなり、シャッフルされて目的の数字で止まる(シュルルル→ピコン!)
async function lifeRoll(i,n){const from=LP[i],to=G.P[i].lp,e=$('#life'),b=e.querySelector('b'),up=n>0,sec=.75;LP[i]=to;if(!SPD)return draw();
 e.className='on '+(up?'p':'m')+(i===V?' me':'');e.querySelector('span').innerHTML=furi(`${nm(i)}のライフ ${up?'+':'−'}${Math.abs(to-from)}`);b.textContent=from;b.className='';SE.play(up?'mine':'damage');await wait(260);
 SE.roll(sec,up);const t0=performance.now(),len=Math.max(4,String(to).length);b.className='roll';
 await new Promise(r=>{const f=()=>{const k=(performance.now()-t0)/1000/sec;if(k>=1)return r();const v=String(Math.round(from+(to-from)*k)).padStart(len,'0');b.textContent=[...v].map((d,j)=>j===0&&k>.35?d:Math.floor(Math.random()*10)).join('');setTimeout(f,34)};f()});
 b.textContent=to;b.className='stop';draw();await wait(620);e.className=''}
const ui={auto:false,draw:async()=>draw(),
 say:async t=>{SE.play(/破壊/.test(t)?'destroy':/セットした/.test(t)?'set':/毒/.test(t)?'poison':/裏側表示の/.test(t)?'flip':'tap');log(t);draw();await wait(650)},
 hit:async(i,n)=>{log(`${nm(i)}のライフ ${n<0?'−':'+'}${Math.abs(n)}`);await lifeRoll(i,n);if(G.P[i].lp<=0&&last)await fx(()=>DM.finish(last))},
 show:async(c,t)=>{draw();last=c;const mon=c.t==='モンスター'&&/召喚/.test(t);SE.play(mon?(c.s?'big':'summon'):c.t==='罠'?'trap':'magic');await fx(()=>mon&&c.s?DM.summon(c):DM.spell(c,t))},
 fight:async(m,t,i)=>{last=m.c;log(t?`${m.c.name} → ${t.face?t.c.name:'裏側守備表示のモンスター'}`:`${m.c.name}の直接攻撃`);draw();const A=document.querySelector(`[data-u="${m.u}"]`),B=t?document.querySelector(`[data-u="${t.u}"]`):$('#b'+(i===V?0:1));if(!A||!B||!SPD)return;
  const a=mid(A),b=mid(B);SE.play('attack');A.style.zIndex=9;const an=A.animate([{transform:'none'},{transform:`translate(${(a.x-b.x)*.12}px,${(a.y-b.y)*.12}px)`,offset:.35},{transform:`translate(${(b.x-a.x)*.85}px,${(b.y-a.y)*.85}px) scale(1.15)`,offset:.65},{transform:'none'}],{duration:620,easing:'ease-in'});await wait(400);SE.play(t?'smash':'direct');B.classList.add('hitfx');await wait(300);an.cancel();A.style.zIndex='';B.classList.remove('hitfx')},
 turn:async i=>{busy=true;log(`${nm(i)}のターン`);draw();if(first){first=false;SE.play('shuffle');await wait(500)}await fx(()=>DM.turn(i===V))},
 pick:async(t,o,i)=>{if(aim&&Date.now()<aim.until){const k=o.findIndex(x=>x.u===aim.u);if(k>=0){aim=null;return k}}return grid(t,o)},
 yes:async(t,c,i)=>{SE.play('trap');return await dlg(`<h2>${furi(t)}</h2>`+big(c),[['発動する'],['発動しない','s']])===0},
 over:async w=>{busy=true;draw();SE.music('');SE.play(w===0?'win':'lose');const deck=G.P[0].lp>0&&G.P[1].lp>0&&!quit?'(デッキがなくなった)':'',r=await DM.result(w===0?'win':'lose',`${nm(0)} ${G.P[0].lp} ／ ${nm(1)} ${G.P[1].lp}${deck}`);G=null;if(r==='again')go();else{$('#title').classList.add('on');SE.music('bgm/acoustic35')}}};
const mid=e=>{const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}};
let quit=false;
const HINT='カードを場へドラッグ(タップでもOK)';
let fail=null;
async function act(f){if(busy)return;busy=true;draw();try{await f()}catch(e){fail=e;resolveTurn();return}busy=false;log(HINT);draw()}
async function human(g,p){busy=false;log(HINT);draw();await new Promise(r=>resolveTurn=r);busy=true;draw();if(fail){const e=fail;fail=null;throw e}}
const whyHand=(p,c)=>c.t==='モンスター'?(p.summoned?'召喚は1ターンに1回です':G.need(p,c)>G.mons(p).length?`生贄が足りません(あと${G.need(p,c)-G.mons(p).length}体)`:'モンスターゾーンがいっぱいです'):c.t==='罠'?'魔法・罠ゾーンがいっぱいです':p.magic>=MAGIC_MAX?`魔法は1ターンに${MAGIC_MAX}枚までです`:p.back.includes(null)||c.k==='通常'?'今は使える相手やカードがありません':'魔法・罠ゾーンがいっぱいです';
const canHand=(p,h)=>G.canSummon(p,h)||G.canMagic(p,h.c)||G.canSet(p,h);
const SUM=(p,c)=>[[c.s?`${AT} 攻撃表示で生贄召喚(生贄${G.need(p,c)}体)`:''+AT+' 攻撃表示で召喚'],[''+DF+' 裏側守備表示でセット','s']];
// 生贄を選んで召喚する。pre=先に決まっている生贄(カードを重ねたモンスター)
async function doSummon(p,h,face,pre){const n=G.need(p,h.c),all=G.mons(p),of=n&&pre?[pre]:[];if(all.length===n)of.splice(0,9,...all);
 while(of.length<n){const o=all.filter(m=>!of.includes(m)),k=await grid(`生贄を選ぶ(${of.length+1}体目)`,o,true);if(k<0)return;of.push(o[k])}
 act(()=>G.summon(p,h,face,of))}
async function tapHand(h){const p=G.P[V],c=h.c;if(busy)return info(c);SE.play('tap');const b=[],f=[];
 if(G.canSummon(p,h)){b.push(...SUM(p,c));f.push(true,false)}
 if(G.canMagic(p,c)){b.push(['発動する']);f.push('m')}if(G.canSet(p,h)){b.push(['セットする']);f.push('s')}
 b.push(['とじる','s']);const why=b.length===1?whyHand(p,c):'';
 const i=await dlg(big(c)+(why?`<p style="margin:0;color:#ff9d90">${furi(why)}</p>`:''),b);if(i>=f.length)return;
 if(f[i]==='m')return act(()=>G.magic(p,h));if(f[i]==='s')return act(()=>G.set(p,h));doSummon(p,h,f[i])}
// ---- ドラッグ
const ghost=(html,cls)=>{const g=document.createElement('div');g.className='drag-ghost '+cls;g.innerHTML=html;document.body.append(g);return g};
const glow=(ids,on)=>ids.forEach(q=>document.querySelectorAll(q).forEach(e=>e.classList.toggle('drop',on)));
function dragHand(p,h,e){const c=h.c,mon=c.t==='モンスター',zones=mon?['#m0']:['#r0','#m0','#m1'];let g,gx,gy,hov;
 const mark=u=>{if(hov===u)return;document.querySelector('.over')?.classList.remove('over');hov=u;if(u)document.querySelector(`[data-u="${u}"]`)?.classList.add('over')};
 return{start(a,b){if(busy)return false;if(!canHand(p,h)){no(whyHand(p,c));return false}gx=a;gy=b;hush();SE.play('tap');g=ghost(e.outerHTML,'gh');g.style.width=e.offsetWidth+'px';g.style.height=e.offsetHeight+'px';e.style.opacity=.25;glow(zones,true);log(mon?'モンスターゾーンで指をはなすと召喚':'場で指をはなすと使える');return true},
 move(x,y){g.style.left=x-gx+'px';g.style.top=y-gy+'px';const o=under(x,y),m=o.u&&find(o.u);mark(m&&(mon?G.need(p,c)>0&&G.ctrl(m)===p:!h.c.t.includes('罠'))?o.u:0)},
 async end(x,y){g.remove();e.style.opacity='';glow(zones,false);mark(0);const o=under(x,y),m=o.u?find(o.u):null;log(HINT);
  if(mon){if(o.zone!=='m0'){if(o.zone)no('自分のモンスターゾーンに置いてください');return}
   const pre=m&&G.need(p,c)&&G.ctrl(m)===p?m:null,i=await dlg(`<h2>${furi(c.name)}</h2>`,[...SUM(p,c),['やめる','s']]);if(i<2)doSummon(p,h,i===0,pre);return}
  if(!['r0','m0','m1','r1'].includes(o.zone))return;const a=G.canMagic(p,c),s=G.canSet(p,h);let i=a?0:1;if(a&&s){i=await dlg(`<h2>${furi(c.name)}</h2>`,[['発動する'],['セットする'],['やめる','s']]);if(i>1)return}
  if(i===0){aim=m?{u:m.u,until:Date.now()+5000}:null;act(()=>G.magic(p,h))}else act(()=>G.set(p,h))}}}
// 攻撃したらどうなるか(攻撃力と守備力だけでの見こみ。罠は入れない)
function forecast(m,t){let a=G.atk(m)+(m.c.id==='shishi'?300:0)+G.vs(m,t);if(!t)return{k:'win',t:`直接攻撃 −${a}`};if(!t.face)return{k:'q',t:'裏側 ?'};
 const atk=t.pos==='atk',b=atk?G.atk(t)+G.vs(t,m):G.def(t);if(a>b)return{k:'win',t:'勝てる'+(atk||m.c.id==='kyojin'?` 相手−${a-b}`:'')};if(a===b)return{k:'q',t:atk?'相打ち':'引き分け'};return{k:'lose',t:`負ける 自分−${b-a}`}}
const whyAtk=(p,m)=>!m.face?'裏側守備表示なので攻撃できません':m.pos==='def'?'守備表示なので攻撃できません':G.turn<=1?'最初のターンは攻撃できません':m.lock>=G.turn?'このターンは動けません':p.stop?'このターンはもう攻撃できません':m.attacks?'このモンスターはもう攻撃しました':'このターンは直接攻撃できません';
function dragMon(p,m,e){let hov=null;const S=$('#arrow');
 const hit=(x,y)=>{const o=under(x,y),ts=G.targets(p),f=G.foe(p);if(!ts.length)return ['b1','r1','m1'].includes(o.zone)?{t:null}:null;const t=ts.find(t=>t.u===o.u);if(t)return{t};return o.zone==='m1'||o.zone==='r1'||o.zone==='b1'?{bad:G.mons(f).some(t=>t.u===o.u)?'先にねらうモンスターがいます':'相手のモンスターの上で指をはなしてください'}:null};
 return{start(){if(busy)return false;if(!G.canAttack(p,m)){no(whyAtk(p,m));return false}hush();SE.play('tap');const ts=G.targets(p);glow(ts.length?ts.map(t=>`[data-u="${t.u}"]`):['#m1','#b1'],true);S.classList.add('on');log('攻撃する相手まで引っぱる');return true},
 move(x,y){const a=mid(e),h=hit(x,y),f=h&&!h.bad?forecast(m,h.t):null,L=S.querySelector('path'),k=f?f.k:'',d=Math.hypot(x-a.x,y-a.y)||1,ux=(x-a.x)/d,uy=(y-a.y)/d,X=x-ux*16,Y=y-uy*16;S.setAttribute('class','on '+k);
  L.setAttribute('d',`M${a.x} ${a.y}L${X} ${Y}M${x} ${y}L${X-uy*15-ux*8} ${Y+ux*15-uy*8}L${X+uy*15-ux*8} ${Y-ux*15-uy*8}Z`);const F=$('#fc');F.className=f?'on fc '+k:'';if(f){F.innerHTML=furi(f.t);const w=F.offsetWidth/2+6;F.style.left=Math.max(w,Math.min(innerWidth-w,x))+'px';F.style.top=Math.max(8,y-74)+'px'}
  const u=h?.t?.u||0;if(hov!==u){document.querySelector('.over')?.classList.remove('over');hov=u;if(u)document.querySelector(`[data-u="${u}"]`)?.classList.add('over')}},
 end(x,y){S.setAttribute('class','');$('#fc').className='';document.querySelectorAll('.drop,.over').forEach(e=>e.classList.remove('drop','over'));log(HINT);const h=hit(x,y);if(!h)return;if(h.bad)return no(h.bad);act(()=>G.attack(p,m,h.t))}}}
async function tapBack(p,b){if(p.i!==V&&!b.face)return;if(busy||p.i!==V||!G.canBack(p,b))return info(b.c);if(await dlg(big(b.c),[['発動する'],['とじる','s']])===0)act(()=>G.magic(p,b))}
async function tapMon(p,m){if(p.i!==V)return m.face&&info(m.c);if(busy)return info(m.c);const b=[],f=[];
 if(G.canAttack(p,m)){b.push(['攻撃する']);f.push('a')}if(G.canTurn(p,m)){b.push([m.face?(m.pos==='atk'?'守備表示にする':'攻撃表示にする'):'反転召喚する','s']);f.push('t')}
 const why=f.includes('a')?'':whyAtk(p,m);b.push(['とじる','s']);if(!f.length)return info(m.c);const i=await dlg(`<div class=mn>${spr(m.c)}<div><h2>${furi(m.c.name)}</h2>${AT}${G.atk(m)}　${DF}${G.def(m)}</div></div>${why?`<p style="margin:0;font-size:16px;line-height:1.9;color:#ff9d90">${furi(why)}</p>`:''}`,b);if(i>=f.length)return;if(f[i]==='t')return act(()=>G.flip(p,m));
 const ts=G.targets(p);let t=null;if(ts.length){const k=await grid('攻撃する相手を選ぶ',ts,true,m);if(k<0)return;t=ts[k]}act(()=>G.attack(p,m,t))}
$('#end').onclick=()=>{if(!busy){SE.play('end');resolveTurn()}};
// 音量と、対戦をやめる
$('#set').onclick=async()=>{const p=dlg(`<h2>せってい</h2><label class=vol>${furi('BGM')}<input type=range min=0 max=100 value="${SE.vol.bgm*100}" data-v=bgm></label><label class=vol>${furi('効果音')}<input type=range min=0 max=100 value="${SE.vol.se*100}" data-v=se></label>`,G&&!busy?[['とじる'],['対戦をやめる','s']]:[['とじる']]);
 document.querySelectorAll('[data-v]').forEach(e=>{e.oninput=()=>SE.setVol(e.dataset.v,e.value/100);e.onchange=()=>e.dataset.v==='se'&&SE.play('summon')});
 if(await p===1&&G&&!busy&&await dlg(`<h2>${furi('対戦をやめますか?(負けになります)')}</h2>`,[['つづける'],['やめる','s']])===1){quit=true;G.winner=1;fail=new Over();resolveTurn()}};
const go=()=>{V=0;LP=[START,START];seen=new Map();handN=[0,0];first=true;quit=false;last=null;aim=null;SE.music(['bgm/cyber44','bgm/fantasy12','bgm/8bit25'][Math.floor(Math.random()*3)]);$('#title').classList.remove('on');G=new Game(CARDS,ui,AI);window.G=G;G.run(human)};
$('#start').onclick=()=>go();$('#set2').onclick=()=>$('#set').onclick();addEventListener('pointerdown',()=>{if(!G)SE.music('bgm/acoustic35')},{once:true});
$('#deck').onclick=()=>view('デッキ(40枚)',CARDS.flatMap(c=>Array(c.n).fill(c)));
$('#how').onclick=()=>dlg(furi(`<h2>あそび方</h2><div class=big><p>おたがいライフ${START}。相手のライフを0にするか、相手がデッキからドローできなくなったら勝ちです。</p><p><b>召喚</b>：1ターンに1回。「生贄1体・2体」のカードは、自分のモンスターを墓地へ送って召喚します。<b>生贄1体につきライフが${OFFER}回復</b>します。</p><p><b>カードを見る</b>：場のモンスターや手札を長押しすると、カードの説明が出ます。</p><p><b>表示形式</b>：攻撃表示は攻撃力、守備表示は守備力で戦います。攻撃表示どうしなら攻撃力の低い方が破壊され、差のぶんライフが減ります。守備表示なら、破壊されてもライフは減りません。</p><p><b>リバース</b>：裏側守備表示のモンスターが表になった時に働く効果です。</p><p><b>魔法</b>：<b>1ターンに${MAGIC_MAX}枚まで</b>。</p><p><b>罠</b>：先にセットしておき、次のターンから使えます。使える時に聞かれます。</p><p><b>魔法の種類</b>：<b>通常</b>は使ったら墓地へ。<b>装備</b>はモンスターに付けて残ります。<b>永続</b>は場に残ります。<b>速攻</b>は、セットしておけば相手に攻撃された時にも使えます。</p><p><b>罠の種類</b>：<b>通常</b>は1回きり。<b>永続</b>は場に残ります。<b>カウンター</b>は相手の魔法や罠を消し、カウンター罠でしか返せません。</p><p>最初のターンは攻撃できません。</p><p><b>ドラッグ</b>：手札を場へ引っぱると召喚・発動。自分のモンスターを相手へ引っぱると攻撃します。</p><p>モンスターの絵：Mokemo Factory<br>魔法・罠の絵：Dungeon Crawl Stone Soup (CC0)<br>BGM：魔王魂 https://maou.audio/</p></div>`),[['とじる','s']]);
$('#upd').onclick=async()=>{try{const r=await navigator.serviceWorker?.getRegistrations();for(const x of r||[])await x.unregister();for(const k of await caches?.keys()||[])await caches.delete(k)}catch{}location.replace(location.pathname+'?v='+Date.now())};
