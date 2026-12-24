const $=q=>document.querySelector(q),KC={モンスター:'#c9a35a',魔法:'#5fb3a1',罠:'#b5637f'};
const AT='<img class=ic src=images/atk.svg>',DF='<img class=ic src=images/def.svg>',SPD=new URLSearchParams(location.search).has('fast')?0:1,waits=new Set(),wait=ms=>new Promise(r=>{const f=()=>{clearTimeout(t);waits.delete(f);r()},t=setTimeout(f,ms*SPD);waits.add(f)}).then(()=>PK);
let PK; // 長押しの説明を見ている間は、演出を進めない
// 相手の番や演出の間に画面をさわると早送り
addEventListener('pointerup',()=>{if(ate||!G||!busy||document.querySelector('.ov.on'))return;for(const f of[...waits])f();document.getAnimations().forEach(a=>{if(a.effect?.getComputedTiming().iterations!==Infinity)try{a.finish()}catch{}})},true);
const ZK={火:['hi','#d8432a','ひ'],水:['mizu','#2f7fd6','みず'],地:['chi','#9a6a2c','ち'],風:['kaze','#2f9a5c','かぜ'],光:['hikari','#d9a514','ひかり'],闇:['yami','#7440a8','やみ']},zk=(c,f)=>c.a?`<b class=zk style="background:${ZK[c.a][1]}">${f?`<ruby>${c.a}<rt>${ZK[c.a][2]}</rt></ruby>`:c.a}</b>`:'',LOOK={sleeve:'images/card-back.png',foe:'images/card-back.png',mat:'images/mat-hi-kuma.png',coin:'goods/mcoin-kuma.png'},BK=i=>`<img class=cb src=${i===V?LOOK.sleeve:LOOK.foe} draggable=false>`;
document.querySelectorAll('#title h1,#title button,#title .bx>div,#end').forEach(e=>e.innerHTML=furi(e.innerHTML));
$('#tsp').innerHTML=`<i class=sp style="${spStyle(BY.kuma)}"></i>`+Array.from({length:12},(_,k)=>`<u style="left:${(k*37)%100}%;animation-delay:${-k*.7}s;animation-duration:${3+k%4}s"></u>`).join('');
let G=null,resolveTurn=null,busy=true,V=0;
const spr=c=>c.hr?`<i class="sp hr ${c.hr===1?'haryu':c.hr}"><b></b><b></b><b></b><b></b></i>`:`<i class=sp style="${spStyle(c)}"></i>`;
// 絵の後ろの光(.fo)は、レアリティで変わる
const art=c=>`<div class="a ${c.t==='魔法'?'mg':c.t==='罠'?'tr':'mo'} rr${DM.rar(c.id)}"><i class=fo></i><div>${spr(c)}</div></div>`;
// 錬成の素材を絵で見せる: 属性の丸か、決まったモンスターの絵
// 仲間の印(からくり=歯車、騎士=たて)。集結の隊長は、仲間の印を3つならべて見せる
const FAM={からくり:'fcog',騎士:'fshi'},fam=(f,t)=>`<b class="fam ${FAM[f]}">${t?furi(f):''}</b>`,mats=c=>c.re||[c.sq,c.sq,c.sq];
const rk=q=>BY[q]?`<i class=rk>${spr(BY[q])}</i>`:FAM[q]?fam(q):q[0]==='#'?fam(q.slice(1)):zk({a:q}),rs=c=>`<span class="rs${c.sq?' q3':''}">${mats(c).map(rk).join('')}</span>`,rf=c=>`<div class="rf${c.sq?' q3':''}">${mats(c).map(rk).join(c.sq?'':'<b>＋</b>')}<b>▶</b><i class="rk z">${spr(c)}</i></div>`;
const sac=c=>c.re?'錬成':c.sq?'集結':c.t==='モンスター'?`生贄 ${c.s}`:(c.k==='通常'?'':c.k)+c.t;
function mini(c,m){const e=document.createElement('div');e.className='k';e.dataset.c=c.id;e.style.setProperty('--k',KC[c.t]);
 const mon=c.t==='モンスター';let v=mon?`${AT}${c.p}<br>${DF}${c.g}`:c.t,k='';
 if(m){const a=G.atk(m);v=m.pos==='atk'?`攻${a}`:`守${G.def(m)}`;k=m.pos==='atk'?(a>c.p?'up':a<c.p?'dn':''):(m.gup?'up':'')}
 e.innerHTML=art(c)+(m?'':(mon?(c.f?fam(c.f):'')+(c.ex?rs(c):`<span class="sc s${c.s}"><i>生贄</i>${c.s}</span>`)+zk(c):''))+(m&&m.pos==='def'?'<span class=q>守備</span>':'')+(m&&G.eq(m).length?'<span class=g style="top:auto;bottom:20px">装備</span>':'')+(m&&m.poison?'<span class=g>毒</span>':'')+`<div class="v ${k}">${v}</div>`;return e}
// 装備魔法の絵を体に重ねる。場所は [よこ%, たて%, 角度]。合わないモンスターだけ cards.js の e:[..] で直す。2枚目は反対側
const gear=m=>G.eq(m).map((b,i)=>{const[x,y,q]=m.c.e||[32,32,18],o=i%2;return`<i class=gear style="left:${o?36-x:x}%;top:${y+(i>>1)*8}%;transform:rotate(${o?-q:q}deg)${o?' scaleX(-1)':''}">${spr(b.c)}</i>`}).join('');
function unit(m){const c=m.c,e=document.createElement('div'),a=G.atk(m),d=G.def(m);e.className='u'+(m.pos==='def'?' df':'')+(m.poison?' poi':'')+(m.ice>=G.turn?' ice':'')+(m.zap>=G.turn?' zapd':'')+(m.c.sq?' capt':'');
 e.innerHTML=`<div class=st><i class=el></i><div class=bd>${spr(c)}${gear(m)}</div>${m.pos==='def'?'<b class=sh>'+DF+'</b>':''}</div>`+zk(c)+(m.poison?'<b class=po><i></i><i></i><i></i></b>':'')+(m.parts?.length?`<b class=pt>${m.parts.map(x=>spr(BY[x])).join('')}</b>`:'')+`<div class=n><span class="${m.pos==='atk'?'on':''} ${a>c.p?'up':a<c.p?'dn':''}">${AT}${a}</span><span class="${m.pos==='def'?'on':''} ${d>c.g?'up':''}">${DF}${d}</span></div>`;return e}
// 押す・長押し・ドラッグ。デュエマの CardFace.tsx と BattleScreen.tsx のドラッグ部分を移した物
const MOVE_THRESHOLD=14,LONG_PRESS_MS=420,TOUCH_VISUAL_NUDGE=12,DROP_HIT=[[0,0],[0,-26],[0,26],[-26,0],[26,0]];
function hold(e,c,tap,drag){let t=0,on=false,long=false,moved=false,sx=0,sy=0,gx=0,gy=0;const off=()=>{clearTimeout(t);t=0};
 e.dataset.h=1;
 // すばやく投げるように離すと、Chromeが次のタップを捨てる。指の始まりを止めて防ぎ、タップは pointerup で受ける(デュエマと同じ)
 e.addEventListener('touchstart',ev=>ev.preventDefault(),{passive:false});
 e.onpointerdown=ev=>{if(ev.button)return;on=true;long=moved=false;sx=ev.clientX;sy=ev.clientY;const r=e.getBoundingClientRect();gx=sx-r.left;gy=sy-r.top;if(drag)try{e.setPointerCapture(ev.pointerId)}catch{}
  t=setTimeout(()=>{if(on&&!moved&&e.isConnected){long=true;peek(c)}},LONG_PRESS_MS)};
 e.onpointermove=ev=>{if(!on||long)return;if(!moved&&Math.hypot(ev.clientX-sx,ev.clientY-sy)>MOVE_THRESHOLD){off();moved=true;if(!drag?.start(gx,gy)){on=false;return}}if(moved)drag.move(ev.clientX,ev.clientY-(ev.pointerType==='mouse'?0:TOUCH_VISUAL_NUDGE))};
 const fin=(ev,ok)=>{off();if(!on)return;on=false;if(!moved){if(ok&&!long)tap()}else drag.end(ok?ev.clientX:-9999,ok?ev.clientY-(ev.pointerType==='mouse'?0:TOUCH_VISUAL_NUDGE):-9999)};
 e.onpointerup=ev=>fin(ev,true);e.onpointercancel=ev=>fin(ev,false);if(!drag)e.onpointerleave=ev=>fin(ev,false);
 e.onclick=ev=>{if(!ev.detail)tap()}}
// 指の下にある物。{u:モンスター, zone:'m0'など}
function under(x,y){for(const[dx,dy]of DROP_HIT){const el=document.elementFromPoint(x+dx,y+dy);if(!el)continue;const z=el.closest('.row,#b1'),u=el.closest('[data-u]');if(u||z)return{u:u?+u.dataset.u:0,zone:z?.id||'',at:z?[...z.children].indexOf(el.closest('.slot')):-1}}return{u:0,zone:''}}
// どの場面でも、カードの絵(data-c)を長押しすると説明が出る。今の窓の上に重なり、とじれば元のまま
let ate=false,pkT=0,pkX=0,pkY=0;
function peek(c){const e=$('#peek');e.innerHTML=`<div class=bx>${big(c)}<button class=s>${furi('とじる')}</button></div>`;e.classList.add('on');SE.play('tap');PK=new Promise(r=>e.onclick=()=>{e.classList.remove('on');PK=null;r()})}
addEventListener('pointerdown',ev=>{ate=false;const e=ev.target.closest?.('[data-c]');if(!e||ev.button||e.dataset.h||e.querySelector('[data-h]')||$('#peek').classList.contains('on'))return;pkX=ev.clientX;pkY=ev.clientY;clearTimeout(pkT);pkT=setTimeout(()=>{const c=BY[e.dataset.c];if(c&&e.isConnected){ate=true;peek(c)}},LONG_PRESS_MS)},true);
addEventListener('pointermove',ev=>{if(pkT&&Math.hypot(ev.clientX-pkX,ev.clientY-pkY)>MOVE_THRESHOLD){clearTimeout(pkT);pkT=0}},true);
for(const n of['pointerup','pointercancel'])addEventListener(n,()=>{clearTimeout(pkT);pkT=0},true);
addEventListener('click',ev=>{if(ate){ate=false;ev.stopPropagation();ev.preventDefault()}},true);
addEventListener('contextmenu',ev=>{if(ev.target.closest?.('[data-c],[data-h],img'))ev.preventDefault()});
let toastT=0;function toast(t){const e=$('#toast');e.innerHTML=furi(t);e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),2200)}
const no=t=>{SE.play('end');toast(t)};
// できない操作: カードがふるえ、足りない物(need のセレクター)が光る。見て分からない時だけ文(t)を出す
const flash=q=>document.querySelectorAll(q).forEach(e=>{e.classList.add('need');setTimeout(()=>e.classList.remove('need'),900)});
function deny(e,need,t){if(e&&SPD)e.animate([0,-7,7,-6,6,-3,0].map(x=>({transform:`translateX(${x}px)`})),{duration:300});if(need)flash(need);if(t)no(t);else SE.play('end')}
// 場の上で生贄を選ぶ。えらべるモンスターの足元に魔法陣、選んだモンスターは炎。印が全部ともったら決まり
let SEL=null,MYT=false;
const chooseSac=(all,n,of)=>new Promise(r=>{SEL={all,n,of,end:v=>{SEL=null;main();draw();r(v)}};showSel()});
function showSel(){draw();$('#log span').innerHTML=`<b class=lamps>${Array.from({length:SEL.n},(_,k)=>`<i class="${k<SEL.of.length?'on':''}"></i>`).join('')}</b><button class=s id=selx>やめる</button>`;$('#selx').onclick=()=>SEL?.end(false)}
function tapSac(m){const S=SEL,k=S.of.indexOf(m);if(!S.all.includes(m)){if(G.ctrl(m)?.i===V){shake(m);SE.play('end')}return}SE.play(k<0?'magic':'tap');if(k<0)S.of.push(m);else S.of.splice(k,1);if(S.of.length===S.n)S.end(true);else showSel()}
const find=u=>G.P.flatMap(p=>G.mons(p)).find(m=>m.u===u);
let aim=null; // 落とした先のモンスター。すぐ後の「選ぶ」で自動で選ぶ(デュエマの dropTargetRef)
// 裏向きのカード。side=横向き(裏側守備表示のモンスター)、c=自分のカードなら小さい絵の印をつける
function back(side,c){const e=document.createElement('div');e.className='bk'+(side?' side':'');e.innerHTML=`<div class=st>${BK(c?V:1-V)}</div>`+(c?`<span class=pk>${spr(c)}</span>`:'');return e}
// 表向きで場に残っている魔法・罠
function stay(c){const e=document.createElement('div');e.className='stay';e.dataset.c=c.id;e.style.setProperty('--k',KC[c.t]);e.innerHTML=spr(c)+`<small>${furi(c.k)}</small>`;return e}
const big=c=>`<div class=big style="--k:${KC[c.t]}${c.a?`;--bg:url(images/zokusei/bg-${ZK[c.a][0]}.png)`:''}">${art(c).replace('</div></div>','</div>'+(c.t==='モンスター'&&!c.ex?`<span class="sc s${c.s}"><i>生贄</i>${c.s}</span>`:'')+'</div>')}<h3>${furi(c.name)}</h3><div class=i>${c.t==='モンスター'?zk(c,1)+(c.f?fam(c.f,1):'')+furi(` ${sac(c)}　攻撃力 ${c.p}　守備力\u00a0${c.g}`):furi(sac(c))}</div>${c.ex?rf(c):''}${c.tx?`<p>${furi(c.tx)}</p>`:''}</div>`;
let NET=null;const nm=i=>i===V?'あなた':OPT.foe?.name||'相手';let OPT={},ST={};const bump=k=>ST[k]=(ST[k]||0)+1;
let seen=new Map(),handN=[0,0];
// 前の絵とくらべて、出た・消えた・引いた・力が変わった時の動きと音
function pop(x,y,t,k){if(!SPD)return;const e=document.createElement('b');e.className='pop '+k;e.textContent=t;e.style.left=x+'px';e.style.top=y+'px';document.body.append(e);setTimeout(()=>e.remove(),900)}
// たおれたモンスターが、かけらになってくずれる
function crumble(r,html){if(!SPD)return;for(let k=0;k<6;k++){const f=document.createElement('div'),x=k%2,y=k>>1;f.className='bit';f.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;clip-path:inset(${y*25}% ${x?0:50}% ${75-y*25}% ${x?50:0}%)`;f.innerHTML=html;document.body.append(f);
 f.animate([{transform:'none',opacity:1},{transform:`translate(${(x?1:-1)*(14+y*7)}px,${46-y*12}px) rotate(${(x?1:-1)*(24-y*6)}deg)`,opacity:0}],{duration:520,delay:(2-y)*50,easing:'ease-in',fill:'both'});setTimeout(()=>f.remove(),700)}}
// 装備した瞬間、札の絵が飛んできてくっつく
function fly(c,r,e){if(!SPD)return;const f=document.createElement('div'),x=r.left+r.width*.6,y=r.top+r.height*.45,G2=e.querySelector('.gear:last-of-type');f.className='flyg';f.innerHTML=spr(c);document.body.append(f);if(G2)G2.style.opacity=0;SE.play('through');
 f.animate([{transform:`translate(${innerWidth/2-48}px,${innerHeight*.42}px) scale(1.3)`},{transform:`translate(${x-48}px,${y-48}px) rotate(380deg) scale(.45)`}],{duration:380,easing:'ease-in',fill:'both'});setTimeout(()=>{f.remove();if(G2)G2.style.opacity='';SE.play('set');burst(x,y,'gold',80);burst(x,y,'light2',56)},380)}
const SPELLFX={dokubaku:'poison2',dokugiri:'poison2',funka:'fire2',oonami:'fire2',fuki:'fire2',sabaki:'zap2',jiware:'rock',tenchi:'rock',tora:'claw',nami:'wind2',ryuki:'wind2',michi:'wind2',takanami:'bubble2',oouzu:'bubble2',hikishio:'bubble2',gyakuryu:'bubble2',uzushio:'bubble2',ooune:'bubble2',umigiri:'bubble2',koorinotate:'light2',koorizuke:'light2',taiboku:'rock',ikari:'wind2',toppu:'wind2',ochiba:'wind2',mayoi:'dark2',fune:'dark2',nedoko:'poison2'};let spell='';
function motion(){const now=new Map();document.querySelectorAll('.row.m [data-u]').forEach(e=>{const u=+e.dataset.u,r=e.getBoundingClientRect(),m=find(u),a=G.atk(m),d=G.def(m);const g=G.eq(m);now.set(u,{po:!!m.poison,r,g:g.length,h:e.innerHTML,c:e.className,m,a,d});const o=seen.get(u);if(o&&g.length>o.g)fly(g[g.length-1].c,r,e);
  if(m.face&&m.poison&&!(o&&o.po)){burst(r.left+r.width/2,r.top+r.height*.5,'poison2',r.width*1.3);if(G.ctrl(m)?.i!==V)bump('poison')}
  if(!o)e.classList.add('slam');else if(m.face&&a!==o.a&&o.m.face){pop(r.left+r.width/2,r.top+r.height*.3,(a>o.a?'+':'−')+Math.abs(a-o.a),a>o.a?'up':'dn');burst(r.left+r.width/2,r.top+r.height*.45,m.poison&&a<o.a?'poison2':a>o.a?'gold':'dark2',r.width*1.1)}});
 for(const[u,o]of seen)if(!now.has(u)){if(SPELLFX[spell])burst(o.r.left+o.r.width/2,o.r.top+o.r.height*.45,SPELLFX[spell],o.r.width*1.3);crumble(o.r,`<div class="${o.c.replace('slam','')}" style="height:100%">${o.h}</div>`)}
 seen=now;let d=false;G.P.forEach((p,i)=>{if(p.hand.length>handN[i])d=true;handN[i]=p.hand.length});if(d)SE.play('draw')}
function draw(){if(!G)return;const mine=MYT&&G.active===V,fus=mine&&!SEL&&!busy?G.fusions(G.P[V]):[],ral=mine&&!SEL&&!busy?G.rallies(G.P[V]):[],A=$('#app');A.classList.toggle('mine',G.active===V);A.classList.toggle('foe',G.active!==V);for(const p of G.P){const i=p.i===V?0:1;
 $('#b'+i).classList.toggle('low',LP[p.i]<=2000);$('#b'+i).innerHTML=`<span>${nm(p.i)}</span><span class=lp>ライフ <b>${LP[p.i]}</b></span><span class=r>${p.ex.length||p.exs?(p.exs=1,`<b class=ex><i></i>${p.ex.length}</b>`):''}${i?`<span class=hb>${BK(p.i).repeat(Math.min(7,p.hand.length))}</span><span class=hl>手札 </span>${p.hand.length}　`:''}${BK(p.i)}${p.deck.length}　墓地 ${p.grave.length}</span>`;
 $('#b'+i).onclick=()=>p.grave.length&&view(`${nm(p.i)}の墓地`,p.grave.map(g=>g.c));
 const EX=$('#b'+i+' .ex');if(EX&&!i)EX.onclick=e=>{e.stopPropagation();p.ex.length&&view('控えのデッキ',p.ex.map(h=>h.c))};
 const R=$('#m'+i),B=$('#r'+i);R.innerHTML=B.innerHTML='';
 p.mon.forEach(m=>{const s=document.createElement('div');s.className='slot';if(m){const e=m.face?unit(m):back(true,i?null:m.c);e.dataset.u=m.u;if(!i&&mine&&!SEL&&m.face)e.classList.add(G.canAttack(p,m)?'go':'rest');if(!i&&m.face){const z=fus.filter(f=>f.a===m||f.b===m);if(z.length){e.classList.add('ren');e.insertAdjacentHTML('beforeend',`<b class=rb>${[...new Set(z.map(f=>f.h.c))].slice(0,2).map(spr).join('')}</b>`)}}if(!i&&ral.some(r=>r.l.includes(m)))e.classList.add('syu');if(SEL&&!i&&SEL.all.includes(m))e.classList.add(SEL.of.includes(m)?'burn':'sac');if(m.face||!i)hold(e,m.c,()=>tapMon(p,m),i?null:dragMon(p,m,e));s.append(e)}R.append(s)});
 if(!i&&ral.length){const no=[2,1,3,0,4].filter(k=>!p.mon[k]);ral.forEach((r,k)=>{const at=no[k];if(at===undefined)return;const e=document.createElement('div');e.className='cap';e.innerHTML=`<div class=st>${spr(r.h.c)}</div><b class=cf></b>`;hold(e,r.h.c,()=>doRally(p,r.h,at));R.children[at].append(e)})}
 p.back.forEach(b=>{const s=document.createElement('div');s.className='slot';if(b){const e=b.face?stay(b.c):back(false,i?null:b.c);if(!i&&mine&&!SEL&&G.canBack(p,b))e.classList.add('go');if(!i&&!b.face&&G.active!==V&&b.set<G.turn)e.classList.add('arm');e.dataset.b=b.u;if(b.face||!i)hold(e,b.c,()=>tapBack(p,b));else e.onclick=()=>toast('相手のセットカードです');s.append(e)}B.append(s)})}
 const H=$('#hand');H.innerHTML='';const me=G.P[V];for(const h of me.hand){const e=mini(h.c);if(mine)e.classList.add(!SEL&&canHand(me,h)?'go':'off');e.style.setProperty('--fd',`-${performance.now()%12000|0}ms`);hold(e,h.c,()=>tapHand(h),dragHand(me,h,e));H.append(e)}
 $('#end').style.visibility=busy||SEL?'hidden':'visible';$('#end').classList.toggle('go',!busy&&!document.querySelector('#app .go,#app .ren'));motion();ral.length&&!localStorage.ge_syu?guide3(ral):guide(fus)}
// 初めて錬成できる時だけ: 影のモンスターと指が、もう1体に重なる動きをくり返して見せる。1度錬成したら出ない
let guT=0;const guOff=()=>{clearInterval(guT);guT=0;document.querySelectorAll('.gu').forEach(e=>e.remove())};
function guide(l){guOff();if(!l.length||!SPD||localStorage.ge_ren)return;const f=l[0],go=()=>{const A=unitEl(f.a),B=unitEl(f.b);if(!A||!B||document.querySelector('.ov.on')||busy)return;const a=mid(A),b=mid(B),mk=(h,c)=>{const e=document.createElement('div');e.className='gu '+c;e.innerHTML=h;document.body.append(e);return e},at=(p,s='')=>`translate(${p.x}px,${p.y}px) ${s}`;
  const g=mk(spr(f.a.c)+'<b>👆</b>',''),z=mk(spr(f.h.c),'z'),t={duration:1900,fill:'both',easing:'ease-in-out'};g.animate([{transform:at(a),opacity:0},{transform:at(a),opacity:.95,offset:.15},{transform:at(b),opacity:.95,offset:.55},{transform:at(b),opacity:0,offset:.7},{transform:at(b),opacity:0}],t);
  z.animate([{transform:at(b,'scale(.3)'),opacity:0,offset:.55},{transform:at({x:b.x,y:b.y-26},'scale(1.25)'),opacity:1,offset:.72},{transform:at({x:b.x,y:b.y-30},'scale(1.25)'),opacity:1,offset:.9},{transform:at({x:b.x,y:b.y-34},'scale(1.25)'),opacity:0}],t);setTimeout(()=>{g.remove();z.remove()},1950)};setTimeout(()=>guT&&go(),500);guT=setInterval(go,2900)}
// 初めて集結できる時だけ: 3体から光が隊長の影へ集まり、指がそこを押す
function guide3(l){guOff();if(!l.length||!SPD||localStorage.ge_syu)return;const r=l[0],go=()=>{const C=$('.cap'),E=r.l.map(unitEl);if(!C||E.some(e=>!e)||document.querySelector('.ov.on')||busy)return;const c=mid(C),at=(p,s='')=>`translate(${p.x}px,${p.y}px) ${s}`,o={duration:1900,fill:'both',easing:'ease-in-out'};
  const L=E.map(e=>{const d=document.createElement('div'),a=mid(e);d.className='gu';d.innerHTML='<i class=orb></i>';document.body.append(d);d.animate([{transform:at(a),opacity:0},{transform:at(a),opacity:1,offset:.1},{transform:at(c),opacity:1,offset:.45},{transform:at(c),opacity:0,offset:.55},{transform:at(c),opacity:0}],o);return d}),f=document.createElement('div');f.className='gu';f.innerHTML='<b>👆</b>';document.body.append(f);
  f.animate([{transform:at({x:c.x+20,y:c.y+60}),opacity:0,offset:0},{transform:at({x:c.x+20,y:c.y+60}),opacity:0,offset:.45},{transform:at({x:c.x,y:c.y+14}),opacity:1,offset:.65},{transform:at({x:c.x,y:c.y+14},'scale(.8)'),opacity:1,offset:.75},{transform:at({x:c.x,y:c.y+14}),opacity:1,offset:.9},{transform:at({x:c.x,y:c.y+14}),opacity:0}],o);setTimeout(()=>[...L,f].forEach(e=>e.remove()),1950)};setTimeout(()=>guT&&go(),500);guT=setInterval(go,2900)}
addEventListener('pointerdown',()=>{if(guT)guOff()},true);
// 下から選ぶ小さい窓。戻り値は押したボタンの番号
const hush=()=>$('#toast').classList.remove('on');
function dlg(html,btns){hush();return new Promise(r=>{const b=$('#dlg .bx');b.className='bx';b.innerHTML=html;b.scrollTop=0;const w=document.createElement('div');w.className='bt';btns.forEach(([t,c],i)=>{const e=document.createElement('button');e.innerHTML=furi(t);if(c)e.className=c;e.onclick=()=>{$('#dlg').classList.remove('on');r(i)};w.append(e)});b.append(w);$('#dlg').classList.add('on')})}
const info=c=>peek(c);
function grid(title,opts,cancel,by){return new Promise(r=>{const b=$('#dlg .bx');b.className='bx';b.innerHTML=`<h2>${furi(title)}</h2>`;const g=document.createElement('div');g.className='op';const done=i=>{$('#dlg').classList.remove('on');r(i)};
 opts.forEach((o,i)=>{const c=o.c||(o.b?.face&&o.b.c);if(!c){const e=document.createElement('button');e.className='t';e.innerHTML=furi(o.no);e.dataset.o=i;e.onclick=()=>done(i);g.append(e);return}
  const hid=o.face===false&&G.ctrl(o)?.i!==V,w=document.createElement('div');w.className='cell';const e=hid?back(true):mini(c,o.pos&&o.owner!==undefined?o:null);e.dataset.o=i;w.append(e);if(!hid)w.insertAdjacentHTML('beforeend',`<small>${furi(c.name)}</small>`);if(by){const f=forecast(by,o);w.insertAdjacentHTML('beforeend',`<b class="fc ${f.k}">${f.t}</b>`)}w.onclick=()=>done(i);g.append(w)});b.append(g);
 if(cancel){const e=document.createElement('button');e.className='s';e.textContent='やめる';e.onclick=()=>done(-1);b.append(e)}$('#dlg').classList.add('on')})}
function view(t,cs){const b=$('#dlg .bx');b.innerHTML=`<h2>${furi(t)}</h2>`;const g=document.createElement('div');g.className='list';cs.forEach(c=>{const e=mini(c);e.onclick=()=>peek(c);g.append(e)});b.append(g);const e=document.createElement('button');e.className='s';e.textContent='とじる';e.onclick=()=>$('#dlg').classList.remove('on');b.append(e);$('#dlg').classList.add('on')}
const log=t=>{$('#log span').innerHTML=furi(t)};
let spellN=0,LP=[START,START],last=null,first=true;
const fx=f=>SPD?f():Promise.resolve();
// 上級の召喚。1枚ずつの場面(rite.js)があればそれを、無ければカードの大写し。同じ対戦の2回目からは短い
let RT={};const rite=c=>{if(!RITE.has(c))return DM.summon(c);if(RT.g!==G)RT={g:G};const again=RT[c.id];RT[c.id]=1;return RITE.play(c,{again})};
// 溶岩のブレス: 口から相手まで、溶岩の玉をつなげて流す
const RAY={lava:'lava',beam:'light'},hitOf=w=>w==='beam'?'light2':w+'2';
function breath(a,b,S,w='lava'){const ang=Math.atan2(b.y-a.y,b.x-a.x);SE.play(w==='lava'?'breath':'beam');for(let k=0;k<13;k++){const e=fxImg(RAY[w],S*(.45+k%3*.13)),j=((k*37)%11-5)*S*.03;e.animate([{transform:`translate(${a.x}px,${a.y}px) rotate(${ang}rad) scale(.35)`,opacity:1},{transform:`translate(${b.x+j}px,${b.y+j}px) rotate(${ang}rad) scale(1.5)`,opacity:1,offset:.85},{transform:`translate(${b.x+j}px,${b.y+j}px) scale(1.9)`,opacity:0}],{duration:250,delay:k*22,easing:'ease-in',fill:'both'});setTimeout(()=>e.remove(),260+k*22)}}
const mouth=(q,d,S)=>({x:q.x+d*S*.24,y:q.y-S*.18});
// ライフの増減: 数字が大きくなり、シャッフルされて目的の数字で止まる(シュルルル→ピコン!)
async function lifeRoll(i,n){const from=LP[i],to=G.P[i].lp,e=$('#life'),b=e.querySelector('b'),up=n>0,sec=.62;LP[i]=to;if(!SPD)return draw();
 e.className='on '+(up?'p':'m')+(i===V?' me':'');e.querySelector('span').innerHTML=furi(`${nm(i)}のライフ ${up?'+':'−'}${Math.abs(to-from)}`);b.textContent=from;b.className='';SE.play(up?'mine':'damage');await wait(170);
 SE.roll(sec,up);const t0=performance.now(),len=Math.max(4,String(to).length);b.className='roll';
 await new Promise(r=>{const f=()=>{const k=(performance.now()-t0)/1000/sec;if(k>=1)return r();const v=String(Math.round(from+(to-from)*k)).padStart(len,'0');b.textContent=[...v].map((d,j)=>j===0&&k>.35?d:Math.floor(Math.random()*10)).join('');setTimeout(f,34)};f()});
 b.textContent=to;b.className='stop';draw();await wait(400);e.className=''}
const ui={auto:false,draw:async()=>draw(),
 say:async t=>{if(t.includes('骨鹿は手札')){const h=mid($('#'+(last&&G.active===V?'hand':'hand')));burst(h.x,h.y,'fire2',120)}if(t==='もう1度召喚できる'&&G.active===V)bump('twice');SE.play(/破壊/.test(t)?'destroy':/セットした/.test(t)?'set':/毒/.test(t)?'poison':'tap');const seeN=/破壊された$|毒が付いた|毒が広がった|毒が体を|セットした$|装備した$/.test(t);if(!seeN)log(t);draw();await wait(/破壊/.test(t)?430:600);if(!seeN&&PH)phase(PH)},
 hit:async(i,n)=>{log(`${nm(i)}のライフ ${n<0?'−':'+'}${Math.abs(n)}`);await lifeRoll(i,n);if(G.P[i].lp<=0&&i!==V&&last?.id==='kuma')bump('kumafin');if(G.P[i].lp<=0&&last)await fx(()=>DM.finish(last))},
 toss:async i=>SPD&&DM.toss(i===V?0:1,LOOK.coin,[nm(V),nm(1-V)]),
 show:async(c,t)=>{draw();if(t.startsWith('あなた')){if(/召喚/.test(t)){if(['kuma','nushi','arumi','suiran','shippu','tenrin','taisho'].includes(c.id))bump(c.id);if(c.re)bump('ren');else if(c.sq)bump('syu');else if(c.s)bump('big')}else{bump(c.t==='罠'?'trap':'magic');if(c.k==='装備')bump('equip')}}last=c;spell=c.t==='モンスター'?'':c.id;const mon=c.t==='モンスター'&&/召喚/.test(t);if(!(mon&&SPD&&RITE.has(c)))SE.play(mon?(c.s?'big':'summon'):c.t==='罠'?'trap':'magic');if(c.t==='魔法')spellN++;await fx(()=>mon&&(c.s||c.ex)?rite(c):DM.spell(c,t,spellN>1&&c.t==='魔法'?750:0))},
 fight:async(m,t,i)=>{last=m.c;spell='';phase('バトルフェイズ');draw();const A=unitEl(m);if(!A||!SPD)return;const a=mid(A),b=mid(t&&unitEl(t)||lifeEl(i));SE.play('tap');A.animate([{transform:'none'},{transform:`translate(${(a.x-b.x)*.08}px,${(a.y-b.y)*.08}px) scale(1.08)`},{transform:'none'}],{duration:260});await wait(240)},
 clash:async(m,t,a,b)=>{if(G.ctrl(m).i===V){if(!t)bump('direct');else if(a>b)bump('destroy')}if(!SPD)return;draw();const A=unitEl(m);if(!A)return;if(!t)return strike(A,lifeEl(1-G.ctrl(m).i),m.c.w,-a);const B=unitEl(t);if(!B)return;if(m.c.s||t.c.s)return bigClash(m,t,a,b);
  const sh=t.pos==='def';if(a>b)await strike(A,B,m.c.w,0);else if(a<b)await(sh?strike(A,B,m.c.w,0,true):strike(B,A,t.c.w,0));else if(sh)await strike(A,B,m.c.w,0,true);else await Promise.all([strike(A,B,m.c.w,0),strike(B,A,t.c.w,0)])},
 reveal:async(t,pos)=>{if(!SPD)return;const e=unitEl(t),b=e?.querySelector('.cb');if(!b)return;const q=mid(b),k=document.createElement('div'),w=70;k.className='rev';k.innerHTML=BK(G.ctrl(t).i);document.body.append(k);e.style.visibility='hidden';SE.play('flip');const at=`translate(${q.x-w/2}px,${q.y-w*.7}px) `;
  k.animate([{transform:at+'rotate(90deg) scale(.8)'},{transform:at+'translateY(-12px) rotate(0deg) scale(1.25)',offset:.6},{transform:at+'translateY(-12px) scale(1.25) rotateY(90deg)'}],{duration:300,easing:'ease-in',fill:'both'});await wait(290);
  k.innerHTML='';k.append(mini(t.c));k.animate([{transform:at+'translateY(-12px) scale(1.25) rotateY(-90deg)'},{transform:at+'translateY(-12px) scale(1.25)',offset:.4},{transform:at+'translateY(-12px) scale(1.25)',opacity:1,offset:.8},{transform:at+'translateY(6px) scale(.5)',opacity:0}],{duration:480,fill:'both'});await wait(400);
  t.face=true;if(pos)t.pos=pos;draw();SE.play('summon');burst(q.x,q.y,'light2',110);unitEl(t)?.classList.add('slam');setTimeout(()=>k.remove(),90);await wait(300)},
 // 手札に戻る: 足元から水がわき、カードになって持ち主の手札へ流れていく
 tide:async(m,i)=>{if(i!==V)bump('tide');if(!SPD)return;draw();const e=unitEl(m);if(!e)return;const a=mid(e),me=m.owner===V,b=m.c.ex?mid($('#b'+(me?0:1)+' .ex')||$('#b'+(me?0:1))):me?mid($('#hand')):{x:innerWidth/2,y:-60},k=document.createElement('div');SE.play('water');burst(a.x,a.y+14,'bubble2',120);await wait(150);
  k.className='rev';if(m.face)k.append(mini(m.c));else k.innerHTML=BK(m.owner);document.body.append(k);e.style.visibility='hidden';const w=70,at=(x,y)=>`translate(${x-w/2}px,${y-w*.7}px) `;
  k.animate([{transform:at(a.x,a.y)+'scale(.5)',opacity:.3},{transform:at(a.x,a.y-22)+'scale(1.05) rotate(-8deg)',opacity:1,offset:.35},{transform:at(b.x,b.y)+'scale(.75) rotate(14deg)',opacity:.9}],{duration:460,easing:'ease-in-out',fill:'both'});await wait(440);k.remove()},
 // 錬成: 2体がうかび上がり、うずをまいて1つになり、光る
 fuse:async(a,b,c,i)=>{if(i===V)try{localStorage.ge_ren=1}catch{}guOff();draw();const A=unitEl(a),B=unitEl(b);if(!SPD||!A||!B){seen.delete(a.u);seen.delete(b.u);return}const p=mid(A),q=mid(B),o={x:q.x,y:q.y-16},n=9,D=760;SE.play('magic');
  const fly=(m,s,ph)=>{const e=document.createElement('div');e.className='gu f';e.innerHTML=spr(m.c);document.body.append(e);const w=Math.max(46,Math.min(64,innerWidth/8));e.animate([{transform:`translate(${s.x}px,${s.y}px)`},{transform:`translate(${s.x}px,${s.y-24}px) scale(1.1)`,offset:.22},...Array.from({length:n},(_,k)=>{const t=(k+1)/n,r=w*(1-t),g=ph+t*Math.PI*3;return{transform:`translate(${o.x+Math.cos(g)*r}px,${o.y+Math.sin(g)*r*.6}px) scale(${1.1-t*.7})`,filter:`brightness(${1+t*5})`,offset:.32+t*.68}})],{duration:D,easing:'linear',fill:'both'});return e};
  const l=[fly(a,p,p.x<q.x?Math.PI:0),fly(b,q,p.x<q.x?0:Math.PI)];A.style.visibility=B.style.visibility='hidden';setTimeout(()=>burst(o.x,o.y,'wind2',130),D*.45);await wait(D);l.forEach(e=>e.remove());SE.play('big');burst(o.x,o.y,'light2',190);burst(o.x,o.y,'gold',230);seen.delete(a.u);seen.delete(b.u);await wait(260)},
 // 集結: 3体がはねて、光の玉が集まる場所に旗が立つ
 rally:async(l,c,i)=>{if(i===V)try{localStorage.ge_syu=1}catch{}guOff();draw();const E=l.map(unitEl).filter(Boolean),R=$('#m'+(i===V?0:1));if(!SPD||!E.length)return;const at=[2,1,3,0,4].find(k=>!G.P[i].mon[k]),q=mid(R.children[at]||R);SE.play('rally');
  E.forEach((e,k)=>{e.querySelector('.bd')?.animate([{transform:'none'},{transform:'translateY(-22px) scale(1.12)',offset:.4},{transform:'none'}],{duration:300,delay:k*110,easing:'ease-out'});const a=mid(e),d=document.createElement('div');d.className='gu';d.innerHTML='<i class=orb></i>';document.body.append(d);d.animate([{transform:`translate(${a.x}px,${a.y}px) scale(.4)`,opacity:0},{transform:`translate(${(a.x+q.x)/2}px,${Math.min(a.y,q.y)-50}px) scale(1.3)`,opacity:1,offset:.55},{transform:`translate(${q.x}px,${q.y}px)`,opacity:1}],{duration:420,delay:k*110,easing:'ease-in',fill:'both'});setTimeout(()=>{d.remove();burst(q.x,q.y,'gold',70+k*40)},420+k*110)});await wait(760);burst(q.x,q.y,'light2',190);await wait(140)},
 // 先攻のおまけ: コインがとんでいき、ちびあわになる
 gift:async(m,i)=>{draw();const e=unitEl(m);if(!SPD||!e)return;e.style.visibility='hidden';const q=mid(e),k=document.createElement('img');k.src=LOOK.coin;k.className='gcoin';document.body.append(k);SE.play('flip');const x=innerWidth/2,y=innerHeight*.47;
  k.animate([{transform:`translate(${x}px,${y}px) scale(.4)`,opacity:0},{transform:`translate(${x}px,${y-20}px) scale(1.5) rotateY(360deg)`,opacity:1,offset:.45},{transform:`translate(${q.x}px,${q.y}px) scale(.55) rotateY(1080deg)`,opacity:1}],{duration:820,easing:'ease-in-out',fill:'both'});await wait(810);k.remove();draw();unitEl(m)?.classList.add('slam');SE.play('summon');burst(q.x,q.y,'bubble2',120);burst(q.x,q.y,'gold',90);await wait(380)},
 turn:async i=>{busy=true;spell='';spellN=0;phase(i===V?'ドローフェイズ':'相手のターン');draw();if(i===V)setTimeout(()=>G?.active===V&&busy&&phase('スタンバイフェイズ'),SPD*700);if(first){first=false;SE.play('shuffle');await wait(500)}await fx(()=>DM.turn(i===V))},
 pick:async(t,o,i)=>{if(aim&&Date.now()<aim.until){const k=o.findIndex(x=>x.u===aim.u);if(k>=0){aim=null;return k}}return grid(t,o)},
 yes:async(t,c,i)=>{SE.play('trap');const b=G.P[V].back.find(b=>b&&!b.face&&b.c.id===c.id),be=b&&document.querySelector(`[data-b="${b.u}"]`);if(be){be.classList.add('wake');const q=mid(be);burst(q.x,q.y,'gold',90);await wait(420)}return await dlg(`<h2>${furi(t)}</h2>`+big(c),[['発動する'],['発動しない','s']])===0},
 over:async w=>{busy=true;draw();SE.music('');SE.play(w===V?'win':'lose');const deck=G.P[0].lp>0&&G.P[1].lp>0&&!quit&&G.P.some(p=>!p.deck.length)?'(デッキがなくなった)':'',o=OPT,s=o.sub?.(w===V,quit)||'',r=await DM.result(w===V?'win':'lose',`${nm(V)} ${G.P[V].lp} ／ ${nm(1-V)} ${G.P[1-V].lp}${deck}${s?'\n'+s:''}`,o.foe?'もどる':'タイトルへ',!o.foe||!!o.again);G=null;o.res={win:w===V,quit,again:r==='again',st:ST};if(o.foe)SE.music('bgm/acoustic35');else if(r==='again')go();else{$('#title').classList.add('on');SE.music('bgm/acoustic35')}}};
const unitEl=m=>document.querySelector(`.row [data-u="${m.u}"]`),lifeEl=i=>$('#b'+(i===V?0:1)+' .lp');
// ---- 場の上の戦い。技(cards.js の w)が飛んで当たる。動かすのは transform と opacity だけ
const MELEE={claw:'claw.svg',bite:'bite.svg',tackle:'hit.svg'};
const fxImg=(n,w)=>{const e=document.createElement('img');e.src='images/fx/'+(n.includes('.')?n:['claw','bite','hit'].includes(n)?n+'.svg':n+'.png');e.className='fx';e.style.width=w+'px';e.style.marginLeft=e.style.marginTop=-w/2+'px';document.body.append(e);return e};
function burst(x,y,n,w){if(!SPD)return;const e=fxImg(n,w),p=`translate(${x}px,${y}px)`;e.animate([{transform:p+' scale(.3)',opacity:1},{transform:p+' scale(1)',opacity:1,offset:.4},{transform:p+' scale(1.25)',opacity:0}],{duration:420,fill:'both'});setTimeout(()=>e.remove(),440)}
async function strike(A,B,w,dmg,guard){const a=mid(A),b=mid(B),dx=b.x-a.x,dy=b.y-a.y,near=MELEE[w],ang=Math.atan2(dy,dx),S=Math.max(64,Math.min(A.offsetWidth,110));SE.play('attack');A.style.zIndex=9;
 A.animate(near?[{transform:'none'},{transform:`translate(${dx*.75}px,${dy*.75}px) scale(1.12)`,offset:.45},{transform:`translate(${dx*.7}px,${dy*.7}px) scale(1.12)`,offset:.65},{transform:'none'}]:[{transform:'none'},{transform:`translate(${dx*.16}px,${dy*.16}px) scale(1.1)`,offset:.3},{transform:'none'}],{duration:near?560:420,easing:'ease-out'});
 if(near)await wait(240);else if(RAY[w]){await wait(110);breath(w==='beam'?{x:a.x,y:a.y-S*.12}:mouth(a,1,S),b,S*1.1,w);await wait(420)}else{await wait(100);for(let k=0;k<3;k++){const e=fxImg(w,w==='zap'?S*.8:S*.55),off=(k-1)*9;e.animate([{transform:`translate(${a.x}px,${a.y}px) rotate(${ang}rad) scale(.5)`,opacity:1},{transform:`translate(${b.x+off}px,${b.y+off}px) rotate(${ang}rad) scale(1.15)`,opacity:1}],{duration:230,delay:k*55,easing:'ease-in',fill:'both'});setTimeout(()=>e.remove(),240+k*55)}await wait(250)}
 if(guard){SE.play('set');burst(b.x,b.y,'../def.svg',S*1.1);const e=fxImg(near?'hit':RAY[w]||w,S*.5);e.animate([{transform:`translate(${b.x}px,${b.y}px)`,opacity:1},{transform:`translate(${b.x+(dx<0?-70:70)}px,${b.y-dy*.45}px) rotate(400deg)`,opacity:0}],{duration:340,fill:'both'});setTimeout(()=>e.remove(),360)}
 else{SE.play(dmg?'direct':'smash');burst(b.x,b.y,near?near:({spike:'hit',zap:'zap2'})[w]||hitOf(w),S*1.35);B.classList.add('hitfx');if(dmg)pop(b.x+40,b.y+(b.y<200?34:-34),'−'+-dmg,'dn')}
 await wait(330);B.classList.remove('hitfx');A.style.zIndex=''}
// ---- 上級(生贄1・2)の戦いのカットイン。左=自分、右=相手。約1.2秒
async function bigClash(m,t,a,b){const mine=G.ctrl(m).i===V,L=mine?m:t,R=mine?t:m,lv=mine?a:b,rv=mine?b:a,sh=t.pos==='def',lose=a>b?[t]:a<b?(sh?[]:[m]):sh?[]:[m,t],e=$('#clash');
 const side=(x,v,k)=>`<div class="cs ${k}" style="background-image:url(images/zokusei/bg-${ZK[x.c.a][0]}.png)"></div>`,mon=(x,k)=>`<div class="cm ${k}"><div>${spr(x.c)}${gear(x)}</div>${x===t&&sh?DF:''}</div>`;
 e.innerHTML=`<div class=band><div class=in>${side(L,lv,'l')}${side(R,rv,'r')}<i class=zz></i></div></div>${mon(L,'l')}${mon(R,'r')}<div class="cv l">${x(L)}${lv}</div><div class="cv r">${x(R)}${rv}</div>`;function x(q){return q===t&&sh?DF:AT}
 e.className='on';const A=e.querySelector(m===L?'.cm.l':'.cm.r'),B=e.querySelector(t===L?'.cm.l':'.cm.r'),d=m===L?1:-1,W=e.offsetWidth,an=(q,k,o)=>q.animate(k,{fill:'both',...o});
 const br=RAY[m.c.w];SE.play('through');an(e.querySelector('.band'),[{transform:'scaleY(0)'},{transform:'scaleY(1)'}],{duration:130,easing:'ease-out'});
 an(A,[{transform:`translateX(${-d*W*.5}px)`},{transform:'none',offset:.45},{transform:`translateX(${-d*18}px)`,offset:.65},{transform:`translateX(${d*(br?-6:W*.2)}px)`}],{duration:430,easing:'ease-in'});an(B,[{transform:`translateX(${d*W*.5}px)`},{transform:'none',offset:.5},{transform:'none'}],{duration:430});
 await wait(br?260:420);if(br){const r=e.getBoundingClientRect(),y=r.top+r.height/2;breath({x:r.left+W*(m===L?.27:.73)+d*46,y:y-34},{x:r.left+W*(m===L?.73:.27),y},150,m.c.w);await wait(400)}const r=e.getBoundingClientRect(),cx=r.left+W/2,cy=r.top+r.height/2;SE.play(lose.length?'smash':'set');burst(cx,cy,'hit',W*.42);const q=lose[0]||m,Q=q===L?.27:.73;burst(r.left+W*Q,cy,MELEE[(q===t?m:t).c.w]||(q===t?m:t).c.w.replace('spike','hit').replace('beam','light').replace(/^(?!hit).*/,'$&2'),W*.34);
 e.animate([{transform:'none'},{transform:'translate(7px,-5px)'},{transform:'translate(-7px,5px)'},{transform:'translate(4px,3px)'},{transform:'none'}],{duration:220});
 for(const z of lose){const Z=z===m?A:B,o=z===m?-d:d;Z.classList.add('white');setTimeout(()=>Z.classList.remove('white'),110);an(Z,[{transform:'none',opacity:1},{transform:`translate(${o*30}px,-16px) rotate(${o*10}deg)`,opacity:1,offset:.3},{transform:`translate(${o*90}px,120px) rotate(${o*50}deg)`,opacity:0}],{duration:520,easing:'ease-in'});e.querySelector(z===L?'.cv.l':'.cv.r').classList.add('off')}
 for(const z of [m,t])if(!lose.includes(z))an(z===m?A:B,[{transform:z===m?`translateX(${d*W*.2}px)`:'none'},{transform:z===m&&!lose.length?`translateX(${-d*50}px)`:'none'}],{duration:200});
 await wait(600);e.animate([{opacity:1},{opacity:0}],{duration:120,fill:'forwards'});await wait(110);e.className='';e.getAnimations().forEach(z=>z.cancel());e.innerHTML=''}
// プレイマット: まん中の線を、両者の間(メッセージの帯)に合わせる
function layMat(){const c=mid($('#log')).y,t=$('#r1').getBoundingClientRect().top,b=$('#r0').getBoundingClientRect().bottom,h=Math.max(c-t,b-c)*2+16,e=$('#mat');e.style.height=h+'px';e.style.top=c-h/2+'px'}
addEventListener('resize',layMat);
const mid=e=>{const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}};
let quit=false;
let PH='';const phase=t=>{PH=t;const e=$('#log span .ph');if(e?.textContent===t)return;$('#log span').innerHTML=`<b class="ph ${G&&G.active!==V?'foe':''}">${t}</b>`},main=()=>phase(G?.P[V].main2?'メインフェイズ2':G?.P[V].fought?'バトルフェイズ':'メインフェイズ');
let fail=null;
// hand=手札やセットの操作。攻撃のあとに使うと、メインフェイズ2になる(もう攻撃できない)
async function act(f,hand){if(busy)return;const p=G.P[V];if(hand&&p.fought&&!p.main2){if(G.mons(p).some(m=>G.canAttack(p,m))&&await dlg(`<h2>${furi('まだ攻撃できるモンスターがいます')}</h2>`,[['メインフェイズ2へ'],['やめる','s']])!==0)return;G.toMain2(p);main()}busy=true;draw();try{await f()}catch(e){fail=e;resolveTurn();return}busy=false;main();draw()}
async function human(g,p){busy=false;MYT=true;main();draw();await new Promise(r=>resolveTurn=r);busy=true;MYT=false;draw();if(fail){const e=fail;fail=null;throw e}}
const whyHand=(p,c)=>c.t==='モンスター'?(!G.canCall(p)?'召喚は1ターンに1回です':G.need(p,c)>G.offer(p).length?`生贄が足りません(あと${G.need(p,c)-G.offer(p).length}体)`:'モンスターゾーンがいっぱいです'):c.t==='罠'?'魔法・罠ゾーンがいっぱいです':p.back.includes(null)||c.k==='通常'?'今は使える相手やカードがありません':'魔法・罠ゾーンがいっぱいです';
// 生贄が足りない→カードの生贄の印と自分のモンスター(いなければ空きマス)が光る。いっぱい→マスが光る。ほかは文も出す
// このターンは生贄にできない子がふるえる
const shake=m=>{const e=unitEl(m);if(e&&SPD)e.animate([0,-7,7,-6,6,-3,0].map(x=>({transform:`translateX(${x}px)`})),{duration:300})};
const denyHand=(p,c,e)=>{const mon=c.t==='モンスター';if(mon&&G.canCall(p)){const of=G.offer(p),lack=G.need(p,c)>of.length,s=e.querySelector('.sc');if(lack){s?.classList.add('need');setTimeout(()=>s?.classList.remove('need'),900)}if(lack)G.mons(p).filter(m=>!of.includes(m)).forEach(shake);return deny(e,lack&&G.mons(p).length?of.map(m=>`#m0 [data-u="${m.u}"]`).join():'#m0 .slot')}deny(e,!mon&&!p.back.includes(null)&&(c.t==='罠'||c.k!=='通常')?'#r0 .slot':'',whyHand(p,c))};
const canHand=(p,h)=>G.canSummon(p,h)||G.canMagic(p,h.c)||G.canSet(p,h);
const SUM=(p,c)=>[[c.s?`${AT} 攻撃表示で生贄召喚(生贄${G.need(p,c)}体)`:''+AT+' 攻撃表示で召喚'],[''+DF+' 裏側守備表示でセット','s']];
// 生贄を選んで召喚する。pre=先に決まっている生贄(カードを重ねたモンスター)
async function doSummon(p,h,face,pre,at){const n=G.need(p,h.c),all=G.offer(p),of=n&&pre?[pre]:[];if(all.length===n)of.splice(0,9,...all);
 if(of.length<n&&!await chooseSac(all,n,of))return;
 act(()=>G.summon(p,h,face,of,at),1)}
async function tapHand(h){const p=G.P[V],c=h.c;if(busy||SEL)return;SE.play('tap');const b=[],f=[];
 if(G.canSummon(p,h)){b.push(...SUM(p,c));f.push(true,false)}
 if(G.canMagic(p,c)){b.push(['発動する']);f.push('m')}if(G.canSet(p,h)){b.push(['セットする']);f.push('s')}
 b.push(['とじる','s']);const why=b.length===1?whyHand(p,c):'';
 const i=await dlg(big(c)+(why?`<p style="margin:0;color:#ff9d90">${furi(why)}</p>`:''),b);if(i>=f.length)return;
 if(f[i]==='m')return act(()=>G.magic(p,h),c.k!=='速攻');if(f[i]==='s')return act(()=>G.set(p,h),1);doSummon(p,h,f[i])}
// ---- ドラッグ
const ghost=(html,cls)=>{const g=document.createElement('div');g.className='drag-ghost '+cls;g.innerHTML=html;document.body.append(g);return g};
const glow=(ids,on)=>ids.forEach(q=>document.querySelectorAll(q).forEach(e=>e.classList.toggle('drop',on)));
function dragHand(p,h,e){const c=h.c,mon=c.t==='モンスター',zones=mon?['#m0']:['#r0','#m0','#m1'];let g,gx,gy,hov;
 let sl=null;const mark=(u,s)=>{if(sl!==s){sl?.classList.remove('here');sl=s;s?.classList.add('here')}if(hov===u)return;document.querySelector('.over')?.classList.remove('over');hov=u;if(u)document.querySelector(`[data-u="${u}"]`)?.classList.add('over')};
 return{start(a,b){if(busy||SEL)return false;if(!canHand(p,h)){denyHand(p,c,e);return false}gx=a;gy=b;hush();SE.play('tap');g=ghost(e.outerHTML,'gh');g.style.width=e.offsetWidth+'px';g.style.height=e.offsetHeight+'px';e.style.opacity=.25;glow(zones,true);return true},
 move(x,y){g.style.left=x-gx+'px';g.style.top=y-gy+'px';const o=under(x,y),m=o.u&&find(o.u);mark(m&&(mon?G.need(p,c)>0&&G.offer(p).includes(m):!h.c.t.includes('罠'))?o.u:0,!(m&&mon&&G.need(p,c)>0)&&o.at>=0&&o.zone===(mon?'m0':'r0')?$('#'+o.zone).children[G.near(mon?p.mon:p.back,o.at)]:null)},
 async end(x,y){g.remove();e.style.opacity='';glow(zones,false);mark(0);const o=under(x,y),m=o.u?find(o.u):null;main();
  if(mon){if(o.zone!=='m0'){if(o.zone)deny(e,'#m0 .slot:empty');return}
   if(m&&G.need(p,c)&&!G.offer(p).includes(m)){shake(m);SE.play('end');return}const pre=m&&G.need(p,c)?m:null,i=await dlg(`<h2>${furi(c.name)}</h2>`,[...SUM(p,c),['やめる','s']]);if(i<2)doSummon(p,h,i===0,pre,o.at);return}
  if(!['r0','m0','m1','r1'].includes(o.zone))return;const a=G.canMagic(p,c),s=G.canSet(p,h);const at=o.zone==='r0'?o.at:-1;let i=a?0:1;if(a&&s){i=await dlg(`<h2>${furi(c.name)}</h2>`,[['発動する'],['セットする'],['やめる','s']]);if(i>1)return}
  if(i===0){aim=m?{u:m.u,until:Date.now()+5000}:null;act(()=>G.magic(p,h,undefined,at),c.k!=='速攻')}else act(()=>G.set(p,h,at),1)}}}
// 攻撃したらどうなるか(攻撃力と守備力だけでの見こみ。罠は入れない)
function forecast(m,t){let a=G.atk(m)+(m.c.id==='shishi'?300:0)+G.vs(m,t);const W=n=>({k:'win',t:`${AT}${n?`▲ −${n}`:'○'}`}),L=n=>({k:'lose',t:`${DF}${n?`▼ −${n}`:'×'}`});if(!t)return W(a);if(!t.face)return{k:'q',t:'<i class=aim></i>'};
 const atk=t.pos==='atk',b=atk?G.atk(t)+G.vs(t,m):G.def(t);if(a>b)return W(atk||G.pierce(m)?a-b:0);if(a===b&&atk&&G.armor(m)!==G.armor(t))return G.armor(m)?W(0):{k:'lose',t:`${DF}×`};if(a===b)return atk?{k:'q',t:AT+AT.replace('<img','<img style="transform:scaleX(-1)"')}:{k:'q',t:DF};return L(b-a)}
const whyAtk=(p,m)=>!m.face?'裏側守備表示なので攻撃できません':m.pos==='def'?'守備表示なので攻撃できません':G.turn<=1?'最初のターンは攻撃できません':p.main2?'メインフェイズ2では攻撃できません':m.lock>=G.turn?'このターンは動けません':p.stop?'このターンはもう攻撃できません':m.attacks?'このモンスターはもう攻撃しました':m.born===G.turn&&G.up(G.foe(p),'hyosho')?'氷晶竜の力で、召喚したターンは攻撃できません':m.poison&&G.up(G.foe(p),'hydra')?'多頭毒竜の力で攻撃できません':'このターンは直接攻撃できません';
// 錬成: m を x に重ねる。できる物が2つ以上なら、絵で選ぶ
const renOf=(p,m,x)=>G.fusions(p).filter(f=>(f.a===m&&(!x||f.b===x))||(f.b===m&&(!x||f.a===x)));
const doRally=(p,h,at)=>busy||SEL?0:act(()=>G.rally(p,h,at),1);
async function doFuse(p,m,x,l){const hs=[...new Set(l.map(f=>f.h))];const i=hs.length>1?await grid('どれを錬成する？',hs,true):0;if(i<0)return;return act(()=>G.fuse(p,hs[i],m,x),1)}
async function tapFuse(p,m){const hs=[...new Set(renOf(p,m).map(f=>f.h))],i=hs.length>1?await grid('どれを錬成する？',hs,true):0;if(i<0)return;const xs=renOf(p,m).filter(f=>f.h===hs[i]).map(f=>f.a===m?f.b:f.a),of=[];if(xs.length>1&&!await chooseSac(xs,1,of))return;return act(()=>G.fuse(p,hs[i],m,of[0]||xs[0]),1)}
function dragMon(p,m,e){let hov=null;const S=$('#arrow'),mates=()=>[...new Set(renOf(p,m).map(f=>f.a===m?f.b:f.a))];let can=false,ms=[],rl=[];const ghost2=k=>{const no=[2,1,3,0,4].filter(j=>!p.mon[j]),j=no.indexOf(k);return rl[j]&&{syu:rl[j].h,at:k}};
 const hit=(x,y)=>{const o=under(x,y);if(o.zone==='m0'){const z=o.at>=0&&!o.u&&ghost2(o.at);if(z)return z;const t=ms.find(t=>t.u===o.u);return t?{t,ren:renOf(p,m,t)}:null}if(!can)return null;const ts=G.targets(p),f=G.foe(p);if(!ts.length)return ['b1','r1','m1'].includes(o.zone)?{t:null}:null;const t=ts.find(t=>t.u===o.u);if(t)return{t};if(G.sneak(p,m)&&['b1','r1'].includes(o.zone))return{t:null};return o.zone==='m1'||o.zone==='r1'||o.zone==='b1'?{bad:G.mons(f).some(t=>t.u===o.u)?'先にねらうモンスターがいます':'相手のモンスターの上で指をはなしてください'}:null};
 return{start(){if(busy||SEL)return false;can=G.canAttack(p,m);ms=m.face?mates():[];rl=G.rallies(p).filter(r=>r.l.includes(m));if(!can&&!ms.length&&!rl.length){const df=m.face&&m.pos==='def';deny(e.querySelector('.st'),df?`[data-u="${m.u}"] .sh`:'',df?'':whyAtk(p,m));return false}hush();guOff();SE.play('tap');ms.forEach(t=>unitEl(t)?.classList.add('mate'));S.classList.add('on');if(!can)return true;const ts=G.targets(p);glow(ts.length?ts.map(t=>`[data-u="${t.u}"]`).concat(G.sneak(p,m)?['#b1']:[]):['#m1','#b1'],true);phase('バトルフェイズ');return true},
 move(x,y){const a=mid(e),h=hit(x,y),f=h?.syu?{k:'ren',t:spr(h.syu.c)}:h?.ren?{k:'ren',t:[...new Set(h.ren.map(z=>z.h.c))].slice(0,3).map(spr).join('')}:h&&!h.bad?forecast(m,h.t):null,L=S.querySelector('path'),k=f?f.k:'',d=Math.hypot(x-a.x,y-a.y)||1,ux=(x-a.x)/d,uy=(y-a.y)/d,X=x-ux*16,Y=y-uy*16;S.setAttribute('class','on '+k);
  L.setAttribute('d',`M${a.x} ${a.y}L${X} ${Y}M${x} ${y}L${X-uy*15-ux*8} ${Y+ux*15-uy*8}L${X+uy*15-ux*8} ${Y-ux*15-uy*8}Z`);const F=$('#fc');F.className=f?'on fc '+k:'';if(f){F.innerHTML=f.t;const w=F.offsetWidth/2+6;F.style.left=Math.max(w,Math.min(innerWidth-w,x))+'px';F.style.top=Math.max(8,y-74)+'px'}
  const u=h?.t?.u||0;if(hov!==u){document.querySelector('.over')?.classList.remove('over');hov=u;if(u)document.querySelector(`[data-u="${u}"]`)?.classList.add('over')}},
 end(x,y){S.setAttribute('class','');$('#fc').className='';document.querySelectorAll('.drop,.over,.mate').forEach(e=>e.classList.remove('drop','over','mate'));main();const h=hit(x,y);if(!h)return;if(h.syu)return doRally(p,h.syu,h.at);if(h.ren)return doFuse(p,m,h.t,h.ren);if(h.bad)return deny(null,G.targets(p).map(t=>`[data-u="${t.u}"]`).join());act(()=>G.attack(p,m,h.t))}}}
async function tapBack(p,b){if(p.i!==V&&!b.face)return;if(busy||SEL)return;if(p.i!==V||!G.canBack(p,b))return info(b.c);if(await dlg(big(b.c),[['発動する'],['とじる','s']])===0)act(()=>G.magic(p,b))}
async function tapMon(p,m){if(busy)return;if(SEL)return tapSac(m);if(p.i!==V)return m.face&&info(m.c);const b=[],f=[];
 const rl=m.face?G.rallies(p).filter(r=>r.l.includes(m)):[];for(const r of rl){b.push([`『${r.h.c.name}』を集結する`,'rn']);f.push(r.h)}
 if(m.face&&renOf(p,m).length){b.push(['錬成する','rn']);f.push('r')}
 if(G.canAttack(p,m)){b.push(['攻撃する']);f.push('a')}if(G.canTurn(p,m)){b.push([m.face?(m.pos==='atk'?'守備表示にする':'攻撃表示にする'):'反転召喚する','s']);f.push('t')}
 const why=f.includes('a')?'':whyAtk(p,m);b.push(['とじる','s']);if(!f.length)return info(m.c);const i=await dlg(`<div class=mn>${spr(m.c)}<div><h2>${furi(m.c.name)}</h2>${AT}${G.atk(m)}　${DF}${G.def(m)}</div></div>${why?`<p style="margin:0;font-size:16px;line-height:1.9;color:#ff9d90">${furi(why)}</p>`:''}`,b);if(i>=f.length)return;if(f[i].c)return doRally(p,f[i],-1);if(f[i]==='r')return tapFuse(p,m);if(f[i]==='t')return act(()=>G.flip(p,m),1);
 const ts=G.targets(p);let t=null;if(ts.length){const o=G.sneak(p,m)?[...ts,{no:'直接攻撃'}]:ts,k=await grid('攻撃する相手を選ぶ',o,true,m);if(k<0)return;t=ts[k]||null}act(()=>G.attack(p,m,t))}
$('#end').onclick=()=>{if(!busy){SE.play('end');phase('エンドフェイズ');resolveTurn()}};
// 音量と、対戦をやめる
$('#set').onclick=async()=>{if(SEL)return SEL.end(false);const p=dlg(`<h2>せってい</h2><label class=vol>${furi('BGM')}<input type=range min=0 max=100 value="${SE.vol.bgm*100}" data-v=bgm></label><label class=vol>${furi('効果音')}<input type=range min=0 max=100 value="${SE.vol.se*100}" data-v=se></label>`,G&&(!busy||NET)?[['とじる'],['対戦をやめる','s']]:[['とじる']]);
 document.querySelectorAll('[data-v]').forEach(e=>{e.oninput=()=>SE.setVol(e.dataset.v,e.value/100);e.onchange=()=>e.dataset.v==='se'&&SE.play('summon')});
 if(await p===1&&G&&(!busy||NET)&&await dlg(`<h2>${furi('対戦をやめますか?(負けになります)')}</h2>`,[['つづける'],['やめる','s']])===1){if(NET)return NET.quit();quit=true;G.winner=1;fail=new Over();resolveTurn()}};
// 対戦を始める。opt.deck=自分のカード(枚数 n つき)、opt.foe={name,deck,miss}、opt.look=スリーブ・マット・コイン、opt.sub=結果に出す文、opt.again=もう1回のボタン。終わると {win,quit,again,st} を返す。何も渡さなければ見本のデッキどうし
const setup=(opt,v)=>{V=v;OPT=opt;busy=true;SEL=null;MYT=false;PH='';fail=null;ST={};Object.assign(LOOK,opt.look);$('#mat').style.setProperty('--mat',`url(${LOOK.mat})`);requestAnimationFrame(layMat);LP=[START,START];seen=new Map();handN=[0,0];first=true;quit=false;last=null;aim=null;SE.music(['bgm/cyber44','bgm/fantasy12','bgm/8bit25'][Math.floor(Math.random()*3)]);$('#title').classList.remove('on')};
// 使う弾の絵だけ、対戦の前に読んでおく
const preArt=l=>new Set(l.flatMap(c=>[sheet(c)[0],...c.hr?[`images/${c.hr===1?'haryu':c.hr}.png`]:[]])).forEach(s=>{new Image().src=s});
const go=(opt={})=>{setup(opt,0);if(opt.deck)preArt([...opt.deck,...opt.foe.deck]);G=new Game(CARDS,ui,Object.assign(Object.create(AI),{miss:opt.foe?.miss||0}),undefined,opt.deck&&[opt.deck,opt.foe.deck]);window.G=G;return G.run(human).then(()=>opt.res)};
$('#start').onclick=()=>{SE.play('roar');DM.hub()};$('#tsp').onclick=()=>SE.play('roar');$('#set2').onclick=()=>$('#set').onclick();addEventListener('pointerdown',()=>{if(!G)SE.music('bgm/acoustic35')},{once:true});
$('#how').onclick=()=>dlg(`<div class=mn>${spr(BY.kuma)}<h2>${furi('溶岩トカゲが教えるあそび方')}</h2></div>`+furi(`<div class=big>${DM.open(4)?`<p><b>錬成召喚</b>：カードにかいてある2体が自分の場にいれば、指で重ねて墓地へ送り、控えのデッキから1体出せます。1ターンに1回です。</p>${rf(BY.suiran)}<p>手札やデッキに戻る時、錬成モンスターは控えに戻ります。</p>`:''}${DM.open(5)?`<p><b>集結召喚</b>：同じ仲間の印を持つ、生贄0のモンスターが3体ならぶと、控えのデッキから隊長が出ます。3体は場に残ります。仲間がへると、隊長も弱くなります。1ターンに1回です。</p>${rf(BY.daishogun)}`:''}<p>おたがいライフ${START}。相手のライフを0にするか、相手がデッキからドローできなくなったら勝ちです。</p><p><b>召喚</b>：1ターンに1回。「生贄1体・2体」のカードは、自分のモンスターを墓地へ送って召喚します。<b>生贄1体ならライフが300、2体なら800回復</b>します。</p><p><b>カードを見る</b>：どの画面でも、カードを長押しすると説明が出ます。</p><p><b>表示形式</b>：攻撃表示は攻撃力、守備表示は守備力で戦います。攻撃表示どうしなら攻撃力の低い方が破壊され、差のぶんライフが減ります。守備表示なら、破壊されてもライフは減りません。</p><p><b>リバース</b>：裏側守備表示のモンスターが表になった時に働く効果です。</p><p><b>魔法</b>：自分のターンに何枚でも使えます。</p><p><b>フェイズ</b>：メインフェイズに召喚や魔法、バトルフェイズに攻撃をします。攻撃のあとに手札を使うとメインフェイズ2になり、もう攻撃できません。</p><p><b>毒</b>：毒の付いたモンスターは、おたがいのターンの始めに攻撃力と守備力が500ずつ下がり、どちらかが0になると破壊されます。</p><p><b>罠</b>：先にセットしておき、次のターンから使えます。使える時に聞かれます。</p><p><b>魔法の種類</b>：<b>通常</b>は使ったら墓地へ。<b>装備</b>はモンスターに付けて残ります。<b>永続</b>は場に残ります。<b>速攻</b>は、セットしておけば相手に攻撃された時にも使えます。</p><p><b>罠の種類</b>：<b>通常</b>は1回きり。<b>永続</b>は場に残ります。<b>カウンター</b>は相手の魔法や罠を消し、カウンター罠でしか返せません。</p><p>先攻の最初のターンは、ドローと攻撃ができません。かわりに『ちびあわ』が1体つきます。手札はターンの終わりに6枚までです。</p><p><b>置く場所</b>：指をはなしたマスに置かれます。</p><p><b>光</b>：使える手札は浮いて光ります。攻撃できるモンスターは足元が光ります。生贄にできるモンスターの足元には、魔法陣が出ます。</p><p><b>ドラッグ</b>：手札を場へ引っぱると召喚・発動。自分のモンスターを相手へ引っぱると攻撃します。</p><p>モンスターの絵：Mokemo Factory<br>モンスターの一部・魔法・罠の絵：Dungeon Crawl Stone Soup (CC0)<br>BGM：魔王魂 https://maou.audio/</p></div>`),[['とじる','s']]);
// スマホの「戻る」でアプリが閉じないように。まわりの画面では1つもどる、対戦中は設定を開く
history.pushState(1,'');addEventListener('popstate',()=>{history.pushState(1,'');if($('#peek.on'))return $('#peek button').click();if($('#dlg').classList.contains('on'))return;if(SEL)return SEL.end(false);if(!DM.back()&&G)$('#set').onclick()});
// ---- アプリとして入れる・新しい版
const APP=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true,IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);let inst=null;
$('#inst').hidden=APP;addEventListener('beforeinstallprompt',e=>{e.preventDefault();inst=e});addEventListener('appinstalled',()=>{$('#inst').hidden=true});
$('#inst').onclick=async()=>{if(inst){const e=inst;inst=null;await e.prompt();return}
 const p=IOS?'<p>1. Safariでこのページを開く</p><p>2. 下の <b>共有ボタン</b>(四角から矢印が上に出ている印)をおす</p><p>3. <b>ホーム画面に追加</b> をえらんで、追加をおす</p>':'<p>1. Chromeでこのページを開く</p><p>2. 右上の <b>︙</b> をおす</p><p>3. <b>ホーム画面に追加</b>(または <b>アプリをインストール</b>)をおす</p>';dlg(furi(`<h2>アプリとして入れる</h2><div class=big>${p}</div>`),[['とじる']])};
const myV=document.querySelector('script[src^="ui.js"]').src.split('v=')[1];
async function newest(){const t=await(await fetch('./?n='+Date.now(),{cache:'no-store'})).text();return t.match(/ui\.js\?v=(\d+)/)?.[1]}
const reload=()=>location.replace(location.pathname+'?v='+Date.now());
$('#upd').onclick=async()=>{const w=$('#wait');w.classList.add('on');let v;try{v=await newest()}catch{}if(!v){w.classList.remove('on');return dlg(`<h2>${furi('インターネットにつながらないので、こうしんできません')}</h2>`,[['とじる']])}
 const er=await DM.beforeUpdate();if(er){w.classList.remove('on');return dlg(`<h2>${furi(er)}</h2>`,[['とじる']])}
 try{for(const x of await navigator.serviceWorker?.getRegistrations()||[])await x.unregister();for(const k of await caches.keys())if(k.startsWith('genso-efuda-'))await caches.delete(k)}catch{}reload()};
// タイトルにいる時に新しい版が出ていたら、自動で新しくする(対戦中はしない)
async function look(){if(G||document.querySelector('.hub')||!$('#title').classList.contains('on')||document.querySelector('#dlg.on'))return;try{const v=await newest();if(v&&v!==myV&&!G&&sessionStorage.getItem('ge_up')!==v){sessionStorage.setItem('ge_up',v);reload()}}catch{}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)look()});look();DM.ready();
if('serviceWorker'in navigator&&location.protocol!=='file:')addEventListener('load',async()=>{try{await navigator.serviceWorker.register('sw.js',{updateViaCache:'none'});const r=await navigator.serviceWorker.ready;setTimeout(()=>r.active.postMessage([...new Set([...performance.getEntriesByType('resource').map(e=>new URL(e.name)).filter(u=>u.origin===location.origin&&!u.pathname.includes('/bgm/')&&!u.pathname.endsWith('/sw.js')&&u.pathname!==location.pathname).map(u=>u.pathname),...['card-back.png','mat-hi-kuma.png','atk.svg','def.svg','summon.png','legend.png','finish.png','your_turn.png','enemy_turn.png','win.png','lose.png'].map(n=>new URL('images/'+n,location.href).pathname),...Object.values(ZK).map(z=>new URL(`images/zokusei/bg-${z[0]}.png`,location.href).pathname),...['fire','fire2','zap','zap2','poison','poison2','dark','dark2','wind','wind2','light','light2','dust','rock','gold','bubble','bubble2','spike'].map(n=>new URL(`images/fx/${n}.png`,location.href).pathname),...['coin-gin','coin-omote','coin-ura','mat-chi','mat-hi','mat-hikari','mat-kaze','mat-mizu','mat-yami','mcoin-fushi','mcoin-kuma','mcoin-ma','mcoin-ryu','mpack-kuma','mpack-ma','mpack-ryu','mpack-nushi','msleeve-nushi','msleeve-hydra','msleeve-joou','msleeve-kinoko','mcoin-nushi','mcoin-hydra','mpack-arumi','mpack-suiran','msleeve-suiran','msleeve-shippu','msleeve-washi','msleeve-guren','mcoin-suiran','mcoin-shippu','mat-suiran','sdeck-suiran','sdeck-okuma','sdeck-nushi','mat-numa','msleeve-fushi','msleeve-kuma','msleeve-ma','msleeve-otome','msleeve-ryu','msleeve-tengu','sleeve-dokuro','sleeve-hono','sleeve-kaminari','sleeve-mori','sleeve-oukan','sleeve-ryu','sleeve-taiyo','sleeve-tsuki','sleeve-yuki'].map(n=>new URL(`goods/${n}.png`,location.href).pathname),...['bg-battle','btn-dark','btn-gold','btn-red','logo-relic','panel','plate','slot-magic','slot-monster','torch'].map(n=>new URL(`ui/${n}.png`,location.href).pathname),...['claw','bite','hit'].map(n=>new URL(`images/fx/${n}.svg`,location.href).pathname)])]),1500)}catch{}});
