// モンスターレリックの対戦の決まり。画面とは分けてあり、自動対戦のテストにも使う
const START=8000,SLOTS=5,HAND_MAX=6;
// 引く・持ってくる・墓地やデッキから出す力は、同じ名前で1ターンに1度
const ONCE=new Set('shippokko murasakifuku akazume kazerakuda mitsukusa tejinashi watainu yurikago medamaebi hanajika chouchinko ouatama oudou ouo tatsunoko yoroiuo kemuhige hanabikemushi hakonotori uekibachi momijii yamibane taiyoko yobikobold inazumako hatamochi hikarume takoken jinarashi uzujutsu shinjuushi ikazuchidama tokiuzu tokiyomi shokunin19 hakushaku19 fannar uzuhebi18 kodaiou honekozou dorohaka uneri17 kininori hitokage16 wakagitsune kawarei kawahebi kawagirl shishou coinhiroi kinkatsukai tsumujisuna honehiroi sabakunezu sunahori konohatengu asahasu hachijoou donguri himori mizukumi hikigatari tategoto chindon harutenshi umineko kishi kodama kazeko kugutsu mihariban tsumiko nijichou dokutsuningyo tsuchikure hoshiko hoshimi shinkan joou honekomori honemajutsu sharin burikiryu tenma namekujikenja wakimizu mitsukubi majokko usagi ouzo morikage'.split(' '));
class Over extends Error{}
class Game{
 constructor(cards,ui,ai,rnd=Math.random,decks){this.C=cards;this.ui=ui;this.ai=ai;this.rnd=rnd;this.uid=1;this.turn=0;this.active=0;this.winner=null;
  const all=[0,1].map(i=>(decks?.[i]||cards).flatMap(c=>Array.from({length:c.n},()=>({c,u:this.uid++}))));
  this.P=[0,1].map(i=>({i,lp:START,deck:this.shuffle(all[i].filter(h=>!h.c.ex)),ex:all[i].filter(h=>h.c.ex),ren:0,syu:0,kak:0,hyo:0,kyo:0,hand:[],mon:Array(SLOTS).fill(null),back:Array(SLOTS).fill(null),grave:[],gate:null,summoned:false,magic:0,stop:false,nodir:false,traps:0}))}
 shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(this.rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 foe(p){return this.P[1-p.i]}
 mons(p){return p.mon.filter(Boolean)}
 up(p,id){return this.mons(p).some(m=>m.face&&(!id||m.c.id===id))}
 // 属性の種類を数える(12弾)。z=1:場 2:墓地 3:両方。共鳴の子は2つ分
 zoku(p,z=3){const t=new Set,add=c=>{if(c.t==='モンスター'&&!c.tok)for(const a of c.kh||[c.a])t.add(a)};if(z&1)for(const m of p.mon)if(m?.face)add(m.c);if(z&2)for(const g of p.grave)add(g.c);return t}
 // ---- 25弾「はじまりの竜」
 // 力: 墓地のモンスターをデッキにもどして、その属性の力を放つ。火=500ダメージ 水=800回復 風=自分1体+500(ターン中) 地=相手1体を守備表示 光=1枚ドロー 闇=相手1体−700
 shi(p){return p.grave.filter(h=>h.c.t==='モンスター'&&!h.c.ex&&!h.c.tok)}
 async hanatsu(p,a,c,r=1){if(this.winner!==null)return;const f=this.foe(p),k=this.up2(p,'ishidan')?2:1;await this.ui.chikara?.(p.i,a,c);
  if(a==='火')await this.damage(f,500*k);
  if(a==='水')await this.heal(p,800*k);
  if(a==='風'){const o=this.mons(p).filter(m=>m.face);if(o.length){const x=await this.pick(p,'攻撃力を500上げるモンスター',o,()=>{const l=o.filter(m=>m===this.atkr||this.canAttack(p,m)),q=l.length?l:o;return o.indexOf(q.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a))});x.up+=500;x.tmp=(x.tmp||0)+500;await this.ui.draw()}}
  if(a==='地'){const o=this.mons(f).filter(m=>m.face&&m.pos==='atk');if(o.length)await this.guard(await this.pick(p,'守備表示にする相手のモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)-this.def(b)>this.atk(a)-this.def(a)?b:a))))}
  if(a==='光'&&p.deck.length){this.draw(p);await this.ui.draw()}
  if(a==='闇')await this.chill(p,700,'力をすいとられて');
  if(this.winner!==null)return;
  for(const m of this.mons(p).filter(m=>m.face)){if(m.c.id==='kourakenshi'){m.up+=300;m.tmp=(m.tmp||0)+300}if(m.c.id==='beniba')m.up+=200}
  {const n=this.mons(p).filter(m=>m.face&&m.c.id==='kazanseoi').length;if(n)await this.by('kazanseoi').damage(f,200*n)}await this.ui.draw();
  if(r){const m=this.mons(p).find(m=>m.face&&m.c.id==='honohane'&&(m.niju?.[0]!==this.turn||m.niju[1]<2));if(m){m.niju=[this.turn,m.niju?.[0]===this.turn?m.niju[1]+1:1];await this.hanatsu(p,a,m.c,0)}}}
 te0(p){return p.hand.filter(h=>h.c.t==='モンスター'&&!h.c.s&&!h.c.ex).length}
 up2(p,id){return p.back.some(b=>b?.face&&b.c.id===id)}
 // 墓地からn体。dif=ちがう属性だけ ok=えらべる物
 async chikara(p,n=1,{dif,ok=()=>true}={}){const z=[];for(let i=0;i<n&&this.winner===null;i++){const o=this.shi(p).filter((h,k,l)=>ok(h)&&!(dif&&z.includes(h.c.a))&&l.findIndex(y=>y.c.id===h.c.id)===k);if(!o.length)return z.length;const x=n===99?o[0]:await this.pick(p,'力を放つモンスター'+(n>1?`(${i+1}/${n})`:''),o,()=>{const v=h=>this.ai.chikara(this,p,h.c);return o.indexOf(o.reduce((a,b)=>v(b)>v(a)?b:a))});z.push(x.c.a);
  if(this.up(p,'kokeishi')&&(p.did??={}).kokeishi!==this.turn)p.did.kokeishi=this.turn;else{const j=p.grave.indexOf(x);p.grave.splice(j,1);p.deck.push(x);this.shuffle(p.deck)}await this.ui.draw();await this.hanatsu(p,x.c.a,x.c)}return z.length}
 // 溶岩覇竜の最後の姿: 場に溶岩覇竜がいて、墓地に3属性そろっていれば、自分のターンの始めに姿がかわる
 haj(p){return p.ex.find(h=>h.c.haj)}
 async saigo(p){const h=this.haj(p),x=h&&this.mons(p).find(m=>m.face&&m.c.id==='iwao');if(!x||this.zoku(p,2).size<h.c.haj)return;const at=p.mon.indexOf(x),z=[...this.zoku(p,2)];await this.ui.saigo?.(x,h.c,z,p.i);this.leave(p,x);this.toGrave(x);p.ex.splice(p.ex.indexOf(h),1);const m=this.put(p,h.c,{},at);await this.ui.show(h.c,`${this.name(p)}のはじまり召喚`);await this.arrive(p,m,false,false)}
 async zenbu(p,c){for(const a of '火水風地闇光')if(this.zoku(p,2).has(a))await this.hanatsu(p,a,c)}
 // ---- 24弾「真夜中の遊園地」
 // 元の攻撃力・守備力。sw=入れかわった印。世界のルール2(かがみの夜)の間は、支配人のほか全部が入れかわる
 yoru(){return this.rule||0}
 ura(m){return!!m.sw!==(this.rule===2&&m.c.id!=='shihai')}
 bp(m){return this.ura(m)?m.c.g:m.c.p}
 bg(m){return this.ura(m)?m.c.p:m.c.g}
 // 攻撃力と守備力を入れかえる(その場にいる間ずっと。もう1度でもとにもどる)
 async irekae(l){l=l.filter(m=>this.ctrl(m)&&m.face);if(!l.length)return;for(const m of l)m.sw=m.sw?0:1;await this.ui.irekae?.(l);await this.ui.draw();await this.say(l.length>1?`${l.length}体の攻撃力と守備力が入れかわった`:`${l[0].c.name}の攻撃力と守備力が入れかわった`);
  for(const q of this.P){const n=this.mons(q).filter(x=>x.face&&x.c.id==='niyakeneko').length;if(n)await this.by('niyakeneko').damage(this.foe(q),300*n*l.length)}}
 async irekae1(p){const o=this.mons(this.foe(p)).filter(x=>x.face);if(!o.length)return;const w=x=>this.atk(x)-this.def(x),x=await this.pick(p,'攻撃力と守備力を入れかえるモンスター',[...o,{no:'入れかえない'}],()=>{const k=o.indexOf(o.reduce((a,b)=>w(b)>w(a)?b:a));return w(o[k])>0?k:o.length});if(x&&!x.no)await this.irekae([x])}
 katai24(m){return this.def(m)>this.atk(m)}
 // 支配人: 控えにいる間、『遊園地』が場に出るたび観覧車に明かりがともる(p.akari)。ぜんぶともると、つぎの自分のターンに現れる
 kan(p){return p.ex.find(h=>h.c.kan)}
 async tomosu(){while(this.yq?.length){const[p,m]=this.yq.shift(),h=this.kan(p);if(h&&m.c.id!=='shihai'&&(p.akari||0)<h.c.kan){p.akari=(p.akari||0)+1;await this.ui.akari?.(p.i,p.akari,h.c.kan,m)}
  const t=this.mons(p).filter(x=>x!==m&&x.face&&x.c.id==='tongarigaeru').length;if(t)await this.by('tongarigaeru').heal(p,300*t);const n=p.back.filter(b=>b?.face&&b.c.id==='merrygo').length;if(n)await this.by('merrygo').damage(this.foe(p),200*n)}}
 async kaien(p){const h=this.kan(p);if(!h||(p.akari||0)<h.c.kan||!p.mon.includes(null))return;p.ex.splice(p.ex.indexOf(h),1);p.akari=0;await this.ui.kaien?.(h.c,p.i);const m=this.put(p,h.c);await this.ui.show(h.c,`${this.name(p)}の開園召喚`);if(!this.rule){this.rule=1;await this.ui.rule?.(1);await this.ui.draw()}await this.arrive(p,m,false,false)}
 // となりの『底なし』(23弾): 同じ列のすぐ横にいる、表の仲間
 nb(m){const p=this.ctrl(m);if(!p)return[];const i=p.mon.indexOf(m);return[p.mon[i-1],p.mon[i+1]].filter(x=>x&&x.face&&x.c.f==='底なし')}
 // 海の王(23弾): 控えにいる間、頭・胴・尾が自分の場にそろうと合体する。katai=そろっている部品
 kata(p){return p.ex.find(h=>h.c.gt)}
 katai(p){const h=this.kata(p);return h?h.c.gt.map(id=>this.mons(p).find(m=>m.face&&m.c.id===id)):[]}
 async gattai(p){const h=this.kata(p),l=this.katai(p);if(!h||this.winner!==null||this.active!==p.i||!l.every(Boolean))return;const at=p.mon.indexOf(l[1]),gata=l.map(m=>({c:m.c,u:m.u,o:m.owner}));await this.ui.gattai?.(l,h.c,p.i);for(const m of l)this.leave(p,m);p.ex.splice(p.ex.indexOf(h),1);const m=this.put(p,h.c,{gata},at);await this.ui.show(h.c,`${this.name(p)}の合体召喚`);await this.arrive(p,m,false,false)}
 // 墓地の『根の国』の数(22弾)
 ne(p){return p.grave.filter(h=>h.c.f==='根の国'&&h.c.t==='モンスター').length}
 atk(m){if(m.c.sou)this.kao(m);let v=this.bp(m)+m.up;if(m.c.id==='kakashineko'){const q=this.ctrl(m);if(q&&this.mons(this.foe(q)).some(x=>x.face&&this.bp(x)+x.up>this.bp(m)+m.up))v+=500}if(m.c.f==='底なし'){const l=this.nb(m);v+=500*l.filter(x=>x.c.id==='mizudama').length;if(m.c.id==='yakouzame')v+=200*l.length;if(l.length)v+=400*this.ctrl(m).back.filter(b=>b?.face&&b.c.id==='sokonashi').length}if(m.c.f==='根の国'){const q=this.ctrl(m);if(q){const n=this.ne(q);if(m.c.id==='omenmukade')v+=100*Math.min(8,n);if(n>3)v+=300*q.back.filter(b=>b?.face&&b.c.id==='kinokowa').length}}{const q=this.ctrl(m);if(q){if(m.c.f==='魔界'&&this.three(q)){if(m.c.id==='aokage')v+=400;v+=300*q.back.filter(b=>b?.face&&b.c.id==='mitsunohi').length}if(m.c.id==='mutsuryujin')v+=100*this.zoku(q,1).size;const r=this.foe(q);for(const x of r.mon)if(x&&x.face){if(x.c.id==='oomedama'&&x.pos==='def')v-=300;if(x.c.id==='yamikurage'&&r.gate)v-=200}}}if(m.c.f==='時計'){const q=this.ctrl(m);if(q){if(m.c.id==='kinryujin'&&q.gate)v+=400;for(const x of this.mons(q))if(x!==m&&x.face&&x.c.id==='shirokuro'&&x.pos==='def')v+=200;if(this.zoku(q,1).size>2)v+=300*q.back.filter(b=>b?.face&&b.c.id==='mojiban').length}}if(m.c.id==='kozuelf'||m.c.id==='morinori'||m.c.id==='juou'){const q=this.ctrl(m);if(q)v+=100*this.zoku(q).size}if(m.c.id==='mitsubachi'){const q=this.ctrl(m);if(q&&this.mons(q).some(x=>x!==m&&x.face&&(x.c.a==='地'||x.c.kh?.includes('地'))))v+=500}if(m.c.dai){const q=this.ctrl(m);if(q&&this.up(q,'tate17'))v+=200}if(m.c.f==='聖堂'){const q=this.ctrl(m);if(q&&q.back.some(b=>b?.face&&b.c.id==='stained'))v+=50*this.zoku(q,2).size}if(m.c.f==='氷像'){const q=this.ctrl(m);if(q){const k=this.mons(this.foe(q)).filter(x=>this.fz(x)).length;if(k){if(m.c.id==='shimotsubasa')v+=500;v+=200*k*q.back.filter(b=>b?.face&&b.c.id==='yukigeshiki').length}}}if(m.c.f==='灯籠'){const q=this.ctrl(m);if(q&&q.back.some(b=>b?.face&&b.c.id==='kawaakari')&&this.zoku(q,2).size>3)v+=300}if(m.c.f==='楽団'){const q=this.ctrl(m);if(q)v+=200*this.mons(q).filter(x=>x.face&&x.c.id==='okyou').length}if(m.c.id==='utaerufu'||m.c.id==='kanetataki'){const q=this.ctrl(m),a=this.opp(m.c.a);if(q&&this.mons(q).some(x=>x!==m&&x.face&&(x.c.a===a||x.c.kh?.includes(a))))v+=m.c.id==='utaerufu'?600:500}if(m.un&&!m.c.sn)v+=300*m.un.filter(x=>x.c.id==='ginboshi').length;{const q=this.ctrl(m);if(q){if(m.c.id==='kazaboshi'&&this.mons(q).some(x=>x.face&&x.c.ak))v+=500;const k=this.eq(m).filter(b=>b.c.id==='kizuna').length;if(k)v+=k*(this.mons(q).some(x=>x!==m&&x.face&&x.c.a===m.c.a)?600:300)}}for(const b of this.eq(m))v+={ihin:600,yari:300,yoroi:400,okan:600,nuiito:400,suishoyoroi:m.c.kh?600:300,shikibou:m.c.f==='楽団'?600:300,kubiwa:300,oukamen:500,kote15:400,aochouchin:500,daishouken:700,kooriyari:500,maboroshiono:500,mitsuboko:300,makaiken:400,hakanmuri:this.ctrl(m)?100*this.zoku(this.ctrl(m)).size:0,ryuuroko:300,kazakiri:400,dokujin:300,tsume:500,mitsumata:m.c.a==='水'?600:400,ougama:400}[b.c.id]||0;{const q=this.ctrl(m),o=q&&this.foe(q);if(m.c.id==='shirokuma'&&o?.gone===this.turn)v+=700;if(m.c.id==='harisen'&&o?.hand.length>=4)v+=500;if(m.c.id==='ushio'&&m.born===this.turn)v+=400;if(m.c.id==='nejinezu'&&m.born===this.turn)v+=600;if(o)v-=200*this.mons(o).filter(x=>x.face&&x.c.id==='yonaki').length}if(m.c.id==='kabuto'){const q=this.ctrl(m);if(q&&this.mons(q).some(x=>x.face&&x.c.a==='風'))v+=500}if(this.ctrl(m)){const q=this.ctrl(m),o=this.mons(q).filter(x=>x!==m&&x.face);if(m.c.sq)v+=m.c.q*Math.min(3,o.filter(x=>this.kin(m.c.sq,x)).length);if(m.c.f==='谷の竜')v+=300*o.filter(x=>x.c.id==='mihariryu').length;if(m.c.id==='kaentoka')v+=100*Math.min(5,q.grave.filter(x=>x.c.f==='谷の竜').length);if(m.c.id==='zenkame'&&o.some(x=>x.c.f==='おもちゃ'))v+=500;if(m.c.id==='hinotamasei'&&o.some(x=>x.c.a==='水')||m.c.id==='suishotengu'&&o.some(x=>x.c.a==='地'))v+=500;if(m.c.kh)v+=400*o.filter(x=>x.c.id==='ishitaishou').length;if(m.c.id==='suishokyojin')v+=200*new Set([...this.mons(q).filter(x=>x.face),...q.grave].filter(x=>x.c.t==='モンスター').flatMap(x=>x.c.kh||[x.c.a]).filter(a=>'火水風地'.includes(a))).size;if(m.c.id==='renketsu')v+=300*Math.min(3,o.filter(x=>x.c.f==='おもちゃ').length);if(m.c.id==='koakuma'&&o.some(x=>x.c.f==='からくり'))v+=500;if(m.c.id==='kihei'&&q.lp<this.foe(q).lp)v+=500;if(m.c.a==='光')v+=200*o.filter(x=>x.c.id==='shishizo').length;if(m.c.a==='闇')v+=200*o.filter(x=>x.c.id==='yukishi').length;if(m.c.id==='ougamabito')v+=100*Math.min(6,this.foe(q).grave.filter(x=>x.c.t==='モンスター').length)}if(m.c.id==='sasori')v+=Math.min(600,300*this.sick().length);if(m.half)v=Math.floor(v/2);return Math.max(0,v)}
 def(m){if(m.c.sou)this.kao(m);const p=this.ctrl(m);let v=this.bg(m)+m.gup;if(p&&m.c.f==='底なし')v+=600*this.nb(m).filter(x=>x.c.id==='kokekani').length;if(p&&m.c.f==='根の国'){if(m.c.id==='kinokojin')v+=100*Math.min(10,this.ne(p));for(const x of p.mon)if(x&&x!==m&&x.face&&x.c.id==='tsurunamake')v+=300}if(m.un&&!m.c.sn)v+=500*m.un.filter(x=>x.c.id==='yukemuri').length;for(const b of this.eq(m))v+={ihin:300,yoroi:400,nuiito:400,suishoyoroi:300,ryuuroko:600,kote15:400}[b.c.id]||0;if(p&&m.c.f==='深海'&&p.back.some(b=>b?.face&&b.c.id==='awamamori'))v+=400;if(p&&p.back.some(b=>b&&b.face&&b.c.id==='mihari'))v+=400;return Math.max(0,v)}
 // 集結の仲間か(仲間の印か、決まったカードの id)
 kin(q,m){return m.c.f===q||m.c.id===q}
 // 毒の付いたモンスター。p を渡せば、その人の場だけ
 sick(p){return(p?[p]:this.P).flatMap(q=>this.mons(q)).filter(m=>m.poison)}
 // 毒を付ける。何体いても、知らせは1回
 async poisonAll(p,list){const o=list.filter(m=>m&&this.ctrl(m)&&m.face&&!m.poison);if(!o.length)return;if(this.up(p,'hasu')){await this.say('浄化の蓮が毒を防いだ');return}const w=this.toxin();for(const m of o){m.poison=true;m.up-=w;m.gup-=w;m.pz=w}await this.say(o.length>1?'モンスターに毒が広がった':`${o[0].c.name}に毒が付いた`);await this.wilt(o)}
 // 毒で1回に下がる数 / 攻撃力か守備力が0になった子を破壊する
 toxin(){return this.P.some(q=>q.back.some(b=>b&&b.face&&b.c.id==='numa'))?500:300}
 async wilt(o){await this.ui.draw();for(const m of o)if(this.ctrl(m)&&m.poison&&(this.atk(m)<=0||this.def(m)<=0))await this.destroy(m)}
 // 相手のモンスター1体を選んで毒を付ける
 async sting(p){const f=this.foe(p),o=this.mons(f).filter(m=>m.face&&!m.poison);if(!o.length)return;const x=await this.pick(p,'毒を付けるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));await this.poisonAll(f,[x])}
 vs(m,t){if(m.c.f==='氷像'&&t&&this.fz(t))return(m.c.id==='kooribachi'||m.c.id==='kibatora'?500:0)+500*this.eq(m).filter(b=>b.c.id==='kooriyari').length;return this.eq(m).some(b=>b.c.id==='yari')&&t&&t.c.s>0&&!t.c.ex?500:m.c.id==='ofuda'&&t?.pos==='def'?600:m.c.id==='koma'&&t?.pos==='def'?500:m.c.id==='takiwani'&&t?.face&&this.atk(t)>this.atk(m)?400:0}
 // 攻撃する前の見こみ [自分の数, 相手の数]。攻めの毒・守りの毒で下がる分も入れる(罠は入れない)
 fang(m){return m.c.id==='dokuhebi'||m.c.id==='dokuouja'||this.eq(m).some(b=>b.c.id==='dokujin')}
 bait(m){return m.c.id==='maimai'}
 duel(m,t){const k=m.c.id==='kusaritori'&&t.face;if(k)t.sw=t.sw?0:1;let r=this.duel0(m,t);if(k)t.sw=t.sw?0:1;if(this.rule===1&&m.c.id!=='shihai'&&t.c.id!=='shihai'&&r[0]!==9999&&r[1]!==9999)r=[r[1],r[0]];return r}
 duel0(m,t){const w=this.toxin(),o=this.ctrl(m),q=this.ctrl(t),can=(x,p)=>x.face&&!x.poison&&!(p&&this.up(p,'hasu')),pt=this.fang(m)&&can(t,q),pm=this.bait(t)&&t.face&&can(m,o);
  const dn=pt&&(this.atk(t)<=w||this.def(t)<=w);if(dn)return[9999,0];if(pm&&(this.atk(m)<=w||this.def(m)<=w))return[0,9999];
  return[Math.max(0,this.atk(m)-(pm?w:0))+(m.c.id==='shishi'?300:0)+this.vs(m,t),t.pos==='atk'?Math.max(0,this.atk(t)-(pt?w:0))+this.vs(t,m):Math.max(0,this.def(t)-(pt?w:0))]}
 // 守備表示の相手をこえた分もダメージになるか
 pierce(m){return m.c.f==='遊園地'&&!!this.ctrl(m)&&this.up(this.ctrl(m),'omochasensha')||m.c.id==='tsubasairuka'&&this.nb(m).length>0||m.c.id==='kitsunebana'&&!!this.ctrl(m)&&this.ne(this.ctrl(m))>3||m.c.id==='inoshishi'||m.c.id==='yukioni'||m.c.id==='iwaguma'||m.c.id==='ushiotoko'||m.c.id==='suishokabuto'||m.c.id==='kyozo'||m.c.id==='mizurei'||m.drill||m.drillT===this.turn||this.eq(m).some(b=>b.c.id==='okan'||b.c.id==='mitsuboko')}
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
 // 覚醒の下にあったカードは、上のモンスターが場をはなれると墓地へ
 shed(m){for(const x of m.un||[])this.bury(this.P[x.o],{c:x.c,u:x.u});m.un=undefined}
 leave(p,m){p.mon[p.mon.indexOf(m)]=null;if(m.c.id==='shihai'&&!this.P.some(q=>this.up(q,'shihai')))this.rule=0;if(m.c.god)p.mon.forEach((x,i)=>{if(x===undefined)p.mon[i]=null});this.shed(m);for(const q of this.P)q.back.forEach((b,i)=>{if(b&&b.eq===m.u){q.back[i]=null;q.grave.push({c:b.c,u:b.u})}});
  if(m.gata){const l=m.gata;m.gata=undefined;for(const x of l){const y=p.mon.filter(z=>z===null).length>(this.nie?1:0)?this.put(p,x.c,{pos:'def'}):null;if(y)y.owner=x.o;else this.bury(this.P[x.o],x)}}
  if(m.nomi){const l=m.nomi;m.nomi=undefined;for(const x of l){const q=this.P[x.k],y=q.mon.includes(null)?this.put(q,x.c):null;if(y)y.owner=x.o;else if(x.c.ex)this.P[x.o].ex.push({c:x.c.b0||x.c,u:this.uid++});else this.bury(this.P[x.o],{c:x.c,u:x.u})}(this.kaeri??=[]).push(l.length)}}
 draw(p,n=1){for(let k=0;k<n;k++){if(!p.deck.length)this.end(1-p.i);p.hand.push(p.deck.shift())}}
 // 墓地へ送る。骨鹿だけは、どこから送られても手札に戻る
 // 『根の国』は、どこから墓地へ行っても働く子がいるので、覚えておいて、すぐ後の kare で順に使う
 bury(o,x){if(x.c.b0)x={...x,c:x.c.b0};(x.c.id==='fushi'?o.hand:o.grave).push(x);if(x.c.f==='根の国'&&x.c.t==='モンスター'&&!x.c.ex)(this.kr??=[]).push([o,x])}
 // 大樹(22弾): 控えにいる間、『根の国』が墓地へ行くたび封印が1つとける。p.tane=とけた数
 fuin(p){return p.ex.find(h=>h.c.fuin)}
 async kare(){if(this.yq?.length)await this.tomosu();while(this.kr?.length){const[p,h]=this.kr.shift(),id=h.c.id,t=this.fuin(p);if(t&&(p.tane||0)<t.c.fuin){p.tane=(p.tane||0)+1;await this.ui.tane?.(p.i,p.tane,t.c.fuin)}
  if(id==='aokinoko')await this.by(id).heal(p,500);if(id==='shokuchu')await this.by(id).damage(this.foe(p),500);if(id==='suzuranhebi')await this.by(id).chill(p,500,'すずの音にあてられて');const d=p.did??={};if(id==='murasakidake'&&p.deck.length&&d.murasakidake!==this.turn){d.murasakidake=this.turn;this.by(id);this.draw(p);await this.ui.draw();await this.say(`${h.c.name}の力で1枚ドローした`)}
  if(id==='mokomoko'&&h.fd&&d.mokomoko!==this.turn&&p.grave.includes(h)&&p.mon.includes(null)){d.mokomoko=this.turn;h.fd=0;p.grave.splice(p.grave.indexOf(h),1);this.drop(p,h.c,{gr:1,pos:'def'});await this.ui.draw();await this.say(`${h.c.name}が、ふわっと芽を出した`)}
  const n=p.back.filter(b=>b?.face&&b.c.id==='nobirune').length;if(n)await this.by('nobirune').heal(p,200*n)}}
 // 封印がぜんぶとけて、自分のターンが来たら、根が盤をわって出る
 async mezame(p){const h=this.fuin(p);if(!h||(p.tane||0)<h.c.fuin||!p.mon.includes(null))return;p.ex.splice(p.ex.indexOf(h),1);p.tane=0;await this.ui.mezame?.(h.c,p.i);const m=this.put(p,h.c);await this.ui.show(h.c,`${this.name(p)}の目ざめ召喚`);await this.arrive(p,m,false,false)}
 // 相手のモンスターを木の中へ(巨神は1段だけ)。木が場をはなれると、leave で元の場へもどる
 async nomu(p,m){const f=this.foe(p),l=[];for(const x of this.mons(f)){if(await this.crack(f,x))continue;l.push(x)}if(!l.length)return;await this.ui.nomu?.(l,m,p.i);for(const x of l){this.leave(f,x);if(!x.c.tok)(m.nomi??=[]).push({c:x.c,u:x.u,o:x.owner,k:f.i})}await this.ui.draw();await this.say(`${m.c.name}が、${l.length}体をのみこんだ`)}
 toGrave(m){const o=this.P[m.owner];if(!m.c.tok)this.bury(o,{c:m.c,u:this.uid++})}
 // 場をはなれたモンスターを、持ち主の手札(またはデッキの上・下)へ。錬成モンスターは控えに戻る
 home(m,to){const o=this.P[m.owner],h={c:m.c.b0||m.c,u:this.uid++};if(m.c.tok)return;if(m.c.ex)o.ex.push(h);else if(to==='top')o.deck.unshift(h);else if(to==='under')o.deck.push(h);else o.hand.push(h)}
 near(a,at){const o=[2,1,3,0,4].filter(i=>a[i]===null);return o.length?at>=0?o.sort((x,y)=>Math.abs(x-at)-Math.abs(y-at))[0]:o[0]:-1}
 put(p,c,o={},at){let i=this.near(p.mon,at);if(i<0)return null;if(c.god){const r=p.mon.filter(Boolean);if(r.length>2)return null;p.mon.splice(0,SLOTS,r[0]||null,undefined,null,undefined,r[1]||null);i=2;o={god:3,...o}}const m={c,u:this.uid++,owner:p.i,pos:'atk',face:true,up:0,gup:0,attacks:0,lock:0,poison:false,born:this.turn,moved:false,...o};p.mon[i]=m;if(c.sou)this.kao(m);if(c.f==='遊園地'&&m.face)(this.yq??=[]).push([p,m]);for(const q of this.P)if(q.gate?.c.id==='sunadokei')q.gate.k++;return m}
 // 召喚のしかた以外で場に出す。出しおわったら flush で「場に出た時」の力を順に使う
 drop(p,c,o){const m=this.put(p,c,o);if(m&&m.face&&!c.ex&&c.tx)(this.due??=[]).push([p,m]);return m}
 async flush(){await this.kare();while(this.due?.length){const[p,m]=this.due.shift();if(m.face&&p.mon.includes(m)){await this.ui.draw();await this.onSummon(p,m)}}}
 async addPoison(m){const p=this.ctrl(m);if(p)await this.poisonAll(p,[m])}
 // 巨神がやぶられた(破壊・手札もどし)。のこりがあれば、ひびわれて場に残る
 async crack(p,m){if(!m.c.god||--m.god<1)return false;await this.ui.crack?.(m,p.i);await this.ui.draw();await this.say(`${m.c.name}の体が、ひびわれた。あと${m.god}回`);return true}
 // ちび悪魔を守備表示で場に出す。fr=このターンは生贄にできない
 async chibi(p,k,fr){let n=0;for(;k-->0;)if(this.put(p,this.C.find(c=>c.id==='chibiakuma'),{pos:'def',...(fr?{fresh:this.turn}:{})}))n++;if(n){await this.ui.draw();await this.say(`ちび悪魔が${n}体、とび出した`)}return n}
 three(p){return this.mons(p).length>2}
 async hinoko(p,m){if(m.c.id!=='iwao'||!m.face||!this.up2(p,'hajimarihi')||this.shi(p).length<2||!await this.yes(p,'墓地のモンスター2体をデッキにもどして、溶岩覇竜を守りますか?',m.c,()=>true))return false;for(let i=0;i<2;i++){const o=this.shi(p),x=o.reduce((a,b)=>b.c.p<a.c.p?b:a);p.grave.splice(p.grave.indexOf(x),1);p.deck.push(x)}this.shuffle(p.deck);await this.ui.draw();await this.say('はじまりの火が、溶岩覇竜を守った');return true}
 async destroy(m){const p=this.ctrl(m);if(!p)return;
  for(const q of this.P){const i=q.back.findIndex(b=>b&&b.eq===m.u&&b.c.id==='migawari');if(i>=0){const b=q.back[i];q.back[i]=null;q.grave.push({c:b.c,u:b.u});await this.say(`${b.c.name}が${m.c.name}のかわりに破壊された`);return}}
  if(await this.crack(p,m))return;
  if(await this.hinoko(p,m))return;
  if(m.c.id==='gaien'){const o=p.back.filter(b=>b&&b.face&&b.c.k==='装備');if(o.length&&await this.yes(p,'装備カード1枚を墓地へ送って、破壊をふせぎますか?',m.c,()=>true)){const b=await this.pick(p,'墓地へ送る装備カード',o,()=>0);p.back[p.back.indexOf(b)]=null;p.grave.push({c:b.c,u:b.u});await this.ui.draw();await this.say(`${b.c.name}が${m.c.name}を守った`);return}}
  const heir=this.eq(m).some(b=>b.c.id==='ihin'),at=p.mon.indexOf(m),host=m.c.hy?m.un?.[0]:m.c.sn?m.un?.[1]:0;if(host)m.un=m.c.sn?[m.un[0]]:undefined;this.leave(p,m);this.toGrave(m);await this.say(`${m.c.name}が破壊された`);if(m.c.f==='遊園地'&&m.face&&p.akari>0&&this.kan(p)){p.akari--;await this.ui.akari?.(p.i,p.akari,this.kan(p).c.kan)}
  const id=m.c.id;
  if(host)await this.remain(host,at);
  if(m.poison)await this.burst(p);
  if(id==='chikaikishi'&&m.paid)await this.by('chikaikishi').heal(p,m.paid/2);
  if(id==='matoryo'){const a=[p.hand,p.deck].find(l=>l.some(x=>x.c.id===id));if(a&&p.mon.includes(null)){const x=a.splice(a.findIndex(x=>x.c.id===id),1)[0];if(a===p.deck)this.shuffle(a);this.drop(p,x.c,{pos:'def'});await this.say('中から、もう1体出てきた');await this.flush()}}
  if(id==='youganimo')await this.seek(p,p.deck.filter((h,i,l)=>h.c.t==='モンスター'&&h.c.a==='水'&&h.c.p<=1500&&!h.c.ex&&l.findIndex(y=>y.c.id===h.c.id)===i));
  if(id==='iwakajiri')await this.regain(p,c=>c.f==='谷の竜'&&!c.s&&c.id!=='iwakajiri');
  if(id==='bikkuri')await this.by('bikkuri').call0(p,c=>c.p<=1500&&c.id!=='bikkuri');
  if(id==='hebi')for(let k=0;k<2;k++)this.put(p,this.C.find(c=>c.id==='kubi'),{pos:'def'});
  if(id==='fushi')await this.say('火ともしの骨鹿は手札に戻った');
  if(id==='kurage'){this.by('kurage').draw(p);await this.say('水晶クラゲの力で1枚ドローした')}
  if(id==='nezumi')await this.by('nezumi').sting(p);
  if(id==='shinju')await this.by('shinju').heal(p,800);
  if(id==='konomi'){const o=p.grave.filter(g=>g.c.t==='モンスター'&&g.c.s===0&&g.c.id!=='konomi');if(o.length){const x=await this.pick(p,'手札に戻すモンスター',o,()=>this.ai.best(this,p,o));p.grave.splice(p.grave.indexOf(x),1);p.hand.push(x);await this.say(`${x.c.name}を手札に戻した`)}}
  if(id==='honehei')await this.by('honehei').dig(p,5,c=>c.f==='骨'&&!c.ex,'手札に加える『骨』');if(id==='onibi')await this.by('onibi').back0(p,c=>c.f==='おばけ');
  if(id==='suisho3'){const o=p.grave.filter(g=>g.c.a==='光'&&!g.c.ex&&g.c.id!=='suisho3');if(o.length){const x=await this.pick(p,'手札に戻すモンスター',o,()=>this.ai.best(this,p,o));p.grave.splice(p.grave.indexOf(x),1);p.hand.push(x);await this.say(`${x.c.name}を手札に戻した`)}}
  if(id==='yamiga')await this.feed(p,g=>g.c.f==='星'&&g.c.id!=='yamiga'&&!g.c.ex,1);
  if(id==='yoru'){const f=this.foe(p);if(f.hand.length){const h=await this.pick(f,'捨てる手札を選ぶ',[...f.hand],()=>this.ai.worst(this,f));f.hand.splice(f.hand.indexOf(h),1);this.bury(f,h);await this.say(`${this.name(f)}は手札を1枚捨てた`);await this.thrown(f,h)}}
  if(heir){this.draw(p);await this.say('古兵の遺品の力で1枚ドローした')}
  await this.kare()}
 // 毒のモンスターが破壊された時(毒王蛇・はじける毒ぶくろ)。p=破壊された側
 async burst(p){const f=this.foe(p),n=this.mons(f).filter(x=>x.face&&x.c.id==='dokuouja').length;if(n)await this.by('dokuouja').heal(f,500*n);
  if(this.mons(p).some(x=>x.face&&!x.poison)&&await this.trap(f,'fukuro','毒のモンスターが破壊されました。罠カードを発動しますか?')){if(f.deck.length)this.draw(f);await this.poisonAll(p,this.mons(p))}}
 // 装備カードを1枚付ける(手札からではなく、力で付ける時)
 async wear(p,h,x){const i=this.free(p);if(i<0)return;p.back[i]={c:h.c,u:h.u,face:true,set:this.turn,eq:x.u};await this.ui.draw();await this.say(`${x.c.name}に${h.c.name}を装備した`);if(h.c.id==='dokujin')await this.by('dokujin').sting(p)}
 // 使った札を相手が消せるか。消されたらtrue(カウンターにはカウンターだけで返せる)
 async negated(p,c){const f=this.foe(p);
  if(c.t==='魔法'&&this.sick(p).length&&await this.trap(f,'gaeshi',`相手が「${c.name}」を発動しました。カウンター罠を発動しますか?`)){await this.say(`${c.name}は無効になった`);return true}
  if(c.t==='魔法'&&this.up(f)&&await this.trap(f,'sakanami',`相手が「${c.name}」を発動しました。カウンター罠を発動しますか?`)){const o=this.mons(f).filter(m=>m.face),x=await this.pick(f,'手札に戻す自分のモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)<this.atk(a)?b:a)));await this.toHand(f,x);await this.say(`${c.name}は無効になった`);return true}
  if(c.t==='魔法'){if(f.lp<=500||!await this.trap(f,'dokuro',`相手が「${c.name}」を発動しました。カウンター罠を発動しますか?`,()=>f.lp>1200))return false;await this.damage(f,500)}
  else if(this.mons(f).some(m=>m.face&&m.c.a==='風')&&await this.trap(f,'kago',`相手が「${c.name}」を発動しました。カウンター罠を発動しますか?`));
  else{if(f.lp<=500||!await this.trap(f,'chikai',`相手が「${c.name}」を発動しました。カウンター罠を発動しますか?`,()=>f.lp>1200))return false;await this.damage(f,500)}
  await this.say(`${c.name}は無効になった`);return true}
 async trap(p,id,q,ai){if(this.atkr?.c.id==='tenrin'&&this.ctrl(this.atkr)!==p)return false;const i=p.back.findIndex(b=>b&&!b.face&&b.c.id===id&&b.set<this.turn&&b.nap!==this.turn);if(i<0||(this.up(this.foe(p),'ma')&&p.traps>=1))return false;const b=p.back[i];if(!await this.yes(p,q,b.c,ai))return false;
  p.traps++;if(b.c.k==='永続')b.face=true;else{p.back[i]=null;p.grave.push({c:b.c,u:b.u})}
  await this.ui.show(b.c,`${this.name(p)}の${b.c.k==='通常'?'':b.c.k}罠`);
  if(await this.negated(p,b.c)){if(b.face){p.back[p.back.indexOf(b)]=null;p.grave.push({c:b.c,u:b.u})}return false}return true}
 // 攻撃された時に、セットてある速攻魔法で返す
 async quick(p,m,t){for(const id of['ho','kakera','gokko','hoegoe','koushin','daigassho','machibuse','michi']){const b=p.back.find(b=>b&&!b.face&&b.c.id===id&&b.set<this.turn&&b.nap!==this.turn);if(!b||!this.up(p)||(id==='hoegoe'&&t?.c.f!=='谷の竜')||(id==='koushin'&&t?.c.f!=='楽団')||(id==='machibuse'&&t?.c.f!=='牙'))continue;
   const lose=t&&t.face&&(t.pos==='atk'?this.atk(m)>this.atk(t):this.atk(m)>this.def(t));
   if(await this.yes(p,`${m.c.name}が攻撃してきました。速攻魔法を発動しますか?`,b.c,()=>lose&&(id==='michi'||(t.pos==='atk'&&this.atk(m)<this.atk(t)+(id==='gokko'?t.c.f==='おもちゃ'?900:500:id==='hoegoe'?500:id==='koushin'?400:id==='daigassho'?200*this.zoku(p,1).size:id==='kakera'?t.c.kh?900:400:700)))))await this.magic(p,b,t)}}
 need(p,c){return c.id==='ryu'&&p.grave.length>=10?1:c.s}
 // 生贄にできるモンスター。ラッパで集まった『ちびあわ』は、そのターンはできない
 offer(p){return this.mons(p).filter(m=>m.fresh!==this.turn&&!m.c.god)}
 canSummon(p,h){const s=h.c.t==='モンスター'?this.need(p,h.c):0;return h.c.t==='モンスター'&&this.canCall(p)&&this.offer(p).length>=s&&(s>0||p.mon.includes(null))}
 // 場のモンスターを持ち主の手札に戻す(3弾の柱)。戻ると得をする子と、深海の神殿もここで働く
 rooted(m){return m.c.id==='yokuju'&&m.face}
 async toHand(p,m){if(this.rooted(m))return this.say(`${m.c.name}は根をはっていて動かない`);if(await this.crack(p,m))return;await this.ui.tide?.(m,p.i);this.leave(p,m);if(m.c.tok)return this.ui.draw();const o=this.P[m.owner],f=this.foe(p);this.home(m);p.gone=this.turn;await this.ui.draw();
  {const w=this.P[this.active],a=this.mons(w).find(x=>x.face&&x.c.id==='ashika'&&x.sang!==this.turn);if(a&&w.deck.length){a.sang=this.turn;this.by('ashika').draw(w);await this.say('波乗りアシカの力で1枚ドローした')}}
  if(m.c.id==='kani')await this.by('kani').heal(o,1000);if(m.c.id==='tobi'&&o.deck.length){this.by('tobi').draw(o);await this.say('飛魚の力で1枚ドローした')}
  const k=f.back.filter(b=>b&&b.face&&b.c.id==='shinden').length;if(k)await this.by('shinden').damage(p,400*k)}
 // 相手の表側表示モンスター1体(ok で絞る)を選んで手札に戻す
 async tide(p,ok=()=>true,title='手札に戻す相手のモンスター'){const f=this.foe(p),o=this.mons(f).filter(m=>m.face&&ok(m)&&!this.rooted(m));if(!o.length)return;const x=await this.pick(p,title,o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));await this.toHand(f,x);if(!this.ctrl(x))await this.say(`${x.c.name}は手札に戻された`)}
 // 相手の力でこわせる・戻せるカード(舞台の幕の間は、0枚)。blown=こわされた・戻された後
 loose(f){return f.maku>=this.turn?[]:f.back.filter(Boolean)}
 async blown(f,c){if(c.id==='nemurukaseki'){await this.say('化石が目をさました');await this.chikara(f,2)}if(c.id==='fusen24')await this.seek17(f,()=>true,'遊園地');if(c.id==='shizumifune')await this.seek17(f,()=>true,'底なし');if(c.id==='mushinosu')await this.nagasu(f,2,c=>c.f==='根の国',3);if(c.id==='gakuya'&&f.deck.length){this.by('gakuya').draw(f,Math.min(2,f.deck.length));await this.ui.draw();await this.say('びっくり箱がはじけて、2枚ドローした')}if(c.id==='kakuremino'||c.id==='tokibakudan')await this.by('tokibakudan').damage(this.foe(f),1000);if(c.id==='kudaketamon')await this.chibi(f,2);if(c.id==='warepearl'&&f.deck.length){this.by('warepearl').draw(f);await this.ui.draw();await this.say('われた真珠の力で1枚ドローした')}if(c.id==='takarawana'){const p=this.foe(f),o=this.mons(p);if(o.length){const x=await this.pick(f,'破壊する相手のモンスター',o,()=>o.indexOf(o.reduce((a,b)=>(b.face?this.atk(b):1500)>(a.face?this.atk(a):1500)?b:a)));await this.say('宝箱のしかけが動いた');await this.destroy(x)}}if(c.id==='kyakusekiana'){const o=this.mons(f).filter(m=>m.face&&m.c.f==='闘士'&&this.nexts(f,m).length);if(o.length){const v=m=>this.nexts(f,m)[0].c.p,x=await this.pick(f,'昇華させる『闘士』',o,()=>o.indexOf(o.reduce((a,b)=>v(b)>v(a)?b:a)));await this.rise(f,x)}}if(c.id==='shizumutourou')await this.by('shizumutourou').nagasu(f,2);if(c.id==='kuzuretenjo')await this.by('kuzuretenjo').back0(f,c=>c.f==='聖堂');if(c.id==='yukidaruma')await this.by('yukidaruma').back0(f,c=>c.f==='氷像');if(c.id==='ikaku'&&f.deck.length){this.by('ikaku').draw(f);await this.ui.draw();await this.say('うなり声がひびいて、1枚ドローした')}}
 // 相手の魔法・罠1枚を手札に戻す
 async tideBack(p){const f=this.foe(p),o=this.loose(f);if(!o.length)return;const x=await this.pick(p,'手札に戻す相手の魔法・罠',o.map((b,i)=>({no:b.face?b.c.name:`セットカード ${i+1}`,b})),()=>0);f.back[f.back.indexOf(x.b)]=null;f.hand.push({c:x.b.c,u:this.uid++});await this.say('魔法・罠カードを手札に戻した');await this.blown(f,x.b.c)}
 // まだ召喚できるか。ふつうは1ターンに1回。more=もう1度召喚できる回数、大海獣がいれば2回まで
 canCall(p){return !p.summoned||p.more>0||((p.calls||0)<2&&this.up(p,'kaiou'))}
 async again(p){p.more=(p.more||0)+1;await this.say('もう1度召喚できる')}
 async discard(f){if(!f.hand.length)return;const h=await this.pick(f,'捨てる手札を選ぶ',[...f.hand],()=>this.ai.worst(this,f));f.hand.splice(f.hand.indexOf(h),1);this.bury(f,h);await this.say(`${this.name(f)}は手札を1枚捨てた`);await this.thrown(f,h)}
 // カードの力で手札からすてられた時(12弾)
 async thrown(p,h){await this.sent(p,h);if(h.c.id==='yukiookami')await this.by('yukiookami').nagasu(p,1,c=>c.yo,2);if(h.c.id!=='wakabacho'||!p.mon.includes(null)||!p.grave.includes(h)||(p.did??={}).wakabacho===this.turn)return;p.did.wakabacho=this.turn;p.grave.splice(p.grave.indexOf(h),1);this.drop(p,h.c,{gr:1,pos:'def'});await this.ui.draw();await this.say('若葉チョウは、ひらりと場に出た');await this.flush()}
 // デッキの上n枚から条件に合う1枚を手札へ。残りは下へ
 async dig(p,n,ok,t){const a=p.deck.splice(0,n),o=a.filter(h=>ok(h.c));const x=await this.pick(p,t,o,()=>this.ai.best(this,p,o));if(x)p.hand.push(x);p.deck.push(...a.filter(y=>y!==x));await this.say(x?`${this.name(p)}は1枚手札に加えた`:'合うカードがなかった')}
 async onFlip(m){const p=this.ctrl(m);if(p&&m.c.f==='遊園地'){(this.yq??=[]).push([p,m]);await this.kare()}if(p&&m.c.id==='sunaterebi'){await this.say('すなあらしテレビの「リバース」');await this.irekae1(p)}if(p&&m.c.id==='tsutsugai')await this.chill(p,1000,'はさみではさまれて');if(p&&m.c.id==='kibakomimizu'){await this.say('木箱のぬしの「リバース」');await this.nagasu(p,1,c=>c.f==='根の国',3)}if(p&&m.c.id==='murasakigumo'){const o=this.mons(this.foe(p)).filter(x=>x.face&&this.atk(x)<=1500);if(o.length){await this.say('むらさきグモの草の「リバース」');await this.destroy(await this.pick(p,'破壊する相手のモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a))))}}if(p&&m.c.id==='kemuriakuma'){await this.say('けむりの悪魔の「リバース」');await this.chibi(p,1)}if(p&&m.c.id==='uranai'){await this.say('うらないガメの「リバース」');await this.dig(p,5,c=>c.t==='魔法','手札に加える魔法')}
  if(p&&m.c.id==='uzu'){await this.say('渦の精の「リバース」');this.leave(p,m);this.P[m.owner].deck.push({c:m.c,u:this.uid++});await this.ui.draw();const f=this.foe(p),o=this.mons(f);if(o.length){const x=await this.pick(p,'手札に戻す相手のモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));await this.toHand(f,x);await this.say(`${x.face?x.c.name:'裏側守備表示のモンスター'}を手札に戻した`)}}
  if(p&&m.c.id==='teate'&&p.mon.includes(null)&&p.grave.some(h=>h.c.f==='闘士'&&!h.c.s&&!h.c.ex&&h.c.t==='モンスター')){await this.say('手当てのエルフの「リバース」');await this.back0(p,c=>c.f==='闘士')}
  if(p&&m.c.id==='fukanamekuji'&&this.foe(p).gate){await this.say('深海ナメクジの「リバース」');await this.tick(this.foe(p),-1)}
  if(p&&m.c.id==='nozokidama'){await this.say('のぞき玉の「リバース」');const o=this.mons(this.foe(p)).filter(x=>x.face&&x.pos==='atk');if(o.length){const x=await this.pick(p,'守備表示にするモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));await this.guard(x);await this.say(`${x.c.name}は守備表示になった`)}}
  if(p&&m.c.id==='fuyugaeru'){await this.say('冬ごもりガエルの「リバース」');await this.freeze(p)}
  if(p&&m.c.id==='shiohashira'){await this.say('塩の柱の人の「リバース」');await this.back0(p,c=>c.f==='聖堂'&&c.id!=='shiohashira')}
  if(p&&m.c.id==='kawahebi'){await this.say('川ヘビの「リバース」');await this.mill(p,3)}
  if(p&&m.c.id==='tsubohebi'){const o=p.deck.filter((h,i,l)=>h.c.f==='迷宮'&&!h.c.ex&&l.findIndex(z=>z.c.id===h.c.id)===i);if(o.length){await this.say('つぼの中のヘビの「リバース」');await this.seek(p,o)}}
  if(p&&m.c.id==='mizugama'){const o=p.grave.filter(h=>h.c.f==='牙'&&!h.c.ex&&h.c.id!=='mizugama');if(o.length){await this.say('水ためガマの「リバース」');const x=await this.pick(p,'手札に加える『牙』',o,()=>this.ai.best(this,p,o));p.grave.splice(p.grave.indexOf(x),1);p.hand.push(x);await this.ui.draw();await this.say(`${x.c.name}を手札に加えた`)}}
  if(p&&m.c.id==='tsukiyotake'){const o=p.grave.filter(h=>h.c.f==='森の民'&&!h.c.ex&&h.c.id!=='tsukiyotake');if(o.length){await this.say('月夜ダケの「リバース」');const x=await this.pick(p,'手札に加える『森の民』',o,()=>this.ai.best(this,p,o));p.grave.splice(p.grave.indexOf(x),1);p.hand.push(x);await this.ui.draw();await this.say(`${x.c.name}を手札に加えた`)}}
  if(p&&m.c.id==='tsurubiki'){const o=this.mons(this.foe(p)).filter(x=>x.face);if(o.length){await this.say('がいこつの弦ひきの「リバース」');const x=await this.pick(p,'弱らせるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));x.up-=600;await this.ui.draw();await this.say(`${x.c.name}は弦の音で弱った`)}}
  if(p&&m.c.id==='nemurigame'){await this.say('ねむりガメの「リバース」');if(p.deck.length)this.draw(p);await this.heal(p,500)}
  if(p&&m.c.id==='kinoko'){await this.say('胞子茸の「リバース」');await this.poisonAll(this.foe(p),this.mons(this.foe(p)))}}
 // ---- 錬成召喚(4弾): 自分の場の決まった2体と、手札1枚(どれでも。持ち主が選ぶ)を墓地へ送り、控えのデッキから1体出す。1ターンに1回。ふつうの召喚とは別
 fits(q,m){return m.face&&!m.c.ex&&!m.c.god&&((q==='風'&&m.c.id==='kojika')||q===m.c.a||q===m.c.id||q==='#'+m.c.f)}
 fusions(p){if(p.ren||!p.ex.length||!p.hand.length)return[];const o=this.mons(p),r=[],seen=new Set;for(const h of p.ex){if(seen.has(h.c.id))continue;seen.add(h.c.id);if(!h.c.re)continue;const[x,y]=h.c.re;for(let i=0;i<o.length;i++)for(let j=i+1;j<o.length;j++){const a=o[i],b=o[j];if((this.fits(x,a)&&this.fits(y,b))||(this.fits(x,b)&&this.fits(y,a)))r.push({h,a,b})}}return r}
 // x=錬成に使う手札。null なら使わない(赤い月は、その魔法が手札1枚分)。「捨てる」ではないので、捨てた時の力は動かない
 async fuse(p,h,a,b,x){if(x!==null&&!p.hand.includes(x))x=await this.pick(p,'錬成に使う手札をえらぶ',[...p.hand],()=>this.ai.fcard(this,p));const at=p.mon.indexOf(b),cs=[a.c.id,b.c.id];p.ren++;await this.ui.fuse?.(a,b,h.c,p.i,x);
  if(x){p.hand.splice(p.hand.indexOf(x),1);this.bury(p,x)}for(const m of[a,b]){this.leave(p,m);this.toGrave(m)}p.ex.splice(p.ex.indexOf(h),1);const m=this.put(p,h.c,{},at);await this.ui.show(h.c,`${this.name(p)}が錬成召喚した`);
  for(const id of cs){if(id==='aocho'&&p.deck.length){this.by('aocho').draw(p);await this.say('青葉の蝶の力で1枚ドローした')}if(id==='hitsuji')await this.by('hitsuji').heal(p,1200);if(id==='oushi'){this.by('oushi');m.up+=500;m.drill=true}if(id==='tsumuji')await this.by('tsumuji').tideBack(p);if(id==='hifuki')await this.by('hifuki').damage(this.foe(p),700);if(id==='lens'&&p.deck.length){this.by('lens').draw(p);await this.say('金の目玉の力で1枚ドローした')}if(id==='tateita')m.shield=(m.shield||0)+1;if(id==='tettsui')m.drill=true;if(id==='kabocha')await this.by('kabocha').heal(p,1000);if(id==='honehebi')await this.regain(p,c=>c.f==='骨'&&c.id!=='honehebi');if(id==='kojika'){const o=this.mons(this.foe(p)).filter(x=>x.face);if(o.length){const x=await this.pick(p,'根でつかまえるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));x.lock=Math.max(x.lock,this.turn+1);await this.say(`${x.c.name}は根につかまって動けない`)}}}
  m.parts=cs.filter(id=>['tateita','tettsui','oushi'].includes(id))
  await this.arrive(p,m,false,true);await this.cog(p)}
 // ---- 集結召喚(5弾): 同じ仲間の生贄0が3体ならぶと、控えのデッキから隊長が出る。3体は残る。1ターンに1回
 rallies(p){if(p.syu||!p.mon.includes(null))return[];const seen=new Set,r=[];for(const h of p.ex){if(!h.c.sq||seen.has(h.c.id))continue;seen.add(h.c.id);const l=this.mons(p).filter(m=>m.face&&!m.c.ex&&m.c.s===0&&this.kin(h.c.sq,m));if(l.length>=3)r.push({h,l:l.slice(0,3)})}return r}
 async rally(p,h,at){const r=this.rallies(p).find(r=>r.h===h);if(!r)return;p.syu++;await this.ui.rally?.(r.l,h.c,p.i);p.ex.splice(p.ex.indexOf(h),1);const m=this.put(p,h.c,{},at);await this.ui.show(h.c,`${this.name(p)}が集結召喚した`);await this.arrive(p,m,false,false);await this.cog(p)}
 // ---- 覚醒召喚(7弾): 同じ属性の生贄0を2体重ねて、控えのデッキから1体出す。2体は下に残り、1ターンに1度、はがして力を使う。1ターンに1回
 awakens(p){if(p.kak||!p.ex.length)return[];const o=this.mons(p).filter(m=>m.face&&!m.c.ex&&m.c.s===0),r=[],seen=new Set;for(const h of p.ex){if(!h.c.ak||seen.has(h.c.id))continue;seen.add(h.c.id);const l=o.filter(m=>m.c.a===h.c.ak||m.c.id==='raikoryu');for(let i=0;i<l.length;i++){for(let j=i+1;j<l.length;j++)r.push({h,a:l[i],b:l[j]});if(l[i].c.id==='futago')r.push({h,a:l[i],b:l[i]})}}return r}
 async awake(p,h,a,b){const l=a===b?[a]:[a,b],at=p.mon.indexOf(b),un=[];p.kak=1;await this.ui.awake?.(a,b,h.c,p.i);for(const m of l){this.leave(p,m);un.push({c:m.c,u:this.uid++,o:m.owner})}
  p.ex.splice(p.ex.indexOf(h),1);const m=this.put(p,h.c,{un},at),k=un.filter(x=>x.c.id==='ishimori').length;if(k){m.shield=k;m.parts=Array(k).fill('ishimori')}if(a===b)m.up-=700;await this.ui.show(h.c,`${this.name(p)}が覚醒召喚した`);await this.arrive(p,m,false,false);await this.chime(p)}
 // いま、下のカードをはがして力を使えるか
 canPeel(p,m){const f=this.foe(p),id=m.c.id;return m.face&&!!m.c.ak&&m.un?.length>0&&m.peeled!==this.turn&&this.active===p.i&&({seishin:()=>this.up(f)&&!m.attacks,hokushin:()=>this.up(f),amagake:()=>!m.extra&&this.turn>1&&!p.main2,ishiyoku:()=>true,suisei:()=>true,amanogawa:()=>p.deck.length>0,sofubi:()=>this.turn>1&&!p.main2&&!m.attacks,orugo:()=>this.up(f),ofuro:()=>this.mons(f).some(x=>x.face&&this.atk(x)<=2000&&!this.rooted(x)),tsumiryu:()=>p.grave.some(g=>g.c.f==='おもちゃ'&&g.c.t==='モンスター'&&!g.c.ex),gaga:()=>this.mons(f).some(x=>x.face&&this.atk(x)<=1900),iwayoroi:()=>p.grave.some(g=>g.c.a==='地'&&!g.c.ex),takinobori:()=>p.hand.length>0&&p.deck.length>1,shippujin:()=>this.mons(f).some(x=>x.pos==='def'),sourai:()=>this.up(f),yaten:()=>p.mon.includes(null)&&p.grave.some(g=>g.c.t==='モンスター'&&!g.c.s&&!g.c.ex)}[id]?.()??false)}
 // 下のカードをk枚はがして墓地へ。「はがされた時」の力が働く。はがした数を返す
 async strip(p,m,k){let n=0;for(;n<k&&m.un?.length;n++){const o=m.un,v={hotaru:9,rashin:9,houki:8,koumori:7,numakoryu:8,takichou:6,yukemuri:-1,shizuku:6,ginboshi:-1,bareri:this.up(this.foe(p))?7:0},x=o.length>1&&o.some(y=>y.c.id!==o[0].c.id)?await this.pick(p,'はがすカード',o,()=>o.indexOf(o.reduce((a,b)=>(v[b.c.id]||0)>(v[a.c.id]||0)?b:a))):o[0];m.un=o.filter(y=>y!==x);await this.ui.peel?.(m,x.c);const w=this.P[x.o],id=x.c.id;
   if(id==='rashin'){w.hand.push({c:x.c,u:this.uid++});await this.say('羅針のフクロウは手札に戻った')}else this.bury(w,{c:x.c,u:x.u});await this.ui.draw();
   if(id==='hotaru'&&p.deck.length){this.by('hotaru').draw(p);await this.say('星ほたるの力で1枚ドローした')}if(id==='houki')await this.by('houki').damage(this.foe(p),500);if(id==='shizuku')await this.by('shizuku').heal(p,700);if(id==='koumori')await this.by('koumori').tideBack(p);if(id==='takichou')await this.by('takichou').heal(p,800);if(id==='numakoryu')await this.fetch(p);if(id==='bareri'){const o=this.mons(this.foe(p)).filter(x=>x.face);if(o.length){const x=await this.pick(p,'目を回すモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));x.up-=800;x.tmp=(x.tmp||0)-800;await this.say(`${x.c.name}は目が回って弱った`)}}
   for(const b of p.back)if(b&&b.face&&b.c.id==='tobira')await this.by('tobira').heal(p,500)}return n}
 async peel(p,m){if(!this.canPeel(p,m))return;const f=this.foe(p),max=o=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a));m.peeled=this.turn;await this.strip(p,m,1);const o=this.mons(f).filter(x=>x.face);
  switch(m.c.id){
  case'seishin':m.lock=Math.max(m.lock,this.turn);if(o.length)await this.destroy(await this.pick(p,'破壊する相手のモンスター',o,()=>max(o)));break;
  case'hokushin':if(o.length){const x=await this.pick(p,'弱らせるモンスター',o,()=>max(o));x.up-=1000;x.tmp=(x.tmp||0)-1000;x.gup-=1000;x.gtmp=(x.gtmp||0)-1000;await this.say(`${x.c.name}は星の光で弱った`)}break;
  case'amagake':m.extra=true;await this.say('天翔鳥はもう1度攻撃できる');break;
  case'ishiyoku':p.wall=this.turn+1;await this.say('石の翼がみんなを守る');break;
  case'suisei':await this.damage(f,700);break;
  case'amanogawa':if(p.deck.length){this.draw(p);await this.say(`${this.name(p)}は1枚ドローした`)}break;
  case'gaga':{const l=o.filter(x=>this.atk(x)<=1900);if(l.length)await this.destroy(await this.pick(p,'牙でくだく相手のモンスター',l,()=>max(l)))}break;
  case'iwayoroi':await this.regain(p,c=>c.a==='地');break;
  case'takinobori':await this.putBack(p);this.draw(p,2);await this.say(`${this.name(p)}は2枚ドローした`);break;
  case'shippujin':{const l=this.mons(f).filter(x=>x.pos==='def');if(l.length){const x=await this.pick(p,'起き上がらせる相手のモンスター',l,()=>l.indexOf(l.reduce((a,b)=>(b.face?this.atk(b):1500)<(a.face?this.atk(a):1500)?b:a)));if(!x.face){await this.ui.reveal?.(x);x.face=true}x.pos='atk';x.up-=500;x.tmp=(x.tmp||0)-500;await this.ui.draw();await this.say(`${x.c.name}は風で起き上がった`)}}break;
  case'sourai':{const l=[...o];for(let i=0;i<2&&l.length;i++){const x=await this.pick(p,'雷を落とす相手のモンスター',l,()=>max(l));l.splice(l.indexOf(x),1);x.up-=800;x.tmp=(x.tmp||0)-800;await this.ui.draw();await this.say(`${x.c.name}は雷で弱った`)}}break;
  case'sofubi':m.up+=500;m.tmp=(m.tmp||0)+500;m.drillT=this.turn;await this.say('ねじが巻かれて、力がみなぎった');break;
  case'orugo':if(o.length){const x=await this.pick(p,'ねむらせるモンスター',o,()=>max(o));x.lock=Math.max(x.lock,this.turn+1);await this.say(`${x.c.name}はねむって動けない`)}break;
  case'ofuro':await this.tide(p,x=>this.atk(x)<=2000);break;
  case'tsumiryu':{for(let i=0;i<2;i++){const l=p.grave.filter(g=>g.c.f==='おもちゃ'&&g.c.t==='モンスター'&&!g.c.ex);if(!l.length)break;const x=await this.pick(p,'デッキの下に戻す『おもちゃ』',l,()=>0);p.grave.splice(p.grave.indexOf(x),1);p.deck.push(x)}if(p.deck.length){this.draw(p);await this.say(`${this.name(p)}は1枚ドローした`)}}break;
  case'yaten':await this.back0(p,()=>true)}
  await this.ui.draw()}
 // ---- 憑依召喚(8弾): 自分の表側の生贄0『おもちゃ』1体に、控えのお化けが重なる。破壊されると、下の子が守備表示で場に残る。1ターンに1回
 haunts(p){if(p.hyo||!p.ex.length)return[];const seen=new Set,r=[];for(const h of p.ex){if(!h.c.hy||seen.has(h.c.id))continue;seen.add(h.c.id);for(const a of this.mons(p))if(a.face&&!a.c.ex&&a.c.s===0&&a.c.f===h.c.hy)r.push({h,a,b:a})}return r}
 async haunt(p,h,a){const at=p.mon.indexOf(a),id=a.c.id;p.hyo=1;await this.ui.haunt?.(a,h.c,p.i);const eq=this.eq(a);p.mon[at]=null;p.ex.splice(p.ex.indexOf(h),1);const m=this.put(p,h.c,{un:[{c:a.c,u:this.uid++,o:a.owner}]},at);
  for(const b of eq)if(b.c.id==='nuiito')b.eq=m.u;else for(const q of this.P){const i=q.back.indexOf(b);if(i>=0){q.back[i]=null;q.grave.push({c:b.c,u:b.u})}}
  await this.ui.show(h.c,`${this.name(p)}が憑依召喚した`);
  if(id==='madara')await this.by('madara').damage(this.foe(p),500);if(id==='watahitsu')await this.by('watahitsu').heal(p,600);if(id==='ahiru')await this.by('ahiru').tideBack(p);if(id==='hato'&&p.deck.length){this.by('hato').draw(p);await this.say('木のハトの力で1枚ドローした')}
  await this.arrive(p,m,false,false);await this.chime(p)}
 // ---- 運命召喚(14弾): 生贄0の仲間1体を生贄に、コインを3回投げて、表の数(0〜3)の姿(c.forms)で控えから出る。1ターンに1回
 fates(p){if(p.unmei||!p.ex.length)return[];const seen=new Set,r=[];for(const h of p.ex){if(!h.c.fate||seen.has(h.c.id))continue;seen.add(h.c.id);for(const a of this.mons(p))if(a.face&&!a.c.ex&&!a.c.tok&&a.c.s===0&&a.c.f===h.c.f)r.push({h,a,b:a})}return r}
 // コインを n 枚投げた結果 {a:[表か], sure:必ず表の番号, re:投げ直した番号}
 roll(p,n,sure){const a=Array.from({length:n},()=>this.rnd()<.5);let re=-1,s=-1;if(p.omoi===this.turn){sure=1;p.omoi=0}if(sure){s=0;a[0]=true}
  if(a.includes(false)&&(p.did??={}).majinko!==this.turn&&this.up(p,'majinko')){p.did.majinko=this.turn;re=a.indexOf(false);a[re]=this.rnd()<.5}return{a,sure:s,re,n:a.filter(Boolean).length}}
 // 投げ終わった時に働く子
 async tossed(p,r){const no=r.a.length-r.n,f=this.foe(p);for(const m of this.mons(p)){if(!m.face)continue;if(m.c.id==='samayou')await this.by('samayou').heal(p,300);if(m.c.id==='kakefuda'&&r.n>1)await this.by('kakefuda').heal(p,500);if(m.c.id==='kuyashi'&&no)await this.by('kuyashi').damage(f,300*no);if(m.c.id==='honomajin'&&r.n)await this.by('honomajin').damage(f,300*r.n)}}
 async coins(p,n){const r=this.roll(p,n);await this.ui.coins?.(p.i,r.a,r.sure,r.re);await this.tossed(p,r);return r.n}
 async fate(p,h,a){const at=p.mon.indexOf(a),id=a.c.id;p.unmei=1;const r=this.roll(p,3,id==='coinsei'),c=h.c.forms[r.n];await this.ui.fate?.(a,c,p.i,r.a,r.sure,r.re);
  this.leave(p,a);this.toGrave(a);p.ex.splice(p.ex.indexOf(h),1);const m=this.put(p,c,{},at);await this.ui.show(c,`${this.name(p)}が運命召喚した`);await this.tossed(p,r);
  if(id==='taimatsu'){this.by('taimatsu');m.up+=500;await this.ui.draw()}if(id==='mizugame'&&p.deck.length){this.by('mizugame').draw(p);await this.ui.draw();await this.say('水がめの精の力で1枚ドローした')}
  if(id==='yabure'&&r.n<2&&p.deck.length){this.by('yabure').draw(p);await this.ui.draw();await this.say('やぶれた挑戦者の力で1枚ドローした')}
  if(id==='kyokugei'&&r.n){const o=this.mons(this.foe(p)).filter(x=>x.face);if(o.length){const x=await this.pick(p,'弱らせるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));x.up-=300*r.n;await this.ui.draw();await this.say(`${x.c.name}は火の輪におどろいて、攻撃力-${300*r.n}`)}}
  if(r.n)for(const b of p.back)if(b?.face&&b.c.id==='meikyuzu')await this.by('meikyuzu').heal(p,400*r.n);
  await this.fated(p,m,r.n);if(this.ctrl(m)===p)await this.arrive(p,m,false,false);await this.ui.draw();return m}
 // 運命召喚した時の力
 async fated(p,m,n){const f=this.foe(p);switch(m.c.id){
  case'kinryu':{const o=this.mons(f);if(n>1&&o.length){const x=await this.pick(p,'破壊する相手のモンスター',o,()=>o.indexOf(o.reduce((a,b)=>(b.face?this.atk(b):1500)>(a.face?this.atk(a):1500)?b:a)));await this.destroy(x)}}break;
  case'prism':if(n&&p.deck.length){await this.dig(p,n,()=>true,'手札に加えるカード')}break;
  case'maboroshi':if(n>1){m.extra=true;await this.say('まぼろしの多頭ヘビは、2回攻撃できる')}break;
  case'daisharin':await this.damage(f,500*n);break;
  case'genjuu':{const o=this.mons(f).filter(x=>x.face);if(n&&o.length){const x=await this.pick(p,'弱らせるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));x.up-=500*n;await this.ui.draw();await this.say(`${x.c.name}は${n}つの顔ににらまれて、攻撃力-${500*n}`)}}break;
  case'doukeshi':if(n>1)await this.damage(f,800);else if(p.deck.length){this.draw(p);await this.ui.draw()}break;
  case'tatsumaki':{const o=this.mons(f).filter(x=>x.pos==='def');if(n>1&&o.length){const x=await this.pick(p,'手札に戻す相手のモンスター',o,()=>o.indexOf(o.reduce((a,b)=>(b.c.ex?9:b.c.s)>(a.c.ex?9:a.c.s)?b:a)));await this.toHand(f,x);await this.say('たつまきが、相手をふき飛ばした')}}break}}
 // ---- 黄泉召喚(16弾): 自分の墓地にいる yo つきの子は、墓地のほかのモンスター yo 体をデッキにもどすと、墓地から出る。1ターンに1回。もどす子は自動(属性がばらけるように)
 yoW(h){return h.c.id==='mayoicho'?2:h.c.id==='chiitourou'?3:1}
 yoNeed(p,c){return Math.max(1,c.yo-(this.up(p,'ishidourou')?1:0))}
 yoPool(p,h){return p.grave.filter(g=>g!==h&&g.c.t==='モンスター'&&!g.c.ex&&!g.c.tok)}
 // 墓地の黄泉の子ぜんぶ {h, need:いる数, have:今の数}。画面の灯ろうにも使う
 yoAll(p){const seen=new Set;return p.grave.filter(h=>h.c.yo&&!seen.has(h.c.id)&&seen.add(h.c.id)).map(h=>({h,need:this.yoNeed(p,h.c),have:this.yoPool(p,h).reduce((s,g)=>s+this.yoW(g),0)}))}
 yomis(p){return p.yomi||!p.mon.includes(null)?[]:this.yoAll(p).filter(r=>r.have>=r.need)}
 yoPick(p,h,need){const l=this.yoPool(p,h),r=[],z=new Set;let n=0;const v=g=>(z.has(g.c.a)?0:h.c.id==='kawaryu'?60:20)+(g.c.id==='kawauo'?30:0)+this.yoW(g)*25-(g.c.yo?200:0)-(h.c.id==='okuriou'&&g.c.f==='灯籠'&&!g.c.s?45:0)-g.c.p/100-(['hitokage16','tachiagaru'].includes(g.c.id)?20:0);while(n<need&&l.length){const g=l.reduce((a,b)=>v(b)>v(a)?b:a);l.splice(l.indexOf(g),1);r.push(g);z.add(g.c.a);n+=this.yoW(g)}return r}
 async yomi(p,h){const o=this.yomis(p).find(r=>r.h.c.id===h.c.id);if(!o)return null;h=o.h;p.yomi=1;const l=this.yoPick(p,h,o.need),z=new Set(l.map(g=>g.c.a)).size;await this.ui.yomi?.(h.c,p.i,l.map(g=>g.c));p.grave=p.grave.filter(g=>g!==h&&!l.includes(g));p.deck.push(...l);this.shuffle(p.deck);
  const m=this.put(p,h.c,{gr:1});await this.ui.show(h.c,`${this.name(p)}が黄泉召喚した`);const d=p.did??={};
  if(l.some(g=>g.c.id==='kawauo')&&d.kawauo!==this.turn&&p.deck.length){d.kawauo=this.turn;this.by('kawauo').draw(p);await this.ui.draw();await this.say('川のぼりの魚の力で1枚ドローした')}
  if(this.up(p,'miira16'))await this.by('miira16').heal(p,500);if(p.back.some(b=>b?.face&&b.c.id==='aurora'))await this.by('aurora').heal(p,100*l.length);if(m.c.id==='tsuraryu')await this.by('tsuraryu').heal(p,200*l.length);if(this.up(p,'yukigame'))await this.chill(p,400,'雪をかけられて');if(p.back.some(b=>b?.face&&b.c.id==='toumyou'))await this.by('toumyou').damage(this.foe(p),500);
  await this.risen(p,m,z);if(this.ctrl(m)===p)await this.arrive(p,m,false,false);await this.ui.draw();return m}
 // ---- 刻限召喚(19弾): 手札の koku の子を「時の門」(1人1つ)に置く。どちらの番の始めにも針が1つ進み、0で生贄なしで出る
 canKoku(p,h){return !!h.c.koku&&!p.gate&&!p.toki}
 async koku(p,h){if(!this.canKoku(p,h))return;p.toki=1;p.hand.splice(p.hand.indexOf(h),1);await this.lay(p,h)}
 async lay(p,h){p.gate={c:h.c,u:h.u,n:h.c.koku,k:0};await this.ui.koku?.(h.c,p.i);await this.ui.draw();await this.say(`${h.c.name}が、時の門に入った`)}
 // 針を進める(n がマイナスなら、もどす)
 async tick(p,n=1){const g=p.gate;if(!g)return;g.n=Math.min(3,Math.max(0,g.n-n));await this.ui.tick?.(p.i,g.n,n);await this.ui.draw();if(g.n<1)await this.hiraku(p)}
 async hiraku(p){const g=p.gate;if(!g||!p.mon.includes(null))return;p.gate=null;await this.ui.hiraku?.(g.c,p.i);const up=g.c.id==='sunadokei'?Math.min(600,200*g.k):0,m=this.put(p,g.c,{koku:1,up});await this.ui.show(g.c,`${this.name(p)}が刻限召喚した`);await this.arrive(p,m,false,false);
  const f=this.foe(p),o=this.mons(f);if(this.ctrl(m)===p)switch(m.c.id){
   case'tokeitou':await this.chill(p,1000,'大きな鐘の音で');break;
   case'yoaketenshi':await this.heal(p,1000);await this.chill(p,1000,'朝の光をあびて');break;
   case'ginboshi19':if(p.deck.length){this.draw(p);await this.ui.draw();await this.say('銀の大星の力で1枚ドローした')}break;
   case'nagareboshi19':await this.damage(f,700);break;
   case'hoshitokei':await this.layDeck(p,m.c.id);break;
   case'chochin':await this.tide(p);break;
   case'monryu':{const o=this.mons(this.foe(p)).filter(x=>x.face);if(o.length){for(const x of o)x.up-=400;await this.ui.draw();await this.say('竜王のさけびで、相手モンスターすべての攻撃力-400')}}break;
   case'enshogun':await this.damage(this.foe(p),500);break;
   case'senbonashi':{const n=this.turn+(this.active===p.i?1:2),o=this.mons(this.foe(p)).filter(x=>x.face&&x.lock<n);if(o.length){const x=await this.pick(p,'動けなくするモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));x.lock=n;await this.ui.draw();await this.say(`${x.c.name}は、千本の足にからみつかれて動けない`)}}break;
   case'konton':await this.regain(p,c=>c.f==='魔界');break;
   case'aomedama':{const l=p.grave.filter((h,i,a)=>h.c.t==='魔法'&&a.findIndex(y=>y.c.id===h.c.id)===i);if(l.length){const x=await this.pick(p,'手札に加える魔法',l,()=>this.ai.mbest(this,p,l));p.grave.splice(p.grave.indexOf(x),1);p.hand.push(x);await this.ui.draw();await this.say(`${x.c.name}を手札に加えた`)}}break;
   case'oodokuro20':await this.kaeru(p,this.mons(p).filter(x=>x.face&&x.c.sou));break;
   case'kuragehime':{const k=Math.min(2,p.deck.length,this.mons(p).filter(x=>x.face&&x.c.sou).length);if(k){this.draw(p,k);await this.ui.draw();await this.say(`${k}枚ドローした`)}}break}
  const n=id=>this.mons(p).filter(x=>x.face&&x.c.id===id).length;
  if(n('shirobashira'))await this.heal(p,500*n('shirobashira'));if(n('daidaizou'))await this.damage(f,500*n('daidaizou'));
  if(n('kanetsukineko')&&(p.did??={}).kanetsukineko!==this.turn&&p.deck.length){p.did.kanetsukineko=this.turn;this.draw(p);await this.ui.draw();await this.say('鐘つきネコの力で1枚ドローした')}
  for(const b of p.back)if(b?.face&&b.c.id==='yoakekane')await this.chill(p,500,'鐘の音にひびいて');
  await this.ui.draw()}
 // 手札・デッキ・墓地から、時の門に置く
 async layFrom(p,l,t,no){const o=l.filter((h,i)=>h.c.koku&&l.findIndex(y=>y.c.id===h.c.id)===i);if(p.gate||!o.length)return false;const x=await this.pick(p,'時の門に置くモンスター',no?[...o,{no:'置かない'}]:o,()=>o.indexOf(o.reduce((a,b)=>this.ai.kv(this,p,b.c)>this.ai.kv(this,p,a.c)?b:a)));if(!x||x.no)return false;l.splice(l.indexOf(x),1);await this.lay(p,x);return true}
 async layDeck(p,not){const o=p.deck.filter(h=>h.c.koku&&h.c.id!==not);if(p.gate||!o.length)return;if(await this.layFrom(p,o))p.deck.splice(p.deck.findIndex(h=>h.u===p.gate.u),1);this.shuffle(p.deck)}
 // ---- 双貌(19弾): 攻撃表示=攻めの姿、守備表示=守りの姿。絵と数字は向きについてくる
 kao(m){const n=m.pos==='def'?1:0;if(m.c.sou&&m.c.kao!==n){m.c=(m.c.b0||m.c).forms[n];return true}return false}
 async kawaru(p,m){this.kao(m);await this.ui.kawaru?.(m,m.c,p.i);await this.ui.draw();if(m.c.id==='ishiban'&&!m.c.kao)await this.chill(p,300,'石番ににらまれて');if(m.c.id==='hiyoru'){if(m.c.kao)await this.by('hiyoru').heal(p,500);else await this.by('hiyoru').damage(this.foe(p),500)}await this.kawari(p,m)}
 // 姿が変わった時の、20弾の子とカード
 async kawari(p,m){const f=this.foe(p),d=p.did??={},on=this.mons(p).filter(x=>x.face);
  switch(m.c.id+(m.c.kao?1:0)){
   case'akaashi0':await this.damage(f,300);break;
   case'henshinsura1':await this.heal(p,400);break;
   case'kurome1':if(f.gate){await this.tick(f,-1);await this.say('相手の時の門の針が、1つもどった')}break;
   case'sukimaashi0':{const o=this.mons(f).filter(x=>x.face&&x.pos==='atk');if(o.length){const x=await this.pick(p,'守備表示にするモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));await this.guard(x);await this.say(`${x.c.name}は守備表示になった`)}}break;
   case'umibouzu0':case'umibouzu1':if((m.kn||0)<3){m.kn=(m.kn||0)+1;m.up+=200}break;
   case'shiorinryu0':await this.tideBack(p);break;
   case'shiorinryu1':if(p.deck.length){this.draw(p);await this.ui.draw();await this.say('満ち引きの潮竜の力で1枚ドローした')}break}
  for(const x of on)if(x.c.id==='kubinaga'&&(x.kn||0)<3){x.kn=(x.kn||0)+1;this.by('kubinaga');x.up+=200}
  for(const b of p.back)if(b?.face&&b.c.id==='fukaisoko')await this.by('fukaisoko').damage(f,200);
  if(p.gate&&d.ningyohei!==this.turn&&on.some(x=>x.c.id==='ningyohei')){d.ningyohei=this.turn;await this.tick(p)}
  await this.ui.draw()}
 // 自分の双貌の子の向きを、力で変える
 async kaeru(p,l){for(const m of l)if(this.ctrl(m)===p&&m.face&&m.c.sou){m.pos=m.pos==='atk'?'def':'atk';await this.ui.draw();await this.kawaru(p,m)}}
 // 戦闘のダメージ(時の門の大ガメがいると半分)
 async bd(p,n){if(this.rule===3)n*=2;await this.damage(p,p.gate?.c.id==='sangogame'?n>>1:n)}
 // ---- 氷像(18弾): こおらせる=次の相手のターン動けない(lock)。くだく=動けない相手にとどめ
 fz(m){return !!m?.face&&m.lock>=this.turn}
 async freeze(p,k=1,why=''){const f=this.foe(p),n=this.turn+(this.active===p.i?1:2);for(let i=0;i<k;i++){const o=this.mons(f).filter(x=>x.face&&x.lock<n);if(!o.length)return;const x=await this.pick(p,'こおらせるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));x.lock=x.ice=n;await this.ui.freeze?.(x,p.i);await this.ui.draw();await this.say(`${x.c.name}はこおりついた`)}}
 // 動けない相手1体をくだく
 async shatter(p){const o=this.mons(this.foe(p)).filter(x=>this.fz(x));if(!o.length)return;const x=await this.pick(p,'くだくモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));await this.ui.shatter?.(x,p.i);await this.say(`${x.c.name}は、こおったままくだけ散った`);await this.destroy(x)}
 // 相手1体の攻撃力を下げる
 async chill(p,v,why){const o=this.mons(this.foe(p)).filter(x=>x.face);if(!o.length)return null;const x=await this.pick(p,'弱らせるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));x.up-=v;await this.ui.draw();await this.say(`${x.c.name}は${why}、攻撃力-${v}`);return x}
 // ---- 代償召喚(17弾): 生贄0の仲間1体とライフ1000・2000・3000。はらった分だけ強い姿(c.forms[0〜2])で控えから出る。1ターンに1回
 daiCost(a,n){return Math.max(0,1000*(n+1)-(a.c.id==='tsukaikoumori'?1000:0))}
 daiMax(p,a){let n=-1;while(n<2&&this.daiCost(a,n+1)<p.lp)n++;return n}
 dais(p){if(p.dai||!p.ex.length)return[];const seen=new Set,r=[];for(const h of p.ex){if(!h.c.dai||seen.has(h.c.id))continue;seen.add(h.c.id);for(const a of this.mons(p))if(a.face&&!a.c.ex&&!a.c.tok&&a.c.s===0&&a.c.f===h.c.f&&this.daiMax(p,a)>=0)r.push({h,a,b:a})}return r}
 // ライフをはらう。はらった時に働く子もここで
 async pay(p,n){if(n<=0)return;p.lp-=n;await this.ui.pay?.(p.i,n);await this.ui.hit(p.i,-n);const d=p.did??={};for(const m of this.mons(p))if(m.face&&m.c.id==='yorushisai')await this.by('yorushisai').damage(this.foe(p),300);if(this.up(p,'shudoushi')&&d.shudoushi!==this.turn&&p.deck.length){d.shudoushi=this.turn;this.by('shudoushi').draw(p);await this.ui.draw();await this.say('ろうそくの修道士の力で1枚ドローした')}if(this.up(p,'fubukirei')&&d.fubukirei!==this.turn&&p.deck.length){d.fubukirei=this.turn;await this.by('fubukirei').mill(p,2,2)}}
 async daisho(p,h,a,n){n=Math.min(n,this.daiMax(p,a));if(n<0||p.dai)return null;p.dai=1;const at=p.mon.indexOf(a),id=a.c.id,c=h.c.forms[n],cost=this.daiCost(a,n);await this.ui.daisho?.(a,c,p.i,n,cost);await this.pay(p,cost);
  this.leave(p,a);this.toGrave(a);p.ex.splice(p.ex.indexOf(h),1);const m=this.put(p,c,{paid:cost},p.mon[at]?undefined:at);await this.ui.show(c,`${this.name(p)}が代償召喚した`);
  if(id==='honerei'&&p.deck.length){this.by('honerei').draw(p);await this.ui.draw();await this.say('骨のゆうれいの力で1枚ドローした')}
  const k=this.mons(p).filter(x=>x.face&&x.c.id==='ishiseija').length;if(k)await this.by('ishiseija').heal(p,500*k);
  if(m.c.id==='kotsuryu'&&n>1){this.by('kotsuryu');const o=this.mons(this.foe(p)).filter(x=>x.face);for(const x of o)x.up-=500;if(o.length){await this.ui.draw();await this.say('大聖堂の光にてらされて、相手はみんな攻撃力-500')}}
  if(m.c.id==='kokuen')await this.by('kokuen').damage(this.foe(p),cost/2);
  if(id==='yukinezumi')await this.by('yukinezumi').nagasu(p,1,c=>c.f==='氷像',2);if(m.c.id==='yukijoou')await this.freeze(p,cost/1000);if(m.c.id==='hyouki')await this.by('hyouki').nagasu(p,cost/1000,c=>c.f==='氷像',2);if(this.up(p,'himuro'))await this.freeze(p)
  if(this.ctrl(m)===p)await this.arrive(p,m,false,false);await this.ui.draw();return m}
 // デッキから『聖堂』を手札へ
 async seek17(p,ok=()=>true,fm='聖堂'){const o=p.deck.filter((h,i,l)=>h.c.f===fm&&h.c.t==='モンスター'&&!h.c.ex&&ok(h.c)&&l.findIndex(y=>y.c.id===h.c.id)===i);if(!o.length)return;const x=await this.pick(p,`手札に加える『${fm}』`,o,()=>fm==='太古'?this.ai.best25(this,p,o):this.ai.best(this,p,o));p.deck.splice(p.deck.indexOf(x),1);p.hand.push(x);this.shuffle(p.deck);await this.ui.draw();await this.say(`${x.c.name}を手札に加えた`)}
 // 黄泉召喚した時の力
 async risen(p,m,z){const f=this.foe(p),o=this.mons(f).filter(x=>x.face);switch(m.c.id){
  case'kawaryu':m.up+=100*z;await this.ui.draw();await this.say(`${z}色の灯ろうで、攻撃力+${100*z}`);break;
  case'mitsuinu':if(o.length){const x=await this.pick(p,'弱らせるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));x.up-=800;await this.ui.draw();await this.say(`${x.c.name}はほえ声にすくんで、攻撃力-800`)}break;
  case'okuriou':await this.back0(p,c=>c.f==='灯籠');break;
  case'kiriryu':await this.tideBack(p);break;
  case'aomusha':await this.damage(f,800);break;
  case'shinigami17':{const q=o.filter(x=>this.atk(x)<=2000);if(q.length){const x=await this.pick(p,'破壊する相手のモンスター',q,()=>q.indexOf(q.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));await this.say('死神の鐘が、低く鳴りひびく');await this.destroy(x)}}break;
  case'honetatou':{const k=p.grave.filter(h=>h.c.f==='聖堂'&&h.c.t==='モンスター').length;if(k){m.up+=100*k;await this.ui.draw();await this.say(`墓地の骨が集まって、攻撃力+${100*k}`)}}break;
  case'honeoo':await this.damage(p,500);break;
  case'manmosu':{const x=await this.chill(p,500,'大マンモスにふるえて');if(x&&this.ctrl(x)===f){x.lock=x.ice=this.turn+1;await this.ui.freeze?.(x,p.i);await this.ui.draw();await this.say(`${x.c.name}はこおりついた`)}}break;
  case'itsukubi':await this.shatter(p);break;
  case'fubukima':await this.breakBack(p,1);break;
  case'shirookami':if(z>3){m.extra=true;await this.say('六色の光につつまれて、2回攻撃できる')}break;
  case'suishokotsu':if(p.lp<f.lp&&p.deck.length){this.draw(p);await this.ui.draw();await this.say('水晶の骨竜の力で1枚ドローした')}break;
  case'shirosabaki':{const q=p.grave.filter((h,i,l)=>h.c.t==='魔法'&&l.findIndex(y=>y.c.id===h.c.id)===i);if(q.length){const x=await this.pick(p,'手札に加える魔法',q,()=>this.ai.best(this,p,q));p.grave.splice(p.grave.indexOf(x),1);p.hand.push(x);await this.ui.draw();await this.say(`${x.c.name}を手札に加えた`)}}break;
  case'mukaebito':await this.heal(p,1000);break;
  case'hakugei':for(const x of o)x.up-=300;if(o.length){await this.ui.draw();await this.say('百の灯りにてらされて、相手はみんな攻撃力-300')}break}}
 // カードの力で、手札かデッキから墓地へ行った時に働く子
 async sent(p,h){await this.kare();const f=this.foe(p),d=p.did??={};if(h.c.id==='hotarubachi')await this.heal(p,500);if(h.c.id==='kanekage')await this.heal(p,400);if(h.c.id==='touminkage')await this.damage(f,400);if(h.c.id==='koorikoumori')await this.chill(p,300,'つららにおどろいて');if(h.c.id==='kawakoumori'){const o=this.mons(f).filter(x=>x.face);if(o.length){const x=await this.pick(p,'弱らせるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));x.up-=400;x.tmp=(x.tmp||0)-400;await this.ui.draw();await this.say(`${x.c.name}は攻撃力-400`)}}}
 // デッキの上から n 枚を墓地へ
 async mill(p,n,hone=0){const l=p.deck.splice(0,n);if(!l.length)return;for(const h of l){h.fd=1;this.bury(p,h)}await this.ui.mill?.(p.i,l.map(h=>h.c),hone);await this.ui.draw();await this.say(`デッキの上から${l.length}枚が、${['川を流れていった','地下の墓所へしずんだ','雪の下にうもれた','根っこにすいこまれた'][hone]}`);for(const h of l)await this.sent(p,h)}
 // デッキから『灯籠』をえらんで墓地へ
 async nagasu(p,n,ok=c=>c.f==='灯籠',hone=0){for(let i=0;i<n;i++){if(hone===4){const o=p.deck.filter((h,i,l)=>h.c.t==='モンスター'&&!h.c.ex&&ok(h.c)&&l.findIndex(z=>z.c.id===h.c.id)===i);if(!o.length)return;const v=h=>this.ai.chikara(this,p,h.c)+(this.zoku(p,2).has(h.c.a)?0:300)-(h.c.s?0:h.c.p/20),x=await this.pick(p,'墓地へ送るモンスター',o,()=>o.indexOf(o.reduce((a,b)=>v(b)>v(a)?b:a)));p.deck.splice(p.deck.indexOf(x),1);this.shuffle(p.deck);this.bury(p,x);await this.ui.draw();await this.say(`${x.c.name}が、墓地へ行った`);await this.kare();continue}const o=p.deck.filter((h,i,l)=>h.c.t==='モンスター'&&ok(h.c)&&l.findIndex(z=>z.c.id===h.c.id)===i);if(!o.length)return;const v=h=>(h.c.yo&&!p.grave.some(g=>g.c.yo)?5000:h.c.yo?0:900)+({mayoicho:800,chiitourou:1500,kawakoumori:300,hotarubachi:200,hitokage16:400,kanekage:500,kusari17:400,murasakidake:p.did?.murasakidake===this.turn?100:1200,mokomoko:p.did?.mokomoko===this.turn||!p.mon.includes(null)?0:1100,shokuchu:700,suzuranhebi:600,aokinoko:500}[h.c.id]||0)+h.c.p/10,x=await this.pick(p,'墓地へ流すモンスター',o,()=>o.indexOf(o.reduce((a,b)=>v(b)>v(a)?b:a)));p.deck.splice(p.deck.indexOf(x),1);this.shuffle(p.deck);x.fd=1;this.bury(p,x);await this.ui.mill?.(p.i,[x.c],hone);await this.ui.draw();await this.say(`${x.c.name}は${['川を流れていった','地下の墓所へしずんだ','雪の下にうもれた','根っこにすいこまれた'][hone]}`);await this.sent(p,x)}}
 sute(p){const i=p.hand.findIndex(h=>h.c.yo&&h.c.s>this.mons(p).length-1);return i>=0?i:p.hand.some(h=>h.c.id==='hitokage16')?p.hand.findIndex(h=>h.c.id==='hitokage16'):this.ai.worst(this,p)}
 // 表をふやす(15弾): 運命で出た子の金貨を1枚うら返して、次の姿へ
 async raise(p,m){if(!m||!(m.c.fn<3)||this.ctrl(m)!==p)return false;const c=m.c.b0.forms[m.c.fn+1];await this.ui.agaru?.(m,c,p.i);m.c=c;await this.ui.draw();await this.say(`${c.name}の表が${c.fn}つになった`);return true}
 async raise1(p){const o=this.mons(p).filter(m=>m.face&&m.c.fn<3);if(!o.length)return false;return this.raise(p,o.length<2?o[0]:await this.pick(p,'表をふやす運命モンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a))))}
 // 戦闘で相手を破壊した時に働く子(育つ前に見る)
 async won(p,m){const f=this.foe(p);if(m.c.id==='yozoranaga')await this.chikara(p);if(m.c.id==='marutaneko')await this.denai(p,'丸太の道を通って、');if(m.c.id==='katanaebi'){const o=this.nb(m).filter(x=>!x.extra&&x.pos==='atk');if(o.length&&this.active===p.i){const x=await this.pick(p,'もう1度攻撃するモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));x.extra=true;await this.say(`${x.c.name}は、もう1度攻撃できる`)}}if(m.c.id==='haetori')await this.regain(p,c=>c.f==='根の国');if(m.c.id==='tokihebi')await this.tick(p);if(m.c.id==='oohiru')await this.heal(p,500);if(this.eq(m).some(b=>b.c.id==='makaiken'))await this.heal(p,500);if(m.c.id==='yuusha')await this.back0(p,()=>true);if(m.c.id==='kogoeinu')await this.mill(p,2,2);if(m.c.id==='gekkou'&&m.paid)await this.heal(p,m.paid/2);if(m.c.id==='souken')await this.damage(f,500);
  if(m.c.id==='futatsuatama'){const o=this.mons(f).filter(x=>x.face);if(o.length){const x=await this.pick(p,'弱らせるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));x.up-=1000;await this.ui.draw();await this.say(`もう1つの頭が、${x.c.name}をにらみつけた`)}}
  if((m.c.sho||m.c.fate)&&p.back.some(b=>b?.face&&b.c.id==='daikansei')&&(p.did??={}).daikansei!==this.turn&&p.deck.length){p.did.daikansei=this.turn;this.draw(p);await this.ui.draw();await this.say('大歓声がわいて、1枚ドローした')}
  if(m.c.fn<3&&this.up(p,'shinpan'))await this.raise(p,m)}
 // ---- 昇華召喚(13弾): 戦闘で相手のモンスターをたおした子が、控えの「次の姿」(sho に前の姿の id)に育つ。前の姿は下に重なり、やぶれたら全部墓地へ。回数の決まりは無い(たおすたび)
 nexts(p,m){return p.ex.filter((h,i,l)=>h.c.sho?.includes(m.c.id)&&l.findIndex(y=>y.c.id===h.c.id)===i)}
 async rise(p,m,why){const o=this.nexts(p,m);if(!o.length||!m.face||this.ctrl(m)!==p)return null;const h=o.length>1?await this.pick(p,'昇華した姿をえらぶ',o,()=>this.ai.rise?this.ai.rise(this,p,o):0):o[0],at=p.mon.indexOf(m),eq=this.eq(m),f=this.foe(p);
  await this.ui.rise?.(m,h.c,p.i);p.mon[at]=null;p.ex.splice(p.ex.indexOf(h),1);const n=this.put(p,h.c,{un:[...m.un||[],{c:m.c,u:this.uid++,o:m.owner}],up:m.up,tmp:m.tmp,gup:m.gup,attacks:m.attacks,lock:m.lock,poison:m.poison,born:m.born,moved:m.moved,shield:m.shield},at);for(const b of eq)b.eq=n.u;
  await this.ui.show(h.c,`${this.name(p)}が昇華召喚した`);
  for(const q of p.back)if(q?.face&&q.c.id==='tsumeato'){this.by('tsumeato');n.up+=300;await this.ui.draw()}
  if(eq.some(b=>b.c.id==='kubiwa')&&p.deck.length){this.by('kubiwa').draw(p);await this.ui.draw();await this.say('牙のくびわの力で1枚ドローした')}
  for(const x of this.mons(p)){if(!x.face)continue;if(x.c.id==='mamushi')await this.by('mamushi').damage(f,400);if(x.c.id==='hatafuri')await this.by('hatafuri').raise1(p);if(x.c.id==='tetsuushi'&&(p.did??={}).tetsuushi!==this.turn&&p.deck.length){p.did.tetsuushi=this.turn;this.by('tetsuushi').draw(p);await this.ui.draw();await this.say('鉄角のヤクの力で1枚ドローした')}}
  await this.grown(p,n);if(this.ctrl(n)===p)await this.arrive(p,n,false,false);await this.ui.draw();return n}
 // 昇華した時の力
 async grown(p,m){const f=this.foe(p),up=this.mons(f).filter(x=>x.face),top=o=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)),weak=async n=>{if(!up.length)return;const x=await this.pick(p,'弱らせるモンスター',up,()=>top(up));x.up-=n;await this.ui.draw();await this.say(`${x.c.name}は毒針で弱った`)};
  switch(m.c.id){
  case'okami':await this.damage(f,500);break;
  case'yoroiorc':for(const x of this.mons(p).filter(x=>x.face&&x.c.f==='闘士')){x.up+=400;x.tmp=(x.tmp||0)+400}await this.ui.draw();await this.say('ときの声で、『闘士』の攻撃力+400');break;
  case'hasha':for(let i=0;i<2;i++){const o=p.hand.filter(h=>h.c.f==='闘士'&&h.c.t==='モンスター'&&!h.c.s&&!h.c.ex);if(!o.length||!p.mon.includes(null))break;const x=await this.pick(p,'場に出す『闘士』',[...o,{no:'出さない'}],()=>this.ai.best(this,p,o));if(!x||x.no)break;p.hand.splice(p.hand.indexOf(x),1);this.drop(p,x.c);await this.ui.draw();await this.say(`${x.c.name}がかけつけた`);await this.flush()}break;
  case'tetsutroll':await this.heal(p,1000);break;
  case'oonamiyari':await this.tideBack(p);break;
  case'kensei':{const n=Math.min(5,p.grave.filter(h=>h.c.f==='闘士'&&h.c.t==='モンスター').length);if(n)await this.damage(f,200*n)}break;
  case'ouke':if(p.deck.length){this.draw(p);await this.ui.draw()}break;
  case'ougon':await this.back0(p,c=>c.f==='迷宮');break;
  case'hebiou':{const o=this.mons(f).filter(x=>x.pos==='atk');if(o.length){const x=await this.pick(p,'守備表示にするモンスター',o,()=>top(o));await this.guard(x);await this.say(`${x.c.name}は、にらまれて身を守った`)}}break;
  case'tsukigami':if(p.deck.length){this.draw(p);await this.ui.draw()}break;
  case'roou':await this.call13(p);await this.flush();break;
  case'kogane':await weak(600);break;
  case'koutei':await weak(1500);break;
  case'yotsukubi':m.attacks=0;this.moreAtk=true;break;
  case'joouari':await this.back0(p,c=>c.f==='牙');break;
  case'senba':{const o=this.mons(f);if(o.length){const x=await this.pick(p,'手札に戻す相手のモンスター',o,()=>o.indexOf(o.reduce((a,b)=>(b.face?this.atk(b)+(b.c.ex?600:0):1500)>(a.face?this.atk(a)+(a.c.ex?600:0):1500)?b:a)));await this.toHand(f,x);await this.say(`${x.c.name}は${x.c.ex?'控え':'手札'}に戻された`)}}}}
 // デッキから、生贄0の『牙』1体を守備表示で出す
 async call13(p,fam='牙'){const o=p.deck.filter((h,i,l)=>h.c.f===fam&&!h.c.s&&!h.c.ex&&l.findIndex(y=>y.c.id===h.c.id)===i);if(!o.length||!p.mon.includes(null))return;const v=h=>h.c.g+(this.nexts(p,{c:h.c}).length?900:0),x=await this.pick(p,`場に出す『${fam}』`,o,()=>o.indexOf(o.reduce((c,d)=>v(d)>v(c)?d:c)));p.deck.splice(p.deck.indexOf(x),1);this.shuffle(p.deck);this.drop(p,x.c,{pos:'def'});await this.ui.draw();await this.say(`${x.c.name}がやって来た`)}
 // ---- 共鳴召喚(10弾): 自分の表側の生贄0の1体に、手札の反対の属性(火と水・風と地・光と闇)の生贄0を重ねる。2枚とも墓地へ。出た子は2つの属性を持ち、2つの力から1つを選ぶ。1ターンに1回
 opp(a){return{火:'水',水:'火',風:'地',地:'風',光:'闇',闇:'光'}[a]}
 echoes(p){if(p.kyo||!p.ex.length)return[];const seen=new Set,r=[];for(const h of p.ex){const k=h.c.kh;if(!k||seen.has(h.c.id))continue;seen.add(h.c.id);for(const a of this.mons(p)){if(!a.face||a.c.ex||a.c.s||!k.includes(a.c.a))continue;const ids=new Set;for(const g of p.gaku===this.turn?[...p.hand,...p.grave]:p.hand)if(g.c.t==='モンスター'&&!g.c.s&&!g.c.ex&&g.c.a===this.opp(a.c.a)&&!ids.has(g.c.id)){ids.add(g.c.id);r.push({h,a,b:a,g})}}}return r}
 async echo(p,h,a,g){const at=p.mon.indexOf(a),cs=[a.c.id,g.c.id];p.kyo=1;await this.ui.echo?.(a,g,h.c,p.i);const hd=p.hand.includes(g);if(hd)p.hand.splice(p.hand.indexOf(g),1);else p.grave.splice(p.grave.indexOf(g),1);this.leave(p,a);this.toGrave(a);if(hd)p.grave.push(g);else p.deck.push(g);p.ex.splice(p.ex.indexOf(h),1);
  const m=this.put(p,h.c,{},at);await this.ui.show(h.c,`${this.name(p)}が共鳴召喚した`);
  for(const id of cs){if(id==='honouzu')await this.by('honouzu').damage(this.foe(p),500);if(id==='yumekurage')await this.by('yumekurage').heal(p,800);if(id==='tsumujimai')await this.by('tsumujimai').tideBack(p);if(id==='iwakuimushi'){this.by('iwakuimushi');m.up+=300;await this.ui.draw()}}
  await this.part11(p,m,cs);
  if(g.c.id==='hibikigai'&&hd&&p.deck.length){this.by('hibikigai').draw(p);await this.say('ひびき貝の力で1枚ドローした')}
  await this.voice(p,m);if(this.ctrl(m)===p)await this.arrive(p,m,false,false);
  for(const b of p.back)if(b&&b.face&&b.c.id==='yumesuisho'&&p.deck.length){this.by('yumesuisho').draw(p);await this.ui.draw();await this.putBack(p);await this.say('夢見の水晶がひびいた')}await this.gig(p)}
 // ---- 侵食召喚(11弾): 自分の表の生贄0『楽団』1体と、相手の表の生贄0か1の1体を重ねて、控えから出す。2体とも下に入り、やぶれると持ち主の墓地へ。1ターンに1回
 invades(p){if(p.shin||!p.ex.some(h=>h.c.sn))return[];const seen=new Set,r=[],o=this.mons(this.foe(p)).filter(b=>b.face&&!b.c.ex&&!b.c.tok&&b.c.s<2&&!this.rooted(b));for(const h of p.ex){if(!h.c.sn||seen.has(h.c.id))continue;seen.add(h.c.id);for(const a of this.mons(p))if(a.face&&!a.c.ex&&!a.c.s&&a.c.f===h.c.sn)for(const b of o)r.push({h,a,b})}return r}
 async invade(p,h,a,b){const f=this.foe(p),at=p.mon.indexOf(a),cs=[a.c.id],k=this.atk(b);p.shin=1;await this.ui.invade?.(a,b,h.c,p.i);const un=[a,b].map(x=>({c:x.c,u:this.uid++,o:x.owner}));this.leave(p,a);this.leave(f,b);p.ex.splice(p.ex.indexOf(h),1);
  const m=this.put(p,h.c,{un,lock:this.turn},at);await this.ui.show(h.c,`${this.name(p)}が侵食召喚した`);await this.part11(p,m,cs);
  if(h.c.id==='ningyoushi'&&p.deck.length){this.by('ningyoushi').draw(p);await this.say(`${this.name(p)}は1枚ドローした`)}
  if(h.c.id==='okuchi')await this.by('okuchi').damage(f,k>>1);if(h.c.id==='tsurumori')await this.by('tsurumori').heal(p,k>>1);
  if(h.c.id==='yakou'){const o=this.mons(f).filter(x=>x.face);if(o.length){const x=await this.pick(p,'動けなくするモンスター',o,()=>o.indexOf(o.reduce((c,d)=>this.atk(d)>this.atk(c)?d:c)));x.lock=Math.max(x.lock,this.turn+1);await this.say(`${x.c.name}は夜行につかまって動けない`)}}
  if(this.ctrl(m)===p)await this.arrive(p,m,false,false);await this.gig(p)}
 // 共鳴か侵食の素材になった時(11弾)
 async part11(p,m,cs){for(const id of cs){if(id==='yuyamicho'){const o=this.mons(this.foe(p)).filter(x=>x.face);if(o.length){const x=await this.pick(p,'弱らせるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));x.up-=500;await this.ui.draw();await this.say(`${x.c.name}は夕やみのりんぷんで弱った`)}}if(id==='maifaun')await this.by('maifaun').heal(p,800);if(id==='akarappa')await this.by('akarappa').damage(this.foe(p),500);if(id==='chochinkou'){this.by('chochinkou');m.up+=300;await this.ui.draw()}if(id==='okitsune'&&p.deck.length){this.by('okitsune').draw(p);await this.say('お面の子ぎつねの力で1枚ドローした')}}}
 // 共鳴か侵食をした後: 千手の指揮者・祭りの夜
 async gig(p){const f=this.foe(p);for(const c of this.mons(p).filter(x=>x.face&&x.c.id==='senju')){this.trp=this.mk(p,c.c,c.u,'m');const o=this.mons(f).filter(x=>x.face);if(!o.length)break;const x=await this.pick(p,'弱らせる相手のモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));x.up-=500;await this.ui.draw();await this.say(`指揮者のうでがのびて、${x.c.name}は弱った`)}
  for(const b of p.back)if(b&&b.face){if(b.c.id==='yomatsuri')await this.by('yomatsuri').damage(f,500);if(b.c.id==='shiki12')await this.shiki(p,b)}}
 // めぐる四季: 春→夏→秋→冬 が順番にまわる。b.sk=つぎの季節(0〜3)
 async shiki(p,b){const k=b.sk||0,f=this.foe(p);b.sk=(k+1)%4;this.by('shiki12');await this.ui.draw();if(k===0)await this.heal(p,700);else if(k===1)await this.damage(f,500);else if(k===2){if(p.deck.length){this.draw(p);await this.ui.draw();await this.say('秋のみのりで1枚ドローした')}}else{const o=this.mons(f).filter(x=>x.pos==='atk');if(o.length){const x=await this.pick(p,'守備表示にするモンスター',o,()=>o.indexOf(o.reduce((a,c)=>this.atk(c)>this.atk(a)?c:a)));await this.guard(x);await this.say(`${x.c.name}は冬の寒さに身をちぢめた`)}}}
 // 場のモンスターを、持ち主のデッキ(控えの子は控え)にもどす
 async toDeck(m){const p=this.ctrl(m);if(!p)return;await this.ui.tide?.(m,p.i);this.leave(p,m);if(!m.c.tok){const o=this.P[m.owner],c=m.c.b0||m.c;if(c.ex)this.home(m);else{o.deck.push({c,u:this.uid++});this.shuffle(o.deck)}}await this.ui.draw();await this.say(`${m.c.name}は${m.c.ex?'控え':'デッキ'}にもどった`)}
 // 2つの力から1つを選ぶ。できない方は選べない
 voices(p,m){const f=this.foe(p),up=this.mons(f).filter(x=>x.face),low=up.filter(x=>this.atk(x)<=1900&&!this.rooted(x)),top=l=>l.indexOf(l.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)),weak=async(t,n)=>{const x=await this.pick(p,t,up,()=>top(up));x.up-=n;await this.ui.draw();await this.say(`${x.c.name}は弱った`)},st=up.filter(x=>x.pos==='atk'),dead=p.grave.some(g=>g.c.t==='モンスター'&&!g.c.s&&!g.c.ex&&'火水'.includes(g.c.a));return{
  enchoryu:{火:['相手に800ダメージ',()=>this.damage(f,800)],水:low.length&&['相手1体を手札へ',async()=>{const x=await this.pick(p,'手札に戻すモンスター',low,()=>top(low));await this.toHand(f,x);await this.say(`${x.c.name}は${x.c.ex?'控え':'手札'}に戻された`)}]},
  kirikani:{火:['自分みんな攻撃力+300',async()=>{for(const x of this.mons(p).filter(x=>x.face))x.up+=300;await this.ui.draw()}],水:st.length&&['相手1体を守備表示に',async()=>this.guard(await this.pick(p,'守備表示にするモンスター',st,()=>top(st)))]},
  tanebiningyo:{火:up.length&&['相手1体の攻撃力−500',()=>weak('弱らせるモンスター',500)],水:dead&&['墓地の1体を手札へ',()=>this.regain(p,c=>!c.s&&'火水'.includes(c.a))]},
  ranganshin:{風:f.back.some(Boolean)&&['相手の魔法・罠を手札へ',()=>this.tideBack(p)],地:['1度だけ破壊されない',async()=>{m.shield=(m.shield||0)+1;await this.ui.draw()}]},
  sunaarashi:{風:this.turn>1&&!p.main2&&['攻撃力半分で直接攻撃',async()=>{const n=this.atk(m)>>1;m.up-=n;m.tmp=(m.tmp||0)-n;m.fly=this.turn;await this.ui.draw()}],地:up.length&&['相手1体の攻撃力−600',()=>weak('弱らせるモンスター',600)]},
  konohajirei:{風:p.deck.length>0&&['1枚ドロー',async()=>{this.draw(p);await this.ui.draw()}],地:['ライフ+1000',()=>this.heal(p,1000)]},
  oocho:{風:['自分の森の民+400',async()=>{for(const x of this.mons(p).filter(x=>x.face&&x.c.f==='森の民')){x.up+=400;x.tmp=(x.tmp||0)+400}await this.ui.draw();await this.say('大きな羽の風で、森の民は元気になった')}],地:p.mon.includes(null)&&p.deck.some(h=>h.c.f==='森の民'&&!h.c.s&&!h.c.ex)&&['森の民1体を場に',async()=>{await this.call12(p,()=>true);await this.flush()}]},
  yunohana:{火:[`相手に${300*this.zoku(p,1).size}ダメージ`,()=>this.damage(f,300*this.zoku(p,1).size)],水:[`ライフ+${400*this.zoku(p,1).size}`,()=>this.heal(p,400*this.zoku(p,1).size)]},
  chuyagyuu:{光:p.deck.length>0&&['1枚ドロー',async()=>{this.draw(p);await this.ui.draw()}],闇:up.length&&['相手1体の攻撃力−700',()=>weak('弱らせるモンスター',700)]},
  kokeryu:{風:st.length&&['相手1体を守備表示に',async()=>{const x=await this.pick(p,'守備表示にするモンスター',st,()=>top(st));x.pos='def';await this.ui.draw();await this.say(`${x.c.name}は風にふかれて守備表示になった`)}],地:['1度だけ破壊されない',async()=>{m.shield=(m.shield||0)+1;await this.ui.draw()}]},
  moeyari:{火:['このターン攻撃力+500',async()=>{m.up+=500;m.tmp=(m.tmp||0)+500;await this.ui.draw()}],水:up.length&&['相手1体は動けない',async()=>{const x=await this.pick(p,'動けなくするモンスター',up,()=>top(up));x.lock=Math.max(x.lock,this.turn+1);await this.say(`${x.c.name}は湯けむりにつつまれて動けない`)}]},
  ooshika:{風:p.deck.length>0&&['1枚ドロー',async()=>{this.draw(p);await this.ui.draw()}],地:up.length&&[`相手1体の攻撃力−${200*this.zoku(p,1).size}`,()=>weak('弱らせるモンスター',200*this.zoku(p,1).size)]},
  utahime:{光:p.mon.includes(null)&&p.grave.some(g=>g.c.f==='楽団'&&!g.c.s&&!g.c.ex)&&['墓地の楽団1体を場に',()=>this.back0(p,c=>c.f==='楽団')],闇:up.length&&['相手1体の攻撃力−800',()=>weak('歌でねむらせるモンスター',800)]},
  dougeshi:{光:p.deck.length>0&&['1枚ドロー',async()=>{this.draw(p);await this.ui.draw()}],闇:f.hand.length>0&&['相手の手札を1枚へらす',()=>this.discard(f)]},
  shishimai:{光:['ライフ+1000',()=>this.heal(p,1000)],闇:['相手に700ダメージ',()=>this.damage(f,700)]},
  gesshokugaku:{光:['1度だけ破壊されない',async()=>{m.shield=(m.shield||0)+1;await this.ui.draw()}],闇:up.length&&['相手1体は動けない',async()=>{const x=await this.pick(p,'動けなくするモンスター',up,()=>top(up));x.lock=Math.max(x.lock,this.turn+1);await this.say(`${x.c.name}は曲にとらわれて動けない`)}]},
  kesshoshishi:{風:st.length&&['相手みんな守備表示に',async()=>{for(const x of st)await this.guard(x)}],地:['守りをつらぬく',async()=>{m.drill=true}]}
 }[m.c.id]||{}}
 async voice(p,m){const v=this.voices(p,m),k=m.c.kh.filter(a=>v[a]);if(!k.length)return;const o=k.map(a=>({no:v[a][0],el:a})),x=await this.pick(p,'ひびかせる力をえらぶ',o,()=>k.indexOf(this.ai.voice(this,p,m,k)));this.told=x.el;await this.ui.voice?.(m,x.el);await v[x.el][1]()}
 // 憑依がやぶれた後、下にいた子が場に残る
 async remain(x,at){const o=this.P[x.o];if(!o.mon.includes(null))return this.bury(o,{c:x.c,u:x.u});const m=this.put(o,x.c,{pos:'def'},at);if(x.c.id==='nuikuma'){this.by('nuikuma');m.up+=600;m.gup+=600}await this.ui.remain?.(m,o.i);await this.say(`${x.c.name}は場に残った`)}
 // デッキから、生贄0の『おもちゃ』を守備表示で特殊召喚する
 async call0(p,ok=()=>true,k=1){for(let i=0;i<k;i++){const o=p.deck.filter((h,j,l)=>h.c.t==='モンスター'&&h.c.f==='おもちゃ'&&!h.c.s&&!h.c.ex&&ok(h.c)&&l.findIndex(y=>y.c.id===h.c.id)===j);if(!o.length||!p.mon.includes(null))break;const x=await this.pick(p,'場に出す『おもちゃ』',o,()=>o.indexOf(o.reduce((a,b)=>b.c.g>a.c.g?b:a)));p.deck.splice(p.deck.indexOf(x),1);this.drop(p,x.c,{pos:'def'});await this.ui.draw();await this.say(`${x.c.name}が飛び出した`);await this.flush()}this.shuffle(p.deck)}
 // デッキから、生贄0の『森の民』1体(ok に合う子)を守備表示で出す。出した後の力は flush で
 async call12(p,ok){const o=p.deck.filter((h,i,l)=>h.c.f==='森の民'&&!h.c.s&&!h.c.ex&&ok(h.c)&&l.findIndex(y=>y.c.id===h.c.id)===i);if(!o.length||!p.mon.includes(null))return;const z=this.zoku(p,1),v=h=>h.c.g+(z.has(h.c.a)?0:600)+(['asahasu','himori','mizukumi'].includes(h.c.id)?500:0),x=await this.pick(p,'場に出す『森の民』',o,()=>o.indexOf(o.reduce((c,d)=>v(d)>v(c)?d:c)));p.deck.splice(p.deck.indexOf(x),1);this.shuffle(p.deck);this.drop(p,x.c,{pos:'def'});await this.ui.draw();await this.say(`${x.c.name}がやって来た`)}
 // デッキから、生贄0の『楽団』(属性a)を1体、守備表示で出す。出した後の力は flush で
 async call11(p,a){const o=p.deck.filter((h,i,l)=>h.c.f==='楽団'&&h.c.a===a&&!h.c.s&&!h.c.ex&&l.findIndex(y=>y.c.id===h.c.id)===i);if(!o.length||!p.mon.includes(null))return;const x=await this.pick(p,'場に出す『楽団』',o,()=>o.indexOf(o.reduce((c,d)=>d.c.g>c.c.g?d:c)));p.deck.splice(p.deck.indexOf(x),1);this.shuffle(p.deck);this.drop(p,x.c,{pos:'def'});await this.ui.draw();await this.say(`${x.c.name}がやって来た`)}
 // 夜のおもちゃ箱: 覚醒・憑依のたびに300
 async chime(p){for(const b of p.back)if(b&&b.face&&b.c.id==='raimei'){this.by('raimei');const o=this.mons(this.foe(p)).filter(x=>x.face);if(o.length){const x=o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a);x.up-=400;await this.ui.draw();await this.say(`雷鳴の太鼓で、${x.c.name}は弱った`)}}
  for(const b of p.back)if(b&&b.face&&b.c.id==='omobako')await this.by('omobako').damage(this.foe(p),300)}
 // デッキから生贄0の『谷の竜』を1枚手札へ / 手札を1枚デッキの下へ(9弾)
 vale(p){return p.deck.filter((h,i,l)=>h.c.t==='モンスター'&&h.c.f==='谷の竜'&&!h.c.s&&!h.c.ex&&l.findIndex(y=>y.c.id===h.c.id)===i)}
 async fetch(p){const o=this.vale(p);if(!o.length)return;const x=await this.pick(p,'手札に加える『谷の竜』',o,()=>this.ai.best(this,p,o));p.deck.splice(p.deck.indexOf(x),1);p.hand.push(x);this.shuffle(p.deck);await this.say(`${x.c.name}を手札に加えた`)}
 async putBack(p){if(!p.hand.length)return;const x=await this.pick(p,'デッキの下に戻す手札',[...p.hand],()=>this.ai.worst(this,p));p.hand.splice(p.hand.indexOf(x),1);p.deck.push(x);await this.ui.draw()}
 // 墓地のモンスターを、自分の覚醒モンスターの下へ
 async feed(p,ok,k){const o=this.mons(p).filter(x=>x.face&&x.c.ak),g=()=>p.grave.filter(x=>x.c.t==='モンスター'&&ok(x));if(!o.length||!g().length)return;const m=await this.pick(p,'カードを重ねる覚醒モンスター',o,()=>o.indexOf(o.reduce((a,b)=>(b.un?.length||0)<(a.un?.length||0)?b:a)));
  for(let i=0;i<k&&g().length;i++){const l=g(),v={hotaru:9,rashin:9,houki:8,shizuku:6,ginboshi:7,koumori:6,numakoryu:9,takichou:6,yukemuri:4},x=await this.pick(p,'下に重ねるモンスター',l,()=>l.indexOf(l.reduce((a,b)=>(v[b.c.id]||(b.c.ex?-1:0))>(v[a.c.id]||(a.c.ex?-1:0))?b:a)));p.grave.splice(p.grave.indexOf(x),1);m.un=[...m.un||[],{c:x.c,u:x.u,o:p.i}];await this.ui.under?.(m,x.c,p.i);await this.ui.draw();await this.say(`${x.c.name}が${m.c.name}の下に重なった`)}}
 // 墓地の、生贄0で同じ属性の2体
 pairs(p){const l=p.grave.filter(g=>g.c.t==='モンスター'&&!g.c.s&&!g.c.ex);return p.mon.filter(x=>x===null).length>1?l.filter(g=>l.some(y=>y!==g&&y.c.a===g.c.a)):[]}
 async raise2(p){let l=this.pairs(p),a='';for(let i=0;i<2&&l.length;i++){const v=g=>(p.ex.some(h=>h.c.ak===g.c.a)?5000:0)+g.c.p,x=await this.pick(p,'場に戻すモンスター',l,()=>l.indexOf(l.reduce((a,b)=>v(b)>v(a)?b:a)));a=x.c.a;p.grave.splice(p.grave.indexOf(x),1);this.drop(p,x.c,{gr:1,pos:'def'});await this.ui.draw();l=p.grave.filter(g=>g.c.t==='モンスター'&&!g.c.s&&!g.c.ex&&g.c.a===a)}await this.say('墓地からモンスターが目をさました');await this.flush()}
 // まわる大歯車: 錬成・集結のたびに1枚
 async cog(p){for(const b of p.back)if(b&&b.face&&b.c.id==='haguruma'&&p.deck.length){this.by('haguruma').draw(p);await this.say('まわる大歯車の力で1枚ドローした')}}
 // 墓地の生贄0を、守備表示で特殊召喚する。力(召喚に成功した時)は働かない
 // 手札の生贄0の『遊園地』を1体、場に出せる
 async denai(p,w){const o=p.hand.filter(h=>h.c.f==='遊園地'&&h.c.t==='モンスター'&&!h.c.s&&!h.c.ex);if(!o.length||!p.mon.includes(null))return;const x=await this.pick(p,'場に出す『遊園地』',[...o,{no:'出さない'}],()=>this.ai.best(this,p,o));if(!x||x.no)return;p.hand.splice(p.hand.indexOf(x),1);this.drop(p,x.c);await this.ui.draw();await this.say(`${w}${x.c.name}が出てきた`);await this.flush()}
 async back0(p,ok,k=1){for(let i=0;i<k;i++){const o=p.grave.filter(g=>g.c.t==='モンスター'&&g.c.s===0&&!g.c.ex&&ok(g.c));if(!o.length||!p.mon.includes(null))return;const x=await this.pick(p,'守備表示で出すモンスター',o,()=>o.indexOf(o.reduce((a,b)=>b.c.p>a.c.p?b:a)));p.grave.splice(p.grave.indexOf(x),1);this.drop(p,x.c,{gr:1,pos:'def'});await this.say(`${x.c.name}が戻ってきた`);await this.flush()}}
 // 墓地のモンスター1体を手札に / 墓地のモンスターを古い順にデッキの下へ(戻した数を返す)
 async regain(p,ok){const o=p.grave.filter(g=>g.c.t==='モンスター'&&!g.c.ex&&ok(g.c));if(!o.length)return;const x=await this.pick(p,'手札に戻すモンスター',o,()=>this.ai.best(this,p,o));p.grave.splice(p.grave.indexOf(x),1);p.hand.push(x);await this.say(`${x.c.name}を手札に戻した`)}
 dead(p){return p.grave.filter(g=>g.c.t==='モンスター'&&!g.c.ex)}
 under(p,k){const l=this.dead(p).slice(0,k);for(const x of l){p.grave.splice(p.grave.indexOf(x),1);p.deck.push(x)}return l.length}
 // 赤い月: 場の1体と墓地の1体でできる錬成
 moons(p){const r=[];if(!p.mon.includes(null))return r;const seen=new Set;for(const h of p.ex){if(!h.c.re||seen.has(h.c.id))continue;seen.add(h.c.id);const[x,y]=h.c.re;for(const a of this.mons(p)){const ids=new Set;for(const g of this.dead(p)){const b={c:g.c,face:true};if(ids.has(g.c.id)||!((this.fits(x,a)&&this.fits(y,b))||(this.fits(x,b)&&this.fits(y,a))))continue;ids.add(g.c.id);r.push({h,a,g})}}}return r}
 async breakBack(p,k){const f=this.foe(p);for(let i=0;i<k;i++){const o=this.loose(f);if(!o.length)return;const x=await this.pick(p,'破壊するカードを選ぶ',o.map((b,i)=>({no:b.face?b.c.name:`セットカード ${i+1}`,b})),()=>0);f.back[f.back.indexOf(x.b)]=null;f.grave.push({c:x.b.c,u:x.b.u});await this.say(`${x.b.c.name}を破壊した`);await this.blown(f,x.b.c)}}
 async guard(m){if(m.pos==='atk'){m.pos='def';await this.ui.draw();if(m.c.sou&&m.face&&this.ctrl(m))await this.kawaru(this.ctrl(m),m)}}
 async summon(p,h,face,offers,at){
  this.nie=true;for(const m of offers){this.leave(p,m);this.toGrave(m)}this.nie=false; // 生贄にした海の王の頭・胴・尾がもどっても、出す場所を1つ残す
  for(const m of offers)if(m.c.id==='hinoko'){this.by('hinoko').draw(p);await this.say('火炎コウモリの力で1枚ドローした')}else if(m.c.id==='borei')await this.by('borei').sting(p);else if(m.c.id==='suirei')await this.tide(p);else if(m.c.id==='honeuo'){const o=this.P[m.owner],i=o.grave.map(g=>g.c.id).lastIndexOf('honeuo');if(i>=0){o.hand.push(o.grave.splice(i,1)[0]);await this.say('骨魚は手札に戻った')}}
  for(const m of offers){if(m.c.id==='ketsuakuma')await this.chill(p,600,'毛だらけになって');if(m.c.id==='kinyoroi')await this.by('kinyoroi').heal(p,500);for(const b of p.back)if(b?.face&&b.c.id==='jigokunabe')await this.by('jigokunabe').damage(this.foe(p),300)}
  // 生贄召喚の回復: 1体なら300、2体なら合計800
  if(offers.length){this.trp=this.mk(p,offers.at(-1).c,offers.at(-1).u,'m');await this.heal(p,offers.length>1?800:300)}
  await this.kare();
  p.hand.splice(p.hand.indexOf(h),1);if(p.summoned&&!((p.calls||0)<2&&this.up(p,'kaiou')))p.more--;p.summoned=true;p.calls=(p.calls||0)+1;
  const m=this.put(p,h.c,face?{}:{face:false,pos:'def'},at);{const n=offers.filter(x=>x.c.id==='lemonuo').length;if(n){this.by('lemonuo');m.up+=300*n}}if(h.c.id==='kyojin')m.hk=offers.length>1&&offers.every(x=>x.c.a==='光');
  if(!face){await this.say(`${this.name(p)}はモンスターをセットした`);return}
  await this.ui.show(h.c,`${this.name(p)}が召喚した`);
  await this.arrive(p,m,h.c.s>0)}
 // 表側で出た後: 相手の罠 → 出た時の力。big=生贄召喚 ren=錬成召喚
 async arrive(p,m,big,ren){await this.kare();const h={c:m.c},f=this.foe(p),bigs=q=>this.mons(q).filter(x=>x.c.s>0&&!x.c.ex);
  if(ren&&await this.trap(f,'kuzushi',`相手が${h.c.name}を錬成召喚しました。罠カードを発動しますか?`)){await this.destroy(m);await this.ui.draw();if(!this.ctrl(m))return}
  if(big&&await this.trap(f,'jiware',`相手が${h.c.name}を生贄召喚しました。罠カードを発動しますか?`,()=>bigs(p).length>bigs(f).length)){for(const x of [...bigs(p),...bigs(f)])await this.destroy(x);await this.comeback(f);if(!this.ctrl(m))return}
  if(big&&await this.trap(f,'oonuma',`相手が${h.c.name}を生贄召喚しました。罠カードを発動しますか?`)){await this.poisonAll(p,this.mons(p));if(f.deck.length)this.draw(f);if(!this.ctrl(m))return}
  if(big&&this.mons(p).some(x=>!this.rooted(x))&&await this.trap(f,'uzushio',`相手が${h.c.name}を生贄召喚しました。罠カードを発動しますか?`,()=>this.mons(p).length>1||this.atk(m)>=Math.max(0,...this.mons(f).filter(x=>x.face).map(x=>this.atk(x))))){const l=this.mons(p);await this.ui.uzu?.(l,p.i);for(const x of l)if(this.ctrl(x)===p)await this.toHand(p,x);await this.ui.uzu?.();await this.say(l.length>1?`${this.name(p)}のモンスターは、渦にのまれて戻った`:`${h.c.name}は手札に戻された`);if(!this.ctrl(m))return}
  if(this.shi(f).length>1&&await this.trap(f,'ryunome',`相手が${h.c.name}を出しました。罠カードを発動しますか?`,()=>h.c.s>0||h.c.ex||h.c.p>=1800||this.shi(f).some(x=>x.c.a==='光')))await this.chikara(f,2,{dif:1});if(!this.ctrl(m))return;
  if(await this.trap(f,'otoshidana',`相手が${h.c.name}を出しました。罠カードを発動しますか?`,()=>h.c.s>0||h.c.p>=1700)){m.up-=700;await this.ui.draw();await this.say(`${h.c.name}は落とし戸にはまって、攻撃力-700`)}
  if(await this.trap(f,'kuzuretenjo',`相手が${h.c.name}を出しました。罠カードを発動しますか?`,()=>h.c.s>0||h.c.p>=1700)){m.up-=800;await this.ui.draw();await this.say(`${h.c.name}は天井の下じきになって、攻撃力-800`)}
  if(this.zoku(f,2).size>1&&await this.trap(f,'yodomi',`相手が${h.c.name}を出しました。罠カードを発動しますか?`,()=>h.c.s>0||h.c.p>=1700)){const n=200*this.zoku(f,2).size;m.up-=n;await this.ui.draw();await this.say(`${h.c.name}は流れに足をとられて、攻撃力-${n}`)}
  if(await this.trap(f,'nageami',`相手が${h.c.name}を出しました。罠カードを発動しますか?`,()=>h.c.s>0||h.c.p>=1700)){m.up-=400;m.gup-=400;m.lock=Math.max(m.lock,this.turn);await this.ui.draw();await this.say(`${h.c.name}はあみにからまった`)}
  if(await this.trap(f,'suishoori',`相手が${h.c.name}を出しました。罠カードを発動しますか?`,()=>h.c.s>0||h.c.p>=1800)){m.lock=Math.max(m.lock,this.turn+2);await this.say(`${h.c.name}は水晶にとじこめられた`)}
  if(await this.trap(f,'ochiishi',`相手が${h.c.name}を出しました。罠カードを発動しますか?`,()=>h.c.s>0||h.c.p>=1700)){m.up-=800;m.gup-=800;await this.say(`${h.c.name}に岩が落ちた`)}
  if(await this.trap(f,'sabi',`相手が${h.c.name}を出しました。罠カードを発動しますか?`,()=>h.c.s>0||h.c.p>=1700)){m.up-=600;m.gup-=600;await this.say(`${h.c.name}はさびついた`)}
  if(!h.c.s&&!h.c.ex&&await this.trap(f,'odorokashi',`相手が${h.c.name}を出しました。罠カードを発動しますか?`,()=>h.c.p>=1700||this.mons(p).length===1)){await this.toHand(p,m);await this.say(`${h.c.name}はおどろいて手札に戻った`);return}
  if((h.c.s>0||h.c.ex)&&await this.trap(f,'kusari',`相手が${h.c.name}を出しました。罠カードを発動しますか?`)){this.shed(m);m.up-=1000;await this.say(`${h.c.name}はくさりで力を封じられた`)}
  if(this.mons(p).some(x=>x!==m&&x.face&&x.c.a===h.c.a)&&await this.trap(f,'sunaana',`相手が${h.c.name}を出しました。罠カードを発動しますか?`,()=>h.c.s>0||h.c.ex||h.c.p>=1600)){await this.destroy(m);if(!this.ctrl(m))return}
  // 毒溜まり: もう表なら自動、伏せてあれば聞く
  if(f.back.some(b=>b&&b.face&&b.c.id==='tamari')||await this.trap(f,'tamari',`相手が${h.c.name}を召喚しました。罠カードを発動しますか?`)){const b=f.back.find(b=>b&&b.face&&b.c.id==='tamari');if(b&&!m.poison&&!this.up(p,'hasu')&&(b.used=(b.used||0)+1)>1){f.back[f.back.indexOf(b)]=null;f.grave.push({c:b.c,u:b.u})}await this.poisonAll(p,[m]);if(!this.ctrl(m))return}
  if(await this.trap(f,'tsuru',`相手が${h.c.name}を召喚しました。罠カードを発動しますか?`,()=>h.c.s>0||h.c.p>=1700)){m.lock=this.turn+2;await this.guard(m);await this.say(`${h.c.name}はつる草につかまった`)}
  if(big&&await this.trap(f,'kyuden','相手が生贄召喚しました。罠カードを発動しますか?'))await this.damage(p,1000);
  if(!this.rooted(m)&&f.grave.some(g=>g.c.t==='モンスター'&&!g.c.ex)&&await this.trap(f,'ryuki',`相手が${h.c.name}を召喚しました。罠カードを発動しますか?`,()=>h.c.s>0||h.c.p>=1500)){const o=f.grave.filter(g=>g.c.t==='モンスター'&&!g.c.ex),x=await this.pick(f,'デッキの下に戻すモンスター',o,()=>0);f.grave.splice(f.grave.indexOf(x),1);f.deck.push(x);await this.toHand(p,m);await this.say(`${h.c.name}は手札に戻された`);return}
  await this.onSummon(p,m)}
 async onSummon(p,m){if(ONCE.has(m.c.id)){const d=p.did??={};if(d[m.c.id]===this.turn){await this.say(`${m.c.name}の力は、1ターンに1度`);return}d[m.c.id]=this.turn}
  const f=this.foe(p),big=()=>{const o=this.mons(f);return o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a))};
  switch(m.c.id){
  case'kamihami':await this.nomu(p,m);break;
  case'hajimari':await this.zenbu(p,m.c);break;
  case'shippokko':await this.seek17(p,c=>c.id!=='shippokko','太古');break;
  case'murasakifuku':await this.nagasu(p,1,()=>true,4);break;
  case'akazume':await this.chikara(p);break;
  case'kazerakuda':{const o=p.hand.filter(h=>h.c.t==='モンスター');if(o.length&&p.deck.length>1){const x=await this.pick(p,'墓地へ送るモンスター',[...o,{no:'送らない'}],()=>{const v=h=>h.c.p+(h.c.s?900*Math.max(0,h.c.s-this.mons(p).length+1):0)-(this.zoku(p,2).has(h.c.a)?0:700);return o.indexOf(o.reduce((a,b)=>v(b)<v(a)?b:a))});if(x&&!x.no){p.hand.splice(p.hand.indexOf(x),1);this.bury(p,x);this.draw(p,2);await this.ui.draw();await this.say('風にのって、2枚ドローした')}}}break;
  case'mitsukusa':await this.back0(p,c=>c.f==='太古'&&c.id!=='mitsukusa',1);break;
  case'sukakae':{const a=this.zoku(p,2).size;await this.nagasu(p,1,()=>true,4);const l=p.grave.at(-1)?.c.a;await this.nagasu(p,1,c=>c.a!==l,4)}break;
  case'kaminaririsu':await this.chikara(p,2);break;
  case'tsurutsubasa':await this.chikara(p,3,{dif:1});break;
  case'tejinashi':await this.seek17(p,c=>c.id!=='tejinashi','遊園地');break;
  case'watainu':{const o=p.grave.filter(h=>h.c.f==='遊園地'&&h.c.t==='モンスター'&&!h.c.ex);if(o.length>1&&p.deck.length){const l=o.sort((a,b)=>b.c.p-a.c.p).slice(0,2);for(const x of l){p.grave.splice(p.grave.indexOf(x),1);p.deck.push(x)}this.shuffle(p.deck);this.draw(p);await this.ui.draw();await this.say('わたをつめ直して、1枚ドローした')}}break;
  case'yurikago':if(this.mons(p).length<=this.mons(f).length)await this.denai(p,'ゆりかごから、');break;
  case'boushizaru':await this.irekae1(p);break;
  case'tsubotaihou':{const o=p.hand.filter(h=>h.c.f==='遊園地'&&h.c.t==='モンスター'),e=this.mons(f);if(o.length&&e.length){const x=await this.pick(p,'大砲につめる『遊園地』',[...o,{no:'つめない'}],()=>e.some(m=>!m.face||this.atk(m)>=1500)?o.indexOf(o.reduce((a,b)=>b.c.p+b.c.s*900<a.c.p+a.c.s*900?b:a)):o.length);if(x&&!x.no){p.hand.splice(p.hand.indexOf(x),1);this.bury(p,x);await this.say(`ドーン! ${x.c.name}がとんでいった`);await this.destroy(await this.pick(p,'破壊する相手のモンスター',e,big))}}}break;
  case'waraumug':{const n=await this.coins(p,2);if(n)await this.chill(p,800*n,'大わらいされて')}break;
  case'ooguchi':{const o=this.mons(f).filter(x=>x.face&&this.katai24(x));if(o.length)await this.say('大口が、いっせいにかみついた');for(const x of o)if(this.ctrl(x))await this.destroy(x)}break;
  case'yoikurage':{const n=this.nb(m).length;if(n)await this.damage(f,400*n)}break;
  case'hanajika':await this.seek17(p,()=>true,'底なし');break;
  case'medamaebi':if(this.nb(m).length&&p.deck.length){this.draw(p);await this.ui.draw();await this.say('目玉エビの力で、1枚ドローした')}break;
  case'chouchinko':await this.seek17(p,c=>c.pc>0,'底なし');break;
  case'ouatama':await this.seek17(p,c=>c.pc===1,'底なし');break;
  case'oudou':await this.seek17(p,c=>c.pc===2,'底なし');break;
  case'ouo':await this.regain(p,c=>c.pc===0||c.pc===1);break;
  case'tatsunoko':{const i=p.mon.indexOf(m),at=[i+1,i-1].find(k=>k>=0&&k<SLOTS&&p.mon[k]===null),o=p.hand.filter(h=>h.c.f==='底なし'&&!h.c.s);if(at!==undefined&&o.length){const x=await this.pick(p,'となりに出す『底なし』',[...o,{no:'出さない'}],()=>this.ai.best(this,p,o));if(x&&!x.no){p.hand.splice(p.hand.indexOf(x),1);const y=this.put(p,x.c,{},at);if(x.c.tx)(this.due??=[]).push([p,y]);await this.ui.draw();await this.say(`${x.c.name}が、となりに泳いできた`);await this.flush()}}}break;
  case'tetsusensui':{const n=this.nb(m).length;if(n)await this.chill(p,400*n,'みんなに体当たりされて')}break;
  case'yoroiuo':await this.back0(p,c=>c.f==='底なし');break;
  case'kemuhige':{const n=Math.min(this.nb(m).length,p.deck.length);if(n){this.draw(p,n);await this.ui.draw();await this.say(`白ひげクジラの力で、${n}枚ドローした`)}}break;
  case'aooroshi':if(this.nb(m).length&&this.mons(f).length){const o=this.mons(f);await this.destroy(await this.pick(p,'破壊する相手のモンスター',o,big))}break;
  case'hanabikemushi':await this.nagasu(p,1,c=>c.f==='根の国',3);break;
  case'hakonotori':await this.seek17(p,()=>true,'根の国');break;
  case'nimaijita':{const o=this.mons(f).filter(x=>x.face&&this.def(x)>this.atk(m));if(o.length){const x=await this.pick(p,'まねをする相手のモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.def(b)>this.def(a)?b:a))),n=this.def(x)-this.atk(m);m.up+=n;m.tmp=(m.tmp||0)+n;await this.ui.draw();await this.say(`${m.c.name}の攻撃力は、${this.atk(m)}になった`)}}break;
  case'hibiscus':if(this.ne(p)>3)await this.damage(f,800);break;
  case'uekibachi':{const o=p.grave.filter((h,i,l)=>h.c.f==='根の国'&&h.c.t==='モンスター'&&!h.c.ex&&l.findIndex(y=>y.c.id===h.c.id)===i);if(o.length&&p.deck.length){const x=await this.pick(p,'デッキにもどすモンスター',[...o,{no:'もどさない'}],()=>o.indexOf(o.reduce((a,b)=>(b.c.nk?900:b.c.p)>(a.c.nk?900:a.c.p)?b:a)));if(x&&!x.no){p.grave.splice(p.grave.indexOf(x),1);p.deck.push(x);this.shuffle(p.deck);this.draw(p);await this.ui.draw();await this.say(`${x.c.name}をデッキにもどして、1枚ドローした`)}}}break;
  case'momijii':if(p.deck.length)this.draw(p,Math.min(2,p.deck.length));if(f.deck.length)this.draw(f);await this.ui.draw();await this.say('もみの木じいさんのプレゼントがとどいた');break;
  case'suishochu':if(this.ne(p))await this.chill(p,100*this.ne(p),'りんぷんをあびて');break;
  case'bonsaizou':{const o=this.mons(f).filter(x=>x.pos==='atk');for(const x of o)await this.guard(x);if(o.length)await this.say('大きな足音に、相手はみんな身を守った')}break;
  case'yamibane':await this.back0(p,c=>c.f==='根の国');break;
  case'kodama':await this.dig(p,5,c=>c.t==='モンスター'&&c.a==='風','手札に加える風のモンスター');break;
  case'kugutsu':case'mihariban':{const doll=m.c.id==='kugutsu',fit=x=>x.c.f===m.c.f&&x.c.t==='モンスター'&&!x.c.s&&(!doll||x.c.p<=1000),o=p.hand.filter(fit);if(doll)for(const x of p.deck)if(fit(x)&&!o.some(y=>y.c.id===x.c.id))o.push(x);if(o.length&&p.mon.includes(null)&&await this.yes(p,`${doll?'手札かデッキ':'手札'}から『${m.c.f}』を特殊召喚しますか?`,m.c,()=>true)){const x=await this.pick(p,'場に出すモンスター',o,()=>this.ai.best(this,p,o));const dk=!p.hand.includes(x),z=dk?p.deck:p.hand;z.splice(z.indexOf(x),1);if(dk)this.shuffle(p.deck);this.drop(p,x.c,m.c.id==='kugutsu'?{pos:'def'}:{});await this.say(`${x.c.name}もやって来た`);await this.flush()}}break;
  case'tsumiko':{const o=p.hand.filter(x=>x.c.t==='モンスター'&&x.c.f==='おもちゃ'&&!x.c.s&&!x.c.ex);if(o.length&&p.mon.includes(null)&&await this.yes(p,'手札から『おもちゃ』を特殊召喚しますか?',m.c,()=>true)){const x=await this.pick(p,'場に出す『おもちゃ』',o,()=>this.ai.best(this,p,o));p.hand.splice(p.hand.indexOf(x),1);this.drop(p,x.c,{pos:'def'});await this.say(`${x.c.name}もやって来た`);await this.flush()}}break;
  case'taiko':{const o=this.mons(f).filter(x=>x.face&&x.pos==='atk');if(o.length)await this.guard(await this.pick(p,'守備表示にする相手のモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a))))}break;
  case'burikiryu':await this.regain(p,c=>c.f==='おもちゃ');break;
  case'jakku':await this.discard(f);break;
  case'kurumi':for(const x of this.mons(f).filter(x=>x.face&&!x.c.s&&!x.c.ex))await this.destroy(x);break;
  case'kyakuseki':await this.raise1(p);break;
  case'tedama':{const o=p.hand.filter(h=>h.c.f==='闘士');if(o.length){const x=await this.pick(p,'すてる『闘士』',[...o,{no:'すてない'}],()=>{const i=o.findIndex(h=>h.c.id==='tachiagaru');return i>=0?i:o.length>1||f.lp<=700?o.indexOf(o.reduce((a,b)=>b.c.p<a.c.p?b:a)):o.length});if(x&&!x.no){p.hand.splice(p.hand.indexOf(x),1);this.bury(p,x);await this.ui.draw();await this.thrown(p,x);await this.damage(f,700)}}}break;
  case'tachiagaru':if(m.gr){m.up+=800;m.tmp=(m.tmp||0)+800;await this.ui.draw();await this.say('立ち上がる剣闘士は、攻撃力+800')}break;
  case'shishou':{const o=p.deck.filter((h,i,l)=>h.c.f==='闘士'&&!h.c.s&&!h.c.ex&&h.c.t==='モンスター'&&this.C.some(c=>c.sho?.includes(h.c.id))&&l.findIndex(z=>z.c.id===h.c.id)===i);if(o.length)await this.seek(p,o,()=>o.findIndex(h=>h.c.id==='kagekenshi'&&p.ex.some(x=>x.c.id==='kensei')))}break;
  case'aminage':{const o=this.mons(f).filter(x=>x.face);if(o.length){const x=await this.pick(p,'動けなくするモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));x.lock=Math.max(x.lock,this.turn+1);await this.say(`${x.c.name}はあみにかかって動けない`)}}break;
  case'honekozou':if(p.lp>500&&p.deck.some(h=>h.c.f==='聖堂'&&h.c.t==='モンスター'&&!h.c.s&&!h.c.ex)&&await this.yes(p,'ライフを500はらって、『聖堂』1体を手札に加えますか?',m.c,()=>p.lp>1500)){await this.pay(p,500);await this.seek17(p,c=>!c.s)}break;
  case'dorohaka':await this.nagasu(p,1,c=>c.f==='聖堂',1);break;
  case'uneri17':await this.mill(p,3,1);break;
  case'kininori':if(p.lp<f.lp)await this.heal(p,1000);break;
  case'kusari17':{const o=this.mons(f).filter(x=>x.face);if(m.gr&&o.length){const x=await this.pick(p,'弱らせるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));x.up-=500;await this.ui.draw();await this.say(`${x.c.name}はくさりにしばられて、攻撃力-500`)}}break;
  case'kokuhiryu':await this.damage(f,Math.min(1000,200*p.grave.filter(h=>h.c.f==='聖堂'&&h.c.t==='モンスター').length));break;
  case'tenkyu':await this.by('tenkyu').feed(p,g=>g.c.f==='星'&&!g.c.ex,1);break;
  case'stenshi':{const n=this.zoku(p,2).size;await this.heal(p,300*n);const o=this.mons(f).filter(x=>!this.rooted(x)&&!x.c.god);if(n>5&&o.length){const x=await this.pick(p,'デッキにもどす相手のモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));await this.toDeck(x)}}break;
  case'ikazuchidama':await this.tick(p);break;
  case'hikarume':{const o=p.deck.filter((h,i,l)=>h.c.sou&&l.findIndex(y=>y.c.id===h.c.id)===i);if(o.length){const x=await this.pick(p,'手札に加える双貌モンスター',o,()=>this.ai.best(this,p,o));p.deck.splice(p.deck.indexOf(x),1);p.hand.push(x);this.shuffle(p.deck);await this.ui.draw();await this.say(`${x.c.name}を手札に加えた`)}}break;
  case'takoken':await this.dig(p,4,c=>c.f==='深海','手札に加える『深海』');break;
  case'jinarashi':{const o=this.mons(p).filter(x=>x.face&&x.c.sou);if(o.length){const x=await this.pick(p,'姿を変えるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));await this.kaeru(p,[x])}}break;
  case'uzujutsu':{const o=p.grave.filter((h,i,l)=>h.c.sou&&!h.c.ex&&l.findIndex(y=>y.c.id===h.c.id)===i);if(o.length){const x=await this.pick(p,'手札に加える双貌モンスター',o,()=>this.ai.best(this,p,o));p.grave.splice(p.grave.indexOf(x),1);p.hand.push(x);await this.ui.draw();await this.say(`${x.c.name}を手札に加えた`)}}break;
  case'inazumako':await this.damage(f,200*this.mons(p).length);break;
  case'taiyoko':await this.seek17(p,c=>c.koku,'魔界');break;
  case'yobikobold':await this.chibi(p,1);break;
  case'niramime':if(this.three(p))await this.tideBack(p);break;
  case'raimajin':await this.chill(p,300*this.mons(p).length,'いなずまにうたれて');break;
  case'kooribane':await this.freeze(p);break;
  case'asaryu':{const o=this.mons(p).filter(x=>x!==m&&x.face);if(o.length){for(const x of o){x.up+=500;x.tmp=(x.tmp||0)+500}await this.ui.draw();await this.say('朝の光で、仲間の攻撃力+500')}}break;
  case'hatamochi':{const o=p.hand.filter(h=>h.c.t==='モンスター'&&!h.c.s&&!h.c.ex);if(o.length&&p.mon.includes(null)){const x=await this.pick(p,'場に出すモンスター',[...o,{no:'出さない'}],()=>this.ai.best(this,p,o));if(x&&!x.no){p.hand.splice(p.hand.indexOf(x),1);this.drop(p,x.c,{pos:'def'});await this.ui.draw();await this.say(`${x.c.name}があらわれた`);await this.flush()}}}break;
  case'gurenshin':{const o=this.mons(f);if(o.length){await this.say('紅蓮の炎が、相手の場を焼きはらう');for(const x of o)await this.destroy(x)}}break;
  case'meidokushin':await this.poisonAll(p,this.mons(f));break;
  case'soukaishin':{const o=this.mons(f),l=this.loose(f);if(o.length||l.length)await this.say('大波が、相手の場をのみこむ');for(const x of o)if(this.ctrl(x))await this.toHand(f,x);for(const b of l){const i=f.back.indexOf(b);if(i<0)continue;f.back[i]=null;f.hand.push({c:b.c,u:this.uid++});await this.ui.draw();await this.blown(f,b.c)}}break;
  case'shinjuushi':{const o=p.hand.filter(h=>h.c.sou&&!h.c.s);if(o.length&&p.mon.includes(null)){const x=await this.pick(p,'場に出す双貌モンスター',[...o,{no:'出さない'}],()=>this.ai.best(this,p,o));if(x&&!x.no){p.hand.splice(p.hand.indexOf(x),1);this.drop(p,x.c);await this.ui.draw();await this.say(`${x.c.name}があらわれた`);await this.flush()}}}break;
  case'tokiuzu':{const o=p.grave.filter((h,i,l)=>h.c.koku&&l.findIndex(y=>y.c.id===h.c.id)===i);if(o.length){const x=await this.pick(p,'手札に加えるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.ai.kv(this,p,b.c)>this.ai.kv(this,p,a.c)?b:a)));p.grave.splice(p.grave.indexOf(x),1);p.hand.push(x);await this.ui.draw();await this.say(`${x.c.name}を手札に加えた`)}}break;
  case'aouzu':if(f.gate){await this.tick(f,-1);await this.say('相手の時の門の針が、1つもどった')}break;
  case'tokiyomi':await this.seek17(p,c=>c.koku,'時計');break;
  case'shokunin19':await this.layFrom(p,p.hand,'',1);break;
  case'hakushaku19':if(p.gate&&p.hand.length){const x=await this.pick(p,'すてる手札をえらぶ',[...p.hand,{no:'すてない'}],()=>this.sute(p));if(x&&!x.no){p.hand.splice(p.hand.indexOf(x),1);this.bury(p,x);await this.ui.draw();await this.thrown(p,x);await this.tick(p,2)}}break;
  case'fannar':if(p.hand.length&&p.deck.some(h=>h.c.f==='氷像'&&h.c.t==='モンスター'&&!h.c.s&&!h.c.ex)){const x=await this.pick(p,'すてる手札をえらぶ',[...p.hand,{no:'すてない'}],()=>this.sute(p));if(x&&!x.no){p.hand.splice(p.hand.indexOf(x),1);this.bury(p,x);await this.ui.draw();await this.seek17(p,c=>!c.s,'氷像');await this.thrown(p,x)}}break;
  case'kudaki':await this.shatter(p);break;
  case'mizukagami':if(m.gr&&(p.did??={}).mizukagami!==this.turn&&p.deck.length){p.did.mizukagami=this.turn;this.draw(p);await this.ui.draw();await this.say('氷の人形の力で1枚ドローした')}break;
  case'uzuhebi18':if(this.zoku(p,2).size>2)await this.freeze(p);break;
  case'kodaiou':if(this.zoku(p,2).size>3){await this.say('古代王の目が、氷の中で光った');await this.freeze(p,5)}break;
  case'tomoshibi':await this.mill(p,3);break;
  case'watashimori':await this.mill(p,5);break;
  case'wakagitsune':await this.nagasu(p,2);break;
  case'kawayurei':if(p.hand.length&&p.deck.length){const x=await this.pick(p,'すてる手札をえらぶ',[...p.hand,{no:'すてない'}],()=>p.hand.length>1||p.hand[0].c.yo?this.sute(p):p.hand.length);if(x&&!x.no){p.hand.splice(p.hand.indexOf(x),1);this.bury(p,x);this.draw(p);await this.ui.draw();await this.say(`${x.c.name}をすてて、1枚ドローした`);await this.thrown(p,x)}}break;
  case'hitokage16':if(m.gr&&p.deck.length){this.draw(p);await this.ui.draw();await this.say('川むこうの人影の力で1枚ドローした')}break;
  case'kawagumo':{for(let i=0;i<2;i++){const o=f.grave.filter(h=>h.c.t==='モンスター'&&!h.c.ex);if(!o.length)break;const x=await this.pick(p,'相手のデッキにもどすモンスター',o,()=>o.indexOf(o.reduce((a,b)=>(b.c.yo?9999:b.c.p)>(a.c.yo?9999:a.c.p)?b:a)));f.grave.splice(f.grave.indexOf(x),1);f.deck.push(x);this.shuffle(f.deck);await this.ui.draw()}}break;
  case'kawagirl':{const o=p.grave.filter((h,i,l)=>h.c.f==='灯籠'&&h.c.t==='モンスター'&&!h.c.s&&l.findIndex(z=>z.c.id===h.c.id)===i);if(o.length){const x=await this.pick(p,'手札に戻す『灯籠』',o,()=>this.ai.best(this,p,o));p.grave.splice(p.grave.indexOf(x),1);p.hand.push(x);await this.ui.draw();await this.say(`${x.c.name}を手札に戻した`)}}break;
  case'kawarei':await this.back0(p,c=>c.f==='灯籠');break;
  case'coinhiroi':if(await this.coins(p,1)){if(p.deck.length){this.draw(p);await this.ui.draw()}}else await this.damage(f,500);break;
  case'kinkatsukai':{const n=await this.coins(p,1);this.draw(p,Math.min(p.deck.length,n?2:1));await this.ui.draw()}break;
  case'mittsume':{const n=await this.coins(p,2);if(n){m.up+=400*n;await this.ui.draw();await this.say(`${m.c.name}の攻撃力が${400*n}アップした`)}}break;
  case'tsumujisuna':{const o=p.hand.filter(h=>h.c.f==='迷宮'&&h.c.t==='モンスター'&&!h.c.s&&!h.c.ex);if(o.length&&p.mon.includes(null)){const x=await this.pick(p,'場に出す『迷宮』',[...o,{no:'出さない'}],()=>o.indexOf(o.reduce((a,b)=>b.c.g>a.c.g?b:a)));if(x&&!x.no){p.hand.splice(p.hand.indexOf(x),1);this.drop(p,x.c,{pos:'def'});await this.ui.draw();await this.say(`${x.c.name}が砂の中から出てきた`);await this.flush()}}}break;
  case'oomonban':{const n=await this.coins(p,3);if(n){for(const x of this.mons(f).filter(x=>x.face)){x.up-=400*n;x.tmp=(x.tmp||0)-400*n}await this.ui.draw();await this.say(`大門がとじて、相手の攻撃力は${400*n}ダウン`)}}break;
  case'honehiroi':await this.back0(p,c=>c.f==='牙'&&c.p<=1500&&c.id!=='honehiroi');break;
  case'sabakunezu':await this.dig(p,4,c=>c.f==='牙'&&!c.ex,'手札に加える『牙』');break;
  case'kaseki':if(m.gr&&p.deck.length&&(p.did??={}).kaseki!==this.turn){p.did.kaseki=this.turn;this.draw(p);await this.ui.draw();await this.say('化石トカゲが起き上がって、1枚ドローした')}break;
  case'hayashi':{const l=this.mons(p).filter(x=>x.face&&x.c.f==='牙');const x=await this.pick(p,'攻撃力を上げる『牙』',l,()=>{const k=l.filter(x=>x.pos==='atk'&&this.nexts(p,x).length),z=k.length?k:l;return l.indexOf(z.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a))});x.up+=500;x.tmp=(x.tmp||0)+500;await this.ui.draw();await this.say(`${x.c.name}ははげまされて、攻撃力+500`)}break;
  case'sunahori':{const has=p.deck.some(h=>h.c.f==='牙'&&!h.c.s&&!h.c.ex);if(p.hand.length&&has){const x=await this.pick(p,'すてる手札をえらぶ',[...p.hand,{no:'すてない'}],()=>{const i=p.hand.findIndex(y=>y.c.id==='kaseki');return i>=0?i:p.hand.length>1?this.ai.worst(this,p):p.hand.length});if(x&&!x.no){p.hand.splice(p.hand.indexOf(x),1);this.bury(p,x);await this.ui.draw();await this.thrown(p,x);await this.seek(p,p.deck.filter((h,i,l)=>h.c.f==='牙'&&!h.c.s&&!h.c.ex&&l.findIndex(z=>z.c.id===h.c.id)===i))}}}break;
  case'akabari':{const o=this.mons(f).filter(x=>x.face);if(!o.length)break;const x=await this.pick(p,'弱らせるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));x.up-=800;x.tmp=(x.tmp||0)-800;await this.ui.draw();await this.say(`${x.c.name}は針でしびれた`)}break;
  case'kyozou':for(const x of this.mons(f).filter(x=>x.face)){x.up-=700;x.tmp=(x.tmp||0)-700}await this.ui.draw();await this.say('大地がゆれて、相手は力がぬけた');break;
  case'himori':await this.damage(f,200*this.zoku(p,1).size);break;
  case'mizukumi':await this.heal(p,300*this.zoku(p,1).size);break;
  case'kinshi':await this.damage(f,300*this.zoku(p).size);break;
  case'donguri':if(this.zoku(p,1).size>2&&p.deck.length){this.draw(p);await this.ui.draw();await this.say('どんぐりがころころ、1枚ドローした')}break;
  case'asahasu':await this.dig(p,4,c=>c.f==='森の民'&&!c.ex,'手札に加える『森の民』');break;
  case'hachijoou':await this.seek(p,p.deck.filter((h,i,l)=>h.c.f==='森の民'&&!h.c.s&&!h.c.ex&&l.findIndex(z=>z.c.id===h.c.id)===i));break;
  case'konohatengu':if(p.hand.length&&p.deck.length){const x=await this.pick(p,'すてる手札をえらぶ',[...p.hand,{no:'すてない'}],()=>{const i=p.hand.findIndex(y=>y.c.id==='wakabacho');return i>=0?i:p.hand.length>1?this.ai.worst(this,p):p.hand.length});if(x&&!x.no){p.hand.splice(p.hand.indexOf(x),1);this.bury(p,x);this.draw(p);await this.ui.draw();await this.say(`${x.c.name}をすてて、1枚ドローした`);await this.thrown(p,x)}}break;
  case'tategoto':await this.dig(p,4,c=>c.t==='モンスター'&&c.a==='闇'&&!c.ex,'手札に加える闇のモンスター');break;
  case'chindon':await this.dig(p,4,c=>c.t==='モンスター'&&c.a==='光'&&!c.ex,'手札に加える光のモンスター');break;
  case'hikigatari':if(p.hand.length&&p.deck.length){const x=await this.pick(p,'すてる手札をえらぶ',[...p.hand,{no:'すてない'}],()=>{const i=p.hand.findIndex(y=>y.c.id==='rappatenshi');return i>=0?i:p.hand.length>1?this.ai.worst(this,p):p.hand.length});if(x&&!x.no){p.hand.splice(p.hand.indexOf(x),1);this.bury(p,x);this.draw(p);await this.ui.draw();await this.say(`${x.c.name}をすてて、1枚ドローした`);await this.thrown(p,x)}}break;
  case'rappatenshi':if(m.gr&&p.deck.length&&(p.did??={}).rappa!==this.turn){p.did.rappa=this.turn;this.draw(p);await this.ui.draw();await this.say('よみがえりのラッパで1枚ドローした')}break;
  case'harutenshi':await this.back0(p,c=>c.f==='楽団');break;
  case'onigami':{const l=this.mons(f).filter(x=>x.face);for(const x of l)x.up-=600;if(l.length){await this.ui.draw();await this.say('大太鼓がひびいて、相手はすくんだ')}}break;
  case'dokutsuningyo':await this.dig(p,4,c=>c.t==='モンスター'&&c.a==='火','手札に加える火のモンスター');break;
  case'tsuchikure':await this.dig(p,4,c=>c.t==='モンスター'&&c.a==='風','手札に加える風のモンスター');break;
  case'nijichou':{const o=p.hand.filter(h=>h.c.t==='モンスター'&&h.c.a==='地'&&!h.c.s&&!h.c.ex);if(o.length&&p.mon.includes(null)){const x=await this.pick(p,'場に出す地のモンスター',[...o,{no:'出さない'}],()=>this.ai.best(this,p,o));if(x&&!x.no){p.hand.splice(p.hand.indexOf(x),1);this.drop(p,x.c,{pos:'def'});await this.ui.draw();await this.say(`${x.c.name}が飛び出した`);await this.flush()}}}break;
  case'honootokage':{const k=Math.min(5,p.grave.filter(g=>g.c.t==='モンスター'&&(g.c.a==='水'||g.c.kh?.includes('水'))).length);if(k)await this.damage(f,200*k)}break;
  case'namekujikenja':await this.regain(p,c=>!c.s);break;
  case'morikage':await this.feed(p,g=>g.c.f==='谷の竜'&&!g.c.s&&!g.c.ex,1);break;
  case'wakimizu':{const l=p.grave.filter(g=>g.c.t==='モンスター'&&!g.c.s&&!g.c.ex);if(l.length){const x=await this.pick(p,'デッキの下に戻すモンスター',l,()=>this.ai.best(this,p,l));p.grave.splice(p.grave.indexOf(x),1);p.deck.push(x);this.draw(p);await this.say('わき水の力で1枚ドローした')}}break;
  case'hokubi':{const l=this.mons(f).filter(x=>x.pos==='def');if(l.length)await this.destroy(await this.pick(p,'破壊する守備表示モンスター',l,()=>l.indexOf(l.reduce((a,b)=>(b.face?this.def(b):1500)>(a.face?this.def(a):1500)?b:a))))}break;
  case'mitsukubi':{const n=Math.min(2,f.back.filter(Boolean).length,p.deck.length);if(n){this.draw(p,n);await this.say(`${n}枚ドローした`)}}break;
  case'iwaryu':{const l=this.mons(f).filter(x=>x.face);for(const x of l){x.up-=700;x.gup-=700}if(l.length){await this.ui.draw();await this.say('大地がゆれて、相手は弱った')}}break;
  case'jinrai':{const l=this.mons(f).filter(x=>x.face);if(l.length){const n=Math.min(...l.map(x=>this.atk(x))),k=l.filter(x=>this.atk(x)===n);await this.destroy(k.length>1?await this.pick(p,'雷を落とすモンスター',k,()=>0):k[0])}}break;
  case'raiunsei':{const l=this.mons(f).filter(x=>x.face);if(l.length){const x=await this.pick(p,'しびれさせるモンスター',l,()=>l.indexOf(l.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));x.lock=x.zap=Math.max(x.lock,this.turn+1);await this.say(`${x.c.name}はしびれて動けない`)}}break;
  case'watabake':await this.regain(p,c=>['おもちゃ','おばけ'].includes(c.f)&&!c.s);break;
  case'shokki':await this.tideBack(p);break;
  case'yonaki8':{const o=this.mons(f).filter(x=>x.face);for(const x of o)x.lock=Math.max(x.lock,this.turn+1);if(o.length)await this.say('真夜中の鐘で、相手は動けなくなった')}break;
  case'hoshiko':{const a=p.deck.splice(0,2),o=a.filter(x=>x.c.f==='星'&&x.c.t==='モンスター'&&!x.c.s&&!x.c.ex),x=p.mon.includes(null)?await this.pick(p,'場に出す『星』',o,()=>this.ai.best(this,p,o)):null;p.deck.push(...a.filter(y=>y!==x));if(x)this.drop(p,x.c,{pos:'def'});await this.say(x?`${x.c.name}もやって来た`:'『星』がいなかった');await this.flush()}break;
  case'hoshimi':await this.dig(p,5,c=>c.t==='モンスター'&&c.f==='星'&&!c.ex,'手札に加える『星』');break;
  case'shinkan':{const o=p.deck.filter((x,i,l)=>x.c.f==='星'&&x.c.t==='モンスター'&&!x.c.s&&!x.c.ex&&l.findIndex(y=>y.c.id===x.c.id)===i);if(o.length&&p.mon.includes(null)){const x=await this.pick(p,'場に出す『星』',o,()=>this.ai.best(this,p,o));p.deck.splice(p.deck.indexOf(x),1);this.shuffle(p.deck);this.drop(p,x.c,{pos:'def'});await this.say(`${x.c.name}もやって来た`);await this.flush()}}break;
  case'sunatokage':{const o=this.loose(f).filter(b=>b.face);if(o.length){const x=await this.pick(p,'破壊するカードを選ぶ',o.map(b=>({no:b.c.name,b})),()=>0);f.back[f.back.indexOf(x.b)]=null;f.grave.push({c:x.b.c,u:x.b.u});await this.say(`${x.b.c.name}を破壊した`)}}break;
  case'kyojin':{const o=this.mons(f).filter(x=>x.face);if(m.hk&&o.length)await this.destroy(await this.pick(p,'破壊する相手のモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a))))}break;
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
  case'arashiwashi':await this.tideBack(p);break;
  case'shinryoku':await this.heal(p,1000);if(p.deck.length)this.draw(p);break;
  case'kingyo':await this.again(p);break;
  case'gaien':{const ok=h=>h.c.k==='装備'&&h.c.id!=='okan',o=[...p.deck.filter(ok),...p.grave.filter(ok)].filter((h,i,a)=>a.findIndex(y=>y.c.id===h.c.id)===i);if(o.length&&p.back.includes(null)){const x=await this.pick(p,'装備する魔法を選ぶ',o,()=>{const v={tsume:9,ihin:8,migawari:7,mitsumata:6,yoroi:5};return o.indexOf(o.reduce((a,b)=>(v[b.c.id]||0)>(v[a.c.id]||0)?b:a))});const a=p.deck.includes(x)?p.deck:p.grave;a.splice(a.indexOf(x),1);if(a===p.deck)this.shuffle(p.deck);await this.wear(p,x,m)}}break;
  case'rangei':await this.tide(p);await this.again(p);break;
  case'yokuju':await this.back0(p,c=>'風地'.includes(c.a));break;
  case'kyubi':await this.back0(p,c=>['骨','おばけ'].includes(c.f),2);break;
  case'gyoukou':await this.breakBack(p,1);break;
  case'tobi':if(p.deck.length){this.draw(p);await this.say('飛魚の力で1枚ドローした')}break;
  case'umineko':{const o=this.mons(p).filter(x=>x.face&&x!==m);if(o.length){const x=await this.pick(p,'手札に戻す自分のモンスター',[...o,{no:'戻さない'}],()=>{const i=o.findIndex(y=>['tobi','kani','kingyo','ika'].includes(y.c.id));return i<0?o.length:i});if(!x.no){await this.toHand(p,x);await this.again(p)}}}break;
  case'ika':await this.tide(p,x=>this.atk(x)<=1900);break;
  case'odako':await this.tide(p);break;
  case'arashi':await this.tideBack(p);break;
  case'arumi':{const o=this.mons(f).filter(x=>x.face);for(const x of o)await this.toHand(f,x);if(o.length)await this.say('相手のモンスターが波にのまれた')}break;
  case'hydra':await this.sting(p);break;
  case'nushi':await this.poisonAll(f,this.mons(f));break;
  case'ga':{const k=this.sick(f).length;if(k)await this.damage(f,400*k)}break;
  case'youka':{const o=this.sick(f);if(o.length){const x=await this.pick(p,'破壊する相手のモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));await this.destroy(x)}}break;
  case'joou':{const i=p.deck.findIndex(x=>x.c.id==='hachi');if(i>=0&&p.mon.includes(null)){this.drop(p,p.deck.splice(i,1)[0].c);this.shuffle(p.deck);await this.say('毒針蜂がやって来た');await this.flush()}}break;
  case'ryu':for(let k=0;k<2;k++){const o=this.mons(f);if(!o.length)break;const x=await this.pick(p,`手札に戻す相手のモンスター(${k+1}体目)`,[...o,{no:'もう戻さない'}],big);if(!x||x.no)break;await this.toHand(f,x);await this.say(`${x.face?x.c.name:'裏側守備表示のモンスター'}を手札に戻した`)}break;
  case'youryu':{const k=this.mons(p).filter(x=>x.face&&x.c.id==='kuma').length+p.grave.filter(g=>g.c.id==='kuma').length;if(k)await this.damage(f,400*k)}break;
  case'miko':{const o=this.mons(f).filter(x=>x.face&&!x.poison);if(o.length){const x=await this.pick(p,'毒を付けるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));await this.addPoison(x)}}break;
  case'kishi':{const x=await this.pick(p,'発動する効果を選ぶ',[{no:'1枚ドロー'},{no:'ライフを800回復'},{no:'このターン攻撃力+600'}],()=>p.lp<1500?1:0);if(x.no[0]==='1')this.draw(p);else if(x.no[0]==='ラ')await this.heal(p,800);else{m.up+=600;m.tmp=(m.tmp||0)+600}}break;
  case'tengu':{const o=f.back.filter(b=>b&&!b.face&&b.nap!==this.turn);if(o.length){const x=await this.pick(p,'泡で包む伏せカード',o.map((b,i)=>({no:`セットカード ${i+1}`,b})),()=>0);x.b.nap=this.turn;await this.ui.draw();await this.say('伏せカードを泡で包んだ')}}break}}
 // 場の子の反対の属性の、デッキの生贄0 / 墓地で反対の属性になる生贄0の組(10弾)
 partner(p,as=this.mons(p).filter(m=>m.face).flatMap(m=>m.c.kh||[m.c.a])){const w=as.map(a=>this.opp(a));return p.deck.filter((h,i,l)=>h.c.t==='モンスター'&&!h.c.s&&!h.c.ex&&w.includes(h.c.a)&&l.findIndex(y=>y.c.id===h.c.id)===i)}
 twins(p){const l=p.grave.filter(g=>g.c.t==='モンスター'&&!g.c.s&&!g.c.ex);return l.filter(g=>l.some(x=>x.c.a===this.opp(g.c.a)))}
 async seek(p,l,fav){if(!l.length)return;const x=await this.pick(p,'手札に加えるモンスター',l,()=>{const k=fav?.()??-1;return k<0?this.ai.best(this,p,l):k});p.deck.splice(p.deck.indexOf(x),1);p.hand.push(x);this.shuffle(p.deck);await this.say(`${x.c.name}を手札に加えた`)}
 canMagic(p,c){if(c.t!=='魔法')return false;if((c.k==='装備'||c.k==='永続')&&!p.back.includes(null))return false;const f=this.foe(p);
  const low=q=>this.mons(q).filter(m=>m.face&&m.c.s===0&&!m.c.ex).length;
  const toy=h=>h.c.t==='モンスター'&&h.c.f==='おもちゃ'&&!h.c.s&&!h.c.ex;
  const val=this.vale(p),same=()=>{const o=this.mons(p).filter(m=>m.face);return o.some((m,i)=>o.some((x,j)=>j>i&&x.c.a===m.c.a))},gv=()=>p.grave.some(g=>g.c.f==='谷の竜'&&!g.c.s&&!g.c.ex);
  const opp=()=>['火','水','風','地','光','闇'].some(a=>[a,this.opp(a)].every(x=>p.grave.some(g=>g.c.t==='モンスター'&&g.c.a===x&&!g.c.ex)));
  const gk=h=>h.c.f==='楽団'&&!h.c.s&&!h.c.ex,fresh=id=>p.did?.[id]!==this.turn;
  const fz=()=>this.zoku(p,1),mt=h=>h.c.f==='森の民'&&!h.c.s&&!h.c.ex;
  const kb=()=>this.mons(p).filter(m=>m.face&&m.c.f==='牙'),gm=()=>p.grave.filter(h=>h.c.t==='モンスター'&&!h.c.ex),kg=h=>h.c.f==='牙'&&h.c.t==='モンスター'&&!h.c.ex;
  const mk=h=>h.c.f==='迷宮'&&h.c.t==='モンスター'&&!h.c.ex;
  const tk=()=>this.mons(p).filter(m=>m.face&&m.c.f==='闘士'),t0=h=>h.c.f==='闘士'&&h.c.t==='モンスター'&&!h.c.s&&!h.c.ex;
  const ma=p.grave.filter(h=>h.c.t==='モンスター'&&!h.c.ex);
  const sou=()=>this.mons(p).some(m=>m.face&&m.c.sou);
  const big=h=>h.c.t==='モンスター'&&h.c.s>1&&!h.c.ex,six=()=>new Set(p.grave.filter(h=>h.c.t==='モンスター'&&!h.c.ex).map(h=>h.c.a)).size;
  const nk=h=>h.c.f==='根の国'&&h.c.t==='モンスター'&&!h.c.ex,nm=()=>this.mons(p).filter(m=>m.face&&m.c.f==='根の国');
  const so=()=>this.mons(p).filter(m=>m.face&&m.c.f==='底なし'),sk=h=>h.c.f==='底なし'&&h.c.t==='モンスター'&&!h.c.ex;
  const yu=()=>this.mons(p).filter(m=>m.face&&m.c.f==='遊園地'),yk=h=>h.c.f==='遊園地'&&h.c.t==='モンスター'&&!h.c.ex;
  const t25=h=>h.c.f==='太古'&&h.c.t==='モンスター'&&!h.c.ex,s25=()=>this.shi(p).length;
  return{taikochizu:()=>fresh('taikochizu')&&p.deck.some(t25),kasekihori:()=>p.deck.length>5,tamashiihi:()=>fresh('tamashiihi')&&s25()>0,ishidan:()=>true,hajimarihi:()=>true,ashiato:()=>fresh('ashiato')&&p.mon.includes(null)&&p.grave.some(h=>t25(h)&&!h.c.s),hoshiyouta:()=>fresh('hoshiyouta')&&s25()>0,seicho25:()=>fresh('seicho25')&&this.mons(p).some(m=>m.face&&m.c.id==='kuma')&&[...p.hand,...p.deck].some(h=>h.c.id==='iwao'),uketsugu:()=>p.hand.some(h=>h.c.t==='モンスター'&&!h.c.ex),ishikariru:()=>this.shi(f).length>0,jidaikaze:()=>s25()>4&&this.loose(f).length>0,rokushoku25:()=>fresh('rokushoku25')&&p.deck.length>1&&p.deck.some(h=>h.c.t==='モンスター'&&!this.zoku(p,2).has(h.c.a)),nyujouken:()=>fresh('nyujouken')&&p.deck.some(yk),merrygo:()=>true,kagaminoheya:()=>this.up(f),popcorn:()=>yu().length>0,parade24:()=>fresh('parade24')&&p.mon.includes(null)&&p.grave.some(h=>yk(h)&&!h.c.s),maigo:()=>fresh('maigo')&&p.hand.some(yk)&&p.deck.length>1,coaster:()=>this.up(f),shateki:()=>true,tairyo:()=>fresh('tairyo')&&p.hand.some(sk)&&p.deck.length>1,sokonashi:()=>true,mureoyogi:()=>fresh('mureoyogi')&&p.mon.includes(null)&&p.grave.some(h=>sk(h)&&!h.c.s),umitossin:()=>fresh('umitossin')&&so().length>1&&this.mons(f).length>0,uminomichi:()=>fresh('uminomichi')&&p.deck.some(h=>h.c.pc!==undefined),shionochikara:()=>so().some(m=>this.nb(m).length),takarabako23:()=>so().length>0,taiyou:()=>fresh('taiyou')&&p.deck.some(nk),kareha:()=>fresh('kareha')&&nm().some(m=>!m.c.ex)&&p.deck.length>1,nobirune:()=>true,inochime:()=>fresh('inochime')&&p.mon.includes(null)&&p.grave.some(h=>nk(h)&&!h.c.s),nekkomuchi:()=>fresh('nekkomuchi')&&this.ne(p)>4&&this.mons(f).length>0,zawameki:()=>nm().length>0&&this.ne(p)>0,kinokowa:()=>true,chibifue:()=>fresh('chibifue')&&p.mon.includes(null),mukaekane:()=>fresh('mukaekane')&&p.hand.length>1&&p.deck.some(big),mitsunohi:()=>true,jigokunabe:()=>true,hirakukagi:()=>fresh('hirakukagi')&&!!p.gate,owarinohi:()=>fresh('owarinohi')&&this.three(p)&&this.mons(f).length>0,makaiken:()=>this.mons(p).some(m=>m.face&&m.c.f==='魔界'),rokushokuhashi:()=>fresh('rokushokuhashi')&&six()>2,kataguruma:()=>this.mons(p).some(m=>m.face),hikishio20:()=>fresh('hikishio20')&&sou(),shinjubako:()=>fresh('shinjubako')&&p.deck.some(h=>h.c.sou&&h.c.f==='深海'),mezamashi20:()=>!!p.gate||!!f.gate,mitsuboko:()=>this.mons(p).some(m=>m.face&&m.c.f==='深海'),fukaisoko:()=>true,awamamori:()=>true,futagokai:()=>fresh('futagokai')&&p.mon.includes(null)&&p.grave.some(h=>h.c.sou&&!h.c.s&&!h.c.ex),shizumufune:()=>fresh('shizumufune')&&!!p.gate&&this.mons(f).length>0,susumuhari:()=>fresh('susumuhari')&&!!p.gate,koguguubako:()=>fresh('koguguubako')&&p.deck.some(h=>h.c.koku&&h.c.f==='時計'),makimodoshi:()=>fresh('makimodoshi')&&!p.gate&&p.grave.some(h=>h.c.koku),maboroshiono:()=>this.mons(p).some(m=>m.face&&m.c.f==='時計'),yoakekane:()=>true,mojiban:()=>true,hikkurikaeshi:()=>this.mons(f).length>0,nejimakikagi:()=>fresh('nejimakikagi')&&p.deck.length>1&&this.mons(p).some(m=>m.face&&m.c.sou),daifubuki:()=>fresh('daifubuki')&&this.mons(f).some(m=>m.face),fuyudayori:()=>fresh('fuyudayori')&&p.deck.length>1&&p.hand.some(h=>h.c.f==='氷像'),koorimon:()=>fresh('koorimon')&&p.deck.some(h=>h.c.f==='氷像'),kooriyari:()=>this.mons(p).some(m=>m.face&&m.c.f==='氷像'),yukigeshiki:()=>true,aurora:()=>true,kooriwari:()=>fresh('kooriwari')&&this.mons(f).some(m=>this.fz(m)),bosyokane:()=>fresh('bosyokane')&&p.lp>500&&p.deck.some(h=>h.c.f==='聖堂'&&h.c.t==='モンスター'),seidotobira:()=>fresh('seidotobira')&&p.lp>500&&p.deck.some(h=>h.c.f==='聖堂'&&h.c.t==='モンスター'),inoribi:()=>true,stained:()=>true,daishouken:()=>p.lp>500&&this.mons(p).some(m=>m.face&&m.c.f==='聖堂'),hoshikaeri:()=>fresh('hoshikaeri')&&p.mon.includes(null)&&ma.some(h=>h.c.f==='聖堂'&&!h.c.s),saigochikai:()=>fresh('saigochikai')&&p.lp>1000&&this.mons(p).some(m=>m.face),nagashi:()=>fresh('nagashi')&&p.deck.some(h=>h.c.f==='灯籠'),mukaebi:()=>fresh('mukaebi')&&p.mon.includes(null)&&ma.some(h=>h.c.f==='灯籠'&&!h.c.s),toumyou:()=>true,kawaakari:()=>true,aochouchin:()=>this.mons(p).some(m=>m.face&&m.c.f==='灯籠'),okurukotoba:()=>fresh('okurukotoba')&&ma.length>2&&this.mons(f).some(m=>m.face),yominomon:()=>fresh('yominomon')&&p.deck.some(h=>h.c.yo),kawakudari:()=>fresh('kawakudari')&&p.deck.length>3,mouittou:()=>fresh('mouittou')&&this.mons(p).some(m=>m.face&&m.c.fn<3),daikansei:()=>true,nyuujou:()=>fresh('nyuujou')&&p.hand.length>1&&p.mon.includes(null)&&p.deck.some(t0),kote15:()=>tk().length>0,fukkatsusen:()=>fresh('fukkatsusen')&&p.lp<f.lp&&p.mon.includes(null)&&p.grave.some(t0),tokkun:()=>fresh('tokkun')&&tk().some(m=>this.nexts(p,m).length),kakomi:()=>tk().length>0&&this.mons(f).some(m=>m.face),nageai:()=>fresh('nageai')&&p.deck.length>1,omoikinka:()=>fresh('omoikinka'),arika:()=>fresh('arika')&&p.hand.length>1&&p.deck.some(mk),undameshi:()=>fresh('undameshi')&&p.deck.length>2,oukamen:()=>this.mons(p).some(m=>m.face&&m.c.f==='迷宮'),meikyuzu:()=>true,ugokukabe:()=>this.mons(f).some(m=>m.pos==='atk'),yomigaeriou:()=>fresh('yomigaeriou')&&p.grave.some(h=>mk(h)&&!h.c.s),kinnoyama:()=>p.lp<f.lp&&p.deck.length>0,honetsuki:()=>fresh('honetsuki')&&gm().length>1&&kb().some(m=>this.nexts(p,m).length),machibuse:()=>kb().length>0,tooboe:()=>fresh('tooboe')&&p.deck.length>1&&this.mons(p).some(m=>m.face&&m.c.sho),tsumeato:()=>true,kubiwa:()=>this.up(p),nawabari:()=>fresh('nawabari')&&this.mons(f).some(b=>b.face&&kb().some(a=>this.atk(a)>this.atk(b))),mizuba:()=>p.lp<f.lp&&p.grave.some(kg),ookitama:()=>p.mon.includes(null)&&p.hand.some(h=>kg(h)&&!h.c.s),osusowake:()=>fresh('osusowake')&&p.hand.length>1&&p.deck.length>0,shiki12:()=>true,nanairo:()=>fz().size>2&&p.deck.length>1,taneki:()=>fresh('taneki')&&p.mon.includes(null)&&p.deck.some(h=>mt(h)&&!fz().has(h.c.a)),hakanmuri:()=>this.up(p),daigassho:()=>this.up(p),nemotoizumi:()=>fresh('nemotoizumi')&&p.mon.includes(null)&&this.zoku(p,2).size>3&&p.grave.some(h=>h.c.t==='モンスター'&&h.c.s<2&&!h.c.ex),mankai:()=>f.lp>=p.lp+2000,gakufu:()=>!p.kyo&&p.ex.some(h=>h.c.kh)&&p.gaku!==this.turn,encore:()=>fresh('encore')&&p.mon.includes(null)&&p.grave.some(gk),nijuusou:()=>p.deck.length>2&&['光','闇'].every(a=>this.mons(p).some(m=>m.face&&(m.c.a===a||m.c.kh?.includes(a)))),haiyaku:()=>fresh('haiyaku')&&p.hand.length>1&&p.deck.some(h=>h.c.f==='楽団'),shikibou:()=>this.up(p),koushin:()=>this.mons(p).some(m=>m.face&&m.c.f==='楽団'),yomatsuri:()=>true,daigyouretsu:()=>this.mons(f).length>=this.mons(p).length+2&&p.mon.includes(null)&&p.deck.some(gk),
   yumesuisho:()=>true,onsa:()=>this.partner(p).length>0,kakera:()=>this.up(p),yamabiko:()=>p.deck.length>1&&p.grave.some(g=>g.c.kh),suishoyoroi:()=>this.up(p),minamo:()=>this.up(f),chiteiko:()=>opp()&&p.deck.length>2,daikyoumei:()=>this.mons(f).length>=this.mons(p).length+2&&this.twins(p).length>0,rakurai9:()=>this.up(f),ryutamago:()=>p.deck.filter(h=>h.c.f==='谷の竜'&&!h.c.s&&!h.c.ex).length>1,ryuuroko:()=>this.up(p),kasaneishi:()=>gv()&&this.mons(p).some(m=>m.face&&m.c.ak),tanininiji:()=>same()&&p.deck.length>2,tanikuzure:()=>this.mons(f).length>=this.mons(p).length+2&&this.up(f),raimei:()=>true,hoegoe:()=>this.mons(p).some(m=>m.face&&m.c.f==='谷の竜'),omobako:()=>true,nejikagi:()=>p.deck.some(toy),nuiito:()=>this.up(p),iroawase:()=>p.deck.some(h=>h.c.t==='モンスター'&&!h.c.s&&this.mons(p).some(m=>m.face&&m.c.a===h.c.a)),sawagi:()=>this.mons(f).length>=this.mons(p).length+2&&p.deck.some(toy),katazuke:()=>this.mons(p).some(m=>m.face&&m.c.f==='おもちゃ'&&!m.c.ex)&&this.mons(f).some(m=>m.face&&!this.rooted(m)),okuri:()=>p.deck.length>2&&f.deck.length>1,gokko:()=>this.up(p),hoshifuru:()=>this.mons(p).some(m=>m.face&&m.c.ak)&&p.grave.some(g=>g.c.t==='モンスター'),tobira:()=>true,ryuuseigun:()=>this.mons(f).length>=this.mons(p).length+2&&this.mons(f).some(m=>m.face&&m.pos==='atk'),hoshikagi:()=>p.deck.some(h=>h.c.f==='星'&&h.c.t==='モンスター'&&!h.c.s),kizuna:()=>this.up(p),negai:()=>p.lp<=f.lp-2000&&p.deck.length>2,hoshimichi:()=>p.lp>2000&&this.pairs(p).length>1,namida:()=>p.deck.length>2&&this.mons(p).some(m=>m.face&&m.c.ak&&m.un?.length),kuzure:()=>p.back.some(b=>b&&b.face)&&this.mons(f).length>0,
  tsume:()=>this.mons(p).some(m=>m.face&&m.c.a==='火'),haguruma:()=>true,akaitsuki:()=>this.moons(p).length>0,gyouretsu:()=>true,okuribi:()=>this.dead(p).length>0,dango:()=>p.deck.length>0,yomigaeri:()=>this.dead(p).some(g=>'光闇'.includes(g.c.a)),hakaarashi:()=>this.dead(f).length>0,ougama:()=>this.up(p),kagami:()=>this.up(p)&&this.up(f),matsuri:()=>this.mons(p).some(m=>m.face&&['おばけ','骨'].includes(m.c.f)),
   sekkei:()=>p.deck.length>6,kane:()=>p.mon.includes(null)&&p.grave.some(g=>g.c.f&&g.c.s===0&&!g.c.ex),zenmai:()=>this.turn>1&&!p.main2&&this.mons(p).some(m=>m.face&&m.c.f==='からくり'&&!m.extra),migawari:()=>this.up(p),hashira:()=>f.back.some(Boolean)&&this.mons(p).some(m=>m.face&&m.c.a==='光'),kaishu:()=>p.grave.filter(g=>g.c.t==='モンスター'&&!g.c.ex).length>=3&&p.deck.length>1,gourei:()=>low(p)>=3,yoake:()=>p.lp<=f.lp-2000&&this.mons(f).some(m=>m.face&&m.pos==='atk'),
   mebuki:()=>p.lp>500&&p.mon.includes(null)&&p.hand.some(h=>h.c.t==='モンスター'&&!h.c.s),komorebi:()=>p.deck.length>2,ibuki:()=>['風','地'].every(a=>p.grave.some(g=>g.c.a===a&&!g.c.ex)),toppu:()=>this.mons(f).some(m=>m.face&&m.pos==='atk'),kazakiri:()=>this.up(p),shukufuku:()=>true,taiboku:()=>this.mons(f).some(m=>m.pos==='def'),ikari:()=>this.mons(f).length>this.mons(p).length&&this.up(f),hikishio:()=>this.up(p),takanami:()=>this.up(f),oouzu:()=>[...this.mons(p),...this.mons(f)].some(m=>m.face&&m.pos==='atk'),michishio:()=>p.deck.length>2,mitsumata:()=>this.up(p),shinden:()=>true,takara:()=>!this.mons(p).length&&p.deck.length>2,koorizuke:()=>this.up(f),funka:()=>this.mons(f).length>0,tenchi:()=>[...this.mons(p),...this.mons(f)].some(m=>m.face&&this.atk(m)<=1700),hako:()=>p.lp>600&&p.deck.length>3,shima:()=>p.mon.includes(null)&&p.grave.some(g=>g.c.t==='モンスター'&&g.c.s===0),ihin:()=>this.up(p),yari:()=>this.up(p),haijo:()=>true,ho:()=>this.up(p),michi:()=>this.up(p),nihodoki:()=>p.deck.length>2,sho:()=>p.deck.length>2,rakuseki:()=>f.back.some(Boolean),tegami:()=>f.hand.length>0,hinoame:()=>f.back.some(Boolean),hyakki:()=>p.mon.includes(null),hana:()=>p.deck.length>6,oonami:()=>this.mons(f).length>this.mons(p).length+1,sabaki:()=>this.up(f),yoroi:()=>this.up(p),okan:()=>this.mons(p).some(m=>m.face&&!m.c.tx),mezame:()=>p.mon.includes(null)&&[...p.deck,...p.grave].some(g=>g.c.id==='kuma'),mayoi:()=>p.mon.includes(null)&&this.mons(f).some(m=>m.face&&!m.c.god),dokugiri:()=>this.mons(f).some(m=>m.face&&!m.poison),dokubaku:()=>this.sick(f).length>0,dokujin:()=>this.up(p),gedoku:()=>true,dokumi:()=>this.sick().length>0,yobigoe:()=>p.grave.some(g=>g.c.t==='モンスター'&&!g.c.ex),numa:()=>true,dokuya:()=>this.up(f),taijunomegumi:()=>this.mons(p).length>0}[c.id]()}
 async magic(p,h,aim,at){const f=this.foe(p),c=h.c,hi=p.hand.indexOf(h);if(hi>=0)p.hand.splice(hi,1);else p.back[p.back.indexOf(h)]=null;
  if(this.active===p.i)p.magic++;const stay=c.k==='装備'||c.k==='永続',card={c,u:h.u};await this.ui.show(c,`${this.name(p)}の${c.k==='通常'?'':c.k}魔法`);
  if(await this.negated(p,c)){p.grave.push(card);return}
  if(stay)p.back[this.free(p,at)]=Object.assign(card,{face:true,set:this.turn});else p.grave.push(card);
  const strong=o=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a));
  if(c.id==='akaitsuki'){const l=this.moons(p),hs=[...new Set(l.map(x=>x.h))],val=x=>this.ai.fval(this,p,{h:x.h,a:x.a,b:{...x.g,up:0,gup:0,u:-1,face:true}}),bst=l.reduce((a,b)=>val(b)>val(a)?b:a),h=await this.pick(p,'錬成するモンスター',hs,()=>hs.indexOf(bst.h)),l2=l.filter(x=>x.h===h),as=[...new Set(l2.map(x=>x.a))],a=await this.pick(p,'素材にする場のモンスター',as,()=>Math.max(0,as.indexOf(bst.a))),gs=l2.filter(x=>x.a===a).map(x=>x.g),g=await this.pick(p,'素材にする墓地のモンスター',gs,()=>Math.max(0,gs.indexOf(bst.g)));
   p.grave.splice(p.grave.indexOf(g),1);const b=this.put(p,g.c,{pos:'def'}),n=p.ren;await this.ui.draw();await this.fuse(p,h,b,a,null);p.ren=n}
  if((c.id==='omobako'||c.id==='raimei')&&p.deck.length)this.draw(p);
  if(c.id==='onsa')await this.seek(p,this.partner(p));
  if(['hikishio20','shinjubako','futagokai','shizumufune'].includes(c.id))(p.did??={})[c.id]=this.turn;
  if(['chibifue','mukaekane','hirakukagi','owarinohi','rokushokuhashi'].includes(c.id))(p.did??={})[c.id]=this.turn;
  if(['taiyou','kareha','inochime','nekkomuchi'].includes(c.id))(p.did??={})[c.id]=this.turn;
  if(['tamashiihi','taikochizu','ashiato','hoshiyouta','seicho25','rokushoku25'].includes(c.id))(p.did??={})[c.id]=this.turn;
  if(c.id==='taikochizu')await this.seek17(p,()=>true,'太古');
  if(c.id==='kasekihori'){const l=p.deck.splice(0,4);let n=0;for(const x of l)if(x.c.t==='モンスター'&&!x.c.ex){this.bury(p,x);n++}else p.deck.push(x);await this.ui.draw();await this.say(`化石が${n}体、ほり出された`);await this.kare()}
  if(c.id==='tamashiihi')await this.chikara(p,3);
  if(c.id==='ashiato')await this.back0(p,c=>c.f==='太古',1);
  if(c.id==='hoshiyouta'){const n=a=>Math.min(3,this.shi(p).filter(h=>h.c.a===a).length),o=this.shi(p).filter((h,i,l)=>l.findIndex(y=>y.c.a===h.c.a)===i),x=await this.pick(p,'放つ属性をえらぶ',o,()=>{const v=h=>n(h.c.a)*this.ai.chikara(this,p,h.c);return o.indexOf(o.reduce((a,b)=>v(b)>v(a)?b:a))}),a=x.c.a;for(let i=n(a);i>0;i--){const h=this.shi(p).filter(h=>h.c.a===a).reduce((a,b)=>b.c.p<a.c.p?b:a);p.grave.splice(p.grave.indexOf(h),1);p.deck.push(h);await this.ui.draw();await this.hanatsu(p,a,h.c)}this.shuffle(p.deck)}
  if(c.id==='seicho25'){const m=this.mons(p).find(m=>m.face&&m.c.id==='kuma'),l=p.hand.some(h=>h.c.id==='iwao')?p.hand:p.deck,i=l.findIndex(h=>h.c.id==='iwao'),x=l[i],at=p.mon.indexOf(m);l.splice(i,1);if(l===p.deck)this.shuffle(l);await this.ui.seicho?.(m,x.c,p.i);this.leave(p,m);this.toGrave(m);const y=this.put(p,x.c,{},at);await this.ui.draw();await this.say('溶岩トカゲが、溶岩覇竜に成長した');await this.arrive(p,y,false,false)}
  if(c.id==='uketsugu'){const o=p.hand.filter(h=>h.c.t==='モンスター'&&!h.c.ex),x=await this.pick(p,'力を受けつぐモンスター',o,()=>{const v=h=>this.ai.chikara(this,p,h.c)*2-h.c.p/8-(h.c.s?0:80);return o.indexOf(o.reduce((a,b)=>v(b)>v(a)?b:a))});p.hand.splice(p.hand.indexOf(x),1);this.bury(p,x);await this.ui.draw();for(let i=0;i<2;i++)await this.hanatsu(p,x.c.a,x.c);await this.kare()}
  if(c.id==='ishikariru')for(let i=0;i<2;i++){const o=this.shi(f).filter((h,k,l)=>l.findIndex(y=>y.c.id===h.c.id)===k);if(!o.length||this.winner!==null)break;const x=await this.pick(p,'力をかりる相手のモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.ai.chikara(this,p,b.c)>this.ai.chikara(this,p,a.c)?b:a)));f.grave.splice(f.grave.indexOf(x),1);f.deck.push(x);this.shuffle(f.deck);await this.ui.draw();await this.hanatsu(p,x.c.a,x.c)}
  if(c.id==='jidaikaze'){for(let i=0;i<5;i++){const x=this.shi(p).reduce((a,b)=>b.c.p<a.c.p?b:a);p.grave.splice(p.grave.indexOf(x),1);p.deck.push(x)}this.shuffle(p.deck);await this.ui.draw();await this.breakBack(p,1);this.draw(p);await this.ui.draw()}
  if(c.id==='rokushoku25'){const z=this.zoku(p,2);await this.nagasu(p,1,c=>!z.has(c.a),4);if(p.deck.length)this.draw(p);await this.ui.draw()}
  if(['nyujouken','parade24','maigo'].includes(c.id))(p.did??={})[c.id]=this.turn;
  if(c.id==='nyujouken')await this.seek17(p,()=>true,'遊園地');
  if(c.id==='kagaminoheya')await this.irekae(this.mons(f).filter(m=>m.face));
  if(c.id==='popcorn'){const o=this.mons(p).filter(m=>m.face&&m.c.f==='遊園地'),x=await this.pick(p,'攻撃力を上げる『遊園地』',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)+this.def(b)+(this.canAttack(p,b)?9000:0)>this.atk(a)+this.def(a)+(this.canAttack(p,a)?9000:0)?b:a))),v=this.def(x);x.up+=v;x.tmp=(x.tmp||0)+v;await this.ui.draw();await this.say(`${x.c.name}の攻撃力+${v}`)}
  if(c.id==='parade24')await this.back0(p,c=>c.f==='遊園地',2);
  if(c.id==='maigo'){const o=p.hand.filter(h=>h.c.f==='遊園地'&&h.c.t==='モンスター'),x=await this.pick(p,'デッキにもどす『遊園地』',o,()=>o.indexOf(o.reduce((a,b)=>b.c.p+(b.c.s?900:0)<a.c.p+(a.c.s?900:0)?b:a)));p.hand.splice(p.hand.indexOf(x),1);p.deck.push(x);this.shuffle(p.deck);this.draw(p,Math.min(2,p.deck.length));await this.ui.draw();await this.say('まいごがおうちに帰って、2枚ドローした')}
  if(c.id==='coaster'){const o=this.mons(f).filter(m=>m.face&&this.katai24(m)),x=o.length?await this.pick(p,'破壊する相手のモンスター',o,()=>strong(o)):0;if(x)await this.destroy(x);else if(!o.length)await this.irekae1(p)}
  if(c.id==='shateki'){const n=await this.coins(p,3);if(n)await this.damage(f,400*n)}
  if(['tairyo','mureoyogi','umitossin','uminomichi'].includes(c.id))(p.did??={})[c.id]=this.turn;
  if(c.id==='tairyo'){const o=p.hand.filter(h=>h.c.f==='底なし'&&h.c.t==='モンスター'),x=await this.pick(p,'墓地へ送る『底なし』',o,()=>o.indexOf(o.reduce((a,b)=>b.c.p-(b.c.pc!==undefined?0:0)+(b.c.s?900:0)<a.c.p+(a.c.s?900:0)?b:a)));p.hand.splice(p.hand.indexOf(x),1);this.bury(p,x);await this.ui.draw();this.draw(p,Math.min(2,p.deck.length));await this.ui.draw();await this.say('あみにかかって、2枚ドローした')}
  if(c.id==='mureoyogi'){const o=p.grave.filter(h=>h.c.f==='底なし'&&h.c.t==='モンスター'&&!h.c.s&&!h.c.ex),x=await this.pick(p,'場に出す『底なし』',o,()=>this.ai.best(this,p,o));p.grave.splice(p.grave.indexOf(x),1);this.drop(p,x.c,{gr:1});await this.ui.draw();await this.say(`${x.c.name}が、泳いでもどってきた`);await this.flush()}
  if(c.id==='umitossin'){const o=this.mons(f),x=await this.pick(p,'破壊する相手のモンスター',o,()=>strong(o));await this.say('みんなで、いっせいにとつげきした');await this.destroy(x)}
  if(c.id==='uminomichi')await this.seek17(p,c=>c.pc!==undefined,'底なし');
  if(c.id==='shionochikara'){const w=m=>this.nb(m).reduce((a,x)=>a+(this.atk(x)>>1),0),o=this.mons(p).filter(m=>m.face&&m.c.f==='底なし'&&this.nb(m).length),x=await this.pick(p,'攻撃力を上げる『底なし』',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)+w(b)+(this.canAttack(p,b)?5000:0)>this.atk(a)+w(a)+(this.canAttack(p,a)?5000:0)?b:a))),v=w(x);x.up+=v;x.tmp=(x.tmp||0)+v;await this.ui.draw();await this.say(`${x.c.name}の攻撃力+${v}`)}
  if(c.id==='takarabako23')await this.heal(p,500*this.mons(p).filter(m=>m.face&&m.c.f==='底なし').length);
  if(c.id==='taiyou')await this.nagasu(p,2,c=>c.f==='根の国',3);
  if(c.id==='kareha'){const o=this.mons(p).filter(m=>m.face&&m.c.f==='根の国'&&!m.c.ex),x=await this.pick(p,'墓地へ送る『根の国』',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)-(b.c.nk?400:0)<this.atk(a)-(a.c.nk?400:0)?b:a)));this.leave(p,x);this.toGrave(x);await this.ui.draw();await this.say(`${x.c.name}は、かれ葉になって土へかえった`);await this.kare();this.draw(p,Math.min(2,p.deck.length));await this.ui.draw()}
  if(c.id==='inochime'){const o=p.grave.filter(h=>h.c.f==='根の国'&&h.c.t==='モンスター'&&!h.c.s&&!h.c.ex),x=await this.pick(p,'場に出す『根の国』',o,()=>this.ai.best(this,p,o));p.grave.splice(p.grave.indexOf(x),1);this.drop(p,x.c,{gr:1});await this.ui.draw();await this.say(`${x.c.name}が、また芽を出した`);await this.flush()}
  if(c.id==='nekkomuchi'){const o=this.mons(f),x=await this.pick(p,'破壊する相手のモンスター',o,()=>strong(o));await this.say('地面から、大きな根がのびてきた');await this.destroy(x)}
  if(c.id==='zawameki'){const o=this.mons(p).filter(m=>m.face&&m.c.f==='根の国'),x=await this.pick(p,'攻撃力を上げる『根の国』',o,()=>strong(o)),v=100*this.ne(p);x.up+=v;x.tmp=(x.tmp||0)+v;await this.ui.draw();await this.say(`${x.c.name}の攻撃力+${v}`)}
  if(c.id==='chibifue')await this.chibi(p,2,1);
  if(c.id==='mukaekane'&&p.hand.length){await this.discard(p);const o=p.deck.filter((h,i,l)=>h.c.t==='モンスター'&&h.c.s>1&&!h.c.ex&&l.findIndex(y=>y.c.id===h.c.id)===i);if(o.length){const x=await this.pick(p,'手札に加えるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>b.c.p+(b.c.god?900:b.c.koku?400:0)>a.c.p+(a.c.god?900:a.c.koku?400:0)?b:a)));p.deck.splice(p.deck.indexOf(x),1);p.hand.push(x);this.shuffle(p.deck);await this.ui.draw();await this.say(`${x.c.name}を手札に加えた`)}}
  if(c.id==='hirakukagi'){await this.tick(p);await this.chibi(p,1)}
  if(c.id==='owarinohi'){const o=this.mons(f),x=await this.pick(p,'破壊する相手のモンスター',o,()=>strong(o));await this.say('空がわれて、終わりの日がくる');await this.destroy(x)}
  if(c.id==='rokushokuhashi'){const six=new Set(p.grave.filter(h=>h.c.t==='モンスター'&&!h.c.ex).map(h=>h.c.a)).size>5&&await this.yes(p,'6つの属性がそろっています。6体もどして4枚ドローしますか?',c),N=six?6:3;const used=new Set;for(let i=0;i<N;i++){const o=p.grave.filter((h,k,l)=>h.c.t==='モンスター'&&!h.c.ex&&!used.has(h.c.a)&&l.findIndex(y=>y.c.id===h.c.id)===k);if(!o.length)break;const x=await this.pick(p,`デッキにもどすモンスター(${i+1}/${N})`,o,()=>this.ai.best(this,p,o));used.add(x.c.a);p.grave.splice(p.grave.indexOf(x),1);p.deck.push({c:x.c.b0||x.c,u:this.uid++})}this.shuffle(p.deck);this.draw(p,Math.min(six?4:2,p.deck.length));await this.ui.draw();await this.say(`六色のはしをわたって、${six?4:2}枚ドローした`)}
  if(c.id==='kataguruma'){const o=this.mons(p).filter(m=>m.face),x=await this.pick(p,'攻撃力を上げるモンスター',o,()=>strong(o)),v=200*this.mons(p).length;x.up+=v;x.tmp=(x.tmp||0)+v;await this.ui.draw();await this.say(`${x.c.name}の攻撃力+${v}`)}
  if(c.id==='hikishio20')await this.kaeru(p,this.mons(p).filter(x=>x.face&&x.c.sou));
  if(c.id==='shinjubako')await this.seek17(p,c=>!!c.sou,'深海');
  if(c.id==='mezamashi20'){if(f.gate)await this.tick(f,-1);if(p.gate)await this.tick(p)}
  if(c.id==='futagokai')await this.back0(p,c=>!!c.sou);
  if(c.id==='shizumufune'){const o=this.mons(f),x=await this.pick(p,'破壊する相手のモンスター',o,()=>strong(o));await this.say('大きな船が、しずんでくる');await this.destroy(x)}
  if(c.id==='susumuhari'){(p.did??={}).susumuhari=this.turn;await this.tick(p,2)}
  if(c.id==='koguguubako'){(p.did??={}).koguguubako=this.turn;await this.seek17(p,c=>c.koku,'時計')}
  if(c.id==='makimodoshi'){(p.did??={}).makimodoshi=this.turn;await this.layFrom(p,p.grave)}
  if(c.id==='nejimakikagi'){(p.did??={}).nejimakikagi=this.turn;const n=Math.min(2,this.mons(p).filter(m=>m.face&&m.c.sou).length);this.draw(p,n);await this.ui.draw();await this.say(`${n}枚ドローした`)}
  if(c.id==='hikkurikaeshi'){const l=this.mons(f).filter(m=>m.face),n=this.mons(f).filter(m=>!m.face);for(const x of l){x.pos=x.pos==='atk'?'def':'atk';this.kao(x)}for(const x of n){await this.ui.reveal?.(x,'atk');x.face=true;x.pos='atk'}await this.ui.draw();await this.say('砂時計がひっくりかえって、相手の向きが入れかわった');for(const x of n)if(this.ctrl(x)===f)await this.onFlip(x);for(const x of l)if(x.c.sou&&this.ctrl(x)===f)await this.kawaru(f,x)}
  if(c.id==='daifubuki'){(p.did??={}).daifubuki=this.turn;await this.freeze(p,2)}
  if(c.id==='kooriwari'){(p.did??={}).kooriwari=this.turn;await this.shatter(p)}
  if(c.id==='koorimon'){(p.did??={}).koorimon=this.turn;const a=new Set;for(let i=0;i<2;i++){const n=p.grave.length;await this.nagasu(p,1,c=>c.f==='氷像'&&!a.has(c.a),2);if(p.grave.length>n)a.add(p.grave[n].c.a)}}
  if(c.id==='fuyudayori'){(p.did??={}).fuyudayori=this.turn;const o=p.hand.filter(h=>h.c.f==='氷像'),x=await this.pick(p,'すてる『氷像』',o,()=>{const i=o.indexOf(p.hand[this.sute(p)]);return i>=0?i:0});p.hand.splice(p.hand.indexOf(x),1);this.bury(p,x);this.draw(p,2);await this.ui.draw();await this.say(`${x.c.name}をすてて、2枚ドローした`);await this.thrown(p,x)}
  if(c.id==='bosyokane'){(p.did??={}).bosyokane=this.turn;await this.pay(p,500);await this.nagasu(p,2,c=>c.f==='聖堂',1)}
  if(c.id==='seidotobira'){(p.did??={}).seidotobira=this.turn;await this.pay(p,500);await this.seek17(p)}
  if(c.id==='daishouken')await this.pay(p,500);
  if(c.id==='hoshikaeri'){(p.did??={}).hoshikaeri=this.turn;const o=p.grave.filter(h=>h.c.t==='モンスター'&&h.c.f==='聖堂'&&!h.c.s&&!h.c.ex),x=await this.pick(p,'場に出す『聖堂』',o,()=>{const i=o.findIndex(h=>h.c.id==='kusari17');return i>=0&&this.mons(f).some(m=>m.face)?i:this.ai.best(this,p,o)});p.grave.splice(p.grave.indexOf(x),1);this.drop(p,x.c,{gr:1});await this.ui.draw();await this.say(`${x.c.name}が起き上がった`);await this.flush()}
  if(c.id==='saigochikai'){(p.did??={}).saigochikai=this.turn;await this.pay(p,1000);const o=this.mons(p).filter(m=>m.face),x=await this.pick(p,'力をこめるモンスター',o,()=>{const l=o.filter(m=>this.canAttack(p,m)),q=l.length?l:o;return o.indexOf(q.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a))});x.up+=1200;x.tmp=(x.tmp||0)+1200;await this.ui.draw();await this.say(`${x.c.name}の攻撃力が1200アップ`)}
  if(c.id==='nagashi'){(p.did??={}).nagashi=this.turn;await this.nagasu(p,2)}
  if(c.id==='mukaebi'){(p.did??={}).mukaebi=this.turn;const o=p.grave.filter(h=>h.c.t==='モンスター'&&h.c.f==='灯籠'&&!h.c.s&&!h.c.ex),x=await this.pick(p,'場に出す『灯籠』',o,()=>{const i=o.findIndex(h=>h.c.id==='hitokage16'&&(p.did?.hitokage16!==this.turn));return i>=0?i:this.ai.best(this,p,o)});p.grave.splice(p.grave.indexOf(x),1);this.drop(p,x.c,{gr:1});await this.ui.draw();await this.say(`${x.c.name}が、火をたよりに帰ってきた`);await this.flush()}
  if(c.id==='okurukotoba'){(p.did??={}).okurukotoba=this.turn;const l=p.grave.filter(h=>h.c.t==='モンスター'&&!h.c.ex).sort((a,b)=>(a.c.yo?1:0)-(b.c.yo?1:0)).slice(0,3);p.grave=p.grave.filter(g=>!l.includes(g));p.deck.push(...l);this.shuffle(p.deck);const o=this.mons(f).filter(m=>m.face),x=await this.pick(p,'弱らせるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));x.up-=1000;x.tmp=(x.tmp||0)-1000;await this.ui.draw();await this.say(`${x.c.name}は攻撃力-1000`)}
  if(c.id==='yominomon'){(p.did??={}).yominomon=this.turn;await this.nagasu(p,1,c=>!!c.yo)}
  if(c.id==='kawakudari'){(p.did??={}).kawakudari=this.turn;this.draw(p);await this.ui.draw();await this.mill(p,3)}
  if(c.id==='mouittou'){(p.did??={}).mouittou=this.turn;await this.raise1(p);if(p.deck.length){this.draw(p);await this.ui.draw()}}
  if(c.id==='nyuujou'){(p.did??={}).nyuujou=this.turn;const y=await this.pick(p,'すてる手札をえらぶ',[...p.hand],()=>{const i=p.hand.findIndex(h=>h.c.id==='tachiagaru');return i>=0?i:this.ai.worst(this,p)});p.hand.splice(p.hand.indexOf(y),1);this.bury(p,y);await this.ui.draw();await this.thrown(p,y);const o=p.deck.filter((h,i,l)=>h.c.f==='闘士'&&h.c.t==='モンスター'&&!h.c.s&&!h.c.ex&&l.findIndex(z=>z.c.id===h.c.id)===i);if(o.length&&p.mon.includes(null)){const x=await this.pick(p,'場に出す『闘士』',o,()=>this.ai.best(this,p,o));p.deck.splice(p.deck.indexOf(x),1);this.shuffle(p.deck);this.drop(p,x.c);await this.ui.draw();await this.say(`${x.c.name}が入場した`);await this.flush()}}
  if(c.id==='fukkatsusen'){(p.did??={}).fukkatsusen=this.turn;for(let i=0;i<2;i++)if(p.mon.includes(null)&&p.grave.some(h=>h.c.f==='闘士'&&!h.c.s&&!h.c.ex&&h.c.t==='モンスター'))await this.back0(p,c=>c.f==='闘士')}
  if(c.id==='tokkun'){(p.did??={}).tokkun=this.turn;const o=this.mons(p).filter(m=>m.face&&m.c.f==='闘士'&&this.nexts(p,m).length);if(o.length){const v=m=>this.nexts(p,m)[0].c.p,x=await this.pick(p,'昇華させる『闘士』',o,()=>o.indexOf(o.reduce((a,b)=>v(b)>v(a)?b:a))),n=await this.rise(p,x);if(n)n.lock=Math.max(n.lock||0,this.turn)}}
  if(c.id==='kakomi'){const o=this.mons(f).filter(m=>m.face),x=await this.pick(p,'かこむ相手のモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a))),n=400*this.mons(p).filter(m=>m.face&&m.c.f==='闘士').length;x.up-=n;x.tmp=(x.tmp||0)-n;await this.ui.draw();await this.say(`${x.c.name}はかこまれて、攻撃力-${n}`)}
  if(c.id==='nageai'){(p.did??={}).nageai=this.turn;const n=await this.coins(p,2);if(n){this.draw(p,Math.min(n,p.deck.length));await this.ui.draw()}else await this.damage(f,1000)}
  if(c.id==='omoikinka'){(p.did??={}).omoikinka=this.turn;p.omoi=this.turn;this.draw(p);await this.ui.draw();await this.say('次のコインは、1枚だけ必ず表になる')}
  if(c.id==='arika'){(p.did??={}).arika=this.turn;const y=await this.pick(p,'すてる手札をえらぶ',[...p.hand],()=>this.ai.worst(this,p));p.hand.splice(p.hand.indexOf(y),1);this.bury(p,y);await this.ui.draw();await this.thrown(p,y);await this.seek(p,p.deck.filter((h,i,l)=>h.c.f==='迷宮'&&h.c.t==='モンスター'&&!h.c.ex&&l.findIndex(z=>z.c.id===h.c.id)===i))}
  if(c.id==='undameshi'){(p.did??={}).undameshi=this.turn;const n=Math.min(2,await this.coins(p,3));if(n){this.draw(p,n);await this.ui.draw()}await this.say(n?`${n}枚ドローした`:'はずれだった')}
  if(c.id==='ugokukabe'){const k=p.lp<f.lp?2:1;for(let i=0;i<k;i++){const o=this.mons(f).filter(m=>m.pos==='atk');if(!o.length)break;const x=await this.pick(p,'守備表示にするモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));await this.guard(x)}}
  if(c.id==='yomigaeriou'){(p.did??={}).yomigaeriou=this.turn;const o=p.grave.filter(h=>h.c.f==='迷宮'&&h.c.t==='モンスター'&&!h.c.s&&!h.c.ex),x=await this.pick(p,'手札に加える『迷宮』',o,()=>this.ai.best(this,p,o));p.grave.splice(p.grave.indexOf(x),1);const n=await this.coins(p,1);if(n&&p.mon.includes(null)){this.drop(p,x.c,{gr:1});await this.say(`表! ${x.c.name}がよみがえった`)}else{p.hand.push(x);await this.ui.draw();await this.say(`${x.c.name}を手札に加えた`)}await this.flush()}
  if(c.id==='kinnoyama'){const n=await this.coins(p,3);if(n)await this.heal(p,700*n);if(p.deck.length){this.draw(p);await this.ui.draw()}}
  if(c.id==='honetsuki'){(p.did??={}).honetsuki=this.turn;for(let i=0;i<2;i++){const o=p.grave.filter(h=>h.c.t==='モンスター'&&!h.c.ex),x=await this.pick(p,`デッキに戻すモンスター(${i+1}/2)`,o,()=>{const k=o.findIndex(h=>h.c.id!=='kaseki');return k<0?0:k});p.grave.splice(p.grave.indexOf(x),1);p.deck.push(x)}this.shuffle(p.deck);const o=this.mons(p).filter(m=>m.face&&m.c.f==='牙'&&this.nexts(p,m).length);if(o.length){const v=m=>this.nexts(p,m)[0].c.p,x=await this.pick(p,'昇華させる『牙』',o,()=>o.indexOf(o.reduce((a,b)=>v(b)>v(a)?b:a)));await this.rise(p,x)}}
  if(c.id==='tooboe'){(p.did??={}).tooboe=this.turn;this.draw(p,2);await this.ui.draw();await this.say('遠ぼえがひびいて、2枚ドローした')}
  if(c.id==='nawabari'){(p.did??={}).nawabari=this.turn;const l=this.mons(p).filter(m=>m.face&&m.c.f==='牙'&&this.mons(f).some(b=>b.face&&this.atk(m)>this.atk(b))),v=m=>this.atk(m)+(this.nexts(p,m).length?1500:0),a=await this.pick(p,'たたかう『牙』',l,()=>l.indexOf(l.reduce((x,y)=>v(y)>v(x)?y:x))),o=this.mons(f).filter(b=>b.face&&this.atk(a)>this.atk(b)),b=await this.pick(p,'たたかう相手のモンスター',o,()=>o.indexOf(o.reduce((x,y)=>this.atk(y)>this.atk(x)?y:x)));await this.ui.clash?.(a,b,this.atk(a),this.atk(b));await this.lose(b,a)}
  if(c.id==='mizuba'){await this.heal(p,1000);const o=p.grave.filter(h=>h.c.f==='牙'&&h.c.t==='モンスター'&&!h.c.ex);if(o.length){const x=await this.pick(p,'手札に加える『牙』',o,()=>this.ai.best(this,p,o));p.grave.splice(p.grave.indexOf(x),1);p.hand.push(x);await this.ui.draw();await this.say(`${x.c.name}を手札に加えた`)}}
  if(c.id==='ookitama'){const o=p.hand.filter(h=>h.c.f==='牙'&&h.c.t==='モンスター'&&!h.c.s&&!h.c.ex),x=await this.pick(p,'場に出す『牙』',o,()=>this.ai.best(this,p,o));p.hand.splice(p.hand.indexOf(x),1);this.drop(p,x.c);await this.ui.draw();await this.say(`${x.c.name}がたまごから出てきた`);await this.flush()}
  if(c.id==='osusowake'){(p.did??={}).osusowake=this.turn;const y=await this.pick(p,'すてる手札をえらぶ',[...p.hand],()=>{const i=p.hand.findIndex(y=>y.c.id==='wakabacho');return i>=0?i:this.ai.worst(this,p)});p.hand.splice(p.hand.indexOf(y),1);this.bury(p,y);await this.ui.draw();await this.thrown(p,y);await this.seek(p,p.deck.filter((h,i,l)=>h.c.t==='モンスター'&&!h.c.s&&!h.c.ex&&h.c.a!==y.c.a&&l.findIndex(z=>z.c.id===h.c.id)===i))}
  if(c.id==='nanairo'){this.draw(p,2);await this.ui.draw();await this.say('七色のしずくで、2枚ドローした')}
  if(c.id==='taneki'){(p.did??={}).taneki=this.turn;const z=this.zoku(p,1);await this.call12(p,c=>!z.has(c.a));await this.flush()}
  if(c.id==='nemotoizumi'){(p.did??={}).nemotoizumi=this.turn;const o=p.grave.filter(h=>h.c.t==='モンスター'&&h.c.s<2&&!h.c.ex),x=await this.pick(p,'場に出すモンスター',o,()=>o.indexOf(o.reduce((a,b)=>b.c.p>a.c.p?b:a)));p.grave.splice(p.grave.indexOf(x),1);this.drop(p,x.c,{gr:1,pos:'def'});await this.ui.draw();await this.say(`${x.c.name}が泉からよみがえった`);await this.flush()}
  if(c.id==='mankai'){await this.heal(p,1500);if(p.deck.length)this.draw(p);await this.ui.draw()}
  if(c.id==='gakufu'){p.gaku=this.turn;await this.say('墓地のモンスターも、いっしょに歌いだした')}
  if(c.id==='encore'){(p.did??={}).encore=this.turn;await this.back0(p,c=>c.f==='楽団')}
  if(c.id==='nijuusou'){this.draw(p,2);await this.ui.draw();await this.putBack(p)}
  if(c.id==='haiyaku'){(p.did??={}).haiyaku=this.turn;const y=await this.pick(p,'すてる手札をえらぶ',[...p.hand],()=>{const i=p.hand.findIndex(y=>y.c.id==='rappatenshi');return i>=0?i:this.ai.worst(this,p)});p.hand.splice(p.hand.indexOf(y),1);this.bury(p,y);await this.ui.draw();await this.thrown(p,y);await this.seek(p,p.deck.filter((h,i,l)=>h.c.f==='楽団'&&l.findIndex(z=>z.c.id===h.c.id)===i))}
  if(c.id==='koushin'){for(const x of this.mons(p).filter(x=>x.face&&x.c.f==='楽団')){x.up+=400;x.tmp=(x.tmp||0)+400}await this.ui.draw();await this.say('行進曲で、楽団は元気になった')}
  if(c.id==='daigyouretsu'){for(const a of['光','闇'])await this.call11(p,a);await this.flush()}
  if(c.id==='yamabiko'){const o=p.grave.filter(g=>g.c.kh),x=await this.pick(p,'控えに戻す共鳴モンスター',o,()=>0);p.grave.splice(p.grave.indexOf(x),1);p.ex.push(x);this.draw(p,2);await this.say(`${this.name(p)}は2枚ドローした`)}
  if(c.id==='minamo'){const o=this.mons(f).filter(m=>m.face),x=await this.pick(p,'入れかえるモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)-this.def(b)>this.atk(a)-this.def(a)?b:a))),d=this.def(x)-this.atk(x);x.up+=d;x.gup-=d;await this.ui.draw();await this.say(`${x.c.name}の攻撃力と守備力が入れかわった`)}
  if(c.id==='chiteiko'){this.draw(p,2);await this.ui.draw();await this.putBack(p)}
  if(c.id==='daikyoumei'){const l=this.twins(p),x=await this.pick(p,'1体目をえらぶ',l,()=>this.ai.best(this,p,l)),o=l.filter(g=>g.c.a===this.opp(x.c.a)),y=await this.pick(p,'2体目をえらぶ',o,()=>this.ai.best(this,p,o));for(const g of[x,y])if(p.mon.includes(null)){p.grave.splice(p.grave.indexOf(g),1);this.drop(p,g.c,{gr:1,pos:'def'});await this.ui.draw()}await this.say('2つの音がひびき合い、よみがえった');await this.flush()}
  if(c.id==='rakurai9'){for(const x of this.mons(f).filter(m=>m.face))x.up-=this.atk(x)>>1;await this.ui.draw();await this.say('大きな雷が落ちて、相手の攻撃力は半分になった')}
  if(c.id==='ryutamago'){const o=this.vale(p),s=x=>({numakoryu:3,takichou:3,yukemuri:2,tanigua:1}[x.c.id]||0),x=await this.pick(p,'墓地へ送る『谷の竜』',o,()=>o.indexOf(o.reduce((a,b)=>s(b)>s(a)?b:a)));p.deck.splice(p.deck.indexOf(x),1);this.bury(p,x);await this.fetch(p)}
  if(c.id==='kasaneishi')await this.feed(p,g=>g.c.f==='谷の竜'&&!g.c.s&&!g.c.ex,2);
  if(c.id==='tanininiji'){this.draw(p,2);await this.ui.draw();await this.putBack(p)}
  if(c.id==='tanikuzure'){for(const x of this.mons(f).filter(x=>x.face)){x.pos='def';x.gup-=800}await this.ui.draw();await this.say('谷がくずれて、相手はくずれた')}
  if(c.id==='hoegoe'){for(const x of this.mons(p).filter(x=>x.face&&x.c.f==='谷の竜')){x.up+=500;x.tmp=(x.tmp||0)+500}await this.ui.draw();await this.say('谷の竜たちがほえた')}
  if(c.id==='nejikagi'||c.id==='iroawase'){const ok=c.id==='nejikagi'?h=>h.c.f==='おもちゃ':h=>this.mons(p).some(m=>m.face&&m.c.a===h.c.a),o=p.deck.filter((h,i,l)=>h.c.t==='モンスター'&&!h.c.s&&!h.c.ex&&ok(h)&&l.findIndex(y=>y.c.id===h.c.id)===i),x=await this.pick(p,'手札に加えるモンスター',o,()=>this.ai.best(this,p,o));p.deck.splice(p.deck.indexOf(x),1);p.hand.push(x);this.shuffle(p.deck);await this.say(`${x.c.name}を手札に加えた`);
   if(c.id==='iroawase'){await this.ui.draw();const y=await this.pick(p,'デッキの下に戻すカードを選ぶ',[...p.hand],()=>{const l=p.hand.filter(z=>z!==x);return l.length?p.hand.indexOf(l.reduce((a,b)=>this.ai.val(b)<this.ai.val(a)?b:a)):0});p.hand.splice(p.hand.indexOf(y),1);p.deck.push(y)}}
  if(c.id==='sawagi')await this.call0(p,()=>true,2);
  if(c.id==='katazuke'){const o=this.mons(p).filter(m=>m.face&&m.c.f==='おもちゃ'&&!m.c.ex),x=await this.pick(p,'手札に戻す自分の『おもちゃ』',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)<this.atk(a)?b:a)));await this.toHand(p,x);await this.tide(p)}
  if(c.id==='okuri'){this.draw(p,2);this.draw(f);await this.say('おくり物がとどいた')}
  if(c.id==='hoshifuru')await this.feed(p,()=>true,2);
  if(c.id==='tobira'&&p.deck.length)this.draw(p);
  if(c.id==='ryuuseigun')for(const m of this.mons(f).filter(m=>m.face&&m.pos==='atk')){await this.guard(m);m.gup-=1000;m.gtmp=(m.gtmp||0)-1000}
  if(c.id==='hoshikagi'){const o=p.deck.filter((h,i,l)=>h.c.f==='星'&&h.c.t==='モンスター'&&!h.c.s&&l.findIndex(y=>y.c.id===h.c.id)===i),x=await this.pick(p,'手札に加える『星』',o,()=>{const k=o.findIndex(h=>h.c.id===(this.mons(p).some(m=>m.face&&!m.c.s&&!m.c.ex)?'futago':'hoshiko'));return k<0?this.ai.best(this,p,o):k});p.deck.splice(p.deck.indexOf(x),1);p.hand.push(x);this.shuffle(p.deck);await this.say(`${x.c.name}を手札に加えた`)}
  if(c.id==='negai'){this.draw(p,2);p.nodir=true;await this.say(`${this.name(p)}は2枚ドローした`)}
  if(c.id==='hoshimichi'){await this.damage(p,2000);await this.raise2(p)}
  if(c.id==='namida'){const o=this.mons(p).filter(m=>m.face&&m.c.ak&&m.un?.length),m=await this.pick(p,'下のカードをはがすモンスター',o,()=>o.indexOf(o.reduce((a,b)=>b.un.length>a.un.length?b:a))),n=await this.strip(p,m,2);this.draw(p,Math.min(n,p.deck.length));await this.say(`${this.name(p)}は${n}枚ドローした`)}
  if(c.id==='kuzure'){const o=p.back.filter(b=>b&&b.face&&b!==card),x=await this.pick(p,'墓地へ送る自分のカード',o.map(b=>({no:b.c.name,b})),()=>Math.max(0,o.findIndex(b=>b.c.k!=='装備')));p.back[p.back.indexOf(x.b)]=null;p.grave.push({c:x.b.c,u:x.b.u});await this.ui.draw();const l=this.mons(f);await this.destroy(await this.pick(p,'破壊する相手のモンスター',l,()=>strong(l)))}
  if(c.id==='okuribi'){const n=this.under(p,4);await this.damage(f,400*n)}
  if(c.id==='dango'){await this.heal(p,1000);if(p.hand.length){const x=await this.pick(p,'デッキの下に戻す手札',[...p.hand],()=>this.ai.worst(this,p));p.hand.splice(p.hand.indexOf(x),1);p.deck.push(x);this.draw(p);await this.say(`${this.name(p)}は1枚ドローした`)}}
  if(c.id==='yomigaeri')await this.regain(p,c=>'光闇'.includes(c.a));
  if(c.id==='hakaarashi'){const o=this.dead(f),x=await this.pick(p,'もらうモンスター',o,()=>this.ai.best(this,p,o));f.grave.splice(f.grave.indexOf(x),1);p.hand.push(x);await this.say(`${x.c.name}を手札に加えた`);await this.heal(f,500)}
  if(c.id==='kagami'){const o=this.mons(p).filter(m=>m.face),z=Math.max(0,...this.mons(f).filter(m=>m.face).map(m=>this.atk(m))),x=await this.pick(p,'鏡にうつすモンスター',o,()=>{const l=o.filter(m=>this.canAttack(p,m)),q=l.length?l:o;return o.indexOf(q.reduce((a,b)=>this.atk(b)<this.atk(a)?b:a))});if(x){x.up+=z-this.atk(x);await this.ui.draw();await this.say(`${x.c.name}の攻撃力は、鏡にうつって${z}になった`)}}
  if(c.id==='matsuri')for(const m of this.mons(p).filter(m=>m.face&&['おばけ','骨'].includes(m.c.f))){m.up+=600;m.tmp=(m.tmp||0)+600}
  if(['numa','gyouretsu','haguruma'].includes(c.id)&&p.deck.length)this.draw(p);
  if(c.id==='sekkei')await this.dig(p,6,c=>c.t==='モンスター'&&!!c.f&&!c.ex,'手札に加えるモンスター');
  if(c.id==='kane')await this.back0(p,c=>!!c.f,2);
  if(c.id==='zenmai'){const o=this.mons(p).filter(m=>m.face&&m.c.f==='からくり'&&!m.extra),x=await this.pick(p,'もう1度攻撃するモンスター',o,()=>aim&&o.includes(aim)?o.indexOf(aim):strong(o));x.extra=true;await this.say(`${x.c.name}はもう1度攻撃できる`)}
  if(c.id==='hashira')await this.breakBack(p,1);
  if(c.id==='kaishu'){for(let k=0;k<3;k++){const o=p.grave.filter(g=>g.c.t==='モンスター'&&!g.c.ex),x=await this.pick(p,`デッキの下に戻すモンスター(あと${3-k}体)`,o,()=>this.ai.worst(this,{hand:o}));p.grave.splice(p.grave.indexOf(x),1);p.deck.push(x)}this.draw(p,2);await this.say(`${this.name(p)}は2枚ドローした`)}
  if(c.id==='gourei')for(const m of this.mons(p).filter(m=>m.face)){m.up+=500;m.tmp=(m.tmp||0)+500}
  if(c.id==='yoake'){const o=this.mons(f).filter(m=>m.face&&m.pos==='atk'),x=await this.pick(p,'破壊する相手のモンスター',o,()=>strong(o));await this.destroy(x);if(p.deck.length)this.draw(p)}
  if(c.id==='hikishio'){const o=this.mons(p).filter(m=>m.face),x=await this.pick(p,'手札に戻す自分のモンスター',o,()=>{const i=o.findIndex(y=>['tobi','kani','kingyo','ika'].includes(y.c.id));return i<0?o.indexOf(o.reduce((a,b)=>this.atk(b)<this.atk(a)?b:a)):i});await this.toHand(p,x);if(p.deck.length)this.draw(p);await this.again(p)}
  if(c.id==='takanami'){await this.tide(p);if(p.deck.length&&f.hand.length>p.hand.length+1)this.draw(p)}
  if(c.id==='oouzu')for(const q of[f,p])for(const m of this.mons(q).filter(m=>m.face&&m.pos==='atk'))await this.toHand(q,m);
  if(c.id==='michishio')this.draw(p,f.gone===this.turn?2:1);
  if(c.id==='takara')this.draw(p,2);
  if(c.id==='koorizuke'){const o=this.mons(f).filter(m=>m.face),x=await this.pick(p,'こおらせるモンスター',o,()=>strong(o));x.lock=x.ice=this.turn+1;this.draw(p);await this.say(`${x.c.name}はこおりついた`)}
  if(c.id==='dokugiri')await this.poisonAll(f,this.mons(f));
  if(c.id==='dokubaku'){const o=this.sick(f);for(const m of o)await this.destroy(m);await this.damage(f,500*o.length)}
  if(c.id==='gedoku'){for(const m of this.sick(p)){m.poison=false;m.up+=m.pz||0;m.gup+=m.pz||0;m.pz=0}await this.ui.draw();await this.heal(p,800)}
  if(c.id==='dokumi')this.draw(p,Math.min(2,this.sick().length));
  if(c.id==='mebuki'){await this.damage(p,500);const o=p.hand.filter(h=>h.c.t==='モンスター'&&!h.c.s),x=await this.pick(p,'場に出すモンスター',o,()=>this.ai.best(this,p,o));p.hand.splice(p.hand.indexOf(x),1);this.drop(p,x.c,{pos:'def'});await this.ui.draw();if('風地'.includes(x.c.a)&&p.deck.length)this.draw(p);await this.flush()}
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
  if(c.id==='rakuseki'){await this.breakBack(p,1);if(f.deck.length)this.draw(f)}
  if(c.id==='tegami'&&f.hand.length){const x=await this.pick(p,'相手の手札。デッキの上に戻す1枚',[...f.hand],()=>this.ai.best(this,f,f.hand));f.hand.splice(f.hand.indexOf(x),1);f.deck.unshift(x);await this.say('手札を1枚、デッキの上に戻した')}
  if(c.id==='hinoame'){const l=[];for(const q of this.P)if(q===p||this.loose(q).length)q.back.forEach((b,i)=>{if(b){q.back[i]=null;q.grave.push({c:b.c,u:b.u});if(q!==p)l.push([q,b.c])}});p.stop=true;await this.say('魔法・罠カードがすべて破壊された');for(const[q,c]of l)await this.blown(q,c)}
  if(c.id==='hyakki'){const k=this.mons(p).length<this.mons(f).length?3:2;for(let i=0;i<k;i++)this.put(p,this.C.find(c=>c.id==='kooni'),{pos:'def',fresh:this.turn});await this.say('ちびあわが集まった')}
  if(c.id==='hana')await this.dig(p,6,c=>c.t==='モンスター'&&c.s===0,'手札に加えるモンスター');
  if(c.id==='mayoi'){const o=this.mons(f).filter(m=>m.face&&!m.c.god),x=await this.pick(p,'コントロールを得るモンスター',o,()=>strong(o));f.mon[f.mon.indexOf(x)]=null;p.mon[this.near(p.mon)]=x;x.back??=f.i;x.backAt=this.turn;x.pos='atk';x.attacks=0;x.extra=false;p.nodir=true;await this.say(`${x.c.name}のコントロールが${this.name(p)}に移った`)}
  if(c.id==='tenchi'){for(const m of [...this.mons(p),...this.mons(f)].filter(m=>m.face&&this.atk(m)<=1700))await this.destroy(m)}
  if(c.id==='hako'){await this.damage(p,600);const a=p.deck.splice(0,3);const x=await this.pick(p,'手札に加える1枚',a,()=>this.ai.best(this,p,a));p.hand.push(x);for(const y of a)if(y!==x)this.bury(p,y)}
  if(c.id==='shima'){const o=p.grave.filter(g=>g.c.t==='モンスター'&&g.c.s===0),x=await this.pick(p,'場に出すモンスター',o,()=>o.indexOf(o.reduce((a,b)=>b.c.p>a.c.p?b:a)));p.grave.splice(p.grave.indexOf(x),1);const m=this.drop(p,x.c,{gr:1,until:this.turn+2});await this.say(`${m.c.name}が戻ってきた`);await this.flush()}
  if(c.id==='oonami'){const o=[...this.mons(p),...this.mons(f)];for(const m of o)await this.destroy(m);}
  if(c.id==='sabaki'){const lo=p.lp<f.lp;for(let k=0;k<(lo?2:1);k++){const o=this.mons(f).filter(m=>m.face);if(o.length)await this.destroy(o[strong(o)])}if(!lo)p.nodir=true;else if(!this.mons(p).length&&p.deck.length)this.draw(p)}
  if(c.id==='mezame'){const a=p.deck.some(h=>h.c.id==='kuma')?p.deck:p.grave,x=a.splice(a.findIndex(h=>h.c.id==='kuma'),1)[0];if(a===p.deck)this.shuffle(p.deck);this.put(p,x.c,{lock:this.turn});await this.ui.draw();await this.say('溶岩トカゲが目をさました')}
  const mine=()=>this.mons(p).filter(m=>m.face),hit=o=>aim&&o.includes(aim)?o.indexOf(aim):strong(o);
  if(c.k==='装備'){const o=mine().filter(m=>(c.id!=='okan'||!m.c.tx)&&(c.id!=='tsume'||m.c.a==='火')&&(!/』に装備/.test(c.tx)||c.tx.includes(`『${m.c.f}』に装備`))),x=await this.pick(p,'装備するモンスター',o,()=>{const k=c.id==='tsume'?o.findIndex(m=>m.c.id==='kuma'):-1;return k<0?strong(o):k});card.eq=x.u;await this.say(`${x.c.name}に${c.name}を装備した`);if(c.id==='dokujin')await this.sting(p)}
  if(c.id==='ho'){const o=mine(),x=await this.pick(p,'攻撃力を上げるモンスター',o,()=>hit(o));x.up+=700;x.tmp=(x.tmp||0)+700;await this.say(`${x.c.name}の攻撃力が700アップした`)}
  if(c.id==='machibuse'){const o=this.mons(p).filter(m=>m.face&&m.c.f==='牙'),x=await this.pick(p,'攻撃力を上げる『牙』',o,()=>hit(o));x.up+=700;x.tmp=(x.tmp||0)+700;await this.say(`${x.c.name}の攻撃力が700アップした`)}
  if(c.id==='daigassho'){const n=200*this.zoku(p,1).size,o=mine(),x=await this.pick(p,'攻撃力を上げるモンスター',o,()=>hit(o));x.up+=n;x.tmp=(x.tmp||0)+n;await this.say(`${x.c.name}の攻撃力が${n}アップした`)}
  if(c.id==='kakera'){const o=mine(),x=await this.pick(p,'攻撃力を上げるモンスター',o,()=>{const k=o.filter(m=>m.c.kh&&m.pos==='atk');return k.length?o.indexOf(k[0]):hit(o)}),n=x.c.kh?900:400;x.up+=n;x.tmp=(x.tmp||0)+n;await this.say(`${x.c.name}の攻撃力が${n}アップした`)}
  if(c.id==='gokko'){const o=mine(),x=await this.pick(p,'攻撃力を上げるモンスター',o,()=>hit(o)),n=x.c.f==='おもちゃ'?900:500;x.up+=n;x.tmp=(x.tmp||0)+n;await this.say(`${x.c.name}の攻撃力が${n}アップした`)}
  if(c.id==='michi'){const o=mine(),x=await this.pick(p,'手札に戻すモンスター',o,()=>hit(o));this.leave(p,x);this.home(x);await this.heal(p,500)}
  if(this.up(p,'majo'))await this.damage(f,400*this.mons(p).filter(m=>m.face&&m.c.id==='majo').length)}
 canSet(p,h){return (h.c.t==='罠'||h.c.k==='速攻')&&p.back.includes(null)}
 free(p,at){return this.near(p.back,at)}
 async set(p,h,at){p.hand.splice(p.hand.indexOf(h),1);p.back[this.free(p,at)]={c:h.c,u:h.u,set:this.turn};await this.say(`${this.name(p)}はカードをセットした`)}
 canBack(p,b){return b.c.k==='速攻'&&!b.face&&b.set<this.turn&&this.canMagic(p,b.c)}
 canTurn(p,m){return(m.born<this.turn||!!m.c.sou&&m.face)&&!m.moved&&!m.attacks&&m.lock<this.turn}
 async flip(p,m){if(!m.face){await this.ui.reveal?.(m,'atk');m.face=true;m.pos='atk';m.moved=true;await this.ui.draw();await this.onFlip(m)}else m.pos=m.pos==='atk'?'def':'atk';m.moved=true;await this.ui.draw();if(m.c.sou&&this.ctrl(m)===p)await this.kawaru(p,m)}
 // 相手にモンスターがいても直接攻撃できるか(毒針蜂)
 sneak(p,m){const o=this.mons(this.foe(p));return !p.nodir&&((m.fly===this.turn&&o.length>0)||(m.c.id==='kageboshi'&&o.length>0)||(m.c.id==='hachi'&&this.sick(this.foe(p)).length>0)||(o.length>0&&o.every(x=>x.pos==='def')&&(['guren','washi','suiran'].includes(m.c.id)||this.eq(m).some(b=>b.c.id==='kazakiri'))))}
 canAttack(p,m){return !(this.up(this.foe(p),'makunotaki')&&this.mons(p).some(x=>x.face&&this.atk(x)<this.atk(m)))&&!(p.nodir&&!this.targets(p).length)&&this.turn>1&&!p.stop&&!p.main2&&!(m.poison&&this.up(this.foe(p),'hydra'))&&!(m.born===this.turn&&this.up(this.foe(p),'hyosho'))&&m.face&&m.pos==='atk'&&m.lock<this.turn&&!(this.atk(m)<=1500&&this.up(this.foe(p),'nyudou'))&&m.attacks<1+Number(m.extra||0)&&!(m.c.id==='uminoou'&&m.attacks&&!this.targets(p).length)}
 targets(p){const f=this.foe(p),o=this.mons(f),t=o.filter(m=>m.face&&(m.c.id==='banpei'||m.c.id==='suzunari'));return t.length?t:o}
 async attack(p,m,t){this.atkr=m;const f=this.foe(p),lp=f.lp;try{await this.battle(p,m,t);if(m.c.id==='fukafugu'&&f.lp<lp&&this.ctrl(m)===p)await this.regain(p,c=>c.f==='底なし'&&!c.s);if(m.c.id==='akakomori'&&f.lp<lp)await this.by('akakomori').heal(p,1000)}finally{this.atkr=null}}
 async battle(p,m,t){const f=this.foe(p);m.attacks++;p.fought=true;await this.ui.fight(m,t,1-p.i);
  if(m.c.id==='hoshikenshi')await this.chikara(p);if(m.c.id==='hajimari')await this.zenbu(p,m.c);if(t&&t.c.id==='hanamakuri'&&this.ctrl(t))await this.chikara(f);
  if(this.up(f,'suishojuou')&&(f.did??={}).suishojuou!==this.turn&&this.shi(f).length){f.did.suishojuou=this.turn;await this.chikara(f)}
  if(this.winner!==null||!this.ctrl(m)||t&&!this.ctrl(t))return;if(m.pos!=='atk'){await this.say(`${m.c.name}は守りにまわって、攻撃は止まった`);return}
  if(this.mons(p).length>=3&&!m.c.god&&!this.rooted(m)&&await this.trap(f,'nami',`${m.c.name}が攻撃してきました。罠カードを発動しますか?`)){this.leave(p,m);this.home(m,'under');p.stop=true;await this.say('攻撃はすべて止まった');return}
  if(f.back.some(b=>b&&b.c.id==='mihari')&&this.mons(f).some(x=>x.pos==='def')&&await this.trap(f,'mihari',`${m.c.name}が攻撃してきました。罠カードを発動しますか?`)&&f.deck.length)this.draw(f);
  if(await this.trap(f,'enmaku',`${m.c.name}が攻撃してきました。罠カードを発動しますか?`,()=>this.mons(p).filter(x=>x.face&&x.pos==='atk').length>1||this.atk(m)>=1900)){p.stop=true;await this.say('攻撃はすべて止まった');return}
  if(await this.trap(f,'mekura',`${m.c.name}が攻撃してきました。罠カードを発動しますか?`,()=>this.mons(p).filter(x=>x.face&&x.pos==='atk').length>1||this.atk(m)>=1900)){await this.guard(m);await this.say('まぶしくて、攻撃は止まった');return}
  {const pw=()=>this.atk(m)>=1800;if(await this.trap(f,'kanashibari',`${m.c.name}が攻撃してきました。罠カードを発動しますか?`,pw)){const z=m.c.kh||[m.c.a];for(const x of this.mons(p))if(x===m||x.face&&(x.c.kh||[x.c.a]).some(a=>z.includes(a)))x.lock=x.zap=this.turn+2;await this.ui.draw();await this.say(`${z.join('と')}のモンスターは、みんな金しばりにあった`);return}
  if(this.dead(f).length>1&&await this.trap(f,'kirimichi',`${m.c.name}が攻撃してきました。罠カードを発動しますか?`,pw)){this.under(f,2);if(f.deck.length)this.draw(f);await this.say('霧で、攻撃は止まった');return}}
  if(await this.trap(f,'kumo',`${m.c.name}が攻撃してきました。罠カードを発動しますか?`)){await this.poisonAll(p,[m]);await this.say('攻撃は止まった');return}
  const q=`${m.c.name}が攻撃してきました。罠カードを発動しますか?`,pow=()=>this.atk(m)>=1800;
  {const L=()=>this.mons(p).filter(x=>x.face&&x.pos==='atk');if(await this.trap(f,'ooune',q,()=>!t||L().length>1||this.atk(m)>=1800)){{const o=L();if(o.length)await this.toHand(p,o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a))}if(this.ctrl(m)!==p){await this.say('攻撃したモンスターは波にのまれた');return}}}
  if(!t&&f.mon.includes(null)&&f.hand.some(h=>h.c.t==='モンスター'&&!h.c.s)&&await this.trap(f,'hanebashi',q)){const o=f.hand.filter(h=>h.c.t==='モンスター'&&!h.c.s),x=await this.pick(f,'場に出すモンスター',o,()=>this.ai.best(this,f,o));f.hand.splice(f.hand.indexOf(x),1);this.drop(f,x.c);await this.say(`${x.c.name}が飛び出した`);await this.flush();return}
  if(await this.trap(f,'fukikae',q,()=>pow()||!t)){await this.damage(p,this.atk(m)>>1);return}
  if(await this.trap(f,'konoha',q,()=>pow()&&!this.sneak(p,m))){await this.guard(m);if(f.deck.length&&this.mons(f).some(x=>x.face&&'風地'.includes(x.c.a)))this.draw(f);await this.say('攻撃は止まった');return}
  if(f.lp>500&&this.atk(m)>=1800&&!this.rooted(m)&&await this.trap(f,'gyakuryu',q,()=>pow()&&f.lp>900)){await this.damage(f,500);await this.toHand(p,m);await this.say(`${m.c.name}は${m.c.ex?'控え':'手札'}に戻された`);return}
  if(t&&f.mon.includes(null)&&f.grave.some(g=>['骨','おばけ'].includes(g.c.f)&&g.c.s===0&&!g.c.ex)&&await this.trap(f,'men',q,()=>t.face&&(t.pos==='atk'?this.atk(m)>this.atk(t):this.atk(m)>this.def(t))&&(t.pos==='atk'||this.atk(m)>=1500))){const b=new Set(this.mons(f));await this.back0(f,c=>['骨','おばけ'].includes(c.f));const z=this.mons(f).find(x=>!b.has(x));if(z){t=z;await this.ui.draw();await this.say(`${z.c.name}が攻撃を引き受けた`)}}
  if(this.mons(f).length&&await this.trap(f,'jigokuana',q,()=>pow()||!!t&&t.face&&this.atk(m)>=(t.pos==='atk'?this.atk(t):this.def(t)))){const v=300*this.mons(f).length;m.up-=v;await this.ui.draw();await this.say(`${m.c.name}は大穴に足をとられて、攻撃力-${v}`)}
  if(this.mons(f).some(x=>x.c.id==='chibiakuma')&&await this.trap(f,'migawarichibi',q,pow)){const x=t?.c.id==='chibiakuma'?t:this.mons(f).find(x=>x.c.id==='chibiakuma');await this.destroy(x);await this.by('chibiakuma').damage(p,500);await this.say('ちび悪魔が身がわりになって、攻撃は止まった');return}
  if(await this.trap(f,'kamihangeki',q,()=>this.atk(m)>=2500||f.lp<=2500&&!t||!!t&&pow()&&t.face&&this.atk(m)>=(t.pos==='atk'?this.atk(t):this.def(t)))){if(this.atk(m)>=2500&&f.deck.length)this.draw(f,Math.min(2,f.deck.length));await this.ui.draw();await this.say('神への反げき! 攻撃は止まった');return}
  if(await this.trap(f,'monkusari',q,pow)){m.lock=Math.max(m.lock,this.turn+2);await this.say(`${m.c.name}は、くさりにつながれて動けない`);return}
  if(await this.trap(f,'kudaketamon',q,pow)){await this.say('門がくだけて、攻撃は止まった');return}
  if(await this.trap(f,'warepearl',q,()=>t?t.face&&this.atk(m)>=(t.pos==='atk'?this.atk(t):this.def(t))&&this.atk(m)-600<(t.pos==='atk'?this.atk(t):this.def(t)):pow())){m.up-=600;await this.ui.draw();await this.say(`真珠がはじけて、${m.c.name}の攻撃力-600`)}
  if(this.shi(f).length&&await this.trap(f,'hoerusekizou',q,pow)){await this.say('石像がほえて、攻撃は止まった');await this.chikara(f);return}
  if(await this.trap(f,'nemurukaseki',q,pow)){await this.say('化石の山に、攻撃がはじかれた');return}
  if(await this.trap(f,'kasekitate',q,()=>pow()||this.shi(f).some(h=>h.c.a===m.c.a)&&this.atk(m)>=1500)){await this.say('化石の盾が、攻撃を止めた');if((m.c.kh||[m.c.a]).some(a=>this.shi(f).some(h=>h.c.a===a)))await this.destroy(m);return}
  if(await this.trap(f,'obakeyashiki',q,pow)){await this.say('おばけにおどろいて、攻撃は止まった');await this.irekae([m]);return}
  if(await this.trap(f,'fusen24',q,pow)){await this.say('風船がふくらんで、攻撃は止まった');return}
  if(f.mon.includes(null)&&f.hand.some(h=>h.c.f==='遊園地'&&h.c.t==='モンスター'&&!h.c.s)&&await this.trap(f,'kaitenki',q,pow)){await this.say('木馬がとび出して、攻撃は止まった');await this.denai(f,'木馬にのって、');return}
  {const o=this.mons(p).filter(x=>x!==m&&x.face);if(o.length&&await this.trap(f,'gocart',q,()=>this.atk(m)>=1500)){const x=await this.pick(f,'ぶつける相手',o,()=>o.indexOf(o.reduce((a,b)=>{const w=x=>Math.min(this.atk(x),this.atk(m))+(this.atk(x)===this.atk(m)?3000:0);return w(b)>w(a)?b:a}))),a=this.atk(m),b=this.atk(x);await this.ui.clash?.(m,x,a,b);await this.say('ゴーカートどうしが、ドカーンとぶつかった');if(a>b)await this.lose(x,m);else if(a<b)await this.lose(m,x);else await this.lose(m,x,true);return}}
  if(t&&t.face){const[a,b]=this.duel(m,t);if(await this.trap(f,'sakasamaketchaku',q,()=>a>b)){this.saka=1;await this.say('世界がさかさまになった。小さい方が勝つ')}}
  {const n=this.mons(f).filter(x=>x.face&&x.c.f==='底なし').length;if(await this.trap(f,'uotate',q,pow)){await this.say('魚のむれにはばまれて、攻撃は止まった');await this.back0(f,c=>c.f==='底なし');return}
  if(await this.trap(f,'shizumifune',q,pow)){await this.say('船にぶつかって、攻撃は止まった');return}
  if(n>1&&await this.trap(f,'funenohaka',q,pow)){await this.say(`${m.c.name}は、船の墓場へしずんでいった`);await this.destroy(m);return}
  if(n&&await this.trap(f,'hikizuri',q,()=>{const w=t?(t.pos==='atk'?this.atk(t):this.def(t)):0;return t?t.face&&this.atk(m)>=w&&this.atk(m)-400*n<w:n>1&&pow()})){m.up-=400*n;await this.ui.draw();await this.say(`引きずりこまれて、${m.c.name}の攻撃力-${400*n}`)}}
  if(await this.trap(f,'ashimotone',q,pow)){await this.say('足に根がからまって、攻撃は止まった');await this.nagasu(f,1,c=>c.f==='根の国',3);return}
  if(await this.trap(f,'mushinosu',q,pow)){await this.say('虫がわっと出てきて、攻撃は止まった');return}
  {const n=100*this.ne(f);if(n&&await this.trap(f,'nemurikafun',q,()=>t?t.face&&this.atk(m)>=(t.pos==='atk'?this.atk(t):this.def(t))&&this.atk(m)-n<(t.pos==='atk'?this.atk(t):this.def(t)):n>=600&&pow())){m.up-=n;await this.ui.draw();await this.say(`花粉でねむくなって、${m.c.name}の攻撃力-${n}`)}}
  if(this.ne(f)>2&&await this.trap(f,'morinoikari',q,pow)){for(let i=0;i<3;i++){const o=f.grave.filter((h,k,l)=>h.c.f==='根の国'&&h.c.t==='モンスター'&&!h.c.ex&&l.findIndex(y=>y.c.id===h.c.id)===k);if(!o.length)break;const x=await this.pick(f,`デッキにもどすモンスター(${i+1}/3)`,o,()=>this.ai.best(this,f,o));f.grave.splice(f.grave.indexOf(x),1);f.deck.push(x)}this.shuffle(f.deck);await this.ui.draw();await this.say('森ぜんたいが、相手におそいかかった');await this.destroy(m);return}
  if(await this.trap(f,'oouzuana',q,pow)){await this.guard(m);await this.say(`${m.c.name}は大うずにのまれて、守備表示になった`);return}
  if(await this.trap(f,'takosumi',q,()=>pow()||!!p.gate)){await this.say('タコのスミで、攻撃は止まった');if(p.gate)await this.tick(p,-1);return}
  if(t&&t.face&&t.c.sou&&await this.trap(f,'tojirukai',q,()=>this.atk(m)>=(t.pos==='atk'?this.atk(t):this.def(t)))){await this.guard(t);t.gup+=800;await this.ui.draw();await this.say(`大貝がとじて、${t.c.name}の守備力+800`)}
  if(await this.trap(f,'tokibakudan',q,()=>t?t.face&&this.atk(m)>=(t.pos==='atk'?this.atk(t):this.def(t))&&this.atk(m)-700<(t.pos==='atk'?this.atk(t):this.def(t)):pow())){m.up-=700;await this.ui.draw();await this.say(`時計ばくだんがはじけて、${m.c.name}の攻撃力-700`)}
  if(await this.trap(f,'tomattatokei',q,()=>pow()||!!f.gate)){await this.say('時がとまって、攻撃も止まった');await this.tick(f);return}
  if(await this.trap(f,'tokisakeme',q,()=>pow()||!f.gate&&f.hand.some(h=>h.c.koku))){await this.say('時のさけめに、攻撃がすいこまれた');await this.layFrom(f,f.hand,'',1);return}
  if(f.deck.length>9&&await this.trap(f,'nadare',q,pow)){const n=f.grave.length;await this.mill(f,3,2);const k=f.grave.slice(n).filter(h=>h.c.f==='氷像').length;if(k){this.by('氷像');m.up-=500*k;await this.ui.draw();await this.say(`${m.c.name}はなだれにのまれて、攻撃力-${500*k}`)}}
  if(await this.trap(f,'migawari18',q,pow)){await this.say('氷がかわりにくだけて、攻撃は止まった');await this.nagasu(f,1,c=>c.f==='氷像',2);return}
  if(await this.trap(f,'yukidaruma',q,pow)){await this.say('雪だるまが、攻撃を受け止めた');return}
  if(f.lp>1000&&await this.trap(f,'fuyunemuri',q,()=>pow()&&f.lp>1800)){await this.pay(f,1000);await this.say('あたり一面が、冬のねむりについた');await this.freeze(f,5);return}
  if(await this.trap(f,'kanenone',q,pow)){await this.say('真夜中の鐘が鳴って、攻撃は止まった');await this.heal(f,500);return}
  if(f.mon.includes(null)&&f.grave.some(h=>h.c.t==='モンスター'&&h.c.f==='聖堂'&&!h.c.s&&!h.c.ex)&&await this.trap(f,'honekabe',q,pow)){await this.say('骨のかべが、攻撃を受け止めた');await this.back0(f,c=>c.f==='聖堂');return}
  if(f.lp>1000&&await this.trap(f,'inochigake',q,()=>pow()&&f.lp>1800)){await this.pay(f,1000);await this.say('命がけのさばきが下った');await this.destroy(m);return}
  if(await this.trap(f,'shizumutourou',q,pow)){await this.say('しずんだ灯ろうが光って、攻撃は止まった');return}
  if(await this.trap(f,'kawagiri',q,pow)){await this.say('川ぎりで、攻撃は止まった');await this.mill(f,2);return}
  if(f.grave.filter(h=>h.c.t==='モンスター').length>4&&await this.trap(f,'kishinote',q,pow)){await this.say('岸からのびた手が、相手をつかんだ');await this.destroy(m);return}
  if(await this.trap(f,'kyakusekiana',q,pow)){await this.say('客席がくずれて、攻撃は止まった');return}
  if(await this.trap(f,'ukenagashi',q,()=>pow()||this.mons(f).some(x=>x.face&&x.c.fn<3))){await this.say('ひらりと受け流した');await this.raise1(f);return}
  if(!t&&await this.trap(f,'gyakuten15',q)){await this.say('攻撃は止まった');if(await this.coins(f,1)&&f.deck.length){this.draw(f);await this.ui.draw()}return}
  if(await this.trap(f,'takarawana',q,pow)){await this.say('宝箱にびっくりして、攻撃は止まった');return}
  if(!t&&f.mon.includes(null)&&f.grave.some(g=>g.c.f==='迷宮'&&g.c.t==='モンスター'&&!g.c.s&&!g.c.ex)&&await this.trap(f,'kagamimichi',q)){await this.back0(f,c=>c.f==='迷宮');await this.say('鏡にまよって、攻撃は止まった');return}
  if(await this.trap(f,'otoshiana',q,pow)){if(await this.coins(f,2)>1){await this.say(`${m.c.name}は落とし穴に落ちた`);await this.destroy(m)}else await this.say('攻撃は止まった');return}
  if(await this.trap(f,'hikkuri',q,()=>t?t.face&&this.atk(m)>=(t.pos==='atk'?this.atk(t):this.def(t))&&this.atk(m)-1000<(t.pos==='atk'?this.atk(t):this.def(t)):pow())){const n=await this.coins(f,3);if(n){m.up-=500*n;m.tmp=(m.tmp||0)-500*n;await this.ui.draw();await this.say(`床がひっくり返って、攻撃力は${500*n}ダウン`)}}
  if(await this.trap(f,'ikaku',q,pow)){await this.say('うなり声で、攻撃は止まった');return}
  if(!t&&await this.trap(f,'sabotenana',q)){await this.damage(p,500);await this.say('サボテンの穴に落ちて、攻撃は止まった');return}
  if(t&&t.face&&t.pos==='atk'&&t.c.f==='牙'&&await this.trap(f,'kaeriuchi',q,()=>this.atk(m)>=this.atk(t)&&this.atk(m)<this.atk(t)+800)){t.up+=800;t.tmp=(t.tmp||0)+800;await this.ui.draw();await this.say(`${t.c.name}がかまえて、攻撃力+800`)}
  if(await this.trap(f,'kakuremino',q,pow)){await this.say('落ち葉にかくれて、攻撃は止まった');return}
  if(await this.trap(f,'ibaragaki',q,()=>pow()||!t)){m.up-=500;await this.ui.draw();await this.say('いばらにつかまって、攻撃は止まった');return}
  if(!t&&await this.trap(f,'nenrin',q)){await this.heal(f,300*this.zoku(f,2).size);await this.say('年輪が、攻撃を受け止めた');return}
  {const n=200*this.zoku(f).size;if(n&&await this.trap(f,'hanafubuki',q,()=>t?t.face&&this.atk(m)>=(t.pos==='atk'?this.atk(t):this.def(t))&&this.atk(m)-n<(t.pos==='atk'?this.atk(t):this.def(t)):pow())){m.up-=n;await this.ui.draw();await this.say(`花ふぶきで、${m.c.name}の攻撃力は${n}ダウン`)}}
  if(await this.trap(f,'gakuya',q,pow)){await this.say('びっくりして、攻撃は止まった');return}
  if(await this.trap(f,'maku',q,()=>pow()||!t)){f.maku=this.turn+1;await this.say('幕がおりて、攻撃は止まった');return}
  if(this.mons(p).length>=this.mons(f).length+2&&await this.trap(f,'heimaku',q)){p.stop=true;if(f.deck.length)this.draw(f);await this.say('閉幕のベルで、攻撃は終わった');return}
  if(await this.trap(f,'fukyouwa',q,()=>t?t.face&&this.atk(m)>=(t.pos==='atk'?this.atk(t):this.def(t))&&this.atk(m)-800<(t.pos==='atk'?this.atk(t):this.def(t)):pow())){for(const x of this.mons(p).filter(x=>x.face&&x.pos==='atk')){x.up-=800;x.tmp=(x.tmp||0)-800}await this.ui.draw();await this.say('ひどい音で、相手は力がぬけた')}
  if(await this.trap(f,'hibikabe',q,pow)){m.up-=700;await this.ui.draw();await this.say(`${m.c.name}は音の壁にはね返された`);return}
  if(await this.trap(f,'haneoto',q,pow)){await this.damage(p,400*this.zoku(f,1).size);await this.say('攻撃は止まった');return}
  if(await this.trap(f,'mabushii',q,()=>pow()||this.mons(p).filter(x=>x.pos==='atk').length>1)){const l=this.mons(p).filter(x=>x.pos==='atk');for(const x of l)await this.guard(x);await this.say('まぶしくて、みんな身を守った');await this.damage(p,300*l.length);return}
  if(await this.trap(f,'hiraishin',q,pow)){await this.guard(m);m.lock=m.zap=this.turn+2;await this.say(`${m.c.name}は雷でしびれた`);return}
  if(!this.rooted(m)&&await this.trap(f,'tsuribashi',q,pow)){const o=this.mons(f).filter(x=>x.face&&!this.rooted(x)&&!x.c.god);if(o.length){const l=[...o,{no:'戻さない'}],x=await this.pick(f,'いっしょに手札に戻すモンスター',l,()=>{const g=o.filter(x=>!x.c.s&&!x.c.ex&&o.length>1&&(x.up<0||/^場に出た時/.test(x.c.tx)));return g.length?l.indexOf(g[0]):o.length});if(x&&!x.no)await this.toHand(f,x)}await this.toHand(p,m);await this.say(`${m.c.name}は${m.c.ex?'控え':'手札'}に戻された`);return}
  if(f.mon.includes(null)&&f.grave.some(g=>g.c.f==='谷の竜'&&!g.c.s&&!g.c.ex)&&await this.trap(f,'takimamori',q,()=>!t||pow())){await this.back0(f,c=>c.f==='谷の竜');await this.say('攻撃は止まった');return}
  if(await this.trap(f,'punch',q,()=>this.atk(m)>=1600)){m.up-=500;await this.say(`攻撃は止まった。${m.c.name}は弱った`);return}
  if(!t&&f.mon.includes(null)&&f.deck.some(h=>h.c.f==='おもちゃ'&&h.c.t==='モンスター'&&!h.c.s)&&await this.trap(f,'ehon',q)){await this.call0(f);return}
  {const o=this.mons(p).filter(x=>x!==m&&x.face),st=x=>x.pos==='atk'?this.atk(x):this.def(x);if(o.length&&await this.trap(f,'ayatsuri',q,()=>o.some(x=>st(x)<=this.atk(m)||x.pos==='atk'))){const a=this.atk(m),k=x=>st(x)<a?this.atk(x):x.pos==='atk'?a:-1,x=await this.pick(f,'攻撃を向ける相手のモンスター',o,()=>o.indexOf(o.reduce((c,b)=>k(b)>k(c)?b:c))),b=st(x);await this.ui.clash?.(m,x,a,b);await this.say(`${m.c.name}は${x.c.name}を攻撃した`);if(a>=b&&(a>b||x.pos==='atk'))await this.destroy(x);if(a<=b&&x.pos==='atk'&&this.ctrl(m))await this.destroy(m);return}}
  if(await this.trap(f,'bidama',q,()=>t?t.face&&this.atk(m)>=(t.pos==='atk'?this.atk(t):this.def(t))&&this.atk(m)-700<(t.pos==='atk'?this.atk(t):this.def(t)):pow())){for(const x of this.mons(p).filter(x=>x.face&&x.pos==='atk')){x.up-=700;x.tmp=(x.tmp||0)-700}await this.ui.draw();await this.say('ビー玉で、相手はすべった')}
  if(this.mons(f).some(x=>x.face&&x.c.ak&&x.un?.length)&&await this.trap(f,'hoshitate',q,pow)){const o=this.mons(f).filter(x=>x.face&&x.c.ak&&x.un?.length),x=await this.pick(f,'下のカードをはがすモンスター',o,()=>o.indexOf(o.reduce((a,b)=>b.un.length>a.un.length?b:a)));await this.strip(f,x,1);await this.destroy(m);return}
  if(!t&&this.pairs(f).length>1&&await this.trap(f,'mezameishi',q)){await this.raise2(f);return}
  if(f.deck.length>1&&await this.trap(f,'hoshiyomi',q,()=>pow()||!t)){const h=f.deck.shift();await this.ui.show(h.c,'めくったカード');if(h.c.t==='モンスター'){f.hand.push(h);await this.say(`${this.name(f)}は${h.c.name}を手札に加えた。攻撃は止まった`);return}f.deck.push(h);await this.say('モンスターではなかった')}
  if(await this.trap(f,'koorinotate',q,pow)){m.lock=m.ice=this.turn+2;await this.say('攻撃は止まった');return}
  if(t&&await this.trap(f,'umigiri',q,()=>t.face?this.atk(m)>(t.pos==='atk'?this.atk(t):this.def(t)):true)){await this.toHand(f,t);if(f.deck.length)this.draw(f);await this.say('攻撃は空ぶりになった');return}
  await this.quick(f,m,t);if(t&&!this.ctrl(t)){await this.say('攻撃は空ぶりになった');return}
  if(await this.trap(f,'tora',`${m.c.name}が攻撃してきました。罠カードを発動しますか?`)){if(this.atk(m)>=2000)await this.destroy(m);else{await this.toHand(p,m);await this.say(`${m.c.name}は手札に戻された`)}return}
  if(await this.trap(f,'fuki',`${m.c.name}が攻撃してきました。罠カードを発動しますか?`)){const n=f.lp<p.lp?2:1;for(let k=0;k<n;k++){const o=this.mons(p).filter(x=>x.face&&x.pos==='atk');if(o.length)await this.destroy(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a))}if(this.ctrl(m)!==p)return}
  // 攻めの毒(自分から攻撃する時)と守りの毒(攻撃された時)は、ぶつかる前に付く
  if(t?.face&&t.c.f==='底なし'&&t.c.id!=='penkishi'){const g=this.nb(t).find(x=>x.c.id==='penkishi');if(g){await this.ui.kabau?.(g,t);t=g;await this.say('盾のペンギン騎士が、かわりに受ける')}}
  if(t?.c.id==='hinouni'&&t.face){m.up-=400;await this.ui.draw();await this.say(`トゲがささって、${m.c.name}の攻撃力-400`)}
  if(t?.c.id==='harimushi'&&t.face){await this.by('harimushi').damage(p,500)}
  if(t){if(!t.face){await this.ui.reveal?.(t);t.face=true;await this.ui.draw();await this.onFlip(t);if(!this.ctrl(t)||!this.ctrl(m)){await this.say('攻撃は空ぶりになった');return}}
   if(this.fang(m))await this.addPoison(t);if(this.ctrl(t)&&this.ctrl(m)&&this.bait(t))await this.addPoison(m);if(!this.ctrl(t)||!this.ctrl(m)){await this.say('攻撃は空ぶりになった');return}}
  if(await this.trap(f,'nedoko',`${m.c.name}が攻撃してきました。罠カードを発動しますか?`)){await this.addPoison(m);if(!this.ctrl(m))return;m.half=true}
  if(t&&m.c.id==='kusaritori'&&t.face){this.by('kusaritori');await this.irekae([t]);if(!this.ctrl(t)||!this.ctrl(m))return}
  const saka=!!t&&(this.rule===1&&m.c.id!=='shihai'&&t.c.id!=='shihai')!==!!this.saka;this.saka=0;
  try{
   let a=this.atk(m)+(m.c.id==='shishi'?(m.half?150:300):0)+(m.half?this.vs(m,t)/2:this.vs(m,t));
   if(!t){await this.ui.clash?.(m,null,a,0);await this.bd(f,a);if(m.c.id==='hiru'&&a>0)await this.by('hiru').heal(p,a);if(['karyudo','kokuyoku'].includes(m.c.id)&&a>0)await this.discard(f);if(m.c.id==='umihebi'&&a>0)await this.by('umihebi').tideBack(p);if(a>0&&f.lp>0&&this.ctrl(m)===p)await this.rise(p,m);return}
   const both=async()=>{if(t.c.id==='kusariringo'&&this.ctrl(m)){m.lock=m.zap=this.turn+2;await this.say(`くさりがからまって、${m.c.name}は次のターン動けない`)}if(t.c.id==='ibara'&&this.ctrl(m)){this.by('ibara');m.up-=300;await this.ui.draw()}for(const[x,y]of[[m,t],[t,m]])if((x.c.id==='unagi'||(x===t&&x.c.id==='hyoheki'))&&this.ctrl(y)){y.lock=y.ice=this.turn+(this.ctrl(y).i===this.active?2:1);await this.say(`${y.c.name}は次のターン動けない`)}};
   if(t.pos==='atk'){let b=this.atk(t)+this.vs(t,m);await this.ui.clash?.(m,t,a,b,saka);if(saka)[a,b]=[b,a];
    if(a>b){await this.lose(t,m);await this.bd(f,a-b);if(m.c.id==='hiru')await this.by('hiru').heal(p,a-b)}
    else if(a<b){await this.lose(m,t);await this.bd(p,b-a)}
    else await this.lose(m,t,true)
   }else{let b=this.def(t);await this.ui.clash?.(m,t,a,b,saka);if(saka)[a,b]=[b,a];
    if(a>b){await this.lose(t,m);if(this.pierce(m))await this.bd(f,a-b)}
    else if(a<b)await this.bd(p,b-a)}
   await both();
  }finally{m.half=false}
  }
 // 戦いで破壊された時(幽霊船・戦乙女)
 // 溶岩の鎧が、まだこのターンの1回を使っていないか
 wall(x){const q=this.ctrl(x);return !!q&&q.wall>=this.turn}
 armor(x){return this.wall(x)||x.c.id==='ishimai'&&!!this.ctrl(x)?.gate||x.guard!==this.turn&&(x.c.id==='sekiyoku'||x.c.id==='taniyaku'||(x.c.id==='haizuri'&&!!this.ctrl(x)&&this.three(this.ctrl(x)))||(x.c.id==='kuma'&&this.eq(x).some(b=>b.c.id==='yoroi')))||x.shield>0}
 // tie=相打ち: 2体の守りを先に決め、守られなかった方を破壊してから、それぞれの「破壊された時」を働かせる
 async lose(x,by,tie){const down=[];for(const[a,b]of tie?[[x,by],[by,x]]:[[x,by]])if(this.armor(a)||a.c.id==='tsunodama'&&a.face&&this.atk(b)>=2000){if(this.wall(a)||a.c.id==='ishimai'||a.c.id==='tsunodama');else if(a.guard!==this.turn&&['sekiyoku','kuma','taniyaku','haizuri'].includes(a.c.id))a.guard=this.turn;else if(!--a.shield&&a.parts)a.parts=a.parts.filter(x=>x!=='tateita'&&x!=='ishimori');await this.say(a.c.id==='kuma'?'溶岩の鎧が溶岩トカゲを守った':`${a.c.name}は破壊されなかった`)}else down.push([a,b,this.ctrl(a)]);
  for(const[a]of down)await this.destroy(a);for(const d of down)if(!this.ctrl(d[0])){await this.fell(...d);const w=this.ctrl(d[1]);if(w&&w!==d[2]){await this.won(w,d[1]);if(this.ctrl(d[1])===w)await this.rise(w,d[1])}}}
 async fell(x,by,p){if(!p)return;
  if(by.c.id==='kuma'&&this.ctrl(by)&&this.ctrl(by)!==p&&this.ctrl(by).deck.length&&this.eq(by).some(b=>b.c.id==='tsume')){this.draw(this.ctrl(by));await this.say('火竜の爪の力で1枚ドローした')}
  if(x.c.id==='happaryu')await this.chikara(p);
  if(this.ctrl(by)!==p&&x.c.t==='モンスター'&&!x.c.tok&&await this.trap(p,'furuiyakusoku',`${x.c.name}が破壊されました。罠カードを発動しますか?`,()=>x.c.a!=='地'||this.mons(this.foe(p)).filter(m=>m.pos==='atk').length>1))for(let i=0;i<3;i++)await this.hanatsu(p,x.c.a,x.c);
  if(x.c.id==='hitotsumeko'&&(p.did??={}).hitotsumeko!==this.turn&&p.mon.includes(null)){const o=p.deck.filter((h,i,l)=>h.c.f==='遊園地'&&h.c.t==='モンスター'&&h.c.p<=1500&&!h.c.ex&&h.c.id!=='hitotsumeko'&&l.findIndex(y=>y.c.id===h.c.id)===i);if(o.length){p.did.hitotsumeko=this.turn;const y=await this.pick(p,'場に出す『遊園地』',o,()=>this.ai.best(this,p,o));p.deck.splice(p.deck.indexOf(y),1);this.shuffle(p.deck);this.drop(p,y.c);await this.ui.draw();await this.say(`${y.c.name}が、むかえに来た`);await this.flush()}}
  if(x.c.id==='chokinbuta'){const n=Math.min(await this.coins(p,2),p.deck.length);if(n){this.draw(p,n);await this.ui.draw();await this.say(`${n}枚ドローした`)}}
  if(x.c.id==='ribbonobake')await this.irekae1(p);
 if(by.c.id==='uminoou'&&this.ctrl(by)&&this.ctrl(by)!==p)by.extra=Number(by.extra||0)+1;if(x.c.id==='kiraigai'&&this.ctrl(by)){by.up-=600;await this.ui.draw();await this.say(`トゲ爆弾がはじけて、${by.c.name}の攻撃力-600`)}if(x.c.id==='obakefugu'&&(p.did??={}).obakefugu!==this.turn&&p.mon.includes(null)){const o=p.deck.filter((h,i,l)=>h.c.f==='底なし'&&h.c.t==='モンスター'&&!h.c.s&&h.c.id!=='obakefugu'&&l.findIndex(y=>y.c.id===h.c.id)===i);if(o.length){p.did.obakefugu=this.turn;const y=await this.pick(p,'場に出す『底なし』',o,()=>this.ai.best(this,p,o));p.deck.splice(p.deck.indexOf(y),1);this.shuffle(p.deck);this.drop(p,y.c);await this.ui.draw();await this.say(`フグの中から、${y.c.name}が出てきた`);await this.flush()}}
 if(this.ctrl(by)&&(by.c.id==='otome'||by.c.id==='shippu'))by.extra=true;
  if(p.grave.some(g=>g.c.id===x.c.id)&&x.owner===p.i&&!x.c.ex&&await this.trap(p,'ochiba',`${x.c.name}が破壊されました。罠カードを発動しますか?`,()=>x.c.s>0||x.c.p>=1500)){p.hand.push(p.grave.splice(p.grave.map(g=>g.c.id).lastIndexOf(x.c.id),1)[0]);if(p.deck.length)this.draw(p)}
  {const n=p.back.filter(b=>b&&b.face&&b.c.id==='gyouretsu').length;if(n)await this.heal(p,500*n)}
  if(this.ctrl(by)&&this.ctrl(by)!==p){if(by.c.id==='hakushaku')await this.heal(this.ctrl(by),800);const n=this.eq(by).filter(b=>b.c.id==='ougama').length;if(n)await this.damage(p,300*n)}
  if(x.c.id==='hitodama'){const o=p.hand.filter(h=>h.c.f==='おばけ'&&h.c.t==='モンスター'&&!h.c.s);if(o.length&&p.mon.includes(null)&&await this.yes(p,'手札から『おばけ』を特殊召喚しますか?',x.c,()=>true)){const y=await this.pick(p,'場に出すモンスター',o,()=>this.ai.best(this,p,o));p.hand.splice(p.hand.indexOf(y),1);this.drop(p,y.c);await this.say(`${y.c.name}があらわれた`);await this.flush()}}
  if(p.mon.includes(null)&&this.dead(p).some(g=>!g.c.s&&g.c.id!==x.c.id)&&await this.trap(p,'tomurai',`${x.c.name}が破壊されました。罠カードを発動しますか?`))await this.back0(p,c=>c.id!==x.c.id);
  if(by.c.id==='raijuu'&&this.ctrl(by)&&this.ctrl(by)!==p)await this.feed(this.ctrl(by),g=>!g.c.s&&!g.c.ex,1);
  if((x.c.ak||x.c.hy)&&this.ctrl(by)&&this.ctrl(by)!==p&&await this.trap(p,'tatari',`${x.c.name}が破壊されました。罠カードを発動しますか?`))await this.destroy(by);
  if(this.ctrl(by)&&this.ctrl(by)!==p){const w=this.ctrl(by);if(x.c.id==='kirinosei'){by.up-=600;await this.ui.draw();await this.say(`${by.c.name}は霧につつまれて弱った`)}if(x.c.id==='raitama'){by.lock=by.zap=Math.max(by.lock,this.turn+(w.i===this.active?2:1));await this.say(`${by.c.name}はしびれて動けない`)}
   if(by.c.id==='hibanasei')await this.damage(p,500);if(by.c.id==='tsumujisei'&&w.deck.length){this.draw(w);await this.ui.draw();await this.putBack(w)}
   if(by.c.id==='gaga'){const l=w.grave.filter(g=>g.c.t==='モンスター'&&g.c.a==='火');if(l.length){const y=await this.pick(w,'下に重ねる火のモンスター',l,()=>l.indexOf(l.reduce((a,b)=>b.c.s||b.c.ex?a:b)));w.grave.splice(w.grave.indexOf(y),1);by.un=[...by.un||[],{c:y.c,u:y.u,o:w.i}];await this.ui.under?.(by,y.c,w.i);await this.ui.draw();await this.say(`${y.c.name}が${by.c.name}の下に重なった`)}}}
  if(this.ctrl(by)!==p&&this.partner(p,x.c.kh||[x.c.a]).length&&await this.trap(p,'nokorine',`${x.c.name}が破壊されました。罠カードを発動しますか?`)){await this.seek(p,this.partner(p,x.c.kh||[x.c.a]));await this.damage(this.foe(p),300)}
  if(x.c.id==='kyohei')await this.by('kyohei').back0(p,c=>c.f==='からくり',2);
  {const o=this.mons(p).filter(m=>m.face&&m!==x);if(x.c.f==='谷の竜'&&o.length&&this.ctrl(by)!==p&&await this.trap(p,'ryuikari',`${x.c.name}が破壊されました。罠カードを発動しますか?`)){const m=await this.pick(p,'竜の力を受けつぐモンスター',o,()=>o.indexOf(o.reduce((a,b)=>this.atk(b)>this.atk(a)?b:a)));m.up+=x.c.p>>1;await this.ui.draw();await this.say(`${x.c.name}のいかりが、${m.c.name}にのりうつった 攻撃力+${x.c.p>>1}`)}}
  if(x.c.f==='楽団'&&p.mon.includes(null)&&p.grave.some(g=>g.c.f==='楽団'&&!g.c.s&&!g.c.ex&&g.c.id!==x.c.id)&&await this.trap(p,'kaomen',`${x.c.name}が破壊されました。罠カードを発動しますか?`))await this.back0(p,c=>c.f==='楽団'&&c.id!==x.c.id);
  if(x.c.f==='森の民'&&p.mon.includes(null)&&p.deck.some(h=>h.c.f==='森の民'&&!h.c.s&&!h.c.ex&&(x.c.kh||[x.c.a]).some(a=>h.c.a===this.opp(a)))&&await this.trap(p,'nenomichi',`${x.c.name}が破壊されました。罠カードを発動しますか?`)){await this.call12(p,c=>(x.c.kh||[x.c.a]).some(a=>c.a===this.opp(a)));await this.flush()}
  if(x.c.f==='牙'&&this.ctrl(by)&&this.ctrl(by)!==p&&await this.trap(p,'katakiuchi',`${x.c.name}が破壊されました。罠カードを発動しますか?`,()=>this.atk(by)>=1800)){by.up-=1000;await this.ui.draw();await this.say(`${by.c.name}は仲間のかたきをうたれて弱った`)}
  if(x.c.sho&&p.mon.includes(null)&&p.grave.some(g=>x.c.sho.includes(g.c.id))&&await this.trap(p,'dappi',`${x.c.name}が破壊されました。罠カードを発動しますか?`)){const g=p.grave.findLast(g=>x.c.sho.includes(g.c.id));p.grave.splice(p.grave.indexOf(g),1);this.put(p,g.c,{pos:'def'});await this.ui.draw();await this.say(`${g.c.name}が、ぬけがらから出てきた`)}
  if(x.c.f==='迷宮'&&this.ctrl(by)&&this.ctrl(by)!==p&&await this.trap(p,'noroi14',`${x.c.name}が破壊されました。罠カードを発動しますか?`,()=>this.atk(by)>=1800)){by.lock=by.zap=this.turn+(this.active===p.i?1:2);await this.ui.draw();await this.say(`${by.c.name}はのろわれて動けない`)}
  if((x.c.sho||x.c.fate)&&this.ctrl(by)!==p&&p.mon.includes(null)&&p.deck.some(h=>h.c.f==='闘士'&&!h.c.s&&!h.c.ex)&&await this.trap(p,'tsuginosenshu',`${x.c.name}が破壊されました。罠カードを発動しますか?`)){await this.call13(p,'闘士');await this.flush()}
  if(x.c.g>0&&await this.trap(p,'kareki',`${x.c.name}が破壊されました。罠カードを発動しますか?`,()=>x.c.g>=1000))await this.heal(p,x.c.g);
  if(x.c.id==='hidokuro')await this.nagasu(p,1);if(x.c.id==='waraidokuro')await this.damage(this.foe(p),500);if(x.c.id==='koorigumo')await this.freeze(p);if(x.c.id==='haretsudama')await this.damage(this.foe(p),500);if(x.c.id==='yoakechou')await this.tick(p);if(x.c.id==='beniawa')await this.chill(p,500,'あわにつつまれて');
  if(x.c.id==='honebane')await this.chibi(p,2);if(x.c.id==='kageouji')await this.regain(p,c=>c.f==='魔界'&&!c.s&&!c.tok);
  if(this.ctrl(by)!==p&&p.mon.includes(null)&&await this.trap(p,'akumakeiyaku',`${x.c.name}が破壊されました。罠カードを発動しますか?`))await this.chibi(p,2);
  if(this.ctrl(by)!==p&&p.deck.length&&await this.trap(p,'otakara20',`${x.c.name}が破壊されました。罠カードを発動しますか?`)){this.draw(p);await this.ui.draw();await this.heal(p,500)}
  if(x.c.f==='時計'&&this.ctrl(by)!==p&&!p.gate&&p.deck.some(h=>h.c.koku)&&await this.trap(p,'asuyakusoku',`${x.c.name}が破壊されました。罠カードを発動しますか?`))await this.layDeck(p);
  if(this.ctrl(by)!==p&&p.mon.includes(null)&&p.grave.some(h=>h.c.t==='モンスター'&&h.c.f==='灯籠'&&!h.c.s&&h.c.id!==x.c.id)&&await this.trap(p,'kaerihi',`${x.c.name}が破壊されました。罠カードを発動しますか?`)){await this.back0(p,c=>c.f==='灯籠'&&c.id!==x.c.id)}
  if(x.c.id==='koganemushi'){await this.call13(p,'迷宮');await this.flush()}
  if(x.c.id==='hachinoko'){await this.call13(p);await this.flush()}
  if(x.c.id==='tokotake'){await this.call12(p,c=>c.a!==x.c.a);await this.flush()}
  if(x.c.id==='ibarabana'&&this.ctrl(by)&&this.ctrl(by)!==p){by.up-=700;await this.ui.draw();await this.say(`${by.c.name}はとげがささって弱った`)}
  if(by.c.id==='takiban'&&this.ctrl(by)&&this.ctrl(by)!==p&&this.ctrl(by).deck.length){this.draw(this.ctrl(by));await this.ui.draw();await this.say('滝の番兵の力で1枚ドローした')}
  if(x.c.id==='cymbal'){await this.call11(p,'闇');await this.flush()}
  if(by.c.id==='kyuuketsu'&&this.ctrl(by)&&this.ctrl(by)!==p)await this.heal(this.ctrl(by),800);
  if(x.c.id==='raikyu')await this.damage(this.foe(p),500);
  if(by.c.id==='shiden'&&this.ctrl(by)&&this.ctrl(by)!==p&&this.ctrl(by).deck.length){this.draw(this.ctrl(by));await this.say('紫電の機翼の力で1枚ドローした')}
  if(this.ctrl(by)!==p&&await this.trap(p,'hibana',`${x.c.name}が破壊されました。罠カードを発動しますか?`,()=>x.c.p>=1000))await this.damage(this.foe(p),x.c.p>>1);
  if(x.c.id==='tamashii'&&this.ctrl(by)&&this.ctrl(by)!==p){await this.toHand(this.ctrl(by),by);await this.say(`${by.c.name}は手札に戻された`)}
  if(x.c.id==='kaeru'&&this.ctrl(by))await this.addPoison(by);
  if(by.c.id==='yokuryu'&&x.poison&&this.ctrl(by)){this.draw(this.ctrl(by));await this.say('沼地の飛竜の力で1枚ドローした')}
  if(this.ctrl(by)&&this.ctrl(by)!==p&&await this.trap(p,'ondoku',`${x.c.name}が破壊されました。罠カードを発動しますか?`)){const z=this.ctrl(by);await this.addPoison(by);await this.damage(z,500)}
  const q=this.ctrl(by);if(q&&q!==p&&!by.c.god&&p.mon.includes(null)&&await this.trap(p,'fune',`${x.c.name}が破壊されました。罠カードを発動しますか?`)){q.mon[q.mon.indexOf(by)]=null;p.mon[this.near(p.mon)]=by;by.back??=q.i;by.backAt=this.turn+(p.i===this.active?2:1);by.moved=true;await this.say(`${by.c.name}のコントロールが${this.name(p)}に移った`)}}
 async begin(p){this.turn++;this.active=p.i;p.summoned=false;p.more=p.calls=p.ren=p.syu=p.kak=p.hyo=p.kyo=p.shin=p.unmei=p.yomi=p.dai=p.toki=0;await this.kare();p.magic=0;p.stop=false;p.nodir=false;p.fought=p.main2=false;for(const q of this.P)q.traps=0;for(const m of this.mons(p)){m.attacks=0;m.moved=false;m.extra=false}
  await this.ui.turn(p.i);
  if(this.rule){this.rule=this.rule%3+1;await this.ui.rule?.(this.rule);await this.ui.draw()}
  // 先攻の最初のターンはドローしない
  if(this.turn>1)this.draw(p);
  const cas=p.back.filter(b=>b&&b.face&&b.c.id==='haijo').length*this.mons(p).filter(m=>m.pos==='def').length;if(cas)await this.by('haijo').heal(p,cas*300);
  const syu=p.back.filter(b=>b&&b.face&&b.c.id==='shukufuku').length*this.mons(p).filter(m=>m.face&&'風地'.includes(m.c.a)).length;if(syu)await this.by('shukufuku').heal(p,syu*300);
  const kou=this.mons(p).filter(m=>m.face&&m.c.id==='kouro').length;if(kou)await this.by('kouro').heal(p,kou*300);if(p.lp<this.foe(p).lp&&p.back.some(b=>b?.face&&b.c.id==='inoribi'))await this.by('inoribi').heal(p,600);
  const buta=this.mons(p).filter(m=>m.face&&m.pos==='def'&&m.c.id==='chokin').length;if(buta)await this.by('chokin').heal(p,buta*400);
  if(p.gate?.c.id==='chibidaiou')await this.chibi(p,1);
  for(const m of this.mons(p))if(m.face&&m.c.id==='meidokushin')await this.by('meidokushin').poisonAll(p,this.mons(this.foe(p)));
  if(p.gate?.c.id==='oumihebi'){await this.say('門のむこうで、大海ヘビがうねる');await this.by('oumihebi').damage(this.foe(p),400)}
  for(const q of[p,this.foe(p)])if(q.gate)await this.tick(q);
  const pw=this.toxin(),po=this.P.flatMap(q=>this.mons(q)).filter(m=>m.poison);if(po.length){for(const m of po){m.up-=pw;m.gup-=pw;m.pz=(m.pz||0)+pw}await this.say('毒が体をむしばむ');await this.wilt(po)}
  for(const m of this.mons(p).filter(m=>m.face&&m.c.id==='sangoryu')){const n=this.nb(m).length;if(n)await this.by('sangoryu').damage(this.foe(p),500*n)}
  for(const m of this.mons(p).filter(m=>m.face&&m.c.id==='momomajo')){this.by('momomajo');await this.irekae1(p)}
  for(const m of this.mons(p).filter(m=>m.face&&m.c.id==='ninjinhou'))await this.chikara(p);
  await this.mezame(p);await this.gattai(p);await this.kaien(p);await this.saigo(p);await this.ui.draw()}
 async finish(p){await this.kare();{const q=this.foe(p);if(this.up(q,'kasaobake')&&q.deck.length&&(q.did??={}).kasaobake!==this.turn){q.did.kasaobake=this.turn;this.by('kasaobake');this.draw(q);await this.ui.draw();await this.say('ぬれ笠のおばけの力で、1枚ドローした')}}for(const q of this.P)for(const m of this.mons(q)){if(m.tmp){m.up-=m.tmp;m.tmp=0}if(m.gtmp){m.gup-=m.gtmp;m.gtmp=0}
   if(m.until&&this.turn>=m.until){this.leave(q,m);this.toGrave(m);await this.say(`${m.c.name}は墓地へ戻った`);continue}
   if(m.backAt&&this.turn>=m.backAt){const o=this.P[m.back];q.mon[q.mon.indexOf(m)]=null;m.backAt=0;m.back=undefined;const i=this.near(o.mon);if(i>=0)o.mon[i]=m;else{this.shed(m);this.toGrave(m);for(const r of this.P)r.back.forEach((b,j)=>{if(b&&b.eq===m.u){r.back[j]=null;r.grave.push({c:b.c,u:b.u})}})}await this.say(`${m.c.name}は元の場所へ帰った`)}}
  // 潮騎士: 出したターンの終わりに、持ち主が選べば手札へ帰る(表の時だけ)。手札の上限はこの後に数える
  for(const q of this.P)for(const m of this.mons(q).filter(m=>m.face&&m.c.id==='ushio'&&m.born===this.turn)){if(this.ctrl(m)!==q)continue;const o=this.P[m.owner];if(await this.yes(o,`「${m.c.name}」を手札に戻しますか?`,m.c,()=>this.ai.modoru(this,q,m)))await this.toHand(q,m)}
  while(p.hand.length>HAND_MAX){const h=await this.pick(p,`手札は${HAND_MAX}枚まで。捨てるカードを選ぶ`,[...p.hand],()=>this.ai.worst(this,p));p.hand.splice(p.hand.indexOf(h),1);p.grave.push(h);await this.sent(p,h)}}
 async run(human){try{for(const p of this.P)this.draw(p,5);if(this.star){const p=this.P[1],i=p.deck.findIndex(h=>h.c.id===this.star);if(i>=0){const[h]=p.deck.splice(i,1);p.deck.unshift(p.hand.pop());p.hand.push(h)}}await this.ui.draw();let i=this.first??(this.rnd()<.5?0:1);await this.ui.toss?.(i);for(;;){const p=this.P[i];await this.begin(p);if(this.human(p))await human(this,p);else await this.ai.play(this,p);await this.finish(p);i=1-i}}catch(e){if(!(e instanceof Over))throw e}await this.ui.over(this.winner);return this.winner}
}
{const P=Game.prototype,mk=(g,p,c,u,k)=>({n:g.sn=(g.sn||0)+1,i:p.i,c:c.key||c.id,u,k}),by=new Set([...P.fell.toString().matchAll(/by\.c\.id==='(\w+)'/g)].map(x=>x[1])),
 W=(k,of,out)=>{const f=P[k];if(f)P[k]=async function(...a){const o=this.src,m=of(this,...a);if(m)this.src=m;try{const r=await f.apply(this,a);if(m)await this.ui.draw();return r}finally{this.src=o}}};
 for(const k of['onSummon','risen','won','grown','voice','peel','fated'])W(k,(g,p,m)=>m&&mk(g,p,m.c,m.u,'m'));
 W('onFlip',(g,m)=>g.ctrl(m)&&mk(g,g.ctrl(m),m.c,m.u,'m'));W('sent',(g,p,h)=>mk(g,p,h.c,h.u,'g'));W('magic',(g,p,h)=>{g.trp=null;return mk(g,p,h.c,h.u,'s')});
 W('fell',(g,x,b,p)=>{const w=g.ctrl(b);return by.has(b.c.id)&&w&&w!==p?mk(g,w,b.c,b.u,'m'):p&&mk(g,p,x.c,x.u,'g')});
 for(const k of['summon','attack','begin','finish']){const f=P[k];P[k]=function(...a){this.trp=null;return f.apply(this,a)}}
 const t=P.trap;P.trap=async function(p,id,...a){const b=p.back.find(b=>b&&b.c.id===id),r=await t.call(this,p,id,...a);if(r&&b)this.trp=mk(this,p,b.c,b.u,'s');return r};
 P.mk=function(...a){return mk(this,...a)};P.by=function(id){let r;for(const p of this.P)for(const x of p.mon)if(x?.face&&!r&&(x.c.id===id||x.un?.some(y=>y.c.id===id)))r=mk(this,p,x.c.id===id?x.c:x.un.find(y=>y.c.id===id).c,x.u,'m');if(!r)for(const p of this.P)for(const x of p.back)if(x?.face&&!r&&x.c.id===id)r=mk(this,p,x.c,x.u,'m');if(!r)for(const p of this.P){const x=p.grave.findLast(h=>h.c.id===id);if(x&&!r)r=mk(this,p,x.c,x.u,'g')}if(!r){const c=this.C.find(c=>c.id===id);if(c)r=mk(this,this.P[this.active],c,-1,'g')}if(r)this.trp=r;return this};
 P.moto=function(){const a=this.src,b=this.trp;return!b||a&&a.n>b.n?a:b}}
const AI={
 // 錬成に使う手札1枚の重さ。残りが少ないほど重い
 fcost:p=>p.hand.length<2?900:p.hand.length<4?500:200,
 val(h){return h.c.t==='モンスター'?h.c.p-(h.c.s*300):h.c.t==='魔法'?1700:1400},
 // 潮騎士を手札へ帰すか: 残すとこわされそうで、帰しても守りが空いて負けない時だけ
 modoru(g,p,m){const l=g.mons(g.foe(p)).map(x=>x.face?g.atk(x):1500).sort((a,b)=>b-a),n=g.mons(p).length-1;return p.hand.length<HAND_MAX&&n>0&&(!l.length||l[0]>(m.pos==='atk'?m.c.p:m.c.g))&&l.slice(n).reduce((a,b)=>a+b,0)+1900<p.lp},
 best25(g,p,a){const H=p.hand.filter(h=>h.c.t==='モンスター'),z=H.filter(h=>!h.c.s).length,b=H.length-z,v=h=>h.c.s?(b?0:g.mons(p).length+z>h.c.s+(p.did?.summoned?0:1)?2500-200*h.c.s:900):AI.pot(g,p,h.c)-(H.some(x=>x.c.id===h.c.id)?300:0);return a.indexOf(a.reduce((x,y)=>v(y)>v(x)?y:x))},
 // 力の値打ち
 chikara(g,p,c){const f=g.foe(p),k=g.up2(p,'ishidan')?2:1,my=g.mons(p).filter(m=>m.face),his=g.mons(f).filter(m=>m.face),mx=(l,w)=>Math.max(0,...l.map(w)),me=g.active===p.i&&!p.main2,z=g.atkr,lose=g.haj(p)&&g.shi(p).filter(h=>h.c.a===c.a).length===1?260:0;
  const v={火:f.lp<=500*k?9999:420*k,水:p.lp<2500?800*k:p.lp<5000?480*k:280*k,光:p.deck.length>4?620:0,風:my.some(m=>m===z||me&&g.canAttack(p,m))?(his.some(m=>m.pos==='atk'&&g.atk(m)>=mx(my,m=>g.atk(m))&&g.atk(m)<mx(my,m=>g.atk(m))+500)?700:320):0,闇:his.length?(mx(his,m=>g.atk(m))>=mx(my,m=>g.atk(m))&&mx(his,m=>g.atk(m))-700<mx(my,m=>g.atk(m))?680:360):0,地:his.some(m=>m.pos==='atk')?(!me&&z?620:his.some(m=>m.pos==='atk'&&g.atk(m)>=mx(my,m=>g.atk(m))&&g.def(m)<mx(my,m=>g.atk(m)))?690:120):0}[c.a]||0;return v-lose},
 // 出した時の本当の攻撃力(仲間や、このターンに起きたことで上がる分も数える)
 pot(g,p,c){const f=g.foe(p),o=g.mons(p).filter(m=>m.face);return c.p+(c.f==='太古'?({shippokko:g.te0(p)<3?450:0,murasakifuku:g.te0(p)<3?250:0,akazume:g.shi(p).length?450:0,kazerakuda:p.hand.length<5&&p.hand.filter(h=>h.c.t==='モンスター').length>1?500:0,mitsukusa:p.grave.some(h=>h.c.f==='太古'&&!h.c.s&&h.c.id!=='mitsukusa')?800:0,ninjinhou:g.shi(p).length>2?600:100,happaryu:250,kourakenshi:g.shi(p).length?200:0}[c.id]||0):0)+(c.id==='kuma'&&p.hand.some(h=>h.c.id==='seicho25')?500:0)+(c.f==='遊園地'&&g.kan(p)?200:0)+({tejinashi:400,yurikago:600,kasaobake:300,watainu:p.grave.filter(h=>h.c.f==='遊園地').length>1?400:0,hitotsumeko:300,niyakeneko:200,tongarigaeru:200}[c.id]||0)+(c.pc!==undefined&&g.kata(p)?500*(1+g.katai(p).filter(Boolean).length):0)+({hanajika:400,chouchinko:g.kata(p)?500:200,tatsunoko:p.hand.some(h=>h.c.f==='底なし'&&!h.c.s&&h.c.id!=='tatsunoko')?900:200,obakefugu:200,medamaebi:o.length?400:0,mizudama:o.length?500:0,yoikurage:o.length?200:0,omenmukade:100*Math.min(8,g.ne(p)),nimaijita:Math.max(0,...g.mons(f).filter(m=>m.face).map(m=>g.def(m)-1300)),hibiscus:g.ne(p)>3?400:0,hanabikemushi:350,hakonotori:500,ushio:400,shirokuma:f.gone===g.turn?700:0,harisen:f.hand.length>=4?500:0,kabuto:o.some(m=>m.c.a==='風')?500:0,koakuma:o.some(m=>m.c.f==='からくり')?500:0,kihei:p.lp<f.lp?500:0,sasori:Math.min(600,300*g.sick().length),dokuhebi:g.mons(f).some(m=>m.face&&!m.poison)?g.toxin():0,harapeko:f.grave.length?400:0,kazaboshi:o.some(m=>m.c.ak)?500:0,nejinezu:600,kaentoka:100*Math.min(5,p.grave.filter(x=>x.c.f==='谷の竜').length),hinotamasei:o.some(m=>m.c.a==='水')?500:0,suishotengu:o.some(m=>m.c.a==='地')?500:0,suishokyojin:200*new Set([...o,...p.grave].filter(x=>x.c.t==='モンスター').map(x=>x.c.a).concat('地').filter(a=>'火水風地'.includes(a))).size,zenkame:o.some(m=>m.c.f==='おもちゃ')?500:0,renketsu:300*Math.min(3,o.filter(m=>m.c.f==='おもちゃ').length)}[c.id]||0)},
 // 生贄にして出す価値があるか: 相手の一番強い子に今の場では勝てない/出た時の力が効く/弱い子を生贄にできる
 worth(g,p,c,fod){const f=g.foe(p),mx=q=>Math.max(0,...g.mons(q).filter(m=>m.face).map(m=>g.atk(m))),fm=mx(f),n=g.mons(f).length,junk=fod.filter(m=>g.atk(m)<=1300||m.poison||m.until).length;let v=(junk-fod.length)*1000+(c.p-1900)+(c.god?2500+[0,900,600,700][c.god]*n+(c.god>2?300*f.back.filter(Boolean).length:0):0)+(c.id==='asaryu'?500*Math.max(0,g.mons(p).length-fod.length):0)+(c.id==='raimajin'&&n?500:c.id==='kooribane'&&n?500:0);if(fm>=mx(p)&&n)v+=c.p>fm?1100:-300;v+={youryu:300*(p.grave.filter(x=>x.c.id==='kuma').length+1),ryu:Math.min(2,n)*800,arumi:g.mons(f).filter(m=>m.face).length*800,odako:n?800:0,rangei:n?900:300,gaien:[...p.deck,...p.grave].some(x=>x.c.k==='装備')?900:0,dokuouja:g.mons(f).some(m=>m.face&&!m.poison)?700:200,nushi:350*g.mons(f).filter(m=>m.face&&!m.poison).length,youka:g.sick(f).length?1200:0,joou:p.deck.some(x=>x.c.id==='hachi')?900:0,hydra:n?600:0,tenma:600,arashi:350*Math.min(2,f.back.filter(Boolean).length),ouzo:900,burikiryu:p.grave.some(x=>x.c.f==='おもちゃ')?900:0,jakku:f.hand.length?700:0,renketsu:300*g.mons(p).filter(m=>m.c.f==='おもちゃ').length,kurumi:600*g.mons(f).filter(m=>m.face&&!m.c.s&&!m.c.ex).length,shinkan:900,kyojin:n&&fod.filter(m=>m.c.a==='光').length>1?1200:0,sharin:900,honemajutsu:900,kaiou:500,ougamabito:100*Math.min(6,f.grave.length),fushi:800,danchou:400*g.mons(p).filter(m=>m.c.f==='騎士').length}[c.id]||0;if(c.id==='iwao'&&g.haj(p))v+=600;if(c.f==='太古'){const n=g.shi(p).length;v+={tsurutsubasa:250*Math.min(3,n),beniba:n>2?300:0,honohane:n>2?350:0,suishojuou:n>2?400:0,kaminaririsu:300*Math.min(2,n),hoshikenshi:n?400:0,sukakae:350,kazanseoi:200,yozoranaga:n?200:0}[c.id]||0}if(c.f==='遊園地')v+={ooguchi:g.mons(f).some(m=>m.face&&g.katai24(m))?900:100,makunotaki:500,kusaritori:600,boushizaru:n?400:0,momomajo:500,tsubotaihou:n&&p.hand.length>1?600:0,waraumug:n?400:0,omochasensha:200,marutaneko:200}[c.id]||0;if(c.f==='底なし')v+=({aooroshi:n?700:0,kemuhige:600,sangoryu:500,yoroiuo:p.grave.some(x=>x.c.f==='底なし'&&!x.c.s)?700:0,yakouzame:200,tetsusensui:n?300:0}[c.id]||0)+(c.pc===0&&g.kata(p)?600:0);for(const m of fod)if(m.c.pc!==undefined&&g.kata(p))v-=500;if(c.f==='根の国')v+=c.id==='omenmukade'?100*Math.min(8,g.ne(p)):{bonsaizou:n?600:0,suishochu:n?90*g.ne(p):0,momijii:900,yamibane:p.grave.some(x=>x.c.f==='根の国'&&!x.c.s)?900:0}[c.id]||0;for(const m of fod)v+={lemonuo:400,shokuchu:400,aokinoko:300,suzuranhebi:300,murasakidake:200,hinoko:900,borei:500,suirei:900,honeuo:900}[m.c.id]||0;return v>0},
 worst(g,p){return p.hand.indexOf(p.hand.reduce((a,b)=>AI.val(b)<AI.val(a)?b:a))},
 rise(g,p,o){const f=g.foe(p),i=o.findIndex(h=>h.c.id===(f.lp<=500||p.hand.length>4?'okami':'tsukigami'));return i<0?0:i},
 best(g,p,a){return a.indexOf(a.reduce((x,y)=>AI.val(y)>AI.val(x)?y:x))},
 // 錬成に使う手札: 手札にもどる骨鹿、墓地で働く子、いちばんいらないカードの順。同じカードが2枚あれば、そちらを先に
 fcard(g,p){const f=p.hand.findIndex(h=>h.c.id==='fushi');if(f>=0)return f;const y=g.sute(p);if(p.hand[y]?.c.yo)return y;const v=h=>AI.val(h)-(p.hand.some(o=>o!==h&&o.c.id===h.c.id)?300:0);return p.hand.indexOf(p.hand.reduce((a,b)=>v(b)<v(a)?b:a))},
 // 錬成するかどうか(0より上なら、する)
 fval(g,p,{h,a,b}){const f=g.foe(p),x=g.atk(a),y=g.atk(b),hi=Math.max(x,y),lo=Math.min(x,y),fm=Math.max(0,...g.mons(f).filter(m=>m.face).map(m=>g.atk(m))),n=g.mons(f).length;let v=h.c.p-hi-lo*.35;if(fm>=hi&&h.c.p>fm)v+=900;if(!n&&g.turn>1)v-=900;if(h.c.id==='suiran'&&n)v+=700;if(h.c.id==='arashiwashi')v+=250*Math.min(1,f.back.filter(Boolean).length);if(h.c.id==='shinryoku')v+=300;for(const m of[a,b])if(g.mons(p).some(x=>x.c.sq&&x.c.id!==m.c.id&&g.kin(x.c.sq,m)))v-=400;for(const q of new Set(p.ex.map(x=>x.c.sq).filter(Boolean))){const k=x=>x.c.s===0&&!x.c.ex&&g.kin(q,x);if([a,b].some(k)&&g.mons(p).filter(k).length>1&&p.hand.some(x=>k(x)))v-=900}if(h.c.id==='yokuju')v+=p.grave.some(x=>x.c.t==='モンスター'&&!x.c.s&&'風地'.includes(x.c.a))?700:300;if(h.c.id==='kyubi')v+=350*Math.min(2,p.grave.filter(x=>['骨','おばけ'].includes(x.c.f)&&!x.c.s&&!x.c.ex).length);if(p.back.some(x=>x&&x.face&&x.c.id==='haguruma'))v+=500;if(h.c.id==='kiyoku')v+=f.lp<=800?9000:500;if(h.c.id==='kougetsu'&&n&&g.dead(p).length>=3)v+=900;if(h.c.id==='gesshoku'&&p.lp<f.lp)v+=600;if(h.c.id==='hyoukotsu'&&n)v+=400;if(h.c.id==='ginzo'&&p.grave.some(x=>x.c.t==='モンスター'&&!x.c.s))v+=900;for(const m of[a,b])v+={kojika:n?500:0,lens:500,hifuki:f.lp<=700?9000:350,tateita:400,tettsui:200,kabocha:300,honehebi:400,aocho:500,hitsuji:300,oushi:300,tsumuji:200}[m.c.id]||0;return v},
 // 覚醒するかどうか(0より上なら、する)。素材は下に残って、はがすたびに働く
 aval(g,p,{h,a,b}){const f=g.foe(p),one=a===b,x=g.atk(a),y=one?0:g.atk(b),hi=Math.max(x,y),lo=Math.min(x,y),up=300*[a,b].filter(m=>m.c.id==='ginboshi').length,ph=h.c.p+up,fm=Math.max(0,...g.mons(f).filter(m=>m.face).map(m=>g.atk(m))),n=g.mons(f).length;let v=ph-hi-lo*.35;if(fm>=hi&&ph>fm)v+=900;if(!n&&g.turn>1&&!one)v-=500;if(one)v-=400;
  v+={seishin:n?1100:200,amagake:n<2?900:300,ishiyoku:fm>=hi?500:-200,suisei:f.lp<=1400?9000:600,amanogawa:700,yaten:p.grave.some(q=>q.c.t==='モンスター'&&!q.c.s&&!q.c.ex)?800:0,hokushin:n?600:200,sofubi:n?800:500,orugo:n?700:200,ofuro:g.mons(f).some(m=>m.face&&g.atk(m)<=2000)?900:300,tsumiryu:p.grave.some(x=>x.c.f==='おもちゃ')?600:200,gaga:g.mons(f).some(m=>m.face&&g.atk(m)<=1900)?1000:500,iwayoroi:p.grave.some(x=>x.c.a==='地')?700:300,takinobori:p.hand.length?700:200,shippujin:g.mons(f).some(m=>m.pos==='def')?600:200,sourai:n?800:300}[h.c.id]||0;for(const m of one?[a]:[a,b])v+={hotaru:500,houki:350,shizuku:250,koumori:f.back.some(Boolean)?300:0,ishimori:300,rashin:500,numakoryu:500,takichou:250,raikoryu:-100,bareri:n?300:0}[m.c.id]||0;return v},
 // 刻限: 時の門に置く子の値打ち / 砂時計で向きを変える値打ち
 kv(g,p,c){const f=g.foe(p),o=g.mons(f);return c.p+({tokeitou:o.length?700:300,yoaketenshi:p.lp<5000?600:300,ginboshi19:600,nagareboshi19:f.lp<=700?9000:350,hoshitokei:900,sunadokei:400,chochin:Math.min(2,o.length)*600,aomedama:p.grave.some(h=>h.c.t==='魔法')?500:0,oodokuro20:200*g.mons(p).filter(m=>m.c.sou).length,sangogame:p.lp<4000?700:200,oumihebi:500,monryu:300+400*o.length,chibidaiou:600,enshogun:500,senbonashi:o.length?600:0,konton:p.grave.some(h=>h.c.f==='魔界')?500:0,kuragehime:450*Math.min(2,g.mons(p).filter(m=>m.c.sou).length)}[c.id]||0)},
 mbest(g,p,l){const v={shizumufune:9,koguguubako:p.gate?2:8,shinjubako:7,susumuhari:p.gate?8:3,futagokai:6,hikishio20:4,mezamashi20:4};return l.indexOf(l.reduce((a,b)=>(v[b.c.id]||(b.c.n===1?10:3))>(v[a.c.id]||(a.c.n===1?10:3))?b:a))},
 hk(g,p,m){const mine=g.ctrl(m)===p;if(m.lock>=9e5)return-1;if(!mine)return m.pos==='atk'?g.atk(m)-g.def(m):-9e3;return m.c.sou?700:-9e3},
 async kokuGo(g,p){const l=p.hand.filter(h=>g.canKoku(p,h));if(l.length&&!g.slip(p))await g.koku(p,l.reduce((a,b)=>AI.kv(g,p,b.c)>AI.kv(g,p,a.c)?b:a))},
 // 代償召喚: 何ライフはらうかも、ここで決める
 dval(g,p,{h,a},n){const f=g.foe(p),c=h.c.forms[n],k=g.daiCost(a,n),left=p.lp-k,on=g.mons(f).filter(m=>m.face),fm=Math.max(0,...on.map(m=>g.atk(m))),mine=Math.max(0,...g.mons(p).map(m=>g.atk(m)));if(h.c.id==='kokuen'&&k/2>=f.lp)return 9e4;if(left<1500&&!(mine<fm&&left>0&&c.p>fm))return-9e3;
  let v=c.p-g.atk(a)*.8-k*(p.lp<4500?.42:.3);if(c.p>fm&&mine<=fm)v+=700;if(!on.length)v+=n?-150:150;return v+({kotsuryu:n>1?450*on.length:0,yukijoou:350*Math.min(n+1,on.length),hyouki:k*.2,kibatora:on.some(m=>g.fz(m))?500:0,kokuen:k*.3,chikaikishi:k*.25,gekkou:on.some(m=>g.atk(m)<c.p)?k*.35:k*.1}[h.c.id]||0)},
 daiN(g,p,r){let b=0,v=-1e9;for(let n=0;n<=g.daiMax(p,r.a);n++){const x=AI.dval(g,p,r,n);if(x>v)v=x,b=n}return[b,v]},
 async daiGo(g,p){const l=g.dais(p).map(r=>[r,...AI.daiN(g,p,r)]).sort((a,b)=>b[2]-a[2]);if(l.length&&l[0][2]>0&&!g.slip(p))await g.daisho(p,l[0][0].h,l[0][0].a,l[0][1])},
 // 黄泉召喚: 出せる中で、いちばん働く子を出す
 async yoru(g,p){const f=g.foe(p),n=g.mons(f).filter(m=>m.face).length,v=r=>r.h.c.p+({kawaryu:500,mitsuinu:n?800:0,okuriou:600,kiriryu:f.back.some(Boolean)?600:0,aomusha:f.lp<=800?9000:500,mukaebito:p.lp<4000?600:200,hakugei:400*n,shinigami17:g.mons(f).some(m=>m.face&&g.atk(m)<=2000)?1000:0,manmosu:n?600:100,tsuraryu:p.lp<5000?500:200,itsukubi:g.mons(f).some(m=>g.fz(m))?1100:0,fubukima:f.back.some(Boolean)?500:0,shirookami:1200,honetatou:80*p.grave.filter(h=>h.c.f==='聖堂').length,honeoo:p.lp<=500?-9999:-100,suishokotsu:p.lp<f.lp?600:0,shirosabaki:p.grave.some(h=>h.c.t==='魔法')?500:0}[r.h.c.id]||0),l=g.yomis(p).sort((a,b)=>v(b)-v(a));if(l.length&&!g.slip(p))await g.yomi(p,l[0].h)},
 // 運命召喚するかどうか。表の数ごとの見こみで決める
 uval(g,p,{h,a}){const f=g.foe(p),n=g.mons(f).length,x=g.atk(a),fm=Math.max(0,...g.mons(f).filter(m=>m.face).map(m=>g.atk(m))),w=p.omoi===g.turn||a.c.id==='coinsei'?[0,.25,.5,.25]:[.125,.375,.375,.125],hi=w[2]+w[3],av=w.reduce((s,k,i)=>s+k*i,0);let v=w.reduce((s,k,i)=>s+k*h.c.forms[i].p,0)-x+300;if(fm>=x&&h.c.forms[2].p>fm)v+=400;
  v+={kinryu:n?800*hi+(fm>=2000?400:0):0,prism:400,maboroshi:600*hi+(n?0:300),daisharin:f.lp<=500?9000:350*av,genjuu:n?350*av:0,doukeshi:f.lp<=800?5000*hi:400,tatsumaki:g.mons(f).some(m=>m.pos==='def')?600*hi:0}[h.c.id]||0;v+={taimatsu:500,mizugame:400,coinsei:200,koganemushi:-150,majinko:-500,samayou:-300,kuyashi:-200,yabure:250,kyokugei:n?350:0,kyakuseki:200,hatafuri:-150,kakefuda:-150}[a.c.id]||0;if(g.nexts(p,a).length)v-=500;return v},
 // 憑依するかどうか。下の子は残るので、弱くならなければ、する
 hval(g,p,{h,a}){const f=g.foe(p),n=g.mons(f).length,x=g.atk(a),l=g.mons(p).filter(m=>m.face&&!m.c.ex&&!m.c.s&&m.c.a===a.c.a);let v=h.c.p-x+500;if(!p.kak&&l.length>1&&p.ex.some(y=>y.c.ak===a.c.a))v-=700;v+={watabake:p.grave.some(y=>['おもちゃ','おばけ'].includes(y.c.f)&&!y.c.s&&!y.c.ex)?700:0,shokki:f.back.some(Boolean)?600:0,jinrai:g.mons(f).some(m=>m.face)?900:-200,raiunsei:n?700:-200,hibanasei:300,yonaki:200*n,yonaki8:n?900:-300}[h.c.id]||0;v+={madara:400,hato:600,ahiru:f.back.some(Boolean)?300:0,watahitsu:250,nuikuma:300}[a.c.id]||0;return v},
 // 共鳴の得: 出る子の強さ − 場の子 − 使う手札のねうち
 voice(g,p,m,k){const f=g.foe(p),o=g.mons(f).filter(x=>x.face),fm=Math.max(0,...o.map(x=>g.atk(x))),a=g.atk(m);const z=g.zoku(p,1).size,v={oocho:{風:g.mons(p).filter(x=>x.face&&x.pos==='atk'&&x.c.f==='森の民').length*250+(fm>=a&&fm<a+400?500:0),地:g.mons(p).length<4?700:300},yunohana:{火:f.lp<=300*z?9999:150*z,水:p.lp<4000?250*z:100*z},chuyagyuu:{光:600,闇:fm>=a&&fm-700<a?900:o.length?300:0},kokeryu:{風:fm>=a?800:200,地:500},moeyari:{火:fm>=a&&fm<a+500?900:400,水:fm>=a?800:300},ooshika:{風:600,地:fm>=a&&fm-200*z<a?900:o.length?300:0},utahime:{光:g.mons(p).length<3?650:300,闇:fm>=a-300&&fm-800<=a?900:fm>1500?500:200},dougeshi:{光:600,闇:f.hand.length<3?700:500},shishimai:{光:p.lp<4000?800:400,闇:f.lp<=700?9999:600},gesshokugaku:{光:o.length?500:600,闇:fm>=a-200?800:o.length?450:0},enchoryu:{火:f.lp<=800?9999:500,水:900},kirikani:{火:200+300*g.mons(p).filter(x=>x.face).length,水:fm>=a?900:400},tanebiningyo:{火:fm>=a-400?800:300,水:p.hand.length<3?700:450},ranganshin:{風:500,地:fm>=a?800:450},sunaarashi:{風:f.lp<=(a>>1)?9999:!o.length?0:fm>a?700:350,地:fm>=a-500?800:400},konohajirei:{風:600,地:p.lp<2500?800:400},kesshoshishi:{風:fm>=a?900:200,地:g.mons(f).some(x=>x.pos==='def')?800:350}}[m.c.id]||{};return k.reduce((x,y)=>(v[y]||0)>(v[x]||0)?y:x)},
 eval10(g,p,{h,a,g:x}){const f=g.foe(p),n=g.mons(f).length,v=h.c.p-g.atk(a)-Math.max(0,AI.val(x)-1200)*.3;let b={enchoryu:800,kirikani:300+150*g.mons(p).length,tanebiningyo:600,oocho:800,yunohana:500,chuyagyuu:600,kokeryu:300,moeyari:400,ooshika:700,utahime:n?900:500,dougeshi:600,shishimai:500,gesshokugaku:n?600:400,ranganshin:500,sunaarashi:n?500:300,konohajirei:600,kesshoshishi:n?800:400}[h.c.id]||300;for(const c of[a.c,x.c])b+={yuyamicho:300,maifaun:250,akarappa:300,chochinkou:300,okitsune:500,honouzu:300,yumekurage:200,tsumujimai:f.back.some(Boolean)?250:0,iwakuimushi:300}[c.id]||0;if(x.c.id==='hibikigai')b+=500;if(a.poison||a.lock>g.turn)b+=300;return v+b-250},
 // はがした方がよいか
 wantPeel(g,p,m){if(m.c.id!=='amagake'&&m.c.id!=='seishin'&&m.un.some(x=>['hotaru','rashin','houki'].includes(x.c.id)))return true;const f=g.foe(p),o=g.mons(f).filter(x=>x.face),fm=Math.max(0,...o.map(x=>g.atk(x))),a=g.atk(m);switch(m.c.id){case'seishin':return fm>=1900||fm>=a||g.mons(p).length>1;case'hokushin':return g.turn>1&&o.some(x=>{const v=x.pos==='atk'?g.atk(x):g.def(x);return v>=a&&v-1000<a})||fm>=a;case'amagake':return g.canAttack(p,m)&&(!g.mons(f).length||g.mons(f).filter(t=>t.face&&a>(t.pos==='atk'?g.atk(t):g.def(t))).length>0&&(g.mons(f).length>1||fm<a));case'sofubi':return g.canAttack(p,m)&&o.length>0;case'shippujin':return g.canAttack(p,m)&&g.mons(f).some(x=>x.pos==='def'&&(x.face?g.atk(x)-500<a:true));case'sourai':return g.turn>1&&(fm>=a-300||o.length>1);case'ishiyoku':return fm>=Math.min(...g.mons(p).map(x=>g.atk(x)));default:return true}},
 // 侵食の得: 相手の1体が消える分が大きい
 sval(g,p,{h,a,b}){const f=g.foe(p),x=g.atk(a),y=Math.max(g.atk(b),b.c.p),r=g.mons(f).filter(m=>m!==b&&m.face),fm=Math.max(0,...r.map(m=>g.atk(m)));return h.c.p-x+y*.6-600+(({juou:100*g.zoku(p).size+200,tsurumori:p.lp<5000?500:200,ningyoushi:500,okuchi:y/3|0,senju:r.length?700:200,yakou:r.length?700:0})[h.c.id]||0)+(({yuyamicho:300,okitsune:500,akarappa:300,maifaun:250,chochinkou:300})[a.c.id]||0)+(h.c.p>fm?300:0)+(b.poison?-300:0)},
 async play(g,p){const f=g.foe(p),max=o=>Math.max(0,...o.map(m=>g.atk(m)));
  const cast=async id=>{const h=p.hand.find(x=>x.c.id===id);if(h&&g.canMagic(p,h.c)&&!g.slip(p)){await g.magic(p,h);return true}return false},all=async id=>{while(await cast(id));};
  if(g.mons(f).filter(m=>m.face&&g.atk(m)<=1700).length>=g.mons(p).filter(m=>m.face&&g.atk(m)<=1700).length+2)await cast('tenchi');
  // 巻き返しの札は、相手の場が強い時だけ
  {const pw=q=>g.mons(q).reduce((s,m)=>s+(m.face?g.atk(m):1200),0);if(pw(f)>=pw(p)+2300)await cast('oonami')||(max(g.mons(f).filter(m=>m.face))>=1900&&await cast('sabaki'))}
  await all('nihodoki');if(p.lp<f.lp||p.hand.length<4)await cast('sho');if(p.lp>1800)await cast('hako');await cast('hana');await cast('tegami');if(f.back.filter(Boolean).length>p.back.filter(Boolean).length+1)await cast('hinoame');await cast('rakuseki');if(max(g.mons(f).filter(m=>m.face))>=1900)await cast('mayoi');
  await cast('seicho25');await cast('taikochizu');await cast('ishidan');if(p.back.filter(x=>!x).length>1&&(g.mons(p).some(m=>m.c.id==='iwao')))await cast('hajimarihi');await cast('rokushoku25');if(p.deck.length>14)await cast('kasekihori');if(g.mons(p).length<5)await cast('ashiato');
  {const v=(q=p)=>g.shi(q).map(h=>AI.chikara(g,p,h.c)).sort((a,b)=>b-a);let l=v();if((l[0]||0)+(l[1]||0)+(l[2]||0)>=950)await cast('tamashiihi');for(const a of'火光闇'){const n=Math.min(3,g.shi(p).filter(h=>h.c.a===a).length);if(n>1&&(a!=='闇'||g.mons(f).length)){await cast('hoshiyouta');break}}l=v(f);if((l[0]||0)+(l[1]||0)>=600)await cast('ishikariru');if(p.hand.some(h=>h.c.t==='モンスター'&&(h.c.s||p.hand.filter(h=>h.c.t==='モンスター'&&!h.c.s).length>1)&&AI.chikara(g,p,h.c)>=450))await cast('uketsugu');if(g.shi(p).length>6||f.back.filter(Boolean).length>2)await cast('jidaikaze')}
  await cast('nyujouken');if(p.hand.some(h=>h.c.f==='遊園地'&&h.c.t==='モンスター'&&(h.c.p<1600||h.c.s)))await cast('maigo');await cast('merrygo');if(g.mons(p).length<4)await cast('parade24');{const w=m=>g.atk(m)-g.def(m),b=max(g.mons(p).filter(m=>g.canAttack(p,m)));if(g.mons(f).filter(m=>m.face).reduce((a,m)=>a+w(m),0)>=700&&(b||g.mons(f).length>1))await cast('kagaminoheya')}{const e=g.mons(f).filter(m=>m.face),o=e.filter(m=>g.katai24(m));if(o.some(m=>g.atk(m)>=1500||g.def(m)>=1800)||!o.length&&e.some(m=>g.atk(m)>=1600&&g.atk(m)-g.def(m)>=500)){await cast('coaster');if(g.mons(f).some(m=>m.face&&g.katai24(m)&&g.def(m)>=1800))await cast('coaster')}}await cast('shateki');
  if(g.kata(p))await cast('uminomichi');if(p.hand.some(h=>h.c.f==='底なし'&&(h.c.p<1500||h.c.s)&&(h.c.pc===undefined||!g.kata(p))))await cast('tairyo');await cast('sokonashi');if(!g.kata(p))await cast('uminomichi');
  if(p.deck.length>12)await cast('taiyou');if(g.mons(p).filter(m=>m.face&&!m.c.s&&m.c.f==='根の国').some(m=>m.c.nk||g.atk(m)<=1400)&&(p.hand.length<4||g.fuin(p)))await cast('kareha');await cast('nobirune');
  await cast('rokushokuhashi');if(p.hand.length>3&&!p.hand.some(h=>h.c.s>1))await cast('mukaekane');if(p.hand.some(h=>h.c.s))await cast('jigokunabe');
  if(!p.hand.some(h=>h.c.sou))await cast('shinjubako');await AI.kokuGo(g,p);if(!p.hand.some(h=>h.c.koku))await cast('koguguubako');await AI.kokuGo(g,p);await cast('makimodoshi');await cast('yoakekane');if(g.mons(p).length<5)await cast('susumuhari');
  await cast('undameshi');await cast('kinnoyama');if(p.hand.length>2||!p.hand.some(h=>h.c.t==='モンスター'&&!h.c.s))await cast('arika');await cast('tsumeato');await cast('tooboe');await cast('mizuba');if(p.hand.filter(h=>h.c.f==='牙'&&!h.c.s).length>1||p.summoned)await cast('ookitama');await cast('shiki12');await cast('mankai');await cast('nemotoizumi');if(p.hand.some(h=>h.c.id==='wakabacho')||p.hand.length>3)await cast('osusowake');await cast('taneki');await cast('yomatsuri');if(p.hand.some(h=>h.c.id==='rappatenshi')||p.hand.length>3)await cast('haiyaku');await cast('encore');await cast('daigyouretsu');
  await cast('shima');await cast('mezame');await cast('tobira');await cast('omobako');await cast('yumesuisho');await cast('daikyoumei');await cast('chiteiko');await cast('yamabiko');if(g.mons(p).length&&p.hand.filter(h=>h.c.t==='モンスター'&&!h.c.s).length<4)await cast('onsa');await cast('raimei');if(p.hand.filter(h=>h.c.t==='モンスター'&&!h.c.s).length<3)await cast('ryutamago');if(!p.stop&&g.mons(p).some(m=>g.canAttack(p,m))&&max(g.mons(f).filter(m=>m.face&&m.pos==='atk'))>=1800)await cast('rakurai9');await cast('tanikuzure');await cast('okuri');await cast('sawagi');if(p.hand.filter(h=>h.c.t==='モンスター'&&!h.c.s).length<3)await cast('nejikagi');await cast('negai');if(p.hand.filter(h=>h.c.t==='モンスター'&&!h.c.s).length<3)await cast('hoshikagi');if(max(g.mons(f).filter(m=>m.face))>=1700)await cast('ryuuseigun');if(!p.kak&&p.ex.some(h=>h.c.ak&&g.pairs(p).some(x=>x.c.a===h.c.ak)))await cast('hoshimichi');
  if(g.mons(f).filter(m=>m.face&&!m.poison).length>1||max(g.mons(f).filter(m=>m.face&&!m.poison))>=1800)await cast('dokugiri');if(max(g.mons(f).filter(m=>m.face&&!m.poison))>=1500)await cast('dokuya');if(g.sick(f).length>1||max(g.sick(f))>=1900)await cast('dokubaku');if(g.sick().length>1||p.hand.length<4)await cast('dokumi');if(g.sick(p).length||p.lp<6000)await cast('gedoku');if(p.hand.filter(h=>h.c.t==='モンスター').length<3)await cast('yobigoe');if(g.sick(f).length&&!g.sick(p).length)await cast('numa');if(g.mons(p).length>1)await cast('taijunomegumi');
  if(g.mons(p).some(m=>['tobi','kani'].includes(m.c.id)))await cast('hikishio');if(max(g.mons(f).filter(m=>m.face))>=1700){await cast('takanami');await cast('koorizuke')}
  {const pw=q=>g.mons(q).reduce((s,m)=>s+(m.face&&m.pos==='atk'?g.atk(m):0),0);if(pw(f)>=pw(p)+1800)await cast('oouzu')}
  await cast('takara');await all('michishio');await cast('shinden');
  if(p.hand.filter(h=>h.c.t==='モンスター'&&!h.c.s).length>1||p.summoned)await cast('mebuki');await cast('ibuki');
  if(p.hand.filter(h=>h.c.t==='モンスター').length<3)await cast('sekkei');if(p.hand.length<5)await cast('kaishu');if(max(g.mons(f).filter(m=>m.face&&m.pos==='atk'))>=1700)await cast('yoake');
  {const z=max(g.mons(f).filter(m=>m.face)),l=g.mons(p).filter(m=>g.canAttack(p,m));if(z>=2000&&l.length&&max(l)<z)await cast('kagami')}await cast('gyouretsu');if(!p.hand.some(h=>h.c.t==='モンスター'&&h.c.p>=1500&&!h.c.s))await cast('yomigaeri');if(g.dead(f).some(x=>x.c.p>=1700))await cast('hakaarashi');if(p.lp<6000||p.hand.some(h=>h.c.s>g.mons(p).length))await cast('dango');if(f.lp<=1200||g.dead(p).length>7)await cast('okuribi');
  // 召喚
  for(let turn=0;turn<4;turn++){const weak=n=>g.offer(p).sort((a,b)=>g.atk(a)-g.atk(b)).slice(0,n);
  const opt=p.hand.filter(h=>g.canSummon(p,h)).filter(h=>!h.c.s||weak(g.need(p,h.c)).every(m=>g.atk(m)<h.c.p-300)&&AI.worth(g,p,h.c,weak(g.need(p,h.c)))).sort((a,b)=>AI.pot(g,p,b.c)-AI.pot(g,p,a.c));
  if(!opt.length)break;if(opt.length>1&&g.slip(p))opt.push(opt.shift());const fish=opt.find(h=>h.c.id==='kingyo');if(fish&&p.hand.filter(h=>h.c.t==='モンスター').length>1&&g.mons(p).length<4)opt.unshift(fish);
  // もう1体で集結できる時は、その仲間を先に出す
  {const l=g.mons(p).filter(m=>m.face&&!m.c.ex&&!m.c.s),h=!p.syu&&g.mons(p).length<4&&opt.find(h=>!h.c.s&&p.ex.some(x=>x.c.sq&&g.kin(x.c.sq,h)&&l.filter(m=>g.kin(x.c.sq,m)).length+(['kugutsu','mihariban'].includes(h.c.id)&&(h.c.id==='kugutsu'?[...p.hand,...p.deck]:p.hand).some(y=>y!==h&&y.c.f===h.c.f&&!y.c.s)?1:0)+(h.c.id==='honekomori'&&p.grave.some(y=>y.c.f==='骨'&&!y.c.s&&!y.c.ex&&y.c.p<=1500)?1:0)>1));if(h&&!g.slip(p)){await g.summon(p,h,true,[]);continue}}
  // 手札に反対の属性がのこるように出せば共鳴できる時は、その子を先に
  {const pr=a=>p.ex.some(x=>x.c.kh?.includes(a)),h=!p.kyo&&!g.echoes(p).length&&opt.find(h=>!h.c.s&&pr(h.c.a)&&p.hand.some(y=>y!==h&&y.c.t==='モンスター'&&!y.c.s&&y.c.a===g.opp(h.c.a)));if(h&&!g.slip(p)){await g.summon(p,h,true,[]);continue}}
  // 場の子と同じ属性を出せば覚醒できる時は、その子を先に。いなければ、仲間を呼べる子
  {const l=g.mons(p).filter(m=>m.face&&!m.c.ex&&!m.c.s),k=a=>p.ex.some(x=>x.c.ak===a),h=!p.kak&&opt.find(h=>!h.c.s&&k(h.c.a)&&(l.some(m=>m.c.a===h.c.a)||h.c.id==='futago'||h.c.id==='hoshiko'));if(h&&!g.slip(p)){await g.summon(p,h,true,[]);continue}}
  if(opt.length){const fm=max(g.mons(f).filter(m=>m.face));let h=opt[0];
   if(!h.c.s&&AI.pot(g,p,h.c)<fm&&h!==fish){const d=[...opt].filter(x=>!x.c.s).sort((a,b)=>b.c.g-a.c.g)[0];await g.summon(p,d,['shippokko','kazerakuda','mitsukusa','murasakifuku','tejinashi','yurikago','watainu','hanajika','chouchinko','ouatama','oudou','ouo','tatsunoko','hanabikemushi','hakonotori','uekibachi','nimaijita','miko','tengu','ga','ika','umineko','kodama','kazeko','itokumo','yumi','kugutsu','mihariban','denki','chikaite','yukiobake','harapeko','honekomori','majokko','usagi','kageboshi','hoshiko','hoshimi','sunatokage','tsumiko','taiko','morikage','wakimizu','dokutsuningyo','tsuchikure','nijichou','tategoto','chindon','hikigatari','asahasu','konohatengu','himori','mizukumi','donguri','coinhiroi','tsumujisuna','tedama','tomoshibi','kawayurei','honekozou','dorohaka','fannar','kudaki','ikazuchidama','tokiuzu','tokiyomi','shokunin19','hakushaku19','hikarume','takoken','jinarashi','uzujutsu','shinjuushi','inazumako','taiyoko','yobikobold','niramime','hatamochi','kawagirl','kawagumo','honehiroi','sabakunezu','sunahori','hayashi'].includes(d.c.id),[])}
   else await g.summon(p,h,true,weak(g.need(p,h.c)))}}
  // ラッパ: 集まった子はこのターン生贄にできないので、召喚のあと、場がさびしい時か、次の番の生贄がいる時に使う
  {const n=g.mons(p).length;if(n<4&&(n<g.mons(f).length||n<2&&p.hand.some(h=>h.c.s>n)||!n))await cast('hyakki')}
  if(g.mons(p).length<5)await cast('mureoyogi');if(g.mons(f).some(m=>!m.face||g.atk(m)>=1500||g.def(m)>=1800))await cast('umitossin');if(p.lp<6500)await cast('takarabako23');if(g.mons(p).length<5)await cast('inochime');if(g.ne(p)>3||g.fuin(p))await cast('kinokowa');if(g.mons(f).some(m=>!m.face||g.atk(m)>=1500||g.def(m)>=1800))await cast('nekkomuchi');if(g.mons(p).length<4)await cast('chibifue');if(g.mons(f).some(m=>!m.face||g.atk(m)>=1500||g.def(m)>=1800))await cast('owarinohi');if(g.mons(p).length>1)await cast('mitsunohi');
  await cast('haguruma');if(p.grave.length)await cast('akaitsuki');await cast('kane');{const r=g.rallies(p);if(r.length&&!g.slip(p)){const v=r=>r.h.c.p+r.h.c.q*3;await g.rally(p,r.sort((a,b)=>v(b)-v(a))[0].h)}}
  {const l=g.fusions(p).map(x=>[x,AI.fval(g,p,x)]).sort((a,b)=>b[1]-a[1]);if(l.length&&l[0][1]>AI.fcost(p)&&!g.slip(p))await g.fuse(p,l[0][0].h,l[0][0].a,l[0][0].b,p.hand[AI.fcard(g,p)])}
  {const l=g.awakens(p).map(x=>[x,AI.aval(g,p,x)]).sort((a,b)=>b[1]-a[1]);if(l.length&&l[0][1]>0&&!g.slip(p))await g.awake(p,l[0][0].h,l[0][0].a,l[0][0].b)}
  if(p.grave.some(h=>h.c.f==='迷宮'&&!h.c.s&&!h.c.ex&&h.c.t==='モンスター'&&h.c.p>=1300))await cast('yomigaeriou');await cast('meikyuzu');if(g.fates(p).length)await cast('omoikinka');
  await AI.yoru(g,p);await AI.daiGo(g,p);
  {const l=g.fates(p).map(x=>[x,AI.uval(g,p,x)]).sort((a,b)=>b[1]-a[1]);if(l.length&&l[0][1]>0&&!g.slip(p))await g.fate(p,l[0][0].h,l[0][0].a)}
  if(p.deck.length>12){if(g.yoAll(p).length<1)await cast('yominomon');await cast('nagashi');await cast('kawakudari');await cast('yominomon')}await cast('toumyou');await cast('kawaakari');await AI.yoru(g,p);if(g.mons(p).length<4)await cast('mukaebi');
  if(p.deck.length>12){if(p.lp>2000&&g.yoAll(p).every(r=>r.have<r.need)&&p.deck.some(h=>h.c.yo&&h.c.f==='聖堂'))await cast('bosyokane');if(p.lp>1500)await cast('seidotobira')}await cast('stained');await cast('inoribi');if(g.mons(p).length<4)await cast('hoshikaeri');await AI.daiGo(g,p);
  await AI.kokuGo(g,p);if(g.mons(p).length<5)await cast('susumuhari');await cast('nejimakikagi');await cast('mojiban');if(g.mons(p).length<5)await cast('hirakukagi');await cast('fukaisoko');await cast('awamamori');if(g.mons(p).length<5)await cast('futagokai');await cast('hikishio20');await cast('mezamashi20');if(g.mons(f).some(m=>!m.face||g.atk(m)>=1500||g.def(m)>=1800))await cast('shizumufune');{const b=max(g.mons(p).filter(m=>g.canAttack(p,m))),w=(m,a)=>+((a?g.atk(m):g.def(m))<b);if(b&&g.mons(f).reduce((v,m)=>v+(m.face?w(m,m.pos!=='atk')-w(m,m.pos==='atk'):1),0)>0)await cast('hikkurikaeshi')}
  if(p.deck.length>12){if(g.yoAll(p).every(r=>r.have<r.need)&&p.deck.some(h=>h.c.yo&&h.c.f==='氷像'))await cast('koorimon');if(p.hand.some(h=>h.c.f==='氷像')&&p.hand.length>1)await cast('fuyudayori')}await cast('aurora');await cast('yukigeshiki');
  if(g.mons(f).some(m=>m.face&&g.atk(m)>=1800))await cast('daifubuki');if(g.mons(f).some(m=>g.fz(m)&&g.atk(m)>=1700))await cast('kooriwari');
  await cast('daikansei');await cast('mouittou');await cast('nageai');await cast('fukkatsusen');if(p.hand.length>2||!g.mons(p).length)await cast('nyuujou');
  {const fm=max(g.mons(f).filter(m=>m.face));if(g.mons(p).some(m=>m.face&&m.c.f==='闘士'&&g.nexts(p,m).length&&(g.turn<2||fm>=g.atk(m)||m.c.sho)))await cast('tokkun')}
  if(p.hand.length>1&&g.mons(p).length<3)await cast('iroawase');{const l=g.haunts(p).map(x=>[x,AI.hval(g,p,x)]).sort((a,b)=>b[1]-a[1]);if(l.length&&l[0][1]>0&&!g.slip(p))await g.haunt(p,l[0][0].h,l[0][0].a)}
  await cast('nanairo');await cast('mankai');await cast('nemotoizumi');await cast('nijuusou');await cast('encore');if(!g.echoes(p).length&&p.grave.some(h=>h.c.t==='モンスター'&&!h.c.s&&g.mons(p).some(m=>m.face&&!m.c.ex&&!m.c.s&&'光闇'.includes(m.c.a)&&h.c.a===g.opp(m.c.a))))await cast('gakufu');
  {const l=g.invades(p).map(x=>[x,AI.sval(g,p,x)]).sort((a,b)=>b[1]-a[1]);if(l.length&&l[0][1]>0&&!g.slip(p))await g.invade(p,l[0][0].h,l[0][0].a,l[0][0].b)}
  if(g.mons(p).length&&!g.echoes(p).length)await cast('onsa');
  {const l=g.echoes(p).map(x=>[x,AI.eval10(g,p,x)]).sort((a,b)=>b[1]-a[1]);if(l.length&&l[0][1]>0&&!g.slip(p))await g.echo(p,l[0][0].h,l[0][0].a,l[0][0].g)}
  {const o=g.mons(f).filter(m=>m.face&&m.pos==='atk');if(o.some(m=>g.atk(m)>=1900&&g.atk(m)-g.def(m)>=600&&g.atk(m)>=max(g.mons(p))))await cast('minamo')}
  if(max(g.mons(f).filter(m=>m.face))>=2300&&max(g.mons(f))>max(g.mons(p)))await cast('katazuke');
  if(g.mons(p).some(m=>m.c.ak&&(m.un?.length||0)<1)&&p.grave.some(x=>x.c.t==='モンスター'))await cast('hoshifuru');
  if(g.mons(p).some(m=>m.c.ak&&(m.un?.length||0)<2))await cast('kasaneishi');await cast('tanininiji');
  for(const m of[...g.mons(p)])if(g.ctrl(m)===p&&g.canPeel(p,m)&&AI.wantPeel(g,p,m)&&!g.slip(p))await g.peel(p,m);
  if(p.hand.length<4&&g.mons(p).some(m=>m.c.ak&&m.un?.length&&(m.peeled===g.turn||m.un.length>1)))await cast('namida');if(max(g.mons(f))>=1900&&p.back.some(b=>b&&b.face))await cast('kuzure');
  await all('komorebi');await cast('shukufuku');{const fm=max(g.mons(f).filter(m=>m.face));if(fm>=1900)await cast('ikari');if(fm>=max(g.mons(p)))await cast('toppu');if(g.mons(f).filter(m=>m.pos==='def').length>1||(g.mons(f).length&&g.mons(f).every(m=>m.pos==='def')))await cast('taiboku')}
  if(max(g.mons(f))>=max(g.mons(p))&&max(g.mons(f))>1500)await cast('funka');
  await cast('hashira');await cast('migawari');if(!g.mons(f).length||g.mons(p).some(m=>m.c.f==='からくり'&&g.atk(m)>max(g.mons(f))))await cast('zenmai');if(g.turn>1&&g.mons(p).filter(m=>m.face&&m.pos==='atk').length>1)await cast('gourei');
  await cast('ougama');if(g.turn>1&&g.mons(p).filter(m=>m.face&&m.pos==='atk'&&['おばけ','骨'].includes(m.c.f)).length>1)await cast('matsuri');
  if(!g.mons(p).some(m=>g.eq(m).some(b=>b.c.id==='tsume')))await cast('tsume');await cast('dokujin');await cast('nuiito');await cast('suishoyoroi');await cast('ryuuroko');await cast('kubiwa');await cast('oukamen');await cast('kote15');if(p.lp>1500)await cast('daishouken');await cast('kooriyari');await cast('maboroshiono');await cast('mitsuboko');await cast('makaiken');{const a=max(g.mons(p).filter(m=>g.canAttack(p,m))),b=max(g.mons(f).filter(m=>m.face&&m.pos==='atk'));if(a&&(g.mons(p).length>2||a<=b)&&a<=b&&a+200*g.mons(p).length>b||a&&!g.mons(f).length&&f.lp<=a+200*g.mons(p).length)await cast('kataguruma')}if(g.turn>1&&p.lp>1000){const l=g.mons(p).filter(m=>g.canAttack(p,m)),b=max(l),e=g.mons(f),z=max(e.filter(m=>m.face&&m.pos==='atk'));if(b&&(!e.length&&l.reduce((s,m)=>s+g.atk(m),0)+1200>=f.lp||z>=b&&z<b+1200&&p.lp>2500||z&&b-z+1200>=f.lp))await cast('saigochikai')}await cast('aochouchin');if(g.turn>1&&!(g.yoAll(p).some(r=>r.have>=r.need-1)&&!p.yomi)){const b=max(g.mons(p).filter(m=>g.canAttack(p,m))),z=max(g.mons(f).filter(m=>m.face&&m.pos==='atk'));if(b&&z>=b&&z-1000<b)await cast('okurukotoba')}if(g.turn>1){const b=max(g.mons(p).filter(m=>g.canAttack(p,m))),z=max(g.mons(f).filter(m=>m.face&&m.pos==='atk')),n=g.mons(p).filter(m=>m.face&&m.c.f==='闘士').length;if(b&&z>=b&&z-400*n<b)await cast('kakomi')}{const o=g.mons(f).filter(m=>m.face&&m.pos==='atk'),b=max(g.mons(p));if(g.turn>1&&o.some(m=>g.atk(m)>=b&&g.def(m)<b)||p.lp<f.lp&&o.length>1)await cast('ugokukabe')}if(g.turn>1){const o=g.mons(p).filter(m=>m.face&&m.c.f==='遊園地'&&g.canAttack(p,m)),e=g.mons(f),z=max(e.filter(m=>m.face&&m.pos==='atk')),h=Math.max(0,...o.map(m=>g.atk(m)+g.def(m))),b=max(o);if(o.length&&g.rule!==1&&(z>=b&&z<h||!e.length&&h>=f.lp))await cast('popcorn')}if(g.turn>1){const o=g.mons(p).filter(m=>m.c.f==='底なし'&&g.canAttack(p,m)&&g.nb(m).length),w=m=>g.nb(m).reduce((a,x)=>a+(g.atk(x)>>1),0),e=g.mons(f),z=max(e.filter(m=>m.face&&m.pos==='atk')),h=Math.max(0,...o.map(m=>g.atk(m)+w(m))),b=max(o);if(o.length&&(z>=b&&z<h||!e.length&&h>=f.lp))await cast('shionochikara')}if(g.turn>1&&g.ne(p)){const b=max(g.mons(p).filter(m=>m.c.f==='根の国'&&g.canAttack(p,m))),e=g.mons(f),z=max(e.filter(m=>m.face&&m.pos==='atk'));if(b&&(z>=b&&z<b+100*g.ne(p)||!e.length&&b+100*g.ne(p)>=f.lp))await cast('zawameki')}await cast('honetsuki');await cast('nawabari');await cast('tooboe');await cast('shikibou');await cast('hakanmuri');await cast('nanairo');if(g.turn>1&&g.mons(p).filter(m=>m.face&&m.pos==='atk'&&m.c.f==='楽団').length>1)await cast('koushin');if(g.turn>1&&g.mons(p).filter(m=>m.face&&m.pos==='atk'&&m.c.f==='谷の竜').length>1)await cast('hoegoe');await cast('kizuna');await cast('kazakiri');await cast('ihin');await cast('okan');await cast('yoroi');await cast('mitsumata');await cast('yari');if(g.mons(p).length>1)await cast('haijo');
  for(const h of [...p.hand])if(g.canSet(p,h)&&!g.slip(p))await g.set(p,h);
  const fm=max(g.mons(f).filter(m=>m.face&&m.pos==='atk'));
  // 双貌: 攻めの姿で勝てる相手がいれば攻め、いなければ守り
  for(const m of g.mons(p))if(m.c.sou&&m.face&&g.canTurn(p,m)){const o=m.pos;m.pos='atk';const a=g.atk(m),ok=g.turn>1&&(!g.mons(f).length||g.targets(p).some(t=>{const[x,y]=t.face?g.duel(m,t):[a,1500];return x>y}));m.pos=o;g.kao(m);const want=ok||a>fm?'atk':'def';if(o!==want)await g.flip(p,m)}
  for(const m of g.mons(p))if(!(m.c.sou&&m.face)&&g.canTurn(p,m)){const a=g.atk(m),good=g.turn>1&&(!g.mons(f).length||g.sneak(p,m)||g.targets(p).some(t=>{const[x,y]=t.face?g.duel(m,t):[a,1500];return x>y}));const want=good||a>=fm?'atk':'def';if(m.face?m.pos!==want:want==='atk')await g.flip(p,m)}
  // まちぶせ: あと少しでたおせて、昇華できる時
  if(g.turn>1&&p.hand.some(h=>h.c.id==='machibuse')){const t=g.targets(p).filter(t=>t.face),l=g.mons(p).filter(m=>m.face&&m.c.f==='牙'&&g.canAttack(p,m)),b=l.length&&l.reduce((a,b)=>g.atk(b)>g.atk(a)?b:a);if(b&&t.length&&!t.some(t=>{const[x,y]=g.duel(b,t);return x>y})&&t.some(t=>{const[x,y]=g.duel(b,t);return x+700>y}))await cast('machibuse')}
  do{g.moreAtk=false;for(const m of g.mons(p).sort((a,b)=>g.atk(b)-g.atk(a)))while(g.ctrl(m)===p&&g.canAttack(p,m)){const ts=g.targets(p);if(!ts.length||g.sneak(p,m)){await g.attack(p,m,null);continue}
   const win=ts.filter(t=>{const[a,b]=t.face?g.duel(m,t):[g.atk(m)+(m.c.id==='shishi'?300:0),g.fang(m)?1900:1500];return a>b||(a===b&&g.armor(m)&&t.face&&t.pos==='atk'&&!g.armor(t))}).sort((x,y)=>g.atk(y)-g.atk(x));if(!win.length||g.slip(p))break;await g.attack(p,m,win[0])}}while(g.moreAtk)}
};
for(const k of['summon','magic','arrive']){const f=Game.prototype[k];Game.prototype[k]=async function(...a){const r=await f.apply(this,a);if(this.P[this.active]?.ex.some(h=>h.c.gt))await this.gattai(this.P[this.active]);return r}}
if(typeof module!=='undefined')module.exports={Game,AI};
