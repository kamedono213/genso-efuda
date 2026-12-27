// VRの始めの画面の、ID(ネット保存)の箱。保存のしくみは本体と同じ物(data.js の cloud)
import{bookOf,cloud,enterId,idOk,loadId,normId,openBook,slot,onCloud,showFork,summary,syncNow,unsent,useId,watchFork,getSave}from'./data.js';
const when=t=>new Date(t).toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
/** 今どのIDか・保存できているか [文, 色, 形] */
export const cloudLine=()=>{const m=cloud();return!m.id?['IDなし。この機械の中だけに保存','#c9bfe6','']:m.fork?[`ID「${m.id}」 記録が2つに分かれています`,'#ff9a8a','fork']:unsent()?[m.bad?`ID「${m.id}」 まだ送れていません。つながったら送ります`:`ID「${m.id}」 送っています…`,'#ffcf7a','wait']:m.bad?[`ID「${m.id}」 ネットにつながりません`,'#ffcf7a','wait']:[`ID「${m.id}」 保存ずみ ${when(m.at)}`,'#9affb0','ok']};
let again=()=>{};
export const askFork=f=>{again=f;watchFork(f)};askFork.now=()=>showFork().then(v=>{if(v)again()});
export function idBox(E,done){let msg='',wait=false,more=false,ask=null,val='';
 const btn=(t,f,g)=>{const b=document.createElement('button');b.innerHTML=furi(t);if(g)b.className='g';b.disabled=wait;b.onclick=f;return b},row=(...l)=>{const d=document.createElement('div');d.className='in';d.append(...l);E.append(d)},p=t=>{const e=document.createElement('p');e.innerHTML=furi(t);E.append(e)};
 const run=async f=>{if(wait)return;wait=true;msg='つないでいます…';draw();try{await f()}catch{msg='インターネットにつながりません。記録はそのままです'}wait=false;draw()};
 const RULE='IDは2〜12文字の、ひらがな・カタカナ・英数字です';
 const enter=()=>{const id=normId(val);if(!idOk(id)){msg=RULE;return draw()}run(async()=>{const d=await loadId(id);if(!d){msg=`ID「${id}」の記録は見つかりませんでした`;return}ask={id,...d};msg=''})};
 const make=()=>{const id=normId(val);if(!idOk(id)){msg=RULE;return draw()}run(async()=>{if(await loadId(id)){msg=`ID「${id}」は、もう使われています。自分のIDなら「IDで入る」をおしてください`;return}if(await useId(id)){val='';more=false;msg=`ID「${id}」を作って保存しました。スマホでも、このIDで入れます`}else msg='保存できませんでした。もう一度おしてください'})};
 const draw=()=>{const m=cloud(),[t,,c]=cloudLine();E.className=c;const had=document.activeElement===E.querySelector('input');E.innerHTML='';const b=document.createElement('b');const N=bookOf(slot())?.name;b.innerHTML='☁ '+furi(t);if(N){const e=document.createElement('span');e.textContent=`📕 ${N}　`;b.prepend(e)}b.className='st';E.append(b);p(summary(getSave()));
  if(ask){p(`ID「${ask.id}」の記録が見つかりました。\n${summary(ask.save)}`);if(getSave().at)p('今の記録も、VRの本だなに残ります');row(btn('この記録で入る',()=>{const k=ask;ask=null;const n=enterId(k.id,k.save,k.at);if(n!==null&&openBook(n)){val='';more=false;msg='入りました。スマホのつづきで遊べます';done()}else msg='書きこめなかったので、何も変えていません(空きが少ないかもしれません)';draw()},1),btn('やめる',()=>{ask=null;draw()}));return}
  if(m.fork)row(btn('残す方をえらぶ',()=>askFork.now(),1));else if(m.id)row(btn('今すぐ保存する',()=>run(async()=>{const r=await syncNow();msg=r==='ng'?'送れませんでした。つながったら、自動で送ります':r==='fork'?'':r==='got'?(done(),'新しい記録を読みこみました'):'保存しました'})),btn(more?'とじる':'別のIDで入る',()=>{more=!more;draw()}));
  if(!m.id||more){if(!m.id)p('スマホと同じIDで入ると、カードとコインをそのまま使えます');const i=document.createElement('input');i.placeholder='ID(2〜12文字)';i.maxLength=12;i.autocomplete='off';i.autocapitalize='off';i.value=val;i.oninput=()=>{val=i.value};i.onkeydown=e=>{if(e.key==='Enter')enter()};row(i,btn('IDで入る',enter,1),btn('新しいIDを作る',make));if(had)i.focus()}
  if(msg)p(msg)};
 onCloud(()=>{if(!wait&&!ask&&document.activeElement!==E.querySelector('input'))draw()});draw()}
