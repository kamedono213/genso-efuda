// 効果音とBGM。mp3はデジモンカード、合成音はデュエマアプリの作りを流用。BGMは魔王魂(https://maou.audio/)
const SE=(()=>{let ctx=null;const buf={},V='?v=7',on={se:get('ge_se'),bgm:get('ge_bgm')},vol={se:num('ge_vse',.7),bgm:num('ge_vbgm',.35)};
 function num(k,d){try{const v=localStorage.getItem(k);return v===null?d:+v}catch{return d}}
 function get(k){try{return localStorage.getItem(k)!=='0'}catch{return true}}
 const names=['attack','break','coin','damege','death','doss','drow','legend','seisei','select','shuffle','through','win'];
 // iPhoneは最初にさわった時でないと音が出せない
 function unlock(){try{if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ctx=new C();for(const n of names)fetch(`audio/${n}.mp3${V}`).then(r=>r.arrayBuffer()).then(a=>new Promise((s,f)=>ctx.decodeAudioData(a,s,f))).then(b=>buf[n]=b).catch(()=>{})}if(ctx.state!=='running')ctx.resume()}catch{}}
 addEventListener('pointerdown',unlock,true);addEventListener('touchend',unlock,true);
 function clip(n,v=.6){if(!on.se||!ctx||!buf[n])return;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf[n];g.gain.value=v*vol.se*1.4;s.connect(g).connect(ctx.destination);s.start()}
 function tone(f,d,type='sine',v=.12,at=0,to=0){if(!on.se||!ctx||!vol.se)return;v*=vol.se*1.4;const t=ctx.currentTime+at,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+d+.02)}
 // シュルルルル(細かい音を並べて、へる時は下がり・ふえる時は上がる)→ピコン!
 function roll(sec,up){const n=Math.round(sec/.034);for(let i=0;i<n;i++){const k=i/n,f=up?700*Math.pow(2.2,k):1500*Math.pow(.45,k);tone(f*(i%2?1.12:1),.03,'square',.035,i*.034);if(i%2===0)tone(f*2.02,.022,'triangle',.03,i*.034)}
  tone(1319,.09,'triangle',.2,sec+.02);tone(1976,.4,'triangle',.22,sec+.1);tone(3952,.25,'sine',.05,sec+.1)}
 const bgm=new Audio();bgm.loop=true;bgm.volume=vol.bgm*.6;let want='';
 function music(n){want=n;if(!n||!on.bgm||!vol.bgm){bgm.pause();return}const u=`audio/${n}.mp3`;if(!bgm.src.endsWith(u))bgm.src=u;bgm.play().catch(()=>{})}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)bgm.pause();else if(want)music(want)});
 const P={tap:()=>tone(560,.045,'triangle',.09),summon:()=>clip('seisei',.7),big:()=>clip('legend',.75),magic:()=>clip('select',.65),trap:()=>{tone(260,.16,'sawtooth',.11);clip('through',.6)},attack:()=>clip('attack',.65),direct:()=>clip('doss',.8),damage:()=>clip('damege',.6),destroy:()=>clip('death',.55),smash:()=>clip('break',.65),draw:()=>clip('drow',.6),shuffle:()=>clip('shuffle',.6),coin:()=>clip('coin',.6),win:()=>clip('win',.75),
  set:()=>{tone(380,.05,'square',.08);tone(300,.08,'sine',.11,.04)},flip:()=>tone(360,.07,'square',.08,0,620),end:()=>{tone(440,.06,'sine',.1);tone(330,.09,'sine',.08,.05)},
  mine:()=>{tone(700,.08,'sine',.1);[990,1320,1760].forEach((f,i)=>tone(f,.14,'triangle',.11,.09+i*.05))},foe:()=>{tone(260,.16,'sawtooth',.09);tone(180,.22,'square',.07,.08)},lose:()=>[420,360,300,260].forEach((f,i)=>tone(f,.26,'sine',.12,i*.12)),quake:()=>{for(let i=0;i<9;i++)tone(48+(i%3)*9,.2,'sawtooth',.09+i*.012,i*.14);clip('doss',.35)},gate:()=>{clip('doss',.8);tone(70,.9,'sawtooth',.12,0,38);tone(520,1,'sine',.05,.1,1400)},roar:()=>{tone(210,.5,'sawtooth',.13,0,62);tone(330,.34,'square',.05,.03,90);tone(96,.45,'triangle',.16,.05,44)},water:()=>{tone(300,.3,'sine',.14,0,900);tone(520,.22,'triangle',.08,.08,1300);tone(980,.12,'sine',.07,.2,1500)},poison:()=>tone(160,.38,'sawtooth',.12,0,55)};
 function setVol(k,v){vol[k]=v;try{localStorage.setItem('ge_v'+k,v)}catch{}if(k==='bgm'){bgm.volume=v*.6;if(!v||bgm.paused)music(want)}}
 return{vol,setVol,play:n=>P[n]?.(),roll,music,on,toggle(k){on[k]=!on[k];try{localStorage.setItem('ge_'+k,on[k]?'1':'0')}catch{}if(k==='bgm')music(want);return on[k]}}})();
