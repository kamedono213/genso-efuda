// モンスターレリックの対戦の決まり。画面とは分けてあり、自動対戦のテストにも使う
const START=8000,SLOTS=5,HAND_MAX=6;
class Over extends Error{}
class Game{
 constructor(cards,ui,ai,rnd=Math.random,decks){this.C=cards;this.ui=ui;this.ai=ai;this.rnd=rnd;this.uid=1;this.turn=0;this.active=0;this.winner=null;
  const all=[0,1].map(i=>(decks?.[i]||cards).flatMap(c=>Array.from({length:c.n},()=>({c,u:this.uid++}))));
  this.P=[0,1].map(i=>({i,lp:START,deck:this.shuffle(all[i].filter(h=>!h.c.ex)),ex:all[i].filter(h=>h.c.ex),ren:0,syu:0,hand:[],mon:Array(SLOTS).fill(null),back:Array(SLOTS).fill(null),grave:[],summoned:false,magic:0,stop:false,nodir:false,traps:0}))}
 shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(this.rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 foe(p){return this.P[1-p.i]}
 mons(p){return p.mon.filter(Boolean)}
 up(p,id){return this.mons(p).some(m=>m.face&&(!id||m.c.id===id))}
 atk(m){let v=m.c.p+m.up;for(const b of this.eq(m))v+={ihin:600,yari:300,yoroi:400,okan:600,kazakiri:400,dokujin:300,mitsumata:m.c.a==='水'?600:400,ougama:400}[b.c.id]||0;{const q=this.ctrl(m),o=q&&this.foe(q);if(m.c.id==='shirokuma'&&o?.gone===this.turn)v+=700;if(m.c.id==='harisen'&&o?.hand.length>=4)v+=400;if(m.c.id==='ushio'&&m.born===this.turn)v+=600}if(m.c.id==='kabuto'){const q=this.ctrl(m);if(q&&this.mons(q).some(x=>x.face&&x.c.a==='風'))v+=600}if(this.ctrl(m)){const q=this.ctrl(m),o=this.mons(q).filter(x=>x!==m&&x.face);if(m.c.sq)v+=m.c.q*Math.min(3,o.filter(x=>this.kin(m.c.sq,x)).length);if(m.c.id==='koakuma'&&o.some(x=>x.c.f==='からくり'))v+=400;if(m.c.id==='kihei'&&q.lp<this.foe(q).lp)v+=400;if(m.c.a==='光')v+=200*o.filter(x=>x.c.id==='shishizo').length;if(m.c.a==='闇')v+=200*o.filter(x=>x.c.id==='yukishi').length;if(m.c.id==='ougamabito')v+=100*Math.min(6,this.foe(q).grave.filter(x=>x.c.t==='モンスター').length)}if(m.c.id==='sasori')v+=Math.min(900,300*this.sick().length);if(m.half)v=Math.floor(v/2);return Math.max(0,v)}
 def(m){const p=this.ctrl(m);let v=m.c.g+m.gup;for(const b of this.eq(m))v+={ihin:300,yoroi:400}[b.c.id]||0;if(p&&p.back.some(b=>b&&b.face&&b.c.id==='mihari'))v+=400;return Math.max(0,v)}
 // 集結の仲間か(仲間の印か、決まったカードの id)
 kin(q,m){return m.c.f===q||m.c.id===q}
 // 毒の付いたモンスター。p を渡せば、その人の場だけ
 sick(p){return(p?[p]:this.P).flatMap(q=>this.mons(q)).filter(m=>m.poison)}
 // 毒を付ける。何体いても、知らせは1回
 async poisonAll(p,list){const o=list.filter(m=>m&&this.ctrl(m)&&m.face&&!m.poison);if(!o.length)return;if(this.up(p,'hasu')){await this.say('浄化の蓮が毒を防いだ');return}const w=this.toxin();for(const m of o){m.poison=true;m.up-=w;m.gup-=w;m.pz=w}await this.say(o.length>1?'モンスターに毒が広がった':`${o[0].c.name}に毒が付いた`);await this.wilt(o)}
 // 毒で1回に下がる数 / 攻撃力か守備力が0になった子を破壊する
 toxin(){return this.P.some(q=>q.back.some(b=>b&&b.face&&b.c.id==='numa'))?800:500}
 async wilt(o){await this.ui.draw();for(const m of o)if(this.ctrl(m)&&m.poison&&(this.atk(m)<=0||this.def(m)<=0))await this.destroy(m)}
 // 相手のモンスター1体を選んで毒を付ける
 async sting(p){const f=this.foe(p),o=this.mons(f).filter(m=>m.face&&!m.poison);if(!o.length)return;const x=await this.pick(p,'毒を付けるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));await this.poisonAll(f,[x])}
 vs(m,t){return this.eq(m).some(b=>b.c.id==='yari')&&t&&t.c.s>0&&!t.c.ex?500:m.c.id==='ofuda'&&t?.pos==='def'?600:0}
 // 攻撃する前の見こみ [自分の数, 相手の数]。攻めの毒・守りの毒で下がる分も入れる(罠は入れない)
 fang(m){return m.c.id==='dokuhebi'||this.eq(m).some(b=>b.c.id==='dokujin')}
 bait(m){return m.c.id==='maimai'}
 duel(m,t){const w=this.toxin(),o=this.ctrl(m),q=this.ctrl(t),can=(x,p)=>x.face&&!x.poison&&!(p&&this.up(p,'hasu')),pt=this.fang(m)&&can(t,q),pm=this.bait(t)&&t.face&&can(m,o);
  const dn=pt&&(this.atk(t)<=w||this.def(t)<=w);if(dn)return[9999,0];if(pm&&(this.atk(m)<=w||this.def(m)<=w))return[0,9999];
  return[Math.max(0,this.atk(m)-(pm?w:0))+(m.c.id==='shishi'?300:0)+this.vs(m,t),t.pos==='atk'?Math.max(0,this.atk(t)-(pt?w:0))+this.vs(t,m):Math.max(0,this.def(t)-(pt?w:0))]}
 // 守備表示の相手をこえた分もダメージになるか
 pierce(m){return m.c.id==='ushio'&&m.born===this.turn||m.c.id==='inoshishi'||m.c.id==='kyozo'||m.drill||this.eq(m).some(b=>b.c.id==='okan')}
 ctrl(m){return this.P.find(p=>p.mon.includes(m))}
 async say(t){await this.ui.say(t)}
 async pick(p,title,opts,ai){if(!opts.length)return null;const i=this.human(p)?await this.ui.pick(title,opts,p.i):ai();return opts[i]??null}
 async yes(p,title,card,ai=()=>true){return this.human(p)?await this.ui.yes(title,card,p.i):ai()&&!this.slip(p)}
 // うっかり(弱いCPUほど多い)
 slip(p){const m=this.ai.miss||0;return m>0&&this.rnd()<m}
 human(p){return !this.ui.auto&&(this.two||p.i===0)}
 toMain2(p){p.main2=true}
 // 2台対戦(two)では、見る人で呼び方が変わるので、番号の印だけ入れておく(net.js の loc で直す)
 name(p){return this.two?'\u0001'+p.i:p.i===0?'あなた':'相手'}
 async damage(p,n){if(n<=0)return;p.lp=Math.max(0,p.lp-n);await this.ui.hit(p.i,-n);if(p.lp<=0)this.end(1-p.i)}
 // 巻き返しの札に共通の力: ライフが相手より少なければ1枚ドロー
 async comeback(p){if(p.lp>=this.foe(p).lp||!p.deck.length)return false;this.draw(p);await this.say(`${this.name(p)}は1枚ドローした`);return true}
 async heal(p,n){p.lp+=n;await this.ui.hit(p.i,n)}
 end(w){this.winner=w;throw new Over()}
 eq(m){return this.P.flatMap(q=>q.back.filter(b=>b&&b.eq===m.u))}
 leave(p,m){p.mon[p.mon.indexOf(m)]=null;for(const q of this.P)q.back.forEach((b,i)=>{if(b&&b.eq===m.u){q.back[i]=null;q.grave.push({c:b.c,u:b.u})}})}
 draw(p,n=1){for(let k=0;k<n;k++){if(!p.deck.length)this.end(1-p.i);p.hand.push(p.deck.shift())}}
 // 墓地へ送る。骨鹿だけは、どこから送られても手札に戻る
 bury(o,x){(x.c.id==='fushi'?o.hand:o.grave).push(x)}
 toGrave(m){const o=this.P[m.owner];if(!m.c.tok)this.bury(o,{c:m.c,u:this.uid++})}
 // 場をはなれたモンスターを、持ち主の手札(またはデッキの上・下)へ。錬成モンスターは控えに戻る
 home(m,to){const o=this.P[m.owner],h={c:m.c,u:this.uid++};if(m.c.tok)return;if(m.c.ex)o.ex.push(h);else if(to==='top')o.deck.unshift(h);else if(to==='under')o.deck.push(h);else o.hand.push(h)}
 near(a,at){const o=[2,1,3,0,4].filter(i=>a[i]===null);return o.length?at>=0?o.sort((x,y)=>Math.abs(x-at)-Math.abs(y-at))[0]:o[0]:-1}
 put(p,c,o={},at){const i=this.near(p.mon,at);if(i<0)return null;const m={c,u:this.uid++,owner:p.i,pos:'atk',face:true,up:0,gup:0,attacks:0,lock:0,poison:false,born:this.turn,moved:false,...o};p.mon[i]=m;return m}
 async addPoison(m){const p=this.ctrl(m);if(p)await this.poisonAll(p,[m])}
 async destroy(m){const p=this.ctrl(m);if(!p)return;
  for(const q of this.P){const i=q.back.findIndex(b=>b&&b.eq===m.u&&b.c.id==='migawari');if(i>=0){const b=q.back[i];q.back[i]=null;q.grave.push({c:b.c,u:b.u});await this.say(`${b.c.name}が${m.c.name}のかわりに破壊された`);return}}
  const heir=this.eq(m).some(b=>b.c.id==='ihin');this.leave(p,m);this.toGrave(m);await this.say(`${m.c.name}が破壊された`);
  const id=m.c.id;
  if(id==='hebi')for(let k=0;k<2;k++)this.put(p,this.C.find(c=>c.id==='kubi'),{pos:'def'});
  if(id==='fushi')await this.say('火ともしの骨鹿は手札に戻った');
  if(id==='kurage'){this.draw(p);await this.say('水晶クラゲの力で1枚ドローした')}
  if(id==='nezumi')await this.sting(p);
  if(id==='shinju')await this.heal(p,800);
  if(id==='konomi'){const o=p.grave.filter(g=>g.c.t==='モンスター'&&g.c.s===0&&g.c.id!=='konomi');if(o.length){const x=await this.pick(p,'手札に戻すモンスター',o,()=>this.ai.best(this,p,o));p.grave.splice(p.grave.indexOf(x),1);p.hand.push(x);await this.say(`${x.c.name}を手札に戻した`)}}
  if(id==='honehei')await this.dig(p,5,c=>c.f==='骨'&&!c.ex,'手札に加える『骨』');if(id==='onibi')await this.back0(p,c=>c.f==='おばけ');
  if(id==='suisho3'){const o=p.grave.filter(g=>g.c.a==='光'&&!g.c.ex&&g.c.id!=='suisho3');if(o.length){const x=await this.pick(p,'手札に戻すモンスター',o,()=>this.ai.best(this,p,o));p.grave.splice(p.grave.indexOf(x),1);p.hand.push(x);await this.say(`${x.c.name}を手札に戻した`)}}
  if(id==='yoru'){const f=this.foe(p);if(f.hand.length){const h=await this.pick(f,'捨てる手札を選ぶ',[...f.hand],()=>this.ai.worst(this,f));f.hand.splice(f.hand.indexOf(h),1);this.bury(f,h);await this.say(`${this.name(f)}は手札を1枚捨てた`)}}
  if(heir){this.draw(p);await this.say('古兵の遺品の力で1枚ドローした')}}
 // 使った札を相手が消せるか。消されたらtrue(カウンターにはカウンターだけで返せる)
 async negated(p,c){const f=this.foe(p);
  if(c.t==='魔法'&&this.sick(p).length&&await this.trap(f,'gaeshi',`相手が「${c.name}」を発動しました。カウンター罠を発動しますか?`)){await this.say(`${c.name}は無効になった`);return true}
  if(c.t==='魔法'&&this.up(f)&&await this.trap(f,'sakanami',`相手が「${c.name}」を発動しました。カウンター罠を発動しますか?`)){const o=this.mons(f).filter(m=>m.face),x=await this.pick(f,'手札に戻す自分のモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)<this.atk(a)?b:a)));await this.toHand(f,x);await this.say(`${c.name}は無効になった`);return true}
  if(c.t==='魔法'){if(f.lp<=500||!await this.trap(f,'dokuro',`相手が「${c.name}」を発動しました。カウンター罠を発動しますか?`,()=>f.lp>1200))return false;await this.damage(f,500)}
  else if(this.mons(f).some(m=>m.face&&m.c.a==='風')&&await this.trap(f,'kago',`相手が「${c.name}」を発動しました。カウンター罠を発動しますか?`));
  else{if(f.lp<=500||!await this.trap(f,'chikai',`相手が「${c.name}」を発動しました。カウンター罠を発動しますか?`,()=>f.lp>1200))return false;await this.damage(f,500)}
  await this.say(`${c.name}は無効になった`);return true}
 async trap(p,id,q,ai){if(this.atkr?.c.id==='tenrin'&&this.ctrl(this.atkr)!==p)return false;const i=p.back.findIndex(b=>b&&!b.face&&b.c.id===id&&b.set<this.turn);if(i<0||(this.up(this.foe(p),'ma')&&p.traps>=1))return false;const b=p.back[i];if(!await this.yes(p,q,b.c,ai))return false;
  p.traps++;if(b.c.k==='永続')b.face=true;else{p.back[i]=null;p.grave.push({c:b.c,u:b.u})}
  await this.ui.show(b.c,`${this.name(p)}の${b.c.k==='通常'?'':b.c.k}罠`);
  if(await this.negated(p,b.c)){if(b.face){p.back[p.back.indexOf(b)]=null;p.grave.push({c:b.c,u:b.u})}return false}return true}
 // 攻撃された時に、セットてある速攻魔法で返す
 async quick(p,m,t){for(const id of['ho','michi']){const b=p.back.find(b=>b&&!b.face&&b.c.id===id&&b.set<this.turn);if(!b||!this.up(p))continue;
   const lose=t&&t.face&&(t.pos==='atk'?this.atk(m)>this.atk(t):this.atk(m)>this.def(t));
   if(await this.yes(p,`${m.c.name}が攻撃してきました。速攻魔法を発動しますか?`,b.c,()=>lose&&(id==='michi'||(t.pos==='atk'&&this.atk(m)<this.atk(t)+700))))await this.magic(p,b,t)}}
 need(p,c){return c.id==='ryu'&&p.grave.length>=10?1:c.s}
 // 生贄にできるモンスター。ラッパで集まった『ちびあわ』は、そのターンはできない
 offer(p){return this.mons(p).filter(m=>m.fresh!==this.turn)}
 canSummon(p,h){const s=h.c.t==='モンスター'?this.need(p,h.c):0;return h.c.t==='モンスター'&&this.canCall(p)&&this.offer(p).length>=s&&(s>0||p.mon.includes(null))}
 // 場のモンスターを持ち主の手札に戻す(3弾の柱)。戻ると得をする子と、深海の神殿もここで働く
 async toHand(p,m){await this.ui.tide?.(m,p.i);this.leave(p,m);if(m.c.tok)return this.ui.draw();const o=this.P[m.owner],f=this.foe(p);this.home(m);p.gone=this.turn;await this.ui.draw();
  if(m.c.id==='kani')await this.heal(o,1000);if(m.c.id==='tobi'&&o.deck.length){this.draw(o);await this.say('飛魚の力で1枚ドローした')}
  const k=f.back.filter(b=>b&&b.face&&b.c.id==='shinden').length;if(k)await this.damage(p,400*k)}
 // 相手の表側表示モンスター1体(ok で絞る)を選んで手札に戻す
 async tide(p,ok=()=>true,title='手札に戻す相手のモンスター'){const f=this.foe(p),o=this.mons(f).filter(m=>m.face&&ok(m));if(!o.length)return;const x=await this.pick(p,title,o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));await this.toHand(f,x);await this.say(`${x.c.name}は手札に戻された`)}
 // 相手の魔法・罠1枚を手札に戻す
 async tideBack(p){const f=this.foe(p),o=f.back.filter(Boolean);if(!o.length)return;const x=await this.pick(p,'手札に戻す相手の魔法・罠',o.map((b,i)=>({no:b.face?b.c.name:`セットカード ${i+1}`,b})),()=>0);f.back[f.back.indexOf(x.b)]=null;f.hand.push({c:x.b.c,u:this.uid++});await this.say('魔法・罠カードを手札に戻した')}
 // まだ召喚できるか。ふつうは1ターンに1回。more=もう1度召喚できる回数、大海獣がいれば2回まで
 canCall(p){return !p.summoned||p.more>0||((p.calls||0)<2&&this.up(p,'kaiou'))}
 async again(p){p.more=(p.more||0)+1;await this.say('もう1度召喚できる')}
 async discard(f){if(!f.hand.length)return;const h=await this.pick(f,'捨てる手札を選ぶ',[...f.hand],()=>this.ai.worst(this,f));f.hand.splice(f.hand.indexOf(h),1);this.bury(f,h);await this.say(`${this.name(f)}は手札を1枚捨てた`)}
 // デッキの上n枚から条件に合う1枚を手札へ。残りは下へ
 async dig(p,n,ok,t){const a=p.deck.splice(0,n),o=a.filter(h=>ok(h.c));const x=await this.pick(p,t,o,()=>this.ai.best(this,p,o));if(x)p.hand.push(x);p.deck.push(...a.filter(y=>y!==x));await this.say(x?`${this.name(p)}は1枚手札に加えた`:'合うカードがなかった')}
 async onFlip(m){const p=this.ctrl(m);if(p&&m.c.id==='uranai'){await this.say('うらないガメの「リバース」');await this.dig(p,5,c=>c.t==='魔法','手札に加える魔法')}
  if(p&&m.c.id==='uzu'){await this.say('渦の精の「リバース」');this.leave(p,m);this.P[m.owner].deck.push({c:m.c,u:this.uid++});await this.ui.draw();const f=this.foe(p),o=this.mons(f);if(o.length){const x=await this.pick(p,'手札に戻す相手のモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));await this.toHand(f,x);await this.say(`${x.face?x.c.name:'裏側守備表示のモンスター'}を手札に戻した`)}}
  if(p&&m.c.id==='kinoko'){await this.say('胞子茸の「リバース」');await this.poisonAll(this.foe(p),this.mons(this.foe(p)))}}
 // ---- 錬成召喚(4弾): 自分の場の決まった2体を重ねて墓地へ送り、控えのデッキから1体出す。1ターンに1回。ふつうの召喚とは別
 fits(q,m){return m.face&&!m.c.ex&&(q===m.c.a||q===m.c.id||q==='#'+m.c.f)}
 fusions(p){if(p.ren||!p.ex.length)return[];const o=this.mons(p),r=[],seen=new Set;for(const h of p.ex){if(seen.has(h.c.id))continue;seen.add(h.c.id);if(!h.c.re)continue;const[x,y]=h.c.re;for(let i=0;i<o.length;i++)for(let j=i+1;j<o.length;j++){const a=o[i],b=o[j];if((this.fits(x,a)&&this.fits(y,b))||(this.fits(x,b)&&this.fits(y,a)))r.push({h,a,b})}}return r}
 async fuse(p,h,a,b){const at=p.mon.indexOf(b),cs=[a.c.id,b.c.id];p.ren++;await this.ui.fuse?.(a,b,h.c,p.i);
  for(const m of[a,b]){this.leave(p,m);this.toGrave(m)}p.ex.splice(p.ex.indexOf(h),1);const m=this.put(p,h.c,{},at);await this.ui.show(h.c,`${this.name(p)}が錬成召喚した`);
  for(const id of cs){if(id==='aocho'&&p.deck.length){this.draw(p);await this.say('青葉の蝶の力で1枚ドローした')}if(id==='hitsuji')await this.heal(p,1200);if(id==='oushi'){m.up+=500;m.drill=true}if(id==='tsumuji')await this.tideBack(p);if(id==='hifuki')await this.damage(this.foe(p),700);if(id==='lens'&&p.deck.length){this.draw(p);await this.say('金の目玉の力で1枚ドローした')}if(id==='tateita')m.shield=(m.shield||0)+1;if(id==='tettsui')m.drill=true;if(id==='kabocha')await this.heal(p,1000);if(id==='honehebi')await this.regain(p,c=>c.f==='骨'&&c.id!=='honehebi')}
  m.parts=cs.filter(id=>['tateita','tettsui','oushi'].includes(id))
  await this.arrive(p,m,false,true)}
 // ---- 集結召喚(5弾): 同じ仲間の生贄0が3体ならぶと、控えのデッキから隊長が出る。3体は残る。1ターンに1回
 rallies(p){if(p.syu||!p.mon.includes(null))return[];const seen=new Set,r=[];for(const h of p.ex){if(!h.c.sq||seen.has(h.c.id))continue;seen.add(h.c.id);const l=this.mons(p).filter(m=>m.face&&!m.c.ex&&m.c.s===0&&this.kin(h.c.sq,m));if(l.length>=3)r.push({h,l:l.slice(0,3)})}return r}
 async rally(p,h,at){const r=this.rallies(p).find(r=>r.h===h);if(!r)return;p.syu++;await this.ui.rally?.(r.l,h.c,p.i);p.ex.splice(p.ex.indexOf(h),1);const m=this.put(p,h.c,{},at);await this.ui.show(h.c,`${this.name(p)}が集結召喚した`);await this.arrive(p,m,false,false)}
 // 墓地の生贄0を、守備表示で特殊召喚する。力(召喚に成功した時)は働かない
 async back0(p,ok,k=1){for(let i=0;i<k;i++){const o=p.grave.filter(g=>g.c.t==='モンスター'&&g.c.s===0&&!g.c.ex&&ok(g.c));if(!o.length||!p.mon.includes(null))return;const x=await this.pick(p,'守備表示で出すモンスター',o,()=>o.indexOf(o.reduce((a,b)=>b.c.p>a.c.p?b:a)));p.grave.splice(p.grave.indexOf(x),1);this.put(p,x.c,{pos:'def'});await this.say(`${x.c.name}が戻ってきた`)}}
 // 墓地のモンスター1体を手札に / 墓地のモンスターを古い順にデッキの下へ(戻した数を返す)
 async regain(p,ok){const o=p.grave.filter(g=>g.c.t==='モンスター'&&!g.c.ex&&ok(g.c));if(!o.length)return;const x=await this.pick(p,'手札に戻すモンスター',o,()=>this.ai.best(this,p,o));p.grave.splice(p.grave.indexOf(x),1);p.hand.push(x);await this.say(`${x.c.name}を手札に戻した`)}
 dead(p){return p.grave.filter(g=>g.c.t==='モンスター'&&!g.c.ex)}
 under(p,k){const l=this.dead(p).slice(0,k);for(const x of l){p.grave.splice(p.grave.indexOf(x),1);p.deck.push(x)}return l.length}
 // 赤い月: 場の1体と墓地の1体でできる錬成
 moons(p){const r=[];if(!p.mon.includes(null))return r;const seen=new Set;for(const h of p.ex){if(!h.c.re||seen.has(h.c.id))continue;seen.add(h.c.id);const[x,y]=h.c.re;for(const a of this.mons(p)){const ids=new Set;for(const g of this.dead(p)){const b={c:g.c,face:true};if(ids.has(g.c.id)||!((this.fits(x,a)&&this.fits(y,b))||(this.fits(x,b)&&this.fits(y,a))))continue;ids.add(g.c.id);r.push({h,a,g})}}}return r}
 async breakBack(p,k){const f=this.foe(p);for(let i=0;i<k;i++){const o=f.back.filter(Boolean);if(!o.length)return;const x=await this.pick(p,'破壊するカードを選ぶ',o.map((b,i)=>({no:b.face?b.c.name:`セットカード ${i+1}`,b})),()=>0);f.back[f.back.indexOf(x.b)]=null;f.grave.push({c:x.b.c,u:x.b.u});await this.say(`${x.b.c.name}を破壊した`)}}
 async guard(m){if(m.pos==='atk'){m.pos='def';await this.ui.draw()}}
 async summon(p,h,face,offers,at){
  for(const m of offers){this.leave(p,m);this.toGrave(m)}
  for(const m of offers)if(m.c.id==='hinoko'){this.draw(p);await this.say('火炎コウモリの力で1枚ドローした')}else if(m.c.id==='borei')await this.sting(p);else if(m.c.id==='suirei')await this.tide(p);else if(m.c.id==='honeuo'){const o=this.P[m.owner],i=o.grave.map(g=>g.c.id).lastIndexOf('honeuo');if(i>=0){o.hand.push(o.grave.splice(i,1)[0]);await this.say('骨魚は手札に戻った')}}
  // 生贄召喚の回復: 1体なら300、2体なら合計800
  if(offers.length)await this.heal(p,offers.length>1?800:300);
  p.hand.splice(p.hand.indexOf(h),1);if(p.summoned&&!((p.calls||0)<2&&this.up(p,'kaiou')))p.more--;p.summoned=true;p.calls=(p.calls||0)+1;
  const m=this.put(p,h.c,face?{}:{face:false,pos:'def'},at);
  if(!face){await this.say(`${this.name(p)}はモンスターをセットした`);return}
  await this.ui.show(h.c,`${this.name(p)}が召喚した`);
  await this.arrive(p,m,h.c.s>0)}
 // 表側で出た後: 相手の罠 → 出た時の力。big=生贄召喚 ren=錬成召喚
 async arrive(p,m,big,ren){const h={c:m.c},f=this.foe(p),bigs=q=>this.mons(q).filter(x=>x.c.s>0&&!x.c.ex);
  if(ren&&await this.trap(f,'kuzushi',`相手が${h.c.name}を錬成召喚しました。罠カードを発動しますか?`)){await this.ui.tide?.(m,f.i);this.leave(p,m);this.home(m);await this.say(`${h.c.name}は控えに戻された`);return}
  if(big&&await this.trap(f,'jiware',`相手が${h.c.name}を生贄召喚しました。罠カードを発動しますか?`,()=>bigs(p).length>bigs(f).length)){for(const x of [...bigs(p),...bigs(f)])await this.destroy(x);await this.comeback(f);if(!this.ctrl(m))return}
  if(big&&await this.trap(f,'oonuma',`相手が${h.c.name}を生贄召喚しました。罠カードを発動しますか?`)){await this.poisonAll(p,this.mons(p));if(f.deck.length)this.draw(f);if(!this.ctrl(m))return}
  if(big&&await this.trap(f,'uzushio',`相手が${h.c.name}を生贄召喚しました。罠カードを発動しますか?`)){await this.toHand(p,m);await this.say(`${h.c.name}は手札に戻された`);return}
  if(await this.trap(f,'sabi',`相手が${h.c.name}を出しました。罠カードを発動しますか?`,()=>h.c.s>0||h.c.p>=1700)){m.up-=600;m.gup-=600;await this.say(`${h.c.name}はさびついた`)}
  if(!h.c.s&&!h.c.ex&&await this.trap(f,'odorokashi',`相手が${h.c.name}を出しました。罠カードを発動しますか?`,()=>h.c.p>=1700||this.mons(p).length===1)){await this.toHand(p,m);await this.say(`${h.c.name}はおどろいて手札に戻った`);return}
  // 毒溜まり: もう表なら自動、伏せてあれば聞く
  if(f.back.some(b=>b&&b.face&&b.c.id==='tamari')||await this.trap(f,'tamari',`相手が${h.c.name}を召喚しました。罠カードを発動しますか?`)){const b=f.back.find(b=>b&&b.face&&b.c.id==='tamari');if(b&&!m.poison&&!this.up(p,'hasu')&&(b.used=(b.used||0)+1)>1){f.back[f.back.indexOf(b)]=null;f.grave.push({c:b.c,u:b.u})}await this.poisonAll(p,[m]);if(!this.ctrl(m))return}
  if(await this.trap(f,'tsuru',`相手が${h.c.name}を召喚しました。罠カードを発動しますか?`,()=>h.c.s>0||h.c.p>=1700)){m.lock=this.turn+2;await this.guard(m);await this.say(`${h.c.name}はつる草につかまった`)}
  if(big&&await this.trap(f,'kyuden','相手が生贄召喚しました。罠カードを発動しますか?'))await this.damage(p,1000);
  if(f.grave.some(g=>g.c.t==='モンスター'&&!g.c.ex)&&await this.trap(f,'ryuki',`相手が${h.c.name}を召喚しました。罠カードを発動しますか?`,()=>h.c.s>0||h.c.p>=1500)){const o=f.grave.filter(g=>g.c.t==='モンスター'&&!g.c.ex),x=await this.pick(f,'デッキの下に戻すモンスター',o,()=>0);f.grave.splice(f.grave.indexOf(x),1);f.deck.push(x);await this.toHand(p,m);await this.say(`${h.c.name}は手札に戻された`);return}
  await this.onSummon(p,m)}
 async onSummon(p,m){const f=this.foe(p),big=()=>{const o=this.mons(f);return o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a))};
  switch(m.c.id){
  case'kodama':await this.dig(p,5,c=>c.t==='モンスター'&&c.a==='風','手札に加える風のモンスター');break;
  case'kugutsu':case'mihariban':{const o=p.hand.filter(x=>x.c.f===m.c.f&&x.c.t==='モンスター'&&!x.c.s&&(m.c.id!=='kugutsu'||x.c.p<=1300));if(o.length&&p.mon.includes(null)&&await this.yes(p,`手札から『${m.c.f}』を特殊召喚しますか?`,m.c,()=>true)){const x=await this.pick(p,'場に出すモンスター',o,()=>this.ai.best(this,p,o));p.hand.splice(p.hand.indexOf(x),1);this.put(p,x.c,m.c.id==='kugutsu'?{pos:'def'}:{});await this.say(`${x.c.name}もやって来た`)}}break;
  case'denki':{const o=this.mons(f).filter(x=>x.face);if(o.length){const x=await this.pick(p,'しびれさせるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));x.lock=Math.max(x.lock,this.turn+1);x.zap=this.turn+1;await this.say(`${x.c.name}はしびれて動けない`)}}break;
  case'yukiobake':{const o=this.mons(f).filter(x=>x.face);if(o.length){const x=await this.pick(p,'弱らせるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));x.up-=600;x.tmp=(x.tmp||0)-600;x.gup-=600;x.gtmp=(x.gtmp||0)-600;await this.say(`${x.c.name}は寒くて弱った`)}}break;
  case'harapeko':if(f.grave.length){const x=await this.pick(p,'デッキの下に戻す相手のカード',[...f.grave],()=>this.ai.best(this,f,f.grave));f.grave.splice(f.grave.indexOf(x),1);(x.c.ex?f.ex:f.deck).push(x);m.up+=400;await this.say(`${m.c.name}は${x.c.name}を食べた`)}break;
  case'honekomori':await this.back0(p,c=>c.f==='骨'&&c.p<=1500);break;
  case'honemajutsu':await this.back0(p,c=>c.f==='骨');break;
  case'majokko':{const o=p.grave.filter(g=>g.c.t==='魔法');if(o.length){const x=await this.pick(p,'デッキの一番上に戻す魔法',o,()=>o.length-1);p.grave.splice(p.grave.indexOf(x),1);p.deck.unshift(x);await this.say(`${x.c.name}をデッキの上に戻した`)}}break;
  case'usagi':await this.dig(p,4,c=>c.t==='モンスター'&&'光闇'.includes(c.a)&&!c.ex,'手札に加える光か闇のモンスター');break;
  case'kougetsu':{const o=this.mons(f).filter(x=>x.face);if(o.length&&this.dead(p).length>=3&&await this.yes(p,'墓地の3体をデッキに戻し、相手のモンスターを1体破壊しますか?',m.c,()=>true)){const x=await this.pick(p,'破壊する相手のモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));this.under(p,3);await this.destroy(x)}}break;
  case'gesshoku':if(p.lp<f.lp){await this.heal(p,1000);if(p.deck.length){this.draw(p);await this.say(`${this.name(p)}は1枚ドローした`)}}break;
  case'hyoukotsu':{const o=this.mons(f).filter(x=>x.face);if(o.length){const x=await this.pick(p,'こおらせるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));x.lock=Math.max(x.lock,this.turn+1);x.ice=this.turn+1;await this.say(`${x.c.name}はこおって動けない`)}}break;
  case'chikaite':await this.heal(p,600);break;
  case'sharin':await this.back0(p,c=>c.f==='からくり');break;
  case'ginzo':await this.back0(p,()=>true);break;
  case'kiyoku':await this.damage(f,800);break;
  case'ouzo':for(let k=0;k<2;k++){const o=p.grave.filter(g=>g.c.t==='モンスター'&&g.c.a==='光'&&!g.c.ex);if(!o.length)break;const x=await this.pick(p,'手札に戻すモンスター',o,()=>this.ai.best(this,p,o));p.grave.splice(p.grave.indexOf(x),1);p.hand.push(x);await this.ui.draw()}break;
  case'kazeko':await this.dig(p,5,c=>c.t==='モンスター'&&c.a==='地','手札に加える地のモンスター');break;
  case'itokumo':{const o=this.mons(f).filter(x=>x.face&&x.pos==='atk');if(o.length)await this.guard(await this.pick(p,'守備表示にする相手のモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a))))}break;
  case'yumi':{const o=this.mons(f).filter(x=>x.face&&this.def(x)<=1000);if(o.length)await this.destroy(await this.pick(p,'破壊する相手のモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a))))}break;
  case'tenma':{const o=p.grave.filter(g=>g.c.t==='モンスター'&&g.c.a==='風'&&!g.c.ex);if(o.length){const x=await this.pick(p,'手札に戻すモンスター',o,()=>this.ai.best(this,p,o));p.grave.splice(p.grave.indexOf(x),1);p.hand.push(x);await this.say(`${x.c.name}を手札に戻した`)}}break;
  case'suiran':for(const x of this.mons(f))if(x.pos==='atk')await this.guard(x);break;
  case'arashiwashi':for(let k=0;k<2;k++)await this.tideBack(p);break;
  case'shinryoku':await this.heal(p,1000);if(p.deck.length)this.draw(p);break;
  case'kingyo':await this.again(p);break;
  case'tobi':if(p.deck.length){this.draw(p);await this.say('飛魚の力で1枚ドローした')}break;
  case'umineko':{const o=this.mons(p).filter(x=>x.face&&x!==m);if(o.length){const x=await this.pick(p,'手札に戻す自分のモンスター',[...o,{no:'戻さない'}],()=>{const i=o.findIndex(y=>['tobi','kani','kingyo','ika'].includes(y.c.id));return i<0?o.length:i});if(!x.no){await this.toHand(p,x);await this.again(p)}}}break;
  case'ika':await this.tide(p,x=>this.atk(x)<=1900);break;
  case'odako':await this.tide(p);break;
  case'arashi':for(let k=0;k<2;k++)await this.tideBack(p);break;
  case'arumi':{const o=this.mons(f).filter(x=>x.face);for(const x of o)await this.toHand(f,x);if(o.length)await this.say('相手のモンスターが波にのまれた')}break;
  case'hydra':await this.sting(p);break;
  case'nushi':await this.poisonAll(f,this.mons(f));break;
  case'ga':{const k=this.sick(f).length;if(k)await this.damage(f,400*k)}break;
  case'youka':{const o=this.sick(f);if(o.length){const x=await this.pick(p,'破壊する相手のモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));await this.destroy(x)}}break;
  case'joou':{const i=p.deck.findIndex(x=>x.c.id==='hachi');if(i>=0&&p.mon.includes(null)){this.put(p,p.deck.splice(i,1)[0].c);this.shuffle(p.deck);await this.say('毒針蜂がやって来た')}}break;
  case'ryu':for(let k=0;k<2;k++){const o=this.mons(f);if(!o.length)break;const x=await this.pick(p,`手札に戻す相手のモンスター(${k+1}体目)`,[...o,{no:'もう戻さない'}],big);if(!x||x.no)break;await this.toHand(f,x);await this.say(`${x.face?x.c.name:'裏側守備表示のモンスター'}を手札に戻した`)}break;
  case'youryu':{const k=this.mons(p).filter(x=>x.face&&x.c.id==='kuma').length+p.grave.filter(g=>g.c.id==='kuma').length;if(k)await this.damage(f,400*k)}break;
  case'miko':{const o=this.mons(f).filter(x=>x.face&&!x.poison);if(o.length){const x=await this.pick(p,'毒を付けるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));await this.addPoison(x)}}break;
  case'kishi':{const x=await this.pick(p,'発動する効果を選ぶ',[{no:'1枚ドロー'},{no:'ライフを800回復'},{no:'このターン攻撃力+600'}],()=>p.lp<1500?1:0);if(x.no[0]==='1')this.draw(p);else if(x.no[0]==='ラ')await this.heal(p,800);else{m.up+=600;m.tmp=(m.tmp||0)+600}}break;
  case'tengu':{const o=f.back.filter(Boolean);if(o.length){const x=await this.pick(p,'相手の魔法・罠を選ぶ',o.map((b,i)=>({no:b.face?b.c.name:`セットカード ${i+1}`,b})),()=>0);await this.ui.show(x.b.c,'選んだカード');if(x.b.face||x.b.c.t==='罠'){f.back[f.back.indexOf(x.b)]=null;f.grave.push({c:x.b.c,u:x.b.u});await this.say(`${x.b.c.name}を破壊した`)}}}break}}
 canMagic(p,c){if(c.t!=='魔法')return false;if((c.k==='装備'||c.k==='永続')&&!p.back.includes(null))return false;const f=this.foe(p);
  const low=q=>this.mons(q).filter(m=>m.face&&m.c.s===0&&!m.c.ex).length;
  return{akaitsuki:()=>this.moons(p).length>0,gyouretsu:()=>true,okuribi:()=>this.dead(p).length>0,dango:()=>p.deck.length>0,yomigaeri:()=>this.dead(p).some(g=>'光闇'.includes(g.c.a)),hakaarashi:()=>this.dead(f).length>0,ougama:()=>this.up(p),kagami:()=>{const n=q=>this.mons(q).filter(m=>m.face&&this.atk(m)>=2000).length;return n(f)>=n(p)+2},matsuri:()=>this.mons(p).some(m=>m.face&&['おばけ','骨'].includes(m.c.f)),
   sekkei:()=>p.deck.length>6,kane:()=>p.mon.includes(null)&&p.grave.some(g=>g.c.f&&g.c.s===0&&!g.c.ex),zenmai:()=>this.turn>1&&!p.main2&&this.mons(p).some(m=>m.face&&m.c.f==='からくり'&&!m.extra),migawari:()=>this.up(p),hashira:()=>f.back.some(Boolean)&&this.mons(p).some(m=>m.face&&m.c.a==='光'),kaishu:()=>p.grave.filter(g=>g.c.t==='モンスター'&&!g.c.ex).length>=3&&p.deck.length>1,gourei:()=>low(p)>=3,yoake:()=>p.lp<=f.lp-2000&&this.mons(f).some(m=>m.face&&m.pos==='atk'),
   mebuki:()=>p.mon.includes(null)&&p.hand.some(h=>h.c.t==='モンスター'&&!h.c.s),komorebi:()=>p.deck.length>2,ibuki:()=>['風','地'].every(a=>p.grave.some(g=>g.c.a===a&&!g.c.ex)),toppu:()=>this.mons(f).some(m=>m.face&&m.pos==='atk'),kazakiri:()=>this.up(p),shukufuku:()=>true,taiboku:()=>this.mons(f).some(m=>m.pos==='def'),ikari:()=>this.mons(f).length>this.mons(p).length&&this.up(f),hikishio:()=>this.up(p),takanami:()=>this.up(f),oouzu:()=>[...this.mons(p),...this.mons(f)].some(m=>m.face&&m.pos==='atk'),michishio:()=>p.deck.length>2,mitsumata:()=>this.up(p),shinden:()=>true,takara:()=>!this.mons(p).length&&p.deck.length>2,koorizuke:()=>this.up(f),funka:()=>this.mons(f).length>0,tenchi:()=>[...this.mons(p),...this.mons(f)].some(m=>m.face&&this.atk(m)<=1700),hako:()=>p.lp>600&&p.deck.length>3,shima:()=>p.mon.includes(null)&&p.grave.some(g=>g.c.t==='モンスター'&&g.c.s===0),ihin:()=>this.up(p),yari:()=>this.up(p),haijo:()=>true,ho:()=>this.up(p),michi:()=>this.up(p),nihodoki:()=>p.deck.length>2,sho:()=>p.deck.length>2,rakuseki:()=>f.back.some(Boolean),tegami:()=>f.hand.length>0,hinoame:()=>f.back.some(Boolean),hyakki:()=>p.mon.includes(null),hana:()=>p.deck.length>6,oonami:()=>this.mons(f).length>this.mons(p).length+1,sabaki:()=>this.up(f),yoroi:()=>this.up(p),okan:()=>this.mons(p).some(m=>m.face&&!m.c.tx),mezame:()=>p.mon.includes(null)&&[...p.deck,...p.grave].some(g=>g.c.id==='kuma'),mayoi:()=>p.mon.includes(null)&&this.up(f),dokugiri:()=>this.mons(f).some(m=>m.face&&!m.poison),dokubaku:()=>this.sick(f).length>0,dokujin:()=>this.up(p),gedoku:()=>true,dokumi:()=>this.sick().length>0,yobigoe:()=>p.grave.some(g=>g.c.t==='モンスター'&&!g.c.ex),numa:()=>true,dokuya:()=>this.up(f),taijunomegumi:()=>this.mons(p).length>0}[c.id]()}
 async magic(p,h,aim,at){const f=this.foe(p),c=h.c,hi=p.hand.indexOf(h);if(hi>=0)p.hand.splice(hi,1);else p.back[p.back.indexOf(h)]=null;
  if(this.active===p.i)p.magic++;const stay=c.k==='装備'||c.k==='永続',card={c,u:h.u};await this.ui.show(c,`${this.name(p)}の${c.k==='通常'?'':c.k}魔法`);
  if(await this.negated(p,c)){p.grave.push(card);return}
  if(stay)p.back[this.free(p,at)]=Object.assign(card,{face:true,set:this.turn});else p.grave.push(card);
  const strong=o=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a));
  if(c.id==='akaitsuki'){const l=this.moons(p),hs=[...new Set(l.map(x=>x.h))],val=x=>this.ai.fval(this,p,{h:x.h,a:x.a,b:{...x.g,up:0,gup:0,u:-1,face:true}}),bst=l.reduce((a,b)=>val(b)>val(a)?b:a),h=await this.pick(p,'錬成するモンスター',hs,()=>hs.indexOf(bst.h)),l2=l.filter(x=>x.h===h),as=[...new Set(l2.map(x=>x.a))],a=await this.pick(p,'素材にする場のモンスター',as,()=>Math.max(0,as.indexOf(bst.a))),gs=l2.filter(x=>x.a===a).map(x=>x.g),g=await this.pick(p,'素材にする墓地のモンスター',gs,()=>Math.max(0,gs.indexOf(bst.g)));
   p.grave.splice(p.grave.indexOf(g),1);const b=this.put(p,g.c,{pos:'def'}),n=p.ren;await this.ui.draw();await this.fuse(p,h,b,a);p.ren=n}
  if(c.id==='okuribi'){const n=this.under(p,4);await this.damage(f,400*n)}
  if(c.id==='dango'){await this.heal(p,1000);if(p.hand.length){const x=await this.pick(p,'デッキの下に戻す手札',[...p.hand],()=>this.ai.worst(this,p));p.hand.splice(p.hand.indexOf(x),1);p.deck.push(x);this.draw(p);await this.say(`${this.name(p)}は1枚ドローした`)}}
  if(c.id==='yomigaeri')await this.regain(p,c=>'光闇'.includes(c.a));
  if(c.id==='hakaarashi'){const o=this.dead(f),x=await this.pick(p,'もらうモンスター',o,()=>this.ai.best(this,p,o));f.grave.splice(f.grave.indexOf(x),1);p.hand.push(x);await this.say(`${x.c.name}を手札に加えた`);await this.heal(f,500)}
  if(c.id==='kagami')for(const m of this.mons(f).filter(m=>m.face&&this.atk(m)>=2000))m.up-=1000;
  if(c.id==='matsuri')for(const m of this.mons(p).filter(m=>m.face&&['おばけ','骨'].includes(m.c.f))){m.up+=600;m.tmp=(m.tmp||0)+600}
  if(['numa','gyouretsu'].includes(c.id)&&p.deck.length)this.draw(p);
  if(c.id==='sekkei')await this.dig(p,6,c=>c.t==='モンスター'&&!!c.f&&!c.ex,'手札に加えるモンスター');
  if(c.id==='kane')await this.back0(p,c=>!!c.f,2);
  if(c.id==='zenmai'){const o=this.mons(p).filter(m=>m.face&&m.c.f==='からくり'&&!m.extra),x=await this.pick(p,'もう1度攻撃するモンスター',o,()=>aim&&o.includes(aim)?o.indexOf(aim):strong(o));x.extra=true;await this.say(`${x.c.name}はもう1度攻撃できる`)}
  if(c.id==='hashira')await this.breakBack(p,Math.min(2,this.mons(p).filter(m=>m.face&&m.c.a==='光').length));
  if(c.id==='kaishu'){for(let k=0;k<3;k++){const o=p.grave.filter(g=>g.c.t==='モンスター'&&!g.c.ex),x=await this.pick(p,`デッキの下に戻すモンスター(あと${3-k}体)`,o,()=>this.ai.worst(this,{hand:o}));p.grave.splice(p.grave.indexOf(x),1);p.deck.push(x)}this.draw(p,2);await this.say(`${this.name(p)}は2枚ドローした`)}
  if(c.id==='gourei')for(const m of this.mons(p).filter(m=>m.face)){m.up+=500;m.tmp=(m.tmp||0)+500}
  if(c.id==='yoake'){const o=this.mons(f).filter(m=>m.face&&m.pos==='atk'),x=await this.pick(p,'破壊する相手のモンスター',o,()=>strong(o));await this.destroy(x);if(p.deck.length)this.draw(p)}
  if(c.id==='hikishio'){const o=this.mons(p).filter(m=>m.face),x=await this.pick(p,'手札に戻す自分のモンスター',o,()=>{const i=o.findIndex(y=>['tobi','kani','kingyo','ika'].includes(y.c.id));return i<0?o.indexOf(o.reduce((a,b)=>this.atk(b)<this.atk(a)?b:a)):i});await this.toHand(p,x);if(p.deck.length)this.draw(p);await this.again(p)}
  if(c.id==='takanami'){await this.tide(p);if(p.deck.length&&f.hand.length>p.hand.length+1)this.draw(p)}
  if(c.id==='oouzu')for(const q of[f,p])for(const m of this.mons(q).filter(m=>m.face&&m.pos==='atk'))await this.toHand(q,m);
  if(c.id==='michishio')this.draw(p,f.gone===this.turn?2:1);
  if(c.id==='takara'){this.draw(p,2);await this.again(p)}
  if(c.id==='koorizuke'){const o=this.mons(f).filter(m=>m.face),x=await this.pick(p,'こおらせるモンスター',o,()=>strong(o));x.lock=x.ice=this.turn+1;this.draw(p);await this.say(`${x.c.name}はこおりついた`)}
  if(c.id==='dokugiri')await this.poisonAll(f,this.mons(f));
  if(c.id==='dokubaku'){const o=this.sick(f);for(const m of o)await this.destroy(m);await this.damage(f,500*o.length)}
  if(c.id==='gedoku'){for(const m of this.sick(p)){m.poison=false;m.up+=m.pz||0;m.gup+=m.pz||0;m.pz=0}await this.ui.draw();await this.heal(p,800)}
  if(c.id==='dokumi')this.draw(p,Math.min(2,this.sick().length));
  if(c.id==='mebuki'){const o=p.hand.filter(h=>h.c.t==='モンスター'&&!h.c.s),x=await this.pick(p,'場に出すモンスター',o,()=>this.ai.best(this,p,o));p.hand.splice(p.hand.indexOf(x),1);this.put(p,x.c,{pos:'def'});await this.ui.draw();if('風地'.includes(x.c.a)&&p.deck.length)this.draw(p)}
  if(c.id==='komorebi')this.draw(p,p.ren?2:1);
  if(c.id==='ibuki')for(const a of['風','地']){const o=p.grave.filter(g=>g.c.a===a&&!g.c.ex),x=await this.pick(p,`手札に戻す${a}のモンスター`,o,()=>this.ai.best(this,p,o));p.grave.splice(p.grave.indexOf(x),1);p.hand.push(x);await this.ui.draw()}
  if(c.id==='toppu'){const o=this.mons(f).filter(m=>m.face&&m.pos==='atk'),x=await this.pick(p,'守備表示にする相手のモンスター',o,()=>strong(o));x.gup-=1000;x.gtmp=(x.gtmp||0)-1000;x.lock=Math.max(x.lock,this.turn+1);await this.guard(x)}
  if(c.id==='taiboku')for(const m of this.mons(f).filter(m=>m.pos==='def'))await this.destroy(m);
  if(c.id==='ikari'){const o=this.mons(f).filter(m=>m.face);await this.destroy(o[strong(o)]);await this.heal(p,500)}
  if(c.id==='yobigoe'){const o=p.grave.filter(g=>g.c.t==='モンスター'&&!g.c.ex),x=await this.pick(p,'手札に戻すモンスター',o,()=>this.ai.best(this,p,o));p.grave.splice(p.grave.indexOf(x),1);p.hand.push(x);await this.say(`${x.c.name}を手札に戻した`)}
  if(c.id==='dokuya'){const o=this.mons(f).filter(m=>m.face),x=await this.pick(p,'毒を付けるモンスター',o,()=>strong(o));x.up-=700;x.tmp=(x.tmp||0)-700;await this.poisonAll(f,[x])}
  if(c.id==='taijunomegumi')await this.heal(p,600*this.mons(p).length);
  if(c.id==='funka'){const o=this.mons(f),x=await this.pick(p,'破壊する相手のモンスター',o,()=>strong(o));const d=Math.floor(this.atk(x)/2);await this.destroy(x);await this.damage(f,d)}
  if(c.id==='nihodoki'){this.draw(p,2);await this.ui.draw();const x=await this.pick(p,'デッキの下に戻すカードを選ぶ',[...p.hand],()=>this.ai.worst(this,p));p.hand.splice(p.hand.indexOf(x),1);p.deck.push(x)}
  if(c.id==='sho')this.draw(p,p.lp<f.lp?2:1);
  if(c.id==='rakuseki'){const o=f.back.filter(Boolean),x=await this.pick(p,'破壊するカードを選ぶ',o.map((b,i)=>({no:b.face?b.c.name:`セットカード ${i+1}`,b})),()=>0);if(x){f.back[f.back.indexOf(x.b)]=null;f.grave.push({c:x.b.c,u:x.b.u});await this.say(`${x.b.c.name}を破壊した`)}}
  if(c.id==='tegami'&&f.hand.length){const x=await this.pick(p,'相手の手札。デッキの上に戻す1枚',[...f.hand],()=>this.ai.best(this,f,f.hand));f.hand.splice(f.hand.indexOf(x),1);f.deck.unshift(x);await this.say('手札を1枚、デッキの上に戻した')}
  if(c.id==='hinoame'){let k=0;for(const q of this.P)q.back.forEach((b,i)=>{if(b){q.back[i]=null;q.grave.push({c:b.c,u:b.u});if(q===p)k++}});await this.say('魔法・罠カードがすべて破壊された');if(k)await this.heal(p,300*k)}
  if(c.id==='hyakki'){const k=this.mons(p).length<this.mons(f).length?3:2;for(let i=0;i<k;i++)this.put(p,this.C.find(c=>c.id==='kooni'),{pos:'def',fresh:this.turn});await this.say('ちびあわが集まった')}
  if(c.id==='hana')await this.dig(p,6,c=>c.t==='モンスター'&&c.s===0,'手札に加えるモンスター');
  if(c.id==='mayoi'){const o=this.mons(f).filter(m=>m.face),x=await this.pick(p,'コントロールを得るモンスター',o,()=>strong(o));f.mon[f.mon.indexOf(x)]=null;p.mon[this.near(p.mon)]=x;x.back??=f.i;x.backAt=this.turn;x.pos='atk';x.attacks=0;x.extra=false;p.nodir=true;await this.say(`${x.c.name}のコントロールが${this.name(p)}に移った`)}
  if(c.id==='tenchi'){for(const m of [...this.mons(p),...this.mons(f)].filter(m=>m.face&&this.atk(m)<=1700))await this.destroy(m)}
  if(c.id==='hako'){await this.damage(p,600);const a=p.deck.splice(0,3);const x=await this.pick(p,'手札に加える1枚',a,()=>this.ai.best(this,p,a));p.hand.push(x);for(const y of a)if(y!==x)this.bury(p,y)}
  if(c.id==='shima'){const o=p.grave.filter(g=>g.c.t==='モンスター'&&g.c.s===0),x=await this.pick(p,'場に出すモンスター',o,()=>o.indexOf(o.reduce((a,b)=>b.c.p>a.c.p?b:a)));p.grave.splice(p.grave.indexOf(x),1);const m=this.put(p,x.c,{until:this.turn+2});await this.say(`${m.c.name}が戻ってきた`)}
  if(c.id==='oonami'){const o=[...this.mons(p),...this.mons(f)];for(const m of o)await this.destroy(m);await this.heal(p,500*o.length);await this.comeback(p)}
  if(c.id==='sabaki'){const lo=p.lp<f.lp;for(let k=0;k<(lo?2:1);k++){const o=this.mons(f).filter(m=>m.face);if(o.length)await this.destroy(o[strong(o)])}if(!lo)p.nodir=true;else if(!this.mons(p).length&&p.deck.length)this.draw(p)}
  if(c.id==='mezame'){const a=p.deck.some(h=>h.c.id==='kuma')?p.deck:p.grave,x=a.splice(a.findIndex(h=>h.c.id==='kuma'),1)[0];if(a===p.deck)this.shuffle(p.deck);this.put(p,x.c,{lock:this.turn});await this.ui.draw();await this.say('溶岩トカゲが目をさました')}
  const mine=()=>this.mons(p).filter(m=>m.face),hit=o=>aim&&o.includes(aim)?o.indexOf(aim):strong(o);
  if(c.k==='装備'){const o=mine().filter(m=>c.id!=='okan'||!m.c.tx),x=await this.pick(p,'装備するモンスター',o,()=>strong(o));card.eq=x.u;await this.say(`${x.c.name}に${c.name}を装備した`);if(c.id==='dokujin')await this.sting(p)}
  if(c.id==='ho'){const o=mine(),x=await this.pick(p,'攻撃力を上げるモンスター',o,()=>hit(o));x.up+=700;x.tmp=(x.tmp||0)+700;await this.say(`${x.c.name}の攻撃力が700アップした`)}
  if(c.id==='michi'){const o=mine(),x=await this.pick(p,'手札に戻すモンスター',o,()=>hit(o));this.leave(p,x);this.home(x);await this.heal(p,500)}
  if(this.up(p,'majo'))await this.damage(f,400*this.mons(p).filter(m=>m.face&&m.c.id==='majo').length)}
 canSet(p,h){return (h.c.t==='罠'||h.c.k==='速攻')&&p.back.includes(null)}
 free(p,at){return this.near(p.back,at)}
 async set(p,h,at){p.hand.splice(p.hand.indexOf(h),1);p.back[this.free(p,at)]={c:h.c,u:h.u,set:this.turn};await this.say(`${this.name(p)}はカードをセットした`)}
 canBack(p,b){return b.c.k==='速攻'&&!b.face&&b.set<this.turn&&this.canMagic(p,b.c)}
 canTurn(p,m){return m.born<this.turn&&!m.moved&&!m.attacks&&m.lock<this.turn}
 async flip(p,m){if(!m.face){await this.ui.reveal?.(m,'atk');m.face=true;m.pos='atk';m.moved=true;await this.ui.draw();await this.onFlip(m)}else m.pos=m.pos==='atk'?'def':'atk';m.moved=true;await this.ui.draw()}
 // 相手にモンスターがいても直接攻撃できるか(毒針蜂)
 sneak(p,m){const o=this.mons(this.foe(p));return !p.nodir&&((m.c.id==='kageboshi'&&o.length>0)||(m.c.id==='hachi'&&this.sick(this.foe(p)).length>0)||(o.length>0&&o.every(x=>x.pos==='def')&&(['guren','washi','suiran'].includes(m.c.id)||this.eq(m).some(b=>b.c.id==='kazakiri'))))}
 canAttack(p,m){return !(p.nodir&&!this.targets(p).length)&&this.turn>1&&!p.stop&&!p.main2&&!(m.poison&&this.up(this.foe(p),'hydra'))&&!(m.born===this.turn&&this.up(this.foe(p),'hyosho'))&&m.face&&m.pos==='atk'&&m.lock<this.turn&&m.attacks<1+(m.extra?1:0)}
 targets(p){const f=this.foe(p),o=this.mons(f),t=o.filter(m=>m.face&&m.c.id==='banpei');return t.length?t:o}
 async attack(p,m,t){this.atkr=m;const f=this.foe(p),lp=f.lp;try{await this.battle(p,m,t);if(m.c.id==='akakomori'&&f.lp<lp)await this.heal(p,1000)}finally{this.atkr=null}}
 async battle(p,m,t){const f=this.foe(p);m.attacks++;p.fought=true;await this.ui.fight(m,t,1-p.i);
  if(this.mons(p).length>=3&&await this.trap(f,'nami',`${m.c.name}が攻撃してきました。罠カードを発動しますか?`)){this.leave(p,m);this.home(m,'under');p.stop=true;await this.say('攻撃はすべて止まった');return}
  if(f.back.some(b=>b&&b.c.id==='mihari')&&this.mons(f).some(x=>x.pos==='def')&&await this.trap(f,'mihari',`${m.c.name}が攻撃してきました。罠カードを発動しますか?`)&&f.deck.length)this.draw(f);
  if(await this.trap(f,'enmaku',`${m.c.name}が攻撃してきました。罠カードを発動しますか?`,()=>this.mons(p).filter(x=>x.face&&x.pos==='atk').length>1||this.atk(m)>=1900)){p.stop=true;await this.say('攻撃はすべて止まった');return}
  if(await this.trap(f,'mekura',`${m.c.name}が攻撃してきました。罠カードを発動しますか?`,()=>this.mons(p).filter(x=>x.face&&x.pos==='atk').length>1||this.atk(m)>=1900)){for(const x of this.mons(p).filter(x=>x.face))await this.guard(x);await this.say('まぶしくて、攻撃は止まった');return}
  {const pw=()=>this.atk(m)>=1800;if(await this.trap(f,'kanashibari',`${m.c.name}が攻撃してきました。罠カードを発動しますか?`,pw)){m.lock=m.zap=this.turn+2;await this.say(`${m.c.name}は金しばりにあった`);return}
  if(this.dead(f).length>1&&await this.trap(f,'kirimichi',`${m.c.name}が攻撃してきました。罠カードを発動しますか?`,pw)){this.under(f,2);if(f.deck.length)this.draw(f);await this.say('霧で、攻撃は止まった');return}}
  if(await this.trap(f,'kumo',`${m.c.name}が攻撃してきました。罠カードを発動しますか?`)){await this.poisonAll(p,[m]);await this.say('攻撃は止まった');return}
  const q=`${m.c.name}が攻撃してきました。罠カードを発動しますか?`,pow=()=>this.atk(m)>=1800;
  if(!t&&await this.trap(f,'ooune',q)){for(const x of this.mons(p).filter(x=>x.face&&x.pos==='atk').sort((a,b)=>this.atk(b)-this.atk(a)).slice(0,2))await this.toHand(p,x);await this.say('攻撃したモンスターは波にのまれた');return}
  if(!t&&f.mon.includes(null)&&f.hand.some(h=>h.c.t==='モンスター'&&!h.c.s)&&await this.trap(f,'hanebashi',q)){const o=f.hand.filter(h=>h.c.t==='モンスター'&&!h.c.s),x=await this.pick(f,'場に出すモンスター',o,()=>this.ai.best(this,f,o));f.hand.splice(f.hand.indexOf(x),1);this.put(f,x.c);await this.say(`${x.c.name}が飛び出した`);return}
  if(!t&&await this.trap(f,'fukikae',q)){await this.damage(p,this.atk(m)>>1);return}
  if(await this.trap(f,'konoha',q,()=>pow()&&!this.sneak(p,m))){await this.guard(m);if(f.deck.length&&this.mons(f).some(x=>x.face&&'風地'.includes(x.c.a)))this.draw(f);await this.say('攻撃は止まった');return}
  if(f.lp>500&&await this.trap(f,'gyakuryu',q,()=>pow()&&f.lp>900)){await this.damage(f,500);const lo=f.lp<p.lp;if(lo){this.leave(p,m);this.home(m,'top')}else await this.toHand(p,m);await this.say(`${m.c.name}は${m.c.ex?'控え':lo?'デッキの上':'手札'}に戻された`);return}
  if(await this.trap(f,'koorinotate',q,pow)){m.lock=m.ice=this.turn+2;await this.say('攻撃は止まった');return}
  if(t&&await this.trap(f,'umigiri',q,()=>t.face?this.atk(m)>(t.pos==='atk'?this.atk(t):this.def(t)):true)){await this.toHand(f,t);if(f.deck.length)this.draw(f);await this.say('攻撃は空ぶりになった');return}
  await this.quick(f,m,t);if(t&&!this.ctrl(t)){await this.say('攻撃は空ぶりになった');return}
  if(await this.trap(f,'tora',`${m.c.name}が攻撃してきました。罠カードを発動しますか?`)){if(this.atk(m)>=2000)await this.destroy(m);else{await this.toHand(p,m);await this.say(`${m.c.name}は手札に戻された`)}return}
  if(await this.trap(f,'fuki',`${m.c.name}が攻撃してきました。罠カードを発動しますか?`)){const n=f.lp<p.lp?2:1;for(let k=0;k<n;k++){const o=this.mons(p).filter(x=>x.face&&x.pos==='atk');if(o.length)await this.destroy(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a))}if(this.ctrl(m)!==p)return}
  // 攻めの毒(自分から攻撃する時)と守りの毒(攻撃された時)は、ぶつかる前に付く
  if(t){if(!t.face){await this.ui.reveal?.(t);t.face=true;await this.ui.draw();await this.onFlip(t);if(!this.ctrl(t)||!this.ctrl(m)){await this.say('攻撃は空ぶりになった');return}}
   if(this.fang(m))await this.addPoison(t);if(this.ctrl(t)&&this.ctrl(m)&&this.bait(t))await this.addPoison(m);if(!this.ctrl(t)||!this.ctrl(m)){await this.say('攻撃は空ぶりになった');return}}
  if(await this.trap(f,'nedoko',`${m.c.name}が攻撃してきました。罠カードを発動しますか?`)){await this.addPoison(m);if(!this.ctrl(m))return;m.half=true}
  try{
   let a=this.atk(m)+(m.c.id==='shishi'?(m.half?150:300):0)+(m.half?this.vs(m,t)/2:this.vs(m,t));
   if(!t){await this.ui.clash?.(m,null,a,0);await this.damage(f,a);if(m.c.id==='hiru'&&a>0)await this.heal(p,a);if(['karyudo','kokuyoku'].includes(m.c.id)&&a>0)await this.discard(f);if(m.c.id==='umihebi'&&a>0)await this.tideBack(p);return}
   const both=async()=>{if(t.c.id==='ibara'&&this.ctrl(m)){m.up-=300;await this.ui.draw()}for(const[x,y]of[[m,t],[t,m]])if((x.c.id==='unagi'||(x===t&&x.c.id==='hyoheki'))&&this.ctrl(y)){y.lock=y.ice=this.turn+(this.ctrl(y).i===this.active?2:1);await this.say(`${y.c.name}は次のターン動けない`)}};
   if(t.pos==='atk'){const b=this.atk(t)+this.vs(t,m);await this.ui.clash?.(m,t,a,b);
    if(a>b){await this.lose(t,m);await this.damage(f,a-b);if(m.c.id==='hiru')await this.heal(p,a-b)}
    else if(a<b){await this.lose(m,t);await this.damage(p,b-a)}
    else await this.lose(m,t,true)
   }else{const b=this.def(t);await this.ui.clash?.(m,t,a,b);
    if(a>b){await this.lose(t,m);if(this.pierce(m))await this.damage(f,a-b)}
    else if(a<b)await this.damage(p,b-a)}
   await both();
  }finally{m.half=false}
  }
 // 戦いで破壊された時(幽霊船・戦乙女)
 // 溶岩の鎧が、まだこのターンの1回を使っていないか
 armor(x){return x.guard!==this.turn&&(x.c.id==='sekiyoku'||(x.c.id==='kuma'&&this.eq(x).some(b=>b.c.id==='yoroi')))||x.shield>0}
 // tie=相打ち: 2体の守りを先に決め、守られなかった方を破壊してから、それぞれの「破壊された時」を働かせる
 async lose(x,by,tie){const down=[];for(const[a,b]of tie?[[x,by],[by,x]]:[[x,by]])if(this.armor(a)){if(a.guard!==this.turn&&['sekiyoku','kuma'].includes(a.c.id))a.guard=this.turn;else if(!--a.shield&&a.parts)a.parts=a.parts.filter(x=>x!=='tateita');await this.say(a.c.id==='kuma'?'溶岩の鎧が溶岩トカゲを守った':`${a.c.name}は破壊されなかった`)}else down.push([a,b,this.ctrl(a)]);
  for(const[a]of down)await this.destroy(a);for(const d of down)if(!this.ctrl(d[0]))await this.fell(...d)}
 async fell(x,by,p){if(!p)return;if(this.ctrl(by)&&(by.c.id==='otome'||by.c.id==='shippu'))by.extra=true;
  if(p.grave.some(g=>g.c.id===x.c.id)&&x.owner===p.i&&!x.c.ex&&await this.trap(p,'ochiba',`${x.c.name}が破壊されました。罠カードを発動しますか?`,()=>x.c.s>0||x.c.p>=1500)){p.hand.push(p.grave.splice(p.grave.map(g=>g.c.id).lastIndexOf(x.c.id),1)[0]);if(p.deck.length)this.draw(p)}
  {const n=p.back.filter(b=>b&&b.face&&b.c.id==='gyouretsu').length;if(n)await this.heal(p,500*n)}
  if(this.ctrl(by)&&this.ctrl(by)!==p){if(by.c.id==='hakushaku')await this.heal(this.ctrl(by),800);const n=this.eq(by).filter(b=>b.c.id==='ougama').length;if(n)await this.damage(p,300*n)}
  if(x.c.id==='hitodama'){const o=p.hand.filter(h=>h.c.f==='おばけ'&&h.c.t==='モンスター'&&!h.c.s);if(o.length&&p.mon.includes(null)&&await this.yes(p,'手札から『おばけ』を特殊召喚しますか?',x.c,()=>true)){const y=await this.pick(p,'場に出すモンスター',o,()=>this.ai.best(this,p,o));p.hand.splice(p.hand.indexOf(y),1);this.put(p,y.c);await this.say(`${y.c.name}があらわれた`)}}
  if(p.mon.includes(null)&&this.dead(p).some(g=>!g.c.s&&g.c.id!==x.c.id)&&await this.trap(p,'tomurai',`${x.c.name}が破壊されました。罠カードを発動しますか?`))await this.back0(p,c=>c.id!==x.c.id);
  if(x.c.id==='raikyu')await this.damage(this.foe(p),500);
  if(by.c.id==='shiden'&&this.ctrl(by)&&this.ctrl(by)!==p&&this.ctrl(by).deck.length){this.draw(this.ctrl(by));await this.say('紫電の機翼の力で1枚ドローした')}
  if(this.ctrl(by)!==p&&await this.trap(p,'hibana',`${x.c.name}が破壊されました。罠カードを発動しますか?`,()=>x.c.p>=1000))await this.damage(this.foe(p),x.c.p>>1);
  if(x.c.id==='tamashii'&&this.ctrl(by)&&this.ctrl(by)!==p){await this.toHand(this.ctrl(by),by);await this.say(`${by.c.name}は手札に戻された`)}
  if(x.c.id==='kaeru'&&this.ctrl(by))await this.addPoison(by);
  if(by.c.id==='yokuryu'&&x.poison&&this.ctrl(by)){this.draw(this.ctrl(by));await this.say('沼地の飛竜の力で1枚ドローした')}
  if(this.ctrl(by)&&this.ctrl(by)!==p&&await this.trap(p,'ondoku',`${x.c.name}が破壊されました。罠カードを発動しますか?`)){const z=this.ctrl(by);await this.addPoison(by);await this.damage(z,500)}
  const q=this.ctrl(by);if(q&&q!==p&&p.mon.includes(null)&&await this.trap(p,'fune',`${x.c.name}が破壊されました。罠カードを発動しますか?`)){q.mon[q.mon.indexOf(by)]=null;p.mon[this.near(p.mon)]=by;by.back??=q.i;by.backAt=this.turn+(p.i===this.active?2:1);by.moved=true;await this.say(`${by.c.name}のコントロールが${this.name(p)}に移った`)}}
 async begin(p){this.turn++;this.active=p.i;p.summoned=false;p.more=p.calls=p.ren=p.syu=0;p.magic=0;p.stop=false;p.nodir=false;p.fought=p.main2=false;for(const q of this.P)q.traps=0;for(const m of this.mons(p)){m.attacks=0;m.moved=false;m.extra=false}
  await this.ui.turn(p.i);
  // 先攻の最初のターンはドローしない
  if(this.turn>1)this.draw(p);
  const cas=p.back.filter(b=>b&&b.face&&b.c.id==='haijo').length*this.mons(p).filter(m=>m.pos==='def').length;if(cas)await this.heal(p,cas*300);
  const syu=p.back.filter(b=>b&&b.face&&b.c.id==='shukufuku').length*this.mons(p).filter(m=>m.face&&'風地'.includes(m.c.a)).length;if(syu)await this.heal(p,syu*300);
  const pw=this.toxin(),po=this.P.flatMap(q=>this.mons(q)).filter(m=>m.poison);if(po.length){for(const m of po){m.up-=pw;m.gup-=pw;m.pz=(m.pz||0)+pw}await this.say('毒が体をむしばむ');await this.wilt(po)}
  await this.ui.draw()}
 async finish(p){for(const q of this.P)for(const m of this.mons(q)){if(m.tmp){m.up-=m.tmp;m.tmp=0}if(m.gtmp){m.gup-=m.gtmp;m.gtmp=0}
   if(m.until&&this.turn>=m.until){this.leave(q,m);this.toGrave(m);await this.say(`${m.c.name}は墓地へ戻った`);continue}
   if(m.backAt&&this.turn>=m.backAt){const o=this.P[m.back];q.mon[q.mon.indexOf(m)]=null;m.backAt=0;m.back=undefined;const i=this.near(o.mon);if(i>=0)o.mon[i]=m;else{this.toGrave(m);for(const r of this.P)r.back.forEach((b,j)=>{if(b&&b.eq===m.u){r.back[j]=null;r.grave.push({c:b.c,u:b.u})}})}await this.say(`${m.c.name}は元の場所へ帰った`)}}
  while(p.hand.length>HAND_MAX){const h=await this.pick(p,`手札は${HAND_MAX}枚まで。捨てるカードを選ぶ`,[...p.hand],()=>this.ai.worst(this,p));p.hand.splice(p.hand.indexOf(h),1);p.grave.push(h)}}
 async run(human){try{for(const p of this.P)this.draw(p,5);await this.ui.draw();let i=this.first??(this.rnd()<.5?0:1);await this.ui.toss?.(i);for(;;){const p=this.P[i];await this.begin(p);if(this.human(p))await human(this,p);else await this.ai.play(this,p);await this.finish(p);i=1-i}}catch(e){if(!(e instanceof Over))throw e}await this.ui.over(this.winner);return this.winner}
}
const AI={
 val(h){return h.c.t==='モンスター'?h.c.p-(h.c.s*300):h.c.t==='魔法'?1700:1400},
 // 出した時の本当の攻撃力(仲間や、このターンに起きたことで上がる分も数える)
 pot(g,p,c){const f=g.foe(p),o=g.mons(p).filter(m=>m.face);return c.p+({ushio:600,shirokuma:f.gone===g.turn?700:0,harisen:f.hand.length>=4?400:0,kabuto:o.some(m=>m.c.a==='風')?600:0,koakuma:o.some(m=>m.c.f==='からくり')?400:0,kihei:p.lp<f.lp?400:0,sasori:Math.min(900,300*g.sick().length),dokuhebi:g.mons(f).some(m=>m.face&&!m.poison)?g.toxin():0,harapeko:f.grave.length?400:0}[c.id]||0)},
 // 生贄にして出す価値があるか: 相手の一番強い子に今の場では勝てない/出た時の力が効く/弱い子を生贄にできる
 worth(g,p,c,fod){const f=g.foe(p),mx=q=>Math.max(0,...g.mons(q).filter(m=>m.face).map(m=>g.atk(m))),fm=mx(f),n=g.mons(f).length,junk=fod.filter(m=>g.atk(m)<=1300||m.poison||m.until).length;let v=(junk-fod.length)*1000+(c.p-1900);if(fm>=mx(p)&&n)v+=c.p>fm?1100:-300;v+={youryu:300*(p.grave.filter(x=>x.c.id==='kuma').length+1),ryu:Math.min(2,n)*800,arumi:g.mons(f).filter(m=>m.face).length*800,odako:n?800:0,nushi:350*g.mons(f).filter(m=>m.face&&!m.poison).length,youka:g.sick(f).length?1200:0,joou:p.deck.some(x=>x.c.id==='hachi')?900:0,hydra:n?600:0,tenma:600,arashi:350*Math.min(2,f.back.filter(Boolean).length),ouzo:900,sharin:900,honemajutsu:900,kaiou:500,ougamabito:100*Math.min(6,f.grave.length),fushi:800,danchou:400*g.mons(p).filter(m=>m.c.f==='騎士').length}[c.id]||0;for(const m of fod)v+={hinoko:900,borei:500,suirei:900,honeuo:900}[m.c.id]||0;return v>0},
 worst(g,p){return p.hand.indexOf(p.hand.reduce((a,b)=>AI.val(b)<AI.val(a)?b:a))},
 best(g,p,a){return a.indexOf(a.reduce((x,y)=>AI.val(y)>AI.val(x)?y:x))},
 // 錬成するかどうか(0より上なら、する)
 fval(g,p,{h,a,b}){const f=g.foe(p),x=g.atk(a),y=g.atk(b),hi=Math.max(x,y),lo=Math.min(x,y),fm=Math.max(0,...g.mons(f).filter(m=>m.face).map(m=>g.atk(m))),n=g.mons(f).length;let v=h.c.p-hi-lo*.35;if(fm>=hi&&h.c.p>fm)v+=900;if(!n&&g.turn>1)v-=900;if(h.c.id==='suiran'&&n)v+=700;if(h.c.id==='arashiwashi')v+=250*Math.min(2,f.back.filter(Boolean).length);if(h.c.id==='shinryoku')v+=300;for(const m of[a,b])if(g.mons(p).some(x=>x.c.sq&&x.c.id!==m.c.id&&g.kin(x.c.sq,m)))v-=400;for(const q of new Set(p.ex.map(x=>x.c.sq).filter(Boolean))){const k=x=>x.c.s===0&&!x.c.ex&&g.kin(q,x);if([a,b].some(k)&&g.mons(p).filter(k).length>1&&p.hand.some(x=>k(x)))v-=900}if(h.c.id==='kiyoku')v+=f.lp<=800?9000:500;if(h.c.id==='kougetsu'&&n&&g.dead(p).length>=3)v+=900;if(h.c.id==='gesshoku'&&p.lp<f.lp)v+=600;if(h.c.id==='hyoukotsu'&&n)v+=400;if(h.c.id==='ginzo'&&p.grave.some(x=>x.c.t==='モンスター'&&!x.c.s))v+=900;for(const m of[a,b])v+={lens:500,hifuki:f.lp<=700?9000:350,tateita:400,tettsui:200,kabocha:300,honehebi:400,aocho:500,hitsuji:300,oushi:300,tsumuji:200}[m.c.id]||0;return v},
 async play(g,p){const f=g.foe(p),max=o=>Math.max(0,...o.map(m=>g.atk(m)));
  const cast=async id=>{const h=p.hand.find(x=>x.c.id===id);if(h&&g.canMagic(p,h.c)&&!g.slip(p)){await g.magic(p,h);return true}return false},all=async id=>{while(await cast(id));};
  if(g.mons(f).filter(m=>m.face&&g.atk(m)<=1700).length>=g.mons(p).filter(m=>m.face&&g.atk(m)<=1700).length+2)await cast('tenchi');
  // 巻き返しの札は、相手の場が強い時だけ
  {const pw=q=>g.mons(q).reduce((s,m)=>s+(m.face?g.atk(m):1200),0);if(pw(f)>=pw(p)+2300)await cast('oonami')||(max(g.mons(f).filter(m=>m.face))>=1900&&await cast('sabaki'))}
  await all('nihodoki');if(p.lp<f.lp||p.hand.length<4)await cast('sho');if(p.lp>1800)await cast('hako');await cast('hana');await cast('tegami');if(f.back.filter(Boolean).length>p.back.filter(Boolean).length+1)await cast('hinoame');await cast('rakuseki');if(max(g.mons(f).filter(m=>m.face))>=1900)await cast('mayoi');
  await cast('shima');await cast('mezame');
  if(g.mons(f).filter(m=>m.face&&!m.poison).length>1||max(g.mons(f).filter(m=>m.face&&!m.poison))>=1800)await cast('dokugiri');if(max(g.mons(f).filter(m=>m.face&&!m.poison))>=1500)await cast('dokuya');if(g.sick(f).length>1||max(g.sick(f))>=1900)await cast('dokubaku');if(g.sick().length>1||p.hand.length<4)await cast('dokumi');if(g.sick(p).length||p.lp<6000)await cast('gedoku');if(p.hand.filter(h=>h.c.t==='モンスター').length<3)await cast('yobigoe');if(g.sick(f).length&&!g.sick(p).length)await cast('numa');if(g.mons(p).length>1)await cast('taijunomegumi');
  if(g.mons(p).some(m=>['tobi','kani'].includes(m.c.id)))await cast('hikishio');if(max(g.mons(f).filter(m=>m.face))>=1700){await cast('takanami');await cast('koorizuke')}
  {const pw=q=>g.mons(q).reduce((s,m)=>s+(m.face&&m.pos==='atk'?g.atk(m):0),0);if(pw(f)>=pw(p)+1800)await cast('oouzu')}
  await cast('takara');await all('michishio');await cast('shinden');
  if(p.hand.filter(h=>h.c.t==='モンスター'&&!h.c.s).length>1||p.summoned)await cast('mebuki');await cast('ibuki');
  if(p.hand.filter(h=>h.c.t==='モンスター').length<3)await cast('sekkei');if(p.hand.length<5)await cast('kaishu');if(max(g.mons(f).filter(m=>m.face&&m.pos==='atk'))>=1700)await cast('yoake');
  await cast('kagami');await cast('gyouretsu');if(!p.hand.some(h=>h.c.t==='モンスター'&&h.c.p>=1500&&!h.c.s))await cast('yomigaeri');if(g.dead(f).some(x=>x.c.p>=1700))await cast('hakaarashi');if(p.lp<6000||p.hand.some(h=>h.c.s>g.mons(p).length))await cast('dango');if(f.lp<=1200||g.dead(p).length>7)await cast('okuribi');
  // 召喚
  for(let turn=0;turn<4;turn++){const weak=n=>g.offer(p).sort((a,b)=>g.atk(a)-g.atk(b)).slice(0,n);
  const opt=p.hand.filter(h=>g.canSummon(p,h)).filter(h=>!h.c.s||weak(g.need(p,h.c)).every(m=>g.atk(m)<h.c.p-300)&&AI.worth(g,p,h.c,weak(g.need(p,h.c)))).sort((a,b)=>AI.pot(g,p,b.c)-AI.pot(g,p,a.c));
  if(!opt.length)break;if(opt.length>1&&g.slip(p))opt.push(opt.shift());const fish=opt.find(h=>h.c.id==='kingyo');if(fish&&p.hand.filter(h=>h.c.t==='モンスター').length>1&&g.mons(p).length<4)opt.unshift(fish);
  // もう1体で集結できる時は、その仲間を先に出す
  {const l=g.mons(p).filter(m=>m.face&&!m.c.ex&&!m.c.s),h=!p.syu&&g.mons(p).length<4&&opt.find(h=>!h.c.s&&p.ex.some(x=>x.c.sq&&g.kin(x.c.sq,h)&&l.filter(m=>g.kin(x.c.sq,m)).length+(['kugutsu','mihariban'].includes(h.c.id)&&p.hand.some(y=>y!==h&&y.c.f===h.c.f&&!y.c.s)?1:0)+(h.c.id==='honekomori'&&p.grave.some(y=>y.c.f==='骨'&&!y.c.s&&!y.c.ex&&y.c.p<=1500)?1:0)>1));if(h&&!g.slip(p)){await g.summon(p,h,true,[]);continue}}
  if(opt.length){const fm=max(g.mons(f).filter(m=>m.face));let h=opt[0];
   if(!h.c.s&&AI.pot(g,p,h.c)<fm&&h!==fish){const d=[...opt].filter(x=>!x.c.s).sort((a,b)=>b.c.g-a.c.g)[0];await g.summon(p,d,['miko','tengu','ga','ika','umineko','kodama','kazeko','itokumo','yumi','kugutsu','mihariban','denki','chikaite','yukiobake','harapeko','honekomori','majokko','usagi','kageboshi'].includes(d.c.id),[])}
   else await g.summon(p,h,true,weak(g.need(p,h.c)))}}
  // ラッパ: 集まった子はこのターン生贄にできないので、召喚のあと、場がさびしい時か、次の番の生贄がいる時に使う
  {const n=g.mons(p).length;if(n<4&&(n<g.mons(f).length||n<2&&p.hand.some(h=>h.c.s>n)||!n))await cast('hyakki')}
  if(p.grave.length)await cast('akaitsuki');await cast('kane');{const r=g.rallies(p);if(r.length&&!g.slip(p)){const v=r=>r.h.c.p+r.h.c.q*3;await g.rally(p,r.sort((a,b)=>v(b)-v(a))[0].h)}}
  {const l=g.fusions(p).map(x=>[x,AI.fval(g,p,x)]).sort((a,b)=>b[1]-a[1]);if(l.length&&l[0][1]>0&&!g.slip(p))await g.fuse(p,l[0][0].h,l[0][0].a,l[0][0].b)}
  await all('komorebi');await cast('shukufuku');{const fm=max(g.mons(f).filter(m=>m.face));if(fm>=1900)await cast('ikari');if(fm>=max(g.mons(p)))await cast('toppu');if(g.mons(f).filter(m=>m.pos==='def').length>1||(g.mons(f).length&&g.mons(f).every(m=>m.pos==='def')))await cast('taiboku')}
  if(max(g.mons(f))>=max(g.mons(p))&&max(g.mons(f))>1500)await cast('funka');
  await cast('hashira');await cast('migawari');if(!g.mons(f).length||g.mons(p).some(m=>m.c.f==='からくり'&&g.atk(m)>max(g.mons(f))))await cast('zenmai');if(g.turn>1&&g.mons(p).filter(m=>m.face&&m.pos==='atk').length>1)await cast('gourei');
  await cast('ougama');if(g.turn>1&&g.mons(p).filter(m=>m.face&&m.pos==='atk'&&['おばけ','骨'].includes(m.c.f)).length>1)await cast('matsuri');
  await cast('dokujin');await cast('kazakiri');await cast('ihin');await cast('okan');await cast('yoroi');await cast('mitsumata');await cast('yari');if(g.mons(p).length>1)await cast('haijo');
  for(const h of [...p.hand])if(g.canSet(p,h)&&!g.slip(p))await g.set(p,h);
  const fm=max(g.mons(f).filter(m=>m.face&&m.pos==='atk'));
  for(const m of g.mons(p))if(g.canTurn(p,m)){const a=g.atk(m),good=g.turn>1&&(!g.mons(f).length||g.sneak(p,m)||g.targets(p).some(t=>{const[x,y]=t.face?g.duel(m,t):[a,1500];return x>y}));const want=good||a>=fm?'atk':'def';if(m.face?m.pos!==want:want==='atk')await g.flip(p,m)}
  for(const m of g.mons(p).sort((a,b)=>g.atk(b)-g.atk(a)))while(g.ctrl(m)===p&&g.canAttack(p,m)){const ts=g.targets(p);if(!ts.length||g.sneak(p,m)){await g.attack(p,m,null);continue}
   const win=ts.filter(t=>{const[a,b]=t.face?g.duel(m,t):[g.atk(m)+(m.c.id==='shishi'?300:0),g.fang(m)?1900:1500];return a>b||(a===b&&g.armor(m)&&t.face&&t.pos==='atk'&&!g.armor(t))}).sort((x,y)=>g.atk(y)-g.atk(x));if(!win.length||g.slip(p))break;await g.attack(p,m,win[0])}}
};
if(typeof module!=='undefined')module.exports={Game,AI};
