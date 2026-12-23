// 記録の控え（2026-12-23・Claude Code担当）。この端末の記録を1つのファイルに書き出し、別の端末や別のブラウザで読み込む。
// 音量と演出（tides.audio.v1）は端末ごとの好みなので含めない。新しい保存キーを足したら BACKUP_KEYS にも足す。
const BACKUP_FORMAT='tides-backup',BACKUP_VER=1,DAILY_PREFIX='tides.daily.v1.'
const backupObject=d=>!!d&&typeof d==='object'&&!Array.isArray(d)
const backupStars=(a,min)=>Array.isArray(a)&&a.length<=chapters.length&&a.every(n=>Number.isInteger(n)&&n>=min&&n<=3)
// 各キーの検査。値を直さず、合わなければ false
const BACKUP_KEYS={
 'tides.deck.v1':d=>backupObject(d)&&d.v===DECK_VER&&backupObject(d.decks)&&Object.entries(d.decks).every(([k,list])=>{
  const m=k.match(/^(\d{1,2})>(\d{1,2})$/)
  return !!m&&Array.isArray(list)&&fits([+m[1],+m[2]],list)
 }),
 'tides.route.v1':d=>backupStars(d,0),
 'tides.level.v1':d=>backupObject(d)&&d.v===1&&levels.some(l=>l[0]===d.level)&&backupObject(d.stars)&&levels.every(([k])=>d.stars[k]===undefined||backupStars(d.stars[k],0)),
 'tides.draft.v1':d=>backupObject(d)&&d.v===1&&backupObject(d.rec)&&levels.every(([k])=>{const r=d.rec[k];return r===undefined||Array.isArray(r)&&r.length===2&&r.every(n=>Number.isInteger(n)&&n>=0)&&r[0]<=r[1]})
}
function backupValid(key,raw){
 if(typeof raw!=='string')return false
 if(key.startsWith(DAILY_PREFIX))return /^\d{4}-\d{2}-\d{2}$/.test(key.slice(DAILY_PREFIX.length))&&/^-?\d{1,2}$/.test(raw)&&Math.abs(+raw)<=90
 if(!Object.prototype.hasOwnProperty.call(BACKUP_KEYS,key))return false
 try{return BACKUP_KEYS[key](JSON.parse(raw))}catch{return false}
}
// {text, count, skipped}。壊れている記録は控えに入れず、skipped で知らせる
function backupExport(st,now=new Date()){
 const data={},skipped=[],names=Object.keys(BACKUP_KEYS)
 for(let i=0;i<st.length;i++){const k=st.key(i);if(k.startsWith(DAILY_PREFIX))names.push(k)}
 for(const k of names){const raw=st.getItem(k);if(raw===null)continue;if(backupValid(k,raw))data[k]=raw;else skipped.push(k)}
 return {text:JSON.stringify({format:BACKUP_FORMAT,v:BACKUP_VER,exportedAt:now.toISOString(),data}),count:Object.keys(data).length,skipped}
}
// 読むだけ。1つでも合わなければ例外にして、何も書かせない
function backupParse(text){
 let b
 try{b=JSON.parse(String(text).replace(/^\uFEFF/,''))}catch{throw new Error('控えのファイルではありません')}
 if(!backupObject(b)||b.format!==BACKUP_FORMAT||!backupObject(b.data))throw new Error('潮葬の庭の控えではありません')
 if(b.v!==BACKUP_VER)throw new Error('この版では読めない控えです')
 const items=Object.entries(b.data)
 if(!items.length)throw new Error('控えの中身が空です')
 for(const [k,raw] of items)if(!backupValid(k,raw))throw new Error('控えの中身が壊れています')
 return items
}
// 控えにある記録だけを置き換え、無い記録はそのまま残す。途中で書けなければ、元の状態（無かったものは無い状態）へ戻す
function backupApply(st,items){
 const before=items.map(([k])=>[k,st.getItem(k)])
 try{for(const [k,raw] of items)st.setItem(k,raw)}
 catch(e){
  for(const [k] of before)st.removeItem(k)
  for(const [k,raw] of before)if(raw!==null)st.setItem(k,raw)
  throw new Error('この端末に保存できませんでした')
 }
}
if(typeof module!=='undefined')module.exports={backupExport,backupParse,backupApply,backupValid}

// ---- 画面（ブラウザのみ）
function backupSay(t){const el=document.getElementById('backupNote');if(el)el.textContent=t}
function backupMenu(){
 pop('<h2>記録の控え</h2><p>デッキ構成・物語戦の星・難易度・ドラフト戦の成績・日替わり航路の最高記録を、1つのファイルに書き出します。音量の設定は含みません。</p>'
 +btn('ファイルに書き出す','backupSave()')+' '+btn('控えを読み込む',"document.getElementById('backupFile').click()")
 +'<input id="backupFile" type="file" accept=".json,application/json" hidden onchange="backupLoad(this)"><p id="backupNote" role="status"></p>')
}
function backupSave(){
 try{
  const out=backupExport(localStorage)
  if(!out.count)return backupSay(out.skipped.length?'記録を読めないため、書き出せませんでした。':'まだ書き出す記録がありません。')
  const url=URL.createObjectURL(new Blob([out.text],{type:'application/json'})),a=document.createElement('a')
  a.href=url;a.download='tides_backup_'+dayInJapan()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)
  backupSay('控えのファイルを作りました。'+(out.skipped.length?'読めない記録が'+out.skipped.length+'件あり、それは含めていません。':''))
 }catch{backupSay('書き出せませんでした。ブラウザの保存が使えない状態です。')}
}
async function backupLoad(input){
 const file=input.files[0];input.value='';if(!file)return
 try{
  if(file.size>2e6)throw new Error('ファイルが大きすぎます')
  const items=backupParse(await file.text())
  if(!confirm('控えにある記録で、この端末の記録を置き換えます。控えに無い記録は残ります。対戦中の場合、その対戦は終わります。'))return backupSay('読み込みをやめました。')
  backupApply(localStorage,items);location.reload()
 }catch(e){backupSay('読み込めませんでした。記録は変えていません。（'+e.message+'）')}
}
