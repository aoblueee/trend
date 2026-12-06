const fs=require('fs'),vm=require('vm'),assert=require('assert');
function env(html){const elements={};const c={document:{getElementById:id=>elements[id]??={innerHTML:'',textContent:'',style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},querySelectorAll:()=>[]},querySelectorAll:()=>[]},URL,encodeURIComponent};vm.createContext(c);const run=s=>vm.runInContext(s,c);run(html.match(/<script>([\s\S]*)<\/script>/)[1]);return {run,e:elements};}
const html=fs.readFileSync('index.html','utf8'),now=env(html),old=env(fs.readFileSync('weekly/2026-11-29-effective-index.html','utf8')),r=now.run;
for(const m of ['jul','aug','sep','oct','nov'])for(const k of ['allData','shops','music','analysis','moves','early'])assert.equal(r(`JSON.stringify(${k}.${m})`),old.run(`JSON.stringify(${k}.${m})`),k+'.'+m+' archive changed');
assert.equal(r('monthOrder.length'),6);assert.equal((html.match(/data-month=/g)||[]).length,6);
for(const m of r('monthOrder')){r(`month='${m}';filter='All';shopFilter='All';musicMarket='japan';render();draw();`);for(const id of ['tbody','mobile','catgrid','earlygrid','shophot','musiclist','analysiscard','chart'])assert(now.e[id].innerHTML,id+' empty '+m);assert(!r('data().some(isMusicTrend)'));for(const cat of r('cats')){r(`filter=${JSON.stringify(cat)};render()`);assert(now.e.mobile.innerHTML);} }
r("month='dec';filter='All';shopFilter='All';musicMarket='global';render()");
assert.equal(r('data().length'),1);assert.equal(r('early.dec.length'),10);assert.equal(r('shops.dec.length'),1);
for(const k of ['japan','global','early'])assert.equal(r(`music.dec.${k}.length`),k==='early'?5:10);
assert.equal((now.e.musiclist.innerHTML.match(/open.spotify.com/g)||[]).length,10);assert.equal((now.e.musicearly.innerHTML.match(/open.spotify.com/g)||[]).length,5);
assert(r('music.dec.global.concat(music.dec.early).every(x=>x[3]&&x[4].startsWith("https://"))'));assert(r('allData.dec.every(x=>x.s===x.v.reduce((a,b)=>a+b,0))'));
assert(r('mh({n:allData.nov[0].n,s:allData.nov[0].s+1}).includes("+1")'));assert(r('mh({n:allData.nov[0].n,s:allData.nov[0].s-1}).includes("-1")'));assert(r('mh({n:allData.nov[0].n,s:allData.nov[0].s}).includes("±0")'));assert(r('mh(allData.dec[0]).includes("NEW")'));
const d=JSON.parse(fs.readFileSync('weekly/2026-12-06-evidence.json'));for(const [a,b]of Object.entries({'allData.dec':'overall','early.dec':'early','shops.dec':'shopping','music.dec':'music','scopeScanDec':'candidates'}))assert.equal(r(`JSON.stringify(${a})`),JSON.stringify(d[b]));
for(const id of ['moves','ranking','categories','history','early','shopping','music','analysis','audit','appendix'])assert(html.includes('id="'+id+'"'));
for(const id of ['tbody','earlygrid','catgrid','movesgrid','series'])assert(!/M!LK|EBiDAN|Vaundy|Doja Cat|Mrs\. GREEN APPLE/.test(now.e[id].innerHTML),id+' music leakage');
assert.equal(r('scopeScanDec.length'),32);assert.equal(r('new Set(scopeScanDec.map(x=>x.n)).size'),32);assert.equal(r('discoveryCoverageDec.length'),10);assert.equal((now.e.auditcounts.innerHTML.match(/auditstat/g)||[]).length,10);assert(html.includes('document.getElementById(id)'));
console.log('PASS: JS syntax; six months; Jul-Nov raw data unchanged; sections/categories; MAIN1/WATCH10/Shop1; Music10/10/5; Spotify/BGM/evidence URLs; score sums and all delta branches; scope; evidence JSON alignment. DOM stub only, no visual claim.');
