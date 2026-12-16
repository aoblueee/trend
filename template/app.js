const el=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,t=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[t]));
const link=(s,url)=>/^https:\/\//.test(url)?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(s)+' ↗</a>':'';
const refs=l=>'<div class="sources">'+(l||[]).map(y=>link(y[0],y[1])).join('')+'</div>';
const unique=a=>Array.from(new Set(a));
const mis=x=>/Yes! 東京|M!LK|EBiDAN|Mrs\. GREEN APPLE|Nicole Kidman|GG EZ|SEIKINミーム|AI生成楽曲|音楽由来|ミセス抽選/.test(typeof x==='string'?x:Array.isArray(x)?x[0]:x.n+' '+(x.e||x.why||''))||x.scope==='music';
const group=(id,key,val)=>el(id).querySelectorAll('button[data-'+key+']').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[key]===val)));
function event(id,key,fun){el(id).addEventListener('click',e=>{const b=e.target.closest('button[data-'+key+']');if(b)fun(b.dataset[key]);});}
const picks=()=>Array.from(el('picks').querySelectorAll('details'));
const visiblePicks=()=>picks().filter(x=>!x.hidden);
function compare(){el('expand').disabled=!visiblePicks().length;el('expand').textContent=visiblePicks().every(d=>d.open)?'全部閉じる':'全部開いて比べる';}
function buyFilter(v){
 group('buytabs','buy',v);
 picks().forEach(d=>d.hidden=!(v==='all'||v==='budget'&&d.dataset.amount!==''&&Number(d.dataset.amount)<=1000||v==='rank'&&d.dataset.kind==='rank'||v==='voice'&&d.dataset.kind==='voice'));
 el('howmany').textContent=visiblePicks().length+'テーマ';compare();
}
event('buytabs','buy',buyFilter);picks().forEach(d=>d.addEventListener('toggle',compare));
el('expand').addEventListener('click',()=>{const v=visiblePicks().some(d=>!d.open);visiblePicks().forEach(d=>d.open=v);compare();});
const track=(row,i,k)=>{
 const [n,artist,note,bgm,src,url]=row, spotify=url||'https://open.spotify.com/search/'+encodeURIComponent(n+' '+artist);
 return '<div class="track"><span>'+String(i+1).padStart(2,'0')+'</span><div><b>'+esc(n)+'</b><small>'+esc(artist)+'</small></div><p>'+esc(note)+' '+(src?link('根拠',src):'')+(k!=='japan'&&bgm?'<small>BGM　'+esc(bgm)+'</small>':'')+'</p>'+link(spotify.includes('/search/')?'曲を検索':'Spotify',spotify)+'</div>';
};
function listen(k){
 group('market','m',k);
 el('musicnote').textContent=notes[k];
 el('musiclist').innerHTML=music[current][k].map((x,i)=>track(x,i,k)).join('');
}
event('market','m',listen);listen('japan');
let month=current,category='全部',shopCat='全部',series='';
const data=(m=month)=>(allData[m]||[]).filter(x=>!mis(x)).sort((a,b)=>b.s-a.s);
const buyData=m=>(shops[m]||[]).filter(x=>!mis(x));
const canonical=n=>({'Melojoy':'Mellojoy','シール交換 / シール帳':'シール帳 / シール交換','めじるしアクセサリー / チャーム':'めじるしアクセサリー'})[n]||n;
function delta(x,arr=allData,m=month){
 if(x.s==null)return '採点保留';
 const j=monthOrder.indexOf(m);if(j<=0||indexOfMonth(m)-indexOfMonth(monthOrder[j-1])!==1)return '—';
 const prev=(arr[monthOrder[j-1]]||[]).find(y=>canonical(y.n)===canonical(x.n));
 if(!prev)return 'NEW';if(prev.s==null)return '—';
 if(prev.v&&x.v&&prev.v.length!==x.v.length)return '方式変更';
 const d=x.s-prev.s;return d===0?'±0':d>0?'+'+d:String(d);
}
const btns=(ar,key,val)=>unique(['全部',...ar]).map(v=>'<button data-'+key+'="'+esc(v)+'" aria-pressed="'+(val===v)+'">'+esc(v)+'</button>').join('');
const entry=(n,tag,body)=>'<div class="entry"><strong>'+esc(n)+'</strong><small>'+esc(tag)+'</small>'+body+'</div>';
const paragraph=t=>'<p>'+esc(t)+'</p>';
function monthName(m){
 const [year,no]=m.split('-');
 return year+'年'+Number(no)+'月';
}
const indexOfMonth=m=>Number(m.slice(0,4))*12+Number(m.slice(5));
function ranking(){
 const ar=data();el('filters').innerHTML=btns(ar.map(x=>x.c),'category',category);
 el('ranks').innerHTML=ar.map((x,i)=>(category==='全部'||category===x.c)?entry((i+1)+'　'+x.n,x.c+'　'+x.s+'点　前月比 '+delta(x)+'　'+x.w,paragraph((x.v.length===5?'速度・新しさ・根拠・多様性・規模':'旧6軸')+'　'+x.v.join(' / '))+paragraph(x.e)+refs(x.l)):'').join('');
}
function storeList(){
 const ar=buyData(month);el('shopfil').innerHTML=btns(ar.map(x=>x.cat),'cat',shopCat);
 el('shophot').innerHTML=ar.filter(x=>shopCat==='全部'||shopCat===x.cat).map(x=>entry(x.n,x.cat+'　'+x.status+'　'+(x.s==null?'採点保留':x.s+'点　前月比 '+delta(x,shops)),paragraph(x.price+'　'+x.release+'　'+(x.signal||''))+paragraph(x.sub)+paragraph(x.e)+refs(x.l))).join('')||'この月の掲載はありません。';
}

function draw(){
 const points=monthOrder.map(m=>data(m).find(x=>canonical(x.n)===series));
 const w=Math.max(330,monthOrder.length*54+12);
 let parts='',last=null;
 points.forEach((point,i)=>{
  const m=monthOrder[i],x=33+i*54,ym=m.split('-');
  const label=(i===0||ym[1]==='01'?ym[0].slice(2)+'/':'')+Number(ym[1])+'月';
  parts+='<text x="'+x+'" y="148">'+label+'</text>';
  if(point?.s==null){ last=null;parts+='<text x="'+x+'" y="122">—</text>';return; }
  const y=121-point.s*.91;
  if(last&&last.axes===point.v.length&&indexOfMonth(m)-last.month===1)
   parts+='<path stroke="#394ea4" stroke-width="2" d="M'+last.x+' '+last.y+'L'+x+' '+y+'"/>';
  parts+='<circle cx="'+x+'" cy="'+y+'" r="4" fill="#c44342"/><text x="'+x+'" y="'+(y-9)+'">'+point.s+'</text>';
  last={x,y,month:indexOfMonth(m),axes:point.v.length};
 });
 const desc=monthOrder.map((m,i)=>monthName(m)+' '+(points[i]?.s??'掲載なし')).join('、');
 el('chart').innerHTML='<svg viewBox="0 0 '+w+' 160" style="min-width:'+Math.min(w,monthOrder.length*40)+'px" role="img" aria-label="'+esc(series+'　'+desc)+'"><g fill="#252845" font-size="12" text-anchor="middle"><path stroke="#bbb" stroke-dasharray="3 4" d="M12 30H'+(w-10)+'M12 75H'+(w-10)+'M12 122H'+(w-10)+'"/>'+parts+'</g></svg>';
 el('chart').scrollLeft=Math.max(0,monthOrder.indexOf(month)*54-el('chart').clientWidth/2);
}
function render(){
 group('months','month',month);
 el('which').textContent=monthName(month)+'　'+(month===current?issueLabel+'時点。過去の週刊版は調査記録へ。':'月内の最終保存値。');
 const ar=data();ranking();storeList();
 el('movesgrid').innerHTML=(moves[month]||[]).filter(x=>!mis(x)).map(x=>entry(x.n,x.tag+'　'+x.d,paragraph(x.why))).join('')||'この月は週ごとの動きの記録がありません。';
 el('catgrid').innerHTML=unique(ar.map(x=>x.c)).map(c=>entry(c,'',paragraph(ar.filter(x=>x.c===c).map(x=>x.n).join(' ／ ')))).join('');

 const names=unique([...ar,...monthOrder.flatMap(m=>data(m))].map(x=>canonical(x.n)));series=names[0];
 el('series').innerHTML=names.map(n=>'<option>'+esc(n)+'</option>').join('');draw();
 el('earlygrid').innerHTML=early[month].filter(x=>!mis(x)).map(x=>entry(x[0],'',paragraph(x[1].replace(/https?:\/\/[^\s]+/g,''))+refs((x[1].match(/https:\/\/[^\s]+/g)||[]).map(t=>['出典',t])))).join('');
 el('analysiscard').innerHTML=analysis[month].map(x=>entry(x[0],'',paragraph(x[1]))).join('');
 for(const id of ['ranks','catgrid','earlygrid','analysiscard'])if(!el(id).innerHTML)el(id).textContent='この月の掲載はありません。';
 el('archiveMusic').innerHTML=['japan','global','early'].map((k,i)=>music[month][k].length?'<h3>'+['国内','海外','海外の次の芽'][i]+'</h3>'+music[month][k].map((x,j)=>track(x,j,k)).join(''):'').join('');
}
function setMonth(m){month=m;category=shopCat='全部';render();}
event('months','month',setMonth);event('filters','category',v=>{category=v;ranking();});event('shopfil','cat',v=>{shopCat=v;storeList();});
el('series').addEventListener('change',e=>{series=e.target.value;draw();});render();