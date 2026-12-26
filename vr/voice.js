// 声の指示。いまは「ターン終了」だけ。使えない端末では ok=false で、🎤は出さない
import{set,keep}from'./prefs.js';
const C=window.SpeechRecognition||window.webkitSpeechRecognition;
export const has=!!C;
const kana=t=>t.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[\s、。・!！?？ー]/g,'').toLowerCase();
// 「ターン」と「おわり」の両方が聞こえた時だけ(片方だけでは動かさない)
export const isEnd=t=>{const k=kana(t);return/(た[あぁ]?ん|番|turn)(を|は|の|が)?(終|しゅう|おわ|おし|えんど|end)/.test(k)&&!/(ない|しないで|まだ|まって|待って)/.test(k)};
const WHY={'not-allowed':'マイクがゆるされていません','service-not-allowed':'このブラウザーでは声が使えません','audio-capture':'マイクが見つかりません','network':'インターネットにつながりません','no-speech':'声が聞こえませんでした','language-not-supported':'日本語に対応していません'};
// cb.text(文字,決まりか) cb.hit() cb.err(わけ) cb.end()
export function listen(cb){if(!C)return null;let r,hit=false,done=false;try{r=new C()}catch{cb.err?.('声が使えません');return null}
 r.lang='ja-JP';r.interimResults=true;r.maxAlternatives=5;r.continuous=false;
 r.onresult=e=>{const x=e.results[e.results.length-1],l=[...x].map(a=>a.transcript);cb.text?.(l[0],x.isFinal);set.mic=1;keep();
  if(!hit&&x.isFinal&&l.some(isEnd)){hit=true;cb.hit?.()}};
 r.onerror=e=>{if(e.error!=='aborted')cb.err?.(WHY[e.error]||'声が使えません('+e.error+')',e.error)};r.onend=()=>{if(!done){done=true;cb.end?.()}};
 try{r.start()}catch{cb.err?.('声が使えません');return null}return{stop(){try{r.stop()}catch{}},kill(){done=true;hit=true;try{r.abort()}catch{}}}}
