'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');

// Exercise the generated script against only the IDs present in this issue.
// Actual rendering and geometry are checked in template/qa.html.
function verify(input,html) {
 const {a,d,history}=input;
 const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(ids).size,ids.length,'HTML IDが重複');
 for(const m of html.matchAll(/href="#([^"]+)"/g))assert(ids.includes(m[1]),m[1]);
 const nodes={};
 const rows=Array.from(html.matchAll(/class="shoprow" data-amount="(\d*)" data-kind="([^"]+)"/g),
  m=>({dataset:{amount:m[1],kind:m[2]},hidden:false,open:false,addEventListener(){}}));
 for(const id of ids)nodes[id]={innerHTML:'',textContent:'',dataset:{},handlers:{},clientWidth:360,
  querySelectorAll:q=>q==='details'?rows:[],addEventListener(k,f){this.handlers[k]=f}};
 const context=vm.createContext({document:{getElementById:id=>nodes[id]||null}});
 const run=s=>vm.runInContext(s,context);
 run(html.match(/<script>([\s\S]+?)<\/script>/)[1]);
 const months=JSON.parse(run('JSON.stringify(monthOrder)'));
 const latest=a.date.slice(0,7);
 assert.equal(months.at(-1),latest);
 const {snapshot}=require('./build.cjs');
 for(const [m,record] of Object.entries({...history,[latest]:snapshot(d)})){
  run('setMonth('+JSON.stringify(m)+')');
  for(const [k,v] of Object.entries(record))assert.deepEqual(JSON.parse(run('JSON.stringify('+k+'[month])')),v,m+k);
  for(const id of ['ranks','catgrid','earlygrid','movesgrid','chart','series','archiveMusic','shophot','analysiscard']){
   const out=nodes[id].innerHTML||nodes[id].textContent;
   assert(out&&!/undefined|NaN/.test(out),m+' '+id);
   if(['ranks','catgrid','earlygrid','movesgrid','series','shophot'].includes(id))assert(!/M!LK|EBiDAN|Yes! 東京|GG EZ|Mrs\. GREEN APPLE|Nicole Kidman/.test(out),'音楽混入 '+id);
  }
  for(const c of run('unique(data().map(x=>x.c))')){
   run('category='+JSON.stringify(c)+';ranking()');assert(nodes.ranks.innerHTML.includes('class="entry"'));
  }
  for(const c of run('unique(buyData(month).map(x=>x.cat))')){
   run('shopCat='+JSON.stringify(c)+';storeList()');assert(nodes.shophot.innerHTML.includes('class="entry"'));
  }
  for(const n of run('data().map(x=>canonical(x.n))')){
   run('series='+JSON.stringify(n)+';draw()');assert(nodes.chart.innerHTML.includes('<circle'));
  }
 }
 for(const [k,items] of Object.entries(d.music)){
  run('listen('+JSON.stringify(k)+')');
  assert.equal(nodes.musicnote.textContent,a.musicNotes[k]);
  assert.equal((nodes.musiclist.innerHTML.match(/open.spotify.com/g)||[]).length,items.length);
 }
 assert.equal(rows.length,d.shopping.length);
 assert(html.includes('買い物 '+rows.length+'<'));
 for(const key of ['all','budget','rank','voice']){
  const expected=d.shopping.map(s=>key==='all'||(key==='budget'?s.amount!=null&&s.amount<=1000:
   (s.kind||(/順位|実売|予約|販売推計/.test(s.signal)?'rank':/口コミ|実践/.test(s.signal)?'voice':'other'))===key));
  run('buyFilter('+JSON.stringify(key)+')');
  assert.deepEqual(rows.map(x=>!x.hidden),expected);
  nodes.expand.handlers.click();assert.deepEqual(rows.map(x=>x.open),expected);
  nodes.expand.handlers.click();assert(rows.every(x=>!x.open));
 }
 if(a.cover.visual?.type==='pen'){
  assert(nodes.maker);run("penChoice('color','blue');penChoice('shape','bow')");
  assert.equal(nodes.choice.textContent,'水色とリボン');
 }else assert(!nodes.maker&&!html.includes('function penChoice'));
 for(const [v,label] of [[1,'+1'],[-1,'-1'],[0,'±0']]){
  assert.equal(run('delta({n:"A",s:50+'+v+'},{[monthOrder[0]]:[{n:"A",s:50}]},monthOrder[1])'),label);
 }
 assert.equal(run('delta({n:"A",s:null})'),'採点保留');
 assert.equal(run('delta({n:"A",s:1},{},monthOrder[1])'),'NEW');
 assert(!/undefined|NaN/.test(html.split('<script>')[0]),'欠損表示');
 return {date:a.date,stories:a.stories.length+1,shopping:rows.length,months:months.length,tracks:Object.values(d.music).flat().length,candidates:d.candidates.length};
}
module.exports={verify};
if(require.main===module){
 const {load,render,snapshot}=require('./build.cjs');
 const orig=load(process.argv[2]);
 const base=load('2026-12-16');
 console.log('本誌',verify(orig,render(orig)));
 for(const n of [5,6,7,8]){
  const f=structuredClone(base),{a,d}=f;
  const former=a.date;
  const date=(+former.slice(0,4)+1)+'-01-03';
  f.history[former.slice(0,7)]=snapshot(base.d);
  f.previous=former;
  a.date=d.checked=date;
  a.cover.visual={type:'print',headline:'表紙の検証\n写真のない号'};
  a.cover.title='長い表紙の見出しと特殊文字 <script> & </script>';
  for(const s of a.stories)delete s.visual;
  if(n===5){a.seeds=[];a.stories=[];a.shortfall='少ない号のテスト';}
  if(n===6)delete a.cover.visual;
  d.shopping=Array.from({length:n},(_,i)=>({...base.d.shopping[i%base.d.shopping.length],id:'fixture-'+i,amount:i===0?null:i*600}));
  if(n===7)d.shopping.forEach(s=>s.kind='voice');
  if(n===8)d.shopping[0].productCount=3;
  const html=render(f);
  assert(html.includes('&lt;/script&gt;'));
  assert(html.includes('data-month="'+date.slice(0,7)+'"'));
  if(n===7)assert(!html.includes('data-buy="rank"'));
  console.log('非公開テスト',verify(f,html));
 }
 for(const mutate of [
  f=>f.a.cover.links=[['bad','javascript:bad']],
  f=>f.d.shopping.push(f.d.shopping[0]),
  f=>f.d.music.global.pop(),
  f=>f.d.checked='2000-01-01',
  f=>f.a.cover.visual={type:'image',file:'bad.png',alt:'missing'}
 ]){
  const test=structuredClone(base);mutate(test);assert.throws(()=>render(test));
 }
 console.log('異常入力 5件を拒否');
}
