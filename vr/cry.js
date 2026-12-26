// 鳴き声。全部プログラムで合成した音(録音した物は使っていない)。体の種類×大きさ×場面で変わり、その子のいる方向から聞こえる
// 場面: call=出た時 atk=攻撃 hurt=痛い die=やられた win=勝った idle=待っている時
const R0=22050,has=typeof OfflineAudioContext!=='undefined';
// 1つの声: d=長さ f=[[時,高さ]..] o=波の形 am=[ふるえの速さ,深さ] vib=[速さ,幅] fm=[割合,深さ] n=息(音量) nf=[[時,高さ]..]息の高さ nq  fo=[口の形の高さ,鋭さ,量].. fk=口の開き方[[時,倍]..] ds=にごり at=立ち上がり rep=くり返し[回数,間,下がり]
const V={
 ryu:{d:1.15,f:[[0,74],[.18,128],[.55,104],[1,52]],o:'sawtooth',am:[27,.55],n:.5,nf:[[0,500],[.3,1500],[1,300]],nq:.8,fo:[[430,4,1],[950,5,.7],[2300,4,.25]],fk:[[0,.7],[.25,1.3],[1,.6]],ds:5,sub:.6},
 kemono:{d:.5,f:[[0,190],[.2,330],[1,140]],o:'sawtooth',am:[46,.35],n:.3,nf:[[0,900],[1,500]],nq:1,fo:[[620,5,1],[1250,6,.8],[2700,5,.3]],fk:[[0,.6],[.3,1.25],[1,.7]],ds:3,big:{d:.95,f:[[0,88],[.25,150],[1,62]],am:[31,.5],sub:.5}},
 tori:{d:.55,f:[[0,1250],[.15,2300],[.5,1750],[1,1050]],o:'triangle',vib:[31,.09],am:[62,.4],n:.22,nf:[[0,3200],[1,2400]],nq:2,fo:[[1900,2,1],[3300,3,.6]],ds:2,big:{d:.85,f:[[0,620],[.2,1250],[.6,980],[1,520]]}},
 mushi:{d:.6,f:[[0,2100],[.5,2500],[1,2000]],o:'square',am:[43,1],vib:[9,.04],n:.3,nf:[[0,5200],[1,4600]],nq:3,fo:[[2600,5,1],[4700,5,.7]],ds:1,big:{d:.8,f:[[0,900],[.5,1150],[1,800]],am:[29,1],fo:[[1300,4,1],[3100,5,.7]]}},
 hebi:{d:.95,f:[[0,120],[1,80]],o:'sawtooth',v:.12,am:[23,.7],n:1.5,nf:[[0,3600],[.25,6200],[1,4200]],nq:1.6,fo:[[700,3,1]],at:.12,big:{f:[[0,64],[.3,86],[1,46]],v:.6,n:1.1,ds:4,nf:[[0,2400],[.3,4600],[1,2600]]}},
 sakana:{d:.42,f:[[0,330],[.5,760],[1,420]],o:'sine',vib:[14,.12],n:.25,nf:[[0,700],[1,1800]],nq:4,rep:[3,.11,1.16],big:{d:1.5,f:[[0,170],[.3,330],[.65,240],[1,120]],vib:[5.5,.05],o:'triangle',n:.12,sub:.4,rep:null}},
 hito:{d:.34,f:[[0,170],[.2,215],[1,130]],o:'sawtooth',n:.35,nf:[[0,1500],[1,900]],nq:.8,fo:[[720,7,1],[1180,8,.7],[2600,7,.3]],fk:[[0,.7],[.25,1.05],[1,.85]],ds:1.5},
 kyojin:{d:1,f:[[0,72],[.2,104],[1,56]],o:'sawtooth',am:[19,.35],n:.28,nf:[[0,400],[1,250]],nq:1,fo:[[360,6,1],[760,7,.7],[2200,5,.15]],fk:[[0,.75],[.3,1.2],[1,.7]],ds:3.5,sub:.7},
 kikai:{d:.6,f:[[0,150],[.3,300],[.34,220],[1,220]],o:'square',fm:[2.76,1.6],am:[17,.3],n:.12,nf:[[0,3000],[1,1200]],nq:5,fo:[[900,2,1],[2400,4,.6]],ds:1.5,big:{d:.95,f:[[0,58],[.35,120],[.4,86],[1,80]]}},
 rei:{d:1.15,f:[[0,330],[.4,560],[1,250]],o:'sine',vib:[5.2,.045],n:.35,nf:[[0,700],[.5,1500],[1,600]],nq:6,at:.3,oc:.35,big:{f:[[0,150],[.4,250],[1,105]]}},
 tama:{d:.38,f:[[0,1046],[1,1046]],o:'sine',fm:[3.5,.8],n:.04,nf:[[0,6000],[1,6000]],nq:3,rep:[3,.085,1.26],tail:1,big:{f:[[0,523],[1,523]]}},
 shoku:{d:.7,f:[[0,58],[.5,92],[1,50]],o:'sawtooth',n:.5,nf:[[0,2600],[1,3800]],nq:1.2,fo:[[640,9,1],[1500,9,.8]],fk:[[0,.8],[.5,1.35],[1,.75]],at:.08},
 nuru:{d:.45,f:[[0,210],[.4,95],[1,170]],o:'sine',n:.8,nf:[[0,1400],[.5,350],[1,1100]],nq:3,rep:[2,.17,.86]},
 kaeru:{d:.2,f:[[0,118],[.4,150],[1,105]],o:'sawtooth',am:[52,.85],n:.1,nf:[[0,900],[1,900]],nq:1,fo:[[560,6,1],[1350,8,.9]],ds:2,rep:[2,.23,1.06]},
 kame:{d:.85,f:[[0,96],[.3,112],[1,66]],o:'triangle',am:[13,.5],n:.35,nf:[[0,600],[1,350]],nq:1.5,fo:[[330,5,1],[820,6,.5]],at:.12,sub:.3},
 hone:{d:.055,f:[[0,1350],[1,820]],o:'square',n:.5,nf:[[0,2600],[1,1700]],nq:5,fo:[[1500,6,1],[3100,6,.7]],rep:[7,.062,.95],moan:1},
 akuma:{d:.17,f:[[0,300],[.3,340],[1,190]],o:'sawtooth',am:[58,.35],n:.4,nf:[[0,1500],[1,900]],nq:1,fo:[[680,6,1],[1500,7,.8],[2900,6,.3]],ds:4,rep:[4,.15,.9],big:{d:.26,f:[[0,120],[.3,140],[1,72]],rep:[4,.23,.92],sub:.5}},
};
// 場面ごとの変え方: 長さ・高さ・音の高さの曲がり・大きさ
const MODE={call:{d:1,p:1,v:.9},atk:{d:.62,p:1.12,v:1,at:.4},hurt:{d:.42,p:1.42,v:.85,fall:.62,at:.25,r:.5},die:{d:1.25,p:.94,v:.85,fall:.42},win:{d:1.2,p:1.05,v:.8,rise:1.12},idle:{d:.55,p:.9,v:.34,r:.5}};
const curve=(P,t0,d,pts,m=1)=>{pts.forEach(([k,v],i)=>i?P.exponentialRampToValueAtTime(Math.max(1,v*m),t0+k*d):P.setValueAtTime(Math.max(1,v*m),t0))};
let NB=null;const noise=c=>{if(!NB){NB=new Float32Array(R0*2);let s=1;for(let i=0;i<NB.length;i++){s=s*16807%2147483647;NB[i]=s/1073741823.5-1}}const b=c.createBuffer(1,NB.length,R0);b.copyToChannel(NB,0);return b};
const shp=a=>{const n=512,c=new Float32Array(n);for(let i=0;i<n;i++)c[i]=Math.tanh((i/(n/2)-1)*a)/Math.tanh(a);return c};
export function render(kind,mode,big){let v=V[kind]||V.kemono;if(big&&v.big)v={...v,...v.big};const m=MODE[mode],rep=v.rep?[Math.max(1,Math.round(v.rep[0]*(m.r||1)*(mode==='die'?1.3:1))),v.rep[1],v.rep[2]]:[1,0,1],d=v.d*m.d*(v.rep&&mode==='die'?1.3:1),L=d+(rep[0]-1)*rep[1]*1.15+(v.tail?.7:0)+(v.moan?.5:0)+.08,c=new OfflineAudioContext(1,Math.ceil(R0*L),R0),o=c.createGain();o.gain.value=.5;
 const cp=c.createDynamicsCompressor();cp.threshold.value=-16;cp.ratio.value=5;o.connect(cp).connect(c.destination);const nb=noise(c);
 const one=(t,pm,vol,v)=>{const D=d+(v.tail||0)*.55,env=c.createGain(),at=Math.max(.006,(v.at||.03)*(m.at||1));env.gain.setValueAtTime(.0001,t);env.gain.linearRampToValueAtTime(vol,t+Math.min(at,D*.4));if(!v.tail)env.gain.setValueAtTime(vol,t+D*.55);env.gain.exponentialRampToValueAtTime(.0008,t+D);env.connect(o);
  const vs=c.createGain();vs.gain.value=v.v??1;let mix=vs;const pts=v.f.map(([k,f])=>[k,f*pm*(m.fall?Math.pow(m.fall,k):1)*(m.rise?Math.pow(m.rise,k):1)]);
  const os=(type,mul,g)=>{const q=c.createOscillator(),w=c.createGain();q.type=type;curve(q.frequency,t,D,pts,mul);w.gain.value=g;if(v.vib){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=v.vib[0];lg.gain.value=pts[1][1]*mul*v.vib[1];l.connect(lg).connect(q.frequency);l.start(t);l.stop(t+D)}if(v.fm){const l=c.createOscillator(),lg=c.createGain();curve(l.frequency,t,D,pts,mul*v.fm[0]);lg.gain.value=pts[1][1]*mul*v.fm[1];l.connect(lg).connect(q.frequency);l.start(t);l.stop(t+D)}q.connect(w).connect(vs);q.start(t);q.stop(t+D)};
  os(v.o,1,.6);if(v.o==='sawtooth')os('sawtooth',1.012,.35);if(v.sub)os('square',.5,v.sub*.45);if(v.oc){os('sine',2.01,v.oc);os('sine',1.5,v.oc*.6)}
  if(v.am){const a=c.createGain(),l=c.createOscillator(),lg=c.createGain();a.gain.value=1-v.am[1]/2;l.type=v.am[1]>.9?'square':'sawtooth';l.frequency.setValueAtTime(v.am[0]*1.15,t);l.frequency.linearRampToValueAtTime(v.am[0]*.75,t+D);lg.gain.value=v.am[1]/2;l.connect(lg).connect(a.gain);l.start(t);l.stop(t+D);mix.connect(a);mix=a}
  if(v.ds){const w=c.createWaveShaper();w.curve=shp(v.ds);mix.connect(w);mix=w}
  if(v.fo){const s=c.createGain();for(const[f,Q,g]of v.fo){const b=c.createBiquadFilter(),w=c.createGain();b.type='bandpass';b.Q.value=Q*.6;curve(b.frequency,t,D,v.fk||[[0,1],[1,1]],f*Math.sqrt(m.p));w.gain.value=g*2.1;mix.connect(b).connect(w).connect(s)}const dry=c.createGain();dry.gain.value=.16;mix.connect(dry).connect(s);mix=s}mix.connect(env);
  if(v.n){const s=c.createBufferSource(),b=c.createBiquadFilter(),w=c.createGain();s.buffer=nb;s.loop=true;b.type='bandpass';b.Q.value=v.nq||1;curve(b.frequency,t,D,v.nf);w.gain.value=v.n;s.connect(b).connect(w).connect(env);s.start(t,(t*.37)%1.5);s.stop(t+D)}};
 for(let i=0;i<rep[0];i++)one(i*rep[1]*(1+i*.03),m.p*Math.pow(rep[2],i),m.v,v);
 if(v.moan)one(.1,m.p,m.v*.45,{...V.rei,big:null,f:[[0,210],[.4,260],[1,130]]});return c.startRendering()}
const hash=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))%9973;return h/9973};
const SF={fire:[['n',.75,420,1500,.8,.7],['n',.5,2400,900,.25,1,.05],['sawtooth',.6,70,45,.12]],dark:[['sine',.6,220,48,.35],['n',.55,300,1600,.35,4],['triangle',.5,331,60,.14,0,.05]],guard:[['triangle',.5,1320,1240,.22],['sine',.7,1980,1900,.12],['n',.12,3000,1800,.5,1]],wing:[['n',.2,300,900,.55,1.2],['n',.22,260,800,.5,1.2,.17]],dash:[['n',.22,700,1900,.35,1.2]],stomp0:[['sine',.16,85,40,.35],['n',.1,300,120,.3,1]]};let nz=null;
export function cries(){let ctx=null;const buf={},on=()=>SE.on.se&&SE.vol.se>0;let n=0,last=0;
 const get=(k,m,b)=>buf[k+m+b]??=render(k,m,b).then(x=>{// そろった大きさにする
  const a=x.getChannelData(0);let p=0,q=0;for(const s of a){p=Math.max(p,Math.abs(s));q+=s*s}const g=Math.min(.9/(p||1),.2/(Math.sqrt(q/a.length)||1));for(let i=0;i<a.length;i++)a[i]*=g;return x}).catch(()=>null);
 return{
  open(){try{ctx??=new(window.AudioContext||window.webkitAudioContext)();ctx.resume()}catch{}},
  // 先に作っておく(出た時に待たない)
  warm(k,S){if(!has)return;for(const m of['call','atk','hurt','die','win','idle'])get(k,m,S>1.3?1:0)},
  ear(p,f){if(!ctx)return;const l=ctx.listener;if(l.positionX){l.positionX.value=p.x;l.positionY.value=p.y;l.positionZ.value=p.z;l.forwardX.value=f.x;l.forwardY.value=f.y;l.forwardZ.value=f.z;l.upY.value=1;l.upZ.value=0}else{l.setPosition(p.x,p.y,p.z);l.setOrientation(f.x,f.y,f.z,0,1,0)}},
  // who={kind,S,id} p=場所(世界)
  play(who,mode,p,vol=1){this.log?.push([who.id,mode]);if(!ctx||!on()||n>5)return;const S=who.S||1,b=S>1.3?1:0;if(mode==='idle'&&ctx.currentTime-last<3)return;last=ctx.currentTime;
   get(who.kind,mode,b).then(x=>{if(!x||!ctx)return;const s=ctx.createBufferSource(),g=ctx.createGain(),q=ctx.createPanner();s.buffer=x;s.playbackRate.value=(.86+hash(who.id)*.3)*(S>5?.62:b?Math.pow(1.7/S,.3):Math.pow(.92/S,.35))*(1+(Math.random()-.5)*.05);g.gain.value=vol*SE.vol.se*(mode==='idle'?.3:.85);q.panningModel='HRTF';q.distanceModel='inverse';q.refDistance=2.5;q.rolloffFactor=.7;if(q.positionX){q.positionX.value=p.x;q.positionY.value=p.y;q.positionZ.value=p.z}else q.setPosition(p.x,p.y,p.z);n++;s.onended=()=>{n--;q.disconnect()};s.connect(g).connect(q).connect(ctx.destination);s.start()})},
  // 足りない効果音も合成: 炎・闇・たて・はばたき・ふみこみ・足音
  sfx(n){const v=SF[n];if(!v)return false;if(!ctx||!on())return true;const t=ctx.currentTime,o=ctx.createGain();o.gain.value=SE.vol.se;o.connect(ctx.destination);
   for(const[ty,d,f0,f1,g,q,at=0]of v){const e=ctx.createGain();e.gain.setValueAtTime(.0001,t+at);e.gain.linearRampToValueAtTime(g,t+at+Math.min(.05,d*.2));e.gain.exponentialRampToValueAtTime(.0005,t+at+d);e.connect(o);let s;if(ty==='n'){s=ctx.createBufferSource();s.buffer=nz??=noise(ctx);s.loop=true;const b=ctx.createBiquadFilter();b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f0,t+at);b.frequency.exponentialRampToValueAtTime(f1,t+at+d);s.connect(b).connect(e)}else{s=ctx.createOscillator();s.type=ty;s.frequency.setValueAtTime(f0,t+at);s.frequency.exponentialRampToValueAtTime(f1,t+at+d);s.connect(e)}s.start(t+at);s.stop(t+at+d)}return true},
  close(){ctx?.close();ctx=null}}}
