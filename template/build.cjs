'use strict';
// Compile a dated editorial file and its evidence into a self-contained issue.
const fs = require('node:fs');
const path = require('node:path');
const check = require('node:assert/strict');
const root = path.resolve(__dirname,'..');
const read = name => fs.readFileSync(path.join(root,name),'utf8');
const json = name => JSON.parse(read(name));
const part = name => read('template/'+name);
const fields = {allData:'overall',shops:'shopping',music:'music',moves:'moves',early:'early',analysis:'analysis'};
const media = {japan:10,global:10,early:5};
const stamp = d => d.slice(0,7);
const short = d => d.split('-').slice(1).map(Number).join('/');
const num = n => String(n).padStart(2,'0');
const dates = ext => fs.readdirSync(path.join(root,'weekly'))
 .filter(f=>/^\d{4}-\d\d-\d\d-/.test(f)&&f.endsWith('-'+ext)).sort().map(f=>f.slice(0,10));
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const prose = s => esc(s).replace(/==(.+?)==/g,'<mark>$1</mark>').replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replaceAll('\n','<br>');
const safeJSON = v => JSON.stringify(v).replaceAll('<','\\u003c');
function validDate(d){
 check(/^\d{4}-\d\d-\d\d$/.test(d)&&new Date(d).toISOString().slice(0,10)===d,'日付を確認 '+d);
}
function required(row,keys) {
 for(const k of keys.split(' ')) check(typeof row[k]==='string' && row[k].trim(),k+' が空欄です');
}
function url(u){
 check(/^https:\/\/[^\s]+$/.test(u)&&new URL(u).hostname,'出典URL '+u);
 return esc(u);
}
function sources(links=[]){
 if(!links.length)return '';
 return '<div class="sources">'+links.map(([title,href])=>{
  check(title&&title.trim(),'リンク名が空です');
  return `<a href="${url(href)}" target="_blank" rel="noopener noreferrer">${esc(title)}</a>`;
 }).join('')+'</div>';
}
function blocks(a) {
 check(a.body?.length,'本文が空です');
 return a.body.map(x=>{
  if(typeof x==='string'&&x.trim())return `<p>${prose(x)}</p>`;
  if(x.tryIt)return `<p class="try">${prose(x.tryIt)}</p>`;
  if(x.heading)return `<h3>${prose(x.heading)}</h3>`;
  required(x,'label tip');
  return `<aside><b>${esc(x.label)}</b><p>${prose(x.tip)}</p></aside>`;
 }).join('\n')+sources(a.links);
}
const detail = (label,inside)=>`<details><summary>${esc(label)}</summary><div class="inside">${inside}</div></details>`;
function more(a) {
 required(a,'label');
 return detail(a.label,blocks(a));
}
function story(a) {
 required(a,'title');
 check(a.links?.length||a.more?.links?.length,'出典がありません '+a.title);
 return blocks(a)+more(a.more);
}
function visual(a,i,date){
 const v=a.visual||{type:'print',headline:a.tag};
 if(v.type==='pen'){
  check(i===0,'ペンの特別企画は巻頭専用');
  return part('pen.html');
 }
 if(v.type==='image'){
  required(v,'file alt');
  const match=/^[a-zA-Z0-9_-]+\.(svg|png|webp|jpg|jpeg)$/.exec(v.file);
  check(match,'画像名を確認 '+v.file);
  const bytes=fs.readFileSync(path.join(root,'weekly',date,v.file));
  const kind=({svg:'svg+xml',jpg:'jpeg'})[match[1]]||match[1];
  check(bytes.length>0,'空の画像');
  return `<figure><img ${i?'loading="eager"':'fetchpriority="high"'} alt="${esc(v.alt)}" src="data:image/${kind};base64,${bytes.toString('base64')}">${v.caption?'<figcaption>'+esc(v.caption)+'</figcaption>':''}</figure>`;
 }
 check(v.type==='print','不明な誌面形式');
 required(v,'headline');
 const tone=['blue','peach','mint'].includes(v.tone)?v.tone:['blue','peach','mint'][i%3];
 return `<figure><div class="print ${tone}"><b>Trend Radar. &nbsp; / &nbsp; ${num(i+1)}</b><p>${prose(v.headline)}${v.caption?'<small>'+esc(v.caption)+'</small>':''}</p></div></figure>`;
}
function productCount(s){
 const count=s.productCount??s.n.split(' ／ ').length;
 check(Number.isInteger(count)&&count>0,'商品数 '+s.id);
 return count;
}
function kind(s){
 const k=s.kind||(/順位|実売|予約|販売推計/.test(s.signal)?'rank':/口コミ|実践/.test(s.signal)?'voice':'other');
 check(['rank','voice','other'].includes(k));
 return k;
}
function shop(s,i,date) {
 required(s,'id n cat title price signal release sub tip skip now e status');
 check(s.amount===null||Number.isInteger(s.amount)&&s.amount>=0,'最低価格 '+s.id);
 check(s.l?.length,'商品出典 '+s.id);
 if(s.checked)validDate(s.checked);
 const t=Object.fromEntries(Object.entries(s).map(([k,v])=>[k,esc(v)]));
 return `<details class="shoprow" data-amount="${s.amount??''}" data-kind="${kind(s)}" data-label="${t.signal}">
 <summary><span class="shopmeta">${num(i+1)}　${t.cat}　·　${t.signal}</span><strong>${t.title}</strong><span class="prod">${t.n}</span><b class="money">${t.price}</b><span class="what">${t.now}</span></summary>
 <div class="inside"><p><strong>${t.release}</strong>　${t.sub}</p><p>${t.tip}</p><p class="skip"><b>見送るなら</b>　${t.skip}</p><p class="small">${t.e}　${short(s.checked||date)}確認</p>${sources(s.l)}</div></details>`;
}
function validate(a,d){
 validDate(a.date);
 check.equal(d.checked,a.date,'原稿と調査記録の日付不一致');
 required(a,'edition description shoppingIntro shoppingNote musicIntro auditNote');
 check(!a.storyTab || [...a.storyTab].length<=4,'目次は4文字以内');
 required(a.cover,'tag title deck');
 required(d,'cutoff');
 check(Array.isArray(a.stories)&&Array.isArray(a.seeds));
 for(const x of a.stories)required(x,'tag title');
 for(const arr of [d.candidates,d.shopping]){
  check(Array.isArray(arr)&&new Set(arr.map(x=>x.id)).size===arr.length,'ID重複');
 }
 for(const c of d.candidates){
  required(c,'id n population first_seen forecast alternative due result state');
  check(c.checkpoints?.length===3&&c.evidence?.length,'追跡日・出典 '+c.id);
  c.evidence.forEach(e=>url(e.url));
 }
 check(d.candidates.length>0,'候補リストが空です');
 for(const r of d.overall){
  required(r,'n c e w');
  check(r.l?.length&&r.v.length===5&&r.v.every((v,i)=>Number.isFinite(v)&&v>=0&&v<=[30,20,20,15,15][i])&&r.s===r.v.reduce((a,b)=>a+b,0),'総合評価 '+r.n);
  sources(r.l);
 }
 for(const [k,n] of Object.entries(media)){
  required(a.musicNotes,k);
  check.equal(d.music[k].length,n,k+' 曲数');
  for(const row of d.music[k]){
   check(row[0]&&row[1]&&row[2]&&(k==='japan'||row[3]),k+' 曲情報');
   url(row[4]);url(row[5]);
   check(/^https:\/\/open\.spotify\.com\/(track\/[a-zA-Z0-9]{22}$|search\/.)/.test(row[5]),'Spotify '+row[0]);
  }
 }
 check(d.shopping.length>=1||a.shortfall,'買い物が空です');
 const few=d.shopping.length<5||new Set(d.shopping.map(x=>x.cat)).size<4||a.stories.length<2||a.seeds.length<2;
 if(few)required(a,'shortfall');
 check(d.analysis?.length&&Array.isArray(d.early)&&Array.isArray(d.moves),'月別資料');
}
function load(date=dates('issue.json').at(-1)){
 validDate(date);
 const a=json('weekly/'+date+'-issue.json');
 check.equal(a.date,date);
 const d=json('weekly/'+date+'-evidence.json');
 check(read('weekly/'+date+'-research-audit.md').trim(),'調査記録が空です');
 const history=json('template/history.json');
 const older=dates('issue.json').filter(day=>day<date);
 // Only the last published issue per closed month is needed here.
 for(const day of Object.values(Object.fromEntries(older.filter(x=>stamp(x)!==stamp(date)).map(x=>[stamp(x),x])))){
  const e=json('weekly/'+day+'-evidence.json');
  history[stamp(day)]=snapshot(e);
 }
 const previous=[...older,...dates('effective-index.html').filter(x=>x<date)].sort().at(-1);
 return {a,d,history,previous};
}
function snapshot(d) {
 return Object.fromEntries(Object.entries(fields).map(([k,key])=>[k,d[key]]));
}

function render({a,d,history,previous}) {
 validate(a,d);
 check(a.musicDetail.links?.length,'選曲根拠なし');
 const {cover:c,date}=a, current=stamp(date), rows=d.shopping;
 const months={...history,[current]:snapshot(d)};
 const order=Object.keys(months).sort();
 check.equal(order.at(-1),current,'月順');
 const archive=Object.fromEntries(Object.keys(fields).map(k=>[k,Object.fromEntries(order.filter(m=>k in months[m]).map(m=>[m,months[m][k]]))]));
 const label=short(date)+' '+a.edition;
 const data={...archive,monthOrder:order,current,notes:a.musicNotes,issueLabel:label};
 const script=Object.entries(data).map(([k,v])=>'const '+k+'='+safeJSON(v)+';').join('\n');
 const back=[...new Set([previous,...dates('effective-index.html')])].filter(v=>v&&v<date).sort().reverse().slice(0,8);
 const base='https://github.com/aoblueee/trend/blob/main/weekly/'+date;
 const refs=[['今回の調査記録',base+'-research-audit.md'],['候補と追跡条件',base+'-evidence.json'],['過去の調査記録一覧','https://github.com/aoblueee/trend/tree/main/weekly'],
 ...back.map(day=>[day.replaceAll('-','.')+'号','https://aoblueee.github.io/trend/weekly/'+day+'-effective-index.html'])];
 const monthButtons=order.map((m,i)=>`<button data-month="${m}" aria-pressed="false">${!i||m.endsWith('-01')?m.slice(0,4)+'年':''}${+m.slice(-2)}月</button>`).join('');
 const library=part('archive.html').replace('{{months}}',()=>monthButtons).replace('{{audit}}',()=>detail('調査記録・バックナンバー','<p>'+prose(a.auditNote)+'</p>'+sources(refs)));
 const badge=(x,i)=>`<span class="eyebrow">${num(i+1)}　${esc(x.tag)}</span>`;
 const spread=a.stories.map((x,i)=>`<article class="spread${i%2?' flip':''}">${visual(x,i+1,date)}<div>${badge(x,i+1)}<h2>${prose(x.title)}</h2>${story(x)}</div></article>`).join('\n');
 const split=(x,style)=>`<div class="answer ${style}"><h3>${prose(x.title)}</h3><div>${story(x)}</div></div>`;
 const seeds=a.seeds.slice(1).map(x=>`<article>${x.tag?'<span class="eyebrow">'+esc(x.tag)+'</span>':''}<h2>${prose(x.title)}</h2>${story(x)}</article>`).join('');
 const filters=[['all','全部',true],['budget','千円以内',rows.some(s=>s.amount!=null&&s.amount<=1000)],['rank','実売・予約',rows.some(s=>kind(s)==='rank')],['voice','口コミ',rows.some(s=>kind(s)==='voice')]];
 const tabs=filters.filter(x=>x[2]).map(([k,title])=>`<button data-buy="${k}" aria-pressed="${k==='all'}">${title}</button>`).join('');
 const nav=[['cover','巻頭'],...(spread?[['story',a.storyTab||'発見']]:[]),['shopping','買い物 '+rows.length],...(a.seeds.length?[['seeds','次の芽']]:[]),['music','音楽'],['data','資料']];
 const total=rows.reduce((sum,r)=>sum+productCount(r),0);
 const tracks=Object.keys(media).map((k,i)=>`<button data-m="${k}" aria-pressed="${i===0}">${['JAPAN HOT','GLOBAL HOT','EARLY WAVES'][i]} ${d.music[k].length}</button>`).join('');
 return `<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#fffcf5">
<title>Trend Radar｜${esc(c.title.replaceAll('\n',''))} ${+date.slice(5,7)}月${+date.slice(-2)}日号</title>
<meta name="description" content="${esc(a.description)}"><style>${part('style.css')}</style></head>
<body data-issue="${date}">
<header id="top"><div class="brand"><a href="#top">Trend Radar<span>.</span></a><div>${date.replaceAll('-','.')}<br>${esc(a.edition)}</div></div>
<nav>${nav.map(([id,t])=>'<a href="#'+id+'">'+esc(t)+'</a>').join('')}</nav></header>
<main>
<article id="cover"><div class="intro"><div class="headline">${badge(c,0)}<h1>${prose(c.title)}</h1><p class="deck">${prose(c.deck)}</p></div>
${visual(c,0,date)}</div><div class="read">${story(c)}</div></article>
${spread?'<section id="story"><div class="rubric">'+esc(a.storyHeading||'今週の発見')+'<small>'+a.stories.length+'つの話</small></div>'+spread+'</section>':''}
<section id="shopping"><div class="rubric">今週の買い物<small>${rows.length}テーマ・${total}商品</small></div>
<p class="deck">${prose(a.shoppingIntro)}</p><div class="tabs" id="buytabs" aria-label="買い物の絞り込み">${tabs}</div>
<div class="line"><small id="howmany" aria-live="polite">${rows.length}テーマ</small><button class="bare" id="expand" ${rows.length?'':'disabled'}>全部開いて比べる</button></div>
<div id="picks">${rows.map((s,i)=>shop(s,i,date)).join('\n')}</div><p class="small">${prose(a.shoppingNote)}</p></section>
${a.seeds.length?'<section id="seeds"><div class="rubric">次の芽<small>もう一度、確かめたいこと</small></div>'+split(a.seeds[0],'lead-seed')+'<div class="two">'+seeds+'</div></section>':''}
<section id="answers"><div class="rubric">前号の答え合わせ<small>${previous?short(previous)+' → ':''}${short(date)}</small></div>${split(a.answer,'')}</section>
<section id="music"><div class="rubric">Music Radar<small>国内 ${d.music.japan.length}　海外 ${d.music.global.length}＋${d.music.early.length}</small></div>
<p class="deck">${prose(a.musicIntro)}</p><div class="tabs" id="market">${tracks}</div><div id="musicnote" class="small"></div><div id="musiclist"></div>${more(a.musicDetail)}</section>
${library}</main>
<footer><b>Trend Radar.</b><a href="#top">上に戻る ↑</a></footer>
<script>
'use strict';
${script}
${part('app.js')}
${c.visual?.type==='pen'?part('pen.js'):''}
</script></body></html>
`;
}
module.exports={load,render,dates,fields,root,snapshot};
if(require.main===module){
 const [date,action='--check']=process.argv.slice(2);
 check(['--check','--preview','--write'].includes(action),'--check | --preview | --write');
 const input=load(date), html=render(input);
 require('./verify.cjs').verify(input,html);
 const target=path.join(root,'index.html'),old=read('index.html');
 if(action==='--check')check(html===old,'index.html と生成結果が異なります');
 if(action==='--preview')fs.writeFileSync(path.join(root,'preview.html'),html);
 if(action==='--write'){
  check.equal(date,dates('issue.json').at(-1),'最新号のみ公開できます');
  const prev=old.match(/<body data-issue="([^"]+)"/)?.[1];
  if(prev!==date){
   check(prev&&prev===input.previous&&prev<date,'前号日付が一致しません');
   const filename=path.join(root,'weekly',prev+'-effective-index.html');
   if(fs.existsSync(filename))check(fs.readFileSync(filename,'utf8')===old,'保存済み旧号を上書きできません');
   else fs.writeFileSync(filename,old,{flag:'wx'});
  }
  fs.writeFileSync(target+'.tmp',html);
  fs.renameSync(target+'.tmp',target);
 }
 console.log(date,action,'OK');
}
