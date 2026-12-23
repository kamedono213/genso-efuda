const $=q=>document.querySelector(q),KC={モンスター:'#c9a35a',魔法:'#5fb3a1',罠:'#b5637f'};
const SPD=new URLSearchParams(location.search).has('fast')?0:1,wait=ms=>new Promise(r=>setTimeout(r,ms*SPD));
document.querySelectorAll('#title h1,#title button,#title .bx>div,#end').forEach(e=>e.innerHTML=furi(e.innerHTML));
$('#tsp').innerHTML=['fushi','ryu','ma','kuma'].map(k=>`<i class=sp style="background-size:${NSP*100}% 100%;background-position:${BY[k].sp/(NSP-1)*100}% 0"></i>`).join('');
let G=null,resolveTurn=null,busy=true,V=0;
const spr=c=>`<i class=sp style="background-size:${NSP*100}% 100%;background-position:${c.sp/(NSP-1)*100}% 0"></i>`;
const art=c=>`<div class="a ${c.t==='魔法'?'mg':c.t==='罠'?'tr':'mo'}"><div>${spr(c)}</div></div>`;
const sac=c=>c.t==='モンスター'?`生贄 ${c.s}`:(c.k==='通常'?'':c.k)+c.t;
function mini(c,m){const e=document.createElement('div');e.className='k';e.style.setProperty('--k',KC[c.t]);
 const mon=c.t==='モンスター';let v=mon?`⚔${c.p}<br>🛡${c.g}`:c.t,k='';
 if(m){const a=G.atk(m);v=m.pos==='atk'?`攻${a}`:`守${G.def(m)}`;k=m.pos==='atk'?(a>c.p?'up':a<c.p?'dn':''):(m.gup?'up':'')}
 e.innerHTML=art(c)+(m?'':(mon?`<span class="sc s${c.s}"><i>生贄</i>${c.s}</span>`:''))+(m&&m.pos==='def'?'<span class=q>守備</span>':'')+(m&&G.eq(m).length?'<span class=g style="top:auto;bottom:20px">装備</span>':'')+(m&&m.poison?'<span class=g>毒</span>':'')+`<div class="v ${k}">${v}</div>`;return e}
function unit(m){const c=m.c,e=document.createElement('div'),a=G.atk(m),d=G.def(m);e.className='u'+(m.pos==='def'?' df':'');
 e.innerHTML=spr(c)+(m.poison?'<b class=tg style="background:#7a3fa0">毒</b>':'')+(G.eq(m).length?'<b class="tg r">装備</b>':'')+`<div class=n><span class="${m.pos==='atk'?'on':''} ${a>c.p?'up':a<c.p?'dn':''}">⚔${a}</span><span class="${m.pos==='def'?'on':''} ${d>c.g?'up':''}">🛡${d}</span></div>`;return e}
// 長押しでカードを見る。長押しのあとのタップは無視する
function hold(e,c,tap){let t=0,done=false;const off=()=>clearTimeout(t);e.addEventListener('pointerdown',()=>{done=false;t=setTimeout(()=>{done=true;info(c)},420)});for(const x of['pointerup','pointerleave','pointercancel'])e.addEventListener(x,off);e.oncontextmenu=ev=>ev.preventDefault();e.onclick=()=>{if(done){done=false;return}tap()}}
function back(t){const e=document.createElement('div');e.className='k bk';e.textContent=t;return e}
const big=c=>`<div class=big style="--k:${KC[c.t]}">${art(c).replace('</div></div>','</div>'+(c.t==='モンスター'?`<span class="sc s${c.s}"><i>生贄</i>${c.s}</span>`:'')+'</div>')}<h3>${furi(c.name)}</h3><div class=i>${c.t==='モンスター'?furi(`${sac(c)}　攻撃力 ${c.p}　守備力 ${c.g}`):furi(sac(c))}</div>${c.tx?`<p>${furi(c.tx)}</p>`:''}</div>`;
const nm=i=>i===0?'あなた':'相手';
function draw(){if(!G)return;for(const p of G.P){const i=p.i===V?0:1;
 $('#b'+i).innerHTML=`<span>${nm(p.i)}</span><span class=lp>ライフ <b>${p.lp}</b></span><span class=r>${i?`手札 ${p.hand.length}　`:''}デッキ ${p.deck.length}　墓地 ${p.grave.length}</span>`;
 $('#b'+i).onclick=()=>p.grave.length&&view(`${nm(p.i)}の墓地`,p.grave.map(g=>g.c));
 const R=$('#m'+i),B=$('#r'+i);R.innerHTML=B.innerHTML='';
 p.mon.forEach(m=>{const s=document.createElement('div');s.className='slot';if(m){const e=m.face?unit(m):back(i?'セット':'セット');e.dataset.u=m.u;if(!i&&!busy&&G.canAttack(p,m))e.classList.add('go');if(m.face||!i)hold(e,m.c,()=>tapMon(p,m));s.append(e)}R.append(s)});
 p.back.forEach(b=>{const s=document.createElement('div');s.className='slot';if(b){const e=back(b.face||!i?b.c.name:'セットカード');if(b.face){e.style.background='#23262e';e.style.borderColor=KC[b.c.t]}if(!i&&!busy&&G.canBack(p,b))e.classList.add('go');e.onclick=()=>tapBack(p,b);s.append(e)}B.append(s)})}
 const H=$('#hand');H.innerHTML='';const me=G.P[V];for(const h of me.hand){const e=mini(h.c);if(!busy&&(G.canSummon(me,h)||G.canMagic(me,h.c)||G.canSet(me,h)))e.classList.add('go');hold(e,h.c,()=>tapHand(h));H.append(e)}
 $('#end').style.visibility=busy?'hidden':'visible'}
// 下から選ぶ小さい窓。戻り値は押したボタンの番号
function dlg(html,btns){return new Promise(r=>{const b=$('#dlg .bx');b.innerHTML=html;b.scrollTop=0;const w=document.createElement('div');w.className='bt';btns.forEach(([t,c],i)=>{const e=document.createElement('button');e.innerHTML=furi(t);if(c)e.className=c;e.onclick=()=>{$('#dlg').classList.remove('on');r(i)};w.append(e)});b.append(w);$('#dlg').classList.add('on')})}
const info=c=>dlg(big(c),[['とじる','s']]);
function grid(title,opts,cancel){return new Promise(r=>{const b=$('#dlg .bx');b.innerHTML=`<h2>${furi(title)}</h2>`;const g=document.createElement('div');g.className='op';const done=i=>{$('#dlg').classList.remove('on');r(i)};
 opts.forEach((o,i)=>{let e;if(o.no){e=document.createElement('button');e.className='t';e.innerHTML=furi(o.no)}else e=o.face===false&&G.ctrl(o)?.i!==V?back('セット'):mini(o.c,o.pos&&o.owner!==undefined?o:null);e.dataset.o=i;e.onclick=()=>done(i);g.append(e)});b.append(g);
 if(cancel){const e=document.createElement('button');e.className='s';e.textContent='やめる';e.onclick=()=>done(-1);b.append(e)}$('#dlg').classList.add('on')})}
function view(t,cs){const b=$('#dlg .bx');b.innerHTML=`<h2>${furi(t)}</h2>`;const g=document.createElement('div');g.className='list';cs.forEach(c=>{const e=mini(c);e.onclick=async()=>{await info(c);view(t,cs)};g.append(e)});b.append(g);const e=document.createElement('button');e.className='s';e.textContent='とじる';e.onclick=()=>$('#dlg').classList.remove('on');b.append(e);$('#dlg').classList.add('on')}
const log=t=>{$('#log span').innerHTML=furi(t)};
const ui={auto:false,draw:async()=>draw(),
 say:async t=>{log(t);draw();await wait(650)},
 hit:async(i,n)=>{draw();const e=$('#b'+(i===V?0:1)+' .lp');e.classList.add(n<0?'m':'p');log(`${nm(i)}のライフ ${n<0?'−':'+'}${Math.abs(n)}`);await wait(800);e.classList.remove('m','p')},
 show:async(c,t)=>{draw();$('#show .bx').innerHTML=`<h2>${furi(t)}</h2>`+big(c);$('#show').classList.add('on');await wait(1300);$('#show').classList.remove('on')},
 fight:async(m,t,i)=>{log(t?`${m.c.name} → ${t.face?t.c.name:'裏側守備表示のモンスター'}`:`${m.c.name}の直接攻撃`);draw();for(const x of[m,t])if(x)document.querySelector(`[data-u="${x.u}"]`)?.classList.add('fight');await wait(800)},
 turn:async i=>{busy=true;log(`${nm(i)}のターン`);draw();await wait(700)},
 pick:async(t,o,i)=>{return grid(t,o)},yes:async(t,c,i)=>{return await dlg(`<h2>${furi(t)}</h2>`+big(c),[['発動する'],['発動しない','s']])===0},
 over:async w=>{busy=true;draw();await dlg(`<h2 style="font-size:28px;text-align:center">${w===0?'勝ち！':'負け…'}</h2><p style="text-align:center;margin:0">${nm(0)} ${G.P[0].lp} ／ ${nm(1)} ${G.P[1].lp}</p>`,[['タイトルへ']]);G=null;$('#title').classList.add('on')}};
let fail=null;
async function act(f){if(busy)return;busy=true;draw();try{await f()}catch(e){fail=e;resolveTurn();return}busy=false;log('カードをタップ');draw()}
async function human(g,p){busy=false;log('カードをタップ');draw();await new Promise(r=>resolveTurn=r);busy=true;draw();if(fail){const e=fail;fail=null;throw e}}
async function tapHand(h){const p=G.P[V],c=h.c;if(busy)return info(c);const b=[],f=[];
 if(G.canSummon(p,h)){b.push([c.s?`生贄${G.need(p,c)}体で召喚する`:'召喚する']);f.push(true);b.push(['裏側守備表示でセット','s']);f.push(false)}
 if(G.canMagic(p,c)){b.push(['発動する']);f.push('m')}if(G.canSet(p,h)){b.push(['セットする']);f.push('s')}
 b.push(['とじる','s']);let why='';if(b.length===1)why=c.t==='モンスター'?(p.summoned?'召喚は1ターンに1回です':G.need(p,c)>G.mons(p).length?'生贄が足りません':'モンスターゾーンがいっぱいです'):c.t==='魔法'?(p.magic>=MAGIC_MAX?`魔法は1ターンに${MAGIC_MAX}枚までです`:'今は使えません'):'セットする場所がありません';
 const i=await dlg(big(c)+(why?`<p style="margin:0;color:#ff9d90">${furi(why)}</p>`:''),b);if(i>=f.length)return;
 if(f[i]==='m')return act(()=>G.magic(p,h));if(f[i]==='s')return act(()=>G.set(p,h));
 const of=[];while(of.length<G.need(p,c)){const o=G.mons(p).filter(m=>!of.includes(m)),k=await grid(`生贄を選ぶ(${of.length+1}体目)`,o,true);if(k<0)return;of.push(o[k])}
 act(()=>G.summon(p,h,f[i],of))}
async function tapBack(p,b){if(p.i!==V&&!b.face)return;if(busy||p.i!==V||!G.canBack(p,b))return info(b.c);if(await dlg(big(b.c),[['発動する'],['とじる','s']])===0)act(()=>G.magic(p,b))}
async function tapMon(p,m){if(p.i!==V)return m.face&&info(m.c);if(busy)return info(m.c);const b=[],f=[];
 if(G.canAttack(p,m)){b.push(['攻撃する']);f.push('a')}if(G.canTurn(p,m)){b.push([m.face?(m.pos==='atk'?'守備表示にする':'攻撃表示にする'):'反転召喚する','s']);f.push('t')}
 b.push(['とじる','s']);if(!f.length)return info(m.c);const i=await dlg(`<div class=mn>${spr(m.c)}<div><h2>${furi(m.c.name)}</h2>⚔${G.atk(m)}　🛡${G.def(m)}</div></div>`,b);if(i>=f.length)return;if(f[i]==='t')return act(()=>G.flip(p,m));
 const ts=G.targets(p);let t=null;if(ts.length){const k=await grid('攻撃する相手を選ぶ',ts,true);if(k<0)return;t=ts[k]}act(()=>G.attack(p,m,t))}
$('#end').onclick=()=>{if(!busy)resolveTurn()};
const go=()=>{V=0;$('#title').classList.remove('on');G=new Game(CARDS,ui,AI);window.G=G;G.run(human)};
$('#start').onclick=()=>go();
$('#deck').onclick=()=>view('デッキ(40枚)',CARDS.flatMap(c=>Array(c.n).fill(c)));
$('#how').onclick=()=>dlg(furi(`<h2>あそび方</h2><div class=big><p>おたがいライフ${START}。相手のライフを0にするか、相手がデッキからドローできなくなったら勝ちです。</p><p><b>召喚</b>：1ターンに1回。「生贄1体・2体」のカードは、自分のモンスターを墓地へ送って召喚します。<b>生贄1体につきライフが${OFFER}回復</b>します。</p><p><b>カードを見る</b>：場のモンスターや手札を長押しすると、カードの説明が出ます。</p><p><b>表示形式</b>：攻撃表示は攻撃力、守備表示は守備力で戦います。攻撃表示どうしなら攻撃力の低い方が破壊され、差のぶんライフが減ります。守備表示なら、破壊されてもライフは減りません。</p><p><b>リバース</b>：裏側守備表示のモンスターが表になった時に働く効果です。</p><p><b>魔法</b>：<b>1ターンに${MAGIC_MAX}枚まで</b>。</p><p><b>罠</b>：先にセットしておき、次のターンから使えます。使える時に聞かれます。</p><p><b>魔法の種類</b>：<b>通常</b>は使ったら墓地へ。<b>装備</b>はモンスターに付けて残ります。<b>永続</b>は場に残ります。<b>速攻</b>は、セットしておけば相手に攻撃された時にも使えます。</p><p><b>罠の種類</b>：<b>通常</b>は1回きり。<b>永続</b>は場に残ります。<b>カウンター</b>は相手の魔法や罠を消し、カウンター罠でしか返せません。</p><p>最初のターンは攻撃できません。</p><p>モンスターの絵：Mokemo Factory<br>魔法・罠の絵：Dungeon Crawl Stone Soup (CC0)</p></div>`),[['とじる','s']]);
$('#upd').onclick=async()=>{try{const r=await navigator.serviceWorker?.getRegistrations();for(const x of r||[])await x.unregister();for(const k of await caches?.keys()||[])await caches.delete(k)}catch{}location.replace(location.pathname+'?v='+Date.now())};
