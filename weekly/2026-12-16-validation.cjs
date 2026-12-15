// From repository root: node weekly/2026-12-16-validation.cjs
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
function env(html){
 const nodes={},details=Array.from(html.matchAll(/class="shoprow" data-amount="(\d+)" data-label="([^"]+)"/g),x=>({dataset:{amount:x[1],label:x[2]},hidden:false,open:false,addEventListener(){}}));
 const node=id=>nodes[id]??={innerHTML:'',textContent:'',dataset:{},handlers:{},querySelectorAll:q=>q==='details'?details:[],style:{setProperty(){}},classList:{add(){},toggle(){},remove(){}},addEventListener(k,f){this.handlers[k]=f}};
 const c={document:{getElementById:node,querySelectorAll:()=>[]},encodeURIComponent,URL};vm.createContext(c);const run=s=>vm.runInContext(s,c);run(html.match(/<script>([\s\S]*?)<\/script>/)[1]);return {run,nodes,details}
}
const html=fs.readFileSync('index.html','utf8'),before=fs.readFileSync('weekly/2026-12-13-effective-index.html','utf8'),old=env(before),{run:r,nodes:e,details}=env(html);
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(before)+'\0').update(before).digest('hex'),'e37a31fe2b54f49c11dffcb7e89bd7c849013cdb');
for(const m of ['jul','aug','sep','oct','nov'])for(const k of ['allData','shops','moves','early','music','analysis'])assert.equal(r('JSON.stringify('+k+'.'+m+')'),old.run('JSON.stringify('+k+'.'+m+')'),m+k);
const d=JSON.parse(fs.readFileSync('weekly/2026-12-16-evidence.json','utf8'));
for(const [k,v] of Object.entries({allData:'overall',shops:'shopping',music:'music',early:'early',analysis:'analysis',moves:'moves'}))assert.equal(r('JSON.stringify('+k+'.dec)'),JSON.stringify(d[v]));
const mids=r('monthOrder');assert.equal(mids.length,6);
for(const m of mids){
 r("setMonth('"+m+"')");
 for(const id of ['ranks','catgrid','earlygrid','movesgrid','chart','series','archiveMusic','shophot','analysiscard'])assert(e[id].innerHTML&&!/undefined|NaN/.test(e[id].innerHTML),m+' '+id);
 for(const id of ['ranks','catgrid','earlygrid','movesgrid','series','shophot'])assert(!/M!LK|EBiDAN|Yes! 東京|GG EZ|Mrs\. GREEN APPLE|Nicole Kidman/.test(e[id].innerHTML),m+' '+id+' music in non-music');
 for(const c of r('unique(data().map(x=>x.c))')){r('category='+JSON.stringify(c)+';ranking()');assert(e.ranks.innerHTML.length>10)}
 for(const c of r('unique(buyData(month).map(x=>x.cat))')){r('shopCat='+JSON.stringify(c)+';storeList()');assert(e.shophot.innerHTML.includes('class="entry"'))}
 for(const n of r('data().map(x=>canonical(x.n))')){r('series='+JSON.stringify(n)+';draw()');assert(e.chart.innerHTML.includes('<circle'))}
}
r("setMonth('dec')");
for(const [k,n] of Object.entries({japan:10,global:10,early:5})){
 r('listen("'+k+'")');assert.equal(d.music[k].length,n);assert.equal((e.musiclist.innerHTML.match(/open.spotify.com/g)||[]).length,n);
 assert(d.music[k].every(row=>row[4].startsWith('https://')&&/^https:\/\/open\.spotify\.com\/(track\/[a-zA-Z0-9]{22}$|search\/.)/.test(row[5])&&(k==='japan'||row[3])));
}
assert.equal(details.length,6);for(const [k,n] of Object.entries({all:6,rank:3,voice:3,budget:3})){
 r('buyFilter("'+k+'")');assert.equal(details.filter(x=>!x.hidden).length,n);e.expand.handlers.click();assert(details.filter(x=>!x.hidden).every(x=>x.open));e.expand.handlers.click();assert(details.every(x=>!x.open));
}
r("penChoice('color','blue');penChoice('shape','bow')");assert.equal(e.choice.textContent,'水色とリボン');
for(const k of ['shops','allData'])for(const [offset,expected] of [[1,'+1'],[-1,'-1'],[0,'±0']])assert.equal(r('delta({...'+k+'.nov[0],s:'+k+'.nov[0].s+'+offset+'},'+k+')'),expected);
assert.equal(r('delta(allData.dec[0])'),'NEW');assert.equal(r('delta(shops.dec[0],shops)'),'採点保留');assert.equal(r('delta(allData.jul[0],allData,"jul")'),'—');
assert(d.overall.every(x=>x.v.length===5&&x.s===x.v.reduce((a,b)=>a+b,0)&&x.v.every((val,j)=>val<=[30,20,20,15,15][j])));
assert(d.candidates.every(x=>x.id&&x.checkpoints.length===3&&x.forecast&&x.due&&x.evidence.length>0));assert.equal(new Set(d.candidates.map(x=>x.id)).size,d.candidates.length);
for(const id of ['moves','ranking','categories','history','early','shopping','music','analysis','audit','appendix',...Object.keys(e)])assert(html.includes('id="'+id+'"'),id);
const urls=new Set([...html.split('<script>')[0].matchAll(/href="(https:[^"]+)"/g)].map(x=>x[1].replaceAll('&amp;','&')));
d.candidates.forEach(x=>x.evidence.forEach(y=>urls.add(y.url)));Object.values(d.music).flat().forEach(x=>{urls.add(x[4]);urls.add(x[5])});
for(const url of urls){assert.equal(new URL(url).protocol,'https:');assert(!/\s/.test(url))}
console.log(JSON.stringify({rawArchiveVerified:mids.length-1,months:mids.length,overall:d.overall.length,early:d.early.length,shop:d.shopping.length,genres:new Set(d.shopping.map(x=>x.cat)).size,artists:Object.values(d.music).map(x=>x.length),candidates:d.candidates.length,sourceURLs:urls.size,verified:'DOM stub and source syntax only'}))
