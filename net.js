// スマホ2台で対戦。部屋を作った側(V=0)だけが対戦の決まり(engine.js)を動かし、画面の動きを1つずつ相手に送る。
// 入った側(V=1)は、届いた盤面の写しと動きをそのまま再生し、自分の操作と返事だけを送る。link は src/state/online.ts
const loc=t=>typeof t==='string'?t.replace(/\u0001([01])/g,(_,i)=>+i===V?'あなた':'相手'):t;
const isMon=v=>v&&v.pos!==undefined&&v.owner!==undefined;
const ser=v=>v==null||typeof v!=='object'?v??null:Array.isArray(v)?v.map(ser):v.tx!==undefined?{$d:v.key||v.id}:isMon(v)?{$m:v.u}:v.no!==undefined?{no:v.no,el:v.el,b:v.b?ser(v.b):undefined}:{$c:v.c.id,u:v.u,face:v.face};
const des=(v,reg)=>v==null||typeof v!=='object'?loc(v):Array.isArray(v)?v.map(x=>des(x,reg)):v.$d?BY[v.$d]:v.$m?reg.get(v.$m):v.$c?{c:BY[v.$c],u:v.u,face:v.face}:{no:loc(v.no),el:v.el,b:v.b?des(v.b,reg):undefined};
const FLAGS=['lp','summoned','magic','stop','nodir','traps','fought','main2','more','calls','gone','ren','syu','kak','hyo','kyo','wall','shin','gaku','maku','unmei','omoi','yomi','dai','toki','tane','akari'];
function snap(g){const L=a=>a.map(h=>h.c.id+'.'+h.u).join(),F=a=>a.map(m=>m&&{...m,c:m.c.key||m.c.id,un:m.un?.map(x=>({...x,c:x.c.key||x.c.id})),nomi:m.nomi?.map(x=>({...x,c:x.c.key||x.c.id})),gata:m.gata?.map(x=>({...x,c:x.c.key||x.c.id}))});return JSON.stringify({t:g.turn,a:g.active,x:g.moto?.()||0,r:g.rule||0,P:g.P.map(p=>({o:p.did,f:FLAGS.map(k=>p[k]??0),d:L(p.deck),e:L(p.ex),h:L(p.hand),g:L(p.grave),m:F(p.mon),b:F(p.back),w:p.gate&&{...p.gate,c:p.gate.c.id}}))})}
function apply(g,s,reg){const o=JSON.parse(s),L=t=>t?t.split(',').map(x=>{const i=x.lastIndexOf('.');return{c:BY[x.slice(0,i)],u:+x.slice(i+1)}}):[],F=a=>a.map(m=>{if(!m)return null;const x=reg.get(m.u)||{};for(const k in x)if(!(k in m))delete x[k];Object.assign(x,m,{c:BY[m.c]});if(m.un)x.un=m.un.map(y=>({...y,c:BY[y.c]}));if(m.gata)x.gata=m.gata.map(y=>({...y,c:BY[y.c]}));if(m.nomi)x.nomi=m.nomi.map(y=>({...y,c:BY[y.c]}));reg.set(m.u,x);return x});
 g.turn=o.t;g.active=o.a;g.src=o.x||null;g.rule=o.r||0;o.P.forEach((q,i)=>{const p=g.P[i];FLAGS.forEach((k,j)=>p[k]=q.f[j]);p.did=q.o;p.deck=L(q.d);p.ex=L(q.e);p.hand=L(q.h);p.grave=L(q.g);p.mon=F(q.m);if(p.mon[2]?.c.god)p.mon[1]=p.mon[3]=undefined;p.back=F(q.b);p.gate=q.w?{...q.w,c:BY[q.w.c]}:null})}
const THINK='相手が考えています';
// opt は go と同じ形+ link(通信路)・host・game(何試合目)・foe.deck。終わると go と同じ {win,quit,again,st}
async function goNet(opt){const{link,host}=opt;setup(opt,host?0:1);const say=m=>link.send({...m,n:opt.game});let off;
 try{return await(host?hostGame(opt,link,say,f=>off=f):guestGame(opt,link,say,f=>off=f))}finally{off?.();link.on=null;NET=null}}
async function hostGame(opt,link,say,offs){const tag=opt.game;let dead=false,sent='',q=0;const ask=new Map(),cmds=[];let want=null;
 const g=G=new Game(CARDS,null,AI,undefined,[opt.deck,opt.foe.deck]);g.two=true;window.G=g;
 const die=w=>{if(dead)return;dead=true;g.winner=w;$('#dlg').classList.remove('on');for(const[,r]of ask)r(new Over());want?.(new Over());if(!busy){fail=new Over();resolveTurn()}};
 NET={quit(){quit=true;die(1-V)}};offs(link.onEnd(()=>die(V)));
 const ev=(k,a)=>{const s=snap(g);if(k==='draw'&&s===sent)return;say({k,a:ser(a),s:s===sent?undefined:s});sent=s};
 const from=(f)=>new Promise((res,rej)=>f(v=>v instanceof Over?rej(v):res(v)));
 const remote=async(k,a)=>{const id=++q;ev(k,[id,...a]);phase(THINK);const v=await from(r=>ask.set(id,r));ask.delete(id);if(dead)throw new Over();return v};
 g.ui={auto:false};for(const k of['draw','say','hit','show','fight','clash','reveal','turn','toss','tide','fuse','rally','awake','peel','haunt','remain','under','echo','voice','invade','rise','fate','coins','agaru','yomi','mill','daisho','pay','freeze','shatter','koku','tick','hiraku','kawaru','crack','tane','mezame','nomu','gattai','kabau','akari','kaien','rule','irekae','chikara','saigo','seicho'])g.ui[k]=async(...a)=>{if(dead)throw new Over();ev(k,a);const r=await ui[k](...a.map(loc));if(dead)throw new Over();return r};
 g.ui.yes=async(t,c,i)=>{if(dead)throw new Over();if(i!==V)return!!await remote('yes',[t,c]);ev('think',[]);const r=await ui.yes(loc(t),c,i);if(dead)throw new Over();return r};
 g.ui.pick=async(t,o,i)=>{if(dead)throw new Over();if(i!==V){const r=await remote('pick',[t,o]);return Number.isInteger(r)&&o[r]?r:0}ev('think',[]);const r=await ui.pick(loc(t),o.map(x=>x.no?{...x,no:loc(x.no)}:x),i);if(dead)throw new Over();return r};
 g.ui.over=async w=>{if(!link.dead)say({k:'over',a:[w],s:snap(g)});return ui.over(w)};
 link.on=m=>{if(m.n!==tag)return;if(m.k==='a')ask.get(m.q)?.(m.v);else if(m.k==='quit')die(V);else if(m.k==='c'){if(want){const w=want;want=null;w(m)}else cmds.push(m)}};
 const turn=async(_,p)=>{if(p.i===V)return human(g,p);busy=true;draw();phase('相手のターン');let ask1=true;
  for(;;){if(ask1)ev('go',[]);ask1=true;const c=cmds.shift()||await from(r=>want=r);if(dead)throw new Over();if(c.c==='end')return;if(c.c==='main2'){p.main2=true;ask1=false;continue}
   const m=find(c.u),h=p.hand.find(x=>x.u===c.u),b=p.back.find(x=>x&&x.u===c.u);
   if(c.c==='summon'&&h&&g.canSummon(p,h)){const of=c.of.map(find).filter(x=>x&&g.offer(p).includes(x));if(new Set(of).size===g.need(p,h.c))await g.summon(p,h,!!c.face,of,c.at)}
   else if(c.c==='magic'&&(h?g.canMagic(p,h.c):b&&g.canBack(p,b)))await g.magic(p,h||b,undefined,c.at);
   else if(c.c==='set'&&h&&g.canSet(p,h))await g.set(p,h,c.at);
   else if(c.c==='fuse'){const a=find(c.a),b=find(c.b),f=g.fusions(p).find(f=>f.h.u===c.u&&a!==b&&[f.a,f.b].includes(a)&&[f.a,f.b].includes(b));if(f)await g.fuse(p,f.h,a,b,p.hand.find(h=>h.u===c.x))}
   else if(c.c==='awake'){const a=find(c.a),b=find(c.b),f=g.awakens(p).find(f=>f.h.u===c.u&&(a===b?f.a===a&&f.b===a:[f.a,f.b].includes(a)&&[f.a,f.b].includes(b)));if(f)await g.awake(p,f.h,a,b)}
   else if(c.c==='haunt'){const f=g.haunts(p).find(f=>f.h.u===c.u&&f.a===find(c.a));if(f)await g.haunt(p,f.h,f.a)}
   else if(c.c==='echo'){const f=g.echoes(p).find(f=>f.h.u===c.u&&f.a===find(c.a)&&f.g.c.id===[...p.hand,...p.grave].find(x=>x.u===c.g)?.c.id);if(f)await g.echo(p,f.h,f.a,f.g)}
   else if(c.c==='invade'){const f=g.invades(p).find(f=>f.h.u===c.u&&f.a===find(c.a)&&f.b===find(c.b));if(f)await g.invade(p,f.h,f.a,f.b)}
   else if(c.c==='fate'){const f=g.fates(p).find(f=>f.h.u===c.u&&f.a===find(c.a));if(f)await g.fate(p,f.h,f.a)}
   else if(c.c==='koku'&&h&&g.canKoku(p,h))await g.koku(p,h);
   else if(c.c==='yomi'){const r=g.yomis(p).find(r=>r.h.c.id===c.id);if(r)await g.yomi(p,r.h)}
   else if(c.c==='daisho'){const f=g.dais(p).find(f=>f.h.u===c.u&&f.a===find(c.a));if(f&&c.n>=0&&c.n<=g.daiMax(p,f.a))await g.daisho(p,f.h,f.a,c.n|0)}
   else if(c.c==='peel'&&m&&g.ctrl(m)===p&&g.canPeel(p,m))await g.peel(p,m);
   else if(c.c==='rally'){const r=g.rallies(p).find(r=>r.h.u===c.u);if(r)await g.rally(p,r.h,c.at)}
   else if(c.c==='flip'&&m&&g.ctrl(m)===p&&g.canTurn(p,m))await g.flip(p,m);
   else if(c.c==='attack'&&m&&g.ctrl(m)===p&&g.canAttack(p,m)){const t=c.t?find(c.t):null,ts=g.targets(p);if(t?ts.includes(t):!ts.length||g.sneak(p,m))await g.attack(p,m,t)}}};
 await g.run(turn);return opt.res}
function guestGame(opt,link,say,offs){const tag=opt.game;return new Promise(res=>{const reg=new Map(),q=[];let run=false,pend=null,done=false;
 const g=G=Object.assign(Object.create(Game.prototype),{C:CARDS,ui,ai:AI,rnd:Math.random,two:true,uid:1e9,turn:0,active:0,winner:null,P:[0,1].map(i=>({i,lp:START,deck:[],ex:[],ren:0,syu:0,kak:0,hyo:0,kyo:0,shin:0,hand:[],mon:Array(SLOTS).fill(null),back:Array(SLOTS).fill(null),grave:[],gate:null}))});window.G=g;
 const over=async w=>{if(done)return;done=true;document.querySelector('#dlg').classList.remove('on');await ui.over(w);res(opt.res)};
 NET={quit(){quit=true;say({k:'quit'});over(1-V)}};offs(link.onEnd(()=>{if(!q.some(m=>m.k==='over'))over(V)}));
 // 操作は送るだけ。次の「go」が届いたら、また自分で動かせる
 const cmd=(c,o)=>new Promise(r=>{pend=r;say({k:'c',c,...o})});
 Object.assign(g,{summon:(p,h,face,of,at)=>cmd('summon',{u:h.u,face,of:of.map(m=>m.u),at}),magic:(p,h,a,at)=>cmd('magic',{u:h.u,at}),set:(p,h,at)=>cmd('set',{u:h.u,at}),fuse:(p,h,a,b,x)=>cmd('fuse',{u:h.u,a:a.u,b:b.u,x:x?.u}),rally:(p,h,at)=>cmd('rally',{u:h.u,at}),awake:(p,h,a,b)=>cmd('awake',{u:h.u,a:a.u,b:b.u}),haunt:(p,h,a)=>cmd('haunt',{u:h.u,a:a.u}),echo:(p,h,a,x)=>cmd('echo',{u:h.u,a:a.u,g:x.u}),invade:(p,h,a,b)=>cmd('invade',{u:h.u,a:a.u,b:b.u}),koku:(p,h)=>cmd('koku',{u:h.u}),yomi:(p,h)=>cmd('yomi',{id:h.c.id}),daisho:(p,h,a,n)=>cmd('daisho',{u:h.u,a:a.u,n}),fate:(p,h,a)=>cmd('fate',{u:h.u,a:a.u}),peel:(p,m)=>cmd('peel',{u:m.u}),flip:(p,m)=>cmd('flip',{u:m.u}),attack:(p,m,t)=>cmd('attack',{u:m.u,t:t?.u}),toMain2(p){p.main2=true;say({k:'c',c:'main2'})}});
 const go=async()=>{while(q.length&&!done){const m=q.shift();if(m.s)apply(g,m.s,reg);const a=des(m.a||[],reg);
  if(m.k==='go'){if(pend){const r=pend;pend=null;r()}else human(g,g.P[V]).then(()=>{if(!done)say({k:'c',c:'end'})},()=>{})}
  else if(m.k==='think'){draw();phase(THINK)}
  else if(m.k==='yes'||m.k==='pick'){draw();const v=await ui[m.k](a[1],a[2],V);if(!done)say({k:'a',q:a[0],v})}
  else if(m.k==='over')return over(a[0]);
  else await ui[m.k](...a)}run=false};
 link.on=m=>{if(m.n!==tag)return;q.push(m);if(!run){run=true;go()}}})}
