// 効果音とBGM。mp3はデジモンカード、合成音はデュエマアプリの作りを流用。BGMは credits.md の3つの作者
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
 // ---- BGM(PeriTune・甘茶の音楽工房・Kevin MacLeod)。モンレリだけの38曲。場面ごとに順番をまぜて、ひと回りするまで同じ曲は出さない。使う曲だけを、その時に読む
 // 曲を足す時は、下の表に名前を足すだけでよい(自作ゲーム/_BGM倉庫/曲一覧.md)。ほかのゲームの曲は使わない
 const BG={title:'peri_overworld peri_overworld4',
  home:'peri_market peri_harvest peri_pastorale amacha_inishienohiseki',
  shop:'peri_tavern kevin_village_consort peri_bazaar',
  deck:'peri_strategy4 peri_strategy',
  town:'peri_overworld5 peri_seanchas',
  ruin:'peri_lost_place2 peri_labyrinth peri_solemnity2 kevin_enter_the_maze',
  battle:'peri_fight peri_fight2 peri_battlefield peri_battlefield2 peri_raid amacha_kiheisen amacha_ryuukihei kevin_the_descent kevin_crossing_the_chasm amacha_icarusnotsuiraku',
  boss:'peri_dramatic peri_dramatic3 kevin_death_and_axes',
  kami:'peri_valiant peri_epicbattle',
  pinch:'peri_crisis peri_dramatic4',
  win:'peri_strategy2 kevin_mighty_and_meek',
  lose:'peri_deep_woods amacha_akinoayumi'};
 for(const k in BG)BG[k]=BG[k].split(' ');
 const SLOW={}; // ゆっくり低く鳴らす場面
 // 終わりに音の無い所がある曲(秒)。その分だけ早く、つぎの曲へ進む
 const TL={};
 const bgm=new Audio();let scene='',cur='',f=1,ft=0,rests=false,pre=null,left={};try{left=JSON.parse(localStorage.getItem('ge_bag')||'{}')||{}}catch{}
 const lv=()=>{bgm.volume=Math.min(1,Math.max(0,vol.bgm*f))},okay=()=>!!scene&&on.bgm&&vol.bgm>0&&!rests&&!document.hidden;
 // つぎの曲をのぞく(take で取る)。残りが無くなったら、まぜなおす。今の曲とは続けない
 const next=(k,take)=>{let l=Array.isArray(left[k])?left[k].filter(x=>BG[k].includes(x)):[];if(!l.length||(l.length===1&&l[0]===cur&&BG[k].length>1)){l=[...BG[k]];for(let i=l.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[l[i],l[j]]=[l[j],l[i]]}}if(l[0]===cur&&l.length>1)l.push(l.shift());const n=l[0];if(take)l.shift();left[k]=l;if(take)try{localStorage.setItem('ge_bag',JSON.stringify(left))}catch{}return n};
 // 音の大きさをなめらかに変える(iPhoneは大きさを変えられないので、そのまま切りかわる)
 const fade=(to,ms,done)=>{clearInterval(ft);const a=f,t=performance.now();ft=setInterval(()=>{const k=Math.min(1,(performance.now()-t)/ms);f=a+(to-a)*k;lv();if(k>=1){clearInterval(ft);done?.()}},40)};
 const play=()=>{if(okay())bgm.play().catch(()=>{});else bgm.pause()};
 const start=()=>{cur=next(scene,true);pre=null;bgm.src=`audio/bgm/${cur}.mp3`;bgm.preservesPitch=bgm.webkitPreservesPitch=false;bgm.defaultPlaybackRate=bgm.playbackRate=SLOW[scene]||1;f=.05;lv();play();fade(1,700)};
 /** 場面を変える。同じ場面なら今の曲のまま。'' で止める */
 function music(k){if(k&&!BG[k]){if(k==='win'||k==='lose')k='';else return play()}if(k===scene){play();return}const was=scene;scene=k;rests=false;if(was&&k&&!bgm.paused&&f===1&&BG[k].includes(cur)&&!SLOW[was]&&!SLOW[k])return;if(!k)return fade(0,350,()=>bgm.pause());if(!was||bgm.paused)start();else fade(0,450,start)}
 /** 少しの間だけ止める・もどす(テレビ・声の聞きとり)。もどした時は同じ曲の続き */
 function rest(b){rests=b;play()}
 bgm.addEventListener('ended',()=>{if(scene)start()});
 bgm.addEventListener('error',()=>{if(scene&&cur&&bgm.error)setTimeout(()=>{if(scene&&bgm.error)start()},4000)});
 bgm.addEventListener('timeupdate',()=>{const r=bgm.duration-bgm.currentTime-(TL[cur]||0);if(!(r<18)||!scene)return;if(!pre){pre=new Audio();pre.preload='auto';pre.src=`audio/bgm/${next(scene)}.mp3`}if(r<=.05&&TL[cur])return start();if(r<1.6&&f===1)fade(0,1500)});
 document.addEventListener('visibilitychange',play);
 const P={heal:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.3,'sine',.1,i*.06)),spell:()=>clip('select',.65),through:()=>clip('through',.6),break:()=>clip('break',.65),tap:()=>tone(560,.045,'triangle',.09),summon:()=>clip('seisei',.7),big:()=>clip('legend',.75),magic:()=>clip('select',.65),trap:()=>{tone(260,.16,'sawtooth',.11);clip('through',.6)},attack:()=>clip('attack',.65),direct:()=>clip('doss',.8),damage:()=>clip('damege',.6),destroy:()=>clip('death',.55),smash:()=>clip('break',.65),draw:()=>clip('drow',.6),shuffle:()=>clip('shuffle',.6),coin:()=>clip('coin',.6),win:()=>clip('win',.75),
  drum:()=>{tone(120,.22,'sine',.3,0,55);tone(210,.05,'triangle',.12)},bone:()=>[0,.05,.09,.15].forEach((a,i)=>tone([1250,980,1420,860][i],.035,'square',.05,a)),bell:()=>{tone(660,1,'sine',.14);tone(1330,.7,'sine',.07);tone(1985,.4,'triangle',.03)},moan:()=>{tone(300,.7,'sine',.12,0,150);tone(306,.7,'triangle',.06,.03,146)},
  munch:()=>{for(const a of[0,.12]){tone(240,.06,'square',.07,a,95);tone(1100,.03,'triangle',.06,a,380);tone(520,.04,'sine',.06,a+.02,180)}},grow:()=>[392,494,587,784,988,1175].forEach((f,i)=>tone(f,.24,'triangle',.1,i*.075)),
  set:()=>{tone(380,.05,'square',.08);tone(300,.08,'sine',.11,.04)},flip:()=>tone(360,.07,'square',.08,0,620),end:()=>{tone(440,.06,'sine',.1);tone(330,.09,'sine',.08,.05)},
  hibiki:()=>{tone(523,.5,'sine',.13,0,527);tone(784,.5,'sine',.11,.05,779);tone(1568,.3,'triangle',.05,.1)},mine:()=>{tone(700,.08,'sine',.1);[990,1320,1760].forEach((f,i)=>tone(f,.14,'triangle',.11,.09+i*.05))},foe:()=>{tone(260,.16,'sawtooth',.09);tone(180,.22,'square',.07,.08)},lose:()=>[420,360,300,260].forEach((f,i)=>tone(f,.26,'sine',.12,i*.12)),beam:()=>{tone(500,.12,'square',.07,0,1700);tone(1700,.34,'sawtooth',.09,.1,900);tone(850,.34,'square',.05,.1,450)},crack:()=>{for(let i=0;i<6;i++)tone(1500-i*170,.03,'square',.08,i*.045,500)},shatter:()=>{clip('break',.9);for(let i=0;i<6;i++)tone(900+i*260,.16,'triangle',.07,.04+i*.03,2200)},peel:()=>{[880,1320,1760].forEach((f,i)=>tone(f,.16,'triangle',.12,i*.05,f*1.4))},rally:()=>[392,523,659,784].forEach((f,i)=>{tone(f,i===3?.4:.12,'square',.09,i*.11);tone(f*1.5,i===3?.4:.12,'triangle',.08,i*.11)}),march:()=>{for(let i=0;i<4;i++){tone(110,.09,'square',.16,i*.13,60);tone(300,.03,'square',.05,i*.13)}},cog:()=>{for(let i=0;i<7;i++)tone(i%2?620:480,.03,'square',.07,i*.055)},bolt:()=>{tone(1800,.09,'sawtooth',.12,0,200);tone(70,.5,'sawtooth',.16,.03,34);clip('doss',.3)},ice:()=>{clip('break',.8);for(let i=0;i<7;i++)tone(1800+i*330%1500,.12,'triangle',.07,i*.03,900)},wave:()=>{for(let i=0;i<10;i++)tone(130+i*22,.22,'sawtooth',.05,i*.045,70);tone(240,.6,'sine',.12,0,90)},stomp:()=>{clip('doss',.7);tone(62,.22,'sine',.25,0,34)},grow:()=>{for(let i=0;i<9;i++)tone(180+i*46,.12,'triangle',.09,i*.045,240+i*60)},wind:()=>{clip('through',.7);tone(420,.4,'sine',.07,0,1100)},fuse:()=>{for(let i=0;i<8;i++)tone(330*Math.pow(1.12,i),.1,'triangle',.1,i*.05)},one:()=>{for(let i=0;i<5;i++)tone(520+i*130,.07,'triangle',.08,i*.03);tone(130,.5,'sine',.16,.2,520);setTimeout(()=>clip('seisei',.6),240)},breath:()=>{tone(90,.5,'sawtooth',.13,0,240);for(let i=0;i<9;i++)tone(500+i%3*260,.05,'square',.035,i*.035,160)},quake:()=>{for(let i=0;i<9;i++)tone(48+(i%3)*9,.2,'sawtooth',.09+i*.012,i*.14);clip('doss',.35)},gate:()=>{clip('doss',.8);tone(70,.9,'sawtooth',.12,0,38);tone(520,1,'sine',.05,.1,1400)},roar:()=>{tone(210,.5,'sawtooth',.13,0,62);tone(330,.34,'square',.05,.03,90);tone(96,.45,'triangle',.16,.05,44)},water:()=>{tone(300,.3,'sine',.14,0,900);tone(520,.22,'triangle',.08,.08,1300);tone(980,.12,'sine',.07,.2,1500)},poison:()=>tone(160,.38,'sawtooth',.12,0,55)};
 function setVol(k,v){vol[k]=v;try{localStorage.setItem('ge_v'+k,v)}catch{}if(k==='bgm'){lv();play()}}
 return{vol,setVol,rest,el:bgm,TL,now:()=>({scene,cur,on:!bgm.paused,rest:rests}),BG,play:n=>P[n]?.(),roll,music,on,toggle(k){on[k]=!on[k];try{localStorage.setItem('ge_'+k,on[k]?'1':'0')}catch{}if(k==='bgm')play();return on[k]}}})();
