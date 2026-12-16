function penChoice(key,v){
 el('maker').dataset[key]=v;group('maker',key,v);
 const {color,shape}=el('maker').dataset;
 el('choice').textContent=({pink:'桜色',blue:'水色',green:'若草色'})[color]+'と'+({moon:'三日月',star:'星',bow:'リボン'})[shape];
}
if (el('maker')) ['color','shape'].forEach(k=>event('maker',k,v=>penChoice(k,v)));
