/* KPI Khu vực 5.5 – giao diện (GitHub Pages). Dữ liệu lấy qua API Apps Script sau khi đăng nhập. */
(function(){
/* ---------- parsing ---------- */
function csv(txt){ const out=[]; let row=[],cell='',q=false;
  for(let i=0;i<txt.length;i++){const ch=txt[i];
    if(q){ if(ch=='"'){ if(txt[i+1]=='"'){cell+='"';i++;} else q=false;} else cell+=ch; }
    else if(ch=='"') q=true; else if(ch==','){row.push(cell);cell='';} else if(ch=='\n'){row.push(cell);out.push(row);row=[];cell='';} else if(ch!='\r') cell+=ch;}
  if(cell||row.length){row.push(cell);out.push(row);} return out; }
const num = s => { if(typeof s==='number') return isFinite(s)?s:null; s=String(s==null?'':s).trim().replace(/\u2212/g,'-');
  const m=s.match(/^-?[\d.,]+%?/); if(!m) return null; let t=m[0]; const p=t.endsWith('%'); t=t.replace('%','').replace(/\./g,'').replace(',','.'); const v=parseFloat(t); return isNaN(v)?null:(p?v/100:v); };
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'D').replace(/\s+/g,' ').trim().toUpperCase();
let TB={}, REGION='', POINTS=[], META={}, DIRTY=0, DNRAW=null, TTRAW=null;
const tb=n=>TB[norm(n)];
function loadData(SRC, meta){ TB={}; META=meta||{}; DIRTY=0; DNRAW=null; TTRAW=null;
  for(const name in SRC){ const src=SRC[name]; const rows=typeof src==='string'?csv(src):(src.v||src), disp=typeof src==='string'?rows:(src.d||rows);
    rows.forEach(r=>r.forEach(c=>{ if(typeof c==='string'&&/^\s*-?[\d.,]+%?\s+[^\d\s]/.test(c)) DIRTY++; }));
    const h0=(rows[0]||[]).map(norm);
    if(h0.includes('SOURCE')&&h0.includes('KPI')&&h0.includes('PGD')){ pivot(rows,disp,h0); continue; }
    if(/^DN CAN THU/.test(norm(name))){ DNRAW=rows; continue; }
    if(/^TANG TRUONG/.test(norm(name))){ TTRAW=rows; continue; }
    const b=rows.findIndex(r=>String(r[0]).trim()==='Miền Trung'); if(b<0) continue;
    const keep=[]; for(let i=b;i<rows.length;i++) if(String(rows[i][0]).trim()) keep.push(i);
    TB[norm(name)]={name, head:rows.slice(0,b).map(r=>r.map(c=>String(c).trim())), body:keep.map(i=>{const r=[...rows[i]]; r[0]=String(r[0]).trim(); return r;}),
      dhead:disp.slice(0,b), dbody:keep.map(i=>disp[i])}; }
  const d=tb('DPD0'); const reg=d.body.find(r=>/^\(/.test(r[0])); REGION=reg?reg[0]:d.body[2][0];
  POINTS=d.body.filter(r=>/^[A-Z]{2,5}\d/.test(r[0])).map(r=>r[0]); }
function pivot(rows, disp, h){ const ix=k=>h.indexOf(k), iS=ix('SOURCE'), iK=ix('KPI'), iP=ix('PGD'), iR=ix('REPORT_DATE');
  const fx=re=>h.findIndex(x=>re.test(x)), cols=['T_1','MT','TH','PCT_HT','VS_T_1'].map(ix).concat([fx(/^(SO[ _]?)?DB$|^DU[ _]?BAO$/), fx(/^(%|PCT[ _]?|%HT[ _]?|PCT[ _]HT[ _])DB$/)]);
  const head=['Miền','T-1','MT','TH','%HT','vs. T-1','DB','%DB'], groups={};
  const iN=ix('NHOM'), iD=ix('DEN_NGAY');
  for(let r=1;r<rows.length;r++){ const row=rows[r]; if(!String(row[iP]||'').trim()) continue;
    const grp=String(iN>=0?row[iN]:row[iS]).trim(), src=String(row[iS]).trim(), key='KÊNH|'+grp+'|'+String(row[iK]).trim();
    if(groups[key]&&groups[key].src!==src) continue;
    const g=groups[key]||(groups[key]={src, name:(iN>=0?grp+' · '+src:'Kênh · '+grp)+' · '+String(row[iK]).trim(), head:[head], dhead:[head], body:[], dbody:[]});
    if(iD>=0&&!META.asof3) META.asof3=String((disp[r]||row)[iD]);
    g.body.push([String(row[iP]).trim(),...cols.map(c=>c<0?'':row[c])]); g.dbody.push([String(row[iP]).trim(),...cols.map(c=>c<0?'':(disp[r]||row)[c])]);
    if(iR>=0&&!META.asof2) META.asof2=String((disp[r]||row)[iR]); }
  for(const k in groups) TB[norm(k)]=groups[k]; }
function cell(tab, ent, col, nth){ const t=tb(tab); if(!t) return null; const h=t.head[t.head.length-1]; let ix=-1, c=0;
  for(let i=0;i<h.length;i++) if(h[i]===col){ if(c===(nth||0)){ix=i;break;} c++; }
  if(ix<0) return null; const r=t.body.find(r=>r[0]===ent); return r?num(r[ix]):null; }
const short = n => { if(n===REGION) return 'Toàn khu vực'; const m=n.match(/^([A-Z]+)\d+\.(\S+)\s+(.*)$/); return m?m[1]+' '+m[2]+' '+m[3]:n; };
const typeOf = n => { const m=n.match(/^([A-Z]+)\d/); return m?m[1]:'Khu vực'; };

/* ---------- KPI catalogue ---------- */
const GROUPS=['Dư nợ & chất lượng','Giải ngân & khách hàng','Doanh thu & bảo hiểm','MBBank','KHM theo kênh bán'];
const K=[
 {k:'dpd0',tab:'DPD0',label:'Dư nợ DPD0',s:'DPD0',g:0,u:'amt',vs:'diff'},
 {k:'net',tab:'TĂNG NET',label:'Tăng Net',s:'Tăng Net',g:0,u:'amt',vs:'abs'},
 {k:'rg',tab:'RÚT GỐC',label:'Rút gốc',s:'Rút gốc',g:0,u:'amt',vs:'pct',low:1},
 {k:'ngrg',tab:'NET GIẢI NGÂN - RÚT GỐC',label:'NET GN − Rút gốc',s:'NET GN − RG',g:0,u:'amt',vs:'abs'},
 {k:'rfw',tab:'RFW',label:'%RFW',s:'%RFW',g:0,u:'pct2',vs:'pp',low:1},
 {k:'thu',tab:'TỶ LỆ THU DPD0',label:'Tỷ lệ thu DPD0',s:'Thu DPD0',g:0,u:'pct1',vs:'ppdiff'},
 {k:'tre',tab:'TỶ LỆ TRỄ HẠN',label:'Tỷ lệ trễ hạn',s:'Trễ hạn',g:0,u:'pct1',vs:'ppdiff',low:1},
 {k:'gnt',tab:'GIẢI NGÂN TỔNG',label:'Giải ngân tổng',s:'GN tổng',g:1,u:'amt',vs:'pct'},
 {k:'gnn',tab:'GIẢI NGÂN NET',label:'Giải ngân NET',s:'GN NET',g:1,u:'amt',vs:'pct'},
 {k:'gnkhm',tab:'GIẢI NGÂN KHM',label:'GN khách hàng mới',s:'GN KHM',g:1,u:'amt',vs:'pct'},
 {k:'gnkhql',tab:'GIẢI NGÂN NET KHQL',label:'GN NET khách quay lại',s:'GN KHQL',g:1,u:'amt',vs:'pct'},
 {k:'khm',tab:'KHM',label:'Số khách hàng mới',s:'KH mới',g:1,u:'cnt',vs:'pct'},
 {k:'khql',tab:'KHQL',label:'Số khách quay lại',s:'KH quay lại',g:1,u:'cnt',vs:'pct'},
 {k:'dt',tab:'DOANH THU',label:'Doanh thu',s:'Doanh thu',g:2,u:'amt'},
 {k:'dtv',tab:'DOANH THU VAY',label:'Doanh thu vay',s:'DT vay',g:2,u:'amt'},
 {k:'dtbh',tab:'DOANH THU BẢO HIỂM',label:'Doanh thu bảo hiểm',s:'DT BH',g:2,u:'amt'},
 {k:'bhqd',tab:'PHÍ BẢO HIỂM QUY ĐỔI',label:'Phí BH quy đổi',s:'BH quy đổi',g:2,u:'amt',vs:'pct'},
 {k:'bhbk',tab:'PHÍ BH BÁN KÈM',label:'Phí BH bán kèm',s:'BH bán kèm',g:2,u:'amt',vs:'pct'},
 {k:'bhtn',tab:'PHÍ BH TỰ NGUYỆN',label:'Phí BH tự nguyện',s:'BH tự nguyện',g:2,u:'dec1',vs:'pct'},
 {k:'bhdl',tab:'PHÍ BH ĐỘC LẬP',label:'Phí BH độc lập',s:'BH độc lập',g:2,u:'dec2',vs:'pct'},
 {k:'mbnr',tab:'NẠP RÚT MBBANK',label:'Nạp rút MBBank',s:'Nạp rút MB',g:3,u:'cnt',vs:'pct'},
 {k:'mbtk',tab:'MỞ TÀI KHOẢN MBBANK',label:'Mở tài khoản MBBank',s:'Mở TK MB',g:3,u:'cnt',vs:'pct'},
];
const CH=[['DIGITAL HO','Digital HO','var(--accent)'],['MARKETING PGD','Marketing PGD','var(--cat2)'],['CTV PGD','CTV PGD','var(--cat3)'],['PTĐT','PTĐT','var(--cat4)']];
const ctab=(ch,kpi)=>'KÊNH|'+ch+'|'+kpi;
CH.forEach(([ch,lab],i)=>{ K.push({k:'c'+i+'khm',tab:ctab(ch,'KHM'),label:'KHM · '+lab,s:'KHM '+lab,g:4,u:'cnt',vs:'pct'},
  {k:'c'+i+'form',tab:ctab(ch,'FORM'),label:'Form · '+lab,s:'Form '+lab,g:9,u:'cnt',vs:'pct'},
  {k:'c'+i+'f2s',tab:ctab(ch,'F2S'),label:'F2S · '+lab,s:'F2S '+lab,g:9,u:'pct1',vs:'pp'},
  {k:'c'+i+'gn',tab:ctab(ch,'GIẢI NGÂN'),label:'Giải ngân · '+lab,s:'GN '+lab,g:9,u:'amt',vs:'pct'}); });
const CHD=[
 {key:'HO',lab:'Digital HO',src:'Chi tiết HO',progs:[['OWNED','Owned','var(--p2)','FORM','Form','F2S'],['PAID','Paid','var(--p1)','FORM','Form','F2S']]},
 {key:'MKT',lab:'Marketing PGD',src:'Chi tiết MKT',progs:[['DIGITAL MẠNG LƯỚI','Digital mạng lưới','var(--p2)','FORM','Form','F2S','TASK'],['TRADE','Trade','var(--p3)','FORM','Form','F2S','TASK']]},
 {key:'PT',lab:'PTĐT',src:'Chi tiết PTĐT',progs:[['PTĐT LEAD','Lead','var(--p1)','FORM','Form','F2S'],['PTĐT E2E 3P','E2E 3P','var(--p2)','APPFORM','AppForm','A2S'],['PTĐT QUICK-OFFER','Quick-offer','var(--p3)','QO','QO','QO2S']]}];
let ptCh=0;
CHD.forEach((c,ci)=>c.progs.forEach(([g,lab,,inK,inL,cvK,pre],pi)=>{ const id='x'+ci+'_'+pi;
  K.push({k:id+'in',tab:ctab(g,inK),label:inL+' · '+lab,s:inL+' '+lab,g:9,u:'cnt',vs:'pct'},
   {k:id+'cv',tab:ctab(g,cvK),label:cvK+' · '+lab,s:cvK+' '+lab,g:9,u:'pct1',vs:'pp'},
   {k:id+'sale',tab:ctab(g,'SALE'),label:'Sale · '+lab,s:'Sale '+lab,g:9,u:'cnt',vs:'pct'},
   {k:id+'khm',tab:ctab(g,'KHM'),label:'KHM · '+lab,s:'KHM '+lab,g:9,u:'cnt',vs:'pct'});
  if(pre) K.push({k:id+'pre',tab:ctab(g,pre),label:'Task · '+lab,s:'Task '+lab,g:9,u:'cnt'}); }));
const ptChoices=ci=>{ const c=CHD[ci], ids=c.progs.map((p,pi)=>'x'+ci+'_'+pi); const o=[];
  ['khm','in','cv','pre'].forEach(s=>ids.forEach((id,pi)=>{ if(s!=='pre'||c.progs[pi][6]) o.push(id+s); })); return o; };
const KB=K.filter(d=>d.g<5);
const KM=Object.fromEntries(K.map(x=>[x.k,x]));
const fh=v=>v.hdb!=null?v.hdb:v.ht;   // %HT dự báo (ưu tiên) hoặc %HT hiện tại
const cellAny=(tab,ent,names)=>{ for(const n of names){ const v=cell(tab,ent,n); if(v!=null) return v; } return null; };
function kv(k, ent){ const d=KM[k]; const o={t1:cell(d.tab,ent,'T-1'), mt:cell(d.tab,ent,'MT'), th:cell(d.tab,ent,'TH'), ht:cell(d.tab,ent,'%HT'), vs:cell(d.tab,ent,'vs. T-1'),
    db:cellAny(d.tab,ent,['DB','Số DB','SỐ DB','Dự báo']), hdb:cellAny(d.tab,ent,['%DB','% DB','%HT DB','%HT dự báo'])};
  if(o.hdb==null&&o.db!=null&&o.mt) o.hdb=o.db/o.mt;
  if(d.vs==='diff'||d.vs==='ppdiff') o.vs=(o.th!=null&&o.t1!=null)?o.th-o.t1:null;
  if(o.ht==null && o.mt!=null) o.ht = o.th==null?0:null;
  return o; }
const T={good:1,warn:0.9,rg:0.05,rfw:1.5};
function st(ht, k, th){ if(k==='net'&&th<0) return ['NET ÂM','solid']; if(ht==null) return ['–','na'];
  return ht>=T.good?['TỐT','good']:ht>=T.warn?['THEO DÕI','warn']:['CẢNH BÁO','crit']; }

/* ---------- formatting ---------- */
const NF=(a,b)=>new Intl.NumberFormat('vi-VN',{minimumFractionDigits:a,maximumFractionDigits:b});
const nf0=NF(0,0), nf1=NF(1,1), nf2=NF(2,2);
const fmt=v=>v==null?'–':nf0.format(Math.round(v)||0);
const sfmt=v=>v==null?'–':(Math.round(v)>0?'+':'')+fmt(v);
const pct0=v=>v==null?'–':nf0.format(v*100)+'%';
const pct1=v=>v==null?'–':nf1.format(v*100)+'%';
const pct2=v=>v==null?'–':nf2.format(v*100)+'%';
const spct=v=>v==null?'–':(v>0?'+':'')+pct0(v);
const pp=v=>v==null?'–':(v>0?'+':'')+nf1.format(v*100)+' điểm';
const fu=(u,v)=>u==='pct1'?pct1(v):u==='pct2'?pct2(v):u==='dec1'?(v==null?'–':nf1.format(v)):u==='dec2'?(v==null?'–':nf2.format(v)):fmt(v);
const fvs=(d,v)=>!d.vs||v==null?'':d.vs==='abs'||d.vs==='diff'?sfmt(v):d.vs==='pct'?spct(v):pp(v);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const col=c=>'var(--'+(c==='solid'?'crit':c==='na'?'muted':c)+')';
const $=id=>document.getElementById(id);

/* ---------- Tracking-derived (Net bridge, risk) ---------- */
function trk(ent){ const g=c=>cell('Tracking MT Vùng',ent,c)||0;
  const o={name:ent, short:short(ent), type:typeOf(ent), dk:g('DPD0 đầu kỳ'), dpd0:g('DPD0 hiện tại'), netMT:g('Net MT'), netTH:g('Net TH'), netVs1:g('Net vs. T-1'),
    gnt:g('GN TH'), rgTH:g('RG TH'), rgMT:g('RG MT'), prgVs:g('%RG vs. T-1'), prgTH:g('%RG TH'), rfwTH:g('RFW TH'), prfwTH:g('%RFW TH'), prfwMT:g('%RFW MT'), rb:g('RB TH'), gnrfw:g('GN-RFW trong tháng')};
  o.hut=o.netTH-o.netMT; o.rfwRatio=o.prfwMT?o.prfwTH/o.prfwMT:0; return o; }
let R, P;
function deriveAll(){ R=trk(REGION); P=POINTS.map(trk);
  const regMT=R.prfwMT;
  [R,...P].forEach(o=>{ const gnn=kv('gnn',o.name), rg=kv('rg',o.name);
    o.flags=[]; if(o.netTH<0) o.flags.push('NET-ÂM'); if(o.prfwTH>T.rfw*regMT) o.flags.push('RFW-CAO'); if(o.gnrfw>0) o.flags.push('GN-XẤU');
    if(o.prgVs>T.rg) o.flags.push('RG-TĂNG'); if(gnn.ht!=null&&gnn.ht<T.warn) o.flags.push('GN-NET-CHẬM');
    const c=[]; if(gnn.ht!=null&&gnn.ht<T.warn) c.push('GN NET chỉ đạt '+pct0(gnn.ht)+' MT');
    if(rg.ht!=null&&rg.ht<T.warn) c.push('rút gốc '+fmt(o.rgTH)+' vượt trần '+fmt(o.rgMT));
    if(o.prfwTH>o.prfwMT) c.push('%RFW '+pct2(o.prfwTH)+' vượt MT '+pct2(o.prfwMT));
    if(o.gnrfw>0) c.push(fmt(o.gnrfw)+' giải ngân mới đã chuyển quá hạn');
    o.cause=o.hut>=0?'Đạt MT tăng Net':(c.length?c.join('; '):'Hụt nhẹ, các chỉ số khác trong ngưỡng'); }); }

/* ---------- state ---------- */
let sel=-1;  // -1 = khu vực
const ent=()=>sel<0?REGION:POINTS[sel];
const cur=()=>sel<0?R:P[sel];
let view='tq';
const choose={dn:'dpd0', gn:'gnn', dt:'dtbh', mb:'mbtk', kn:'c0khm', pt:'x0_0khm'};
const CHOICES={dn:['dpd0','net','thu','rfw','rg','ngrg','tre'], gn:['gnn','khm','gnt','gnkhm','gnkhql','khql'], dt:['dtbh','bhqd','bhbk','bhtn','bhdl','dt','dtv'], mb:['mbnr','mbtk'], kn:['c0khm','c1khm','c2khm','c3khm','c0form','c1form','c2form','c3form','c0f2s','c1f2s','c2f2s','c3f2s']};

/* ---------- shared pieces ---------- */
function bar(p, c){ const w=Math.max(0,Math.min(p==null?0:p,1.5))/1.5*100;
  return '<div class="barbox"><div class="bar"><i style="width:'+w+'%;background:'+col(c)+'"></i><span class="mark" style="left:calc('+(100/1.5)+'% - 1px)"></span></div><span class="cap" style="left:'+(100/1.5)+'%">100% MT</span></div>'; }
function tile(k){ const d=KM[k], v=kv(k,ent()), s=st(v.ht,k,v.th), c=sc(s); const m=[];
  if(v.mt!=null) m.push([d.low?'Trần':'MT', fu(d.u,v.mt)]); if(v.t1!=null) m.push(['T-1', fu(d.u,v.t1)]);
  if(v.vs!=null) m.push(['So T-1', fvs(d,v.vs), (d.low?v.vs>0:v.vs<0)?'neg':'pos']);
  return '<article class="tile '+c+'"><div class="htop"><span class="hl">'+d.label+(d.low?'<small>MT là trần</small>':'')+'</span>'+(v.ht!=null?'<span class="gauge">'+ring(v.ht,col(s[1]))+'<b class="num">'+pct0(v.ht)+'</b></span>':'')+'</div>'+
    '<div class="big num" data-n="'+(v.th??'')+'" data-u="'+d.u+'">'+fu(d.u,v.th)+'</div>'+(s[1]==='solid'?'<span class="pill crit" style="align-self:flex-start">NET ÂM</span>':'')+
    '<div class="metas">'+m.map(x=>'<div class="meta"><span>'+x[0]+'</span><b class="num '+(x[2]||'')+'">'+x[1]+'</b></div>').join('')+'</div></article>'; }
function plainTile(label, big, meta){ return '<article class="tile na"><div class="head"><span class="eyebrow">'+label+'</span></div><div class="big num">'+big+'</div>'+meta.map(x=>'<div class="meta"><span>'+x[0]+'</span><b class="num">'+x[1]+'</b></div>').join('')+'</article>'; }
function ticks(lo,hi,n){ const sp=hi-lo||1, raw=sp/n, mag=Math.pow(10,Math.floor(Math.log10(raw))), s=[1,2,2.5,5,10].map(x=>x*mag).find(x=>sp/x<=n)||raw;
  const t=[]; for(let v=Math.ceil(lo/s)*s; v<=hi+1e-9; v+=s) t.push(+v.toFixed(6)); return t; }
function wireRows(svg){ svg.querySelectorAll('.row').forEach(g=>g.addEventListener('click',()=>select(+g.dataset.i))); }

/* point bars of %HT for any KPI */
function chooser(where){ const host=document.querySelector('[data-chooser="'+where+'"]'); const k=choose[where], d=KM[k];
  host.innerHTML='<div class="ph"><h2>%HT theo PGD · '+d.label+'</h2><span class="sub">Bấm chỉ tiêu để đổi</span></div><div class="chips">'+
    CHOICES[where].map(x=>'<button class="chip" type="button" data-k="'+x+'" aria-pressed="'+(x===k)+'">'+KM[x].s+'</button>').join('')+'</div><div class="scrollx w"><svg viewBox="0 0 560 360" role="img" aria-label="%HT theo PGD"></svg></div>';
  host.querySelectorAll('button.chip').forEach(b=>b.addEventListener('click',()=>{choose[where]=b.dataset.k; chooser(where);}));
  const svg=host.querySelector('svg');
  const rows=POINTS.map((n,i)=>({i,n,v:kv(k,n)})).sort((a,b)=>(a.v.ht??-9)-(b.v.ht??-9));
  const rowH=24, Tp=8, W=1000, H=Tp+rows.length*rowH+22, L=190, Rr=190;
  svg.setAttribute('viewBox','0 0 '+W+' '+H);
  const lo=Math.max(-0.5,Math.min(0,...rows.map(r=>r.v.ht??0))), hi=Math.max(1.2,Math.min(2,Math.max(...rows.map(r=>r.v.ht??0))));
  const x=v=>L+(Math.max(lo,Math.min(hi,v))-lo)/(hi-lo)*(W-L-Rr);
  let s='';
  ticks(lo,hi,5).forEach(t=>{s+='<line class="grid" x1="'+x(t)+'" x2="'+x(t)+'" y1="'+Tp+'" y2="'+(H-20)+'"/><text class="t-muted" x="'+x(t)+'" y="'+(H-5)+'" text-anchor="middle" font-size="10.5">'+Math.round(t*100)+'%</text>';});
  rows.forEach((r,j)=>{ const y0=Tp+j*rowH, cy=y0+rowH/2, s2=st(r.v.ht,k,r.v.th), ht=r.v.ht??0;
    s+='<g class="row'+(r.i===sel?' sel':'')+'" data-i="'+r.i+'"><rect class="hl" x="0" y="'+y0+'" width="'+W+'" height="'+rowH+'" rx="4" fill="transparent"/>';
    s+='<text x="6" y="'+(cy+4)+'" font-size="12">'+esc(short(r.n))+'</text>';
    const a=x(Math.min(0,ht)), b=x(Math.max(0,ht));
    s+='<rect x="'+a+'" y="'+(cy-7)+'" width="'+Math.max(1.5,b-a)+'" height="14" rx="2" fill="'+col(s2[1])+'" fill-opacity=".85"><title>'+esc(short(r.n))+': '+fu(d.u,r.v.th)+' / MT '+fu(d.u,r.v.mt)+'</title></rect>';
    if(ht>hi) s+='<text x="'+(b+3)+'" y="'+(cy+4)+'" font-size="11" class="t-muted">›</text>';
    s+='<text class="num" x="'+(W-6)+'" y="'+(cy+4)+'" text-anchor="end" font-size="11.5"><tspan font-weight="700" fill="'+col(s2[1])+'">'+pct0(r.v.ht)+'</tspan><tspan class="t-muted" dx="8">'+fu(d.u,r.v.th)+' / '+fu(d.u,r.v.mt)+'</tspan></text></g>'; });
  s='<line stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="4 3" stroke-opacity=".6" x1="'+x(1)+'" x2="'+x(1)+'" y1="'+Tp+'" y2="'+(H-20)+'"/><line class="axis" x1="'+x(0)+'" x2="'+x(0)+'" y1="'+Tp+'" y2="'+(H-20)+'"/>'+s;
  svg.innerHTML=s; wireRows(svg);
  { const m=mlist(svg); if(m) hbars(m, rows.map(r=>{ const s2=st(r.v.ht,k,r.v.th); return {i:r.i,name:esc(short(r.n)),right:'<b style="color:'+col(s2[1])+'">'+pct0(r.v.ht)+'</b> <span class="t-muted">'+fu(d.u,r.v.th)+' / '+fu(d.u,r.v.mt)+'</span>',segs:[{a:0,b:r.v.ht??0,c:col(s2[1])}],mark:1}; }), Math.min(0,lo), Math.min(hi,1.6)); } }

/* ---------- TỔNG QUAN ---------- */
const GPAGE=['dn','gn','dt','mb','kn'];
const PAGES={tc:'Trang chính',va:'Việc anh cần làm',kd:'Báo cáo kinh doanh',dkm:'Điều khiển Mèo',vpk:'Văn phòng KV 5.5',rm:'Review KQKD tháng',nr:'Báo cáo NET ngày',ht:'Review KQKD tuần',q4:'Bộ KPI Q4/2026',no:'Cảnh báo nợ',tq:'Tổng quan',hs:'Hồ sơ PGD',xh:'Xếp hạng PGD',cb:'Cơ hội & Cảnh báo',dn:'DPD0 · NET · TLT · RFW',tt:'Tăng trưởng DPD0',ck:'Cam kết chỉ tiêu',hd:'Hành động chuẩn',bb:'Biên bản làm việc',gn:'GN NET · KHM',kn:'Kênh bán',pt:'Chi tiết kênh',dt:'Bảo hiểm',nk:'Ai đã xem',mb:'MBBank',kt:'Kiểm tra dữ liệu',raw:'Dữ liệu gốc'};
const sc=s=>s[1]==='solid'?'crit':s[1];
const wide=()=>window.matchMedia('(min-width:1024px)').matches;
const openG=new Set([0,1]);
function ring(p,c){ const r=27, C=2*Math.PI*r, f=Math.max(0,Math.min(p??0,1));
  return '<svg class="ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="'+r+'" class="rt"/><circle cx="32" cy="32" r="'+r+'" class="rv" style="stroke:'+c+';--len:'+(C*f).toFixed(1)+';--c:'+C.toFixed(1)+'" stroke-dasharray="'+(C*f).toFixed(1)+' '+C.toFixed(1)+'"/></svg>'; }
function heroCard(k,ix){ const d=KM[k], v=kv(k,ent()), s=st(v.ht,k,v.th), c=sc(s);
  const vsCls=v.vs==null?'':(d.low?v.vs>0:v.vs<0)?'neg':'pos';
  return '<button type="button" class="hcard '+c+(ix===0?' feat':'')+'" data-go="'+GPAGE[d.g]+'">'+
    '<span class="htop"><span class="hl">'+esc(d.label)+'<small>'+GROUPS[d.g]+'</small></span><span class="gauge">'+ring(v.ht,col(s[1]))+'<b class="num">'+(v.ht!=null?pct0(v.ht):'–')+'</b></span></span>'+
    '<span class="hv num" data-n="'+(v.th??'')+'" data-u="'+d.u+'">'+fu(d.u,v.th)+'</span>'+
    '<span class="hm"><span>MT <b class="num">'+fu(d.u,v.mt)+'</b></span>'+(v.vs!=null?'<span class="delta num '+vsCls+'">'+(v.vs<0?'▼ ':'▲ ')+fvs(d,v.vs)+' so T-1</span>':'')+'</span>'+
    '<span class="hstat">'+(s[1]==='solid'?s[0]:s[1]==='good'?'Đạt MT':s[1]==='warn'?'Theo dõi':s[1]==='crit'?'Cảnh báo':'')+'</span></button>'; }
const RM=window.matchMedia('(prefers-reduced-motion: reduce)');
function countUp(root){ if(RM.matches||document.hidden) return; root.querySelectorAll('[data-n]').forEach(el=>{ const to=+el.dataset.n, u=el.dataset.u; if(!el.dataset.n||!isFinite(to)) return;
  const id=(el._cu||0)+1; el._cu=id; const fin=()=>{ if(el._cu===id) el.textContent=fu(u,to); };
  const t0=performance.now(), dur=800; const step=t=>{ if(el._cu!==id) return; const k=Math.min(1,(t-t0)/dur), e=1-Math.pow(1-k,3); el.textContent=fu(u,to*e); if(k<1) requestAnimationFrame(step); else fin(); };
  requestAnimationFrame(step); setTimeout(fin, dur+250); }); }
function tilt(root){ if(RM.matches||!window.matchMedia('(hover:hover)').matches) return;
  root.querySelectorAll('.hcard,.tile').forEach(el=>{ if(el.dataset.tilt) return; el.dataset.tilt=1; el.addEventListener('pointermove',e=>{ const r=el.getBoundingClientRect(), x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
      el.style.transform='perspective(900px) rotateX('+(-y*7).toFixed(2)+'deg) rotateY('+(x*9).toFixed(2)+'deg) translateY(-3px)'; el.style.setProperty('--mx',(x+.5)*100+'%'); el.style.setProperty('--my',(y+.5)*100+'%'); });
    el.addEventListener('pointerleave',()=>{ el.style.transform=''; }); }); }
function renderOverview(){ const e=ent();
  const vals=KB.map(d=>({d,v:kv(d.k,e)})).filter(o=>o.v.ht!=null);
  const ok=vals.filter(o=>o.v.ht>=T.good).length, warn=vals.filter(o=>o.v.ht>=T.warn&&o.v.ht<T.good).length, bad=vals.length-ok-warn;
  $('ovHead').innerHTML='<div class="ovt"><span class="eyebrow">'+(sel<0?'Toàn khu vực · '+POINTS.length+' PGD':'PGD')+'</span><h2>'+esc(short(e))+' đạt <span class="num">'+ok+'/'+vals.length+'</span> chỉ tiêu</h2></div>'+
    '<div class="seg" role="img" aria-label="'+ok+' đạt, '+warn+' theo dõi, '+bad+' cảnh báo">'+(ok?'<i class="good" style="flex:'+ok+'"></i>':'')+(warn?'<i class="warn" style="flex:'+warn+'"></i>':'')+(bad?'<i class="crit" style="flex:'+bad+'"></i>':'')+'</div>'+
    '<div class="seglg"><span><i class="good"></i><b class="num">'+ok+'</b> đạt ≥ 100%</span><span><i class="warn"></i><b class="num">'+warn+'</b> theo dõi 90–100%</span><span><i class="crit"></i><b class="num">'+bad+'</b> cảnh báo &lt; 90%</span></div>';
  $('hero').innerHTML=['net','dpd0','gnn','khm','dt'].map(heroCard).join('');
  const worst=vals.filter(o=>o.v.ht<T.warn||(o.d.k==='net'&&o.v.th<0)).sort((a,b)=>a.v.ht-b.v.ht).slice(0,6);
  $('attnSub').textContent=worst.length?'Thấp nhất '+worst.length+'/'+bad+' chỉ tiêu dưới 90% MT':'';
  $('attn').innerHTML=worst.length?worst.map(o=>{ const s=st(o.v.ht,o.d.k,o.v.th);
    return '<button type="button" class="arow" data-go="'+GPAGE[o.d.g]+'"><span class="an"><b>'+esc(o.d.label)+'</b><small>'+GROUPS[o.d.g]+'</small></span><span class="av num">'+fu(o.d.u,o.v.th)+'<small>MT '+fu(o.d.u,o.v.mt)+'</small></span><span class="pill '+sc(s)+'">'+(s[1]==='solid'?s[0]:pct0(o.v.ht))+'</span></button>'; }).join(''):'<p class="sub">Không có chỉ tiêu nào dưới 90% MT.</p>';
  const pp=$('pgdPanel');
  if(!canRank()){ pp.hidden=true; } else { pp.hidden=false; const rk=ranking();
    const item=r=>{ const j=rk.indexOf(r); return '<button type="button" class="prow'+(r.i===sel?' on':'')+'" data-i="'+r.i+'"><span class="rk num">'+(j+1)+'</span><span class="pn">'+esc(short(r.n))+'</span><span class="scorebar"><i style="width:'+Math.min(100,r.score/1.5)+'%;background:'+col(st(r.score/100)[1])+'"></i></span><b class="num">'+nf0.format(r.score)+'</b></button>'; };
    if(sel<0){ $('pgdTitle').textContent='3 PGD đầu và 3 PGD cuối';
      $('pgdMini').innerHTML='<div class="plist">'+rk.slice(0,3).map(item).join('')+'<div class="pgap" aria-hidden="true">· · ·</div>'+rk.slice(-3).map(item).join('')+'</div><p class="foot">Điểm = %HT bình quân có trọng số của '+KB.length+' chỉ tiêu, 100 = vừa đủ MT. Bấm một PGD để mở hồ sơ.</p>';
    } else { const pos=rk.findIndex(r=>r.i===sel); $('pgdTitle').textContent='Vị trí trong khu vực';
      $('pgdMini').innerHTML='<div class="rankbig"><span class="num">'+(pos+1)+'</span><small>/ '+rk.length+' PGD · điểm '+nf0.format(rk[pos].score)+'</small></div><div class="plist">'+rk.slice(Math.max(0,pos-1),pos+2).map(item).join('')+'</div><button type="button" class="btn" data-go="hs">Mở hồ sơ PGD</button>'; } }
  const big=wide();
  $('board').innerHTML=GROUPS.map((g,gi)=>{ const ks=K.filter(d=>d.g===gi), sv=ks.map(d=>({d,v:kv(d.k,e)})), ht=sv.filter(o=>o.v.ht!=null);
    const c3=[ht.filter(o=>o.v.ht>=T.good).length, ht.filter(o=>o.v.ht>=T.warn&&o.v.ht<T.good).length, ht.filter(o=>o.v.ht<T.warn).length];
    return '<details class="kgrp" data-g="'+gi+'"'+(openG.has(gi)?' open':'')+'><summary><span class="gname">'+g+'</span><span class="gcnt">'+(c3[0]?'<span class="dot good"></span>'+c3[0]:'')+(c3[1]?'<span class="dot warn"></span>'+c3[1]:'')+(c3[2]?'<span class="dot crit"></span>'+c3[2]:'')+'</span><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></summary>'+
    sv.map(({d,v})=>{ const s=st(v.ht,d.k,v.th), w=Math.max(0,Math.min(v.ht??0,1.5))/1.5*100;
      return '<div class="krow"><div class="nm">'+d.label+(d.low?'<small>MT là trần</small>':'')+'</div><div class="v num">'+fu(d.u,v.th)+'<small>MT '+fu(d.u,v.mt)+'</small></div>'+
      '<div class="mini"><i style="width:'+w+'%;background:'+col(s[1])+'"></i><b style="left:'+(100/1.5)+'%"></b></div><div><span class="pill '+sc(s)+'">'+(v.ht!=null?pct0(v.ht):'–')+'</span></div><div class="vs num">'+fvs(d,v.vs)+'</div></div>'; }).join('')+'</details>'; }).join('');
  $('board').querySelectorAll('details').forEach(el=>el.addEventListener('toggle',()=>{ const g=+el.dataset.g; el.open?openG.add(g):openG.delete(g); }));
  wireGo($('v-tq'));
  $('v-tq').querySelectorAll('.prow').forEach(el=>el.addEventListener('click',()=>{ sel=+el.dataset.i; $('pick').value=String(sel); show('hs'); }));
}
function wireGo(root){ root.querySelectorAll('[data-go]').forEach(el=>el.addEventListener('click',()=>show(el.dataset.go))); }
function renderHeat(){ const e=ent();
  const groupsHead='<tr><th></th>'+GROUPS.map((g,gi)=>'<th class="grp" colspan="'+K.filter(d=>d.g===gi).length+'">'+g+'</th>').join('')+'</tr>';
  const kHead='<tr><th>PGD</th>'+KB.map((d,i)=>'<th class="k'+(i&&KB[i-1].g!==d.g?' gl':'')+'">'+d.s+'</th>').join('')+'</tr>';
  const rowH=(n,i)=>'<tr class="click'+(i===-1?' reg':'')+(i===sel?' sel':'')+'" data-i="'+i+'"><td>'+esc(short(n))+'</td>'+
    KB.map((d,j)=>{const v=kv(d.k,n), s=st(v.ht,d.k,v.th); return '<td class="h '+sc(s)+(j&&KB[j-1].g!==d.g?' gl':'')+'" title="'+esc(d.label)+': '+fu(d.u,v.th)+' / MT '+fu(d.u,v.mt)+'">'+pct0(v.ht)+'</td>';}).join('')+'</tr>';
  $('heatTitle').textContent='Bản đồ %HT · '+POINTS.length+' PGD × '+KB.length+' chỉ tiêu';
  $('heat').innerHTML='<thead>'+groupsHead+kHead+'</thead><tbody>'+rowH(REGION,-1)+POINTS.map((n,i)=>rowH(n,i)).join('')+'</tbody>';
  $('heat').querySelectorAll('tr.click').forEach(tr=>tr.addEventListener('click',()=>select(+tr.dataset.i)));
}

/* ---------- DƯ NỢ ---------- */
function renderDN(){
  $('dnTiles').innerHTML=['dpd0','net','thu','rfw','ngrg','tre'].map(tile).join('');
  // waterfall
  // 23/12 (Codex #175): cot tong = NET nguon (Net TH), khong cong lai tu thanh phan; khong dua Roll back vao NET thang (AGENTS.md).
  // GN tong − RG = GN NET − RG thuc; phan chenh con lai voi NET nguon de "Khác", khong tu gan cho RB/GN-RFW.
  const c=cur(); const base=c.gnt-c.rgTH-c.rfwTH; const steps=[['GN tổng',c.gnt],['RG',-c.rgTH],['RFW',-c.rfwTH],['Khác',c.netTH-base]];
  let acc=0; const bars=steps.map(([l,v])=>{const a=acc; acc+=v; return {l,v,a,b:acc};}); bars.push({l:'Tăng Net',v:c.netTH,a:0,b:c.netTH,total:1});
  const W=560,H=300,L=58,Rr=12,Tp=26,B=40; const vs=bars.flatMap(b=>[b.a,b.b]); let lo=Math.min(0,...vs), hi=Math.max(0,...vs); const pd=(hi-lo)*.06; hi+=pd; if(lo<0) lo-=pd;
  const y=v=>Tp+(hi-v)/(hi-lo)*(H-Tp-B), bw=(W-L-Rr)/bars.length, x=i=>L+i*bw; let s='';
  ticks(lo,hi,5).forEach(t=>{s+='<line class="grid" x1="'+L+'" x2="'+(W-Rr)+'" y1="'+y(t)+'" y2="'+y(t)+'"/><text class="t-muted" x="'+(L-8)+'" y="'+(y(t)+4)+'" text-anchor="end" font-size="11">'+fmt(t)+'</text>';});
  s+='<line class="axis" x1="'+L+'" x2="'+(W-Rr)+'" y1="'+y(0)+'" y2="'+y(0)+'"/>';
  bars.forEach((b,i)=>{ const top=y(Math.max(b.a,b.b)), h=Math.max(1.5,Math.abs(y(b.a)-y(b.b))), fill=b.total?'var(--accent)':(b.v>=0?'var(--good)':'var(--crit)'), bx=x(i)+bw*.18, w=bw*.64;
    s+='<rect fill="'+fill+'" x="'+bx+'" y="'+top+'" width="'+w+'" height="'+h+'" rx="3"><title>'+b.l+': '+sfmt(b.v)+'</title></rect>';
    if(i<bars.length-1) s+='<line class="grid" stroke-dasharray="3 3" x1="'+(bx+w)+'" x2="'+(x(i+1)+bw*.18)+'" y1="'+y(b.b)+'" y2="'+y(b.b)+'"/>';
    s+='<text class="num" x="'+(bx+w/2)+'" y="'+(b.v>=0?top-6:top+h+14)+'" text-anchor="middle" font-size="12" font-weight="600">'+(b.total?fmt(b.v):sfmt(b.v))+'</text>';
    s+='<text class="t-muted" x="'+(bx+w/2)+'" y="'+(H-14)+'" text-anchor="middle" font-size="12">'+b.l+'</text>'; });
  $('wf').innerHTML=s; { const m=mlist($('wf')); if(m) hbars(m, bars.map(b=>({name:b.l,right:'<b class="'+(b.total?'':b.v>=0?'pos':'neg')+'">'+(b.total?fmt(b.v):sfmt(b.v))+'</b>',segs:[{a:b.a,b:b.b,c:b.total?'var(--accent)':(b.v>=0?'var(--good)':'var(--crit)')}]})), lo, hi); } $('wfTitle').textContent='Cầu nối Net · '+c.short;
  // net by point
  { const rows=P.map((p,i)=>({p,i})).sort((a,b)=>a.p.hut-b.p.hut); const rowH=27,Tp=10,W=560,H=Tp+rows.length*rowH+24,L=172,Rr=78; const svg=$('byPoint');
    svg.setAttribute('viewBox','0 0 '+W+' '+H); const vv=rows.flatMap(o=>[o.p.netTH,o.p.netMT,0]); let lo=Math.min(...vv),hi=Math.max(...vv); const pd=(hi-lo)*.04; lo-=pd; hi+=pd;
    const x=v=>L+(v-lo)/(hi-lo)*(W-L-Rr); let s='';
    ticks(lo,hi,4).forEach(t=>{s+='<line class="grid" x1="'+x(t)+'" x2="'+x(t)+'" y1="'+Tp+'" y2="'+(H-22)+'"/><text class="t-muted" x="'+x(t)+'" y="'+(H-6)+'" text-anchor="middle" font-size="10.5">'+fmt(t)+'</text>';});
    rows.forEach((o,k)=>{ const p=o.p, y0=Tp+k*rowH, cy=y0+rowH/2, c2=p.netTH<0?'crit':st(p.netMT?p.netTH/p.netMT:0)[1];
      s+='<g class="row'+(o.i===sel?' sel':'')+'" data-i="'+o.i+'"><rect class="hl" x="0" y="'+y0+'" width="'+W+'" height="'+rowH+'" rx="4" fill="transparent"/><text x="6" y="'+(cy+4)+'" font-size="12">'+esc(p.short)+'</text>';
      const a=x(Math.min(0,p.netTH)), b=x(Math.max(0,p.netTH));
      s+='<rect x="'+a+'" y="'+(cy-7)+'" width="'+Math.max(1.5,b-a)+'" height="14" rx="2" fill="'+col(c2)+'"><title>'+esc(p.short)+': '+fmt(p.netTH)+' / MT '+fmt(p.netMT)+'</title></rect>';
      s+='<text class="num" x="'+(p.netTH<0?a-4:b+4)+'" y="'+(cy+4)+'" text-anchor="'+(p.netTH<0?'end':'start')+'" font-size="10.5" font-weight="600" fill="'+col(c2)+'">'+fmt(p.netTH)+'</text>';
      s+='<line x1="'+x(p.netMT)+'" x2="'+x(p.netMT)+'" y1="'+(cy-10)+'" y2="'+(cy+10)+'" stroke="var(--ink)" stroke-width="2"/>';
      s+='<text class="num" x="'+(W-6)+'" y="'+(cy+4)+'" text-anchor="end" font-size="12" font-weight="600" fill="'+(p.hut<0?'var(--crit)':'var(--good)')+'">'+sfmt(p.hut)+'</text></g>'; });
    s+='<line class="axis" x1="'+x(0)+'" x2="'+x(0)+'" y1="'+Tp+'" y2="'+(H-22)+'"/>'; svg.innerHTML=s; wireRows(svg);
    { const m=mlist(svg); if(m) hbars(m, rows.map(o=>{ const p=o.p, c2=p.netTH<0?'crit':st(p.netMT?p.netTH/p.netMT:0)[1]; return {i:o.i,name:esc(p.short),right:'<b style="color:'+col(c2)+'">'+fmt(p.netTH)+'</b> <span class="t-muted">/ MT '+fmt(p.netMT)+'</span> · <b class="'+(p.hut<0?'neg':'pos')+'">'+sfmt(p.hut)+'</b>',segs:[{a:0,b:p.netTH,c:col(c2)}],mark:p.netMT}; }), lo, hi); } }
  // matrix
  { const W=560,H=440,L=48,Rr=16,Tp=16,B=40; $('mx').setAttribute('viewBox','0 0 560 440'); const xs=P.map(p=>p.prgVs); let xlo=Math.min(-0.04,...xs), xhi=Math.max(T.rg+0.04,...xs); const xp=(xhi-xlo)*.06; xlo-=xp; xhi+=xp; const CAP=2.5;
    const x=v=>L+(v-xlo)/(xhi-xlo)*(W-L-Rr), y=v=>Tp+(CAP-Math.min(v,CAP))/CAP*(H-Tp-B); let s='';
    s+='<rect x="'+x(T.rg)+'" y="'+Tp+'" width="'+(W-Rr-x(T.rg))+'" height="'+(y(1)-Tp)+'" fill="var(--crit-soft)"/><rect x="'+L+'" y="'+Tp+'" width="'+(x(T.rg)-L)+'" height="'+(y(1)-Tp)+'" fill="var(--warn-soft)" opacity=".7"/><rect x="'+x(T.rg)+'" y="'+y(1)+'" width="'+(W-Rr-x(T.rg))+'" height="'+(H-B-y(1))+'" fill="var(--warn-soft)" opacity=".45"/>';
    [0,.5,1,1.5,2,2.5].forEach(t=>{s+='<text class="t-muted" x="'+(L-6)+'" y="'+(y(t)+4)+'" text-anchor="end" font-size="10.5">'+(t===CAP?'≥':'')+String(t).replace('.',',')+'×</text>';});
    ticks(xlo,xhi,6).forEach(t=>{s+='<text class="t-muted" x="'+x(t)+'" y="'+(H-B+16)+'" text-anchor="middle" font-size="10.5">'+(t>0?'+':'')+Math.round(t*100)+'đ</text>';});
    s+='<line class="axis" x1="'+L+'" x2="'+(W-Rr)+'" y1="'+(H-B)+'" y2="'+(H-B)+'"/><line class="axis" x1="'+L+'" x2="'+L+'" y1="'+Tp+'" y2="'+(H-B)+'"/><line stroke="var(--muted)" stroke-dasharray="4 3" x1="'+x(T.rg)+'" x2="'+x(T.rg)+'" y1="'+Tp+'" y2="'+(H-B)+'"/><line stroke="var(--muted)" stroke-dasharray="4 3" x1="'+L+'" x2="'+(W-Rr)+'" y1="'+y(1)+'" y2="'+y(1)+'"/>';
    const q=(a,b,an,t)=>'<text class="t-muted" x="'+a+'" y="'+b+'" text-anchor="'+an+'" font-size="11" font-weight="600" letter-spacing=".04em">'+t+'</text>';
    s+=q(W-Rr-6,Tp+14,'end','ƯU TIÊN 1')+q(L+6,Tp+14,'start','CHẤT LƯỢNG NỢ')+q(W-Rr-6,H-B-8,'end','GIỮ CHÂN KHÁCH')+q(L+6,H-B-8,'start','ỔN');
    s+='<text class="t-muted" x="'+((L+W-Rr)/2)+'" y="'+(H-6)+'" text-anchor="middle" font-size="11">%RG thay đổi so T-1 (điểm %) · vạch đứt = +'+Math.round(T.rg*100)+' điểm</text>';
    const maxD=Math.max(...P.map(p=>p.dpd0)), placed=[{x:W-Rr-110,y:H-B-12,w:110},{x:L,y:H-B-12,w:30},{x:W-Rr-80,y:Tp+10,w:80},{x:L,y:Tp+10,w:110}];
    P.map((p,i)=>({p,i})).sort((a,b)=>y(a.p.rfwRatio)-y(b.p.rfwRatio)).forEach(({p,i})=>{ const cx=x(p.prgVs), cy=y(p.rfwRatio), r=4+Math.sqrt(p.dpd0/maxD)*6;
      const hot=p.rfwRatio>1&&p.prgVs>T.rg?'crit':(p.rfwRatio>1||p.prgVs>T.rg)?'warn':'good';
      const lbl=p.short+(p.rfwRatio>CAP?' ('+nf1.format(p.rfwRatio)+'×)':''), lw=lbl.length*6.4; let right=cx<W-150, ly=cy, found=false;
      for(const off of [0,13,-13,26,-26,39,-39,52,-52]){ for(const side of (right?[true,false]:[false,true])){ const lx=side?cx+r+4:cx-r-4-lw, t=cy+off;
        if(lx<L+2||lx+lw>W-Rr||t>H-B-4||t<Tp+8) continue;
        if(!placed.some(b=>Math.abs(b.y-t)<12&&lx<b.x+b.w&&lx+lw>b.x)){ly=t;right=side;found=true;break;} } if(found) break; }
      placed.push({x:right?cx+r+4:cx-r-4-lw,y:ly,w:lw}); placed.push({x:cx-r,y:cy,w:2*r});
      s+='<g class="row'+(i===sel?' sel':'')+'" data-i="'+i+'"><circle cx="'+cx+'" cy="'+cy+'" r="'+(r+(i===sel?3:0))+'" fill="'+col(hot)+'" fill-opacity=".85" stroke="'+(i===sel?'var(--ink)':'var(--surface)')+'" stroke-width="'+(i===sel?2:1.5)+'"><title>'+esc(p.short)+': %RG '+pp(p.prgVs)+', %RFW '+pct2(p.prfwTH)+'</title></circle>'+
        (ly!==cy?'<line x1="'+(right?cx+r:cx-r)+'" y1="'+cy+'" x2="'+(right?cx+r+4:cx-r-4)+'" y2="'+ly+'" stroke="var(--muted)"/>':'')+
        '<text x="'+(right?cx+r+4:cx-r-4)+'" y="'+(ly+4)+'" text-anchor="'+(right?'start':'end')+'" font-size="11">'+esc(lbl)+'</text></g>'; });
    $('mx').innerHTML=s; wireRows($('mx')); }
  // actions
  const list=P.map((p,i)=>({p,i})).filter(o=>o.p.hut<0||o.p.flags.length).sort((a,b)=>a.p.hut-b.p.hut);
  $('actSub').textContent=list.length+' / '+P.length+' PGD';
  $('actions').innerHTML=list.map(({p,i})=>'<div class="act'+(i===sel?' sel':'')+'" data-i="'+i+'" tabindex="0" role="button"><div><span class="nm">'+esc(p.short)+'</span></div><div class="gap num '+(p.hut<0?'neg':'')+'">'+sfmt(p.hut)+'</div><div class="why">'+
    (p.flags.length?'<span class="chips" style="display:inline-flex;margin-right:6px">'+p.flags.map(f=>'<span class="chip '+(f==='NET-ÂM'||f==='RFW-CAO'?'crit':'warn')+'">'+f+'</span>').join('')+'</span>':'')+esc(p.cause)+'</div></div>').join('');
  $('actions').querySelectorAll('.act').forEach(el=>{el.addEventListener('click',()=>select(+el.dataset.i)); el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(+el.dataset.i);}});});
  chooser('dn');
}

/* ---------- GIẢI NGÂN ---------- */
function renderGN(){
  const e=ent(); const g=(t,c)=>cell(t,e,c);
  $('gnTiles').innerHTML=['gnn','khm','gnt','gnkhm','gnkhql','khql'].map(tile).join('')+
    plainTile('Giấy nhận nợ mở mới', fmt(g('GIẤY NHẬN NỢ MỞ MỚI','TH')), [['T-1',fmt(g('GIẤY NHẬN NỢ MỞ MỚI','T-1'))],['vs. T-1',spct(g('GIẤY NHẬN NỢ MỞ MỚI','vs. T-1'))],['2W · 4W',fmt(g('GIẤY NHẬN NỢ MỞ MỚI','TH 2W'))+' · '+fmt(g('GIẤY NHẬN NỢ MỞ MỚI','TH 4W'))]]);
  // stacked KHM + KHQL
  { const rows=POINTS.map((n,i)=>({i,n,khm:cell('GIẢI NGÂN KHM',n,'TH')||0,khql:cell('GIẢI NGÂN NET KHQL',n,'TH')||0,mt:cell('GIẢI NGÂN NET',n,'MT')||0,ht:cell('GIẢI NGÂN NET',n,'%HT')||0})).sort((a,b)=>a.ht-b.ht);
    const rowH=30,Tp=8,W=1100,H=Tp+rows.length*rowH+22,L=190,Rr=170, svg=$('gnStack'); svg.setAttribute('viewBox','0 0 '+W+' '+H);
    const hi=Math.max(...rows.map(r=>Math.max(r.khm+r.khql,r.mt)))*1.04, x=v=>L+v/hi*(W-L-Rr); let s='';
    ticks(0,hi,4).forEach(t=>{s+='<line class="grid" x1="'+x(t)+'" x2="'+x(t)+'" y1="'+Tp+'" y2="'+(H-20)+'"/><text class="t-muted" x="'+x(t)+'" y="'+(H-5)+'" text-anchor="middle" font-size="11">'+fmt(t)+'</text>';});
    const seg=(x0,x1,cy,v,fill,ink)=>'<rect x="'+x0+'" y="'+(cy-9)+'" width="'+Math.max(0,x1-x0)+'" height="18" fill="'+fill+'"><title>'+fmt(v)+'</title></rect>'+
      (x1-x0>34?'<text class="num" x="'+((x0+x1)/2)+'" y="'+(cy+4)+'" text-anchor="middle" font-size="11" font-weight="600" fill="'+ink+'">'+fmt(v)+'</text>':'');
    rows.forEach((r,j)=>{ const y0=Tp+j*rowH, cy=y0+rowH/2, sc=st(r.ht)[1], tot=r.khm+r.khql;
      s+='<g class="row'+(r.i===sel?' sel':'')+'" data-i="'+r.i+'"><rect class="hl" x="0" y="'+y0+'" width="'+W+'" height="'+rowH+'" rx="4" fill="transparent"/><text x="6" y="'+(cy+4)+'" font-size="12.5">'+esc(short(r.n))+'</text>'+
        seg(x(0),x(r.khm),cy,r.khm,'var(--accent)','var(--surface)')+seg(x(r.khm),x(tot),cy,r.khql,'var(--cat2)','#1d1406')+
        '<line x1="'+x(r.mt)+'" x2="'+x(r.mt)+'" y1="'+(cy-12)+'" y2="'+(cy+12)+'" stroke="var(--ink)" stroke-width="2"><title>MT '+fmt(r.mt)+'</title></line>'+
        '<text class="num" x="'+(W-6)+'" y="'+(cy+4)+'" text-anchor="end" font-size="12"><tspan font-weight="700">'+fmt(tot)+'</tspan><tspan class="t-muted"> / '+fmt(r.mt)+'</tspan><tspan dx="8" font-weight="700" fill="'+col(sc)+'">'+pct0(r.ht)+'</tspan></text></g>'; });
    svg.innerHTML=s; wireRows(svg);
    { const m=mlist(svg); if(m) hbars(m, rows.map(r=>({i:r.i,name:esc(short(r.n)),right:'<b>'+fmt(r.khm+r.khql)+'</b><span class="t-muted"> / '+fmt(r.mt)+'</span> <b style="color:'+col(st(r.ht)[1])+'">'+pct0(r.ht)+'</b>',segs:[{a:0,b:r.khm,c:'var(--accent)',lab:fmt(r.khm),t:'GN KHM'},{a:r.khm,b:r.khm+r.khql,c:'var(--cat2)',lab:fmt(r.khql),t:'GN NET KHQL'}],mark:r.mt})), 0, hi); } }
  // topup by channel for selected
  { const t='GIẢI NGÂN NET TOPUP', rowsT=tb(t); const r=rowsT.body.find(x=>x[0]===e);
    const groups=[['Ô tô · My F88',1],['Ô tô · Tại quầy',5],['Xe máy · My F88',9],['Xe máy · Tại quầy',13]];
    const data=groups.map(([l,ix])=>({l,v:[num(r[ix])||0,num(r[ix+1])||0,num(r[ix+2])||0],ch:num(r[ix+3])}));
    const W=1100,H=300,L=60,Rr=10,Tp=24,B=44, hi=Math.max(1,...data.flatMap(d=>d.v))*1.12, y=v=>Tp+(hi-v)/hi*(H-Tp-B), gw=(W-L-Rr)/data.length, bw=gw*0.22; let s='';
    ticks(0,hi,4).forEach(v=>{s+='<line class="grid" x1="'+L+'" x2="'+(W-Rr)+'" y1="'+y(v)+'" y2="'+y(v)+'"/><text class="t-muted" x="'+(L-6)+'" y="'+(y(v)+4)+'" text-anchor="end" font-size="10.5">'+fmt(v)+'</text>';});
    const fills=['var(--line)','var(--muted)','var(--accent)'];
    data.forEach((d,i)=>{ const gx=L+i*gw+gw*0.14; d.v.forEach((v,j)=>{ s+='<rect x="'+(gx+j*bw*1.1)+'" y="'+y(v)+'" width="'+bw+'" height="'+(y(0)-y(v))+'" rx="2" fill="'+fills[j]+'"><title>'+d.l+' '+['T-2','T-1','T'][j]+': '+fmt(v)+'</title></rect>'; });
      d.v.forEach((v,j)=>{ s+='<text class="num'+(j<2?' t-muted':'')+'" x="'+(gx+j*bw*1.1+bw/2)+'" y="'+(y(v)-6)+'" text-anchor="middle" font-size="'+(j<2?11:12)+'" font-weight="'+(j<2?500:700)+'">'+fmt(v)+'</text>'; });
      s+='<text class="t-muted" x="'+(L+i*gw+gw/2)+'" y="'+(H-26)+'" text-anchor="middle" font-size="11.5">'+d.l+'</text>';
      s+='<text x="'+(L+i*gw+gw/2)+'" y="'+(H-10)+'" text-anchor="middle" font-size="11" font-weight="600" fill="'+(d.ch==null?'var(--muted)':d.ch>=0?'var(--good)':'var(--crit)')+'">'+(d.ch==null?'mới phát sinh':'vs T-1 '+spct(d.ch))+'</text>'; });
    s+='<line class="axis" x1="'+L+'" x2="'+(W-Rr)+'" y1="'+y(0)+'" y2="'+y(0)+'"/>';
    $('topup').innerHTML=s; { const m=mlist($('topup')); if(m) hbars(m, data.map(d=>({name:d.l,right:'<span class="t-muted">T-2 '+fmt(d.v[0])+' · T-1 '+fmt(d.v[1])+' ·</span> <b>T '+fmt(d.v[2])+'</b> <span class="'+(d.ch==null?'t-muted':d.ch>=0?'pos':'neg')+'">'+(d.ch==null?'mới':spct(d.ch))+'</span>',lines:d.v.map((v,j)=>[{a:0,b:v,c:fills[j]}])})), 0, hi); } $('tuTitle').textContent='GN NET Topup theo kênh · '+short(e)+' · tổng T '+fmt(num(r[19])); }
  chooser('gn');
  // KH table
  { const cols=[['GIẢI NGÂN KHM','TH','GN KHM'],['GIẢI NGÂN KHM','%HT','%HT'],['GIẢI NGÂN NET KHQL','TH','GN KHQL'],['GIẢI NGÂN NET KHQL','%HT','%HT'],['KHM','TH','Số KH mới'],['KHM','%HT','%HT'],['KHQL','TH','Số KHQL'],['KHQL','%HT','%HT'],['GIẤY NHẬN NỢ MỞ MỚI','TH','Giấy nhận nợ'],['GIẤY NHẬN NỢ MỞ MỚI','vs. T-1','vs. T-1'],['GIẢI NGÂN NET','TH 2W','GN NET 2W'],['GIẢI NGÂN NET','TH 4W','GN NET 4W']];
    const head='<thead><tr><th>PGD</th>'+cols.map((c,i)=>'<th class="'+(i%2===0&&i<10?'gl':'')+'">'+c[2]+'</th>').join('')+'</tr></thead>';
    const row=(n,i)=>'<tr class="click'+(i===-1?' reg':'')+(i===sel?' sel':'')+'" data-i="'+i+'"><td>'+esc(short(n))+'</td>'+cols.map((c,j)=>{ const v=cell(c[0],n,c[1]); const isP=c[1]==='%HT'; const cls=isP?st(v)[1]:'';
      return '<td class="num'+(j%2===0&&j<10?' gl':'')+'">'+(isP?'<span class="pill '+cls+'">'+pct0(v)+'</span>':c[1]==='vs. T-1'?'<span class="'+(v<0?'neg':'pos')+'">'+spct(v)+'</span>':fmt(v))+'</td>'; }).join('')+'</tr>';
    $('khTbl').innerHTML=head+'<tbody>'+row(REGION,-1)+POINTS.map(row).join('')+'</tbody>'; $('khTbl').querySelectorAll('tr.click').forEach(tr=>tr.addEventListener('click',()=>select(+tr.dataset.i))); }
  // vay lại
  { const t=tb('GIẢI NGÂN VAY LẠI'); const blocks=[['Ô tô',1],['Xe máy',5],['Tổng',9]];
    const head='<thead><tr><th></th>'+blocks.map(b=>'<th class="grp" colspan="4">'+b[0]+'</th>').join('')+'</tr><tr><th>PGD</th>'+blocks.map(()=>'<th class="gl">T-2</th><th>T-1</th><th>T</th><th>vs T-1</th>').join('')+'</tr></thead>';
    const row=(n,i)=>{ const r=t.body.find(x=>x[0]===n); return '<tr class="click'+(i===-1?' reg':'')+(i===sel?' sel':'')+'" data-i="'+i+'"><td>'+esc(short(n))+'</td>'+blocks.map(b=>{ const v=[0,1,2,3].map(k=>num(r[b[1]+k]));
      return '<td class="num gl">'+fmt(v[0])+'</td><td class="num">'+fmt(v[1])+'</td><td class="num"><b>'+fmt(v[2])+'</b></td><td class="num '+(v[3]==null?'':v[3]<0?'neg':'pos')+'">'+(v[3]==null?(r[b[1]+3]?'mới':'–'):spct(v[3]))+'</td>'; }).join('')+'</tr>'; };
    $('vlTbl').innerHTML=head+'<tbody>'+row(REGION,-1)+POINTS.map(row).join('')+'</tbody>'; $('vlTbl').querySelectorAll('tr.click').forEach(tr=>tr.addEventListener('click',()=>select(+tr.dataset.i))); }
}

/* ---------- KÊNH BÁN ---------- */
function stackKN(svgId, kpi, withMT){ const svg=$(svgId);
  const rows=POINTS.map((n,i)=>{ const v=CH.map(c=>cell(ctab(c[0],kpi),n,'TH')||0), mt=CH.reduce((s,c)=>s+(cell(ctab(c[0],kpi),n,'MT')||0),0), t1=CH.reduce((s,c)=>s+(cell(ctab(c[0],kpi),n,'T-1')||0),0);
    const tot=v.reduce((s,x)=>s+x,0); return {i,n,v,tot,mt,t1,ht:mt?tot/mt:null}; }).sort((a,b)=>withMT?(a.ht-b.ht):(b.tot-a.tot));
  const rowH=30,Tp=8,W=1100,H=Tp+rows.length*rowH+22,L=190,Rr=180; svg.setAttribute('viewBox','0 0 '+W+' '+H);
  const hi=Math.max(1,...rows.map(r=>Math.max(r.tot,r.mt)))*1.04, x=v=>L+v/hi*(W-L-Rr); let s='';
  ticks(0,hi,5).forEach(t=>{s+='<line class="grid" x1="'+x(t)+'" x2="'+x(t)+'" y1="'+Tp+'" y2="'+(H-20)+'"/><text class="t-muted" x="'+x(t)+'" y="'+(H-5)+'" text-anchor="middle" font-size="11">'+fmt(t)+'</text>';});
  rows.forEach((r,j)=>{ const y0=Tp+j*rowH, cy=y0+rowH/2; let acc=0;
    s+='<g class="row'+(r.i===sel?' sel':'')+'" data-i="'+r.i+'"><rect class="hl" x="0" y="'+y0+'" width="'+W+'" height="'+rowH+'" rx="4" fill="transparent"/><text x="6" y="'+(cy+4)+'" font-size="12.5">'+esc(short(r.n))+'</text>';
    r.v.forEach((v,k)=>{ const x0=x(acc), x1=x(acc+v); acc+=v; if(v<=0) return;
      s+='<rect x="'+x0+'" y="'+(cy-9)+'" width="'+(x1-x0)+'" height="18" fill="'+CH[k][2]+'"><title>'+CH[k][1]+': '+fmt(v)+'</title></rect>';
      if(x1-x0>30) s+='<text class="num" x="'+((x0+x1)/2)+'" y="'+(cy+4)+'" text-anchor="middle" font-size="11" font-weight="600" fill="#fff">'+fmt(v)+'</text>'; });
    if(withMT&&r.mt) s+='<line x1="'+x(r.mt)+'" x2="'+x(r.mt)+'" y1="'+(cy-12)+'" y2="'+(cy+12)+'" stroke="var(--ink)" stroke-width="2"><title>MT '+fmt(r.mt)+'</title></line>';
    const right=withMT?'<tspan font-weight="700">'+fmt(r.tot)+'</tspan><tspan class="t-muted"> / '+fmt(r.mt)+'</tspan><tspan dx="8" font-weight="700" fill="'+col(st(r.ht)[1])+'">'+pct0(r.ht)+'</tspan>'
      :'<tspan font-weight="700">'+fmt(r.tot)+'</tspan><tspan dx="8" fill="'+(r.tot>=r.t1?'var(--good)':'var(--crit)')+'">'+(r.t1?spct(r.tot/r.t1-1):'')+'</tspan>';
    s+='<text class="num" x="'+(W-6)+'" y="'+(cy+4)+'" text-anchor="end" font-size="12">'+right+'</text></g>'; });
  svg.innerHTML=s; wireRows(svg);
  { const m=mlist(svg); if(m) hbars(m, rows.map(r=>{ let acc=0; return {i:r.i,name:esc(short(r.n)),right:withMT?'<b>'+fmt(r.tot)+'</b><span class="t-muted"> / '+fmt(r.mt)+'</span> <b style="color:'+col(st(r.ht)[1])+'">'+pct0(r.ht)+'</b>':'<b>'+fmt(r.tot)+'</b> <span class="'+(r.tot>=r.t1?'pos':'neg')+'">'+(r.t1?spct(r.tot/r.t1-1):'')+'</span>',segs:r.v.map((v,k)=>{ const g={a:acc,b:acc+v,c:CH[k][2],lab:fmt(v),t:CH[k][1]}; acc+=v; return g; }).filter(g=>g.b>g.a),mark:withMT?r.mt:null}; }), 0, hi); } }
function renderFunnel(){ const e=ent(), W=1100, gap=18, n=CH.length+1, cw=(W-gap*(n-1))/n, bh=86; let s='';
  const box=(x,y,label,big,meta,ht,colr)=>{ const sc=ht==null?'na':st(ht)[1], bw=cw-28, w=Math.max(0,Math.min(ht??0,1.5))/1.5*bw;
    return '<rect x="'+x+'" y="'+y+'" width="'+cw+'" height="'+bh+'" rx="8" fill="var(--soft)"/><rect x="'+x+'" y="'+y+'" width="4" height="'+bh+'" rx="2" fill="'+colr+'"/>'+
      '<text x="'+(x+14)+'" y="'+(y+18)+'" font-size="10.5" font-weight="600" letter-spacing=".06em" class="t-muted">'+label+'</text>'+
      (ht!=null?'<text class="num" x="'+(x+cw-12)+'" y="'+(y+18)+'" text-anchor="end" font-size="13" font-weight="700" fill="'+col(sc)+'">'+pct0(ht)+'</text>':'')+
      '<text class="num" x="'+(x+14)+'" y="'+(y+40)+'" font-size="21" font-weight="700">'+big+'</text>'+
      '<text class="num t-muted" x="'+(x+14)+'" y="'+(y+58)+'" font-size="10.5">'+meta+'</text>'+
      (ht!=null?'<rect x="'+(x+14)+'" y="'+(y+68)+'" width="'+bw+'" height="6" rx="3" fill="var(--line)"/><rect x="'+(x+14)+'" y="'+(y+68)+'" width="'+w+'" height="6" rx="3" fill="'+col(sc)+'"/><rect x="'+(x+14+bw/1.5-1)+'" y="'+(y+64)+'" width="2" height="14" fill="var(--ink)" opacity=".5"/>':''); };
  const arrow=(x,y,txt,sub,colr)=>'<line x1="'+(x+24)+'" x2="'+(x+24)+'" y1="'+y+'" y2="'+(y+34)+'" stroke="var(--muted)" stroke-width="1.5" marker-end="url(#fn-arrow)"/>'+
      '<text class="num" x="'+(x+38)+'" y="'+(y+15)+'" font-size="12.5" font-weight="700" fill="'+colr+'">'+txt+'</text><text class="num t-muted" x="'+(x+38)+'" y="'+(y+29)+'" font-size="10.5">'+sub+'</text>';
  s+='<defs><marker id="fn-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--muted)"/></marker></defs>';
  const get=(ch,k,c)=>cell(ctab(ch,k),e,c), sum=(k,c)=>CH.reduce((t,ch)=>t+(get(ch[0],k,c)||0),0);
  const cols=CH.map(([ch,lab,colr])=>{ const g=(k,c)=>get(ch,k,c); const o={lab,colr,fT:g('FORM','TH'),fM:g('FORM','MT'),fH:g('FORM','%HT'),fV:g('FORM','vs. T-1'),kT:g('KHM','TH'),kM:g('KHM','MT'),kH:g('KHM','%HT'),kV:g('KHM','vs. T-1'),gT:g('GIẢI NGÂN','TH'),gV:g('GIẢI NGÂN','vs. T-1'),f1:g('FORM','T-1'),k1:g('KHM','T-1'),g1:g('GIẢI NGÂN','T-1'),f2:g('F2S','TH'),f2m:g('F2S','MT'),f2h:g('F2S','%HT')};
    if(o.f2==null&&o.fT) o.f2=(o.kT||0)/o.fT; if(o.f2m==null&&o.fM) o.f2m=(o.kM||0)/o.fM; return o; });
  const T={lab:'Tổng 4 kênh',colr:'var(--ink)',fT:sum('FORM','TH'),fM:sum('FORM','MT'),kT:sum('KHM','TH'),kM:sum('KHM','MT'),gT:sum('GIẢI NGÂN','TH')}, f1=sum('FORM','T-1'), k1=sum('KHM','T-1'), g1=sum('GIẢI NGÂN','T-1');
  T.f1=f1; T.k1=k1; T.g1=g1; T.fH=T.fM?T.fT/T.fM:null; T.kH=T.kM?T.kT/T.kM:null; T.fV=f1?T.fT/f1-1:null; T.kV=k1?T.kT/k1-1:null; T.gV=g1?T.gT/g1-1:null;
  T.f2=T.fT?T.kT/T.fT:null; T.f2m=T.fM?T.kM/T.fM:null; T.f2h=T.f2&&T.f2m?T.f2/T.f2m:null; cols.push(T);
  cols.forEach((o,i)=>{ const x=i*(cw+gap), share=T.kT?(o.kT||0)/T.kT:null, last=i===cols.length-1;
    if(last) s+='<line x1="'+(x-gap/2)+'" x2="'+(x-gap/2)+'" y1="4" y2="'+(36+3*bh+70)+'" stroke="var(--line)"/>';
    s+='<circle cx="'+(x+7)+'" cy="16" r="6" fill="'+o.colr+'"/><text x="'+(x+20)+'" y="21" font-size="14" font-weight="700">'+o.lab+'</text>';
    s+=box(x,36,'FORM',fmt(o.fT),'MT '+fmt(o.fM)+' · T-1 '+fmt(o.f1)+' · '+spct(o.fV),o.fH,o.colr);
    s+=arrow(x,36+bh+4,'F2S '+pct1(o.f2),'MT '+pct1(o.f2m)+(o.f2h!=null?' · đạt '+pct0(o.f2h):''),col(o.f2h==null?'na':st(o.f2h)[1]));
    s+=box(x,36+bh+44,'KHM'+(last?'':' · '+pct0(share)),fmt(o.kT),'MT '+fmt(o.kM)+' · T-1 '+fmt(o.k1)+' · '+spct(o.kV),o.kH,o.colr);
    s+=arrow(x,36+2*bh+48,'GN / KHM '+(o.kT?fmt(o.gT/o.kT):'–'),'giải ngân bình quân','var(--muted)');
    s+='<rect x="'+x+'" y="'+(36+2*bh+88)+'" width="'+cw+'" height="'+(bh-14)+'" rx="8" fill="var(--soft)"/><rect x="'+x+'" y="'+(36+2*bh+88)+'" width="4" height="'+(bh-14)+'" rx="2" fill="'+o.colr+'"/>'+
      '<text x="'+(x+14)+'" y="'+(36+2*bh+106)+'" font-size="10.5" font-weight="600" letter-spacing=".06em" class="t-muted">GIẢI NGÂN</text>'+
      '<text class="num" x="'+(x+14)+'" y="'+(36+2*bh+132)+'" font-size="21" font-weight="700">'+fmt(o.gT)+'</text>'+
      '<text class="num t-muted" x="'+(x+cw-12)+'" y="'+(36+2*bh+118)+'" text-anchor="end" font-size="10.5">T-1 '+fmt(o.g1)+'</text>'+
      '<text class="num" x="'+(x+cw-12)+'" y="'+(36+2*bh+134)+'" text-anchor="end" font-size="11.5" font-weight="700" fill="'+(o.gV==null?'var(--muted)':o.gV>=0?'var(--good)':'var(--crit)')+'">'+spct(o.gV)+'</text>'; });
  const svg=$('funnel'); svg.setAttribute('viewBox','0 0 '+W+' '+(36+3*bh+80)); svg.innerHTML=s;
  { const m=mlist(svg); if(m) funnelCards(m, cols.map((o,i)=>({lab:o.lab,colr:o.colr,tag:i<cols.length-1&&T.kT?'chiếm '+pct0((o.kT||0)/T.kT)+' KHM':'',cells:[{l:'Form',T:o.fT,M:o.fM,H:o.fH,V:o.fV},{l:'KHM',T:o.kT,M:o.kM,H:o.kH,V:o.kV},{l:'Giải ngân',T:o.gT,M:null,H:null,V:o.gV,sub:'T-1 '+fmt(o.g1)}],conv:['F2S <b>'+pct1(o.f2)+'</b> <span class="t-muted">MT '+pct1(o.f2m)+'</span>','GN / KHM <b>'+(o.kT?fmt(o.gT/o.kT):'–')+'</b>']}))); }
  $('fnTitle').textContent='Phễu chuyển đổi theo kênh · '+short(e); }
function renderKN(){ renderFunnel(); const e=ent();
  metricTable('knMetric', CH.map(c=>({lab:c[1],colr:c[2],tab:k=>ctab(c[0],k)})), [{k:'KHM',lab:'KHM',u:'cnt'},{k:'FORM',lab:'Form',u:'cnt'},{k:'F2S',lab:'F2S',u:'pct1',rate:true},{k:'GIẢI NGÂN',lab:'Giải ngân',u:'amt'}]);
  const leg=CH.map(c=>'<span><i style="background:'+c[2]+'"></i>'+c[1]+'</span>').join('');
  $('knLeg1').innerHTML=leg+'<span><i style="background:var(--ink);width:2px;height:12px"></i>MT KHM (tổng 4 kênh)</span>'; $('knLeg2').innerHTML=leg;
  stackKN('knKhm','KHM',true); stackKN('knGn','GIẢI NGÂN',false); chooser('kn'); }

/* ---------- bảng chỉ số theo PGD (TH · MT · %HT · T-1 · vs T-1) ---------- */
const mtState={};
function metricTable(id, groups, metrics){ const host=$(id); const mk=mtState[id]&&metrics.some(m=>m.k===mtState[id])?mtState[id]:metrics[0].k; mtState[id]=mk; const M=metrics.find(m=>m.k===mk);
  const fmtV=(u,v)=>u==='pct1'?pct1(v):fmt(v), fVs=v=>v==null?'–':M.rate?pp(v):spct(v);
  const pill=v=>v==null?'<span class="t-muted">–</span>':'<span class="pill '+st(v)[1]+'">'+pct0(v)+'</span>';
  const gs=groups.concat(M.rate?[]:[{lab:'Tổng',colr:'var(--ink)',total:true}]);
  const val=(gr,n,c)=>gr.total?groups.reduce((t,x)=>t+(cell(x.tab(mk),n,c)||0),0):cell(gr.tab(mk),n,c);
  const head='<thead><tr><th></th>'+gs.map(gr=>'<th class="grp" colspan="5"><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:'+gr.colr+';margin-right:6px"></i>'+esc(gr.lab)+'</th>').join('')+'</tr><tr><th>PGD</th>'+
    gs.map(()=>'<th class="gl">TH</th><th>MT</th><th>%HT</th><th>T-1</th><th>vs T-1</th>').join('')+'</tr></thead>';
  const row=(n,i)=>'<tr class="click'+(i===-1?' reg':'')+(i===sel?' sel':'')+'" data-i="'+i+'"><td>'+esc(short(n))+'</td>'+gs.map(gr=>{ const th=val(gr,n,'TH'), mt=val(gr,n,'MT'), t1=val(gr,n,'T-1');
      const ht=gr.total?(mt?th/mt:null):val(gr,n,'%HT'), vs=gr.total?(t1?th/t1-1:null):val(gr,n,'vs. T-1');
      return '<td class="num gl"><b>'+fmtV(M.u,th)+'</b></td><td class="num">'+fmtV(M.u,mt)+'</td><td class="num">'+pill(ht)+'</td><td class="num">'+fmtV(M.u,t1)+'</td><td class="num '+(vs==null?'':vs<0?'neg':'pos')+'">'+fVs(vs)+'</td>'; }).join('')+'</tr>';
  host.innerHTML='<div class="chips" style="margin-bottom:10px">'+metrics.map(m=>'<button class="chip" type="button" data-k="'+m.k+'" aria-pressed="'+(m.k===mk)+'">'+m.lab+'</button>').join('')+'</div>'+
    '<div class="tablebox"><table>'+head+'<tbody>'+row(REGION,-1)+POINTS.map(row).join('')+'</tbody></table></div>';
  host.querySelectorAll('button.chip').forEach(b=>b.addEventListener('click',()=>{ mtState[id]=b.dataset.k; metricTable(id,groups,metrics); }));
  host.querySelectorAll('tr.click').forEach(tr=>tr.addEventListener('click',()=>select(+tr.dataset.i))); }

/* ---------- PTĐT ---------- */
function drawFunnel(svg, cols){ const W=1100, gap=18, n=cols.length, cw=(W-gap*(n-1))/n, bh=86, ah=40; let s='<defs><marker id="pt-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--muted)"/></marker></defs>', maxY=0;
  cols.forEach((c,i)=>{ const x=i*(cw+gap); let y=36;
    if(c.sep) s+='<line x1="'+(x-gap/2)+'" x2="'+(x-gap/2)+'" y1="4" y2="'+(36+3*bh+2*ah+10)+'" stroke="var(--line)"/>';
    s+='<circle cx="'+(x+7)+'" cy="16" r="6" fill="'+c.colr+'"/><text x="'+(x+20)+'" y="21" font-size="14" font-weight="700">'+esc(c.lab)+'</text>';
    c.stages.forEach(t=>{
      if(t.type==='space'){ y+=t.h; return; }
      if(t.type==='arrow'){ s+='<line x1="'+(x+24)+'" x2="'+(x+24)+'" y1="'+(y+3)+'" y2="'+(y+ah-3)+'" stroke="var(--muted)" stroke-width="1.5" marker-end="url(#pt-arrow)"/>'+
        '<text class="num" x="'+(x+38)+'" y="'+(y+17)+'" font-size="12.5" font-weight="700" fill="'+t.colr+'">'+t.txt+'</text><text class="num t-muted" x="'+(x+38)+'" y="'+(y+31)+'" font-size="10.5">'+t.sub+'</text>'; y+=ah; return; }
      const ht=t.H, sc=ht==null?'na':st(ht)[1], bw=cw-28, w=Math.max(0,Math.min(ht??0,1.5))/1.5*bw;
      s+='<rect x="'+x+'" y="'+y+'" width="'+cw+'" height="'+bh+'" rx="8" fill="var(--soft)"/><rect x="'+x+'" y="'+y+'" width="4" height="'+bh+'" rx="2" fill="'+c.colr+'"/>'+
        '<text x="'+(x+14)+'" y="'+(y+18)+'" font-size="10.5" font-weight="600" letter-spacing=".06em" class="t-muted">'+t.label+'</text>'+
        (ht!=null?'<text class="num" x="'+(x+cw-12)+'" y="'+(y+18)+'" text-anchor="end" font-size="13" font-weight="700" fill="'+col(sc)+'">'+pct0(ht)+'</text>':'')+
        '<text class="num" x="'+(x+14)+'" y="'+(y+40)+'" font-size="21" font-weight="700">'+fmt(t.T)+'</text>'+
        '<text class="num t-muted" x="'+(x+14)+'" y="'+(y+58)+'" font-size="10.5">MT '+fmt(t.M)+' · T-1 '+fmt(t.T1)+(t.V!=null?' · '+spct(t.V):'')+'</text>'+
        (ht!=null?'<rect x="'+(x+14)+'" y="'+(y+68)+'" width="'+bw+'" height="6" rx="3" fill="var(--line)"/><rect x="'+(x+14)+'" y="'+(y+68)+'" width="'+w+'" height="6" rx="3" fill="'+col(sc)+'"/><rect x="'+(x+14+bw/1.5-1)+'" y="'+(y+64)+'" width="2" height="14" fill="var(--ink)" opacity=".5"/>':'');
      y+=bh; });
    maxY=Math.max(maxY,y); });
  svg.setAttribute('viewBox','0 0 '+W+' '+(maxY+10)); svg.innerHTML=s;
  { const m=mlist(svg); if(m) funnelCards(m, cols.map(c=>({lab:c.lab,colr:c.colr,cells:c.stages.filter(t=>t.type==='box').map(t=>({l:t.label,T:t.T,M:t.M,H:t.H,V:t.V})),conv:c.stages.filter(t=>t.type==='arrow').map(t=>t.txt+' <span class="t-muted">'+t.sub+'</span>')}))); } }
function renderPT(){ { const w=$('ptWarn'); if(w){ const h=formWarnHTML(); w.hidden=!h; w.innerHTML=h; } } const e=ent(), C=CHD[ptCh], PGS=C.progs, hasPre=PGS.some(p=>p[6]); const g=(grp,k,c)=>cell(ctab(grp,k),e,c);
  $('ptPick').innerHTML=CHD.map((c,i)=>'<button class="chip" type="button" data-i="'+i+'" aria-pressed="'+(i===ptCh)+'">'+c.lab+' · '+c.progs.length+' chương trình</button>').join('');
  $('ptPick').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{ ptCh=+b.dataset.i; choose.pt=ptChoices(ptCh)[0]; renderPT(); }));
  const box=(grp,k,label)=>({type:'box',label,T:g(grp,k,'TH'),M:g(grp,k,'MT'),H:g(grp,k,'%HT'),V:g(grp,k,'vs. T-1'),T1:g(grp,k,'T-1')});
  const cols=PGS.map(([grp,lab,colr,inK,inL,cvK,pre])=>{ const cv=g(grp,cvK,'TH'), cvm=g(grp,cvK,'MT'), cvh=g(grp,cvK,'%HT'), sT=g(grp,'SALE','TH'), kT=g(grp,'KHM','TH'), iT=g(grp,inK,'TH'), pT=pre?g(grp,pre,'TH'):null;
    const st0=pre?[box(grp,pre,pre),{type:'arrow',txt:inL+' / '+pre+' '+(pT?pct0((iT||0)/pT):'–'),sub:'số Form so với Task',colr:'var(--muted)'}]:[];
    return {lab,colr,stages:st0.concat([box(grp,inK,inL.toUpperCase()),{type:'arrow',txt:cvK+' '+pct1(cv),sub:'MT '+pct1(cvm)+(cvh!=null?' · đạt '+pct0(cvh):''),colr:col(cvh==null?'na':st(cvh)[1])},
      box(grp,'KHM','KHM')])}; });
  const sum=(k,c)=>PGS.reduce((t,p)=>t+(g(p[0],k,c)||0),0);
  const kT=sum('KHM','TH'), kM=sum('KHM','MT'), k1=sum('KHM','T-1'), sameIn=PGS.every(p=>p[3]==='FORM');
  const fT=sameIn?sum('FORM','TH'):0, fM=sameIn?sum('FORM','MT'):0, f1=sameIn?sum('FORM','T-1'):0;
  cols.push({lab:'Tổng '+C.lab,colr:'var(--ink)',sep:true,stages:[{type:'space',h:(86+40)*(hasPre?1:0)}].concat(sameIn?[
    {type:'box',label:'FORM',T:fT,M:fM,T1:f1,H:fM?fT/fM:null,V:f1?fT/f1-1:null},{type:'arrow',txt:'KHM / Form '+(fT?pct1(kT/fT):'–'),sub:'MT '+(fM?pct1(kM/fM):'–'),colr:'var(--muted)'}]:[{type:'space',h:86+40}]).concat([
    {type:'box',label:'KHM',T:kT,M:kM,T1:k1,H:kM?kT/kM:null,V:k1?kT/k1-1:null}])});
  drawFunnel($('ptFunnel'),cols); $('ptTitle').textContent='Phễu '+C.lab+' ('+C.src+') · '+short(e);
  const same=PGS.every(p=>p[3]==='FORM'&&p[5]==='F2S');
  const mets=[{k:'KHM',lab:'KHM',u:'cnt'},{k:'IN',lab:same?'Form':'Đầu vào ('+PGS.map(p=>p[4]).join(' / ')+')',u:'cnt'},{k:'CV',lab:same?'F2S':'Tỷ lệ ('+PGS.map(p=>p[5]).join(' / ')+')',u:'pct1',rate:true}];
  if(hasPre) mets.push({k:'PRE',lab:'Task',u:'cnt'});
  metricTable('ptMetric', PGS.map(p=>({lab:p[1],colr:p[2],tab:k=>ctab(p[0],k==='IN'?p[3]:k==='CV'?p[5]:k==='PRE'?p[6]:k)})), mets);
  $('ptMetricTitle').textContent='Theo PGD · '+C.lab;
  CHOICES.pt=ptChoices(ptCh); if(!CHOICES.pt.includes(choose.pt)) choose.pt=CHOICES.pt[0]; chooser('pt'); }

/* ---------- DOANH THU ---------- */
function renderDT(){
  $('dtTiles').innerHTML=['dtbh','bhqd','bhbk','bhtn','bhdl','dt','dtv'].map(tile).join('');
  chooser('dt');
  const t='TỶ LỆ TICK BH BÁN KÈM', cols=[['%Tick 2W T-1','%Tick 2W TH','2W'],['%Tick 4W T-1','%Tick 4W TH','4W'],['%Tick Topup T-1','%Tick Topup TH','Topup']];
  const head='<thead><tr><th></th>'+cols.map(c=>'<th class="grp" colspan="2">'+c[2]+'</th>').join('')+'</tr><tr><th>PGD</th>'+cols.map(()=>'<th class="gl">T-1</th><th>TH</th>').join('')+'</tr></thead>';
  const row=(n,i)=>'<tr class="click'+(i===-1?' reg':'')+(i===sel?' sel':'')+'" data-i="'+i+'"><td>'+esc(short(n))+'</td>'+cols.map(c=>{ const a=cell(t,n,c[0]), b=cell(t,n,c[1]);
    return '<td class="num gl">'+pct1(a)+'</td><td class="num"><span class="pill '+(b==null?'na':b>=0.98?'good':b>=0.95?'warn':'crit')+'">'+pct1(b)+'</span></td>'; }).join('')+'</tr>';
  $('tickTbl').innerHTML=head+'<tbody>'+row(REGION,-1)+POINTS.map(row).join('')+'</tbody>'; $('tickTbl').querySelectorAll('tr.click').forEach(tr=>tr.addEventListener('click',()=>select(+tr.dataset.i)));
}

/* ---------- MBBANK ---------- */
function renderMB(){
  const e=ent(), t='TỶ LỆ KH VAY MỞ TÀI KHOẢN';
  $('mbTiles').innerHTML=['mbnr','mbtk'].map(tile).join('')+
    plainTile('Tỷ lệ KH vay mở TK', pct1(cell(t,e,'TH')), [['T-1',pct1(cell(t,e,'T-1'))],['vs. T-1',pp(cell(t,e,'vs. T-1'))]])+
    plainTile('%KH mới mở TK', pct1(cell(t,e,'%KHM mở TK TH')), [['T-1',pct1(cell(t,e,'%KHM mở TK T-1'))],['vs. T-1',pp(cell(t,e,'%KHM mở TK vs. T-1'))]]);
  chooser('mb');
  const cols=[['NẠP RÚT MBBANK','TH','Nạp rút'],['NẠP RÚT MBBANK','MT','MT'],['NẠP RÚT MBBANK','%HT','%HT'],['MỞ TÀI KHOẢN MBBANK','TH','Mở TK'],['MỞ TÀI KHOẢN MBBANK','MT','MT'],['MỞ TÀI KHOẢN MBBANK','%HT','%HT'],[t,'TH','% KH vay mở TK'],[t,'vs. T-1','vs. T-1'],[t,'%KHM mở TK TH','% KH mới mở TK'],[t,'%KHM mở TK vs. T-1','vs. T-1']];
  const head='<thead><tr><th>PGD</th>'+cols.map((c,i)=>'<th class="'+([0,3,6].includes(i)?'gl':'')+'">'+c[2]+'</th>').join('')+'</tr></thead>';
  const row=(n,i)=>'<tr class="click'+(i===-1?' reg':'')+(i===sel?' sel':'')+'" data-i="'+i+'"><td>'+esc(short(n))+'</td>'+cols.map((c,j)=>{ const v=cell(c[0],n,c[1]); const g=[0,3,6].includes(j)?' gl':'';
    if(c[1]==='%HT') return '<td class="num'+g+'"><span class="pill '+st(v??0)[1]+'">'+pct0(v??0)+'</span></td>';
    if(c[0]===t) return '<td class="num'+g+(String(c[1]).includes('vs')?(v<0?' neg':' pos'):'')+'">'+(String(c[1]).includes('vs')?pp(v):pct1(v))+'</td>';
    return '<td class="num'+g+'">'+fmt(v)+'</td>'; }).join('')+'</tr>';
  $('mbTbl').innerHTML=head+'<tbody>'+row(REGION,-1)+POINTS.map(row).join('')+'</tbody>'; $('mbTbl').querySelectorAll('tr.click').forEach(tr=>tr.addEventListener('click',()=>select(+tr.dataset.i)));
}

/* ---------- RAW ---------- */
function renderRaw(){ const t=TB[$('rawPick').value]||Object.values(TB)[0];
  const head='<thead>'+t.dhead.map(r=>'<tr>'+r.map((c,i)=>'<th>'+esc(c)+'</th>').join('')+'</tr>').join('')+'</thead>';
  $('rawTbl').innerHTML=head+'<tbody>'+t.dbody.map(r=>'<tr class="'+(String(r[0]).trim()===REGION?'reg':'')+'">'+r.map((c,i)=>'<td class="num">'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody>';
  $('rawFoot').textContent=t.body.length+' dòng · '+(t.head[t.head.length-1].length)+' cột · Nguồn: '+(META.report||'Google Sheet')+', ngày dữ liệu '+(META.asof||'–')+'.'; }


/* ---------- người dùng, lịch sử, xếp hạng ---------- */
let USER=null, HIST=[], booted=false;
const SHIELD='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>';
function setUser(u){ USER=u||null; if(!u) return;
  const lab={admin:'Admin',khuvuc:'Khu vực',pgd:'PGD '+(u.pgd||'')}[u.role]||u.role;
  const scope={admin:'Xem toàn khu vực · quản lý tài khoản · chốt tháng',khuvuc:'Xem toàn khu vực, tất cả PGD',pgd:'Chỉ xem số liệu PGD '+(u.pgd||'')+' và dòng tổng khu vực'}[u.role]||'';
  const b=$('permBadge'); if(b){ b.innerHTML=SHIELD+'<span>Phân quyền · <b>'+esc(lab)+'</b></span>'; b.title=scope; b.dataset.role=u.role; }
  document.body.dataset.role=u.role;
  const n=$('permNote'); if(n){ n.hidden=u.role!=='pgd'; n.innerHTML=SHIELD+'<p>Bạn đang xem số liệu của <b>PGD '+esc(u.pgd||'')+'</b>.</p>'; } }
function setHistory(r){ HIST=r||[]; }
const canRank=()=>!USER||USER.role!=='pgd';
const WT={net:3,gnn:2,khm:2,dpd0:2,dt:2};
function scoreOf(n){ let s=0,w=0,ok=0,cnt=0; KB.forEach(d=>{ const v=kv(d.k,n); if(v.ht==null) return; const ww=WT[d.k]||1; s+=ww*Math.max(0,Math.min(v.ht,1.5)); w+=ww; cnt++; if(v.ht>=T.good) ok++; }); return {score:w?s/w*100:0, ok, cnt}; }
function ranking(){ return POINTS.map((n,i)=>Object.assign({i,n},scoreOf(n))).sort((a,b)=>b.score-a.score); }
const gname=d=>d.g<5?GROUPS[d.g]:(d.k[0]==='c'?'Kênh bán':'Chi tiết kênh');
function monthOf(){ const m=String(META.asof||'').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m?m[3]+'-'+String(m[2]).padStart(2,'0'):''; }
const pgdCode=n=>{ const t=String(n).trim().split(/\s+/)[0]; return t.split('.')[0]; };
function matchPgd(name, code){ if(!code) return false; const tok=String(name).trim().split(/\s+/)[0].toUpperCase(), c=String(code).trim().toUpperCase(), p=tok.split('.'); return c===tok||c===p[0]||(p[1]!==undefined&&c===p[1]); }
function histSeries(key, n){ return HIST.filter(r=>r[1]===key&&String(r[3]).trim()===n).map(r=>({m:String(r[0]),ht:r[7]===''||r[7]==null?null:Number(r[7])})).sort((a,b)=>a.m<b.m?-1:1); }
function spark(series){ if(!series.length) return '<span class="t-muted">chưa chốt</span>';
  const W=120,H=28,pts=series.slice(-6), hi=Math.max(1.2,...pts.map(p=>p.ht||0)), x=i=>pts.length<2?W/2:6+i*(W-12)/(pts.length-1), y=v=>H-4-(Math.max(0,Math.min(v,hi))/hi)*(H-8);
  let s='<svg viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'" style="width:'+W+'px;display:inline-block;vertical-align:middle"><line x1="0" x2="'+W+'" y1="'+y(1)+'" y2="'+y(1)+'" stroke="var(--line)" stroke-dasharray="3 3"/>';
  s+='<polyline fill="none" stroke="var(--accent)" stroke-width="1.6" points="'+pts.map((p,i)=>x(i)+','+y(p.ht||0)).join(' ')+'"/>';
  pts.forEach((p,i)=>{ s+='<circle cx="'+x(i)+'" cy="'+y(p.ht||0)+'" r="2.6" fill="'+col(st(p.ht)[1])+'"><title>'+p.m+': '+pct0(p.ht)+'</title></circle>'; });
  return s+'</svg>'; }

/* ---------- HỒ SƠ PGD ---------- */
function renderHS(){ const e=ent();
  const rows=K.map(d=>({d,v:kv(d.k,e)})).filter(o=>o.v.ht!=null||o.v.th!=null);
  const withHt=rows.filter(o=>o.v.ht!=null).sort((a,b)=>a.v.ht-b.v.ht), noHt=rows.filter(o=>o.v.ht==null);
  const ok=withHt.filter(o=>o.v.ht>=T.good).length, warn=withHt.filter(o=>o.v.ht>=T.warn&&o.v.ht<T.good).length, bad=withHt.length-ok-warn;
  let rankTxt=''; if(canRank()&&sel>=0){ const rk=ranking(); const pos=rk.findIndex(r=>r.i===sel); if(pos>=0) rankTxt=' · xếp hạng <b>'+(pos+1)+'/'+rk.length+'</b> (điểm '+nf0.format(rk[pos].score)+')'; }
  $('hsHead').innerHTML='<p><b>'+esc(short(e))+'</b> đạt <b>'+ok+'/'+withHt.length+'</b> chỉ tiêu có MT'+rankTxt+'.'+(sel<0?' Chọn một PGD ở ô "Đang xem" để xem hồ sơ từng PGD.':'')+'</p><div class="chips"><span class="chip good">'+ok+' đạt</span><span class="chip warn">'+warn+' theo dõi</span><span class="chip crit">'+bad+' cảnh báo</span></div>';
  const todo=withHt.filter(o=>o.v.ht<T.warn).sort((a,b)=>(isMain(b.d.k)-isMain(a.d.k))||(a.v.ht-b.v.ht)).slice(0,3);
  $('hsTodo').innerHTML=todo.length?todo.map(o=>'<li><b>'+esc(o.d.label)+'</b> đạt <b class="neg">'+pct0(o.v.ht)+'</b> ('+fu(o.d.u,o.v.th)+' / MT '+fu(o.d.u,o.v.mt)+')'+(o.v.vs!=null?', so T-1 '+fvs(o.d,o.v.vs):'')+'<span class="sub"> · '+gname(o.d)+'</span></li>').join(''):'<li>Không có chỉ tiêu nào dưới 90% MT.</li>';
  if(sel>=0){ const code=pgdCode(e), url=location.origin+location.pathname+'?pgd='+encodeURIComponent(code);
    $('hsLink').innerHTML='<div class="linkrow"><input id="hsUrl" readonly value="'+esc(url)+'"><button type="button" class="btn" id="hsCopy">Sao chép</button></div><p class="sub">Gửi link này cho trưởng PGD. Người nhận vẫn phải đăng nhập bằng Gmail đã được cấp quyền mới xem được.</p>';
    $('hsCopy').onclick=()=>{ const i=$('hsUrl'); i.select(); (navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).then(()=>{$('hsCopy').textContent='Đã sao chép';}).catch(()=>{ try{document.execCommand('copy'); $('hsCopy').textContent='Đã sao chép';}catch(e){} }); };
  } else $('hsLink').innerHTML='<p class="sub">Chọn một PGD ở ô "Đang xem" để lấy link riêng.</p>';
  $('hsTitle').textContent='Toàn bộ chỉ tiêu · '+short(e)+' ('+rows.length+')';
  const tr=o=>{ const s2=st(o.v.ht,o.d.k,o.v.th); return '<tr><td class="l sub">'+gname(o.d)+'</td><td class="l">'+ktag(o.d.k)+'<b>'+esc(o.d.label)+'</b>'+(o.d.low?' <span class="sub">(MT là trần)</span>':'')+'</td><td class="num"><b>'+fu(o.d.u,o.v.th)+'</b></td><td class="num">'+fu(o.d.u,o.v.mt)+'</td><td class="num">'+(o.v.ht==null?'–':'<span class="pill '+(s2[1]==='solid'?'crit':s2[1])+'">'+pct0(o.v.ht)+'</span>')+'</td><td class="num">'+fu(o.d.u,o.v.t1)+'</td><td class="num '+(o.v.vs==null?'':o.v.vs<0?'neg':'pos')+'">'+(fvs(o.d,o.v.vs)||'–')+'</td><td>'+spark(histSeries(o.d.k,e))+'</td></tr>'; };
  $('hsTbl').innerHTML='<thead><tr><th>Nhóm</th><th style="text-align:left">Chỉ tiêu</th><th>TH</th><th>MT</th><th>%HT</th><th>T-1</th><th>vs T-1</th><th style="text-align:left">Xu hướng</th></tr></thead><tbody>'+withHt.concat(noHt).map(tr).join('')+'</tbody>'; }

/* ---------- XẾP HẠNG ---------- */
function renderXH(){ const rk=ranking(), top=Math.max(...rk.map(r=>r.score),1);
  const keyCols=[['net','Tăng Net'],['gnn','GN NET'],['khm','KH mới'],['dt','Doanh thu']];
  const head='<thead><tr><th>Hạng</th><th style="text-align:left">PGD</th><th style="text-align:left">Điểm</th><th>Đạt MT</th>'+keyCols.map(c=>'<th>'+c[1]+'</th>').join('')+'<th style="text-align:left">2 chỉ tiêu yếu nhất</th></tr></thead>';
  const body=rk.map((r,j)=>{ const weak=KB.map(d=>({d,v:kv(d.k,r.n)})).filter(o=>o.v.ht!=null).sort((a,b)=>a.v.ht-b.v.ht).slice(0,2);
    return '<tr class="click'+(r.i===sel?' sel':'')+'" data-i="'+r.i+'"><td class="num"><b>'+(j+1)+'</b></td><td class="l">'+esc(short(r.n))+'</td><td class="l"><span class="scorebar"><i style="width:'+(r.score/top*100)+'%;background:'+col(st(r.score/100)[1])+'"></i></span> <b class="num">'+nf0.format(r.score)+'</b></td><td class="num">'+r.ok+'/'+r.cnt+'</td>'+
      keyCols.map(c=>{ const v=kv(c[0],r.n); const s2=st(v.ht,c[0],v.th); return '<td class="num"><span class="pill '+(s2[1]==='solid'?'crit':s2[1])+'">'+pct0(v.ht)+'</span></td>'; }).join('')+
      '<td class="l sub">'+weak.map(o=>esc(o.d.label)+' '+pct0(o.v.ht)).join(' · ')+'</td></tr>'; }).join('');
  $('xhTbl').innerHTML=head+'<tbody>'+body+'</tbody>';
  $('xhTbl').querySelectorAll('tr.click').forEach(tr=>tr.addEventListener('click',()=>{ sel=+tr.dataset.i; $('pick').value=String(sel); show('hs'); })); }

/* ---------- KIỂM TRA DỮ LIỆU ---------- */
function renderKT(){ const out=[], Rg=REGION;
  const add=(name,detail,s)=>out.push({name,detail,s});
  const cmp=(name,a,b,tol,soft)=>{ if(a==null||b==null){ add(name,'Thiếu số để so sánh','warn'); return; } const d=a-b; add(name,fmt(a)+' so với '+fmt(b)+(Math.abs(d)>tol?' · lệch '+sfmt(d):''),Math.abs(d)<=tol?'ok':(soft?'warn':'crit')); };
  const ds=[['Tracking Key Driver',META.asof],['Kênh bán',META.asof2],['Chi tiết kênh',META.asof3]].filter(x=>x[1]);
  add('Ngày dữ liệu của 3 file', ds.map(x=>x[0]+': '+x[1]).join(' · ')||'Không đọc được ngày', new Set(ds.map(x=>x[1])).size<=1&&ds.length?'ok':'warn');
  const miss=[...new Set(K.filter(d=>!tb(d.tab)).map(d=>d.tab))];
  add('Đủ các bảng dashboard cần', miss.length?'Thiếu: '+miss.slice(0,6).join(', ')+(miss.length>6?' …':''):'Đủ '+[...new Set(K.map(d=>d.tab))].length+' bảng', miss.length?'crit':'ok');
  [['DPD0','Dư nợ DPD0'],['TĂNG NET','Tăng Net'],['GIẢI NGÂN TỔNG','Giải ngân tổng'],['GIẢI NGÂN NET','Giải ngân NET'],['KHM','Số KH mới'],['DOANH THU','Doanh thu']].forEach(([t,lab])=>{
    if(!tb(t)) return; cmp(lab+': cộng '+POINTS.length+' PGD so với dòng khu vực', POINTS.reduce((a,n)=>a+(cell(t,n,'TH')||0),0), cell(t,Rg,'TH'), 2); });
  cmp('KHM file chính so với tổng KHM 4 kênh bán', cell('KHM',Rg,'TH'), CH.reduce((a,c)=>a+(cell(ctab(c[0],'KHM'),Rg,'TH')||0),0), 2);
  cmp('GN NET file chính so với giải ngân 4 kênh bán', cell('GIẢI NGÂN NET',Rg,'TH'), CH.reduce((a,c)=>a+(cell(ctab(c[0],'GIẢI NGÂN'),Rg,'TH')||0),0), 2, true);
  [['DIGITAL HO',0],['MARKETING PGD',1],['PTĐT',2]].forEach(([ch,ci])=>{ const C=CHD[ci]; if(!tb(ctab(C.progs[0][0],'KHM'))) return;
    cmp('KHM kênh '+C.lab+' so với tổng các chương trình ('+C.progs.map(p=>p[1]).join(' + ')+')', cell(ctab(ch,'KHM'),Rg,'TH'), C.progs.reduce((a,p)=>a+(cell(ctab(p[0],'KHM'),Rg,'TH')||0),0), 0, true); });
  Object.values(TB).forEach(t=>{ const h=t.head[t.head.length-1], ix=h.indexOf('TH'); if(ix<0) return; if(t.body.every(r=>num(r[ix])==null)) add('Bảng trống: '+t.name,'Chưa có số TH ở dòng nào','warn'); });
  add('Ô số có chữ thừa', DIRTY?DIRTY+' ô có chữ dính sau số (vd "131% Định dạng có điều kiện bổ sung"). Dashboard đã tự bỏ phần chữ, nên xóa trong Sheet cho sạch.':'Không có', DIRTY?'warn':'ok');
  const lab={ok:['Khớp','good'],warn:['Cần xem','warn'],crit:['Lệch','crit']};
  const order={crit:0,warn:1,ok:2}; out.sort((a,b)=>order[a.s]-order[b.s]);
  $('ktTbl').innerHTML='<thead><tr><th style="text-align:left">Kiểm tra</th><th style="text-align:left">Kết quả</th><th>Trạng thái</th></tr></thead><tbody>'+out.map(o=>'<tr><td class="l"><b>'+esc(o.name)+'</b></td><td class="l" style="white-space:normal">'+esc(o.detail)+'</td><td class="num"><span class="pill '+lab[o.s][1]+'">'+lab[o.s][0]+'</span></td></tr>').join('')+'</tbody>'; }

function snapshotRows(){ const rows=[]; [REGION,...POINTS].forEach(n=>K.forEach(d=>{ const v=kv(d.k,n); if(v.th==null&&v.mt==null) return; rows.push([d.k,d.label,n,v.t1,v.mt,v.th,v.ht,v.vs]); })); return rows; }
function applyRole(){ const pgd=USER&&USER.role==='pgd', adm=!USER||USER.role==='admin'; navRegroup();
  document.querySelectorAll('.navbtn[data-v="xh"],.navbtn[data-v="nr"]').forEach(b=>b.hidden=pgd);
  document.querySelectorAll('.navbtn[data-v="tc"],.navbtn[data-v="va"],.navbtn[data-v="kd"],.navbtn[data-v="dkm"],.navbtn[data-v="vpk"],.navbtn[data-v="kt"],.navbtn[data-v="raw"],.navbtn[data-v="nk"],.navbtn[data-v="bb"]').forEach(b=>b.hidden=!adm);
  document.querySelectorAll('.navg').forEach(g=>g.hidden=![...g.querySelectorAll('.navbtn')].some(b=>!b.hidden));
  document.querySelectorAll('.navbtn[data-v="cb"]').forEach(b=>b.hidden=!rdOk());
  document.querySelectorAll('.navg').forEach(g=>g.hidden=![...g.querySelectorAll('.navbtn')].some(b=>!b.hidden));
  if(pgd&&view==='xh') view='hs'; if(!adm&&(view==='tc'||view==='kd'||view==='dkm'||view==='vpk'||view==='vpn'||view==='kt'||view==='raw'||view==='nk'||view==='bb')) view='tq'; if(view==='cb'&&!rdOk()) view='tq'; navRail(); }


/* ---------- v4: thẻ chỉ số, biểu đồ dọc cho điện thoại, thanh chọn PGD ---------- */
const MOB=window.matchMedia('(max-width:700px)');
function mlist(svg){ const host=svg.parentNode; let el=host.nextElementSibling; if(!el||!el.classList.contains('mlist')){ el=document.createElement('div'); el.className='mlist'; host.after(el); }
  host.hidden=MOB.matches; el.hidden=!MOB.matches; return MOB.matches?el:null; }
function hbars(el, rows, lo, hi){ if(!(hi>lo)) hi=lo+1; const P=v=>(Math.max(lo,Math.min(hi,v))-lo)/(hi-lo)*100, z=P(0);
  el.innerHTML='<div class="hb">'+rows.map(r=>{ const tracks=r.lines||[r.segs||[]];
    return '<div class="hbrow'+(r.i!=null&&r.i===sel?' sel':'')+(r.i!=null?' click':'')+'"'+(r.i!=null?' data-i="'+r.i+'" role="button" tabindex="0"':'')+'><div class="hbtop"><span class="hbn">'+r.name+'</span><span class="hbr num">'+(r.right||'')+'</span></div>'+
      tracks.map((segs,ti)=>'<div class="hbt'+(r.lines?' thin':'')+'">'+(lo<0?'<span class="hbz" style="left:'+z+'%"></span>':'')+segs.map(sg=>{ const a=P(Math.min(sg.a,sg.b)), b=P(Math.max(sg.a,sg.b));
        return '<i style="left:'+a+'%;width:'+Math.max(.8,b-a)+'%;background:'+sg.c+'"'+(sg.t?' title="'+esc(sg.t)+'"':'')+'>'+(sg.lab&&b-a>16?'<em class="num">'+sg.lab+'</em>':'')+'</i>'; }).join('')+
        (r.mark!=null&&ti===0?'<b class="hbm" style="left:'+P(r.mark)+'%"></b>':'')+'</div>').join('')+'</div>'; }).join('')+'</div>';
  el.querySelectorAll('.hbrow.click').forEach(x=>{ x.addEventListener('click',()=>select(+x.dataset.i)); x.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); select(+x.dataset.i); } }); }); }
function funnelCards(el, cards){ el.innerHTML='<div class="fcards">'+cards.map(c=>'<div class="fcard"><div class="fch"><i style="background:'+c.colr+'"></i><b>'+esc(c.lab)+'</b>'+(c.tag?'<span class="t-muted">'+c.tag+'</span>':'')+'</div>'+
    '<div class="fcells" style="grid-template-columns:repeat('+c.cells.length+',minmax(0,1fr))">'+c.cells.map(x=>{ const s2=x.H==null?null:st(x.H);
      return '<div class="fcell"><span class="fl">'+esc(x.l)+'</span><span class="fv num">'+fmt(x.T)+'</span>'+(s2?'<span class="pill '+sc(s2)+'">'+pct0(x.H)+'</span>':'<span class="pill na">–</span>')+'<span class="fs num">'+(x.M!=null?'MT '+fmt(x.M):(x.sub||''))+(x.V!=null?'<br><span class="'+(x.V<0?'neg':'pos')+'">'+spct(x.V)+' so T-1</span>':'')+'</span></div>'; }).join('')+'</div>'+
    (c.conv&&c.conv.length?'<div class="fconv">'+c.conv.map(t=>'<span>'+t+'</span>').join('')+'</div>':'')+'</div>').join('')+'</div>'; }
function syncBar(){ const b=$('pgdBar'); if(!b) return; const key=REGION+'|'+POINTS.join('|');
  const ic=isIcon(); if(b.dataset.key!==key+ic){ b.dataset.key=key+ic;
    if(ic){ let last=''; b.innerHTML='<button type="button" class="pchip pkv" data-i="-1" title="Toàn khu vực">Toàn KV</button>'+POINTS.map((n,i)=>{ const m=n.match(/^([A-Z]+)\d*\.(\S+)\s+(.*)$/), c=m?m[1]:'', lab=m?m[2]:short(n);
        const h=c!==last?'<span class="pgrp">'+esc(c)+'</span>':''; last=c; return h+'<button type="button" class="pchip pnum" data-i="'+i+'" title="'+esc(short(n))+'">'+esc(lab)+'</button>'; }).join('')+'<span class="pnow" id="pNow"></span>'; }
    else b.innerHTML=[[-1,'Toàn khu vực']].concat(POINTS.map((n,i)=>[i,short(n)])).map(([i,l])=>'<button type="button" class="pchip" data-i="'+i+'">'+esc(l)+'</button>').join('');
    b.querySelectorAll('.pchip').forEach(x=>x.addEventListener('click',()=>{ sel=+x.dataset.i; $('pick').value=String(sel); render(); })); }
  const pn=$('pNow'); if(pn) pn.innerHTML='Đang xem: <b>'+esc(sel>=0?short(POINTS[sel]).replace(/^[A-Z]+\s+/,''):'Toàn khu vực')+'</b>';
  b.querySelectorAll('.pchip').forEach(x=>{ const on=+x.dataset.i===sel; x.setAttribute('aria-pressed',String(on));
    if(on) b.scrollTo({left:Math.max(0,x.offsetLeft-b.clientWidth/2+x.offsetWidth/2),behavior:RM.matches?'auto':'smooth'}); }); }
MOB.addEventListener('change',()=>render());

/* ---------- v5: KPI chính (6) / KPI phụ (MB, BH) ---------- */
const MAIN=['dpd0','net','gnn','khm','thu','rfw'];
const CODE={dpd0:'DPD0',net:'NET',gnn:'GN NET',khm:'KHM',thu:'TLT',rfw:'RFW'};
const SUBMB=['mbnr','mbtk'], SUBBH=['dtbh','bhqd','bhbk','bhtn','bhdl'];
const isMain=k=>MAIN.includes(k), isSub=k=>SUBMB.includes(k)||SUBBH.includes(k);
const ktag=k=>'';
const REF=KB.map(d=>d.k).filter(k=>!isMain(k)&&!isSub(k)&&KM[k].g<4);
const SECTIONS=[['Chỉ tiêu',MAIN],['MBBank',SUBMB],['Bảo hiểm',SUBBH],['Khác',REF],['KHM theo kênh',KB.filter(d=>d.g===4).map(d=>d.k)]];
const SPAGE=k=>GPAGE[KM[k].g];
const openS=new Set([0,1,2]);
function cnt3db(keys,e){ const v=keys.map(k=>fh(kv(k,e))).filter(x=>x!=null); return [v.filter(x=>x>=T.good).length, v.filter(x=>x>=T.warn&&x<T.good).length, v.filter(x=>x<T.warn).length, v.length]; }
function cnt3(keys,e){ const v=keys.map(k=>kv(k,e)).filter(x=>x.ht!=null); return [v.filter(x=>x.ht>=T.good).length, v.filter(x=>x.ht>=T.warn&&x.ht<T.good).length, v.filter(x=>x.ht<T.warn).length, v.length]; }
function scoreOf(n){ let s=0,ok=0,cnt=0; MAIN.forEach(k=>{ const v=kv(k,n); if(v.ht==null) return; s+=Math.max(0,Math.min(v.ht,1.5)); cnt++; if(v.ht>=T.good) ok++; }); return {score:cnt?s/cnt*100:0, ok, cnt}; }
function subScore(keys,n){ const v=keys.map(k=>kv(k,n).ht).filter(x=>x!=null); return v.length?v.reduce((a,x)=>a+Math.max(0,Math.min(x,1.5)),0)/v.length:null; }
function heroCard(k){ const d=KM[k], v=kv(k,ent()), s=st(v.ht,k,v.th), c=sc(s), vsCls=v.vs==null?'':(d.low?v.vs>0:v.vs<0)?'neg':'pos';
  return '<button type="button" class="hcard '+c+'" data-go="'+SPAGE(k)+'"><span class="htop"><span class="hl"><span class="kcode">'+CODE[k]+'</span></span><span class="gauge">'+ring(v.ht,col(s[1]))+'<b class="num">'+(v.ht!=null?pct0(v.ht):'–')+'</b></span></span>'+
    '<span class="hv num" data-n="'+(v.th??'')+'" data-u="'+d.u+'">'+fu(d.u,v.th)+'</span>'+(s[1]==='solid'?'<span class="pill crit" style="align-self:flex-start">NET ÂM</span>':'')+
    '<span class="hm"><span>'+(d.low?'Trần':'MT')+' <b class="num">'+fu(d.u,v.mt)+'</b></span>'+(v.vs!=null?'<span class="delta num '+vsCls+'">'+(vsCls==='neg'?'▼ ':'▲ ')+fvs(d,v.vs)+' so T-1</span>':'')+'</span></button>'; }
function subCard(lab,keys,go){ const e=ent(), c=cnt3(keys,e), a=subScore(keys,e), s2=st(a);
  return '<button type="button" class="subcard" data-go="'+go+'"><span class="sh"><b>'+lab+'</b><span class="sc num">đạt '+c[0]+'/'+c[3]+'</span></span>'+
    '<span class="sv"><span class="pill '+sc(s2)+'">'+(a==null?'–':pct0(a))+'</span></span>'+
    '<span class="sd">'+keys.map(k=>{ const v=kv(k,e), s3=st(v.ht,k,v.th); return '<span class="si"><i class="dot '+sc(s3)+'"></i>'+esc(KM[k].s)+' <b class="num">'+pct0(v.ht)+'</b></span>'; }).join('')+'</span></button>'; }
function renderOverview(){ const e=ent(); const [ok,warn,bad,n]=cnt3db(MAIN,e), hasDB=MAIN.some(k=>kv(k,e).hdb!=null), nowOk=cnt3(MAIN,e)[0];
  const mb=cnt3(SUBMB,e), bh=cnt3(SUBBH,e);
  $('ovHead').innerHTML='<div class="ovt"><span class="eyebrow">'+(sel<0?'Toàn khu vực · '+POINTS.length+' PGD':'PGD')+'</span><h2>'+esc(short(e))+(hasDB?' dự kiến đạt ':' đạt ')+'<span class="num">'+ok+'/'+n+'</span> chỉ tiêu</h2>'+(hasDB?'<span class="sub">Theo dự báo cuối tháng · hiện tại đã đạt '+nowOk+'/'+n+'</span>':'')+'</div>'+
    '<div class="seg" role="img" aria-label="'+ok+' đạt, '+warn+' theo dõi, '+bad+' cảnh báo">'+MAIN.map(k=>{ const v=kv(k,e), s2=st(fh(v),k,v.th); return '<i class="'+sc(s2)+'" style="flex:1" title="'+CODE[k]+' '+pct0(fh(v))+'"><span>'+CODE[k]+'</span></i>'; }).join('')+'</div>'+
    '<div class="seglg"><span><i class="good"></i><b class="num">'+ok+'</b> đạt ≥ 100%</span><span><i class="warn"></i><b class="num">'+warn+'</b> theo dõi 90–100%</span><span><i class="crit"></i><b class="num">'+bad+'</b> cảnh báo &lt; 90%</span></div>';
  $('hero').innerHTML=MAIN.map(heroCard).join('');
  { const ds=$('dnStrip'); if(ds){ const h=dnStripHTML(); ds.hidden=!h; ds.innerHTML=h; ds.onclick=()=>show('no'); } }
  $('subs').innerHTML=subCard('MBBank',SUBMB,'mb')+subCard('Bảo hiểm',SUBBH,'dt');
  const pool=KB.map(d=>({d,v:kv(d.k,e)})).filter(o=>o.v.ht!=null&&(isMain(o.d.k)||isSub(o.d.k))&&(o.v.ht<T.warn||(o.d.k==='net'&&o.v.th<0)));
  const worst=pool.sort((a,b)=>(isMain(b.d.k)-isMain(a.d.k))||(a.v.ht-b.v.ht)).slice(0,6);
  $('attnSub').textContent='';
  $('attn').innerHTML=worst.length?worst.map(o=>{ const s=st(o.v.ht,o.d.k,o.v.th);
    return '<button type="button" class="arow'+(isMain(o.d.k)?'':' sub')+'" data-go="'+SPAGE(o.d.k)+'"><span class="an"><b>'+(CODE[o.d.k]||esc(o.d.label))+'</b><small>'+(isMain(o.d.k)?'':SUBMB.includes(o.d.k)?'MBBank':'Bảo hiểm')+'</small></span><span class="av num">'+fu(o.d.u,o.v.th)+'<small>'+(o.d.low?'Trần ':'MT ')+fu(o.d.u,o.v.mt)+'</small></span><span class="pill '+sc(s)+'">'+(s[1]==='solid'?s[0]:pct0(o.v.ht))+'</span></button>'; }).join(''):'<p class="sub">Không có chỉ tiêu nào dưới 90% MT.</p>';
  const pp=$('pgdPanel');
  if(!canRank()){ pp.hidden=true; } else { pp.hidden=false; const rk=ranking();
    const item=r=>{ const j=rk.indexOf(r); return '<button type="button" class="prow'+(r.i===sel?' on':'')+'" data-i="'+r.i+'"><span class="rk num">'+(j+1)+'</span><span class="pn">'+esc(short(r.n))+'</span><span class="scorebar"><i style="width:'+Math.min(100,r.score/1.5)+'%;background:'+col(st(r.score/100)[1])+'"></i></span><b class="num">'+nf0.format(r.score)+'</b></button>'; };
    if(sel<0){ $('pgdTitle').textContent='3 PGD đầu và 3 PGD cuối';
      $('pgdMini').innerHTML='<div class="plist">'+rk.slice(0,3).map(item).join('')+'<div class="pgap" aria-hidden="true">· · ·</div>'+rk.slice(-3).map(item).join('')+'</div>';
    } else { const pos=rk.findIndex(r=>r.i===sel); $('pgdTitle').textContent='Vị trí trong khu vực';
      $('pgdMini').innerHTML='<div class="rankbig"><span class="num">'+(pos+1)+'</span><small>/ '+rk.length+' PGD · điểm '+nf0.format(rk[pos].score)+'</small></div><div class="plist">'+rk.slice(Math.max(0,pos-1),pos+2).map(item).join('')+'</div><button type="button" class="btn" data-go="hs">Mở hồ sơ PGD</button>'; } }
  $('board').innerHTML=SECTIONS.slice(0,3).map(([g,keys],gi)=>{ const c3=cnt3(keys,e);
    return '<details class="kgrp'+(gi===0?' main':'')+'" data-g="'+gi+'"'+(openS.has(gi)?' open':'')+'><summary><span class="gname">'+g+'</span><span class="gcnt">'+(c3[0]?'<span class="dot good"></span>'+c3[0]:'')+(c3[1]?'<span class="dot warn"></span>'+c3[1]:'')+(c3[2]?'<span class="dot crit"></span>'+c3[2]:'')+'</span><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></summary>'+
    keys.map(k=>{ const d=KM[k], v=kv(k,e), s=st(v.ht,k,v.th), w=Math.max(0,Math.min(v.ht??0,1.5))/1.5*100;
      return '<div class="krow"><div class="nm">'+(CODE[k]?'<b class="kc">'+CODE[k]+'</b>':d.label)+'</div><div class="v num">'+fu(d.u,v.th)+'<small>'+(d.low?'Trần ':'MT ')+fu(d.u,v.mt)+'</small></div>'+
      '<div class="mini"><i style="width:'+w+'%;background:'+col(s[1])+'"></i><b style="left:'+(100/1.5)+'%"></b></div><div><span class="pill '+sc(s)+'">'+(v.ht!=null?pct0(v.ht):'–')+'</span></div><div class="vs num">'+fvs(d,v.vs)+'</div></div>'; }).join('')+'</details>'; }).join('');
  $('board').querySelectorAll('details').forEach(el=>el.addEventListener('toggle',()=>{ const g=+el.dataset.g; el.open?openS.add(g):openS.delete(g); }));
  wireGo($('v-tq'));
  $('v-tq').querySelectorAll('.prow').forEach(el=>el.addEventListener('click',()=>{ sel=+el.dataset.i; $('pick').value=String(sel); show('hs'); }));
}
function renderXH(){ const rk=ranking(), top=Math.max(...rk.map(r=>r.score),1);
  const pill=(ht,k,th)=>{ const s2=st(ht,k,th); return '<span class="pill '+sc(s2)+'">'+(s2[1]==='solid'?'ÂM':pct0(ht))+'</span>'; };
  const head='<thead><tr><th>Hạng</th><th class="l">PGD</th><th class="l">Điểm</th><th>Đạt</th>'+MAIN.map(k=>'<th>'+CODE[k]+'</th>').join('')+'<th class="gl">MB</th><th>BH</th></tr></thead>';
  const body=rk.map((r,j)=>'<tr class="click'+(r.i===sel?' sel':'')+'" data-i="'+r.i+'"><td class="num"><b>'+(j+1)+'</b></td><td class="l">'+esc(short(r.n))+'</td><td class="l"><span class="scorebar"><i style="width:'+(r.score/top*100)+'%;background:'+col(st(r.score/100)[1])+'"></i></span> <b class="num">'+nf0.format(r.score)+'</b></td><td class="num">'+r.ok+'/'+r.cnt+'</td>'+
    MAIN.map(k=>{ const v=kv(k,r.n); return '<td class="num">'+pill(v.ht,k,v.th)+'</td>'; }).join('')+
    '<td class="num gl">'+pill(subScore(SUBMB,r.n))+'</td><td class="num">'+pill(subScore(SUBBH,r.n))+'</td></tr>').join('');
  $('xhTbl').innerHTML=head+'<tbody>'+body+'</tbody>';
  $('xhTbl').querySelectorAll('tr.click').forEach(tr=>tr.addEventListener('click',()=>{ sel=+tr.dataset.i; $('pick').value=String(sel); show('hs'); })); }
function renderHeat(){ const cols=SECTIONS.flatMap(([g,keys],gi)=>keys.map((k,j)=>({k,gi,first:j===0})));
  const groupsHead='<tr><th></th>'+SECTIONS.map(([g,keys])=>'<th class="grp" colspan="'+keys.length+'">'+g+'</th>').join('')+'</tr>';
  const kHead='<tr><th>PGD</th>'+cols.map((c,i)=>'<th class="k'+(i&&c.first?' gl':'')+'">'+(CODE[c.k]||KM[c.k].s)+'</th>').join('')+'</tr>';
  const rowH=(n,i)=>'<tr class="click'+(i===-1?' reg':'')+(i===sel&&i>=0?' sel':'')+'" data-i="'+i+'"><td>'+esc(short(n))+'</td>'+
    cols.map((c,j)=>{ const d=KM[c.k], v=kv(c.k,n), s=st(v.ht,c.k,v.th); return '<td class="h '+sc(s)+(j&&c.first?' gl':'')+(c.gi===0?' mk':'')+'" title="'+esc(d.label)+': '+fu(d.u,v.th)+' / MT '+fu(d.u,v.mt)+'">'+pct0(v.ht)+'</td>'; }).join('')+'</tr>';
  $('heatTitle').textContent='Bản đồ %HT · '+POINTS.length+' PGD × '+cols.length+' chỉ tiêu';
  $('heat').innerHTML='<thead>'+groupsHead+kHead+'</thead><tbody>'+rowH(REGION,-1)+POINTS.map((n,i)=>rowH(n,i)).join('')+'</tbody>';
  $('heat').querySelectorAll('tr.click').forEach(tr=>tr.addEventListener('click',()=>select(+tr.dataset.i))); }
function tile(k){ const d=KM[k], v=kv(k,ent()), s=st(v.ht,k,v.th), c=sc(s); const m=[];
  if(v.mt!=null) m.push([d.low?'Trần':'MT', fu(d.u,v.mt)]); if(v.t1!=null) m.push(['T-1', fu(d.u,v.t1)]);
  if(v.vs!=null) m.push(['So T-1', fvs(d,v.vs), (d.low?v.vs>0:v.vs<0)?'neg':'pos']);
  return '<article class="tile '+c+(isMain(k)?' kmain':'')+'"><div class="htop"><span class="hl">'+ktag(k)+(CODE[k]?'<span class="kcode sm">'+CODE[k]+'</span>':'<span>'+d.label+'</span>')+'</span>'+(v.ht!=null?'<span class="gauge">'+ring(v.ht,col(s[1]))+'<b class="num">'+pct0(v.ht)+'</b></span>':'')+'</div>'+
    '<div class="big num" data-n="'+(v.th??'')+'" data-u="'+d.u+'">'+fu(d.u,v.th)+'</div>'+(s[1]==='solid'?'<span class="pill crit" style="align-self:flex-start">NET ÂM</span>':'')+
    '<div class="metas">'+m.map(x=>'<div class="meta"><span>'+x[0]+'</span><b class="num '+(x[2]||'')+'">'+x[1]+'</b></div>').join('')+'</div></article>'; }

/* ---------- v6: Hồ sơ PGD gọn ---------- */
function renderHS(){ const e=ent(), keys=MAIN.concat(SUBMB,SUBBH), rows=keys.map(k=>({k,d:KM[k],v:kv(k,e)}));
  const nm=o=>CODE[o.k]||esc(o.d.label); const [ok,,,n]=cnt3(MAIN,e);
  let rankTxt=''; if(canRank()&&sel>=0){ const rk=ranking(), pos=rk.findIndex(r=>r.i===sel); if(pos>=0) rankTxt=' · hạng <b>'+(pos+1)+'/'+rk.length+'</b>'; }
  $('hsHead').innerHTML='<p><b>'+esc(short(e))+'</b> đạt <b>'+ok+'/'+n+'</b> chỉ tiêu'+rankTxt+'</p><div class="chips">'+MAIN.map(k=>{ const v=kv(k,e), s2=st(v.ht,k,v.th); return '<span class="chip '+sc(s2)+'">'+CODE[k]+' '+(s2[1]==='solid'?'ÂM':pct0(v.ht))+'</span>'; }).join('')+'</div>';
  const todo=rows.filter(o=>o.v.ht!=null&&(o.v.ht<T.warn||(o.k==='net'&&o.v.th<0))).sort((a,b)=>(isMain(b.k)-isMain(a.k))||(a.v.ht-b.v.ht)).slice(0,3);
  $('hsTodo').innerHTML=todo.length?todo.map(o=>'<li><b>'+nm(o)+'</b> đạt <b class="neg">'+pct0(o.v.ht)+'</b> <span class="t-muted">('+fu(o.d.u,o.v.th)+' / '+(o.d.low?'trần ':'MT ')+fu(o.d.u,o.v.mt)+')</span></li>').join(''):'<li>Không có chỉ tiêu nào dưới 90% MT.</li>';
  if(sel>=0){ const code=pgdCode(e), url=(window.KPI_SITE||location.origin+location.pathname)+'?pgd='+encodeURIComponent(code);
    $('hsLink').innerHTML='<div class="linkrow"><input id="hsUrl" readonly value="'+esc(url)+'"><button type="button" class="btn" id="hsCopy">Sao chép</button></div>';
    $('hsCopy').onclick=()=>{ const i=$('hsUrl'); i.select(); (navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).then(()=>{$('hsCopy').textContent='Đã sao chép';}).catch(()=>{ try{document.execCommand('copy'); $('hsCopy').textContent='Đã sao chép';}catch(err){} }); };
  } else $('hsLink').innerHTML='<p class="t-muted" style="margin:0">Chọn một PGD để lấy link.</p>';
  $('hsTitle').textContent='Chỉ tiêu · '+short(e);
  { const D=dnData(), o=D&&dnEnt(D,e); const el=$('hsDn'); if(el){ if(o){ const W=dnWin(D), x=dnSum(D,o,W); el.hidden=false; el.innerHTML='⚠️ DN cần thu '+dnDL(D,W[0])+'–'+dnDL(D,W[4])+': <b>'+fmt(x.s)+' tr</b>'+(x.hot.length?' · cao điểm '+x.hot.map(d=>dnDL(D,d)).join(', '):'')+' <button type="button" class="link" id="hsDnGo">Xem</button>'; $('hsDnGo').onclick=()=>show('no'); } else el.hidden=true; } }
  const tr=o=>{ const s2=st(o.v.ht,o.k,o.v.th); return '<tr'+(isMain(o.k)?' class="mainrow"':'')+'><td class="l"><b>'+nm(o)+'</b></td><td class="num"><b>'+fu(o.d.u,o.v.th)+'</b></td><td class="num">'+fu(o.d.u,o.v.mt)+'</td><td class="num">'+(o.v.ht==null?'–':'<span class="pill '+sc(s2)+'">'+(s2[1]==='solid'?'ÂM':pct0(o.v.ht))+'</span>')+'</td><td class="num">'+(o.v.db==null?'–':fu(o.d.u,o.v.db))+'</td><td class="num">'+(o.v.hdb==null?'–':'<span class="pill '+sc(st(o.v.hdb))+'">'+pct0(o.v.hdb)+'</span>')+'</td><td class="num neg">'+(gapTxt(o.d,o.v).replace(/^còn thiếu /,'')||'<span class="pos">Đạt</span>')+'</td><td class="num">'+fu(o.d.u,o.v.t1)+'</td><td class="num '+(o.v.vs==null?'':(o.d.low?o.v.vs>0:o.v.vs<0)?'neg':'pos')+'">'+(fvs(o.d,o.v.vs)||'–')+'</td><td>'+spark(histSeries(o.k,e))+'</td></tr>'; };
  const sep=t=>'<tr class="seprow"><td colspan="10">'+t+'</td></tr>';
  $('hsTbl').innerHTML='<thead><tr><th style="text-align:left">Chỉ tiêu</th><th>TH</th><th>MT</th><th>%HT</th><th>Dự báo</th><th>%HT DB</th><th>Còn thiếu</th><th>T-1</th><th>so T-1</th><th style="text-align:left">Xu hướng</th></tr></thead><tbody>'+
    rows.filter(o=>isMain(o.k)).map(tr).join('')+sep('MBBank')+rows.filter(o=>SUBMB.includes(o.k)).map(tr).join('')+sep('Bảo hiểm')+rows.filter(o=>SUBBH.includes(o.k)).map(tr).join('')+'</tbody>'; }

/* ---------- v7: còn thiếu, báo cáo Zalo, ghi chú, ai đã xem ---------- */
let NOTES=[], ACT=null;
function gapFmt(d,x){ return (d.u==='pct1'||d.u==='pct2')?nf1.format(x*100)+' điểm':fu(d.u,x); }
function gapTxt(d,v){ if(v.th==null||v.mt==null) return '';
  if(d.low) return v.th>v.mt?'vượt trần '+gapFmt(d,v.th-v.mt):'';
  return v.th<v.mt?'còn thiếu '+gapFmt(d,v.mt-v.th):''; }
function heroCard(k){ const d=KM[k], v=kv(k,ent()), s=st(fh(v),k,v.th), c=sc(s), vsCls=v.vs==null?'':(d.low?v.vs>0:v.vs<0)?'neg':'pos', g=gapTxt(d,v);
  return '<button type="button" class="hcard '+c+'" data-go="'+SPAGE(k)+'"><span class="htop"><span class="hl"><span class="kcode">'+CODE[k]+'</span></span><span class="gauge">'+ring(fh(v),col(s[1]))+'<b class="num">'+(fh(v)!=null?pct0(fh(v)):'–')+'</b>'+(v.hdb!=null?'<em class="gdb">dự báo</em>':'')+'</span></span>'+
    '<span class="hv num" data-n="'+(v.th??'')+'" data-u="'+d.u+'">'+fu(d.u,v.th)+'</span>'+
    (v.db!=null?'<span class="hdbl">Dự báo cuối tháng <b class="num">'+fu(d.u,v.db)+'</b> · hiện đạt '+pct0(v.ht)+'</span>':'')+
    '<span class="gap '+(g?'':'ok')+'">'+(g?g.charAt(0).toUpperCase()+g.slice(1):(s[1]==='solid'?'NET âm':'Đã đạt MT'))+'</span>'+
    '<span class="hm"><span>'+(d.low?'Trần':'MT')+' <b class="num">'+fu(d.u,v.mt)+'</b></span>'+(v.vs!=null?'<span class="delta num '+vsCls+'">'+(v.vs<0?'▼ ':'▲ ')+fvs(d,v.vs)+' so T-1</span>':'')+'</span></button>'; }
function tile(k){ const d=KM[k], v=kv(k,ent()), s=st(fh(v),k,v.th), c=sc(s), g=gapTxt(d,v); const m=[];
  if(v.mt!=null) m.push([d.low?'Trần':'MT', fu(d.u,v.mt)]); if(v.db!=null) m.push(['Dự báo', fu(d.u,v.db)]); if(v.hdb!=null) m.push(['%HT dự báo', pct0(v.hdb), v.hdb>=1?'pos':'neg']); if(v.hdb!=null&&v.ht!=null) m.push(['%HT hiện tại', pct0(v.ht)]); if(g) m.push([g.startsWith('vượt')?'Vượt trần':'Còn thiếu', g.replace(/^(còn thiếu|vượt trần) /,''), 'neg']);
  if(v.t1!=null) m.push(['T-1', fu(d.u,v.t1)]); if(v.vs!=null) m.push(['So T-1', fvs(d,v.vs), (d.low?v.vs>0:v.vs<0)?'neg':'pos']);
  return '<article class="tile '+c+(isMain(k)?' kmain':'')+'"><div class="htop"><span class="hl">'+(CODE[k]?'<span class="kcode sm">'+CODE[k]+'</span>':'<span>'+d.label+'</span>')+'</span>'+(fh(v)!=null?'<span class="gauge">'+ring(fh(v),col(s[1]))+'<b class="num">'+pct0(fh(v))+'</b>'+(v.hdb!=null?'<em class="gdb">dự báo</em>':'')+'</span>':'')+'</div>'+
    '<div class="big num" data-n="'+(v.th??'')+'" data-u="'+d.u+'">'+fu(d.u,v.th)+'</div>'+(s[1]==='solid'?'<span class="pill crit" style="align-self:flex-start">NET ÂM</span>':'')+
    '<div class="metas">'+m.map(x=>'<div class="meta"><span>'+x[0]+'</span><b class="num '+(x[2]||'')+'">'+x[1]+'</b></div>').join('')+'</div></article>'; }
function toast(t){ const el=$('toast'); if(!el) return; el.textContent=t; el.hidden=false; clearTimeout(toast.h); toast.h=setTimeout(()=>{ el.hidden=true; },2400); }
function rptHead(kind){ const e=ent(); return kind+' '+(sel<0?'Khu vực '+REGION.replace(/^\(([\d.]+)\)\s*/,'$1 – '):short(e))+' · số liệu '+(META.asof||''); }
function rptLine(lab,k,e){ const d=KM[k], v=kv(k,e), s2=st(v.ht,k,v.th), g=gapTxt(d,v);
  if(v.th==null&&v.mt==null) return null;
  return '▪ '+lab+': '+fu(d.u,v.th)+' / '+(d.low?'trần ':'MT ')+fu(d.u,v.mt)+' ('+(s2[1]==='solid'?'âm':pct0(v.ht))+')'+(v.db!=null?' · DB '+fu(d.u,v.db)+(v.hdb!=null?' ('+pct0(v.hdb)+')':''):'')+(g?' – '+g:''); }
function reportText(){ const e=ent(), L=[rptHead('KPI')];
  MAIN.forEach(k=>{ const l=rptLine(CODE[k],k,e); if(l) L.push(l); });
  [['TLTH','tre'],['MB nạp rút','mbnr'],['MB mở TK','mbtk'],['BH độc lập','bhdl']].forEach(([lab,k])=>{ const l=rptLine(lab,k,e); if(l) L.push(l); });
  L.push('▪ Điểm MB: '+pct0(subScore(SUBMB,e))+' · BH: '+pct0(subScore(SUBBH,e)));
  if(sel<0&&canRank()&&POINTS.length>3){ const rn=POINTS.map(n=>({n,v:kv('net',n)})).filter(o=>o.v.ht!=null).sort((a,b)=>b.v.ht-a.v.ht);
    L.push('Dẫn đầu NET: '+rn.slice(0,3).map(o=>short(o.n)).join(', '));
    L.push('Cần đẩy NET: '+rn.slice(-3).reverse().map(o=>short(o.n)).join(', ')); }
  else { const weak=MAIN.filter(k=>{ const v=kv(k,e); return v.ht!=null&&(v.ht<T.warn||(k==='net'&&v.th<0)); }); if(weak.length) L.push('Cần đẩy: '+weak.map(k=>CODE[k]).join(', ')); }
  return L.join('\n'); }
/* số kèm (% đạt MT, so cùng kỳ T-1) cho tin nhắn kênh */
const rPart=(v,u)=>{ if(v.th==null) return '–'; const x=[]; if(v.ht!=null) x.push(pct0(v.ht)); if(v.vs!=null) x.push(spct(v.vs));
  return fu(u,v.th)+(v.mt!=null?'/'+fu(u,v.mt):'')+(x.length?' ('+x.join(', ')+')':''); };
const rRate=v=>v.th==null?'–':pct1(v.th)+(v.mt!=null?' (MT '+pct1(v.mt)+')':'');
const rAmt=v=>v.th==null?'–':fmt(v.th)+(v.vs!=null?' ('+spct(v.vs)+')':'');
function reportKB(){ const e=ent(), L=[rptHead('KÊNH BÁN')], g=(i,s)=>kv('c'+i+s,e);
  const S=s=>CH.reduce((o,c,i)=>{ const v=g(i,s); o.th+=v.th||0; o.mt+=v.mt||0; return o; },{th:0,mt:0}), F=S('form'), Kk=S('khm'), G=S('gn');
  L.push('▪ Tổng 4 kênh: Form '+fmt(F.th)+'/'+fmt(F.mt)+(F.mt?' ('+pct0(F.th/F.mt)+')':'')+' · KHM '+fmt(Kk.th)+'/'+fmt(Kk.mt)+(Kk.mt?' ('+pct0(Kk.th/Kk.mt)+')':'')+
    ' · F2S '+(F.th?pct1(Kk.th/F.th):'–')+(F.mt?' (MT '+pct1(Kk.mt/F.mt)+')':'')+' · GN '+fmt(G.th)+' tr');
  CH.forEach(([,lab],i)=>{ L.push('▪ '+lab+': Form '+rPart(g(i,'form'),'cnt')+' · KHM '+rPart(g(i,'khm'),'cnt')+' · F2S '+rRate(g(i,'f2s'))+' · GN '+rAmt(g(i,'gn'))); });
  if(sel<0&&canRank()&&POINTS.length>3){ const rk=POINTS.map(n=>{ const t=CH.reduce((o,c,i)=>{ const v=kv('c'+i+'khm',n); o.th+=v.th||0; o.mt+=v.mt||0; return o; },{th:0,mt:0}); return {n,h:t.mt?t.th/t.mt:null}; }).filter(o=>o.h!=null).sort((a,b)=>b.h-a.h);
    if(rk.length){ L.push('Dẫn đầu KHM kênh: '+rk.slice(0,3).map(o=>short(o.n)+' '+pct0(o.h)).join(', ')); L.push('Cần đẩy KHM kênh: '+rk.slice(-3).reverse().map(o=>short(o.n)+' '+pct0(o.h)).join(', ')); } }
  return L.join('\n'); }
function reportCT(){ const e=ent(), L=[rptHead('CHI TIẾT KÊNH')];
  CHD.forEach((c,ci)=>{ const rows=[]; c.progs.forEach(([g,lab,,inK,inL,cvK,pre],pi)=>{ const id='x'+ci+'_'+pi, fi=kv(id+'in',e), cv=kv(id+'cv',e), kh=kv(id+'khm',e), tk=pre?kv(id+'pre',e):null;
      if(fi.th==null&&kh.th==null&&cv.th==null) return;
      rows.push('▪ '+lab+': '+inL+' '+rPart(fi,'cnt')+' · '+cvK+' '+rRate(cv)+' · KHM '+rPart(kh,'cnt')+(tk&&tk.th!=null?' · Task '+fmt(tk.th):'')); });
    if(rows.length){ L.push('◆ '+c.lab); L.push(...rows); } });
  if(L.length===1) L.push('Chưa có số liệu chi tiết kênh.');
  return L.join('\n'); }
async function copyText(t){
  try{ await navigator.clipboard.writeText(t); toast('Đã sao chép'); }
  catch(err){ const a=document.createElement('textarea'); a.value=t; a.setAttribute('readonly',''); a.style.position='fixed'; a.style.opacity='0'; document.body.appendChild(a); a.select();
    let ok=false; try{ ok=document.execCommand('copy'); }catch(e2){} a.remove(); toast(ok?'Đã sao chép':'Không sao chép được, thử lại trên trình duyệt khác'); } }
const COPYS={kpi:reportText, kb:reportKB, ct:reportCT, no:()=>reportNO(), all:()=>[reportText(),reportKB(),reportCT()].join('\n\n')};
function copyMenu(btn){ let m=$('copyMenu');
  if(!m){ m=document.createElement('div'); m.id='copyMenu'; m.className='copymenu'; m.setAttribute('role','menu'); m.hidden=true;
    m.innerHTML='<p class="cmh">Sao chép nhanh</p>'+[['kpi','KPI','6 KPI chính, TLTH, MB, BH độc lập'],['kb','Kênh bán','4 kênh: Form, KHM, F2S, giải ngân'],['ct','Chi tiết kênh','Từng chương trình HO, MKT, PTĐT'],['no','Cảnh báo nợ','DN cần thu 5 ngày tiếp theo'],['all','Tất cả','Gộp KPI, kênh bán, chi tiết kênh']]
      .map(([k,l,s])=>'<button type="button" role="menuitem" data-k="'+k+'"><b>'+l+'</b><small>'+s+'</small></button>').join('');
    document.body.appendChild(m);
    m.addEventListener('click',e=>{ const b=e.target.closest('button[data-k]'); if(!b) return; m.hidden=true; if(booted) copyText(COPYS[b.dataset.k]()); });
    document.addEventListener('click',e=>{ if(!m.hidden&&!m.contains(e.target)&&!e.target.closest('#copyBtn')) m.hidden=true; });
    document.addEventListener('keydown',e=>{ if(e.key==='Escape') m.hidden=true; }); }
  if(!m.hidden){ m.hidden=true; return; }
  const r=btn.getBoundingClientRect(); m.hidden=false; const w=m.offsetWidth;
  m.style.top=(r.bottom+8)+'px'; m.style.left=Math.max(8,Math.min(window.innerWidth-w-8,r.right-w))+'px'; }
function copyReport(){ copyMenu($('copyBtn')); }
const fdt=t=>new Date(t).toLocaleString('vi-VN',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
function renderNotes(){ const box=$('notesBox'); if(!box) return; const e=ent(), canW=USER&&USER.role!=='pgd';
  const list=NOTES.filter(n=>sel<0||n.pgd===e).sort((a,b)=>b.t-a.t).slice(0,30);
  box.innerHTML=(canW&&sel>=0?'<div class="nform"><textarea id="noteText" rows="2" maxlength="500" placeholder="Việc cần làm cho '+esc(short(e))+'…"></textarea><button type="button" class="btn primary" id="noteAdd">Lưu</button></div>':'')+
    (list.length?'<ul class="nlist">'+list.map(n=>'<li><div><p>'+esc(n.text)+'</p><span class="t-muted">'+(sel<0?esc(short(n.pgd))+' · ':'')+esc(n.by)+' · '+fdt(n.t)+'</span></div>'+(canW?'<button type="button" class="nx" data-t="'+n.t+'" data-p="'+esc(n.pgd)+'" aria-label="Xoá ghi chú">×</button>':'')+'</li>').join('')+'</ul>'
      :'<p class="t-muted nempty">'+(canW&&sel<0?'Chọn một PGD để thêm ghi chú.':'Chưa có ghi chú.')+'</p>');
  const add=$('noteAdd'); if(add) add.onclick=async()=>{ const t=$('noteText').value.trim(); if(!t||!window.kpiApi) return; add.disabled=true;
    try{ const r=await window.kpiApi('noteAdd',{pgd:e,text:t}); NOTES=r.rows||NOTES; renderNotes(); toast('Đã lưu ghi chú'); }catch(err){ toast(err.message); add.disabled=false; } };
  box.querySelectorAll('.nx').forEach(b=>b.onclick=async()=>{ if(!window.kpiApi) return; b.disabled=true;
    try{ const r=await window.kpiApi('noteDel',{t:+b.dataset.t,pgd:b.dataset.p}); NOTES=r.rows||NOTES; renderNotes(); toast('Đã xoá ghi chú'); }catch(err){ toast(err.message); b.disabled=false; } }); }
function renderNK(){ const box=$('nkBox'), rec=$('nkRecent');
  if(!ACT){ box.innerHTML='<p class="t-muted">Đang tải…</p>'; rec.innerHTML=''; if(window.kpiNeed) window.kpiNeed('nk'); return; }
  if(ACT.error){ box.innerHTML='<p class="t-muted">'+esc(ACT.error)+'</p>'; return; }
  const lab={admin:'Admin',khuvuc:'Khu vực',pgd:'PGD'};
  const users=ACT.users.filter(u=>u.active).sort((a,b)=>(b.today>0)-(a.today>0)||(b.last-a.last));
  const seen=users.filter(u=>u.today>0).length;
  $('nkTitle').textContent='Hôm nay '+seen+'/'+users.length+' người đã mở báo cáo';
  box.innerHTML='<ul class="ulist">'+users.map(u=>'<li><div class="uinf"><b>'+esc(u.name||u.email)+'</b><span class="t-muted">'+(lab[u.role]||u.role)+(u.pgd?' '+esc(u.pgd):'')+' · '+esc(u.email)+'</span></div><div class="ust">'+(u.today?'<span class="pill good">'+u.today+' lần</span>':'<span class="pill crit">Chưa mở</span>')+'<span class="t-muted num">'+(u.last?fdt(u.last):'chưa từng mở')+'</span></div></li>').join('')+'</ul>';
  const act={login:'Đăng nhập',view:'Xem báo cáo','login-denied':'Bị từ chối',snapshot:'Chốt tháng',note:'Thêm ghi chú',bot:'Hỏi bot'};
  renderBotLog(); rec.innerHTML='<ul class="nlist">'+ACT.recent.filter(r=>r.act!=='bot').map(r=>'<li><div><p><b>'+esc(r.name||r.email)+'</b> · '+(act[r.act]||esc(r.act))+(r.detail?' <span class="t-muted">'+esc(r.detail)+'</span>':'')+'</p><span class="t-muted">'+fdt(r.t)+'</span></div></li>').join('')+'</ul>'; }
/* ---------- v9: Tăng trưởng DPD0 (sheet "Tăng trưởng" trong file Chi tiết digital ho) ---------- */
function ttData(){ const R=TTRAW; if(!R||R.length<3) return null;
  let hr=-1; for(let i=0;i<Math.min(R.length,6);i++){ if(R[i].slice(1).some(c=>/^\s*(TH|MT)\s*$/i.test(String(c)))){ hr=i; break; } }
  if(hr<1) return null; const mrow=R[hr-1], trow=R[hr];
  const cols=[]; let lab='', yr=0, prevM=0;
  for(let c=1;c<trow.length;c++){ const raw=String(mrow[c]||'').trim(); if(raw) lab=raw; const t=String(trow[c]||'').trim().toUpperCase(); if(t!=='TH'&&t!=='MT') continue;
    const m=+(lab.match(/(\d{1,2})/)||[])[1]; if(!m) continue; cols.push({c,m,t}); }
  // gán năm: tháng giảm => sang năm mới; năm cuối = năm của báo cáo hiện tại
  const months=[]; const key={};
  cols.forEach(o=>{ if(!months.length||months[months.length-1].m!==o.m){ if(prevM&&o.m<prevM) yr++; prevM=o.m; months.push({m:o.m,y:yr}); } key[o.c]=months.length-1; });
  const asY=+(String(META.asof||'').match(/(\d{4})/)||[])[1]||new Date().getFullYear();
  const lastY=months.length?months[months.length-1].y:0; months.forEach(o=>{ o.y=asY-(lastY-o.y); o.lab='T'+o.m+'/'+String(o.y).slice(2); });
  const ent={};
  for(let r=hr+1;r<R.length;r++){ const nm=String(R[r][0]||'').trim(); if(!nm) continue;
    const isP=/^[A-Z]{2,5}\d/.test(nm); const id=isP?(POINTS.find(p=>p===nm)||POINTS.find(p=>norm(p)===norm(nm))||nm):REGION;
    const th=months.map(()=>null), mt=months.map(()=>null);
    cols.forEach(o=>{ const v=num(R[r][o.c]); if(v==null) return; (o.t==='TH'?th:mt)[key[o.c]]=v; });
    ent[id]={th,mt}; }
  return {months,ent}; }
function ttSeries(D,e){ const o=D.ent[e]; if(!o) return null;
  const L=D.months.map((m,i)=>({lab:m.lab,m:m.m,y:m.y,th:o.th[i],mt:o.mt[i],cur:false}));
  const as=String(META.asof||'').split('/'), am=+as[1], ay=+as[2], cv=kv('dpd0',e);
  if(am&&ay&&cv&&cv.th!=null){ let k=L.findIndex(x=>x.m===am&&x.y===ay);
    if(k<0){ const last=L[L.length-1], nm=last.m===12?1:last.m+1, ny=last.m===12?last.y+1:last.y;
      if(nm===am&&ny===ay){ L.push({lab:'T'+am+'/'+String(ay).slice(2),m:am,y:ay,th:null,mt:cv.mt,cur:false}); k=L.length-1; } }
    if(k>=0&&L[k].th==null){ L[k].th=cv.th; L[k].cur=true; if(L[k].mt==null) L[k].mt=cv.mt; } }
  // v22.2: tháng đã qua mà sheet Tăng trưởng còn trống → lấy số chốt tháng (Chốt tháng) hoặc số lưu ngày cuối tháng
  L.forEach(x=>{ if(x.th!=null||x.cur||!(x.y<ay||(x.y===ay&&x.m<am))) return; const ym=x.y+'-'+String(x.m).padStart(2,'0');
    const h=HIST.find(r=>r[1]==='dpd0'&&String(r[3]).trim()===e&&q4Ym(r[0])===ym); let v=h&&h[6]!==''&&h[6]!=null?+h[6]:null, mt=h&&h[5]!==''&&h[5]!=null?+h[5]:null;
    if(v==null){ const d=htMonthEnd('dpd0',e,ym); if(d){ v=d.th; if(mt==null) mt=d.mt; } }
    if(v!=null){ x.th=v; x.chot=true; if(x.mt==null) x.mt=mt; } });
  return L; }
function ttStats(L){ const H=L.filter(x=>x.th!=null); const cur=H[H.length-1];
  const dec=L.find(x=>x.m===12&&x.y===cur.y-1), yoy=L.find(x=>x.m===cur.m&&x.y===cur.y-1);
  const yr=L.filter(x=>x.y===cur.y&&!x.cur&&x.mt!=null&&x.th!=null), ok=yr.filter(x=>x.th>=x.mt).length;
  const end=[...L].reverse().find(x=>x.y===cur.y&&x.mt!=null);
  const left=end?Math.max(0,end.m-cur.m):0, need=end?end.mt-cur.th:null;
  const C=L.filter(x=>x.th!=null&&!x.cur), bi=C.length-1, b3=bi>=3?C[bi-3]:null, pace=b3?(C[bi].th-b3.th)/3:null;
  const needM=left?need/left:null, fc=end&&pace!=null?cur.th+pace*left:null;
  return {pace, paceFrom:b3, paceTo:C[bi], needM, fc, fcPct:fc!=null&&end?fc/end.mt:null, ratio:pace>0&&needM>0?needM/pace:null, cur, ytd:dec&&dec.th?cur.th/dec.th-1:null, ytdAbs:dec&&dec.th!=null?cur.th-dec.th:null, yoy:yoy&&yoy.th?cur.th/yoy.th-1:null, ok, n:yr.length, dec, yoyM:yoy, end, need, left, needPct:end&&cur.th?end.mt/cur.th-1:null}; }
const ttArrow=v=>v==null?'':(v>=0?'<span class="ttup" aria-hidden="true">▲</span>':'<span class="ttdn" aria-hidden="true">▼</span>');
const ttPct=v=>v==null?'–':(v>=0?'+':'−')+nf1.format(Math.abs(v)*100)+'%';
function ttChart(L){ const W=760,H=300,ml=64,mr=72,mt=22,mb=58, iw=W-ml-mr, ih=H-mt-mb, n=L.length;
  const ST0=ttStats(L); const vals=L.flatMap(x=>[x.th,x.mt]).concat(ST0.fc!=null?[ST0.fc]:[]).filter(v=>v!=null); let lo=Math.min(...vals), hi=Math.max(...vals); const pad=(hi-lo)*.12||hi*.05; lo-=pad; hi+=pad;
  const st=Math.pow(10,Math.floor(Math.log10((hi-lo)/4))); const step=[1,2,2.5,5,10].map(k=>k*st).find(k=>(hi-lo)/k<=5)||st*10; lo=Math.floor(lo/step)*step; hi=Math.ceil(hi/step)*step;
  const X=i=>ml+(n<2?iw/2:i*iw/(n-1)), Y=v=>mt+ih-(v-lo)/(hi-lo)*ih;
  let s='';
  for(let v=lo;v<=hi+1e-9;v+=step){ s+='<line class="ttgrid" x1="'+ml+'" x2="'+(W-mr)+'" y1="'+Y(v)+'" y2="'+Y(v)+'"/><text class="ttax" x="'+(ml-8)+'" y="'+(Y(v)+4)+'" text-anchor="end">'+fmt(v)+'</text>'; }
  const path=(k,cond)=>{ let d='',pen=false; L.forEach((x,i)=>{ const v=x[k]; if(v==null||!cond(x)){pen=false;return;} d+=(pen?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1); pen=true; }); return d; };
  s+='<path class="ttmt" d="'+path('mt',()=>true)+'"/>';
  s+='<path class="ttth" d="'+path('th',x=>!x.cur)+'"/>';
  { const ST=ttStats(L); if(ST.fc!=null&&ST.end){ const ei=L.indexOf(ST.end), ki=L.indexOf(ST.cur); if(ei>ki){ s+='<path class="ttfc" d="M'+X(ki)+' '+Y(ST.cur.th)+'L'+X(ei)+' '+Y(ST.fc)+'"/><circle class="ttfcd" cx="'+X(ei)+'" cy="'+Y(ST.fc)+'" r="4"/>'; } } }
  const ci=L.findIndex(x=>x.cur); if(ci>0&&L[ci-1].th!=null) s+='<path class="ttth ttcurl" d="M'+X(ci-1)+' '+Y(L[ci-1].th)+'L'+X(ci)+' '+Y(L[ci].th)+'"/>';
  L.forEach((x,i)=>{ if(x.mt!=null) s+='<circle class="ttmtd" cx="'+X(i)+'" cy="'+Y(x.mt)+'" r="3"/>';
    if(x.th!=null) s+='<circle class="ttthd'+(x.cur?' cur':'')+'" cx="'+X(i)+'" cy="'+Y(x.th)+'" r="'+(x.cur?5:4)+'"/>';
    s+='<text class="ttax" x="'+X(i)+'" y="'+(H-mb+18)+'" text-anchor="middle">'+x.lab+'</text>';
    if(x.mt!=null&&x.th!=null){ const ok=x.th>=x.mt; s+='<text class="'+(ok?'ttok':'ttno')+'" x="'+X(i)+'" y="'+(H-mb+36)+'" text-anchor="middle">'+(ok?'✓':'✗')+'</text>'; } });
  // nhãn trực tiếp ở cuối
  const li=[...L.keys()].reverse(); const iTH=li.find(i=>L[i].th!=null), iMT=li.find(i=>L[i].mt!=null);
  let yTH=iTH!=null?Y(L[iTH].th):null, yMT=iMT!=null?Y(L[iMT].mt):null; if(yTH!=null&&yMT!=null&&Math.abs(yTH-yMT)<14){ if(yTH<yMT){yTH-=7;yMT+=7;}else{yTH+=7;yMT-=7;} }
  if(yTH!=null) s+='<text class="ttlbl" x="'+(X(iTH)+10)+'" y="'+(yTH+4)+'">TH</text>';
  if(yMT!=null) s+='<text class="ttlbl" x="'+(X(iMT)+10)+'" y="'+(yMT+4)+'">MT</text>';
  if(ST0.fc!=null&&ST0.end&&L.indexOf(ST0.end)>L.indexOf(ST0.cur)){ let yF=Y(ST0.fc); if(yMT!=null&&Math.abs(yF-yMT)<14) yF=yF>yMT?yMT+14:yMT-14; s+='<text class="ttlbl ttfcl" x="'+(X(L.indexOf(ST0.end))+10)+'" y="'+(yF+4)+'">Dự kiến</text>'; }
  s+='<line class="ttx" id="ttX" x1="0" x2="0" y1="'+mt+'" y2="'+(mt+ih)+'" style="display:none"/>';
  s+='<rect class="tthit" x="'+ml+'" y="'+mt+'" width="'+iw+'" height="'+(ih+mb)+'"/>';
  return {svg:'<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="DPD0 theo tháng: thực hiện và mục tiêu">'+s+'</svg>', X, W, ml, mr, n}; }
function ttTipHTML(L,i){ const x=L[i], pv=L[i-1]; let h='<b>'+x.lab+(x.cur?' (đến '+esc(META.asof||'')+')':'')+'</b>';
  h+='<div><i class="sw th"></i>TH <span class="num">'+(x.th==null?'chưa có':fmt(x.th))+'</span></div>';
  if(x.mt!=null) h+='<div><i class="sw mt"></i>MT <span class="num">'+fmt(x.mt)+'</span></div>';
  if(x.mt!=null&&x.th!=null) h+='<div>'+(x.th>=x.mt?'✓ Đạt':'✗ Hụt')+' · %HT <span class="num">'+pct0(x.th/x.mt)+'</span></div>';
  { const ST=ttStats(L); if(x===ST.end&&ST.fc!=null) h+='<div><i class="sw fc"></i>Dự kiến <span class="num">'+fmt(ST.fc)+'</span> ('+pct0(ST.fcPct)+' đích)</div>'; }
  if(pv&&pv.th&&x.th!=null) h+='<div class="t-muted">So '+pv.lab+': '+ttArrow(x.th/pv.th-1)+' '+ttPct(x.th/pv.th-1)+'</div>';
  return h; }
function ttSpark(L){ const v=L.map(x=>x.th).filter(x=>x!=null); if(v.length<2) return ''; const lo=Math.min(...v), hi=Math.max(...v)||1, w=120, h=30;
  const pts=L.map((x,i)=>x.th==null?null:[(i/(L.length-1))*w,h-3-((x.th-lo)/((hi-lo)||1))*(h-6)]).filter(Boolean);
  const last=pts[pts.length-1];
  return '<svg class="ttsp" viewBox="0 0 '+w+' '+h+'" aria-hidden="true"><polyline points="'+pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')+'"/><circle cx="'+last[0]+'" cy="'+last[1]+'" r="2.5"/></svg>'; }
function renderTT(){ const box=$('ttBox'); const D=ttData(); if(HT.rows==null) htLoad();
  if(!D){ box.innerHTML='<div class="panel"><p class="t-muted">Chưa có dữ liệu sheet "Tăng trưởng" (file Chi tiết digital ho).</p></div>'; return; }
  const e=(isPgdUser()&&sel<0&&POINTS.length)?POINTS[0]:ent(); const L=ttSeries(D,e);
  if(!L){ box.innerHTML='<div class="panel"><p class="t-muted">Chưa có số tăng trưởng cho '+esc(short(e))+'.</p></div>'; return; }
  const S=ttStats(L), cur=S.cur;
  const kp=(lab,val,sub)=>'<div class="ttk"><span class="tkl">'+lab+'</span><b class="num">'+val+'</b><span class="tks">'+sub+'</span></div>';
  let h='<div class="ttks">'+
    kp('DPD0 '+(cur.cur?'hiện tại':cur.lab), fmt(cur.th), cur.cur?'đến '+esc(META.asof||'')+(cur.mt!=null?' · MT '+fmt(cur.mt):''):(cur.mt!=null?'MT '+fmt(cur.mt):''))+
    kp('Tăng từ cuối năm', ttArrow(S.ytd)+' '+ttPct(S.ytd), S.dec?'so '+S.dec.lab+' ('+(S.ytdAbs>=0?'+':'−')+fmt(Math.abs(S.ytdAbs))+')':'–')+
    kp('So cùng kỳ', ttArrow(S.yoy)+' '+ttPct(S.yoy), S.yoyM?'so '+S.yoyM.lab+' ('+fmt(S.yoyM.th)+')':'chưa có số cùng kỳ')+
    kp('Tháng đạt MT', S.n?S.ok+'/'+S.n:'–', S.n?'từ T1 đến '+L.filter(x=>x.y===cur.y&&!x.cur&&x.mt!=null&&x.th!=null).slice(-1)[0].lab:'')+
    kp('Năng lực 3 tháng', S.pace!=null?(S.pace>=0?'+':'−')+fmt(Math.abs(S.pace))+'<small>/tháng</small>':'–', S.pace!=null?'bình quân '+S.paceFrom.lab+' → '+S.paceTo.lab+(S.needM>0?' · cần '+fmt(S.needM)+'/tháng':''):'')+
    kp('Đích '+(S.end?S.end.lab:'cuối năm'), S.end?fmt(S.end.mt):'–', S.end?(S.need>0?'cần thêm '+fmt(S.need)+' ('+ttPct(S.needPct)+')':'đã vượt đích')+(S.fc!=null?'<br>dự kiến '+fmt(S.fc)+' · '+(S.fcPct>=1?'<span class="ttup">✓</span> ':'<span class="ttdn">✗</span> ')+pct0(S.fcPct)+' đích':''):'')+'</div>'+
    (S.fc!=null&&S.end?'<p class="ttnote">Nếu giữ nhịp 3 tháng gần nhất (+'+fmt(S.pace)+'/tháng), đến '+S.end.lab+' DPD0 dự kiến <b>'+fmt(S.fc)+'</b>, '+(S.fcPct>=1?'<b class="tg">vượt đích '+fmt(S.fc-S.end.mt)+'</b>.':'<b class="tr">còn hụt '+fmt(S.end.mt-S.fc)+'</b> so với đích '+fmt(S.end.mt)+'. Cần tăng khoảng '+fmt(S.needM)+'/tháng'+(S.ratio?', gấp '+nf1.format(S.ratio)+' lần nhịp hiện tại':'')+'.')+'</p>':'');
  const C=ttChart(L);
  if(isPgdUser()){ const R=D.ent[REGION]; if(R){ const ix=D.months.map((m,i)=>i).filter(i=>R.mt[i]!=null); const cy=cur.y;
      const iE=ix.filter(i=>D.months[i].y===cy).pop(), iC=D.months.findIndex(m=>m.m===cur.m&&m.y===cy);
      if(iE!=null) h+='<div class="ttreg"><span>Đích DPD0 toàn khu vực</span><b class="num">'+D.months[iE].lab+': '+fmt(R.mt[iE])+'</b>'+(iC>=0&&R.mt[iC]!=null&&iC!==iE?'<span class="t-muted">MT '+D.months[iC].lab+': '+fmt(R.mt[iC])+'</span>':'')+'<span class="t-muted">PGD mình góp '+(S.end?pct1(S.end.mt/R.mt[iE]):'–')+' đích khu vực</span></div>'; } }
  h+='<div class="panel"><div class="ph"><h2>DPD0 '+esc(short(e))+' · '+L[0].lab+' → '+L[L.length-1].lab+'</h2></div>'+
     '<div class="ttscroll"><div class="ttwrap" id="ttWrap">'+C.svg+'<div class="tttip" id="ttTip" hidden></div></div></div>'+
     '<div class="legend"><span><i class="sw th"></i>Thực hiện (TH)</span><span><i class="sw mt"></i>Mục tiêu (MT)</span>'+(S.fc!=null?'<span><i class="sw fc"></i>Dự kiến theo năng lực 3 tháng</span>':'')+'<span>✓ đạt MT · ✗ hụt MT</span>'+(cur.cur?'<span>Điểm rỗng = số đến '+esc(META.asof||'')+'</span>':'')+'</div></div>';
  if(canRank()&&!isPgdUser()){
    const rows=POINTS.map((p,i)=>{ const l=ttSeries(D,p); return l?{p,i,l,s:ttStats(l)}:null; }).filter(Boolean).sort((a,b)=>(b.s.ytd??-9)-(a.s.ytd??-9));
    const ref=rows[0]?rows[0].l.filter(x=>x.y===rows[0].s.cur.y&&!x.cur&&x.mt!=null&&x.th!=null):[];
    h+='<div class="panel"><div class="ph"><h2>Tăng trưởng DPD0 theo PGD</h2><span class="t-muted" style="font-size:12px">Xếp theo mức tăng từ cuối năm · bấm để xem chi tiết</span></div><div class="scrollx"><table class="tttbl"><thead><tr><th>PGD</th><th>Xu hướng</th><th class="r">DPD0 hiện tại</th><th class="r">Tăng từ cuối năm</th><th class="r">So cùng kỳ</th><th class="r">Năng lực 3T/tháng</th><th class="r">Cần/tháng</th><th class="r">Dự kiến '+(rows[0]&&rows[0].s.end?rows[0].s.end.lab:'T12')+'</th><th>Đạt MT '+(ref.length?'T1–T'+ref[ref.length-1].m:'')+'</th></tr></thead><tbody>'+
      rows.map(o=>{ const yr=o.l.filter(x=>x.y===o.s.cur.y&&!x.cur&&x.mt!=null&&x.th!=null);
        return '<tr data-i="'+o.i+'"'+(sel===o.i?' class="on"':'')+'><td><b>'+esc(short(o.p))+'</b></td><td>'+ttSpark(o.l)+'</td><td class="r num">'+fmt(o.s.cur.th)+'</td><td class="r num">'+ttArrow(o.s.ytd)+' '+ttPct(o.s.ytd)+'</td><td class="r num">'+ttArrow(o.s.yoy)+' '+ttPct(o.s.yoy)+'</td><td class="r num">'+(o.s.pace==null?'–':(o.s.pace>=0?'+':'−')+fmt(Math.abs(o.s.pace)))+'</td><td class="r num">'+(o.s.end?(o.s.need>0?fmt(o.s.needM):'✓ đã vượt'):'–')+'</td><td class="r num">'+(o.s.fc==null?'–':(o.s.fcPct>=1?'<span class="ttup">✓</span> ':'<span class="ttdn">✗</span> ')+pct0(o.s.fcPct))+'</td><td><span class="ttdots">'+
          yr.map(x=>'<i class="'+(x.th>=x.mt?'ok':'no')+'" title="'+x.lab+': '+(x.th>=x.mt?'đạt':'hụt')+' ('+pct0(x.th/x.mt)+')"></i>').join('')+'</span> <span class="num">'+o.s.ok+'/'+o.s.n+'</span></td></tr>'; }).join('')+
      '</tbody></table></div><div class="legend"><span><i class="ttdots"><i class="ok"></i></i> tháng đạt MT</span><span><i class="ttdots"><i class="no"></i></i> tháng hụt MT</span></div></div>'; }
  box.innerHTML=h;
  const wrap=$('ttWrap'), svg=wrap.querySelector('svg'), tip=$('ttTip'), xl=svg.querySelector('#ttX');
  const at=ev=>{ const r=svg.getBoundingClientRect(), x=(ev.clientX-r.left)/r.width*C.W; let i=Math.round((x-C.ml)/((C.W-C.ml-C.mr)/Math.max(1,C.n-1))); return Math.max(0,Math.min(C.n-1,i)); };
  svg.addEventListener('pointermove',ev=>{ const i=at(ev), r=svg.getBoundingClientRect(), wr=wrap.getBoundingClientRect(); xl.style.display=''; xl.setAttribute('x1',C.X(i)); xl.setAttribute('x2',C.X(i));
    tip.innerHTML=ttTipHTML(L,i); tip.hidden=false; const px=C.X(i)/C.W*r.width+(r.left-wr.left); const tw=tip.offsetWidth; tip.style.left=Math.max(4,Math.min(wr.width-tw-4,px+(px>wr.width/2?-tw-14:14)))+'px'; tip.style.top='8px'; });
  svg.addEventListener('pointerleave',()=>{ tip.hidden=true; xl.style.display='none'; });
  box.querySelectorAll('.tttbl tbody tr').forEach(tr=>tr.addEventListener('click',()=>{ select(+tr.dataset.i); window.scrollTo({top:0,behavior:'smooth'}); }));
}
/* ---------- v10: Cam kết chỉ tiêu (NET, GN NET, KHM, RFW) ---------- */
const CK={rows:null, log:[], month:'', loading:false, err:'', editing:{}, ci:{}, ciDay:'', open:{}};
const ckNfT=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2});
const ckTy=v=>v==null?'–':ckNfT.format(v/1000)+' tỷ', ckTr=v=>v==null?'–':nf0.format(Math.round(v))+' tr';
const ckAu=v=>v==null?'–':(Math.abs(v)>=1000?ckTy(v):ckTr(v));
const ckP2=v=>v==null?'–':nf2.format(v*100)+'%';
const CKK=[
  {k:'net',f:'NET',name:'Tăng NET',unit:'tr',auto:1,fmt:ckAu},
  {k:'gnn',f:'GNN',name:'GN NET',unit:'tr',auto:1,fmt:ckAu},
  {k:'khm',f:'KHM',name:'KH mới',unit:'khách',fmt:v=>v==null?'–':nf0.format(Math.round(v))+' khách'},
  {k:'rfw',f:'RFW',name:'%RFW',unit:'%',low:1,fmt:ckP2},
  {k:'thu',f:'TLT',name:'TLT',unit:'%',rate:1,fmt:ckP2}];
/* v13: KH cần đạt đã bù phần thiếu các tháng Q4 đã chốt (lấy từ Bộ KPI Q4; vượt không trừ) */
function ckBu(o,e,v){ if(o.low||typeof q4Mi!=='function') return null; const PD=ckDays(), t=PD.pre?PD.qi:q4Mi(); if(t<1||t>2||!Q4P.pgd[e]) return null;
  const g=Q4G.find(x=>x[2]===o.k); if(!g) return null; const arr=Q4P.pgd[e][g[0]], ms=[];
  for(let i=0;i<t;i++){ let h=q4Hist(o.k,e,i); if(PD.pre&&i===t-1&&h==null){ try{ h=kv(o.k,e).th; }catch(x){} } if(h!=null&&arr[i]>h) ms.push([i,arr[i]-h]); }
  const cr=ms.reduce((a,x)=>a+x[1],0); if(cr<=0) return null; const base=v.mt!=null?v.mt:arr[t];
  return {cr, base, tgt:base+cr, ms:ms.map(x=>'T'+(10+x[0])).join(', ')}; }
/* v25: đầu tháng mới mà file key mới có số chốt cả tháng trước → mở sớm cam kết tháng mới theo MT Bộ KPI Q4 (T11, T12) */
function ckDays(){ const D=dataDays(), n=new Date(), cm=n.getMonth()+1, cy=n.getFullYear(), y=+D.key.slice(0,4);
  const next=D.mm===12?{m:1,y:y+1}:{m:D.mm+1,y}, qi=next.y===2026?next.m-10:-1;
  if(D.key&&D.dd===D.dim&&cm===next.m&&cy===next.y&&qi>=1&&qi<=2) return {dd:0,dim:new Date(next.y,next.m,0).getDate(),key:''+next.y+String(next.m).padStart(2,'0'),mm:next.m,pre:true,qi,from:D};
  return D; }
function ckV(o,p,D){ let v={}; try{ v=kv(o.k,p)||{}; }catch(e){} if(!D||!D.pre) return v;
  const g=Q4G.find(x=>x[2]===o.k), arr=e=>g&&Q4P.pgd[e]?Q4P.pgd[e][g[0]]:null;
  let mt=v.mt; if(g){ if(p===REGION){ if(g[3]!=='pct'){ const L=POINTS.map(arr).filter(Boolean); if(L.length) mt=L.reduce((a,x)=>a+(+x[D.qi]||0),0); } } else { const a=arr(p); if(a&&a[D.qi]!=null) mt=+a[D.qi]; } }
  return {th:null,mt,t1:v.th,db:null,ht:null}; }
function dataDays(){ const p=String(META.asof||'').split('/').map(Number); const d=p[0], m=p[1], y=p[2];
  if(!d||!m||!y){ const n=new Date(); return {dd:n.getDate(),dim:new Date(n.getFullYear(),n.getMonth()+1,0).getDate(),key:''+n.getFullYear()+String(n.getMonth()+1).padStart(2,'0'),mm:n.getMonth()+1}; }
  return {dd:d,dim:new Date(y,m,0).getDate(),key:''+y+String(m).padStart(2,'0'),mm:m}; }
function ckParse(s,o){ s=String(s||'').trim(); const isTy=/t[ỷy]/i.test(s); s=s.replace('%','').replace(/\s|tỷ|ty|tr/gi,''); if(!s) return null; const neg=/^[-−]/.test(s); s=s.replace(/^[-−]/,'');
  if(o.auto&&isTy){ const v=+s.replace(',','.'); return isFinite(v)?(neg?-1:1)*v*1000:null; }
  if(o.low||o.rate){ const v=+s.replace(',','.'); return isFinite(v)?(neg?-1:1)*v/100:null; }
  const v=+s.replace(/\./g,'').replace(',','.'); return isFinite(v)?(neg?-v:v):null; }
const ckShow=(v,o)=>v==null||v===''?'':(o.low||o.rate?nf2.format(v*100):nf0.format(Math.round(v)));
function ckFeedback(o,c,v,LEFT){
  if(c==null) return {cls:'',t:'Nhập số cam kết đến cuối tháng.'};
  if(o.low){ if(v.mt!=null&&c<=v.mt) return {cls:'good',t:'Cam kết <b>'+ckP2(c)+'</b>, dưới trần '+ckP2(v.mt)+'. Cần kéo RFW giảm <b>'+nf2.format(Math.max(0,(v.th||0)-c)*100)+' điểm</b> so với hiện tại ('+ckP2(v.th)+').'};
    return {cls:'warn',t:'Cam kết <b>'+ckP2(c)+'</b> vẫn <b>vượt trần '+nf2.format((c-(v.mt||0))*100)+' điểm</b> (trần '+ckP2(v.mt)+'). Cần ghi rõ lý do.',need:1}; }
  if(o.rate){ if(v.mt!=null&&c>=v.mt) return {cls:'good',t:'Cam kết TLT <b>'+ckP2(c)+'</b>, đạt MT '+ckP2(v.mt)+'. '+((c-(v.th||0))>0?'Cần kéo TLT tăng <b>'+nf2.format((c-(v.th||0))*100)+' điểm</b> so với hiện tại ('+ckP2(v.th)+').':'Hiện tại đã '+ckP2(v.th)+', giữ vững đến cuối tháng.')};
    return {cls:'warn',t:'Cam kết TLT <b>'+ckP2(c)+'</b> <b>thấp hơn MT '+nf2.format(((v.mt||0)-c)*100)+' điểm</b> (MT '+ckP2(v.mt)+'). Cần ghi rõ lý do.',need:1}; }
  const r=v.mt?c/v.mt:null, perDay=LEFT?(c-(v.th||0))/LEFT:null, per=o.auto?ckAu(perDay):nf0.format(Math.round(perDay||0))+' '+o.unit;
  let t='Cam kết = <b>'+pct0(r)+' MT</b>. '+(c-(v.th||0)>0?'Cần thêm <b>'+o.fmt(c-(v.th||0))+'</b>, khoảng <b>'+per+'/ngày</b> trong '+LEFT+' ngày còn lại.':'Hiện tại đã có '+o.fmt(v.th)+', <b>đã vượt số cam kết</b>; nên đặt cao hơn.');
  if(v.db!=null&&c<v.db) t+=' Lưu ý: thấp hơn dự báo hiện tại ('+o.fmt(v.db)+').';
  if(r!=null&&r<1) return {cls:'warn',t:t+' <b>Thấp hơn MT</b>, cần ghi rõ lý do.',need:1};
  return {cls:'good',t}; }
function ckTrack(o,c,v,D){ if(c==null||v.th==null) return null; const LEFT=D.dim-D.dd, DONE=D.dd/D.dim;
  if(o.rate){ const ok=v.th>=c; return {ok,pct:null,t:ok?'Đang '+ckP2(v.th)+', <b>đã đạt mức cam kết</b> ('+ckP2(c)+').':'Đang '+ckP2(v.th)+', <b>còn thiếu '+nf2.format((c-v.th)*100)+' điểm</b> so với cam kết '+ckP2(c)+'.'}; }
  if(o.low){ const ok=v.th<=c; return {ok,pct:null,t:ok?'Đang '+ckP2(v.th)+', <b>đã trong mức cam kết</b> ('+ckP2(c)+').':'Đang '+ckP2(v.th)+', <b>còn cao hơn cam kết '+nf2.format((v.th-c)*100)+' điểm</b>.'}; }
  const neg=v.th<0, pct=c>0&&!neg?v.th/c:null, exp=c*DONE, ok=v.db!=null?v.db>=c:v.th>=exp, per=LEFT?(c-v.th)/LEFT:null;
  return {ok,pct,neg,t:(neg?'<b>Đang âm</b> ':'Đã đạt <b>'+(pct==null?'–':pct0(pct))+'</b> cam kết ')+'('+o.fmt(v.th)+' / '+o.fmt(c)+'). '+(v.db!=null?'Dự báo cuối tháng '+o.fmt(v.db)+'. ':'Theo nhịp ngày phải có ~'+o.fmt(exp)+'. ')+(ok?'<b>Đúng nhịp.</b>':'<b>Chậm nhịp</b>, cần '+(o.auto?ckAu(per):nf0.format(Math.round(per||0))+' '+o.unit)+'/ngày.')}; }
function ckSeenKey(){ return 'kpi55-ck-seen-'+((USER&&USER.email)||''); }
function ckUnseen(){ let s=''; try{ s=localStorage.getItem(ckSeenKey())||''; }catch(e){} return (CK.log||[]).filter(l=>String(l.t)>s).length; }
function ckBadge(){ const b=document.querySelector('.navbtn[data-v="ck"] .ckb'); if(!b) return; const n=USER&&USER.role==='admin'?ckUnseen():0; b.textContent=n; b.hidden=!n; }
async function ckLoad(force){ if(CK.loading||(!force&&CK.rows)) return; CK.loading=true; CK.err='';
  try{ const j=await window.kpiApi('ckGet',{month:ckDays().key}); ckSet(j); }
  catch(e){ CK.err=e.message; CK.rows=CK.rows||[]; }
  CK.loading=false; ckBadge(); if(view==='ck') renderCK(); if(view==='nr') render(); if(CK.popWait){ CK.popWait=false; try{ dnPopup(); }catch(e){} } }
function ckSet(j){ CK.rows=j.rows||[]; if(j.log) CK.log=j.log; CK.month=j.month||''; CK.ci=j.ci||{}; CK.ciDay=j.ciDay||''; }
function ckPrefetch(){ if(USER&&window.kpiApi){ ckLoad(); hdLoad(); htLoad(); setTimeout(()=>{ htAutoSave(); },1200); setTimeout(()=>{ try{ rmAutoSnap(); }catch(e){} },4000); } }
const ckRowOf=p=>(CK.rows||[]).find(r=>String(r.PGD).trim()===p);
function ckChText(l){ let a=[]; try{ a=JSON.parse(l.ch); }catch(e){ return esc(l.ch); }
  return a.map(x=>{ const o=CKK.find(k=>k.f===x.k); return o?esc(o.name)+': '+o.fmt(x.from)+' → '+o.fmt(x.to):''; }).join(' · '); }
function ckTime(t){ const d=new Date(t); return isNaN(d)?esc(t):String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')+' '+d.getDate()+'/'+(d.getMonth()+1); }
function renderCK(){ const box=$('ckBox'); if(!box) return;
  if(CK.rows==null){ box.innerHTML='<div class="panel"><p class="t-muted">Đang tải cam kết…</p></div>'; ckLoad(); return; }
  const D=ckDays(), LEFT=D.dim-D.dd, nowM=new Date().getMonth()+1;
  if(D.mm!==nowM&&D.dd===D.dim&&!isAdm()){ box.innerHTML='<div class="panel"><div class="stnote crit">📅 <b>Cam kết tháng '+nowM+' chưa mở</b> vì số liệu tháng '+nowM+' chưa có (đang dừng ở '+esc(META.asof||'')+'). Khi khu vực cập nhật số mới, form cam kết T'+nowM+' sẽ tự mở.</div></div>'; return; }
  const head='<div class="ckhead"><div><b>Cam kết chỉ tiêu tháng '+D.mm+'</b><span class="t-muted"> · '+(D.pre?'mở sớm theo MT Bộ KPI Q4 · số T'+D.from.mm+' đã chốt đến '+esc(META.asof||'–'):'số thực tế đến '+esc(META.asof||'–'))+' · còn '+LEFT+' ngày</span></div><button type="button" class="btn" id="ckRe">Tải lại</button></div>'+(CK.err?'<p class="ckerr">'+esc(CK.err)+'</p>':'');
  const adminSum=USER&&USER.role==='admin'&&sel<0;
  if(adminSum) box.innerHTML=head+vdPanel()+ckAdminHTML(D); else { const e=isPgdUser()?myPgd():(sel>=0?POINTS[sel]:null); box.innerHTML=head+(isPgdUser()?vdPanel():'')+(e?ckFormHTML(e,D):'<div class="panel"><p class="t-muted">Chọn PGD ở ô "Đang xem" để nhập cam kết.</p></div>'); if(e) ckWire(e,D); }
  vdWire(); const re=$('ckRe'); if(re) re.onclick=()=>{ CK.rows=null; renderCK(); };
  if(adminSum){ try{ const t=(CK.log[0]||{}).t; if(t) localStorage.setItem(ckSeenKey(),String(t)); }catch(e){} setTimeout(ckBadge,50); ckAdminWire(D); } }
function ckFormHTML(e,D){ const r=ckRowOf(e)||{}, ed=!!CK.editing[e], locked=!!ckRowOf(e)&&!ed, LEFT=D.dim-D.dd;
  const rv=ckRowOf(e)?(r.Duyet==='back'?'<div class="ckrv back"><b>↩ '+esc(r.NguoiDuyet||'Admin')+' đề nghị xem lại cam kết</b>“'+esc(r.GopY)+'”'+(locked?'<span>Bấm “Sửa cam kết”, chỉnh rồi gửi lại.</span>':'')+'</div>':r.Duyet==='ok'?'<div class="ckrv ok"><b>✓ Cam kết đã được duyệt</b>'+(r.GopY?'Góp ý: “'+esc(r.GopY)+'”':'')+'</div>':(r.GopY?'<div class="ckrv wait"><b>Đã gửi lại · chờ duyệt</b>Góp ý trước: “'+esc(r.GopY)+'”</div>':'')):'';
  return '<div class="panel ckp">'+rv+'<div class="ph"><h2>Cam kết của '+esc(short(e))+'</h2><span class="ckbadge '+(ckRowOf(e)?'ok':'no')+'">'+(ckRowOf(e)?'Đã nộp lúc '+ckTime(r.ThoiGian)+(+r.SoLanSua?' · sửa '+r.SoLanSua+' lần':''):'Chưa nộp')+'</span></div>'+
    '<div class="ckgrid">'+CKK.map(o=>{ const v=ckV(o,e,D), c=ckRowOf(e)&&r[o.f]!==''&&r[o.f]!=null?num(r[o.f]):null, bu=ckBu(o,e,v);
      const facts=o.low?[['Trần (MT)',ckP2(v.mt)],['Hiện tại',ckP2(v.th)],['RFW tiền',D.pre?'–':ckAu(cell('RFW',e,'RFW TH'))],['Trần tiền',D.pre?'–':ckAu(cell('RFW',e,'RFW MT'))]]
        :[['MT',o.fmt(v.mt)],['Hiện tại',o.fmt(v.th)],['Dự báo',v.db!=null?o.fmt(v.db):'–'],['T-1',o.fmt(v.t1)]];
      const qs=o.low?[['Bằng trần',v.mt]]:(bu?[['Bằng KH đã bù',bu.tgt]]:[]).concat([['Bằng MT',v.mt]]).concat(v.db!=null&&v.mt!=null&&v.db>v.mt?[['Bằng dự báo',v.db]]:[]).concat(v.mt!=null&&!o.rate?[['110% MT',v.mt*1.1]]:[]);
      const tr=locked?ckTrack(o,c,v,D):null;
      return '<div class="ckc'+(locked?' locked':'')+'" data-k="'+o.k+'"><div class="ckkh"><b>'+o.name+'</b><span>'+(o.low?'càng thấp càng tốt':o.rate?'nhập %, càng cao càng tốt':o.auto?'nhập theo triệu · từ 1.000 tr hiện ra tỷ':'đơn vị: '+o.unit)+'</span></div>'+
        '<div class="ckfacts">'+facts.map(f=>'<div>'+f[0]+'<b class="num">'+f[1]+'</b></div>').join('')+'</div>'+(bu?'<div class="ckbu"><span>KH cần đạt (đã bù '+bu.ms+')</span><b class="num">'+o.fmt(bu.tgt)+'</b><small>= MT '+o.fmt(bu.base)+' + thiếu '+bu.ms+' '+o.fmt(bu.cr)+'</small></div>':'')+
        '<div class="ckin"><input inputmode="decimal" aria-label="Cam kết '+o.name+'" placeholder="'+(o.low?'VD: '+(v.mt!=null?nf2.format(v.mt*100):'2,5'):'VD: '+ckShow(v.mt,o)+(o.auto?' (triệu)':''))+'" value="'+ckShow(c,o)+'"'+(locked?' disabled':'')+'><span>'+o.unit+'</span></div>'+
        (locked?'':'<div class="ckq">'+qs.filter(q=>q[1]!=null).map(q=>'<button type="button" data-v="'+q[1]+'">'+q[0]+'</button>').join('')+'</div>')+
        (tr?'<div class="cktrk '+(tr.ok?'good':'crit')+'"><span class="tl">Theo dõi đến '+esc(META.asof||'')+'</span>'+(tr.pct!=null?'<span class="ckbar"><i style="width:'+Math.max(0,Math.min(100,tr.pct*100))+'%"></i><b style="left:'+(D.dd/D.dim*100)+'%"></b></span>':'')+'<span>'+tr.t+'</span></div>':'')+
        '<div class="ckfb'+(locked?' hide':'')+'"></div><div class="ckwhy"><textarea placeholder="Lý do cam kết '+(o.low?'vượt trần':'thấp hơn MT')+'…"'+(locked?' disabled':'')+'>'+esc(r['LyDo'+o.f]||'')+'</textarea></div></div>'; }).join('')+'</div>'+
    hdPickHTML(e,false,locked)+
    '<div><label class="cklb" for="ckAct">Ghi thêm việc riêng của PGD (không bắt buộc)</label><textarea id="ckAct" placeholder="Việc ngoài bộ hành động chuẩn…"'+(locked?' disabled':'')+'>'+esc(r.HanhDong||'')+'</textarea></div>'+
    '<div class="ckact">'+(locked?'<button type="button" class="btn" id="ckEdit">Sửa cam kết</button><span class="t-muted">Sửa rồi gửi lại, anh Tuấn sẽ được báo số cũ → số mới.</span>':'<button type="button" class="btn primary" id="ckSend">Gửi cam kết</button>'+(ed?'<button type="button" class="btn" id="ckCancel">Huỷ sửa</button>':'')+'<span class="t-muted" id="ckMsg"></span>')+'</div></div>'; }
function ckWire(e,D){ const box=$('ckBox'), LEFT=D.dim-D.dd;
  const check=()=>{ const s=$('ckSend'); if(!s) return; let ok=true; const miss=[];
    box.querySelectorAll('.ckc').forEach(el=>{ const o=CKK.find(x=>x.k===el.dataset.k); const c=ckParse(el.querySelector('input').value,o);
      if(c==null){ ok=false; miss.push(o.name); return; } const w=el.querySelector('.ckwhy'); if(w.classList.contains('show')&&!w.querySelector('textarea').value.trim()){ ok=false; miss.push('lý do '+o.name); } });
    s.disabled=!ok; $('ckMsg').textContent=ok?'':'Còn thiếu: '+miss.join(', '); };
  box.querySelectorAll('.ckc').forEach(el=>{ const o=CKK.find(x=>x.k===el.dataset.k), v=ckV(o,e,D), inp=el.querySelector('input'), fb=el.querySelector('.ckfb'), w=el.querySelector('.ckwhy'), locked=el.classList.contains('locked');
    const bu=ckBu(o,e,v); const upd=()=>{ const c=ckParse(inp.value,o); const f=ckFeedback(o,c,v,LEFT); if(bu&&c!=null&&c<bu.tgt){ f.t+=' <b>Chưa đủ KH đã bù '+bu.ms+'</b> (cần '+o.fmt(bu.tgt)+', thiếu '+o.fmt(bu.tgt-c)+').'; if(f.cls==='good') f.cls='warn'; } fb.className='ckfb '+f.cls+(locked?' hide':''); fb.innerHTML=(o.auto&&c!=null?'Bạn nhập: <b>'+ckAu(c)+'</b>. ':'')+f.t; w.classList.toggle('show',!!f.need||(locked&&!!w.querySelector('textarea').value.trim())); check(); };
    inp.addEventListener('input',upd); w.querySelector('textarea').addEventListener('input',check);
    el.querySelectorAll('.ckq button').forEach(b=>b.onclick=()=>{ inp.value=ckShow(+b.dataset.v,o); upd(); }); upd(); });
  hdPickWire(box,e);
  const ed=$('ckEdit'); if(ed) ed.onclick=()=>{ CK.editing[e]=1; renderCK(); };
  const cc=$('ckCancel'); if(cc) cc.onclick=()=>{ delete CK.editing[e]; delete HD.sel[e]; renderCK(); };
  const sd=$('ckSend'); if(sd) sd.onclick=async()=>{ const ck={act:$('ckAct').value.trim()};
    box.querySelectorAll('.ckc').forEach(el=>{ const o=CKK.find(x=>x.k===el.dataset.k); ck[o.f]=ckParse(el.querySelector('input').value,o); const w=el.querySelector('.ckwhy'); ck['why'+o.f]=w.classList.contains('show')?w.querySelector('textarea').value.trim():''; });
    sd.disabled=true; $('ckMsg').textContent='Đang gửi…';
    try{ const j=await window.kpiApi('ckSave',{month:D.key,pgd:e,ck}); ckSet(j); try{ await hdSavePick(e); }catch(x){ toast('Lưu hành động chưa được: '+x.message); } delete CK.editing[e]; toast('Đã lưu cam kết'); renderCK(); }
    catch(err){ $('ckMsg').textContent=err.message; sd.disabled=false; } };
  check(); }
const ckApvPill=r=>r.Duyet==='ok'?'<span class="pill good">Đã duyệt</span>':r.Duyet==='back'?'<span class="pill crit">Đã trả lại</span>':'<span class="pill ckw">Chờ duyệt'+(r.GopY?' · đã sửa':'')+'</span>';
const ckCiPill=p=>{ const c=(CK.ci||{})[p], s=c&&c.st; return s==='done'?'<span class="pill good">Hôm qua: đã làm ✓</span>':s==='part'?'<span class="pill warn">Hôm qua: một phần</span>':s==='no'?'<span class="pill crit">Hôm qua: chưa làm</span>':'<span class="pill ckw">Chưa báo việc</span>'; };
function ckTodo(t){ let a=String(t||'').split(/\n+/).map(x=>x.replace(/^[\s\-•]+/,'').trim()).filter(x=>x.length>3);
  if(a.length<2) a=String(t||'').split(/;\s*|,(?=\s*[A-ZĐ])/).map(x=>x.replace(/^[\s\-•]+/,'').trim()).filter(x=>x.length>3);
  a=a.map(x=>x.replace(/\s+\.$/,'').replace(/\s+/g,' '));
  return a.slice(0,3).map(x=>x.length>110?x.slice(0,107).replace(/\s+\S*$/,'')+'…':x); }
function ckRfwAmt(p){ return {th:cell('RFW',p,'RFW TH'), mt:cell('RFW',p,'RFW MT')}; }
function ckAdminHTML(D){ const L=POINTS.map((p,i)=>{ const r=ckRowOf(p); const ks=CKK.map(o=>{ const v=ckV(o,p,D), c=r&&r[o.f]!==''&&r[o.f]!=null?num(r[o.f]):null, tr=c==null?null:ckTrack(o,c,v,D), low=c!=null&&v.mt!=null&&(o.low?c>v.mt:c<v.mt); return {o,v,c,tr,low}; });
    return {p,i,r,ks,late:ks.filter(k=>k.tr&&!k.tr.ok).length,lows:ks.filter(k=>k.low).length}; });
  const sent=L.filter(x=>x.r), LEFT=D.dim-D.dd, RG=REGION;
  let h='';
  const DN=typeof dnData==='function'?dnData():null;
  if(DN){ const left=DN.nd-DN.today; if(left<5) h+='<div class="cknotice"><span>📄 <b>File nợ cần thu chỉ có tới '+DN.nd+'/'+DN.mon+'</b> (còn '+Math.max(0,left)+' ngày). Tải file mới để popup của TP không bị trống phần nợ.</span><button type="button" class="btn" id="ckDnGo">Tải file nợ</button></div>'; }
  const un=ckUnseen();
  if(CK.log&&CK.log.length) h+='<div class="panel cknoti"><div class="ph"><h2>🔔 Thông báo sửa cam kết</h2>'+(un?'<span class="ckbadge new">'+un+' mới</span>':'')+'</div>'+CK.log.slice(0,6).map((l,i)=>'<div class="ckni'+(i<un?' new':'')+'"><b>'+esc(short(String(l.pgd)))+'</b> · '+esc(l.name||l.email)+' sửa lúc '+ckTime(l.t)+': '+ckChText(l)+'</div>').join('')+'</div>';
  const wait=sent.filter(x=>x.r.Duyet!=='ok'&&x.r.Duyet!=='back').length, back=sent.filter(x=>x.r.Duyet==='back').length, rep=sent.filter(x=>hdPicked(x.p).length).length;
  h+='<div class="ckhero"><div><small>Cam kết chỉ tiêu · tháng '+D.mm+'</small><h1>'+sent.length+'/'+L.length+' PGD đã cam kết</h1><p>Số thực tế đến '+esc(META.asof||'–')+' · còn '+LEFT+' ngày · '+sent.reduce((a,x)=>a+x.late,0)+'/'+(sent.length*4)+' cam kết đang chậm nhịp</p></div>'+
    '<div class="cksub"><div><b>'+wait+'</b><span>chờ anh duyệt</span></div><div><b>'+back+'</b><span>đã trả lại</span></div><div><b>'+rep+'/'+sent.length+'</b><span>đã chọn hành động chuẩn</span></div></div></div>';
  const onPace=CKK.map((o,i)=>sent.filter(x=>x.ks[i].tr&&x.ks[i].tr.ok).length), hasC=CKK.map((o,i)=>sent.filter(x=>x.ks[i].c!=null).length);
  h+='<div class="ckkpis">'+CKK.map((o,i)=>{ const rv=ckV(o,RG,D), mt=rv.mt; let big,vs,bw=null;
    if(o.low){ const avg=sent.reduce((a,x)=>a+x.ks[i].c,0)/(sent.length||1), am=ckRfwAmt(RG); big='TB '+ckP2(avg); vs='Hiện tại <b>'+ckP2(rv.th)+'</b> · trần '+ckP2(mt)+'<br>RFW tiền <b>'+ckAu(am.th)+'</b> / trần '+ckAu(am.mt); }
    else if(o.rate){ const S2=sent.filter(x=>x.ks[i].c!=null), avg=S2.reduce((a,x)=>a+x.ks[i].c,0)/(S2.length||1); big=S2.length?'TB '+ckP2(avg):'Chưa có'; vs='Hiện tại <b>'+ckP2(rv.th)+'</b> · MT '+ckP2(mt); }
    else { const sum=sent.reduce((a,x)=>a+x.ks[i].c,0); big=o.fmt(sum); bw=mt?sum/mt:null; vs='= <b>'+pct0(bw)+'</b> MT khu vực ('+o.fmt(mt)+')'; }
    return '<div class="ckkc"><div class="t"><b>'+o.name+'</b><span>tổng cam kết</span></div><div class="big num">'+big+'</div><div class="vs">'+vs+'</div>'+(bw!=null?'<div class="ckbar2"><i style="width:'+Math.min(100,bw*100/1.3)+'%;background:'+(bw>=1?'var(--good)':'var(--warn)')+'"></i><b style="left:'+(100/1.3)+'%"></b></div>':'')+
      '<div class="pace"><span>Đúng nhịp <b>'+onPace[i]+'/'+(o.rate?hasC[i]:sent.length)+'</b> PGD'+(o.rate&&hasC[i]<sent.length?' · '+(sent.length-hasC[i])+' chưa cam kết':'')+'</span><span class="ckdots">'+(o.rate?sent.filter(x=>x.ks[i].c!=null):sent).map(x=>'<i class="'+(x.ks[i].tr&&x.ks[i].tr.ok?'ok':'no')+'" title="'+esc(short(x.p))+'"></i>').join('')+'</span></div></div>'; }).join('')+'</div>';
  const ord=r=>!r?3:r.Duyet==='back'?1:r.Duyet==='ok'?2:0;
  const rows=L.slice().sort((a,b)=>(ord(a.r)-ord(b.r))||(b.late-a.late)||(b.lows-a.lows));
  h+='<div class="panel"><div class="ph"><h2>Cam kết theo PGD</h2><span class="t-muted" style="font-size:12.5px">Chờ duyệt xếp trước · bấm dòng để xem hành động và duyệt</span></div><div class="cktb"><div class="cktr hd"><div>PGD</div>'+CKK.map(o=>'<div>'+o.name+'</div>').join('')+'<div></div></div>'+
    rows.map(x=>{ const op=!!CK.open[x.p];
      if(!x.r) return '<div class="cktr"><div class="pn"><b>'+esc(short(x.p))+'</b><small><span class="pill crit">Chưa nộp</span></small></div>'+CKK.map(()=>'<div class="ckcell">–</div>').join('')+'<div></div></div>';
      return '<div class="cktr'+(op?' open':'')+'" data-p="'+esc(x.p)+'"><div class="pn"><b>'+esc(short(x.p))+'</b><small>'+esc(x.r.Ten||'')+' · '+ckTime(x.r.ThoiGian)+(+x.r.SoLanSua?' · sửa '+x.r.SoLanSua+' lần':'')+'</small><small>'+ckApvPill(x.r)+'<span class="pill '+(hdPicked(x.p).length?'good':'ckw')+'">'+(hdPicked(x.p).length?hdPicked(x.p).length+' hành động chuẩn':'Chưa chọn hành động')+'</span></small></div>'+
        x.ks.map(k=>{ let m; if(k.o.low){ const am=ckRfwAmt(x.p); m=(k.low?'<span class="lo">vượt trần '+ckP2(k.v.mt)+'</span>':'≤ trần '+ckP2(k.v.mt))+'<br>TH <b>'+ckP2(k.v.th)+'</b> · RFW tiền <b>'+ckAu(am.th)+'</b> / trần '+ckAu(am.mt); }
          else if(k.o.rate) m=k.c==null?'chưa cam kết':(k.low?'<span class="lo">dưới MT '+ckP2(k.v.mt)+'</span>':'≥ MT '+ckP2(k.v.mt))+'<br>TH <b>'+ckP2(k.v.th)+'</b>';
          else m=(k.low?'<span class="lo">'+pct0(k.v.mt?k.c/k.v.mt:null)+' MT · dưới MT</span>':pct0(k.v.mt?k.c/k.v.mt:null)+' MT')+(k.tr?' · '+(k.tr.neg?'đang âm '+k.o.fmt(k.v.th):'đạt '+(k.tr.pct!=null?pct0(k.tr.pct):'–'))+(k.tr.ok?'':' · chậm nhịp'):'');
          return '<div class="ckcell" data-l="'+k.o.name+'"><div class="v num">'+(k.tr?'<i class="ckdot '+(k.tr.ok?'ok':'no')+'"></i>':'')+k.o.fmt(k.c)+'</div><div class="m">'+m+'</div></div>'; }).join('')+
        '<div class="chev">›</div></div><div class="ckdet'+(op?' show':'')+'" data-d="'+esc(x.p)+'"><div><h4>Hành động chuẩn</h4>'+hdChosenHTML(x.p)+(x.r.HanhDong?'<h4 style="margin-top:8px">Ghi thêm</h4><p>'+esc(x.r.HanhDong)+'</p>':'')+'</div><div><h4>Lý do</h4><ul>'+(CKK.filter(o=>x.r['LyDo'+o.f]).map(o=>'<li><b>'+o.name+'</b>'+esc(x.r['LyDo'+o.f])+'</li>').join('')||'<li class="t-muted">Không có</li>')+'</ul></div>'+
        '<div class="ckapv"><h4>Duyệt cam kết</h4><div>'+ckApvPill(x.r)+(x.r.GopY?'<p class="t-muted" style="margin-top:4px">Góp ý: '+esc(x.r.GopY)+'</p>':'')+'</div><textarea placeholder="Góp ý cho TP (bắt buộc khi trả lại)…"></textarea><div class="row"><button type="button" class="btn ckok" data-a="ok">✓ Duyệt</button><button type="button" class="btn ckbk" data-a="back">↩ Trả lại</button><button type="button" class="btn" data-a="form" data-i="'+x.i+'">Mở form</button></div><span class="ckmsg t-muted"></span></div></div>'; }).join('')+
    '</div><div class="legend"><span><i class="ckdot ok"></i> đúng nhịp</span><span><i class="ckdot no"></i> chậm nhịp</span><span><b style="color:var(--warn)">dưới MT</b> = cam kết thấp hơn mục tiêu</span></div></div>';
  return h; }
function ckAdminWire(D){ const box=$('ckBox');
  const dg=$('ckDnGo'); if(dg) dg.onclick=()=>show('no');
  box.querySelectorAll('.cktr[data-p]').forEach(r=>r.addEventListener('click',()=>{ const p=r.dataset.p, d=box.querySelector('.ckdet[data-d="'+CSS.escape(p)+'"]'); const o=!d.classList.contains('show'); d.classList.toggle('show',o); r.classList.toggle('open',o); if(o) CK.open[p]=1; else delete CK.open[p]; }));
  box.querySelectorAll('.ckdet').forEach(d=>d.querySelectorAll('[data-a]').forEach(b=>b.addEventListener('click',async ev=>{ ev.stopPropagation(); const p=d.dataset.d, a=b.dataset.a, ta=d.querySelector('textarea'), msg=d.querySelector('.ckmsg');
    if(a==='form'){ select(+b.dataset.i); return; }
    if(a==='back'&&!ta.value.trim()){ ta.focus(); msg.textContent='Cần ghi góp ý để TP biết sửa gì.'; return; }
    d.querySelectorAll('[data-a]').forEach(x=>x.disabled=true); msg.textContent='Đang lưu…';
    try{ const j=await window.kpiApi('ckReview',{month:D.key,pgd:p,apv:a,note:ta.value.trim()}); ckSet(j); toast(a==='ok'?'Đã duyệt cam kết':'Đã trả lại cam kết'); renderCK(); }
    catch(err){ msg.textContent=err.message; d.querySelectorAll('[data-a]').forEach(x=>x.disabled=false); } }))); }
/* popup đăng nhập của TP: cam kết + việc hôm nay */
function ckPopHTML(e){ const r=ckRowOf(e), D=ckDays(), LEFT=D.dim-D.dd, nm=String((r&&r.Ten)||(USER&&USER.name)||'').trim().split(/\s+/);
  const call=(nm.some(x=>/^thị$/i.test(x))?'chị':nm.some(x=>/^văn$/i.test(x))?'anh':'anh/chị')+' '+(nm[nm.length-1]||'');
  const WD=['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'], now=new Date();
  let h='<div class="ckph"><small>'+WD[now.getDay()]+' · '+now.getDate()+'/'+(now.getMonth()+1)+'</small><b>Chào '+esc(call)+' 👋</b><span>'+esc(short(e))+' · số thực tế đến '+esc(META.asof||'–')+' · còn '+LEFT+' ngày</span></div>';
  if(!r) return h+'<div class="ckps"><div class="ckrv wait"><b>Bạn chưa nộp cam kết tháng '+D.mm+'</b>Nhập 4 chỉ tiêu NET, GN NET, KH mới, %RFW để khu vực theo dõi và nhắc nhịp mỗi ngày. Mất khoảng 2 phút.<button type="button" class="btn primary" data-ck="form">Nộp cam kết ngay</button></div></div>';
  if(r.Duyet==='back') h+='<div class="ckps"><div class="ckrv back"><b>↩ '+esc(r.NguoiDuyet||'Admin')+' đề nghị xem lại cam kết</b>“'+esc(r.GopY)+'”<button type="button" class="btn primary" data-ck="form">Sửa cam kết</button></div></div>';
  const L=CKK.map(o=>{ const v=ckV(o,e,D), c=num(r[o.f]), tr=ckTrack(o,c,v,D); return {o,tr}; }).filter(x=>x.tr), ok=L.filter(x=>x.tr.ok).length;
  if(L.length&&ok===L.length) h+='<div class="ckps"><div class="ckrv ok">🎉 <b>Tuyệt vời!</b> Cả '+L.length+' cam kết đều đang đúng nhịp. Giữ phong độ nhé!</div></div>';
  const td=[], ci=null;
  if(td.length) h+='<div class="ckps"><div class="cksh"><b>Việc hôm nay</b><span>từ hành động bạn đã cam kết</span></div><ul class="cktodo">'+td.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul><div class="cksh"><b style="font-size:13px">Hôm qua bạn làm được chưa?</b></div><div class="ckci">'+
    [['done','✓ Đã làm'],['part','Một phần'],['no','Chưa làm']].map(([k,l])=>'<button type="button" class="btn'+(ci&&ci.st===k?' sel':'')+'" data-ci="'+k+'">'+l+'</button>').join('')+'</div>'+(ci?'<span class="ckthx">Đã ghi nhận, cảm ơn '+esc(call)+'!</span>':'<span class="ckthx"></span>')+'</div>';
  h+='<div class="ckps"><div class="cksh"><b>Cam kết của bạn hôm nay</b><span>'+ok+'/'+L.length+' đúng nhịp</span></div><div class="ckkl">'+L.slice().sort((a,b)=>a.tr.ok-b.tr.ok).map(x=>'<div class="ckkr '+(x.tr.ok?'ok':'no')+'"><i></i><b>'+x.o.name+'</b><span>'+x.tr.t+'</span></div>').join('')+'</div></div>';
  return h; }
function ckPopWire(m,e,close){ m.querySelectorAll('[data-ck=form]').forEach(b=>b.onclick=()=>{ close(); show('ck'); });
  m.querySelectorAll('[data-ci]').forEach(b=>b.onclick=async()=>{ const st=b.dataset.ci; m.querySelectorAll('[data-ci]').forEach(x=>{ x.disabled=true; x.classList.toggle('sel',x===b); }); const t=m.querySelector('.ckthx');
    try{ const j=await window.kpiApi('ckCheckin',{pgd:e,st}); ckSet(j); if(t) t.textContent='Đã ghi nhận, cảm ơn!'; }catch(err){ if(t) t.textContent=err.message; }
    m.querySelectorAll('[data-ci]').forEach(x=>x.disabled=false); }); }
/* ---------- v12: Bộ hành động chuẩn + Biên bản làm việc ---------- */
const HD={groups:null, acts:[], picks:{}, loading:false, err:'', tab:'ad', lk:'all', q:'', edit:null, sel:{}, cus:{}, cd:{}, ed:{}};
const HDK=[['net','Tăng NET'],['gnn','GN NET'],['khm','KH mới'],['rfw','%RFW']];
const hdKN=k=>(HDK.find(x=>x[0]===k)||[k,k])[1];
async function hdLoad(force){ if(HD.loading||(!force&&HD.groups)) return; HD.loading=true; HD.err='';
  try{ hdSet(await window.kpiApi('hdGet',{month:ckDays().key})); }catch(e){ HD.err=e.message; HD.groups=HD.groups||[]; }
  HD.loading=false; if(view==='hd'||view==='ck') render(); }
function hdSet(j){ HD.groups=j.groups||[]; HD.acts=j.acts||[]; HD.picks=j.picks||{}; HD.cus=j.cus||{}; HD.cd={}; }
/* v13: nội dung hành động theo PGD (TP tùy chỉnh, thư viện chung giữ nguyên) */
const hdCD=p=>HD.cd[p]||(HD.cd[p]=JSON.parse(JSON.stringify(HD.cus[p]||{})));
function hdA(p,a,draft){ const c=(draft?hdCD(p):(HD.cus[p]||{}))[a.id]; if(!c) return a; return Object.assign({},a,{t:c.t||a.t,s:c.t||a.s,f:c.f||a.f,my:1}); }
const hdGrp=id=>HD.groups.find(g=>g.id===id)||{n:id,ks:[]};
const hdLive=()=>HD.acts.filter(a=>!a.off);
const hdPicked=p=>{ const x=HD.picks[p]; return x?x.codes:[]; };
/* trạng thái chỉ tiêu theo nhịp tháng */
function hdStat(k,p){ const v=kv(k,p), D=dataDays(), pace=D.dd/D.dim; if(!v||v.th==null||v.mt==null) return 'na';
  if(k==='rfw'){ const r=v.th/v.mt; return r<=1?'ok':r<=1.3?'warn':'bad'; }
  const r=v.mt?v.th/(v.mt*pace):1; return r>=1?'ok':r>=.85?'warn':'bad'; }
const hdWeak=p=>HDK.map(x=>x[0]).filter(k=>{ const s=hdStat(k,p); return s==='warn'||s==='bad'; });
function hdSuggest(k){ const gs=HD.groups.filter(g=>g.ks.includes(k)).sort((a,b)=>(a.ks[0]===k?0:1)-(b.ks[0]===k?0:1)); const out=[]; let i=0;
  while(out.length<4&&i<6){ gs.forEach(g=>{ const a=hdLive().filter(x=>x.g===g.id)[i]; if(a&&out.length<4) out.push(a); }); i++; } return out; }
/* ----- phần chọn hành động trong form Cam kết ----- */
function hdPickHTML(e,locked,ckLocked){ if(!HD.groups){ hdLoad(); return '<div class="hdbox"><p class="t-muted">Đang tải bộ hành động chuẩn…</p></div>'; }
  if(!HD.groups.length) return '<div class="hdbox"><p class="t-muted">'+(HD.err?esc(HD.err):'Chưa có bộ hành động chuẩn.')+'</p></div>';
  const cur=HD.sel[e]||(HD.sel[e]=new Set(hdPicked(e))), weak=hdWeak(e);
  let h='<div class="hdbox"><div class="hdhd"><b>Hành động chuẩn để đạt cam kết</b><span class="t-muted">Đã chọn <b class="hdcnt">'+cur.size+'</b> hành động'+(locked?'':' · chọn bao nhiêu cũng được')+'</span></div>';
  if(weak.length) h+='<div class="hdsg"><b>Gợi ý theo số:</b> '+weak.map(k=>{ const s=hdStat(k,e), gs=HD.groups.filter(g=>g.ks.includes(k)).map(g=>g.n); return '<span class="pill '+(s==='bad'?'crit':'warn')+'">'+hdKN(k)+(s==='bad'?' báo động':' hụt nhịp')+'</span> nên đẩy <b>'+esc(gs.join(', '))+'</b>'; }).join('<br>')+'</div>';
  const gs=HD.groups.slice().sort((a,b)=>(b.ks.some(k=>weak.includes(k))?1:0)-(a.ks.some(k=>weak.includes(k))?1:0));
  const sug=new Set(weak.flatMap(k=>hdSuggest(k).map(a=>a.id)));
  gs.forEach(g=>{ const L=hdLive().filter(a=>a.g===g.id); if(!L.length) return; const hot=g.ks.filter(k=>weak.includes(k)), all=L.every(a=>cur.has(a.id));
    h+='<div class="hdg"><div class="hdgh"><b>'+esc(g.n)+'</b>'+(hot.length?'<span class="pill crit">hỗ trợ '+hot.map(hdKN).join(', ')+'</span>':'<span class="t-muted">'+g.ks.map(hdKN).join(', ')+'</span>')+(locked?'':'<button type="button" class="hdall" data-g="'+esc(g.id)+'">'+(all?'Bỏ chọn nhóm':'Chọn cả nhóm')+'</button>')+'</div>'+
      L.map(a0=>{ const a=hdA(e,a0,1), ed=HD.ed[e]===a.id;
        if(ed) return '<div class="hdi on hded" data-id="'+esc(a.id)+'"><span class="hdid">'+esc(a.id)+'</span><div class="hdedf"><label>Nội dung áp dụng tại PGD<textarea class="hdeT" rows="2">'+esc(a.t)+'</textarea></label><label>Tần suất<input class="hdeF" list="hdFreqL" value="'+esc(a.f)+'"></label><small class="t-muted">Mẫu chung: '+esc(a0.t)+' · '+esc(a0.f)+'</small><div class="hdeb"><button type="button" class="btn primary hdeOk">Xong</button>'+(a.my?'<button type="button" class="btn hdeRs">Về mẫu chung</button>':'')+'<button type="button" class="btn hdeNo">Huỷ</button></div></div></div>';
        return '<label class="hdi'+(cur.has(a.id)?' on':'')+'"><input type="checkbox" value="'+esc(a.id)+'"'+(cur.has(a.id)?' checked':'')+(locked?' disabled':'')+'><span class="hdid">'+esc(a.id)+'</span><span class="hdtx"><b>'+esc(a.t)+'</b><small>'+esc(a.f)+(a.my?' · <i class="hdmy">PGD tùy chỉnh</i>':'')+(sug.has(a.id)?' · <em>gợi ý</em>':'')+'</small></span>'+(locked?'':'<button type="button" class="hdpen" data-id="'+esc(a.id)+'" title="Sửa nội dung cho PGD mình" aria-label="Sửa '+esc(a.id)+'">✎</button>')+'</label>'; }).join('')+'</div>'; });
  h+='<datalist id="hdFreqL">'+HD_FREQ.map(f=>'<option value="'+esc(f)+'">').join('')+'</datalist>';
  if(ckLocked&&!locked) h+='<div class="hdsave"><button type="button" class="btn primary" id="hdSave"'+((HD.dirty||{})[e]?'':' disabled')+'>Lưu hành động</button><span class="t-muted" id="hdMsg">'+((HD.dirty||{})[e]?'Có thay đổi chưa lưu.':'Đổi hành động không cần sửa cam kết, không phải duyệt lại.')+'</span></div>';
  else if(!locked) h+='<p class="t-muted hdnote">Hành động được lưu cùng lúc khi bấm "Gửi cam kết". Bấm ✎ để chỉnh nội dung cho hợp PGD mình (mẫu chung giữ nguyên).</p>';
  return h+'</div>'; }
function hdPickWire(box,e){ const cur=HD.sel[e]; if(!cur) return; const sv=$('hdSave'), dirty=()=>{ (HD.dirty=HD.dirty||{})[e]=1; const b=$('hdSave'); if(b){ b.disabled=false; $('hdMsg').textContent='Có thay đổi chưa lưu.'; } };
  const cnt=()=>{ const c=box.querySelector('.hdcnt'); if(c) c.textContent=cur.size; dirty(); };
  const keep=()=>{ const sc=window.scrollY; const d=sv&&!sv.disabled; (view==='ck'?renderCK():render()); window.scrollTo(0,sc); if(d&&$('hdSave')){ $('hdSave').disabled=false; $('hdMsg').textContent='Có thay đổi chưa lưu.'; } };
  box.querySelectorAll('.hdpen').forEach(b=>b.onclick=ev=>{ ev.preventDefault(); ev.stopPropagation(); HD.ed[e]=b.dataset.id; keep(); });
  box.querySelectorAll('.hded').forEach(el=>{ const id=el.dataset.id, a0=HD.acts.find(x=>x.id===id)||{};
    el.querySelector('.hdeOk').onclick=()=>{ const t=el.querySelector('.hdeT').value.trim(), f=el.querySelector('.hdeF').value.trim(), C=hdCD(e);
      if((t&&t!==a0.t)||(f&&f!==a0.f)) C[id]={t:t&&t!==a0.t?t:'',f:f&&f!==a0.f?f:''}; else delete C[id]; cur.add(id); delete HD.ed[e]; keep(); dirty(); };
    const rs=el.querySelector('.hdeRs'); if(rs) rs.onclick=()=>{ delete hdCD(e)[id]; delete HD.ed[e]; keep(); dirty(); };
    el.querySelector('.hdeNo').onclick=()=>{ delete HD.ed[e]; keep(); }; });
  if(sv) sv.onclick=async()=>{ sv.disabled=true; $('hdMsg').textContent='Đang lưu…'; try{ await hdSavePick(e); delete HD.sel[e]; if(HD.dirty) delete HD.dirty[e]; toast('Đã lưu hành động'); (view==='ck'?renderCK():render()); }catch(x){ $('hdMsg').textContent=x.message; sv.disabled=false; } };
  box.querySelectorAll('.hdi input').forEach(i=>i.onchange=()=>{ i.checked?cur.add(i.value):cur.delete(i.value); i.closest('.hdi').classList.toggle('on',i.checked); cnt(); });
  box.querySelectorAll('.hdall').forEach(b=>b.onclick=()=>{ const L=hdLive().filter(a=>a.g===b.dataset.g), all=L.every(a=>cur.has(a.id)); L.forEach(a=>all?cur.delete(a.id):cur.add(a.id));
    b.closest('.hdg').querySelectorAll('.hdi input').forEach(i=>{ i.checked=cur.has(i.value); i.closest('.hdi').classList.toggle('on',i.checked); }); b.textContent=all?'Chọn cả nhóm':'Bỏ chọn nhóm'; cnt(); }); }
async function hdSavePick(e){ const cur=HD.sel[e]; if(!cur) return; const j=await window.kpiApi('hdPick',{month:ckDays().key,pgd:e,codes:[...cur],cus:hdCD(e)}); hdSet(j); }
function hdChosenHTML(p){ const ids=hdPicked(p); if(!ids.length) return '<p class="t-muted">Chưa chọn hành động chuẩn</p>';
  return '<ul class="hdul">'+HD.groups.map(g=>{ const L=HD.acts.filter(a=>a.g===g.id&&ids.includes(a.id)); return L.length?'<li><b>'+esc(g.n)+':</b> '+L.map(a=>esc(a.id+' '+hdA(p,a).s)).join('; ')+'</li>':''; }).join('')+'</ul>'; }
/* ----- màn Hành động chuẩn ----- */
function renderHD(){ const box=$('hdBox'); if(!box) return;
  if(!HD.groups){ box.innerHTML='<div class="panel"><p class="t-muted">Đang tải bộ hành động chuẩn…</p></div>'; hdLoad(); return; }
  const adm=isAdm(); if(!adm&&HD.tab==='ad') HD.tab='lb';
  let h='<div class="hdtabs">'+(adm?'<button type="button" data-t="ad" class="'+(HD.tab==='ad'?'on':'')+'">Theo dõi áp dụng</button>':'')+'<button type="button" data-t="lb" class="'+(HD.tab==='lb'?'on':'')+'">Thư viện hành động</button><button type="button" class="btn" id="hdRe">Tải lại</button></div>'+(HD.err?'<p class="ckerr">'+esc(HD.err)+'</p>':'');
  h+=HD.tab==='ad'?hdAdminHTML():hdLibHTML(adm);
  box.innerHTML=h;
  box.querySelectorAll('.hdtabs [data-t]').forEach(b=>b.onclick=()=>{ HD.tab=b.dataset.t; renderHD(); });
  $('hdRe').onclick=()=>{ HD.groups=null; HD.sel={}; renderHD(); };
  if(HD.tab==='ad') hdAdminWire(box); else hdLibWire(box,adm); }
function hdAdminHTML(){ if(!CK.rows) ckLoad();
  const rows=POINTS.map(p=>({p,weak:hdWeak(p),ch:hdPicked(p)}));
  const using=rows.filter(r=>r.ch.length).length, avg=rows.reduce((s,r)=>s+r.ch.length,0)/(rows.length||1);
  const miss=rows.filter(r=>hdStat('rfw',r.p)==='bad'&&!r.ch.some(id=>{ const a=HD.acts.find(x=>x.id===id); return a&&hdGrp(a.g).ks.includes('rfw'); })).length;
  const use={}; rows.forEach(r=>r.ch.forEach(id=>use[id]=(use[id]||0)+1)); const top=Object.entries(use).sort((a,b)=>b[1]-a[1])[0];
  const gu={}; rows.forEach(r=>r.ch.forEach(id=>{ const a=HD.acts.find(x=>x.id===id); if(a) gu[a.g]=(gu[a.g]||0)+1; }));
  let h='<div class="hdstats"><div><small>PGD đã chọn hành động</small><b>'+using+'/'+rows.length+'</b><span>tháng '+ckDays().mm+'</span></div><div><small>Số hành động TB mỗi PGD</small><b>'+nf1.format(avg)+'</b><span>đã chọn</span></div><div><small>%RFW báo động nhưng chưa chọn việc RFW, Thu nợ</small><b class="crit">'+miss+'</b><span>PGD cần nhắc</span></div><div><small>Hành động được chọn nhiều nhất</small><b>'+(top?esc(top[0]):'–')+'</b><span>'+(top?top[1]+' PGD':'')+'</span></div></div>';
  h+='<div class="panel"><div class="ph"><h2>Áp dụng theo PGD</h2><span class="t-muted" style="font-size:12.5px">Dùng khi họp tuần · PGD hụt nhiều chỉ tiêu xếp trước</span></div><div class="hdtb">'+
    rows.sort((a,b)=>b.weak.length-a.weak.length).map(r=>'<div class="hdtr"><div class="pn"><b>'+esc(short(r.p))+'</b></div><div class="hdw">'+(r.weak.map(k=>'<span class="pill '+(hdStat(k,r.p)==='bad'?'crit':'warn')+'">'+hdKN(k)+'</span>').join(' ')||'<span class="pill good">Đúng nhịp</span>')+'</div><div class="hdc">'+(r.ch.map(id=>'<span class="hdchip" title="'+esc((x=>x?hdA(r.p,x).t:'')(HD.acts.find(a=>a.id===id)))+'">'+esc(id)+'</span>').join('')||'<span class="t-muted">Chưa chọn</span>')+'</div><div><button type="button" class="btn" data-bb="'+esc(r.p)+'">Lập biên bản</button></div></div>').join('')+'</div></div>';
  h+='<div class="panel"><div class="ph"><h2>Nhóm hành động được dùng</h2></div><div class="hdgu">'+HD.groups.map(g=>'<div><span>'+esc(g.n)+'</span><b>'+(gu[g.id]||0)+' lượt</b></div>').join('')+'</div></div>';
  return h; }
function hdAdminWire(box){ box.querySelectorAll('[data-bb]').forEach(b=>b.onclick=()=>{ BB.pgd=b.dataset.bb; BB.mode='kpi'; show('bb'); }); }
const HD_FREQ=['Hằng ngày','Liên tục trong ngày','2 lần/tuần','3 ngày/lần','Hằng tuần','Đầu tháng','Hằng tháng','Mỗi hồ sơ','Khi phát sinh','Khi cần'];
function hdFormHTML(a){ const g=a?a.g:(HD.lk!=='all'?HD.lk:(HD.groups[0]||{}).id);
  return '<div class="hdform"><h3>'+(a?'Sửa hành động '+esc(a.id):'Thêm hành động mới')+'</h3><div class="hdfg"><label>Nhóm<select id="hfG">'+HD.groups.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===g?' selected':'')+'>'+esc(x.n)+'</option>').join('')+'<option value="__new">+ Nhóm mới…</option></select></label>'+
    '<label>Tần suất<select id="hfF">'+HD_FREQ.concat(a&&!HD_FREQ.includes(a.f)?[a.f]:[]).map(f=>'<option'+(a&&a.f===f?' selected':'')+'>'+esc(f)+'</option>').join('')+'</select></label>'+
    '<label class="hdnew" hidden>Tên nhóm mới<input id="hfGN" placeholder="VD: Hội thảo"></label><label class="hdnew" hidden>Hỗ trợ chỉ tiêu<span class="hdks">'+HDK.map(([k,n])=>'<label><input type="checkbox" value="'+k+'">'+n+'</label>').join('')+'</span></label></div>'+
    '<label class="hdfull">Nội dung hành động<textarea id="hfT" placeholder="Viết ngắn, bắt đầu bằng động từ, có số lượng hoặc tần suất">'+(a?esc(a.t):'')+'</textarea></label>'+
    '<label class="hdfull">Viết tắt khi in biên bản (không bắt buộc)<input id="hfS" value="'+(a&&a.s!==a.t?esc(a.s):'')+'" placeholder="VD: home DPD 1 theo ưu tiên"></label>'+
    '<div class="hdfb"><button type="button" class="btn primary" id="hfSave">'+(a?'Lưu thay đổi':'Thêm vào bộ chuẩn')+'</button><button type="button" class="btn" id="hfCancel">Huỷ</button><span class="t-muted" id="hfMsg">'+(a?'':'Mã tự đặt theo nhóm')+'</span></div></div>'; }
function hdLibHTML(adm){ const q=HD.q.toLowerCase(), L=adm?HD.acts:hdLive(), cnt=g=>L.filter(a=>!a.off&&(g==='all'||a.g===g)).length;
  let h='<div class="hdlib"><div class="hdside">'+[['all','Tất cả']].concat(HD.groups.map(g=>[g.id,g.n])).map(([k,n])=>'<button type="button" data-lk="'+esc(k)+'" class="'+(HD.lk===k?'on':'')+'"><span>'+esc(n)+'</span><em>'+cnt(k)+'</em></button>').join('')+'</div><div class="hdmain">';
  h+='<div class="hdbar"><input id="hdQ" placeholder="Tìm hành động… (vd: Zalo, home, live)" value="'+esc(HD.q)+'">'+(adm?'<button type="button" class="btn primary" id="hdAdd">+ Thêm hành động</button>':'')+'</div>';
  if(adm&&HD.edit==='new') h+=hdFormHTML(null);
  HD.groups.filter(g=>HD.lk==='all'||HD.lk===g.id).forEach(g=>{ const A=L.filter(a=>a.g===g.id&&(!q||(a.id+' '+a.t).toLowerCase().includes(q))); if(!A.length&&q) return;
    h+='<div class="panel hdgrp"><div class="ph"><h2>'+esc(g.n)+'</h2><span class="t-muted" style="font-size:12.5px">Hỗ trợ: '+g.ks.map(hdKN).join(', ')+'</span></div>'+(A.map(a=>adm&&HD.edit===a.id?hdFormHTML(a):
      '<div class="hdrow'+(a.off?' off':'')+'"><span class="hdid">'+esc(a.id)+'</span><div><b>'+esc(a.t)+'</b>'+(a.off?' <span class="pill crit">Đã ẩn</span>':'')+'</div><span class="t-muted">'+esc(a.f)+'</span>'+(adm?'<span class="hdops"><button type="button" data-ed="'+esc(a.id)+'">Sửa</button><button type="button" data-off="'+esc(a.id)+'">'+(a.off?'Hiện lại':'Ẩn')+'</button></span>':'')+'</div>').join('')||'<p class="t-muted">Chưa có hành động.</p>')+'</div>'; });
  return h+'</div></div>'; }
function hdLibWire(box,adm){ box.querySelectorAll('[data-lk]').forEach(b=>b.onclick=()=>{ HD.lk=b.dataset.lk; renderHD(); });
  const q=$('hdQ'); q.oninput=()=>{ HD.q=q.value; const p=q.selectionStart; renderHD(); const n=$('hdQ'); n.focus(); n.setSelectionRange(p,p); };
  if(!adm) return;
  $('hdAdd').onclick=()=>{ HD.edit='new'; renderHD(); const t=$('hfT'); if(t) t.focus(); };
  box.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>{ HD.edit=b.dataset.ed; renderHD(); });
  box.querySelectorAll('[data-off]').forEach(b=>b.onclick=async()=>{ b.disabled=true; try{ hdSet(await window.kpiApi('hdLib',{act:{id:b.dataset.off,toggle:1}})); toast('Đã cập nhật'); }catch(e){ toast(e.message); } renderHD(); });
  const fG=$('hfG'); if(!fG) return;
  fG.onchange=()=>box.querySelectorAll('.hdnew').forEach(x=>x.hidden=fG.value!=='__new');
  $('hfCancel').onclick=()=>{ HD.edit=null; renderHD(); };
  $('hfSave').onclick=async()=>{ const t=$('hfT').value.trim().replace(/\s+/g,' '), msg=$('hfMsg'); if(t.length<6){ msg.textContent='Nhập nội dung hành động.'; return; }
    const req={act:{id:HD.edit==='new'?'':HD.edit,g:fG.value,t,s:$('hfS').value.trim()||t,f:$('hfF').value}};
    if(fG.value==='__new'){ const n=$('hfGN').value.trim(), ks=[...box.querySelectorAll('.hdks input:checked')].map(x=>x.value); if(!n||!ks.length){ msg.textContent='Nhập tên nhóm mới và chọn ít nhất 1 chỉ tiêu.'; return; }
      req.grp={n,ks,p:n.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/gi,'d').split(/\s+/).map(w=>w[0]).join('')}; }
    $('hfSave').disabled=true; msg.textContent='Đang lưu…';
    try{ hdSet(await window.kpiApi('hdLib',req)); HD.edit=null; toast('Đã lưu bộ hành động'); renderHD(); }catch(e){ msg.textContent=e.message; $('hfSave').disabled=false; } }; }
/* ----- Biên bản: khung nhúng (bb-kpi.html, bb-lv.html) ----- */
const BB={mode:'kpi', pgd:null};
window.BBAPI={
  data(){ const d={}, ck={}; POINTS.forEach(p=>{ const o={}; HDK.forEach(([k])=>{ const v=kv(k,p)||{}; o[k]={mt:v.mt,th:v.th,db:v.db}; }); o.rfw.amt_th=cell('RFW',p,'RFW TH'); o.rfw.amt_mt=cell('RFW',p,'RFW MT'); d[p]=o;
      const r=ckRowOf(p); if(r) ck[p]={NET:num(r.NET),GNN:num(r.GNN),KHM:num(r.KHM),RFW:num(r.RFW),LyDoNET:r.LyDoNET,HanhDong:r.HanhDong,Ten:r.Ten}; });
    return {asof:META.asof||'', pgds:POINTS.slice(), d, ck, names:Object.fromEntries(HDK), me:(USER&&USER.name)||''}; },
  pgd(){ return BB.pgd||(sel>=0?POINTS[sel]:POINTS[0]); },
  ext(p){ const ids=hdPicked(p); return {groups:(HD.groups||[]).map(g=>({n:g.n,items:HD.acts.filter(a=>a.g===g.id&&ids.includes(a.id)).map(a=>({id:a.id,s:hdA(p,a).s}))})).filter(x=>x.items.length),note:''}; },
  list:p=>window.kpiApi('bbList',{pgd:p}),
  get:id=>window.kpiApi('bbList',{id}),
  save:bb=>window.kpiApi('bbSave',{bb}),
  toast:m=>toast(m)};
function renderBB(){ const box=$('bbBox'); if(!box) return; if(!isAdm()){ box.innerHTML='<div class="panel"><p class="t-muted">Chỉ admin dùng được mục này.</p></div>'; return; }
  if(!CK.rows){ ckLoad(); } if(!HD.groups){ hdLoad(); }
  if(!box.querySelector('iframe')||box.dataset.mode!==BB.mode){ box.dataset.mode=BB.mode;
    box.innerHTML='<div class="hdtabs"><button type="button" data-m="kpi" class="'+(BB.mode==='kpi'?'on':'')+'">Biên bản KPI</button><button type="button" data-m="lv" class="'+(BB.mode==='lv'?'on':'')+'">Lập biên bản làm việc</button></div><iframe class="bbf" title="Biên bản" src="'+(BB.mode==='kpi'?'bb-kpi.html':'bb-lv.html')+'?v=20261024bb"></iframe>';
    box.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{ BB.mode=b.dataset.m; renderBB(); }); }
  else { try{ const w=box.querySelector('iframe').contentWindow; if(w.openPgd&&BB.pgd) w.openPgd(BB.pgd); }catch(e){} } }

/* ---------- v13: Bộ KPI Q4/2026 (kế hoạch giao từ file BO KPI KV, số TH lấy trực tiếp từ dashboard) ---------- */
const Q4P={"kv":[["DPD0",136884.61,125288.61,130878.61,136884.61],["Tăng Net",16976,5380,5590,6006],["Giải ngân Net",53357.47,16968.79,17665.45,18723.23],["Khách hàng mới",982.6,313.2,322.2,347.2],["%RFW",0.0244,0.0246,0.0245,0.0242],["Doanh thu tổng",22526.61,7165.91,7506.86,7853.84],["Doanh thu vay",20333.23,6481.4,6772.2,7079.63],["Doanh thu bảo hiểm bán kèm",2066.87,646.27,692.26,728.34],["Doanh thu bảo hiểm tự nguyện",58.26,17.63,19.37,21.26],["Doanh thu bảo hiểm độc lập",17.93,5.41,6.05,6.47],["Doanh thu VAS",50.31,15.19,16.97,18.14],["Số lượng tài khoản MB",306,102,102,102],["Số lượng giao dịch nạp rút",836,256,272,308],["WO",-4523.58,-1502.06,-1507.95,-1513.56]],"pgd":{"GLI21001.849 Phạm Văn Đồng":{"TĂNG NET":[496,515,549],"GIẢI NGÂN NET":[1413.9,1502.13,1644.87],"KHM":[27,28,30],"%RFW":[0.026,0.026,0.026],"%Thu Trễ hạn":[0.147,0.147,0.147],"PHÍ BH TỰ NGUYỆN":[8.83,9.89,10.78],"PHÍ BH ĐỘC LẬP  chưa quy đổi":[2.8,3.2,4],"PHÍ BH QUY ĐỔI":[17.23,19.49,22.78],"SL GIAO DỊCH NẠP/RÚT":[28,31,34],"SL TÀI KHOẢN MB":[11,11,11]},"GLI21002.03 Quang Trung":{"TĂNG NET":[506,525,569],"GIẢI NGÂN NET":[1412.68,1502.13,1560.2],"KHM":[27,28,31],"%RFW":[0.0245,0.0245,0.0245],"%Thu Trễ hạn":[0.147,0.147,0.147],"PHÍ BH TỰ NGUYỆN":[7.43,9.89,10.74],"PHÍ BH ĐỘC LẬP  chưa quy đổi":[2.1,2.4,3],"PHÍ BH QUY ĐỔI":[13.73,17.09,19.74],"SL GIAO DỊCH NẠP/RÚT":[20,21,24],"SL TÀI KHOẢN MB":[8,8,8]},"GLI21004.247 Lê Duẩn":{"TĂNG NET":[525,544,578],"GIẢI NGÂN NET":[1832.3,1932.97,1978.99],"KHM":[30,31,33],"%RFW":[0.0231,0.0231,0.0231],"%Thu Trễ hạn":[0.147,0.147,0.147],"PHÍ BH TỰ NGUYỆN":[10.57,12.52,13.99],"PHÍ BH ĐỘC LẬP  chưa quy đổi":[2.8,3.2,4],"PHÍ BH QUY ĐỔI":[18.97,22.12,25.99],"SL GIAO DỊCH NẠP/RÚT":[28,31,34],"SL TÀI KHOẢN MB":[11,11,11]},"GLI22005.72 Trần Hưng Đạo":{"TĂNG NET":[379,388,422],"GIẢI NGÂN NET":[1348.17,1316.59,1253.6],"KHM":[22,21,23],"%RFW":[0.0292,0.0292,0.0292],"%Thu Trễ hạn":[0.147,0.147,0.147],"PHÍ BH TỰ NGUYỆN":[8.38,9.16,9.69],"PHÍ BH ĐỘC LẬP  chưa quy đổi":[2.1,2.4,3],"PHÍ BH QUY ĐỔI":[14.68,16.36,18.69],"SL GIAO DỊCH NẠP/RÚT":[20,21,24],"SL TÀI KHOẢN MB":[8,8,8]},"GLI22006.02 Hoàng Văn Thụ":{"TĂNG NET":[491,510,544],"GIẢI NGÂN NET":[1507.65,1657.98,1694.07],"KHM":[28,29,30],"%RFW":[0.026,0.026,0.026],"%Thu Trễ hạn":[0.147,0.147,0.147],"PHÍ BH TỰ NGUYỆN":[9.75,10.71,11.46],"PHÍ BH ĐỘC LẬP  chưa quy đổi":[2.1,2.4,3],"PHÍ BH QUY ĐỔI":[16.05,17.91,20.46],"SL GIAO DỊCH NẠP/RÚT":[20,21,24],"SL TÀI KHOẢN MB":[8,8,8]},"GLI22008.399 Trường Chinh":{"TĂNG NET":[467,486,520],"GIẢI NGÂN NET":[1427.05,1541.57,1586.5],"KHM":[28,31,33],"%RFW":[0.0252,0.0252,0.0252],"%Thu Trễ hạn":[0.147,0.147,0.147],"PHÍ BH TỰ NGUYỆN":[8.92,10.18,10.94],"PHÍ BH ĐỘC LẬP  chưa quy đổi":[2.1,2.4,3],"PHÍ BH QUY ĐỔI":[15.22,17.38,19.94],"SL GIAO DỊCH NẠP/RÚT":[20,21,24],"SL TÀI KHOẢN MB":[8,8,8]},"GLI22009.475 Nguyễn Huệ":{"TĂNG NET":[357,376,410],"GIẢI NGÂN NET":[1323.06,1278.33,1421.08],"KHM":[24,22,24],"%RFW":[0.0289,0.0289,0.0289],"%Thu Trễ hạn":[0.147,0.147,0.147],"PHÍ BH TỰ NGUYỆN":[7.83,8.54,9.4],"PHÍ BH ĐỘC LẬP  chưa quy đổi":[2.1,2.4,3],"PHÍ BH QUY ĐỔI":[14.13,15.74,18.4],"SL GIAO DỊCH NẠP/RÚT":[20,21,24],"SL TÀI KHOẢN MB":[8,8,8]},"GLI22011.98 Yên Đỗ":{"TĂNG NET":[489,508,542],"GIẢI NGÂN NET":[1440.19,1620.68,1682.82],"KHM":[29,31,33],"%RFW":[0.0252,0.0252,0.0252],"%Thu Trễ hạn":[0.147,0.147,0.147],"PHÍ BH TỰ NGUYỆN":[9.0,10.12,10.17],"PHÍ BH ĐỘC LẬP  chưa quy đổi":[2.1,2.4,3],"PHÍ BH QUY ĐỔI":[15.3,17.32,19.17],"SL GIAO DỊCH NẠP/RÚT":[20,21,24],"SL TÀI KHOẢN MB":[8,8,8]},"KTM21001.828 Hùng Vương":{"TĂNG NET":[345,364,398],"GIẢI NGÂN NET":[1226.6,1148.14,1283.67],"KHM":[22,21,23],"%RFW":[0.0272,0.0272,0.0272],"%Thu Trễ hạn":[0.147,0.147,0.147],"PHÍ BH TỰ NGUYỆN":[7.71,8.26,9.34],"PHÍ BH ĐỘC LẬP  chưa quy đổi":[2.1,2.4,3],"PHÍ BH QUY ĐỔI":[14.01,15.46,18.34],"SL GIAO DỊCH NẠP/RÚT":[20,21,24],"SL TÀI KHOẢN MB":[8,8,8]},"KTM21002.271 Trần Phú":{"TĂNG NET":[497,516,548],"GIẢI NGÂN NET":[1485.79,1545.93,1743.54],"KHM":[30,32,35],"%RFW":[0.0253,0.0253,0.0253],"%Thu Trễ hạn":[0.147,0.147,0.147],"PHÍ BH TỰ NGUYỆN":[8.35,9.22,10.41],"PHÍ BH ĐỘC LẬP  chưa quy đổi":[2.1,2.4,3],"PHÍ BH QUY ĐỔI":[14.65,16.42,19.41],"SL GIAO DỊCH NẠP/RÚT":[20,21,24],"SL TÀI KHOẢN MB":[8,8,8]},"KTM21003.632 Nguyễn Huệ":{"TĂNG NET":[491,502,536],"GIẢI NGÂN NET":[1527.53,1567.51,1753.52],"KHM":[28,29,31],"%RFW":[0.0285,0.0285,0.0285],"%Thu Trễ hạn":[0.147,0.147,0.147],"PHÍ BH TỰ NGUYỆN":[9.02,10.29,11.27],"PHÍ BH ĐỘC LẬP  chưa quy đổi":[2.1,2.4,3],"PHÍ BH QUY ĐỔI":[15.32,17.49,20.27],"SL GIAO DỊCH NẠP/RÚT":[20,21,24],"SL TÀI KHOẢN MB":[8,8,8]},"KTM21004.214 Hùng Vương":{"TĂNG NET":[337,356,390],"GIẢI NGÂN NET":[1026.1,1052.99,1123.02],"KHM":[18,19,21],"%RFW":[0.0254,0.0254,0.0254],"%Thu Trễ hạn":[0.147,0.147,0.147],"PHÍ BH TỰ NGUYỆN":[6.81,7.26,8.26],"PHÍ BH ĐỘC LẬP  chưa quy đổi":[2.1,2.4,3],"PHÍ BH QUY ĐỔI":[13.11,14.46,17.26],"SL GIAO DỊCH NẠP/RÚT":[20,21,24],"SL TÀI KHOẢN MB":[8,8,8]}}};

const Q4G=[['TĂNG NET','Tăng Net','net','amt'],['GIẢI NGÂN NET','GN NET','gnn','amt'],['KHM','KH mới','khm','cnt'],['%RFW','%RFW','rfw','pct',1],['%Thu Trễ hạn','%Thu trễ hạn',null,'pct'],['PHÍ BH TỰ NGUYỆN','BH tự nguyện','bhtn','dec'],['PHÍ BH ĐỘC LẬP  chưa quy đổi','BH độc lập','bhdl','dec'],['PHÍ BH QUY ĐỔI','BH quy đổi','bhqd','dec'],['SL GIAO DỊCH NẠP/RÚT','GD nạp/rút MB','mbnr','cnt'],['SL TÀI KHOẢN MB','TK MB','mbtk','cnt']];
const Q4K={'DPD0':['dpd0','amt','Dư nợ',0,1],'Tăng Net':['net','amt','Tăng trưởng'],'Giải ngân Net':['gnn','amt','Tăng trưởng'],'Khách hàng mới':['khm','cnt','Tăng trưởng'],'%RFW':['rfw','pct','Chất lượng',1],'WO':[null,'amt','Chất lượng'],'Doanh thu tổng':['dt','amt','Doanh thu'],'Doanh thu vay':['dtv','amt','Doanh thu'],'Doanh thu bảo hiểm bán kèm':['bhbk','amt','Doanh thu'],'Doanh thu bảo hiểm tự nguyện':['bhtn','dec','Doanh thu'],'Doanh thu bảo hiểm độc lập':['bhdl','dec','Doanh thu'],'Doanh thu VAS':[null,'dec','Doanh thu'],'Số lượng tài khoản MB':['mbtk','cnt','MBBank'],'Số lượng giao dịch nạp rút':['mbnr','cnt','MBBank']};
let q4Tab=null, q4G=0;
const q4D=()=>{ const m=String(META.asof||'').split('/').map(Number); return m.length===3&&m[2]?{d:m[0],m:m[1],y:m[2]}:null; };
const q4Mi=()=>{ const D=q4D(); if(!D||D.y!==2026) return D&&D.y>2026?3:-1; return D.m>=10?D.m-10:-1; };   // 0..2 đang chạy, 3 = quý đã qua
const q4Dim=i=>new Date(2026,10+i,0).getDate();
function q4Time(t){ const D=q4D(), c=q4Mi(); if(!D||c<0) return null;
  if(t===3){ let e=0; for(let i=0;i<3;i++) e+=i<c?q4Dim(i):i===c?D.d:0; return {pace:e/92,left:92-e}; }
  if(t<c) return {pace:1,left:0}; if(t>c) return null; return {pace:D.d/q4Dim(t),left:q4Dim(t)-D.d}; }
const q4F=(u,v)=>v==null||isNaN(v)?'–':u==='pct'?pct2(v):u==='dec'?(Math.abs(v)<100?nf1.format(v):fmt(v)):fmt(v);
const q4Fs=(u,v)=>u==='dec'&&Math.abs(v)<1?nf2.format(v):u==='amt'?(Math.abs(v)>=1000?nf2.format(v/1000)+' tỷ':fmt(v)+' tr'):q4F(u,v);
const q4Agg=(u,a,last)=>u==='pct'||last?a[2]:a.reduce((s,x)=>s+x,0);
const q4Ym=s=>{ s=String(s); const m=s.match(/(\d{4})-(\d{1,2})/); if(m) return m[1]+'-'+m[2].padStart(2,'0'); const d=new Date(s); return isNaN(d)?s:d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); };
function q4Hist(k,n,i){ const ym='2026-'+(10+i); const r=HIST.find(x=>x[1]===k&&String(x[3]).trim()===n&&q4Ym(x[0])===ym); if(r&&r[6]!==''&&r[6]!=null) return Number(r[6]); const d=htMonthEnd(k,n,ym); return d?d.th:null; }
function q4Th1(k,n,i){ const c=q4Mi(); if(!k||!KM[k]) return null; if(i===c){ try{ return kv(k,n).th; }catch(e){ return null; } } return i<c?q4Hist(k,n,i):null; }
/* số thực hiện theo tab: tháng → số tháng đó (đang chạy lấy trực tiếp, đã qua lấy số đã chốt); Cả Q4 → lũy kế (tỷ lệ/dư nợ lấy số mới nhất) */
function q4Act(k,n,t,u,last){ const c=q4Mi(); if(!k||!KM[k]||c<0) return null;
  if(t<3){ const v=q4Th1(k,n,t); return v==null?null:{th:v,miss:[]}; }
  const ms=[0,1,2].filter(i=>i<=Math.min(c,2)), vals=ms.map(i=>q4Th1(k,n,i)), miss=ms.filter((i,j)=>vals[j]==null);
  if(u==='pct'||last){ const v=vals.filter(x=>x!=null); return v.length?{th:v[v.length-1],miss:[]}:null; }
  if(vals.every(x=>x==null)) return null; return {th:vals.reduce((s,x)=>s+(x||0),0),miss}; }
/* Bù thiếu: tháng đã chốt mà thiếu KH thì dồn phần thiếu sang các tháng sau; tháng vượt KH KHÔNG trừ (đã thưởng riêng) */
const q4Add=(k,u,low,last)=>!!k&&!low&&!last&&u!=='pct';
function q4Carry(k,n,t,arr,u,low,last){ if(!q4Add(k,u,low,last)) return 0; const c=q4Mi(); let s=0, ms=[];
  for(let i=0;i<Math.min(t,c,3);i++){ const h=q4Hist(k,n,i); if(h!=null&&arr[i]>h){ s+=arr[i]-h; ms.push(i); } } return s; }
function q4Gap(k,n,t,arr,u,low,last,A){ if(!A) return null; const c=q4Mi();
  if(t<3){ const cr=q4Carry(k,n,t,arr,u,low,last); return {plan:arr[t]+cr, cr, rem:arr[t]+cr-A.th}; }
  if(!q4Add(k,u,low,last)) return {plan:q4Agg(u,arr,last), cr:0, rem:null};
  let rem=q4Carry(k,n,3,arr,u,low,last); for(let i=Math.max(0,c);i<3;i++){ if(i===c){ const v=q4Th1(k,n,i); rem+=Math.max(0,arr[i]-(v||0)); } else rem+=arr[i]; }
  return {plan:q4Agg(u,arr), cr:0, rem}; }
/* %RFW: càng THẤP càng tốt — TH ≤ KH là đạt; cao hơn KH là chưa đạt */
const q4Pt=v=>nf2.format(Math.abs(v)*100);
const q4LowPill=(th,mt)=>th<=mt?'Đạt':'+'+q4Pt(th-mt)+' điểm';
const q4LowTxt=(th,mt)=>th<=mt?'<span class="q4ok">✓ Thấp hơn KH '+q4Pt(mt-th)+' điểm %</span>':'Cao hơn KH <b>'+q4Pt(th-mt)+' điểm %</b> · cần giảm về ≤ <b>'+pct2(mt)+'</b>';
function q4Cls(th,mt,low,last,pace){ if(th==null||mt==null) return ''; if(low) return th<=mt?'good':th<=mt*1.2?'warn':'crit';
  if(mt>0&&th<0) return 'crit'; const p=last?1:(pace==null?1:pace), r=mt?th/mt:0; return r>=p?'good':r>=p*.9?'warn':'crit'; }
function q4Need(G,u,low,last,T){ if(low||last||!G||G.rem==null||!T) return null; const g=G.rem; if(g<=0) return {done:1};
  return {g, d:T.left>0?g/T.left:null}; }
const q4NeedTxt=(N,u)=>!N?'':N.done?'<span class="q4ok">✓ Đã đạt KH</span>':'Thiếu <b>'+q4Fs(u,N.g)+'</b>'+(N.d!=null?' · cần <b>'+q4Fs(u,N.d)+'/ngày</b>':' · hết thời gian');
function q4Card(name,arr,q,u,k,low,last,e){ const t=q4Tab, plan=t===3?q:arr[t], mx=Math.max(...arr.map(Math.abs))||1, c0=q4Mi(), T=q4Time(t);
  const bars='<div class="q4b">'+arr.map((v,i)=>{ const a=k&&i<=c0?q4Th1(k,e,i):null; const cl=a==null?'':q4Cls(a,v,low,last,i===c0?(q4Time(i)||{}).pace:1);
    return '<i class="'+(t===3||i===t?'on':'')+'" style="height:'+Math.max(8,Math.abs(v)/mx*100)+'%" title="T'+(10+i)+': KH '+q4F(u,v)+(a!=null?' · TH '+q4F(u,a):'')+'">'+(cl?'<s class="'+cl+'"></s>':'')+'</i>'; }).join('')+'</div>';
  let live=''; const A=q4Act(k,e,t,u,last);
  const Gp=q4Gap(k,e,t,arr,u,low,last,A), ep=Gp&&t<3?Gp.plan:plan;
  if(A&&T){ const c=q4Cls(A.th,ep,low,last,T.pace), r=ep?A.th/ep:0;
    live='<div class="q4l"><span>'+(t===3&&!last&&u!=='pct'?'Lũy kế':'TH')+' <b>'+q4F(u,A.th)+'</b></span><span class="pill '+c+'">'+(low?q4LowPill(A.th,plan):Math.round(r*100)+'%')+'</span></div>'+(Gp&&Gp.cr>0?'<div class="q4cr">KH cần đạt <b>'+q4F(u,ep)+'</b> <small>(gốc '+q4F(u,plan)+' + bù '+q4F(u,Gp.cr)+')</small></div>':'')+
      (low?'':'<div class="q4p"><i class="'+c+'" style="width:'+Math.max(0,Math.min(100,r*100))+'%"></i>'+(!last&&T.pace<1?'<u style="left:'+T.pace*100+'%"></u>':'')+'</div>')+
      '<div class="q4need">'+(low?q4LowTxt(A.th,plan):q4NeedTxt(q4Need(Gp,u,low,last,T),u))+(A.miss&&A.miss.length?'<em>Thiếu số chốt T'+A.miss.map(i=>10+i).join(', T')+'</em>':'')+'</div>'; }
  return '<div class="q4c"><div class="q4n">'+esc(name)+'</div><div class="q4v">'+q4F(u,plan)+'</div>'+bars+live+'</div>'; }
function q4Heat(){ const c=q4Mi(), t=q4Tab, T=q4Time(t); if(c<0||!T) return '';
  const G=Q4G.filter(g=>g[2]&&KM[g[2]]), rows=POINTS.filter(n=>Q4P.pgd[n]); if(!rows.length) return '';
  const cells=n=>G.map(g=>{ const a=Q4P.pgd[n][g[0]], A=q4Act(g[2],n,t,g[3]); if(!A) return '<td class="q4hm na">–</td>'; const Gp=q4Gap(g[2],n,t,a,g[3],g[4],0,A), plan=t===3?q4Agg(g[3],a):Gp.plan;
    const cl=q4Cls(A.th,plan,g[4],0,T.pace), txt=g[4]?pct2(A.th):Math.round(plan?A.th/plan*100:0)+'%';
    return '<td class="q4hm '+cl+'" title="'+esc(g[1])+': TH '+q4F(g[3],A.th)+' / KH '+q4F(g[3],plan)+'">'+txt+'</td>'; }).join('');
  const score=n=>G.reduce((s,g)=>{ const a=Q4P.pgd[n][g[0]], A=q4Act(g[2],n,t,g[3]), Gp=q4Gap(g[2],n,t,a,g[3],g[4],0,A), plan=t===3?q4Agg(g[3],a):Gp&&Gp.plan; return s+(A&&q4Cls(A.th,plan,g[4],0,T.pace)==='crit'?1:0); },0);
  const R=rows.map(n=>[n,score(n)]).sort((a,b)=>b[1]-a[1]);
  return '<div class="panel"><div class="ph"><h2>Bản đồ nhiệt · '+(t===3?'Cả Q4 (lũy kế)':'T'+(10+t))+'</h2><span class="q4lg"><i class="good"></i>Đúng nhịp <i class="warn"></i>Hơi chậm <i class="crit"></i>Chậm</span></div>'+
    '<p class="t-muted q4s">% hoàn thành KH'+(T.pace<1?' so với tiến độ thời gian '+Math.round(T.pace*100)+'%':'')+'. RFW hiện số thực tế (càng thấp càng tốt). PGD nhiều ô đỏ nhất xếp trên cùng.</p>'+
    '<div class="tablebox"><table class="q4heat"><thead><tr><th>PGD</th>'+G.map(g=>'<th>'+esc(g[1])+'</th>').join('')+'<th>Ô đỏ</th></tr></thead><tbody>'+
    R.map(([n,s])=>'<tr class="click'+(POINTS.indexOf(n)===sel?' sel':'')+'" data-i="'+POINTS.indexOf(n)+'"><td>'+esc(short(n))+'</td>'+cells(n)+'<td class="num"><b>'+(s||'')+'</b></td></tr>').join('')+'</tbody></table></div></div>'; }
function renderQ4(){ const box=$('q4Box'); if(!box) return; const cur=q4Mi(); if(q4Tab==null) q4Tab=cur>=0&&cur<3?cur:3;
  const e=ent(), isKV=sel<0, P=Q4P.pgd[e], T=q4Time(q4Tab);
  const tabs='<div class="q4t">'+['T10','T11','T12','Cả Q4'].map((x,i)=>'<button type="button" data-t="'+i+'" class="'+(i===q4Tab?'on':'')+'">'+x+(i===cur?' <small>đang chạy</small>':'')+'</button>').join('')+'</div>';
  let cards='';
  if(isKV){ const grp={}; Q4P.kv.forEach(r=>{ const m=Q4K[r[0]]||[null,'amt','Khác']; (grp[m[2]]=grp[m[2]]||[]).push(q4Card(r[0],r.slice(2),r[1],m[1],m[0],m[3],m[4],REGION)); });
    const main=[...(grp['Dư nợ']||[]),...(grp['Tăng trưởng']||[]),...(grp['Chất lượng']||[]).slice(0,1)], rest=[...(grp['Doanh thu']||[]),...(grp['MBBank']||[]),...(grp['Chất lượng']||[]).slice(1)];
    cards='<h3 class="q4h">Chỉ tiêu chính</h3><div class="q4g q4g5">'+main.join('')+'</div><h3 class="q4h">Doanh thu · Bảo hiểm · MBBank · WO</h3><div class="q4g q4g5">'+rest.join('')+'</div>'; }
  else if(P) cards='<div class="q4g q4g5">'+Q4G.map(g=>q4Card(g[1],P[g[0]],q4Agg(g[3],P[g[0]]),g[3],g[2],g[4],0,e)).join('')+'</div>';
  else cards='<p class="t-muted">PGD này chưa có trong bộ KPI Q4.</p>';
  const closed=[0,1,2].filter(i=>i<Math.min(cur,3)), unc=closed.filter(i=>!HIST.some(x=>x[1]==='net'&&q4Ym(x[0])==='2026-'+(10+i))&&!htMonthEnd('net',REGION,'2026-'+(10+i)));
  const warn=unc.length?'<div class="q4warn">⚠️ Chưa chốt số T'+unc.map(i=>10+i).join(', T')+' nên lũy kế Q4 đang thiếu tháng đó.'+(isAdm()?' Từ nay số mỗi ngày được tự lưu, tháng sau không cần bấm Chốt tháng.':'')+'</div>':'';
  const G=Q4G[q4G], rows=POINTS.filter(n=>Q4P.pgd[n]);
  const sel2='<select id="q4Sel">'+Q4G.map((g,i)=>'<option value="'+i+'"'+(i===q4G?' selected':'')+'>'+g[1]+'</option>').join('')+'</select>';
  const tot=[0,1,2].map(i=>Object.values(Q4P.pgd).reduce((s,p)=>s+p[G[0]][i],0)/(G[3]==='pct'?Object.keys(Q4P.pgd).length:1));
  const showLive=!!(T&&G[2]&&KM[G[2]]), tl=q4Tab===3?(G[3]==='pct'?'TH mới nhất':'Lũy kế Q4'):'TH T'+(10+q4Tab);
  const head='<thead><tr><th>PGD</th><th>T10</th><th>T11</th><th>T12</th><th class="gl">'+(G[3]==='pct'?'Mốc T12':'Cả Q4')+'</th>'+(showLive?'<th class="gl">'+tl+'</th><th>Tiến độ</th>'+(G[4]?'':'<th>Cần/ngày</th>'):'')+'</tr></thead>';
  const row=(n,a,i)=>{ const A=showLive?q4Act(G[2],n,q4Tab,G[3]):null, Gp=q4Gap(G[2],n,q4Tab,a,G[3],G[4],0,A), plan=q4Tab===3?q4Agg(G[3],a):(Gp?Gp.plan:a[q4Tab]), c=A?q4Cls(A.th,plan,G[4],0,T.pace):'', r=A&&plan?A.th/plan:0, N=q4Need(Gp,G[3],G[4],0,T);
    return '<tr class="'+(i!=null?'click':'reg')+(i===sel?' sel':'')+'"'+(i!=null?' data-i="'+i+'"':'')+'><td>'+esc(i!=null?short(n):'Toàn khu vực')+'</td>'+a.map((v,j)=>'<td class="num'+(j===q4Tab||q4Tab===3?' q4cur':'')+'">'+q4F(G[3],v)+'</td>').join('')+'<td class="num gl"><b>'+q4F(G[3],q4Agg(G[3],a))+'</b></td>'+
      (showLive?'<td class="num gl">'+(A?q4F(G[3],A.th):'–')+(Gp&&Gp.cr>0?'<br><small class="q4crs" title="KH gốc + bù thiếu tháng trước">KH bù '+q4F(G[3],Gp.plan)+'</small>':'')+'</td><td>'+(A?(G[4]?'<span class="pill '+c+'">'+q4LowPill(A.th,plan)+'</span>':'<div class="q4p sm"><i class="'+c+'" style="width:'+Math.max(0,Math.min(100,r*100))+'%"></i>'+(T.pace<1?'<u style="left:'+T.pace*100+'%"></u>':'')+'</div><small>'+Math.round(r*100)+'%</small>'):'')+'</td>'+
        (G[4]?'':'<td class="num">'+(!N?'–':N.done?'<span class="q4ok">✓ Đạt</span>':N.d!=null?q4Fs(G[3],N.d):'–')+'</td>'):'')+'</tr>'; };
  const body=(isPgdUser()?'':row(REGION,tot,null))+rows.map(n=>row(n,Q4P.pgd[n][G[0]],POINTS.indexOf(n))).join('');
  const sub=T?(q4Tab===3?'Lũy kế Q4 = số đã chốt các tháng trước + số tháng đang chạy (ngày '+esc(META.asof||'')+'). Đã qua '+Math.round(T.pace*100)+'% thời gian quý, còn '+T.left+' ngày.':'Số TH lấy từ dashboard ngày '+esc(META.asof||'')+'. Vạch đứng = tiến độ thời gian '+Math.round(T.pace*100)+'%, còn '+T.left+' ngày.'):(cur>=0&&q4Tab>cur?'Tháng chưa tới, chỉ có kế hoạch.':'Chưa có số thực hiện.');
  box.innerHTML=warn+'<div class="panel"><div class="ph"><h2>'+(isKV?'Bộ KPI Q4/2026 · Khu vực':'Bộ KPI Q4/2026 · '+esc(short(e)))+'</h2>'+tabs+'</div>'+
    '<p class="t-muted q4s">Kế hoạch giao theo file BO KPI KV Q4/2026 (đơn vị triệu đồng). '+sub+' Cột nhỏ là KH 3 tháng, chấm màu = kết quả tháng đó. Tháng đã chốt còn thiếu thì phần thiếu dồn sang KH các tháng sau; phần vượt không trừ.</p>'+cards+'</div>'+
    (isPgdUser()?'':q4Heat())+
    '<div class="panel"><div class="ph"><h2>KH Q4 theo PGD</h2>'+sel2+'</div><div class="tablebox"><table id="q4Tbl">'+head+'<tbody>'+body+'</tbody></table></div></div>';
  box.querySelectorAll('.q4t button').forEach(b=>b.onclick=()=>{ q4Tab=+b.dataset.t; renderQ4(); });
  $('q4Sel').onchange=ev=>{ q4G=+ev.target.value; renderQ4(); };
  box.querySelectorAll('tr.click').forEach(tr=>tr.addEventListener('click',()=>select(+tr.dataset.i)));
}

/* ---------- v14: Tự lưu số mỗi ngày + Họp tuần ---------- */
const HT={rows:null, loading:false, err:'', wk:null, open:null, saved:''};
const DAYK=['net','gnn','khm','rfw'];
let DAY={};                                    // DAY[n][k] = [{d:'2026-10-26', th, mt}] tăng dần theo ngày
const htIso=s=>{ const m=String(s||'').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m?m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):''; };
const htD=s=>{ const p=s.split('-').map(Number); return new Date(p[0],p[1]-1,p[2]); };
const htFmt=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const htDM=s=>{ const p=s.split('-'); return +p[2]+'/'+(+p[1]); };
function htSet(rows){ HT.rows=rows||[]; DAY={};
  HT.rows.forEach(r=>{ const d=String(r[0]).slice(0,10), k=r[1], n=String(r[2]).trim(); if(r[3]===''||r[3]==null) return;
    ((DAY[n]=DAY[n]||{})[k]=DAY[n][k]||[]).push({d,th:+r[3],mt:r[4]===''||r[4]==null?null:+r[4]}); });
  Object.values(DAY).forEach(o=>Object.values(o).forEach(a=>a.sort((x,y)=>x.d<y.d?-1:1))); }
async function htLoad(force){ if(HT.loading||(!force&&HT.rows)||!window.kpiApi) return; HT.loading=true; HT.err='';
  const D=htIso(META.asof); let from=''; if(D){ const d=htD(D); d.setDate(1); d.setMonth(d.getMonth()-1); from=htFmt(d); }
  try{ const j=await window.kpiApi('dayGet',{from}); htSet(j.rows); }catch(e){ HT.err=e.message; HT.rows=HT.rows||[]; }
  HT.loading=false; if(view==='ht'||view==='q4'||view==='tt') render(); }
/* Tự lưu: admin / khu vực mở dashboard là số của ngày dữ liệu được lưu (mỗi ngày 1 lần, lưu lại thì ghi đè) */
async function htAutoSave(){ if(!USER||USER.role==='pgd'||!window.kpiApi) return; const d=htIso(META.asof); if(!d) return;
  let done=''; try{ done=localStorage.getItem('kpi55-day')||''; }catch(e){} if(done===d+'|'+(META.fetched||'')) { HT.saved=d; return; }
  const rows=[]; [REGION,...POINTS].forEach(n=>KB.forEach(x=>{ const v=kv(x.k,n); if(v.th==null&&v.mt==null) return; rows.push([x.k,n,v.th,v.mt]); })); [REGION,...POINTS].forEach(n=>{ const t=cell('RFW',n,'RFW TH'), m=cell('RFW',n,'RFW MT'); if(t!=null||m!=null) rows.push(['rfwt',n,t,m]); });
  try{ await window.kpiApi('daySave',{date:d,rows}); HT.saved=d; try{ localStorage.setItem('kpi55-day',d+'|'+(META.fetched||'')); }catch(e){} htLoad(true); }catch(e){ HT.err='Chưa tự lưu được số ngày: '+e.message; } }
/* số cuối tháng từ lịch sử ngày (thay cho bấm Chốt tháng) */
function htMonthEnd(k,n,ym){ const a=((DAY[n]||{})[k]||[]).filter(x=>x.d.slice(0,7)===ym); return a.length?a[a.length-1]:null; }
/* tăng thêm theo ngày: số lũy kế tháng → chênh lệch giữa 2 ngày có số (sang tháng mới tính lại từ 0) */
function htInc(n,k){ const a=(DAY[n]||{})[k]||[]; return a.map((x,i)=>{ const p=a[i-1], dd=+x.d.slice(8,10);
    // cùng tháng: lấy chênh lệch; sang tháng mới (ngày trước đó thuộc tháng trước, cách ≤3 ngày) hoặc ngày đầu tháng: số lũy kế = số tăng; chưa có ngày trước để so: không tính (null)
    const v=p&&p.d.slice(0,7)===x.d.slice(0,7)?x.th-p.th:(dd===1||(p&&(htD(x.d)-htD(p.d))/864e5<=3)?x.th:null);
    return {d:x.d, v, th:x.th, mt:x.mt}; }); }
/* v22: tuần KHÔNG chéo tháng – cắt tại Chủ nhật và cuối tháng; đoạn đầu/cuối tháng < 4 ngày gộp vào tuần kề bên (vd 1/11–8/11) */
function htMonthWeeks(y,m){ const dim=new Date(y,m+1,0).getDate(), cut=[]; let a=1;
  for(let d=1;d<=dim;d++){ const wd=new Date(y,m,d).getDay(); if(wd===0||d===dim){ cut.push([a,d]); a=d+1; } }
  if(cut.length>1&&cut[0][1]-cut[0][0]+1<4){ cut[1][0]=cut[0][0]; cut.shift(); }
  const L=cut.length; if(L>1&&cut[L-1][1]-cut[L-1][0]+1<4){ cut[L-2][1]=cut[L-1][1]; cut.pop(); }
  return cut.map(([a,b])=>({s:htFmt(new Date(y,m,a)),pe:htFmt(new Date(y,m,b))})); }
function htWeeks(){ const D=htIso(META.asof); if(!D) return []; const end=htD(D), w=[];
  for(let k=0;k<3&&w.length<6;k++){ const mm=new Date(end.getFullYear(),end.getMonth()-k,1);
    htMonthWeeks(mm.getFullYear(),mm.getMonth()).reverse().forEach(x=>{ if(x.s<=D&&w.length<6) w.push({s:x.s,pe:x.pe,e:x.pe>D?D:x.pe,full:x.pe<=D}); }); }
  return w; }
function htWk(n,k,w){ const L=htInc(n,k).filter(x=>x.d>=w.s&&x.d<=w.e&&(k==='rfw'||k==='thu'||x.v!=null)); if(!L.length) return null;
  if(k==='rfw'||k==='thu'){ const a=(DAY[n]||{})[k]||[], last=a.filter(x=>x.d<=w.e).pop(), prev=a.filter(x=>x.d<w.s).pop(); return {v:last?last.th:null, d:last&&prev?last.th-prev.th:null, mt:last?last.mt:null, days:L}; }
  return {v:L.reduce((s,x)=>s+x.v,0), days:L, last:L[L.length-1]}; }
/* MT tuần (cách 2 – cần đạt để kịp tháng): với mỗi đoạn của tuần nằm trong 1 tháng
   MT = (MT tháng + phần thiếu tháng trước trong quý − TH lũy kế đến hết ngày trước tuần) ÷ số ngày còn lại của tháng × số ngày của đoạn
   Làm dư thì MT tuần KHÔNG giảm: tối thiểu bằng MT tháng chia đều theo ngày */
function htCarry(k,n,ym){ if(typeof Q4P==='undefined') return 0; const t=+ym.slice(5,7)-10; if(ym.slice(0,4)!=='2026'||t<1||t>2) return 0;
  const g=Q4G.find(x=>x[2]===k); if(!g) return 0;
  const one=p=>{ const arr=(Q4P.pgd[p]||{})[g[0]]; if(!arr) return 0; let s=0; for(let i=0;i<t;i++){ const h=q4Hist(k,p,i); if(h!=null&&arr[i]>h) s+=arr[i]-h; } return s; };
  return n===REGION?Object.keys(Q4P.pgd).reduce((s,p)=>s+one(p),0):one(n); }
function htMT(n,k,w){ const a=(DAY[n]||{})[k]||[]; let mt=0, ok=false, approx=false; const segs={};
  for(let d=htD(w.s);d<=htD(w.e);d.setDate(d.getDate()+1)){ const ym=htFmt(d).slice(0,7); (segs[ym]=segs[ym]||[]).push(htFmt(d)); }
  const fullE=htD(w.pe||w.e);
  Object.entries(segs).forEach(([ym,ds])=>{ const d0=htD(ds[0]), dim=new Date(d0.getFullYear(),d0.getMonth()+1,0).getDate();
    const inM=a.filter(x=>x.d.slice(0,7)===ym), mtM=(inM.length?inM[inM.length-1].mt:null); if(mtM==null) return; ok=true;
    const M=mtM+htCarry(k,n,ym), before=inM.filter(x=>x.d<ds[0]).pop();
    let th0; if(d0.getDate()===1) th0=0; else if(before) th0=before.th; else { th0=null; approx=true; }
    const left=dim-d0.getDate()+1, segLen=Math.min(left,Math.round((Math.min(fullE,new Date(d0.getFullYear(),d0.getMonth(),dim))-d0)/864e5)+1);
    const base=M*segLen/dim; mt+=th0==null?base:Math.max(base,(M-th0)/left*segLen); });   // làm dư không giảm: không thấp hơn MT chia đều
  return ok?{mt,approx}:null; }
function htPct(n,k,w){ const a=htWk(n,k,w), m=htMT(n,k,w); if(!a||!m) return null; const D=htIso(META.asof);
  const pe=w.pe||w.e, run=pe>D, len=Math.round((htD(pe)-htD(w.s))/864e5)+1;   // tuần đang chạy: so với nhịp ngày đã qua
  const el=run?Math.round((htD(w.e)-htD(w.s))/864e5)+1:len, exp=m.mt*el/len;
  return {th:a.v, mt:m.mt, exp, r:exp>0?a.v/exp:(a.v>=0?1:0), run, approx:m.approx}; }
const htCls=r=>r==null?'':r>=1?'good':r>=.9?'warn':'crit';
const htS=v=>v==null?'–':(v>0?'+':v<0?'−':'')+q4Fs('amt',Math.abs(v));
const htSc=v=>v==null?'–':(v>0?'+':v<0?'−':'')+nf0.format(Math.abs(Math.round(v)));
const htPp=v=>v==null?'–':(v>0?'+':v<0?'−':'')+nf2.format(Math.abs(v)*100);
function htVs(a,b,cnt){ if(a==null||b==null) return ''; const d=a-b; const c=d>=0?'up':'dn';
  return '<span class="htvs '+c+'">'+(d>=0?'▲ ':'▼ ')+(cnt?nf0.format(Math.abs(Math.round(d))):q4Fs('amt',Math.abs(d)))+' so tuần trước</span>'; }
function htBars(days,w,neg){ const all=[]; for(let d=htD(w.s);d<=htD(w.e);d.setDate(d.getDate()+1)) all.push(htFmt(d));
  const m={}; days.forEach(x=>m[x.d]=x.v); const vals=all.map(d=>m[d]), mx=Math.max(1,...vals.filter(v=>v!=null).map(Math.abs)), hasNeg=vals.some(v=>v<0);
  return '<div class="htbars'+(hasNeg?' neg':'')+'">'+all.map((d,i)=>{ const v=vals[i], h=v==null?0:Math.abs(v)/mx*(hasNeg?50:100);
    return '<i title="'+htDM(d)+': '+(v==null?'chưa có số':(neg?htSc(v):htS(v)))+'"><b class="'+(v==null?'na':v<0?'dn':'up')+'" style="height:'+Math.max(v==null?0:3,h)+'%"></b><s>'+'T2T3T4T5T6T7CN'.match(/T\d|CN/g)[i]+'</s></i>'; }).join('')+'</div>'; }
function htTile(n,k,w,pw,label){ const a=htWk(n,k,w), b=htWk(n,k,pw);
  if(k==='rfw') return '<div class="httile"><small>'+label+' cuối tuần</small><b class="'+(a&&a.mt!=null&&a.v>a.mt?'crit':'')+'">'+(a?pct2(a.v):'–')+'</b><span class="htvs '+(a&&a.d>0?'dn':'up')+'">'+(a&&a.d!=null?(a.d>0?'▲ ':'▼ ')+nf2.format(Math.abs(a.d)*100)+' điểm trong tuần':'')+'</span><span class="t-muted">Trần '+(a&&a.mt!=null?pct2(a.mt):'–')+' · càng thấp càng tốt</span></div>';
  const cnt=k==='khm', P=htPct(n,k,w), c=P?htCls(P.r):'';
  const mtl=P?'<div class="htmt"><span>MT tuần'+(P.approx?' ≈':'')+' <b>'+(cnt?nf0.format(Math.round(P.mt)):q4Fs('amt',P.mt))+'</b></span><span class="pill '+c+'">'+Math.round(P.r*100)+'%'+(P.run?' nhịp':'')+'</span></div><div class="q4p"><i class="'+c+'" style="width:'+Math.max(0,Math.min(100,P.mt?P.th/P.mt*100:0))+'%"></i>'+(P.run?'<u style="left:'+Math.min(100,P.exp/P.mt*100)+'%"></u>':'')+'</div>':'';
  return '<div class="httile"><small>'+label+' trong tuần</small><b class="'+(a&&a.v<0?'crit':'')+'">'+(a?(cnt?htSc(a.v):htS(a.v)):'–')+'</b>'+mtl+htVs(a&&a.v,b&&b.v,cnt)+(a?htBars(a.days,w,cnt):'')+'</div>'; }
function htFlags(n,w,pw){ const f=[], net=htWk(n,'net',w), r=htWk(n,'rfw',w);
  if(net&&net.v<0) f.push(['crit','NET tuần âm']);
  [['net','NET'],['gnn','GN'],['khm','KHM']].forEach(([k,l])=>{ const P=htPct(n,k,w); if(!P||(k==='net'&&net&&net.v<0)) return; const c=htCls(P.r); if(c!=='good') f.push([c,l+' đạt '+Math.round(P.r*100)+'% MT tuần']); });
  if(r&&r.d!=null&&r.d>0.002) f.push(['crit','RFW tăng '+nf2.format(r.d*100)+' điểm']); else if(r&&r.mt!=null&&r.v>r.mt) f.push(['warn','RFW trên trần']);
  if(!hdPicked(n).length) f.push(['na','Chưa chọn hành động']);
  return f; }
function htCk(n){ const r=(CK.rows||[]).find(x=>String(x.PGD).trim()===n); return !r?'<span class="pill ckw">Chưa nộp</span>':r.Duyet==='ok'?'<span class="pill good">Đã duyệt</span>':r.Duyet==='back'?'<span class="pill crit">Trả lại</span>':'<span class="pill warn">Chờ duyệt</span>'; }
function htCopy(w,pw){ const K=REGION, net=htWk(K,'net',w), gn=htWk(K,'gnn',w), r=htWk(K,'rfw',w), pn=htWk(K,'net',pw);
  const L=['📅 REVIEW KQKD TUẦN KV5.5 · '+htDM(w.s)+'–'+htDM(w.e),
    'KV: NET '+htS(net&&net.v)+((P=>P?' ('+Math.round(P.r*100)+'% MT tuần)':'')(htPct(K,'net',w)))+' · GN '+htS(gn&&gn.v)+((P=>P?' ('+Math.round(P.r*100)+'%)':'')(htPct(K,'gnn',w)))+' · RFW '+(r?pct2(r.v)+' ('+htPp(r.d)+')':'–'),''];
  const R=POINTS.map(n=>[n,htFlags(n,w,pw).filter(f=>f[0]!=='na')]).filter(x=>x[1].length).sort((a,b)=>b[1].length-a[1].length);
  const Hn=htHonor(w,pw); if(Hn.length){ L.push('🏆 Vinh danh tuần: '+Hn.slice(0,5).map(x=>short(x.n).replace(/^[A-Z]+ /,'')+' ('+x.ok.length+'/5'+(x.streak>=2?' · 🔥'+x.streak+' tuần':'')+')').join(', ')); }
  const Fx=htFix(w); if(Fx.length) L.push('⚠️ Khắc phục '+(w.full?'tuần tới':'trong tuần')+': '+Fx.slice(0,6).map(x=>short(x.n).replace(/^[A-Z]+ /,'')+(x.next?' cần '+q4Fs('amt',x.next.v):'')).join('; '));
  L.push('');
  if(R.length){ L.push('Cần trao đổi:'); R.slice(0,6).forEach(([n,f],i)=>L.push((i+1)+'. '+short(n)+': '+f.map(x=>x[1]).join(', '))); } else L.push('✅ Tất cả PGD đúng nhịp');
  return L.join('\n'); }
function renderHT(){ const box=$('htBox'); if(!box) return; if(!CK.rows) ckLoad(); if(!HD.groups) hdLoad();
  if(HT.rows==null){ box.innerHTML='<div class="panel"><p class="t-muted">Đang tải số theo ngày…</p></div>'; htLoad(); return; }
  const W=htWeeks(); if(!W.length){ box.innerHTML='<div class="panel"><p class="t-muted">Chưa xác định được ngày dữ liệu.</p></div>'; return; }
  const hasD=x=>!!x&&HT.rows.some(r=>{ const d=String(r[0]).slice(0,10); return d>=x.s&&d<=x.e; }); if(HT.wk==null||HT.wk>=W.length) HT.wk=W[0].full?0:(hasD(W[1])?1:0);
  const w=W[HT.wk], pw=W[HT.wk+1]||W[HT.wk], e=ent(), nDays=new Set(HT.rows.map(r=>String(r[0]).slice(0,10))).size;
  const chips='<div class="q4t htw">'+W.slice(0,4).map((x,i)=>'<button type="button" data-w="'+i+'" class="'+(i===HT.wk?'on':'')+'">'+htDM(x.s)+'–'+htDM(x.e)+(x.full?'':' <small>đang chạy</small>')+'</button>').join('')+'</div>';
  const save='<span class="htsave">'+(HT.saved?'✓ Đã tự lưu số ngày '+htDM(HT.saved):USER&&USER.role==='pgd'?'':'Đang tự lưu số ngày…')+' · đã có '+nDays+' ngày</span>';
  const tiles='<div class="httiles">'+[['net','Tăng NET'],['gnn','GN NET'],['khm','KH mới'],['rfw','%RFW']].map(x=>htTile(e,x[0],w,pw,x[1])).join('')+'</div>';
  if(isPgdUser()){ if(HT.honor==null) htHonorLoad(); const me=myPgd()||e, t2='<div class="httiles">'+[['net','Tăng NET'],['gnn','GN NET'],['khm','KH mới'],['rfw','%RFW']].map(x=>htTile(me,x[0],w,pw,x[1])).join('')+'</div>';
    box.innerHTML=htTPView(w,pw,chips,t2,me); box.querySelectorAll('.htw button').forEach(b=>b.onclick=()=>{ HT.wk=+b.dataset.w; renderHT(); });
    const tp=$('tpPick'); if(tp) tp.onclick=()=>show('ck'); return; }
  const rows=POINTS.map(n=>({n,f:htFlags(n,w,pw),net:htWk(n,'net',w),pn:htWk(n,'net',pw),gn:htWk(n,'gnn',w),pg:htWk(n,'gnn',pw),kh:htWk(n,'khm',w),r:htWk(n,'rfw',w)}))
    .sort((a,b)=>b.f.filter(x=>x[0]==='crit').length-a.f.filter(x=>x[0]==='crit').length||b.f.length-a.f.length||((htPct(a.n,'net',w)||{}).r||0)-((htPct(b.n,'net',w)||{}).r||0));
  const dv=(a,b,cnt,P)=>a==null?'–':'<b title="'+(b!=null?'Tuần trước '+(cnt?htSc(b):htS(b)):'')+'">'+(cnt?htSc(a):htS(a))+'</b>'+(P?'<small class="htm '+htCls(P.r)+'">MT '+(cnt?nf0.format(Math.round(P.mt)):q4Fs('amt',P.mt))+' · '+Math.round(P.r*100)+'%</small>':'');
  const tb='<table class="httb"><thead><tr><th>PGD · cần trao đổi</th><th>Tăng NET tuần</th><th>GN NET tuần</th><th>KH mới</th><th>%RFW</th><th>Hành động</th><th>Cam kết</th></tr></thead><tbody>'+
    rows.map(r=>{ const op=HT.open===r.n, ids=hdPicked(r.n);
      let h='<tr class="click'+(op?' open':'')+'" data-n="'+esc(r.n)+'"><td class="htpg"><b>'+esc(short(r.n))+'</b><div>'+(!r.net&&!r.gn?'<span class="pill na">Chưa có số tuần này</span>':r.f.filter(x=>x[0]!=='na').map(x=>'<span class="pill '+x[0]+'">'+esc(x[1])+'</span>').join(' ')||'<span class="pill good">Đúng nhịp</span>')+'</div></td><td class="num">'+dv(r.net&&r.net.v,r.pn&&r.pn.v,0,htPct(r.n,'net',w))+'</td><td class="num">'+dv(r.gn&&r.gn.v,r.pg&&r.pg.v,0,htPct(r.n,'gnn',w))+'</td><td class="num">'+dv(r.kh&&r.kh.v,null,1,htPct(r.n,'khm',w))+'</td>'+
        '<td class="num"><b class="'+(r.r&&r.r.mt!=null&&r.r.v>r.r.mt?'crit':'')+'">'+(r.r?pct2(r.r.v):'–')+'</b>'+(r.r&&r.r.d!=null?'<small class="'+(r.r.d>0?'dn':'up')+'">'+htPp(r.r.d)+'</small>':'')+'</td>'+
        '<td>'+(ids.length?'<span class="htn">'+ids.length+'</span> '+ids.slice(0,4).map(id=>'<span class="hdchip">'+esc(id)+'</span>').join('')+(ids.length>4?'…':''):'<span class="pill na">Chưa chọn</span>')+'</td><td>'+htCk(r.n)+'</td></tr>';
      if(op){ const W2={s:pw.s,e:w.e}, d2=htInc(r.n,'net').filter(x=>x.d>=W2.s&&x.d<=W2.e);
        h+='<tr class="htdet"><td colspan="7"><div class="htdg"><div><h4>Tăng NET từng ngày · 2 tuần</h4>'+htBars2(d2,pw,w)+'</div><div><h4>Hành động đang làm</h4>'+hdChosenHTML(r.n)+'</div><div class="htact">'+(isAdm()?'<button type="button" class="btn primary" data-bb="'+esc(r.n)+'">Lập biên bản KPI</button>':'')+'<button type="button" class="btn" data-hs="'+esc(r.n)+'">Xem hồ sơ PGD</button>'+(isAdm()?'<small class="t-muted">Biên bản tự kiểm việc đã giao lần trước, việc chưa xong tự chuyển sang.</small>':'')+'</div></div></td></tr>'; }
      return h; }).join('')+'</tbody></table>';
  box.innerHTML='<div class="panel"><div class="ph"><h2>Review KQKD tuần · '+(sel<0?'Khu vực':esc(short(e)))+'</h2>'+chips+'</div><p class="t-muted q4s">Số tăng thêm trong tuần. Tuần không chéo tháng: cắt tại Chủ nhật và cuối tháng, đầu/cuối tháng dưới 4 ngày thì gộp vào tuần kề bên. MT tuần = phần còn thiếu của tháng (cộng phần thiếu tháng trước) chia đều cho số ngày còn lại; tuần trước làm thiếu thì MT tuần này tăng, làm dư thì không giảm (tối thiểu bằng MT tháng chia đều). '+save+'</p>'+(HT.err?'<p class="ckerr">'+esc(HT.err)+'</p>':'')+tiles+'</div>'+htHonorHTML(w,pw)+
    '<div class="panel"><div class="ph"><h2>'+(isPgdUser()?'PGD của bạn':POINTS.length+' PGD · xếp theo mức cần trao đổi')+'</h2>'+(isPgdUser()?'':'<button type="button" class="btn" id="htCopy">Sao chép tóm tắt tuần</button>')+'</div><p class="t-muted q4s">Bấm 1 dòng để xem NET từng ngày, hành động đang làm và lập biên bản ngay trong buổi họp.</p><div class="tablebox">'+tb+'</div></div>';
  box.querySelectorAll('.htw button').forEach(b=>b.onclick=()=>{ HT.wk=+b.dataset.w; renderHT(); });
  box.querySelectorAll('.httb tr.click').forEach(tr=>tr.onclick=()=>{ HT.open=HT.open===tr.dataset.n?null:tr.dataset.n; renderHT(); });
  box.querySelectorAll('[data-bb]').forEach(b=>b.onclick=ev=>{ ev.stopPropagation(); BB.pgd=b.dataset.bb; BB.mode='kpi'; show('bb'); });
  box.querySelectorAll('[data-hs]').forEach(b=>b.onclick=ev=>{ ev.stopPropagation(); const i=POINTS.indexOf(b.dataset.hs); if(i>=0){ sel=i; $('pick').value=String(i); } show('hs'); });
  setTimeout(()=>htHonorSave(W),300);
  const cp=$('htCopy'); if(cp) cp.onclick=()=>{ const t=htCopy(w,pw); (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('Đã sao chép tóm tắt tuần')).catch(()=>{ window.prompt('Sao chép:',t); }); };
}
function htBars2(days,pw,w){ const all=[]; for(let d=htD(pw.s);d<=htD(w.e);d.setDate(d.getDate()+1)) all.push(htFmt(d));
  const m={}; days.forEach(x=>m[x.d]=x.v); const vals=all.map(d=>m[d]), mx=Math.max(1,...vals.filter(v=>v!=null).map(Math.abs)), hasNeg=vals.some(v=>v<0);
  return '<div class="htbars big'+(hasNeg?' neg':'')+'">'+all.map((d,i)=>{ const v=vals[i], h=v==null?0:Math.abs(v)/mx*(hasNeg?50:100);
    return '<i class="'+(d<w.s?'old':'')+'" title="'+htDM(d)+': '+(v==null?'chưa có số':htS(v))+'"><b class="'+(v==null?'na':v<0?'dn':'up')+'" style="height:'+Math.max(v==null?0:3,h)+'%"></b><s>'+htDM(d)+'</s></i>'; }).join('')+'</div><div class="hthint"><span class="old"></span>Tuần trước <span></span>Tuần này</div>'; }

/* ---------- v15: Vinh danh – cam kết tháng & đúng tiến độ tuần ----------
   Quy tắc (đã chốt):
   1) Huy chương chỉ tính chỉ tiêu có cam kết ≥ MT (RFW: ≤ trần). Cam kết dưới MT mà đạt: ghi nhận, không huy chương.
      Cam kết vượt MT ≥5% và đạt: nhãn "Dám cam kết".
   2) 🥇 / 🏆 bắt buộc đạt Tăng NET; điểm trọng số NET 40 · GN 25 · RFW 20 · KHM 15.
   3) Chỉ vinh danh từ 2 chỉ tiêu có huy chương trở lên; thêm "Tiến bộ nhất" theo Tăng NET 7 ngày gần nhất.
   4) Vinh danh tuần chỉ bật khi đủ 2 tuần số, và phải đúng tiến độ 2 tuần liên tiếp. */
const VD={tab:'cur', prev:{}, loading:false, err:''};
const VDK=[['NET','net','Tăng NET',0,35],['GNN','gnn','GN NET',0,20],['KHM','khm','KH mới',0,15],['RFW','rfw','%RFW',1,15],['TLT','thu','TLT',0,15]];
const vdPrevKey=()=>{ const D=ckDays(); const y=+D.key.slice(0,4), m=+D.key.slice(4); const pm=m===1?12:m-1, py=m===1?y-1:y; return ''+py+String(pm).padStart(2,'0'); };
const vdFmt=(k,v)=>k==='rfw'||k==='thu'?pct2(v):k==='khm'?nf0.format(Math.round(v))+' KH':q4Fs('amt',v);
const vdName=k=>(VDK.find(x=>x[1]===k)||[])[2]||k;
const vdSn=p=>short(p).replace(/^[A-Z]+ /,'');
function vdVal(k,p,mk){ const cur=mk===ckDays().key, ym=mk.slice(0,4)+'-'+mk.slice(4);
  if(cur){ try{ const v=kv(k,p); return {th:v.th,mt:v.mt,d:htIso(META.asof)}; }catch(e){ return null; } }
  const h=HIST.find(x=>x[1]===k&&String(x[3]).trim()===p&&q4Ym(x[0])===ym); if(h&&h[6]!==''&&h[6]!=null) return {th:+h[6],mt:h[5]===''?null:+h[5],d:ym+'-31'};
  const d=htMonthEnd(k,p,ym); return d?{th:d.th,mt:d.mt,d:d.d}:null; }
function vdEval(rows, mk){ let asof='';
  const L=(rows||[]).filter(r=>POINTS.includes(String(r.PGD).trim())).map(r=>{ const p=String(r.PGD).trim(), med=[], low=[], bold=[], near=[]; let pts=0;
    VDK.forEach(([f,k,lab,lw,wt])=>{ const c=r[f]===''||r[f]==null?null:num(r[f]), V=vdVal(k,p,mk); if(c==null||!V||V.th==null) return; if(V.d&&V.d>asof) asof=V.d;
      const hit=lw?V.th<=c:V.th>=c, amb=V.mt==null?true:(lw?c<=V.mt+1e-9:c>=V.mt-1e-9);
      if(hit){ if(amb){ med.push(k); pts+=wt; if(V.mt!=null&&(lw?c<V.mt*.95:k==='thu'?c>=V.mt+0.02:c>V.mt*1.05)) bold.push(k); } else low.push(k); }
      else { const g=lw?V.th-c:c-V.th; if(amb&&(lw?V.th<=c*1.15:k==='thu'?c-V.th<=0.02:c>0&&V.th>=c*.93)) near.push([k,g]); } });
    const n=med.length, net=med.includes('net'), tier=n>=5?5:n>=3&&net?3:n>=2?2:n;
    return {p, ten:r.Ten||'', med, low, bold, near, pts, tier}; }).sort((a,b)=>b.tier-a.tier||b.pts-a.pts);
  return {L, asof}; }
function vdImprove(){ const P=POINTS.map(p=>{ const a=htInc(p,'net').filter(x=>x.v!=null).slice(-7); return {p, v:a.reduce((s,x)=>s+x.v,0), n:a.length}; }).filter(x=>x.n).sort((a,b)=>b.v-a.v); return P[0]&&P[0].v>0?P[0]:null; }
const VDT=[[5,'🏆','Giữ trọn 5/5 cam kết','vd4'],[3,'🥇','Đạt từ 3/5 · có Tăng NET','vd3'],[2,'🥈','Đạt 2 chỉ tiêu','vd2']];
function vdCard(x){ return '<div class="vdcard"><div class="vdwho">'+tpImg(x.p)+'<b>'+esc(short(x.p))+'</b></div><small>'+esc(x.ten)+' · '+x.pts+' điểm</small><div>'+x.med.map(k=>'<span class="vdchip">✓ '+vdName(k)+(x.bold.includes(k)?' 💪':'')+'</span>').join('')+'</div></div>'; }
function vdBoardHTML(R, mk, final){ const L=R.L, tot=L.length, me=isPgdUser();
  const cnt=VDK.map(([f,k,lab])=>[lab,L.filter(x=>x.med.includes(k)).length]).sort((a,b)=>b[1]-a[1]);
  const tiers=VDT.map(([n,ic,lab,cls])=>{ const T=L.filter(x=>x.tier===n); if(!T.length) return '';
    return '<div class="vdtier '+cls+'"><div class="vdth"><span>'+ic+'</span><b>'+lab+'</b><small>'+T.length+' PGD</small></div><div class="vdrow">'+T.map(vdCard).join('')+'</div></div>'; }).join('');
  const bold=L.filter(x=>x.bold.length&&x.tier<2), imp=final?null:vdImprove(), rest=L.filter(x=>x.tier<2&&(x.med.length||x.low.length));
  const near=L.flatMap(x=>x.near.map(n=>[x,n])).sort((a,b)=>a[1][1]-b[1][1]);
  const side=(bold.length||imp?'<div class="vdsp">'+(imp?'<div class="vdcard vdimp"><b>🚀 Tiến bộ nhất · '+esc(short(imp.p))+'</b><small>Tăng NET '+htS(imp.v)+' trong '+imp.n+' ngày gần nhất</small></div>':'')+
      bold.map(x=>'<div class="vdcard vdbold"><b>💪 Dám cam kết · '+esc(short(x.p))+'</b><small>'+x.bold.map(vdName).join(', ')+' cam kết vượt MT và đã đạt</small></div>').join('')+'</div>':'');
  return (me?'':'<div class="vdsum"><div class="vdtop"><small>Chỉ tiêu có nhiều PGD đạt huy chương nhất</small><b>'+(cnt[0]&&cnt[0][1]?esc(cnt[0][0])+' · '+cnt[0][1]+'/'+tot+' PGD':'Chưa có')+'</b><div class="vdbars">'+cnt.map(([lab,n])=>'<div><span>'+lab+'</span><i><s style="width:'+(tot?n/tot*100:0)+'%"></s></i><b>'+n+'/'+tot+'</b></div>').join('')+'</div></div>'+
      (near.length?'<div class="vdnear"><small>🔥 Sắp chạm cam kết'+(final?'':' – cố thêm chút nữa')+'</small>'+near.slice(0,5).map(([x,n])=>'<div><b>'+esc(short(x.p))+'</b> '+vdName(n[0])+' còn '+((n[0]==='rfw'||n[0]==='thu')?nf2.format(n[1]*100)+' điểm':vdFmt(n[0],n[1]))+'</div>').join('')+'</div>':'')+'</div>')+
    (tiers||'<p class="t-muted vdnone">Chưa PGD nào đủ điều kiện huy chương'+(final?'':' tính đến hôm nay')+'.</p>')+side+
    (rest.length?'<p class="vdrest"><b>Ghi nhận:</b> '+rest.map(x=>esc(vdSn(x.p))+' ('+x.med.concat(x.low).map(vdName).join(', ')+(x.low.length?' · cam kết dưới MT':'')+')').join('; ')+'</p>':''); }
function vdCopy(R, mk, final){ const L=R.L, mm=+mk.slice(4), d=R.asof?htDM(R.asof):(META.asof||'');
  const out=['🏆 VINH DANH CAM KẾT T'+mm+(final?' · KẾT QUẢ THÁNG':' · TẠM TÍNH đến '+d)];
  VDT.forEach(([n,ic])=>L.filter(x=>x.tier===n).forEach(x=>out.push(ic+' '+vdSn(x.p)+(x.ten?' – '+x.ten:'')+': '+x.med.map(k=>vdName(k)+(x.bold.includes(k)?' 💪':'')).join(', '))));
  if(!L.some(x=>x.tier>=2)) out.push('Chưa PGD nào đủ điều kiện huy chương');
  L.filter(x=>x.bold.length&&x.tier<2).forEach(x=>out.push('💪 Dám cam kết: '+vdSn(x.p)+' – '+x.bold.map(vdName).join(', ')));
  const imp=final?null:vdImprove(); if(imp) out.push('🚀 Tiến bộ nhất: '+vdSn(imp.p)+' – Tăng NET '+htS(imp.v)+' / '+imp.n+' ngày');
  const near=L.flatMap(x=>x.near.map(n=>[x,n])).sort((a,b)=>a[1][1]-b[1][1]).slice(0,3);
  if(near.length&&!final) out.push('🔥 Sắp chạm: '+near.map(([x,n])=>vdSn(x.p)+' '+vdName(n[0])+' còn '+((n[0]==='rfw'||n[0]==='thu')?nf2.format(n[1]*100)+' điểm':vdFmt(n[0],n[1]))).join('; '));
  return out.join('\n'); }
function vdPanel(){ const D=ckDays(), pk=vdPrevKey(), isPrev=VD.tab==='prev';
  const mk=isPrev?pk:D.key, rows=isPrev?VD.prev[pk]:CK.rows;
  const tabs='<div class="q4t vdt"><button type="button" data-t="cur" class="'+(isPrev?'':'on')+'">Tháng này · T'+D.mm+' <small>tạm tính</small></button><button type="button" data-t="prev" class="'+(isPrev?'on':'')+'">Tháng trước · T'+(+pk.slice(4))+'</button></div>';
  let body, final=false;
  if(isPrev&&rows==null){ body='<p class="t-muted">'+(VD.err?esc(VD.err):'Đang tải cam kết tháng trước…')+'</p>'; vdLoadPrev(pk); }
  else { const R=vdEval(rows,mk); const ym=mk.slice(0,4)+'-'+mk.slice(4), dim=new Date(+mk.slice(0,4),+mk.slice(4),0).getDate();
    final=isPrev&&R.asof>=ym+'-'+String(dim).padStart(2,'0'); body=R.L.length?vdBoardHTML(R,mk,final):'<p class="t-muted">Chưa có cam kết.</p>'; VD.last={R,mk,final}; }
  const mine=isPgdUser(), d=VD.last&&VD.last.R.asof?htDM(VD.last.R.asof):'';
  const note=isPrev?(final?'Kết quả cả tháng.':'⚠️ Chưa có số ngày cuối tháng – đang dùng số đến '+d+', chốt lại khi đủ số.'):'Tạm tính theo số đến '+esc(META.asof||'')+'; vinh danh chính thức khi hết tháng.';
  return '<div class="panel vdp"><div class="ph"><h2>🏆 Vinh danh '+(mine?'cam kết của bạn':'Trưởng PGD giữ cam kết')+'</h2>'+tabs+'</div><p class="t-muted q4s">'+note+' Tính 5 chỉ tiêu: Tăng NET, GN NET, KH mới, %RFW, TLT. Huy chương chỉ tính chỉ tiêu có cam kết ≥ MT (RFW ≤ trần); 🥇/🏆 phải đạt Tăng NET; 💪 = cam kết vượt MT và đã đạt.</p>'+body+
    (!mine&&VD.last&&VD.last.R.L.length?'<div class="vdact"><button type="button" class="btn" id="vdCopy">Sao chép tin vinh danh</button></div>':'')+'</div>'; }
async function vdLoadPrev(pk){ if(VD.loading||!window.kpiApi) return; VD.loading=true; VD.err='';
  try{ const j=await window.kpiApi('ckGet',{month:pk}); VD.prev[pk]=j.rows||[]; }catch(e){ VD.err=e.message; }
  VD.loading=false; if(view==='ck') renderCK(); }
function vdWire(){ document.querySelectorAll('.vdt button').forEach(b=>b.onclick=()=>{ VD.tab=b.dataset.t; renderCK(); });
  const c=$('vdCopy'); if(c) c.onclick=()=>{ const t=vdCopy(VD.last.R,VD.last.mk,VD.last.final); (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('Đã sao chép tin vinh danh')).catch(()=>window.prompt('Sao chép:',t)); }; }
/* Họp tuần (v15b): vinh danh NGAY mỗi tuần + chuỗi tuần liên tiếp; PGD chưa đạt có ngay MT tuần tới & việc khắc phục */
const HTK=[['net','Tăng NET'],['gnn','GN NET'],['khm','KH mới']];
function htOnTrack(n,w){ const ok=[]; let est=false;
  HTK.forEach(([k,l])=>{ const P=htPct(n,k,w); if(!P) return; if(P.approx) est=true; if(P.r>=1) ok.push(l); });
  const r=htWk(n,'rfw',w); if(r&&r.mt!=null&&r.v<=r.mt&&!(r.d>0.002)) ok.push('%RFW');
  const t=htWk(n,'thu',w); if(t&&t.mt!=null&&t.v>=t.mt&&!(t.d<-0.002)) ok.push('TLT'); return {ok,est}; }
const htQual=o=>o.ok.includes('Tăng NET')&&o.ok.length>=2;
function htStreak(n,W,i){ let s=0; for(let j=i;j<W.length;j++){ const o=htOnTrack(n,W[j]); if(o.est||!htQual(o)) break; s++; } return s; }
function htHonor(w,pw){ const W=htWeeks(), i=W.findIndex(x=>x.s===w.s);
  return POINTS.map(n=>{ const o=htOnTrack(n,w); return {n,ok:o.ok,est:o.est,streak:htQual(o)&&!o.est?htStreak(n,W,i):0}; })
    .filter(x=>htQual(x)).sort((a,b)=>b.ok.length-a.ok.length||b.streak-a.streak); }
function htNextWeek(w){ const n=htD(w.pe||w.e); n.setDate(n.getDate()+1); const x=htMonthWeeks(n.getFullYear(),n.getMonth()).find(z=>z.s<=htFmt(n)&&z.pe>=htFmt(n)); return {s:x.s,e:x.pe,pe:x.pe,full:true}; }
/* PGD cần khắc phục: Tăng NET chưa đạt MT tuần (hoặc âm) / RFW tăng → MT tuần tới (đã gồm phần thiếu) + gợi ý hành động */
function htFix(w){ const run=!w.full, nx=htNextWeek(w);
  return POINTS.map(n=>{ const P=htPct(n,'net',w), net=htWk(n,'net',w), r=htWk(n,'rfw',w), why=[];
    if(net&&net.v<0) why.push('NET tuần âm '+htS(net.v)); else if(P&&P.r<1) why.push('Tăng NET đạt '+Math.round(P.r*100)+'% MT tuần');
    const G=htPct(n,'gnn',w); if(G&&G.r<.9) why.push('GN NET '+Math.round(G.r*100)+'%');
    if(r&&r.d!=null&&r.d>0.002) why.push('RFW tăng '+nf2.format(r.d*100)+' điểm');
    const tl=htWk(n,'thu',w); if(tl&&tl.d!=null&&tl.d<-0.002) why.push('TLT giảm '+nf2.format(-tl.d*100)+' điểm');
    if(!why.length) return null;
    let next=null; if(run){ if(P){ const dl=Math.max(0,Math.round((htD(htFmt(new Date(htD(w.s).getTime()+6*864e5)))-htD(w.e))/864e5)); next={lab:'Cần thêm trong '+dl+' ngày còn lại', v:Math.max(0,P.mt-P.th)}; } }
    else { const M=htMT(n,'net',nx); if(M) next={lab:'MT Tăng NET tuần '+htDM(nx.s)+'–'+htDM(nx.e), v:M.mt}; }
    const ks=[]; if(why.some(x=>/NET/.test(x)&&!/GN/.test(x))) ks.push('net'); if(why.some(x=>/GN/.test(x))) ks.push('gnn'); if(why.some(x=>/RFW/.test(x))) ks.push('rfw');
    const have=new Set(hdPicked(n)), sug=[]; ks.forEach(k=>(HD.groups?hdSuggest(k):[]).forEach(a=>{ if(!have.has(a.id)&&!sug.find(x=>x.id===a.id)&&sug.length<3) sug.push(a); }));
    return {n,why,next,sug,crit:why.some(x=>/âm|RFW/.test(x))}; }).filter(Boolean).sort((a,b)=>(b.crit?1:0)-(a.crit?1:0)||b.why.length-a.why.length); }
function htHonorHTML(w,pw){ const H=htHonor(w,pw), F=htFix(w), anyEst=POINTS.some(n=>htOnTrack(n,w).est);
  const tier=n=>n>=5?['🏆','vd4']:n>=3?['🥇','vd3']:['🥈','vd2'];
  const hon='<div class="panel vdp"><div class="ph"><h2>🏆 Vinh danh tuần '+htDM(w.s)+'–'+htDM(w.e)+(w.full?'':' · đang chạy')+'</h2></div><p class="t-muted q4s">Đạt ≥100% MT tuần Tăng NET (bắt buộc) và thêm ít nhất 1 chỉ tiêu (GN NET, KH mới, %RFW trong trần không tăng, hoặc TLT ≥ MT không giảm). 🔥 = số tuần liên tiếp giữ được.'+(anyEst?' <b>Tuần này MT là ước tính</b> (chưa có số đầu tuần) nên chưa tính chuỗi.':'')+'</p>'+
    (H.length?'<div class="vdrow">'+H.map(x=>{ const t=tier(x.ok.length); return '<div class="vdcard '+t[1]+'"><b>'+t[0]+' '+esc(short(x.n))+'</b><small>'+x.ok.length+'/5 chỉ tiêu'+(x.streak>=2?' · <span class="vdstreak">🔥 '+x.streak+' tuần liên tiếp</span>':'')+'</small><div>'+x.ok.map(k=>'<span class="vdchip">✓ '+esc(k)+'</span>').join('')+'</div></div>'; }).join('')+'</div>':'<p class="t-muted">Chưa PGD nào đạt điều kiện vinh danh tuần này.</p>')+'</div>';
  const fix=F.length?'<div class="panel vdp htfix"><div class="ph"><h2>⚠️ Khắc phục '+(w.full?'ngay tuần tới':'trong tuần')+' · '+F.length+' PGD</h2></div><p class="t-muted q4s">'+(w.full?'MT tuần tới đã gồm phần còn thiếu của tháng, chia đều cho số ngày còn lại.':'Số còn phải làm để đạt MT tuần này.')+' Gợi ý là hành động chuẩn PGD chưa chọn, đúng chỉ tiêu đang hụt.</p><div class="vdrow fx">'+
    F.map(x=>'<div class="vdcard fx'+(x.crit?' crit':'')+'"><b>'+esc(short(x.n))+'</b><div>'+x.why.map(t=>'<span class="pill '+(/âm|RFW/.test(t)?'crit':'warn')+'">'+esc(t)+'</span>').join('')+'</div>'+
      (x.next?'<div class="fxmt"><small>'+esc(x.next.lab)+'</small><b>'+q4Fs('amt',x.next.v)+'</b></div>':'')+
      (x.sug.length?'<div class="fxsug"><small>Gợi ý thêm:</small>'+x.sug.map(a=>'<span title="'+esc(a.t)+'"><i>'+esc(a.id)+'</i> '+esc(a.s)+'</span>').join('')+'</div>':'')+
      (isAdm()?'<button type="button" class="btn fxbb" data-bb="'+esc(x.n)+'">Lập biên bản giao việc</button>':'')+'</div>').join('')+'</div></div>':'';
  return hon+fix; }

/* ---------- v16: Họp tuần – màn Trưởng PGD + bảng vinh danh khu vực (chỉ tên & huy chương) ---------- */
HT.honor=null; HT.honorLoading=false;
const htMedal=n=>n>=5?'🏆':n>=3?'🥇':'🥈';
async function htHonorLoad(){ if(HT.honorLoading||!window.kpiApi) return; HT.honorLoading=true;
  const W=htWeeks(); const from=W.length?W[Math.min(W.length-1,5)].s:'';
  try{ const j=await window.kpiApi('honorGet',{from}); const m={}; (j.rows||[]).forEach(r=>{ (m[r[0]]=m[r[0]]||[]).push({p:r[1],tier:r[2],ok:String(r[3]||'').split(',').filter(Boolean),streak:r[4]}); }); HT.honor=m; }
  catch(e){ HT.honor={}; }
  HT.honorLoading=false; if(view==='ht') renderHT(); }
/* admin mở Họp tuần → lưu bảng vinh danh 2 tuần gần nhất để Trưởng PGD xem được (không gửi số liệu) */
async function htHonorSave(W){ if(!isAdm()||!window.kpiApi) return;
  for(const w of W.slice(0,2)){ const pw=W[W.indexOf(w)+1]; if(!pw) continue; const key='kpi55-hon-'+w.s+'|'+(META.asof||'');
    let done=''; try{ done=localStorage.getItem(key)||''; }catch(e){} if(done) continue;
    const H=htHonor(w,pw).map(x=>[x.n, x.ok.length>=5?5:x.ok.length>=3?3:2, x.ok.join(','), x.streak||0]);
    try{ await window.kpiApi('honorSave',{week:w.s, rows:H}); try{ localStorage.setItem(key,'1'); }catch(e){} }catch(e){} } }
function htTPView(w,pw,chips,tiles,e){
  const mine=(HT.honor||{})[w.s], me=mine?mine.find(x=>x.p===e):null, F=htFix(w).find(x=>x.n===e), d2=htInc(e,'net').filter(x=>x.d>=pw.s&&x.d<=w.e);
  const hon='<div class="panel vdp"><div class="ph"><h2>🏆 Bảng vinh danh tuần · Khu vực</h2></div>'+
    (HT.honor==null?'<p class="t-muted">Đang tải…</p>':!mine?'<p class="t-muted">Bảng vinh danh tuần này sẽ hiện khi khu vực cập nhật số tuần.</p>':
      (mine.length?'<div class="tphon">'+mine.sort((a,b)=>b.tier-a.tier||b.streak-a.streak).map(x=>'<span class="tpchip'+(x.p===e?' me':'')+'">'+htMedal(x.tier)+' '+esc(short(x.p))+(x.streak>=2?' <i>🔥'+x.streak+' tuần</i>':'')+(x.p===e?' <b>· Bạn</b>':'')+'</span>').join('')+'</div>':'<p class="t-muted">Tuần này khu vực chưa có PGD nào vào bảng.</p>')+
      (me?'<p class="tpme good">🎉 Chúc mừng! PGD bạn đạt '+htMedal(me.tier)+' với '+me.ok.join(', ')+(me.streak>=2?' – giữ được '+me.streak+' tuần liên tiếp':'')+'.</p>':
        F?'<p class="tpme">Bạn chưa vào bảng tuần này: '+F.why.join(', ')+'. Điều kiện: đạt 100% MT tuần Tăng NET và thêm 1 chỉ tiêu.</p>':''))+'</div>';
  const todo=F?'<div class="panel vdp htfix"><div class="ph"><h2>📋 Việc cần làm '+(w.full?'tuần tới':'trong tuần')+'</h2></div><div class="tptodo"><div>'+F.why.map(t=>'<span class="pill '+(/âm|RFW/.test(t)?'crit':'warn')+'">'+esc(t)+'</span>').join(' ')+'</div>'+
      (F.next?'<div class="fxmt big"><small>'+esc(F.next.lab)+'</small><b>'+q4Fs('amt',F.next.v)+'</b></div>':'')+
      (F.sug.length?'<div class="fxsug"><small>Hành động chuẩn nên thêm (đúng chỉ tiêu đang hụt):</small>'+F.sug.map(a=>'<span><i>'+esc(a.id)+'</i> '+esc(a.t)+' <em>· '+esc(a.f)+'</em></span>').join('')+'</div>':'')+
      '<button type="button" class="btn primary" id="tpPick">Chọn thêm hành động</button></div></div>':
      '<div class="panel vdp"><div class="ph"><h2>📋 Việc cần làm</h2></div><p class="tpme good">✅ Tuần này PGD bạn đúng tiến độ. Giữ nhịp cho tuần tới!</p></div>';
  const trend='<div class="panel"><div class="ph"><h2>Diễn biến 2 tuần & hành động</h2></div><div class="htdg tp"><div><h4>Tăng NET từng ngày</h4>'+htBars2(d2,pw,w)+'</div><div><h4>Hành động đang làm</h4>'+hdChosenHTML(e)+'</div></div></div>';
  return '<div class="panel"><div class="ph"><h2>Review KQKD tuần · '+esc(short(e))+'</h2>'+chips+'</div><p class="t-muted q4s">MT tuần đã gồm phần còn thiếu của tháng: tuần trước thiếu thì tuần này tăng, làm dư thì không giảm.</p>'+tiles+'</div>'+todo+hon+trend; }

/* ---------- v17: Hồ sơ PGD 1 trang (đầu trang · 4 chỉ tiêu × 4 tầng · cam kết & hành động · biên bản & việc tồn) ---------- */
const HSP={bb:{}, loading:{}};
const tpImg=(p,cls)=>'<span class="tpav '+(cls||'')+'"><img src="tp/'+esc(pgdCode(p))+'.jpg" alt="" loading="lazy" onerror="this.parentNode.classList.add(\'noimg\');this.remove()"><b>'+esc(hsIni(hsTP(p)||short(p)))+'</b></span>';
const hsIni=t=>{ const w=String(t||'').trim().split(/\s+/); return (w.length?w[w.length-1][0]:'?').toUpperCase(); };
// Tên TPGD: ưu tiên danh sách TPGD cố định (NETTP, tra theo mã PGD) — không phụ thuộc ai gửi cam kết.
// Chỉ khi PGD chưa có trong danh sách mới lấy tên người gửi cam kết / chọn hành động, và bỏ qua tên của tài khoản admin.
function hsTPFix(e){ const c=pgdCode(e); for(const k in NETTP){ if(pgdCode(k)===c) return NETTP[k]; } return ''; }
function hsTP(e){ const f=hsTPFix(e); if(f) return f;
  const ok=n=>{ n=String(n||'').trim(); return n&&!/chủ dashboard|admin/i.test(n)?n:''; };
  const r=ckRowOf(e), a=ok(r&&r.Ten); if(a) return a; const p=(HD.picks||{})[e]; return ok(p&&p.name); }
function hsWeeks(){ const W=htWeeks(); if(!W.length) return {}; const hasD=x=>!!x&&(HT.rows||[]).some(r=>{ const d=String(r[0]).slice(0,10); return d>=x.s&&d<=x.e; });
  const fi=W[0].full?0:(hasD(W[1])?1:0); return {W, run:W[0].full?null:W[0], full:W[fi], prev:W[fi+1]}; }
function hsMedals(e){ const out=[];
  try{ const R=vdEval(CK.rows,ckDays().key); const me=R.L.find(x=>x.p===e); if(me&&me.tier>=2) out.push((me.tier>=5?'🏆':me.tier===3?'🥇':'🥈')+' Cam kết T'+ckDays().mm+' (tạm tính)'); if(me&&me.bold.length) out.push('💪 Dám cam kết'); }catch(x){}
  try{ const S=hsWeeks(); if(S.full&&S.prev){ const H=htHonor(S.full,S.prev).find(x=>x.n===e); if(H) out.push((H.ok.length>=5?'🏆':H.ok.length===3?'🥇':'🥈')+' Tuần '+htDM(S.full.s)+'–'+htDM(S.full.e)+(H.streak>=2?' · 🔥'+H.streak+' tuần':'')); } }catch(x){}
  return out; }
function hsVerdict(e){ const S=hsWeeks(), ok=[], bad=[];
  HDK.forEach(([k,lab])=>{ const s=hdStat(k,e); if(s==='ok') ok.push(lab); else if(s==='warn'||s==='bad') bad.push(lab); });
  { const t=kv('thu',e); if(t&&t.th!=null&&t.mt){ (t.th>=t.mt?ok:bad).push('TLT'); } }
  let streak=0; if(S.W){ const i=S.W.indexOf(S.full); for(let j=i;j>=0&&j<S.W.length;j++){ const P=htPct(e,'net',S.W[j]); if(P&&P.r<1) streak++; else break; } }
  return (ok.length?'Đúng nhịp '+ok.join(', '):'Chưa chỉ tiêu nào đúng nhịp')+(bad.length?' · Hụt '+bad.join(', '):'')+(streak>=2?' · <b class="crit">Tăng NET hụt MT tuần '+streak+' tuần liền</b>':''); }
/* TLT (tỷ lệ thu DPD0): cao hơn là tốt; không có cam kết, tuần xem thay đổi điểm % */
function hsTLT(e,S,cell){ const v=kv('thu',e); if(!v||(v.th==null&&v.mt==null)) return '';
  const mc=v.th!=null&&v.mt?(v.th>=v.mt?'good':v.th>=v.mt-0.02?'warn':'crit'):'';
  const mon=cell(pct1(v.th),'MT '+pct1(v.mt)+(v.th!=null&&v.mt?' · '+(v.th>=v.mt?'+':'−')+nf1.format(Math.abs(v.th-v.mt)*100)+' điểm':''),mc);
  let wk='<td class="t-muted">–</td>'; if(S&&S.full){ const a=((DAY[e]||{}).thu||[]), last=a.filter(x=>x.d<=S.full.e).pop(), prev=a.filter(x=>x.d<S.full.s).pop();
    if(last&&prev) { const d=last.th-prev.th; wk=cell((d>=0?'▲ ':'▼ ')+nf1.format(Math.abs(d)*100)+' điểm','trong tuần '+htDM(S.full.s)+'–'+htDM(S.full.e),d>=0?'good':'crit'); } }
  const r=ckRowOf(e)||{}, c=r.TLT!==''&&r.TLT!=null?num(r.TLT):null; let ck='<td class="t-muted">'+(ckRowOf(e)?'Chưa cam kết TLT':'Chưa nộp')+'</td>';
  if(c!=null&&v.th!=null){ const hit=v.th>=c; ck=cell((hit?'✓ ':'✗ ')+pct1(c),hit?'đang đạt':'còn '+nf1.format((c-v.th)*100)+' điểm',hit?'good':'crit'); }
  return '<tr><th>TLT</th>'+mon+wk+ck+'<td class="t-muted">–</td></tr>'; }
function hsGrid(e){ const S=hsWeeks(), D=dataDays(), r=ckRowOf(e)||{};
  const cell=(main,sub,cls)=>'<td><b class="'+(cls||'')+'">'+main+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</td>';
  const rows=VDK.map(([f,k,lab,low])=>{ const v=kv(k,e), u=k==='rfw'?'pct':k==='khm'?'cnt':'amt', pace=D.dd/D.dim;
    const fm=x=>x==null?'–':k==='rfw'?pct2(x):k==='khm'?nf0.format(Math.round(x)):q4Fs('amt',x);
    // Tháng
    let mc=''; if(v.th!=null&&v.mt){ mc=low?(v.th<=v.mt?'good':'crit'):(k==='net'&&v.th<0?'crit':(v.th/v.mt>=pace?'good':v.th/v.mt>=pace*.9?'warn':'crit')); }
    const mon=cell(fm(v.th),(low?'trần ':'MT ')+fm(v.mt)+(low||v.mt==null?'':' · '+Math.round(v.th/v.mt*100)+'%'),mc);
    // Tuần
    let wk='<td class="t-muted">–</td>'; if(k!=='rfw'&&S.full){ const P=htPct(e,k,S.full), R=S.run?htPct(e,k,S.run):null;
      if(P) wk=cell(Math.round(P.r*100)+'% MT tuần',(P.approx?'ước tính · ':'')+htDM(S.full.s)+'–'+htDM(S.full.e)+(R?' · tuần này '+Math.round(R.r*100)+'% nhịp':''),htCls(P.r)); }
    else if(k==='rfw'&&S.full){ const a=htWk(e,'rfw',S.full); if(a&&a.d!=null) wk=cell((a.d>0?'▲ ':'▼ ')+nf2.format(Math.abs(a.d)*100)+' điểm','trong tuần '+htDM(S.full.s)+'–'+htDM(S.full.e),a.d>0.002?'crit':'good'); }
    // Cam kết
    const c=num(r[f]); let ck='<td class="t-muted">Chưa nộp</td>'; if(c!=null&&v.th!=null){ const hit=low?v.th<=c:v.th>=c; ck=cell((hit?'✓ ':'✗ ')+fm(c),hit?'đang đạt':'còn '+(low?nf2.format((v.th-c)*100)+' điểm':fm(c-v.th)),hit?'good':'crit'); }
    // Q4
    let q='<td class="t-muted">–</td>'; const g=(typeof Q4G!=='undefined')?Q4G.find(x=>x[2]===k):null, arr=g&&Q4P.pgd[e]?Q4P.pgd[e][g[0]]:null;
    if(arr){ const plan=q4Agg(g[3],arr), A=q4Act(k,e,3,g[3]); if(A){ const T=q4Time(3), cls=q4Cls(A.th,plan,low,0,T?T.pace:1); q=cell((u==='pct'?pct2(A.th):Math.round(A.th/plan*100)+'%'),(u==='pct'?'KH quý '+pct2(plan):'lũy kế '+fm(A.th)+' / '+fm(plan)),cls); } else q=cell('–','KH quý '+fm(plan)); }
    return '<tr><th>'+lab+'</th>'+mon+wk+ck+q+'</tr>'; }).join('')+hsTLT(e,S,cell);
  return '<table class="hsgrid"><thead><tr><th></th><th>Tháng '+D.mm+'</th><th>Tuần</th><th>Cam kết</th><th>Q4 lũy kế</th></tr></thead><tbody>'+rows+'</tbody></table>'; }
function hsActs(e){ const r=ckRowOf(e), weak=hdWeak(e), ids=hdPicked(e);
  const cov=k=>ids.some(id=>{ const a=(HD.acts||[]).find(x=>x.id===id); return a&&hdGrp(a.g).ks.includes(k); });
  const gap=weak.filter(k=>!cov(k));
  return '<div class="hsck"><span>Cam kết T'+ckDays().mm+':</span> '+htCk(e)+(r&&r.ThoiGian?' <small class="t-muted">nộp '+ckTime(r.ThoiGian)+'</small>':'')+'</div>'+
    (gap.length?'<div class="hsgap">⚠️ Đang hụt nhưng <b>chưa có hành động hỗ trợ</b>: '+gap.map(k=>'<span class="pill crit">'+hdKN(k)+'</span>').join(' ')+'</div>':'')+
    '<div class="hsacts">'+(isPgdUser()||isAdm()?hdPickHTML(e,false,true):hdChosenHTML(e))+'</div>'; }
const hsDue=s=>{ const m=String(s||'').match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/); if(!m) return null; const y=m[3]?(+m[3]<100?2000+(+m[3]):+m[3]):new Date().getFullYear(); return new Date(y,+m[2]-1,+m[1]); };
function hsBB(e){ if(!isAdm()) return '';
  const L=HSP.bb[e]; if(L==null){ hsBBLoad(e); return '<div class="panel"><div class="ph"><h2>Biên bản & việc tồn</h2></div><p class="t-muted">Đang tải biên bản…</p></div>'; }
  const last=L[0], today=new Date(); today.setHours(0,0,0,0);
  const jobs=last&&last.jobs?last.jobs:[];
  return '<div class="panel"><div class="ph"><h2>Biên bản & việc tồn</h2><button type="button" class="btn primary" data-bb="'+esc(e)+'">Lập biên bản KPI</button></div>'+
    (!L.length?'<p class="t-muted">Chưa có biên bản nào cho PGD này.</p>':
    '<div class="hsbb"><div><h4>Việc đã giao ở biên bản gần nhất <small class="t-muted">(số '+esc(last.so||'')+' · '+esc(last.ngay||'')+')</small></h4>'+
      (jobs.length?'<table class="hsjobs"><thead><tr><th>Việc</th><th>Phụ trách</th><th>Hạn</th></tr></thead><tbody>'+jobs.map(j=>{ const d=hsDue(j[2]), od=d&&d<today; return '<tr class="'+(od?'od':'')+'"><td>'+esc(j[0])+'</td><td>'+esc(j[1]||'')+'</td><td>'+esc(j[2]||'')+(od?' <span class="pill crit">Quá hạn</span>':'')+'</td></tr>'; }).join('')+'</tbody></table><p class="t-muted hsnote">Lần lập biên bản tới sẽ đánh dấu xong / chưa xong; việc chưa xong tự chuyển sang biên bản mới.</p>':'<p class="t-muted">Biên bản không có việc giao.</p>')+
      '</div><div><h4>3 biên bản gần nhất</h4><ul class="hsbbl">'+L.slice(0,3).map(b=>'<li><b>'+esc(b.title||(b.type==='lv'?'Biên bản làm việc':'Biên bản KPI'))+'</b><small>Số '+esc(b.so||'')+' · '+esc(b.ngay||'')+' · '+((b.jobs||[]).length)+' việc</small></li>').join('')+'</ul></div></div>')+'</div>'; }
async function hsBBLoad(e){ if(HSP.loading[e]||!window.kpiApi) return; HSP.loading[e]=1;
  try{ const j=await window.kpiApi('bbList',{pgd:e}); HSP.bb[e]=(j.rows||[]).slice().sort((a,b)=>String(b.ngay||b.t||'').localeCompare(String(a.ngay||a.t||''))||(+b.so||0)-(+a.so||0)); }catch(x){ HSP.bb[e]=[]; }
  HSP.loading[e]=0; if(view==='hs') render(); }
function renderHSPro(){ const box=$('hsPro'); if(!box) return; const e=ent();
  if(sel<0){ box.innerHTML=''; box.hidden=true; return; } box.hidden=false;
  if(!CK.rows) ckLoad(); if(!HD.groups) hdLoad(); if(HT.rows==null) htLoad();
  let rank=''; if(canRank()){ const rk=ranking(), pos=rk.findIndex(r=>r.i===sel); if(pos>=0) rank='Hạng <b>'+(pos+1)+'/'+rk.length+'</b> khu vực'; }
  const tp=hsTP(e), med=hsMedals(e);
  box.innerHTML='<div class="panel hshead">'+tpImg(e,'big')+'<div class="hsid"><h2>'+esc(short(e))+'</h2><small>'+[tp?'Trưởng PGD: '+esc(tp):'',rank].filter(Boolean).join(' · ')+'</small><p>'+hsVerdict(e)+'</p>'+(med.length?'<div class="hsmed">'+med.map(m=>'<span>'+m+'</span>').join('')+'</div>':'')+'</div>'+
    '<div class="hsbtn"><button type="button" class="btn" id="hsPrint">In hồ sơ 1 trang</button></div></div>'+
    '<div class="panel"><div class="ph"><h2>Chỉ tiêu chính · tháng / tuần / cam kết / quý</h2></div><div class="tablebox">'+hsGrid(e)+'</div></div>'+
    '<div class="panel"><div class="ph"><h2>Cam kết & hành động</h2><span class="sub">Tick để thêm/bỏ, bấm ✎ để sửa nội dung cho PGD mình, rồi bấm Lưu hành động</span></div>'+hsActs(e)+'</div>';
  if(isPgdUser()||isAdm()) hdPickWire(box,e);
  box.querySelectorAll('[data-bb]').forEach(b=>b.onclick=()=>{ BB.pgd=b.dataset.bb; BB.mode='kpi'; show('bb'); });
  const g=$('hsGoCk'); if(g) g.onclick=()=>show('ck');
  const pr=$('hsPrint'); if(pr) pr.onclick=()=>{ document.body.classList.add('hsprint'); setTimeout(()=>{ window.print(); setTimeout(()=>document.body.classList.remove('hsprint'),500); },50); }; }

/* ---------- v18: Báo cáo NET ngày (skill /NET chạy ngay trên KPI55: ảnh 12 PGD + văn bản so hôm trước) ---------- */
const NETTP={"KTM21003.632 Nguyễn Huệ":"Đặng Thị Ánh Dương","GLI21001.849 Phạm Văn Đồng":"Trịnh Thị Dung","GLI22008.399 Trường Chinh":"Nguyễn Thị Ngọc Luyến","GLI21004.247 Lê Duẩn":"Đinh Thị Phương Thảo","GLI22006.02 Hoàng Văn Thụ":"Nguyễn Thị Kim Nhiên","GLI21002.03 Quang Trung":"Nguyễn Thị Út Thương","KTM21002.271 Trần Phú":"Trần Thị Như","GLI22005.72 Trần Hưng Đạo":"Đinh Thị Vui","KTM21004.214 Hùng Vương":"Lê Thị Ngọc Nhung","KTM21001.828 Hùng Vương":"Nguyễn Thị Thúy","GLI22011.98 Yên Đỗ":"Bùi Gia Kiệt","GLI22009.475 Nguyễn Huệ":"Nguyễn Thị Bích Ngọc"};
const NRK=[['gnn','GN net','ty',0],['net','Tăng net','ty',0],['khm','KH mới','sl',0],['ngrg','NET GN − RG','ty',0],['rg','Rút gốc','ty',1],['thu','Thu DPD0','pc',0],['rfw','RFW','pc',1],['rfwt','RFW tiền','ty',1]];
const nrTy=v=>v==null?'–':Math.abs(v)>=1000?(v/1000).toLocaleString('vi-VN',{minimumFractionDigits:2,maximumFractionDigits:2})+' tỷ':Math.round(v).toLocaleString('vi-VN')+' tr';
const nrPc=v=>v==null?'–':(v*100).toLocaleString('vi-VN',{minimumFractionDigits:2,maximumFractionDigits:2})+'%';
const nrShort=p=>{ const a=p.split(' '), c=a[0]; return c.slice(0,3)+' '+c.split('.')[1]+' '+a.slice(1).join(' '); };
/* ngày trước = ngày gần nhất trong lịch sử tự lưu, trước ngày dữ liệu */
function nrPrev(){ const d=htIso(META.asof); const ds=[...new Set((HT.rows||[]).map(r=>String(r[0]).slice(0,10)))].filter(x=>x<d).sort(); return ds.length?ds[ds.length-1]:null; }
function nrData(){ const pd=nrPrev(), pv=(k,n)=>{ if(!pd) return null; const a=((DAY[n]||{})[k]||[]).find(x=>x.d===pd); return a?a.th:null; };
  const ckv=(n,k)=>{ const f=NRCKF[k]; if(!f) return null; const r=ckRowOf(n); if(!r||r[f]===''||r[f]==null) return null; const c=num(r[f]); return c==null||!isFinite(c)?null:c; };
  const row=n=>{ const m={}; NRK.forEach(([k])=>{ let v={}; try{ v=k==='rfwt'?{th:cell('RFW',n,'RFW TH'),mt:cell('RFW',n,'RFW MT')}:(kv(k,n)||{}); }catch(e){} const p=pv(k,n), c=ckv(n,k); m[k]={th:v.th,mt:c!=null?c:v.mt,ck:c!=null,d:p==null||v.th==null?null:v.th-p}; }); return {p:n,tp:NETTP[n]||hsTP(n)||'',m}; };
  const P=POINTS.map(row), KV=row(REGION);
  Object.keys(NRCKF).forEach(k=>{ if(P.some(r=>r.m[k].ck)){ KV.m[k].mt=P.reduce((a,r)=>a+(r.m[k].mt||0),0); KV.m[k].ck=true; } });
  return {pd, KV, P, nck:P.filter(r=>r.m.net.ck).length}; }
const NRCKF={net:'NET',gnn:'GNN',khm:'KHM'};
function nrHTML(D){ const T=k=>NRK.find(x=>x[0]===k), fv=(k,v)=>T(k)[2]==='ty'?nrTy(v):T(k)[2]==='sl'?(v==null?'–':nf0.format(Math.round(v))):nrPc(v), kl=o=>o.ck?'CK':'KH';
  const P=D.P.slice(), gap=r=>(r.m.net.mt||0)-(r.m.net.th||0); P.sort((a,b)=>gap(a)-gap(b));
  const rt=(r,k)=>r.m[k].mt?r.m[k].th/r.m[k].mt:0, pick=(f)=>P.reduce((a,b)=>f(b,a)?b:a);
  const best={khm:pick((b,a)=>rt(b,'khm')>rt(a,'khm')),gnn:pick((b,a)=>rt(b,'gnn')>rt(a,'gnn')),ngrg:pick((b,a)=>rt(b,'ngrg')>rt(a,'ngrg')),net:P[0],rg:pick((b,a)=>rt(b,'rg')<rt(a,'rg')),thu:pick((b,a)=>(b.m.thu.th||0)>(a.m.thu.th||0)),rfw:pick((b,a)=>(b.m.rfw.th??9)<(a.m.rfw.th??9)),rfwt:pick((b,a)=>(b.m.rfwt.mt?b.m.rfwt.th/b.m.rfwt.mt:9)<(a.m.rfwt.mt?a.m.rfwt.th/a.m.rfwt.mt:9))};
  const dc=(k,d)=>d==null||Math.abs(d)<1e-9?'na':((T(k)[3]?d<0:d>0)?'up':'dn');
  const dt=(k,d)=>{ if(d==null) return '—'; const a=Math.abs(d), t=T(k)[2]==='ty'?nrTy(a):T(k)[2]==='sl'?nf0.format(Math.round(a)):(a*100).toLocaleString('vi-VN',{minimumFractionDigits:2,maximumFractionDigits:2}); return (d>0?'+':d<0?'−':'')+t; };
  const st=(k,o)=>{ if(o.th==null||o.mt==null) return 'a'; const low=T(k)[3]; if(o.th<0) return 'r'; return low?(o.th>o.mt?'r':'g'):(o.th>=o.mt?'g':'a'); };
  const pa=D.pd?htDM(D.pd):'chưa có ngày trước';
  let h='<div class="nrw"><div class="nrtop"></div><div class="nrin"><div class="nrhd"><div><h1>BÁO CÁO 12 PGD · <span>KHU VỰC 5.5</span></h1></div><div class="nrdate"><b>'+esc(META.asof||'')+'</b><span>LŨY KẾ KDML</span></div></div>';
  h+='<div class="nrsum">'+NRK.map(([k,lb])=>{ const o=D.KV.m[k]; return '<div><small>'+lb+' · '+kl(o)+' '+fv(k,o.mt)+'</small><b>'+fv(k,o.th)+'</b><i class="'+dc(k,o.d)+'">'+dt(k,o.d)+'</i></div>'; }).join('')+'</div>';
  h+='<table class="nrt"><colgroup><col style="width:44px"><col style="width:108px"><col style="width:178px"><col style="width:86px">'+NRK.map(()=>'<col>').join('')+'</colgroup><thead><tr><th>#</th><th style="text-align:left" colspan="2">PGD · TP</th><th>Còn thiếu<br>CK tăng net</th>'+NRK.map(x=>'<th>'+x[1]+'</th>').join('')+'</tr></thead><tbody>';
  P.forEach((r,i)=>{ const g=gap(r);
    h+='<tr><td><span class="nrrk">'+(i+1)+'</span></td><td class="nrav">'+tpImg(r.p,'nr')+'</td><td class="nrpg"><b>'+esc(nrShort(r.p))+'</b><span>'+esc(r.tp)+'</span></td><td class="nrgap"><b class="'+(g<=0?'ok':'')+'">'+(g<=0?'Đạt':nrTy(g))+'</b></td>'+
      NRK.map(([k])=>{ const o=r.m[k], s=st(k,o), w=o.th==null||!o.mt?0:o.th<0?Math.min(100,Math.abs(o.th)/Math.max(o.mt,1)*100):Math.min(100,o.th/o.mt*100);
        return '<td class="nrc '+(s==='a'?'':s)+'"><div class="v '+s+'">'+fv(k,o.th)+(best[k]===r?' ⭐':'')+'</div><div class="bar"><i style="width:'+w+'%;background:'+(s==='g'?'#1f8a46':s==='r'?'#c0392b':'#f0a500')+'"></i></div><div class="s">'+kl(o)+' '+fv(k,o.mt)+'<br><span class="'+dc(k,o.d)+'">'+dt(k,o.d)+'</span></div></td>'; }).join('')+'</tr>'; });
  const n=new Date();
  h+='</tbody></table><div class="nrfoot"><span>Xanh: đạt cam kết (CK) / kế hoạch (KH) · Vàng: chưa đạt · Đỏ: âm hoặc vượt KH (rút gốc, RFW thấp hơn là tốt) · ⭐ tốt nhất 12 PGD · Thay đổi: xanh là tốt</span><span><b>F88 · KV5.5</b> · tạo '+String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0')+' '+n.getDate()+'/'+(n.getMonth()+1)+'</span></div></div></div>';
  return h; }
/* văn bản copy – giống hệt net_text.py */
function nrText(D){ const au=v=>{ const a=Math.abs(v), s=a>=1000?(a/1000).toFixed(2).replace('.',',')+' tỷ':Math.round(a)+' tr'; return (v<0?'−':'')+s; };
  const sg=v=>Math.round(v)===0?'0':(v>0?'+':'−')+au(Math.abs(v)), pc=v=>(v*100).toFixed(2).replace('.',',')+'%', pd2=v=>Math.abs(v)<5e-5?'0':(v>0?'+':'−')+(Math.abs(v)*100).toFixed(2).replace('.',',');
  const dl=(r,k)=>r.m[k].d==null?0:r.m[k].d, K=D.KV, dd=String(META.asof||'').split('/').map(Number), left=new Date(dd[2],dd[1],0).getDate()-dd[0], gap=(K.m.net.mt||0)-(K.m.net.th||0);
  const L=['📊 NET KV5.5 · '+String(META.asof||'').slice(0,5)+' (so '+(D.pd?D.pd.slice(8,10)+'/'+D.pd.slice(5,7):'—')+')',
    'KV: NET '+au(K.m.net.th||0)+' ('+sg(dl(K,'net'))+') · GN '+au(K.m.gnn.th||0)+' ('+sg(dl(K,'gnn'))+') · KHM '+nf0.format(K.m.khm.th||0)+' ('+(dl(K,'khm')>0?'+':'')+nf0.format(dl(K,'khm'))+') · RFW '+pc(K.m.rfw.th||0)+' ('+pd2(dl(K,'rfw'))+')'+(K.m.rfwt.th!=null?' · RFW tiền '+au(K.m.rfwt.th)+(K.m.rfwt.d!=null?' ('+sg(K.m.rfwt.d)+')':''):''),
    gap>0?'Còn '+left+' ngày, cần '+au(gap/Math.max(left,1))+'/ngày để đạt '+(K.m.net.ck?'cam kết':'KH')+' tăng net':'🎉 KV đã đạt '+(K.m.net.ck?'cam kết':'KH')+' tăng net',''];
  const P=D.P.slice().sort((a,b)=>((a.m.net.mt||0)-(a.m.net.th||0))-((b.m.net.mt||0)-(b.m.net.th||0)));
  P.forEach((r,i)=>{ const g=(r.m.net.mt||0)-(r.m.net.th||0), dn=dl(r,'net'), dr=dl(r,'rfw'), ic=g<=0?'✅':dn>=100?'🔥':dn<10?'⏸':'', nm=r.p.split(' ')[0].split('.')[1]+' '+r.p.split(' ').slice(1).join(' ');
    L.push((i+1)+'. '+nm+(ic?' '+ic:'')+': NET '+sg(dn)+' · GN '+sg(dl(r,'gnn'))+' · KHM '+(dl(r,'khm')>0?'+':'')+nf0.format(dl(r,'khm'))+' · RFW '+pd2(dr)+(dr>0?'⚠️':'')+(r.m.rfwt.d!=null?' · RFW tiền '+sg(r.m.rfwt.d)+(r.m.rfwt.d>0?'⚠️':''):'')); });
  return L.join('\n'); }
function nrLoadH2C(){ return window.html2canvas?Promise.resolve(window.html2canvas):new Promise((ok,no)=>{ const s=document.createElement('script'); s.src='https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'; s.onload=()=>ok(window.html2canvas); s.onerror=()=>no(new Error('Không tải được bộ tạo ảnh')); document.head.appendChild(s); }); }
/* thu nhỏ bản 1200px cho vừa màn hình (ảnh tải về vẫn đủ 1200px × 2) */
function nrFit(){ const box=$('nrFitBox'), f=$('nrFit'); if(!box||!f) return; const sc=Math.min(1,box.clientWidth/1200); f.style.transform=sc<1?'scale('+sc+')':'none'; f.style.transformOrigin='top left'; box.style.height=sc<1?($('nrCap').offsetHeight*sc)+'px':''; }
function renderNR(){ const box=$('nrBox'); if(!box) return;
  if(!isAdm()&&!(USER&&USER.role==='khuvuc')){ box.innerHTML='<div class="panel"><p class="t-muted">Mục này dành cho quản lý khu vực.</p></div>'; return; }
  if(HT.rows==null){ box.innerHTML='<div class="panel"><p class="t-muted">Đang tải số các ngày trước…</p></div>'; htLoad(); return; }
  if(!CK.rows){ box.innerHTML='<div class="panel"><p class="t-muted">Đang tải cam kết chỉ tiêu…</p></div>'; ckLoad(); return; }
  const D=nrData(), txt=nrText(D);
  box.innerHTML='<div class="panel nrbar"><div><b>Báo cáo NET ngày '+esc(META.asof||'')+'</b><span class="t-muted"> · so với '+(D.pd?htDM(D.pd):'— (chưa có ngày trước trong lịch sử tự lưu)')+'</span></div><div class="nrbtn"><button type="button" class="btn primary" id="nrImg">Tải ảnh báo cáo</button><button type="button" class="btn" id="nrCopy">Sao chép văn bản</button></div></div>'+
    '<div class="nrscroll" id="nrFitBox"><div id="nrFit"><div id="nrCap">'+nrHTML(D)+'</div></div></div>'+
    '<div class="panel"><div class="ph"><h2>Văn bản gửi nhóm</h2><span class="sub">Bấm "Sao chép văn bản" rồi dán vào Zalo/Gapo</span></div><pre class="nrtxt">'+esc(txt)+'</pre></div>';
  nrFit(); if(!window.__nrRs){ window.__nrRs=1; window.addEventListener('resize',()=>{ if(view==='nr') nrFit(); }); }
  $('nrCopy').onclick=()=>{ (navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>toast('Đã sao chép văn bản')).catch(()=>window.prompt('Sao chép:',txt)); };
  $('nrImg').onclick=async()=>{ const b=$('nrImg'); b.disabled=true; b.textContent='Đang tạo ảnh…';
    const f=$('nrFit'), old=f.style.transform; try{ const h2c=await nrLoadH2C(); f.style.transform='none'; const c=await h2c($('nrCap'),{scale:2,backgroundColor:'#0b5a2b',useCORS:true,width:1200,windowWidth:1200});
      const a=document.createElement('a'); a.href=c.toDataURL('image/png'); a.download='bao-cao-12-pgd-'+String(META.asof||'').replace(/\//g,'-')+'.png'; document.body.appendChild(a); a.click(); a.remove(); toast('Đã tải ảnh'); }
    catch(e){ toast((e&&e.message)||'Không tạo được ảnh'); }
    f.style.transform=old; nrFit(); b.disabled=false; b.textContent='Tải ảnh báo cáo'; }; }

/* ---------- v19: Review KQKD tháng – 1 trang / PGD: nhánh chính, nhánh phụ, kênh bán, cam kết ---------- */
// [nhãn, tab, đơn vị (amt|cnt|pct|pct2), tuỳ chọn]  ·  w24: có cột TH 2W/TH 4W  ·  low: thấp hơn là tốt  ·  ck: trường cam kết
const RMMAIN=[['DPD0','DPD0','amt',{noscore:1}],['Tăng NET','TĂNG NET','amt',{ck:'NET',neg:1}],['GN NET','GIẢI NGÂN NET','amt',{w24:1,ck:'GNN'}],['Rút gốc','RÚT GỐC','amt',{low:1,info:1}],['NET GN − Rút gốc','NET GIẢI NGÂN - RÚT GỐC','amt',{info:1}],['KH mới','KHM','cnt',{w24:1,ck:'KHM'}],
  ['TLT (thu DPD0)','TỶ LỆ THU DPD0','pct',{ck:'TLT'}],['%RFW','RFW','pct2',{low:1,ck:'RFW'}],['RFW số tiền','RFW','amt',{low:1,rfwAmt:1,noscore:1}]];
const RMSUB=[['Giải ngân',[['GN tổng','GIẢI NGÂN TỔNG','amt',{w24:1}],['GN KH mới','GIẢI NGÂN KHM','amt',{w24:1}],['GN NET KH quay lại','GIẢI NGÂN NET KHQL','amt',{w24:1}],['GN vay lại','GIẢI NGÂN VAY LẠI','amt',{raw:9,parts:[['Ô tô',1],['Xe máy',5]]}],['GN NET Topup','GIẢI NGÂN NET TOPUP','amt',{raw:17,parts:[['Ô tô',[1,5]],['Xe máy',[9,13]],['My F88',[1,9]]]}]]],
  ['Chất lượng',[['Tỷ lệ trễ hạn','TỶ LỆ TRỄ HẠN','pct',{low:1}]]],
  ['Doanh thu & bảo hiểm',[['Doanh thu','DOANH THU','amt',{}],['Doanh thu vay','DOANH THU VAY','amt',{}],['Doanh thu bảo hiểm','DOANH THU BẢO HIỂM','amt',{}],['Phí BH quy đổi','PHÍ BẢO HIỂM QUY ĐỔI','amt',{}],['Phí BH bán kèm','PHÍ BH BÁN KÈM','amt',{tick:1}],['Phí BH tự nguyện','PHÍ BH TỰ NGUYỆN','dec',{}],['Phí BH độc lập','PHÍ BH ĐỘC LẬP','dec',{}]]],
  ['MBBank',[['Nạp rút MBBank','NẠP RÚT MBBANK','cnt',{}],['Mở tài khoản MBBank','MỞ TÀI KHOẢN MBBANK','cnt',{}],['% KH vay mở TK','TỶ LỆ KH VAY MỞ TÀI KHOẢN','pct',{noMT:1}]]]];
const rmF=(u,v)=>v==null?'–':u==='amt'?q4Fs('amt',v):u==='cnt'?nf0.format(Math.round(v)):u==='pct'?pct1(v):u==='pct2'?pct2(v):u==='dec'?nf1.format(v):fmt(v);
const RMVSAMT=['TĂNG NET','NET GIẢI NGÂN - RÚT GỐC'];
const rmVs=(u,v,tab)=>v==null?'–':(u==='pct'||u==='pct2')?pp(v):(u==='amt'&&RMVSAMT.includes(tab))?((v>0?'+':v<0?'−':'')+q4Fs('amt',Math.abs(v))):spct(v);
function rmRow(e,[lab,tab,u,o]){ const c=k=>cell(tab,e,k);
  let th=c('TH'), mt=o.noMT?null:c('MT'), t1=c('T-1'), ht=c('%HT'), db=c('DB'), hdb=c('%HT DB'), vs=c('vs. T-1');
  if(o.raw!=null){ let r=null; try{ r=tb(tab).body.find(x=>x[0]===e); }catch(x){} const g=i=>r?num(r[i]):null;
    t1=g(o.raw+1); th=g(o.raw+2); vs=g(o.raw+3); mt=null; ht=null; db=null; hdb=null; }
  if(o.rfwAmt){ th=c('RFW TH'); mt=c('RFW MT'); t1=null; ht=th&&mt!=null?mt/th:null; db=null; hdb=null; vs=null; }
  if(ht==null&&th!=null&&mt) ht=o.low?(th?mt/th:null):th/mt;
  const cls=ht==null?'':o.low?(th<=mt?'good':th<=mt*1.2?'warn':'crit'):(o.neg&&th<0?'crit':ht>=1?'good':ht>=0.9?'warn':'crit');
  let sub=''; if(o.w24){ const a=c('TH 2W'), b=c('TH 4W'); if(a!=null||b!=null) sub='<small class="rm24">2W <b>'+rmF(u,a)+'</b> · 4W <b>'+rmF(u,b)+'</b></small>'; }
  if(o.parts){ let r=null; try{ r=tb(tab).body.find(x=>x[0]===e); }catch(x){} if(r){ const v=ix=>[].concat(ix).reduce((a,i)=>a+(num(r[i+2])||0),0); sub='<small class="rm24">'+o.parts.map(([l,ix])=>l+' <b>'+rmF(u,v(ix))+'</b>').join(' · ')+'</small>'; } }
  if(o.tick){ const t2=cell('TỶ LỆ TICK BH BÁN KÈM',e,'%Tick 2W TH'), t4=cell('TỶ LỆ TICK BH BÁN KÈM',e,'%Tick 4W TH'), tt=cell('TỶ LỆ TICK BH BÁN KÈM',e,'%Tick Topup TH'); if(t2!=null||t4!=null) sub='<small class="rm24">Tick 2W <b>'+pct1(t2)+'</b> · 4W <b>'+pct1(t4)+'</b> · Topup <b>'+pct1(tt)+'</b></small>'; }
  if(tab==='TỶ LỆ KH VAY MỞ TÀI KHOẢN'){ const k1=c('%KHM mở TK TH'); if(k1!=null) sub='<small class="rm24">% KH mới mở TK <b>'+pct1(k1)+'</b></small>'; }
  let ck=''; if(o.ck){ const r=ckRowOf(e)||{}, cv=r[o.ck]===''||r[o.ck]==null?null:num(r[o.ck]); if(cv==null) ck='<span class="t-muted">–</span>'; else { const low=o.low, hit=th!=null&&(low?th<=cv:th>=cv); ck='<b class="'+(hit?'good':'crit')+'">'+(hit?'✓ ':'✗ ')+rmF(u,cv)+'</b>'; } }
  return {lab,th,mt,ht,cls,html:'<tr><th>'+esc(lab)+sub+'</th><td class="num">'+rmF(u,t1)+'</td><td class="num">'+rmF(u,mt)+'</td><td class="num"><b class="'+cls+'">'+rmF(u,th)+'</b></td><td class="num">'+(ht==null?'–':'<span class="pill '+cls+'">'+pct0(ht)+'</span>')+'</td>'+(RMNODB?'':'<td class="num">'+rmF(u,db)+(hdb!=null?'<small> · '+pct0(hdb)+'</small>':'')+'</td>')+'<td class="num '+(vs==null?'':(o.low?vs<=0:vs>=0)?'up':'dn')+'">'+rmVs(u,vs,tab)+'</td>'+(RMCKCOL?'<td class="num">'+(ck||'<span class="t-muted">–</span>')+'</td>':'')+'</tr>'}; }
let RMCKCOL=false, RMNODB=false;
function rmTable(e,rows,withCk,noDb){ RMCKCOL=withCk; RMNODB=!!noDb; const R=rows.map(r=>rmRow(e,r)); RMCKCOL=false; RMNODB=false;
  return {R,html:'<table class="rmt"><thead><tr><th>Chỉ tiêu</th><th title="Cùng kỳ tháng trước (cột T-1 trong file key)">Cùng kỳ T-1</th><th>MT</th><th>TH</th><th>%HT</th>'+(noDb?'':'<th>Dự báo · %HT DB</th>')+'<th>so T-1</th>'+(withCk?'<th>Cam kết</th>':'')+'</tr></thead><tbody>'+R.map(x=>x.html).join('')+'</tbody></table>'}; }
function rmKv(k,e){ let v={}; try{ v=kv(k,e)||{}; }catch(x){} if(v.th!=null||e!==REGION) return v;
  const L=POINTS.map(n=>{ try{ return kv(k,n)||{}; }catch(x){ return {}; } }).filter(x=>x.th!=null); if(!L.length) return v;
  const ratio=/f2s$|cv$/.test(k), sum=f=>L.reduce((a,x)=>a+(x[f]||0),0), avg=f=>{ const M=L.filter(x=>x[f]!=null); return M.length?M.reduce((a,x)=>a+x[f],0)/M.length:null; };
  const th=ratio?avg('th'):sum('th'), mt=ratio?avg('mt'):(L.some(x=>x.mt!=null)?sum('mt'):null), t1=ratio?avg('t1'):(L.some(x=>x.t1!=null)?sum('t1'):null);
  return {th,mt,t1,ht:mt?th/mt:null}; }
function rmT1(u,v){ if(!v||v.t1==null) return ''; const ratio=u==='pct';   // kênh bán: T-1 = cả tháng trước; vs = so cùng kỳ tháng trước (từ Power BI)
  const d=!ratio&&v.vs!=null?' · cùng kỳ <span class="'+(v.vs>=0?'good':'crit')+'">'+(v.vs>0?'+':v.vs<0?'−':'')+Math.round(Math.abs(v.vs)*100)+'%</span>':'';
  return '<small class="rmt1">T-1 '+(ratio?pct1(v.t1):rmF(u,v.t1))+d+'</small>'; }
function rmChannels(e){ const row=(ch,i)=>{ const g=k=>rmKv('c'+i+k,e), f=g('form'), s=g('f2s'), k=g('khm'), n=g('gn');
    const pill=v=>v.ht==null?'':' <span class="pill '+(v.ht>=1?'good':v.ht>=0.9?'warn':'crit')+'">'+pct0(v.ht)+'</span>';
    return '<tr><th><i class="rmdot" style="background:'+ch[2]+'"></i>'+esc(ch[1])+'</th><td class="num">'+rmF('cnt',f.th)+(f.mt?'<small> / '+rmF('cnt',f.mt)+'</small>':'')+pill(f)+rmT1('cnt',f)+'</td><td class="num">'+pct1(s.th)+(s.mt?'<small> / '+pct1(s.mt)+'</small>':'')+rmT1('pct',s)+'</td><td class="num">'+rmF('cnt',k.th)+(k.mt?'<small> / '+rmF('cnt',k.mt)+'</small>':'')+pill(k)+rmT1('cnt',k)+'</td><td class="num">'+rmF('amt',n.th)+(n.mt?'<small> / '+rmF('amt',n.mt)+'</small>':'')+pill(n)+rmT1('amt',n)+'</td></tr>'; };
  const prog=CHD.map((c,ci)=>c.progs.map((p,pi)=>{ const id='x'+ci+'_'+pi, g=k=>rmKv(id+k,e), a=g('in'), cv=g('cv'), sa=g('sale'), kh=g('khm'), pr=p[6]?g('pre'):null;
      if(a.th==null&&sa.th==null&&kh.th==null) return '';
      return '<tr><th><small class="t-muted">'+esc(c.lab)+'</small> '+esc(p[1])+'</th><td class="num">'+rmF('cnt',a.th)+' <small>'+esc(p[4])+'</small>'+rmT1('cnt',a)+'</td><td class="num">'+pct1(cv.th)+' <small>'+esc(p[5])+'</small>'+rmT1('pct',cv)+'</td><td class="num">'+rmF('cnt',sa.th)+rmT1('cnt',sa)+'</td><td class="num">'+rmF('cnt',kh.th)+rmT1('cnt',kh)+'</td><td class="num">'+(pr?rmF('cnt',pr.th)+rmT1('cnt',pr):'–')+'</td></tr>'; }).join('')).join('');
  return '<table class="rmt"><thead><tr><th>Kênh</th><th>Form · /MT</th><th>F2S</th><th>KHM · /MT</th><th>Giải ngân · /MT</th></tr></thead><tbody>'+CH.map(row).join('')+'</tbody></table>'+
    (prog?'<p class="rmnote">Dòng nhỏ: <b>T-1</b> = số cả tháng trước · <b>cùng kỳ</b> = tăng/giảm so với cùng kỳ tháng trước.</p><h4 class="rmh4">Chi tiết chương trình</h4><table class="rmt"><thead><tr><th>Chương trình</th><th>Đầu vào</th><th>Chuyển đổi</th><th>Sale</th><th>KHM</th><th>Task</th></tr></thead><tbody>'+prog+'</tbody></table>':''); }
function rmVerdict(R){ const good=R.filter(x=>x.cls==='good').map(x=>x.lab), bad=R.filter(x=>x.cls==='crit').map(x=>x.lab), warn=R.filter(x=>x.cls==='warn').map(x=>x.lab);
  return '<ul class="rmv">'+(good.length?'<li class="good">✅ Đạt: <b>'+good.join(', ')+'</b></li>':'')+(warn.length?'<li class="warn">🟡 Gần đạt (90–99%): <b>'+warn.join(', ')+'</b></li>':'')+(bad.length?'<li class="crit">🔴 Chưa đạt: <b>'+bad.join(', ')+'</b></li>':'')+'</ul>'; }
function rmMatrix(){ const D=RMMAIN.filter(r=>!r[3].info||r[1]==='NET GIẢI NGÂN - RÚT GỐC'), NK=D.filter(r=>!r[3].info&&!r[3].noscore).length, rows=POINTS.map((n,i)=>{ const R=D.map(r=>rmRow(n,r)); const ok=R.filter((x,j)=>!D[j][3].info&&!D[j][3].noscore&&x.cls==='good').length;
    const ch=CH.reduce((o,c,ci)=>{ try{ const v=kv('c'+ci+'khm',n); o.th+=v.th||0; o.mt+=v.mt||0; }catch(x){} return o; },{th:0,mt:0});
    return {n,i,R,ok,ch,net:R[1].ht==null?-9:R[1].ht}; }).sort((a,b)=>b.ok-a.ok||b.net-a.net);
  const tot=D.map((r,j)=>rows.filter(x=>x.R[j].cls==='good').length);
  const c=(x,u)=>'<td class="num"><b class="'+x.cls+'">'+rmF(u,x.th)+'</b>'+(x.ht==null?'':'<br><span class="pill '+x.cls+'">'+pct0(x.ht)+'</span>')+'</td>';
  const chc=o=>{ const h=o.mt?o.th/o.mt:null, cl=h==null?'':h>=1?'good':h>=0.9?'warn':'crit'; return '<td class="num"><b class="'+cl+'">'+nf0.format(o.th)+'</b>'+(h==null?'':'<br><span class="pill '+cl+'">'+pct0(h)+'</span>')+'</td>'; };
  return '<table class="rmt rmmx"><thead><tr><th>#</th><th>PGD</th>'+D.map(r=>'<th'+(r[3].info?' title="Tham khảo, không tính vào cột Đạt"':'')+'>'+esc(r[0])+'</th>').join('')+'<th>KHM 4 kênh</th><th>Đạt</th></tr></thead><tbody>'+
    rows.map((x,k)=>'<tr class="click" data-n="'+esc(x.n)+'"><td class="num">'+(k+1)+'</td><th>'+esc(short(x.n))+'<small class="rm24">'+esc(hsTP(x.n)||'')+'</small></th>'+x.R.map((y,j)=>c(y,D[j][2])).join('')+chc(x.ch)+'<td class="num"><b>'+x.ok+'/'+NK+'</b></td></tr>').join('')+
    '</tbody><tfoot><tr><td></td><th>Số PGD đạt</th>'+tot.map(t=>'<td class="num"><b>'+t+'/'+rows.length+'</b></td>').join('')+'<td></td><td></td></tr></tfoot></table>'; }
/* v20: Lưu trữ Review KQKD theo tháng – máy chủ chụp toàn bộ file key mỗi ngày dữ liệu (ghi đè trong tháng), ngày cuối tháng thành bản chốt */
const RMA={list:null, month:'', cache:{}, loading:{}, err:''};
const rmMonthLbl=m=>{ const p=String(m).split('-'); return 'Tháng '+(+p[1])+'/'+p[0]; };
async function rmAutoSnap(){ if(!USER||USER.role==='pgd'||!window.kpiApi||!META.asof) return;
  let done=''; try{ done=localStorage.getItem('kpi55-rmsnap')||''; }catch(e){} if(done===META.asof) return;
  try{ await window.kpiApi('rmSnap',{}); try{ localStorage.setItem('kpi55-rmsnap',META.asof); }catch(e){} RMA.list=null; if(view==='rm') rmListLoad(); }catch(e){} }
async function rmListLoad(){ if(RMA.loading.list||!window.kpiApi) return; RMA.loading.list=1;
  try{ const j=await window.kpiApi('rmList',{}); RMA.list=j.rows||[]; }catch(e){ RMA.list=[]; } RMA.loading.list=0; if(view==='rm') render(); }
async function rmMonthLoad(m){ if(RMA.loading[m]) return; RMA.loading[m]=1; RMA.err='';
  try{ const j=await window.kpiApi('rmGet',{month:m}); let ck=[]; try{ const c=await window.kpiApi('ckGet',{month:m.replace('-','')}); ck=c.rows||[]; }catch(x){}
    RMA.cache[m]={sheets:j.sheets, meta:j.meta||{}, ck}; }catch(e){ RMA.err='Chưa mở được bản lưu '+rmMonthLbl(m)+': '+e.message; RMA.month=''; }
  RMA.loading[m]=0; if(view==='rm') render(); }
function rmWith(S,fn){ const sv={TB,META,DIRTY,DNRAW,TTRAW,REGION,POINTS,R,P,ck:CK.rows}, cur=sel>=0?POINTS[sel]:null;
  try{ loadData(S.sheets,S.meta); const i=cur?POINTS.indexOf(cur):-1; if(cur&&i<0) return '<div class="panel"><p class="t-muted">PGD này không có trong bản lưu '+esc(rmMonthLbl(RMA.month))+'.</p></div>'; sel=cur?i:-1; deriveAll(); CK.rows=S.ck||[]; return fn(); }
  finally{ TB=sv.TB; META=sv.META; DIRTY=sv.DIRTY; DNRAW=sv.DNRAW; TTRAW=sv.TTRAW; REGION=sv.REGION; POINTS=sv.POINTS; R=sv.R; P=sv.P; CK.rows=sv.ck; sel=cur?POINTS.indexOf(cur):-1; } }
function rmBar(){ const live=monthOf(), L=(RMA.list||[]).filter(r=>r[0]!==live);
  if(RMA.list==null) rmListLoad();
  return '<div class="rmbar"><label>Xem tháng <select id="rmMonth"><option value="">'+esc(rmMonthLbl(live))+' · đang chạy</option>'+L.map(r=>'<option value="'+esc(r[0])+'"'+(r[0]===RMA.month?' selected':'')+'>'+esc(rmMonthLbl(r[0]))+' · chốt số '+esc(r[1]||'')+'</option>').join('')+'</select></label>'+
    (RMA.list&&!L.length?'<small class="t-muted">Chưa có tháng nào đã lưu. Từ nay số mỗi ngày được tự lưu, sang tháng mới vẫn xem lại được tháng cũ.</small>':'')+(RMA.err?'<small class="ckerr">'+esc(RMA.err)+'</small>':'')+'</div>'; }
function renderRM(){ const box=$('rmBox'); if(!box) return; if(!CK.rows) ckLoad();
  const m=RMA.month, bar=rmBar(); let html;
  if(!m) html=rmBody(); else if(!RMA.cache[m]){ rmMonthLoad(m); html='<div class="panel"><p class="t-muted">Đang mở bản lưu '+esc(rmMonthLbl(m))+'…</p></div>'; } else html=rmWith(RMA.cache[m],rmBody);
  box.innerHTML=bar+html; const ms=$('rmMonth'); if(ms) ms.onchange=()=>{ RMA.month=ms.value; render(); };
  box.querySelectorAll('.rmmx tr.click').forEach(tr=>tr.onclick=()=>{ const n=tr.dataset.n, i=POINTS.indexOf(n); if(i>=0){ sel=i; $('pick').value=String(i); } render(); window.scrollTo(0,0); });
  const pr=$('rmPrint'); if(pr) pr.onclick=()=>{ document.body.classList.add('rmprint'); setTimeout(()=>{ window.print(); setTimeout(()=>document.body.classList.remove('rmprint'),500); },50); }; }
function rmBody(){
  const e=ent(), isKV=sel<0, D=dataDays();
  const M=rmTable(e,RMMAIN,!isKV), MK=M.R.filter((x,i)=>!RMMAIN[i][3].info&&!RMMAIN[i][3].noscore), mainOk=MK.filter(x=>x.cls==='good').length;
  let rank=''; if(!isKV&&canRank()){ const rk=ranking(), pos=rk.findIndex(r=>r.i===sel); if(pos>=0) rank='Hạng <b>'+(pos+1)+'/'+rk.length+'</b> khu vực'; }
  let med=''; if(!isKV){ try{ const R=vdEval(CK.rows,D.key); const me=R.L.find(x=>x.p===e); if(me&&me.tier>=2) med='<span class="rmmed">'+(me.tier>=5?'🏆':me.tier===3?'🥇':'🥈')+' Vinh danh cam kết (tạm tính)</span>'; }catch(x){} }
  const subs=RMSUB.map(([g,rows])=>{ const T=rmTable(e,rows,false,true); return '<div class="panel"><div class="ph"><h2>'+esc(g)+'</h2></div><div class="tablebox">'+T.html+'</div></div>'; }).join('');
  return '<div class="panel rmhead"><span class="rmtag">'+(RMA.month?'📁 Bản lưu':'● Đang chạy')+'</span>'+(isKV?'':tpImg(e,'big'))+'<div class="rmid"><h2>Review KQKD tháng '+D.mm+' · '+esc(isKV?'Toàn khu vực':short(e))+'</h2><small>'+[!isKV&&hsTP(e)?'Trưởng PGD: '+esc(hsTP(e)):'','Số liệu đến '+esc(META.asof||''),rank].filter(Boolean).join(' · ')+'</small>'+
      '<p>Nhánh chính đạt <b>'+mainOk+'/'+MK.length+'</b> chỉ tiêu '+med+'</p>'+rmVerdict(MK)+'</div><div class="hsbtn"><button type="button" class="btn" id="rmPrint">In / lưu PDF</button></div></div>'+
    '<div class="panel"><div class="ph"><h2>Nhánh chính</h2><span class="sub">KH mới, GN NET có TH 2W/4W · RFW cả % và số tiền'+(isKV?'':' · cột Cam kết: ✓ đạt / ✗ chưa đạt')+'</span></div><div class="tablebox">'+M.html+'</div></div>'+
    (isKV&&canRank()?'<div class="panel"><div class="ph"><h2>So sánh 12 PGD · nhánh chính</h2><span class="sub">Cột Đạt tính trên 5 chỉ tiêu: Tăng NET, GN NET, KH mới, TLT, %RFW · xếp theo số chỉ tiêu đạt, rồi %HT Tăng NET · bấm 1 dòng để mở review của PGD đó</span></div><div class="tablebox">'+rmMatrix()+'</div></div>':'')+
    '<div class="panel"><div class="ph"><h2>Kênh bán</h2><span class="sub">TH / MT từng kênh và từng chương trình</span></div><div class="tablebox">'+rmChannels(e)+'</div></div>'+
    '<h3 class="q4h">Nhánh phụ</h3><div class="rmsubs">'+subs+'</div>'; }

/* ---------- wiring ---------- */
function select(i){ sel=(sel===i&&i>=0)?-1:i; $('pick').value=String(sel); render(); }
/* ---------- v24: dải thông báo số liệu cũ (mọi trang, mọi tài khoản) ---------- */
function staleInfo(){ const out=[]; const now=new Date(); now.setHours(0,0,0,0); const pm=String(META.asof||'').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if(pm){ const a=new Date(+pm[3],+pm[2]-1,+pm[1]), lag=Math.round((now-a)/864e5), ds=pm[1].padStart(2,'0')+'/'+pm[2].padStart(2,'0'), nx=new Date(a); nx.setDate(a.getDate()+1);
    const nxs=String(nx.getDate()).padStart(2,'0')+'/'+String(nx.getMonth()+1).padStart(2,'0');
    if(+pm[2]!==now.getMonth()+1&&lag>=1) out.push({lv:lag>=2?'crit':'warn',t:'📅 <b>Đã sang tháng '+(now.getMonth()+1)+', số liệu đang là số chốt tháng '+(+pm[2])+'</b> (đến '+ds+'). '+(ckDays().pre?'Cam kết T'+(now.getMonth()+1)+' đã mở theo MT Bộ KPI Q4.':'Cam kết T'+(now.getMonth()+1)+' sẽ mở khi có số tháng mới.'),adm:'file key'});
    else if(lag>=3) out.push({lv:'crit',t:'⚠️ <b>Số liệu dừng ở '+ds+'</b> (đã '+lag+' ngày chưa cập nhật). Tạm thời không dùng để báo cáo, chờ khu vực cập nhật.',adm:'file key (dừng '+ds+')'});
    else if(lag===2) out.push({lv:'warn',t:'⏳ <b>Số liệu đang dừng ở '+ds+'</b>, chưa có số ngày '+nxs+'. Số trên trang chưa phải mới nhất.',adm:'file key (dừng '+ds+')'}); }
  const R=dnDataRaw(); if(R&&R.stale) out.push({lv:'warn',t:'📄 <b>File nợ cần thu '+(R.tagged?'là tháng '+R.mon:'là file cũ')+'</b> (có số tới ngày '+R.nd+'), chưa có số tháng '+(now.getMonth()+1)+'. Phần cảnh báo nợ tạm ẩn.',adm:'DN cần thu tháng '+(now.getMonth()+1),dn:1});
  else if(R&&R.nd-R.today<3) out.push({lv:'warn',t:'📄 <b>File nợ cần thu chỉ có số tới '+R.nd+'/'+R.mon+'</b>, cảnh báo nợ các ngày sau đó chưa có.',adm:'DN cần thu (hết số từ '+(R.nd+1)+'/'+R.mon+')',dn:1});
  return out; }
function renderStale(){ const b=$('staleBar'); if(!b) return; const L=staleInfo(); if(!L.length){ b.hidden=true; b.innerHTML=''; return; }
  const adm=USER&&USER.role==='admin', need=L.map(x=>x.adm).filter(Boolean);
  b.hidden=false; b.innerHTML=L.map(x=>'<div class="stnote '+x.lv+'">'+x.t+'</div>').join('')+
    (adm?'<div class="stadm"><span>🔧 <b>Admin cần cập nhật:</b> '+need.join(' · ')+'</span>'+(L.some(x=>x.dn)?'<button type="button" class="btn" id="stDn">Tải file nợ</button>':'')+'</div>':'');
  const g=$('stDn'); if(g) g.onclick=()=>show('no'); }
/* ---------- v26: "Việc anh cần làm" – trang riêng QLKV. Nguyên tắc 80/20 (Pareto) + phân tích chênh lệch (variance) theo cây NET = GN NET − Rút gốc − RFW/khác ---------- */
const VAF=(v)=>v==null?'–':q4Fs('amt',v);
/* v26 · kênh bán & chi tiết kênh cho trang "Việc anh cần làm": so cùng kỳ tháng trước (vs. T-1 của Power BI) vì kênh chưa có MT tháng */
const vaG=(k,n)=>{ try{ return kv(k,n)||{}; }catch(e){ return {}; } };
const vaCK=v=>{ if(v.vs!=null&&v.vs>-1&&v.th!=null) return v.th/(1+v.vs); if(v.t1!=null){ const D=dataDays(); return v.t1*D.dd/D.dim; } return null; };   // cùng kỳ; khi -100% thì ước theo T-1 × ngày đã qua   // số cùng kỳ tháng trước
const vaLoss=v=>{ const c=vaCK(v); return c==null?0:(v.th||0)-c; };    // âm = hụt so cùng kỳ
const vaPctTxt=v=>v.vs==null?'':'<em class="'+(v.vs<0?'dn':'up')+'">'+(v.vs>0?'+':'')+nf0.format(v.vs*100)+'%</em>';
function vaChan(n){ return CH.map((c,i)=>{ const kh=vaG('c'+i+'khm',n), gn=vaG('c'+i+'gn',n), fo=vaG('c'+i+'form',n), cv=vaG('c'+i+'f2s',n);
  return {i,lab:c[1],col:c[2],kh,gn,fo,cv,loss:vaLoss(gn)}; }); }
function vaProg(n){ const L=[]; CHD.forEach((c,ci)=>c.progs.forEach((p,pi)=>{ const id='x'+ci+'_'+pi, inp=vaG(id+'in',n), cv=vaG(id+'cv',n), sa=vaG(id+'sale',n), kh=vaG(id+'khm',n);
    // chẩn đoán nút thắt: nguồn vào (form) giảm hay chuyển đổi giảm
    let why=''; if(kh.vs!=null&&kh.vs<0){ if(inp.vs!=null&&inp.vs<-0.1) why='thiếu nguồn '+p[4]; else if(cv.th!=null&&cv.t1!=null&&cv.th<cv.t1) why=p[5]+' giảm ('+pct1(cv.t1)+' → '+pct1(cv.th)+')'; else if(sa.vs!=null&&sa.vs<-0.1) why='Sale giảm '+nf0.format(-sa.vs*100)+'%'; else why='ít KH mới trong Sale'; }
    L.push({ch:c.lab,lab:p[1],inL:p[4],cvL:p[5],inp,cv,sa,kh,why,kloss:vaLoss(kh)}); })); return L; }
function vaChanTable(n,mini){ const C=vaChan(n), worst=C.filter(c=>c.loss<0).sort((a,b)=>a.loss-b.loss)[0];
  if(mini) return '<div class="vach">'+C.map(c=>'<span class="'+(worst&&c===worst?'w':'')+'"><i style="background:'+c.col+'"></i>'+esc(c.lab)+' <b>'+VAF(c.gn.th||0)+'</b> '+vaPctTxt(c.gn)+' · KHM '+fmt(c.kh.th||0)+'</span>').join('')+'</div>';
  return '<table class="vct"><thead><tr><th>Kênh</th><th>KHM</th><th>GN</th><th>GN chênh cùng kỳ</th><th>Form</th><th>F2S</th></tr></thead><tbody>'+
    C.map(c=>'<tr class="'+(worst&&c===worst?'w':'')+'"><td><i style="background:'+c.col+'"></i>'+esc(c.lab)+'</td><td class="num">'+fmt(c.kh.th)+' '+vaPctTxt(c.kh)+'</td><td class="num">'+VAF(c.gn.th||0)+' '+vaPctTxt(c.gn)+'</td><td class="num '+(c.loss<0?'dn':'up')+'">'+(c.loss==null?'–':(c.loss>0?'+':'')+VAF(c.loss))+'</td><td class="num">'+fmt(c.fo.th)+' '+vaPctTxt(c.fo)+'</td><td class="num">'+pct1(c.cv.th)+'<small> T-1 '+pct1(c.cv.t1)+'</small></td></tr>').join('')+'</tbody></table>'; }
function vaProgTable(n){ const P=vaProg(n);
  return '<table class="vct"><thead><tr><th>Kênh · chương trình</th><th>Nguồn vào</th><th>Chuyển đổi</th><th>Sale</th><th>KHM</th><th>Nút thắt</th></tr></thead><tbody>'+
    P.map(r=>'<tr class="'+(r.why?'w':'')+'"><td><small>'+esc(r.ch)+'</small> '+esc(r.lab)+'</td><td class="num">'+fmt(r.inp.th)+' <small>'+esc(r.inL)+'</small> '+vaPctTxt(r.inp)+'</td><td class="num">'+pct1(r.cv.th)+'<small> T-1 '+pct1(r.cv.t1)+'</small></td><td class="num">'+fmt(r.sa.th)+' '+vaPctTxt(r.sa)+'</td><td class="num">'+fmt(r.kh.th)+' '+vaPctTxt(r.kh)+'</td><td>'+(r.why?'<b class="dn">'+esc(r.why)+'</b>':'<span class="t-muted">ổn</span>')+'</td></tr>').join('')+'</tbody></table>'; }
function vaChanTodo(n){ const C=vaChan(n), w=C.filter(c=>c.loss<0).sort((a,b)=>a.loss-b.loss)[0]; if(!w) return null;
  const P=vaProg(n).filter(p=>p.ch===w.lab&&p.why).sort((a,b)=>(a.kloss||0)-(b.kloss||0))[0];
  return ['Kênh <b>'+esc(w.lab)+'</b> hụt GN <b>'+VAF(-w.loss)+'</b> so cùng kỳ ('+VAF(w.gn.th||0)+' '+vaPctTxt(w.gn)+')'+(P?' · nút thắt: <b>'+esc(P.lab)+' – '+esc(P.why)+'</b>':''),
    P&&/thiếu nguồn/.test(P.why)?'Kế hoạch tăng nguồn '+esc(P.inL)+' kênh '+esc(w.lab)+' (số lượng/ngày, ai làm)':P?'Danh sách '+esc(P.inL)+' chưa chuyển đổi, lý do rớt từng hồ sơ':'Số liệu kênh '+esc(w.lab)+' theo ngày',
    P&&/thiếu nguồn/.test(P.why)?'Giao chỉ tiêu nguồn theo ngày cho kênh '+esc(w.lab)+', kiểm tra mỗi tối':P?'Rà lại hồ sơ rớt, kèm TP gọi lại KH chưa chốt':'Theo dõi kênh '+esc(w.lab)+' hằng ngày']; }

function vaRow(n,p){ const g=k=>{ try{ return kv(k,n)||{}; }catch(e){ return {}; } };
  const net=g('net'), gn=g('gnn'), rg=g('rg'), kh=g('khm'), rf=g('rfw'), th=g('thu');
  const exp=v=>v.mt!=null?v.mt*p:null;
  const netGap=net.th!=null&&net.mt!=null?exp(net)-net.th:null;               // + = thiếu so nhịp thời gian
  const gnGap=gn.th!=null&&gn.mt!=null?exp(gn)-gn.th:0;                      // + = GN NET thiếu
  const rgOver=rg.th!=null&&rg.mt!=null?rg.th-exp(rg):0;                     // + = rút gốc cao hơn nhịp
  const other=netGap!=null?netGap-Math.max(0,gnGap)-Math.max(0,rgOver):0;     // phần còn lại: RFW, tất toán khác…
  const khGap=kh.th!=null&&kh.mt!=null?exp(kh)-kh.th:null;
  const weakCh=(()=>{ const w=vaChan(n).filter(c=>c.loss<0).sort((a,b)=>a.loss-b.loss)[0]; return w?{lab:w.lab,th:w.kh.th,mt:null}:null; })();
  const rfwBad=rf.th!=null&&rf.mt!=null&&rf.th>rf.mt, thuBad=dataDays().dd>=7&&th.th!=null&&th.mt!=null&&th.th<th.mt-0.03;
  const parts=[['gn',Math.max(0,gnGap)],['rg',Math.max(0,rgOver)],['ot',Math.max(0,other)]].sort((a,b)=>b[1]-a[1]);
  return {n,tp:(typeof NETTP!=='undefined'&&NETTP[n])||hsTP(n)||'',net,gn,rg,kh,rf,th,netGap,gnGap,rgOver,other,khGap,weakCh,rfwBad,thuBad,drv:netGap>0?parts[0][0]:null}; }
function vaData(){ const D=dataDays(), p=D.dd/D.dim; const R=POINTS.map(n=>vaRow(n,p));
  const gapTot=R.reduce((a,r)=>a+Math.max(0,r.netGap||0),0); const S=R.filter(r=>(r.netGap||0)>0).sort((a,b)=>b.netGap-a.netGap);
  let cum=0; S.forEach(r=>{ cum+=r.netGap; r.cum=gapTot?cum/gapTot:0; });
  let cut=S.findIndex(r=>r.cum>=0.8); if(cut<0) cut=S.length-1;
  const A=S.slice(0,cut+1), B=S.slice(cut+1), C=R.filter(r=>!((r.netGap||0)>0));
  R.forEach(r=>{ r.grp=A.includes(r)?'A':B.includes(r)?'B':'C'; r.dp=vaDeep(r,D); });
  const cc={}; S.forEach(r=>{ if(r.dp.con) cc[r.dp.con.k]=(cc[r.dp.con.k]||0)+1; }); const CN={vol:'thiếu khách',tick:'ticket nhỏ',rg:'rò rỉ KH (rút gốc)',ot:'RFW/giảm khác'};
  const Ccnt=Object.entries(cc).sort((a,b)=>b[1]-a[1]).map(([k,v])=>v+' PGD '+CN[k]).join(' · ');
  const Q=R.filter(r=>r.rfwBad&&r.grp!=='A');   // chất lượng: RFW vượt trần luôn phải xử lý, kể cả PGD đang đủ NET
  const drv={gn:0,rg:0,ot:0}; S.forEach(r=>{ drv.gn+=Math.max(0,r.gnGap); drv.rg+=Math.max(0,r.rgOver); drv.ot+=Math.max(0,r.other); });
  return {D,p,R,S,A,B,C,Q,gapTot,drv,Ccnt}; }
/* v26 · Phân tích sâu: khung từ sách quản trị/tài chính
   - Koch, The 80/20 Principle → số ít PGD & nguyên nhân tạo phần lớn khoảng thiếu
   - Goldratt, The Goal (TOC) → mỗi PGD chỉ có 1 điểm nghẽn, gỡ nó trước
   - McChesney/Covey, 4 Disciplines of Execution → chỉ số dẫn dắt (Form, Task) báo trước chỉ số kết quả (NET)
   - Grove, High Output Management → chỉ số đi cặp: NET phải đi cùng chất lượng (RFW, trễ hạn)
   - Reichheld, The Loyalty Effect → giữ chân KH (rút gốc) rẻ hơn tìm KH mới
   - Horngren, Cost Accounting → phân tích chênh lệch lượng × giá: GN = số HĐ × ticket */
const vaCk=(v,p)=>{ if(v.th==null) return null; if(v.vs!=null&&v.vs>-1) return v.th/(1+v.vs); return v.t1!=null?v.t1*p:null; };
function vaDeep(r,D){ const p=D.dd/D.dim, left=Math.max(1,D.dim-D.dd), g=k=>vaG(k,r.n);
  const kh=g('khm'), kq=g('khql'), gn=r.gn, tre=g('tre');
  // về đích (run-rate)
  const cur=r.net.th!=null?r.net.th/D.dd:null, need=r.net.mt!=null&&r.net.th!=null?(r.net.mt-r.net.th)/left:null, t1d=r.net.t1!=null?r.net.t1/30:null;
  // GN = số HĐ × ticket (so cùng kỳ T-1)
  const N=(kh.th||0)+(kq.th||0), Nck=(vaCk(kh,p)||0)+(vaCk(kq,p)||0), G=gn.th||0, Gck=vaCk(gn,p);
  let vol=null, tick=null, tk=null, tkck=null;
  if(Gck!=null&&Nck>=5&&N>=5){ tk=G/N; tkck=Gck/Nck; vol=(N-Nck)*tkck; tick=(tk-tkck)*N; }
  // dẫn dắt: Form các kênh, Task MKT
  const F=CH.reduce((o,c,i)=>{ const v=g('c'+i+'form'); o.th+=v.th||0; o.ck+=vaCk(v,p)||0; return o; },{th:0,ck:0});
  const task=g('x1_0pre'), taskR=task.mt?(task.th||0)/(task.mt*p):null;
  // giữ chân
  const rgCk=vaCk(r.rg,p), rgUp=rgCk?(r.rg.th||0)/rgCk-1:null;
  // điểm nghẽn duy nhất (TOC): chọn tác động lớn nhất tính bằng tiền
  const C=[];
  if(vol!=null&&vol<0) C.push({k:'vol',v:-vol,t:'Thiếu khách: số HĐ giải ngân '+fmt(N)+' vs cùng kỳ '+fmt(Nck)+' ('+(Nck?nf0.format((N/Nck-1)*100):'–')+'%)'});
  if(tick!=null&&tick<0) C.push({k:'tick',v:-tick,t:'Ticket nhỏ: '+nf1.format(tk)+' tr/HĐ vs cùng kỳ '+nf1.format(tkck)+' tr'});
  if(r.rgOver>0) C.push({k:'rg',v:r.rgOver,t:'Rò rỉ KH: rút gốc vượt nhịp '+VAF(r.rgOver)+(rgUp!=null?' ('+(rgUp>0?'+':'')+nf0.format(rgUp*100)+'% cùng kỳ)':'')});
  if(r.other>0) C.push({k:'ot',v:r.other,t:'NET bị kéo ngoài GN/rút gốc '+VAF(r.other)+' (RFW, giảm khác)'});
  C.sort((a,b)=>b.v-a.v);
  return {cur,need,t1d,left,N,Nck,G,Gck,vol,tick,tk,tkck,F,task,taskR,rgUp,tre,con:r.netGap>0?C[0]:null}; }
const VABOOK={pareto:'80/20 · Koch',toc:'Điểm nghẽn · Goldratt',lead:'Chỉ số dẫn dắt · 4DX',pair:'Chỉ số đi cặp · Grove',keep:'Giữ chân KH · Reichheld',var:'Lượng × giá · Horngren',run:'Về đích · run-rate'};
function vaWarn(X){ const W=[], D=X.D;
  X.R.forEach(r=>{ const d=r.dp, nm='<b>'+esc(short(r.n))+'</b>';
    // 1. về đích không khả thi nếu giữ nhịp hiện tại
    // 2. chỉ số đi cặp: NET đủ nhưng chất lượng xấu đi
    if(r.grp!=='A'&&(r.rfwBad||(D.dd>=7&&d.tre.th!=null&&d.tre.mt!=null&&d.tre.th>d.tre.mt+0.03)))
      W.push({lv:'crit',b:'pair',s:500,h:nm+': NET '+(r.netGap>0?'thiếu ít':'đủ nhịp')+' nhưng '+(r.rfwBad?'%RFW '+pct2(r.rf.th)+' vượt trần '+pct2(r.rf.mt):'trễ hạn '+pct1(d.tre.th)+' > MT '+pct1(d.tre.mt)),a:'Tăng trưởng đang trả bằng chất lượng: kiểm tra hồ sơ GN mới gần đây, siết thẩm định'});
    // 3. dẫn dắt: nguồn Form giảm mạnh → GN 1–2 tuần tới sẽ giảm, kể cả PGD đang đủ nhịp
    if(d.F.ck>20&&d.F.th<d.F.ck*0.75) W.push({lv:r.grp==='C'?'warn':'crit',b:'lead',s:(d.F.ck-d.F.th)*2,h:nm+': Form '+fmt(d.F.th)+' vs cùng kỳ '+fmt(d.F.ck)+' ('+nf0.format((d.F.th/d.F.ck-1)*100)+'%)',a:'Nguồn vào giảm thì 1–2 tuần nữa GN giảm: giao chỉ tiêu Form/ngày ngay từ hôm nay'});
    if(d.taskR!=null&&d.taskR<0.7&&D.dd>=3) W.push({lv:'warn',b:'lead',s:(1-d.taskR)*100,h:nm+': Task MKT '+fmt(d.task.th)+'/'+fmt(d.task.mt)+' – mới đạt '+pct0(d.taskR)+' nhịp',a:'Task là hành động tạo ra Form: nhắc TP chia Task theo ngày cho từng CV'});
    // 4. giữ chân
    if(r.rgOver>0&&d.rgUp!=null&&d.rgUp>0.3&&vaCk(r.rg,X.p)>=30) W.push({lv:'warn',b:'keep',s:r.rgOver,h:nm+': rút gốc '+VAF(r.rg.th)+', +'+nf0.format(d.rgUp*100)+'% so cùng kỳ',a:'Gọi KH vừa tất toán hỏi lý do; mời tái vay KH sắp tất toán trước khi họ đi'});
    // 5. lượng × giá: ticket co lại
    if(d.tick!=null&&d.tick<0&&d.vol!=null&&-d.tick>Math.abs(d.vol)&&-d.tick>30) W.push({lv:'warn',b:'var',s:-d.tick,h:nm+': GN hụt do <b>ticket nhỏ</b> ('+nf1.format(d.tk)+' vs '+nf1.format(d.tkck)+' tr/HĐ), mất '+VAF(-d.tick),a:'Rà lại định giá tài sản & tư vấn khoản vay tối đa; ưu tiên KH quay lại có hạn mức cao'}); });
  const RR=X.A.filter(r=>r.dp.need>0&&(r.dp.cur==null||r.dp.cur<r.dp.need*0.5));
  if(RR.length) W.push({lv:'crit',b:'run',s:1e6,h:'<b>'+RR.length+' PGD nhóm A</b> đang chạy dưới nửa nhịp cần để về đích: '+RR.map(r=>esc(short(r.n).replace(/^(GLI|KTM) /,''))+' cần '+VAF(r.dp.need)+'/ngày (đang '+VAF(r.dp.cur)+')').join(' · '),a:'Họp riêng từng TP trong hôm nay, chốt kế hoạch GN + giữ chân theo ngày; không chờ review tuần'});
  const rank={crit:0,warn:1}; return W.sort((a,b)=>rank[a.lv]-rank[b.lv]||b.s-a.s); }
function vaCore(X){ const D=X.D, R0={n:REGION}; const net=vaG('net',REGION), left=Math.max(1,D.dim-D.dd);
  const need=net.mt!=null&&net.th!=null?(net.mt-net.th)/left:null, cur=net.th!=null?net.th/D.dd:null;
  const rd=vaDeep(Object.assign(vaRow(REGION,X.p)),D), ck=net.vs;
  const S=[];
  S.push('<b>Về đích:</b> NET khu vực '+VAF(net.th)+' / MT '+VAF(net.mt)+'. Cần <b>'+VAF(need)+'/ngày</b> trong '+left+' ngày còn lại'+(cur!=null?', '+D.dd+' ngày qua '+VAF(cur)+'/ngày':'')+'.'+(ck!=null?' So cùng kỳ T-1: <b class="'+(ck>=0?'up':'dn')+'">'+(ck>0?'+':'')+VAF(ck)+'</b>'+(ck>=0?' (đầu tháng âm là bình thường, đang tốt hơn tháng trước)':' (đang kém hơn tháng trước)')+'.':'')+(net.t1!=null&&net.mt&&net.t1>0&&net.mt/net.t1>3?' ⚠️ MT gấp <b>'+nf0.format(net.mt/net.t1)+' lần</b> NET cả tháng 11 ('+VAF(net.t1)+') – không thể về đích nếu chỉ làm như tháng trước.':''));
  if(X.gapTot>0) S.push('<b>80/20:</b> '+X.A.length+'/12 PGD ('+X.A.map(r=>esc(short(r.n).replace(/^(GLI|KTM) /,''))).join(', ')+') tạo '+pct0(X.A.reduce((a,r)=>a+r.netGap,0)/X.gapTot)+' khoảng thiếu. Thời gian của anh dồn vào nhóm này.');
  if(rd.vol!=null) S.push('<b>Lượng × giá (GN NET KV):</b> '+VAF(rd.G)+' vs cùng kỳ '+VAF(rd.Gck)+' → do <b>số HĐ</b> '+(rd.vol>=0?'+':'')+VAF(rd.vol)+' ('+fmt(rd.N)+' vs '+fmt(rd.Nck)+' HĐ), do <b>ticket</b> '+(rd.tick>=0?'+':'')+VAF(rd.tick)+' ('+nf1.format(rd.tk)+' vs '+nf1.format(rd.tkck)+' tr/HĐ). '+(Math.abs(rd.vol)>Math.abs(rd.tick)?'Vấn đề lõi là <b>thiếu khách</b>, không phải khoản vay nhỏ.':'Vấn đề lõi là <b>ticket nhỏ</b>, không phải thiếu khách.'));
  const C=X.Ccnt; if(C) S.push('<b>Điểm nghẽn phổ biến (TOC):</b> '+C+'.');
  return S; }

const VADRV={gn:'Thiếu giải ngân NET',rg:'Rút gốc vượt nhịp',ot:'RFW / tất toán khác kéo NET'};
function vaTodo(r,X){ const L=[];   // [vấn đề, anh cần gì từ PGD, anh làm gì]
  if(r.drv==='gn') L.push(['GN NET thiếu <b>'+VAF(r.gnGap)+'</b> so nhịp ('+VAF(r.gn.th)+' / MT '+VAF(r.gn.mt)+')'+(r.dp&&r.dp.vol!=null?' · so cùng kỳ: số HĐ '+(r.dp.vol>=0?'+':'')+VAF(r.dp.vol)+', ticket '+(r.dp.tick>=0?'+':'')+VAF(r.dp.tick):''),
    'Danh sách KH tiềm năng & KH đáo hạn có thể tái vay, kế hoạch GN từng ngày đến hết tuần'+(r.weakCh?' · kênh hụt nhất: <b>'+esc(r.weakCh.lab)+'</b>':''),
    'Gọi TP chốt số GN theo ngày; dồn nguồn khách'+(r.weakCh?' kênh '+esc(r.weakCh.lab):'')+'; duyệt nhanh hồ sơ tồn']);
  if(r.drv==='rg'||(r.rgOver>0&&r.drv!=='rg'&&r.rgOver>=0.3*(r.netGap||0))) L.push(['Rút gốc cao hơn nhịp <b>'+VAF(r.rgOver)+'</b> ('+VAF(r.rg.th)+' / trần '+VAF(r.rg.mt)+')',
    'Danh sách HĐ đã & sắp tất toán trong tuần, lý do tất toán (trả hết, chuyển nơi khác, cần vốn…)',
    'Chỉ đạo giữ chân: mời tái vay/topup KH sắp tất toán; xem KH tất toán sớm có rơi vào đối thủ không']);
  if(r.drv==='ot') L.push(['NET bị kéo <b>'+VAF(r.other)+'</b> ngoài GN và rút gốc (RFW, khoản giảm khác)',
    'Danh sách KH B0–B1 & khoản quá hạn đang treo; số back roll trong ngày',
    'Đôn thu B0–B1 theo ngày; kiểm tra lại các khoản giảm dư nợ bất thường']);
  { const c=vaChanTodo(r.n); if(c&&r.netGap>0) L.splice(1,0,c); }
  if(r.rfwBad) L.push(['%RFW <b>'+pct2(r.rf.th)+'</b> vượt trần '+pct2(r.rf.mt),
    'Danh sách KH quá hạn theo nhóm nợ, người phụ trách từng KH',
    '<b>Không đánh đổi chất lượng lấy NET</b>: ưu tiên thu hồi trước khi đẩy GN mới']);
  if(r.thuBad) L.push(['TLT thu DPD0 <b>'+pct1(r.th.th)+'</b> thấp hơn MT '+pct1(r.th.mt),
    'Lịch thu nợ đến hạn 3 ngày tới', 'Nhắc TP chia lịch gọi nhắc trước hạn 1–2 ngày']);
  if(!L.length&&r.khGap>0) L.push(['KH mới chậm nhịp '+nf0.format(Math.round(r.khGap))+' KH','Danh sách KH hẹn ra PGD','Đẩy kênh '+esc((r.weakCh||{}).lab||'yếu nhất')]);
  return L; }
function vaCard(r,i,X){ const T=vaTodo(r,X), urg=r.grp==='A'?'crit':r.rfwBad?'crit':'warn';
  return '<div class="vac '+r.grp.toLowerCase()+'"><div class="vah"><span class="var">'+(i+1)+'</span>'+tpImg(r.n,'va')+'<div class="van"><b>'+esc(short(r.n))+'</b><small>'+esc(r.tp)+'</small></div>'+
    '<div class="vam"><span class="pill '+urg+'">NET '+VAF(r.net.th)+' / nhịp '+VAF(r.net.mt*X.p)+'</span>'+(r.netGap>0?'<small>thiếu <b>'+VAF(r.netGap)+'</b>'+(r.cum!=null?' · lũy kế '+pct0(r.cum)+' khoảng thiếu KV':'')+'</small>':'<small>đủ nhịp NET</small>')+'</div></div>'+
    (r.dp.con?'<div class="vadrv"><span class="vbk">'+VABOOK.toc+'</span> Điểm nghẽn: <b>'+r.dp.con.t+'</b></div>':'')+(r.dp.need>0?'<div class="vadrv"><span class="vbk">'+VABOOK.run+'</span> Cần <b>'+VAF(r.dp.need)+'/ngày</b> × '+r.dp.left+' ngày · đang '+VAF(r.dp.cur)+'/ngày'+(r.dp.t1d!=null?' · T11 bình quân '+VAF(r.dp.t1d)+'/ngày':'')+'</div>':'')+vaChanTable(r.n,1)+
    '<div class="vat">'+T.map(t=>'<div class="vit"><div class="vq">'+t[0]+'</div><div class="vk"><span>Anh cần từ PGD</span><div>'+t[1]+'</div></div><div class="vk do"><span>Anh làm</span><div>'+t[2]+'</div></div></div>').join('')+'</div></div>'; }
function vaPareto(X){ if(!X.S.length) return ''; const mx=X.S[0].netGap;
  return '<div class="vapr">'+X.S.map(r=>'<div class="vprow '+r.grp.toLowerCase()+'"><span class="vpn">'+esc(short(r.n))+'</span><span class="vpb"><i style="width:'+Math.max(3,r.netGap/mx*100)+'%"></i></span><span class="vpv num">'+VAF(r.netGap)+'</span><span class="vpc num">'+pct0(r.cum)+'</span></div>').join('')+
    '<div class="vprow hd"><span></span><span class="t-muted">khoảng thiếu NET so nhịp</span><span class="t-muted">thiếu</span><span class="t-muted">lũy kế</span></div></div>'; }
function renderVA(){ const box=$('vaBox'); if(!box) return; if(!(USER&&USER.role==='admin')){ box.innerHTML='<div class="panel"><p class="t-muted">Trang này chỉ dành cho QLKV.</p></div>'; return; }
  const X=vaData(), D=X.D, sh=X.gapTot?X.A.reduce((a,r)=>a+r.netGap,0)/X.gapTot:0, dt=X.drv.gn+X.drv.rg+X.drv.ot||1;
  const top3=[...X.A,...X.Q].slice(0,3).map(r=>{ const t=vaTodo(r,X)[0]; return t?'<li><b>'+esc(short(r.n))+'</b>: '+t[2]+'</li>':''; }).join('');
  box.innerHTML='<div class="panel vahead"><div><h2>Việc anh cần làm · '+esc(META.asof||'')+'</h2><p class="t-muted">Đã qua '+D.dd+'/'+D.dim+' ngày ('+pct0(X.p)+' thời gian tháng '+D.mm+') · so số thực hiện với nhịp thời gian. Nguyên tắc <b>80/20</b>: tập trung vào số ít PGD tạo ra phần lớn khoảng thiếu NET.</p></div></div>'+
    '<div class="panel vacore"><div class="ph"><h2>🎯 Cái lõi hôm nay</h2></div><ol>'+vaCore(X).map(t=>'<li>'+t+'</li>').join('')+'</ol></div>'+
    (W=>'<div class="panel"><div class="ph"><h2>🚨 Cảnh báo cho anh <small class="t-muted">('+W.filter(w=>w.lv==="crit").length+' đỏ · '+W.filter(w=>w.lv==="warn").length+' cam)</small></h2></div><div class="vaw">'+(W.slice(0,10).map(w=>'<div class="vwi '+w.lv+'"><span class="vbk">'+VABOOK[w.b]+'</span><div class="vwh">'+w.h+'</div><div class="vwa">→ '+w.a+'</div></div>').join('')||'<p class="t-muted">Không có cảnh báo.</p>')+(W.length>10?'<p class="t-muted">+'+(W.length-10)+' cảnh báo nhỏ hơn.</p>':'')+'</div></div>')(vaWarn(X))+
    '<div class="grid2 va2"><div class="panel"><div class="ph"><h2>80/20 · Ai tạo ra khoảng thiếu NET</h2></div>'+
      (X.gapTot>0?'<p class="vabig"><b>'+X.A.length+'/12 PGD</b> tạo ra <b>'+pct0(sh)+'</b> khoảng thiếu NET của khu vực ('+VAF(X.gapTot)+'). Làm với nhóm này trước.</p>'+vaPareto(X):'<p class="vabig">🎉 Cả 12 PGD đang đủ nhịp Tăng NET.</p>')+'</div>'+
    '<div class="panel"><div class="ph"><h2>Khoảng thiếu NET đến từ đâu</h2></div><div class="vadt">'+
      [['gn','Thiếu GN NET'],['rg','Rút gốc vượt nhịp'],['ot','RFW / giảm khác']].map(([k,l])=>'<div><span>'+l+'</span><b class="num">'+VAF(X.drv[k])+'</b><i style="width:'+(X.drv[k]/dt*100)+'%"></i><small>'+pct0(X.drv[k]/dt)+'</small></div>').join('')+'</div>'+
      '<h4 class="vah4">3 việc anh làm hôm nay</h4><ol class="vatop">'+(top3||'<li>Không có việc gấp, giữ nhịp và theo dõi chất lượng.</li>')+'</ol></div></div>'+
    '<div class="vafull"><div class="panel"><div class="ph"><h2>Kênh bán · toàn khu vực</h2></div>'+vaChanTable(REGION)+'<p class="foot">Kênh chưa có MT tháng nên so với <b>cùng kỳ tháng trước</b>. Dòng tô đỏ = kênh hụt GN nhiều nhất.</p></div>'+
    '<div class="panel"><div class="ph"><h2>Chi tiết kênh · nút thắt ở đâu</h2></div>'+vaProgTable(REGION)+'<p class="foot">Nút thắt: KHM giảm vì <b>thiếu nguồn</b> (Form/AppForm/QO giảm &gt;10%) hay vì <b>chuyển đổi</b> thấp hơn T-1.</p></div></div>'+
    '<h3 class="q4h">🔴 Nhóm A · làm trước <small>('+X.A.length+' PGD = '+pct0(sh)+' khoảng thiếu NET)</small></h3><div class="vacs">'+(X.A.map((r,i)=>vaCard(r,i,X)).join('')||'<p class="t-muted">Không có.</p>')+'</div>'+
    (X.Q.length?'<h3 class="q4h">⚠️ Chất lượng · xử lý song song <small>(RFW vượt trần, dù NET đủ hoặc thiếu ít)</small></h3><div class="vacs">'+X.Q.map((r,i)=>vaCard(r,i,X)).join('')+'</div>':'')+
    '<h3 class="q4h">🟠 Nhóm B · giao TP tự xử lý, anh kiểm tra cuối tuần <small>('+X.B.length+' PGD)</small></h3><div class="vab">'+(X.B.map(r=>'<span class="pill warn">'+esc(short(r.n))+' · thiếu '+VAF(r.netGap)+(r.drv?' · '+VADRV[r.drv].toLowerCase():'')+'</span>').join(' ')||'<span class="t-muted">Không có.</span>')+'</div>'+
    '<h3 class="q4h">🟢 Nhóm C · đủ nhịp NET, chỉ cần ghi nhận <small>('+X.C.length+' PGD)</small></h3><div class="vab">'+(X.C.map(r=>'<span class="pill good">'+esc(short(r.n))+' · NET '+VAF(r.net.th)+'</span>').join(' ')||'<span class="t-muted">Chưa có.</span>')+'</div>'+
    '<p class="foot">Cách tính: nhịp = MT tháng × số ngày đã qua / số ngày trong tháng. Khoảng thiếu NET = nhịp − thực hiện, tách thành phần thiếu GN NET, rút gốc vượt nhịp và phần còn lại (RFW, giảm khác). Nhóm A = các PGD cộng dồn đến 80% tổng khoảng thiếu (Pareto). RFW vượt trần luôn được đưa lên vì không đánh đổi chất lượng lấy NET.</p><div class="panel vabooks"><h4>Khung phân tích dùng trong trang</h4><ul><li><b>80/20 – Richard Koch, <i>The 80/20 Principle</i>:</b> số ít PGD/nguyên nhân tạo phần lớn kết quả → xếp nhóm A/B/C.</li><li><b>Điểm nghẽn – Eliyahu Goldratt, <i>The Goal</i>:</b> hệ thống chỉ chạy nhanh bằng khâu chậm nhất → mỗi PGD chỉ chỉ ra 1 điểm nghẽn, quy ra tiền.</li><li><b>Chỉ số dẫn dắt – McChesney, Covey &amp; Huling, <i>The 4 Disciplines of Execution</i>:</b> NET là chỉ số kết quả (biết khi đã muộn); Form, Task là chỉ số dẫn dắt (báo trước 1–2 tuần).</li><li><b>Chỉ số đi cặp – Andy Grove, <i>High Output Management</i>:</b> mỗi chỉ tiêu số lượng phải đi cùng chỉ tiêu chất lượng → NET đi cùng RFW, trễ hạn.</li><li><b>Giữ chân – Frederick Reichheld, <i>The Loyalty Effect</i>:</b> giữ KH cũ rẻ hơn tìm KH mới → rút gốc là rò rỉ cần chặn.</li><li><b>Lượng × giá – Horngren, <i>Cost Accounting</i>:</b> tách chênh lệch GN thành do số HĐ và do ticket.</li></ul></div>'; }
function render(){ if(!booted) return; syncBar(); try{ renderStale(); }catch(e){} ({tc:renderTC,va:renderVA,kd:renderKD,dkm:()=>renderBot('dkm'),vpk:()=>renderBot('vpk'),tq:renderOverview,hs:()=>{renderHS();renderHSPro();},xh:()=>{renderXH();renderHeat();},kt:renderKT,dn:renderDN,tt:renderTT,ck:renderCK,hd:renderHD,bb:renderBB,gn:renderGN,kn:renderKN,pt:renderPT,dt:renderDT,mb:renderMB,q4:renderQ4,ht:renderHT,nr:renderNR,rm:renderRM,raw:renderRaw,nk:renderNK,cb:renderCB,no:renderNO})[view](); if(view==='hs') renderNotes(); if($('hsTbl')) $('hsTbl').classList.toggle('nohist',!HIST.length); const sec=$('v-'+view); if(sec){ sec.querySelectorAll('.tiles').forEach(t=>t.style.setProperty('--n',t.children.length)); countUp(sec); tilt(sec); } }
/* ---------- v28 (23/12): nhom "Dieu hanh" (chi Admin) - HUD / Van phong cua bot Meo hien ngay trong KPI55.
   KPI55 xin Apps Script 1 "ve" dung 1 lan (song 5 phut) -> khung mo BOT_URL/webhook/dh/vao?t=ve&p=trang -> bot hoi lai Apps Script, dung Admin moi cho vao.
   Khong phai go mat khau HUD; link sslip.io cu van dung lam du phong. ---------- */
const BOT_PAGES={dkm:{name:'Điều khiển Mèo'},vpk:{name:'Văn phòng KV 5.5'}};
function botBase(){ const C=window.KPI_CONFIG||{}; return String(C.BOT_URL||'').replace(/\/+$/,''); }
async function botLink(v){ const j=await window.kpiApi('dhTicket',{}); if(!/^[a-f0-9]{64}$/.test(String(j.t||''))) throw new Error('Không nhận được vé vào bot'); return botBase()+'/webhook/dh/vao?t='+j.t+'&p='+encodeURIComponent(v); }
/* Gon: khong the tieu de - 2 nut nho tren thanh dau trang, khung bot chiem tron chieu cao con lai */
function botActs(v){ const a=$('botActs'); if(!a) return; a.innerHTML='<button type="button" class="btn" id="botReload">Làm mới</button><button type="button" class="btn" id="botTab">Mở tab mới</button>';
  $('botReload').onclick=()=>renderBot(v,true);
  $('botTab').onclick=async()=>{ const w=window.open('about:blank','_blank'); try{ const u=await botLink(v); if(w){ w.opener=null; w.location.href=u; } else location.href=u; }catch(e){ if(w) w.close(); toast(e.message); } }; }
async function renderBot(v,force){ const box=document.querySelector('.botBox[data-bot="'+v+'"]'); if(!box) return; const P=BOT_PAGES[v];
  if(!(USER&&USER.role==='admin')){ box.innerHTML='<div class="panel"><p>Chỉ Admin xem được trang này.</p></div>'; return; }
  if(!botBase()){ box.innerHTML='<div class="panel"><p>Chưa cài địa chỉ bot (BOT_URL trong config.js).</p></div>'; return; }
  botActs(v);
  if(!force&&box.dataset.open==='1') return; box.dataset.open='1';
  box.innerHTML='<div class="botmsg" data-bot-msg>Đang mở '+esc(P.name)+'…</div>';
  try{ const u=await botLink(v); const m=box.querySelector('[data-bot-msg]'); if(!m) return; const f=document.createElement('iframe'); f.className='botFrame'; f.title=P.name; f.src=u; m.replaceWith(f); }
  catch(e){ const m=box.querySelector('[data-bot-msg]'); if(m) m.textContent='Chưa mở được: '+e.message+'. Anh bấm Làm mới hoặc Mở tab mới.'; box.dataset.open=''; } }
/* ---------- v27: "Báo cáo kinh doanh" – bộ 14 slide Mèo dựng từ Power BI mỗi sáng (chỉ Admin), xem / trình chiếu toàn màn hình ---------- */
let KD=null, KDload=false, KDerr='';
async function kdFetch(force){ if(KDload||!window.kpiApi) return; KDload=true; KDerr=''; renderKD();
  try{ const j=await window.kpiApi('bckd',{op:'get'}); KD=j.html?{html:j.html,date:j.date||'',at:j.at||''}:null; if(!KD) KDerr='Chưa có báo cáo. Mèo tự đẩy lên mỗi khi Power BI có số mới.'; }
  catch(e){ KDerr=e.message; } KDload=false; if(view==='kd') renderKD(); }
function kdFs(){ const f=$('kdFrame'); if(!f) return; const d=document; if(d.fullscreenElement||d.webkitFullscreenElement){ (d.exitFullscreen||d.webkitExitFullscreen).call(d); return; }
  (f.requestFullscreen||f.webkitRequestFullscreen||function(){ toast('Trình duyệt không hỗ trợ toàn màn hình'); }).call(f); try{ f.contentWindow.focus(); }catch(e){} }
function kdOpen(){ if(!KD) return; const w=window.open('','_blank'); if(!w){ toast('Trình duyệt chặn mở tab mới'); return; } w.document.open(); w.document.write(KD.html); w.document.close(); }
/* v30 (24/12): trang gon - nut len thanh dau trang, slide vua khit man hinh; o "Cam ket & hanh dong" mo khung ben phai (trang ck cua bot) */
let KDslide=0, KDgo=null;
function kdActs(){ const a=$('botActs'); if(!a) return;
  a.innerHTML=(KD?'<span class="kdmeta">Số '+esc(KD.date.slice(8,10)+'/'+KD.date.slice(5,7))+(KD.at?' · '+esc(KD.at.slice(0,5)):'')+'</span>':'')+
    '<button type="button" class="btn primary" id="kdCk">✍ Cam kết & hành động</button><button type="button" class="btn" id="kdRe" title="Tải lại bộ slide">Làm mới</button>'+
    '<button type="button" class="btn" id="kdTab"'+(KD?'':' disabled')+'>Mở tab mới</button><button type="button" class="btn" id="kdFs"'+(KD?'':' disabled')+'>⛶ Trình chiếu</button>';
  $('kdCk').onclick=()=>kdCkOpen(); $('kdRe').onclick=()=>{ KDgo={i:KDslide}; KD=null; KDerr=''; kdFetch(true); };
  $('kdFs').onclick=kdFs; $('kdTab').onclick=kdOpen; }
function renderKD(){ const box=$('kdBox'); if(!box) return;
  if(!(USER&&USER.role==='admin')){ box.innerHTML='<div class="panel"><p>Chỉ Admin xem được trang này.</p></div>'; return; }
  kdActs();
  if(!KD&&!KDload&&!KDerr){ kdFetch(); return; }
  if(!KD){ box.innerHTML='<div class="botmsg">'+esc(KDerr||'Đang tải báo cáo…')+'</div>'; return; }
  box.innerHTML='<div class="kdWrap"><iframe id="kdFrame" title="Báo cáo kinh doanh" sandbox="allow-scripts allow-modals" allow="fullscreen" allowfullscreen></iframe></div><p class="kdhint">Lật slide: ← → hoặc chạm trái/phải · F: toàn màn hình · Esc: thoát</p>';
  const f=$('kdFrame'); f.onload=()=>{ if(KDgo){ try{ f.contentWindow.postMessage(Object.assign({bckd:'go'},KDgo),'*'); }catch(e){} KDgo=null; } }; f.srcdoc=KD.html; }
function kdCkOpen(){ let d=$('kdCkDrawer');
  if(!d){ d=document.createElement('aside'); d.id='kdCkDrawer'; d.className='ckdrawer'; d.setAttribute('aria-label','Cam kết & hành động');
    d.innerHTML='<div class="ckhead"><b>Cam kết & hành động</b><button type="button" class="btn" id="kdCkX" aria-label="Đóng">✕</button></div><div class="ckbody" id="kdCkBody"></div>';
    document.body.appendChild(d); $('kdCkX').onclick=kdCkClose; }
  d.hidden=false; document.body.classList.add('ckopen'); const b=$('kdCkBody');
  if(b.dataset.open==='1') return; b.dataset.open='1'; b.innerHTML='<div class="botmsg">Đang mở…</div>';
  botLink('ck').then(u=>{ const f=document.createElement('iframe'); f.className='ckFrame'; f.title='Cam kết & hành động'; f.src=u; b.innerHTML=''; b.appendChild(f); })
    .catch(e=>{ b.dataset.open=''; b.innerHTML='<div class="botmsg">Chưa mở được: '+esc(e.message)+'. Anh bấm lại nút.</div>'; }); }
function kdCkClose(){ const d=$('kdCkDrawer'); if(d) d.hidden=true; document.body.classList.remove('ckopen'); }
window.addEventListener('message',e=>{ const m=e.data||{};
  if(m.bckd==='slide'&&typeof m.i==='number'){ KDslide=m.i; return; }
  if(m.dh==='ckSaved'&&botBase()&&e.origin===new URL(botBase()).origin){ KDgo={id:'hanhdong'}; KD=null; KDerr=''; kdFetch(true); toast('Đã lưu, slide Cam kết đã cập nhật'); } });
function show(v){ if(v==='vpn') v='dkm'; const changed=view!==v; view=v; document.body.classList.toggle('botview',v==='dkm'||v==='vpk'||v==='kd'); document.body.classList.toggle('kdview',v==='kd'); document.body.classList.toggle('tcview',v==='tc'); if(v!=='kd') kdCkClose();
  document.querySelectorAll('.navbtn').forEach(b=>b.setAttribute('aria-current',b.dataset.v===v?'page':'false'));
  document.querySelectorAll('.bn').forEach(b=>b.setAttribute('aria-current',(b.dataset.grp||'').split(' ').includes(v)?'page':'false'));
  document.querySelectorAll('section.view').forEach(s=>s.hidden=s.id!=='v-'+v);
  $('pageTitle').textContent=PAGES[v]||''; document.title=(PAGES[v]||'KPI')+' · KPI Khu vực 5.5';
  $('shell').classList.remove('open'); railMark(); railClose(); try{localStorage.setItem('kpi55-view',v);}catch(e){} render(); if(changed) window.scrollTo(0,0); }
$('pick').addEventListener('change',e=>{sel=+e.target.value; render();});
$('rawPick').addEventListener('change',renderRaw);
document.querySelectorAll('.navbtn,.bn[data-v]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.v)));
$('copyBtn').addEventListener('click',copyReport);
const toggleMenu=o=>$('shell').classList.toggle('open',o);
$('menuBtn').addEventListener('click',()=>toggleMenu(true)); $('moreBtn').addEventListener('click',()=>toggleMenu(true)); $('scrim').addEventListener('click',()=>toggleMenu(false));
document.addEventListener('keydown',e=>{ if(e.key==='Escape') toggleMenu(false); });

/* ---------- v32 (24/12): TRANG CHÍNH realtime (chỉ Admin) ----------
   Số hôm nay: Apps Script action 'rt' (tab BC ngày + back roll FCIS do Mèo đẩy). Số tháng, MT: dữ liệu KPI55 đang có (file key, T-1).
   Mục tiêu ngày mặc định = công thức Mèo gửi nhóm: phần còn thiếu của tháng / số ngày còn lại kể cả hôm nay. RFW so MT cả tháng.
   Back roll: ưu tiên FCIS hôm nay, chưa có thì dùng số PGD nhập. NET hôm nay = GNN + back roll − đóng HĐ (như BC ngày). Không cộng vào NET tháng. */
const TC={rt:null,err:'',busy:false,t:0,s:{mt:'meo',so:'fix',gn:50,gg:100,gr:70}};
try{ Object.assign(TC.s,JSON.parse(localStorage.getItem('kpi55-tc')||'{}')); }catch(e){}
const TCO=['02','03','72','98','247','399','475','849','214','271','632','828'], TCL=['NET','GN NET','KHM','HĐMM'];
const tcSave=()=>{ try{ localStorage.setItem('kpi55-tc',JSON.stringify(TC.s)); }catch(e){} };
const tcF=(v,k)=>(Math.round(v*10**(k||0))<0?'−':'')+Math.abs(v).toLocaleString('vi-VN',{maximumFractionDigits:k||0});
const tcF1=v=>tcF(v,Math.abs(v)<100?1:0);
const tcCode=n=>(String(n).match(/\.\s*(\d+)/)||[])[1]||'';
const tcHM=t=>new Date(t).toLocaleTimeString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit'});
async function tcFetch(fresh){ if(TC.busy||!window.kpiApi||!isAdm()) return; TC.busy=true; if(view==='tc') tcDraw();
  try{ TC.rt=await window.kpiApi('rt',{fresh:!!fresh}); TC.err=''; }
  catch(e){ TC.err=e.message||'Không tải được số trong ngày'; }
  finally{ TC.busy=false; TC.t=Date.now(); if(view==='tc') tcDraw(); } }
$('refreshBtn').addEventListener('click',()=>{ if(view==='tc') tcFetch(true); });
setInterval(()=>{ if(view==='tc'&&!document.hidden&&Date.now()-TC.t>290e3) tcFetch(); },20e3);
document.addEventListener('visibilitychange',()=>{ if(!document.hidden&&view==='tc'&&Date.now()-TC.t>60e3) tcFetch(); });
function tcMonth(n){ const g=k=>{ const v=kv(k,n)||{}; return {mt:v.mt,th:v.th==null?0:v.th}; };
  return {net:g('net'),gn:g('gnn'),khm:g('khm'),rfw:{mt:cell('RFW',n,'RFW MT'),th:cell('RFW',n,'RFW TH')||0}}; }
function tcData(){ const R=TC.rt, iso=htIso(META.asof)||'', now=new Date(), loc=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
  const today=R?R.today:loc, [y,m,d]=today.split('-').map(Number), D=new Date(y,m,0).getDate()-d+1, same=iso.slice(0,7)===today.slice(0,7);
  const bcOk=!!(R&&R.bc&&R.bc.date===today), fc=R&&R.fcis&&R.fcis.date===today?R.fcis:null, old=!!fc&&R.now-fc.at>15*60e3;
  const P=POINTS.map((n,i)=>{ const c=tcCode(n), b=bcOk?R.bc.pgd[c]:null, M=tcMonth(n), o={i,n,c,M,b};
    if(b){ const sb=b.br/1e6, f=fc?(fc.br[c]||{v:0,n:0,z:0}):null; o.br=f?f.v/1e6:sb; o.sb=sb; o.f=f; o.gn=b.gn/1e6; o.net=o.gn+o.br-b.dong/1e6; o.khm=b.khm; o.hd=b.hd;
      o.rmt=b.mRfw/1e6; o.con=Math.max(0,b.rfw/1e6-o.br); o.none=!(b.gn||b.khm||b.hd||b.br||b.dong||o.br); }
    const k=M.khm, meo=TC.s.mt==='meo'&&same&&M.net.mt!=null&&M.gn.mt!=null&&k.mt!=null, hd=b?b.mHd:null;
    o.t=meo?[Math.max(0,M.net.mt-M.net.th)/D, M.gn.mt>M.gn.th?(M.gn.mt-M.gn.th)/D:M.gn.mt/30, k.mt>k.th?Math.ceil((k.mt-k.th)/D):Math.max(1,Math.ceil(k.mt/30)), hd]
      :b?[b.mNet/1e6,b.mGn/1e6,1,hd]:[null,null,null,null];
    o.meo=meo; return o; });
  P.sort((a,b)=>(TCO.indexOf(a.c)+99)%99-(TCO.indexOf(b.c)+99)%99);
  return {R,today,D,same,bcOk,fc,old,P,K:tcMonth(REGION)}; }
const tcBar=(a,b)=>{ const r=b>0?a/b:(b===0?1:0); return '<div class="tcb"><i class="'+(r>=1?'ok':'')+'" style="width:'+(b>0&&a<=0?0:Math.min(100,Math.max(3,r*100)))+'%"></i></div>'; };
const tcNeed={net:M=>M.mt*TC.s.gn/100-M.th, gn:M=>M.mt*TC.s.gg/100-M.th, rfw:M=>M.th-M.mt*(2-TC.s.gr/100)};
function tcCard(o,X){ const v=[o.net,o.gn,o.khm,o.hd], has=!!o.b, ok=has?v.filter((x,i)=>o.t[i]!=null&&x>=o.t[i]&&(o.t[i]>0||!o.none)).length:0, q=x=>x==null||!isFinite(x)?'–':x>0?tcF(x):'<span class="tcy">đã đạt</span>';
  const over=has?o.con-o.rmt:0, dif=has&&o.f&&Math.abs(o.sb-o.f.v/1e6)>=1;
  return '<article class="tcc" data-i="'+o.i+'" tabindex="0" role="button" aria-label="Mở hồ sơ '+esc(short(o.n))+'"><div class="tch">'+tpImg(o.n,'tcimg'+(ok===4?' win':''))+'<div><h3>'+esc(short(o.n).replace(/^[A-Z]+\s+/,''))+'</h3><small>'+esc(hsTP(o.n)||'')+'</small><br>'+
    (!has?'<span class="tctag">Chưa tải được</span>':o.none?'<span class="tctag">Chưa có số</span>':'<span class="tctag '+(ok?'g':'')+'">Đạt '+ok+'/4 mục tiêu ngày</span>')+'</div></div>'+
    TCL.map((l,i)=>{ const t=o.t[i], done=i===0&&o.meo&&t===0; return '<div><div class="tcr"><span>'+l+'</span><span><b>'+(has?(i<2?tcF1(v[i]):v[i]):'–')+'</b> / '+(done?'đã đạt tháng':t==null?'–':tcF(t))+'</span></div>'+tcBar(has?v[i]:0,t)+'</div>'; }).join('')+
    '<div class="tcf"><div class="tcr"><b>RFW</b>'+(has?'<span class="tctag '+(over>0?'d':'g')+'">'+(over>0?'Vượt MT '+tcF(over):'Trong MT')+'</span>':'')+'</div><div class="tc3"><div><small>MT</small><b>'+(has?tcF(o.rmt):'–')+'</b></div><div><small>TH</small><b class="'+(has?(over>0?'neg':'pos'):'')+'">'+(has?tcF(o.con):'–')+'</b></div><div><small>Back roll</small><b class="'+(has?(o.br>0?'pos':'neg'):'')+'">'+(has?tcF1(o.br):'–')+'</b></div></div>'+
    (dif?'<p class="tcn">PGD nhập '+tcF1(o.sb)+', FCIS '+tcF1(o.f.v/1e6)+'</p>':'')+(o.f&&o.f.z?'<p class="tcn">'+o.f.z+' HĐ chưa rõ dư nợ gốc, chưa cộng</p>':'')+'</div>'+
    (X.same?'<table class="tcg"><tr><th>Còn phải thêm</th><th>Mốc</th><th>100%</th></tr><tr><td>NET '+TC.s.gn+'%</td><td>'+q(tcNeed.net(o.M.net))+'</td><td>'+q(o.M.net.mt-o.M.net.th)+'</td></tr><tr><td>GNN '+TC.s.gg+'%</td><td>'+q(tcNeed.gn(o.M.gn))+'</td><td>'+q(o.M.gn.mt-o.M.gn.th)+'</td></tr><tr><td>Back RFW '+TC.s.gr+'%</td><td>'+q(tcNeed.rfw(o.M.rfw))+'</td><td>'+q(o.M.rfw.th-o.M.rfw.mt)+'</td></tr></table>':'')+'</article>'; }
function tcGoal(X){ const K=X.K, D=X.D, S=TC.s, a=tcNeed.net(K.net), g=tcNeed.gn(K.gn), r=tcNeed.rfw(K.rfw), day=v=>'bình quân <b>'+tcF(v/D)+' tr mỗi ngày</b>';
  const full=(v,to,w,p)=>+p===100?'':'<div class="tcfull"><small>Để đạt 100%</small><p>'+(v>0?'<b>'+w+' '+tcF(v)+' tr</b>, '+to+', '+day(v):'<b>Đã đạt</b>')+'.</p></div>';
  $('tcGn').innerHTML=(a>0?'<div class="tcbig">Cần thêm '+tcF(a)+' tr</div><p>Từ '+tcF(K.net.th)+' lên '+tcF(K.net.mt*S.gn/100)+' tr, '+day(a)+'.</p>':'<div class="tcbig">Đã đạt</div>')+full(K.net.mt-K.net.th,'lên '+tcF(K.net.mt)+' tr','Cần thêm',S.gn);
  $('tcGg').innerHTML=(g>0?'<div class="tcbig">Cần thêm '+tcF(g)+' tr</div><p>Từ '+tcF(K.gn.th)+' lên '+tcF(K.gn.mt*S.gg/100)+' tr, '+day(g)+'.</p>':'<div class="tcbig">Đã đạt</div>')+full(K.gn.mt-K.gn.th,'lên '+tcF(K.gn.mt)+' tr','Cần thêm',S.gg);
  $('tcGr').innerHTML=(r>0?'<div class="tcbig">Về '+tcF(K.rfw.mt*(2-S.gr/100))+' tr</div><p>Từ '+tcF(K.rfw.th)+' tr, cần back <b>'+tcF(r)+' tr</b>, '+day(r)+'.</p><small>Chưa tính RFW mới phát sinh.</small>':'<div class="tcbig">Đã đạt</div>')+full(K.rfw.th-K.rfw.mt,'về '+tcF(K.rfw.mt)+' tr','Cần back',S.gr); }
function tcDraw(){ const box=$('tcBox'); if(!box||!box.firstChild) return; const X=tcData(), P=X.P, has=X.bcOk, sum=f=>P.reduce((s,o)=>s+(f(o)||0),0);
  const w=[]; if(TC.err) w.push('Chưa tải được số trong ngày: '+TC.err); if(X.R&&!has) w.push('Tab BC ngày chưa sang ngày hôm nay, nên chưa có số trong ngày');
  if(!X.same) w.push('Chưa có số tháng này, mục tiêu ngày đang lấy theo BC ngày'); if(has&&!X.fc) w.push('Chưa có back roll từ FCIS hôm nay, đang dùng số PGD nhập'); if(X.old) w.push('Back roll FCIS là số cũ, quét lúc '+tcHM(X.fc.at));
  $('tcWarn').hidden=!w.length; $('tcWarn').textContent=w.join('. ')+(w.length?'.':'');
  $('tcSub').textContent=(TC.busy?'Đang cập nhật… ':'')+(X.R&&X.R.bc?'BC ngày '+tcHM(X.R.bc.at):'')+(X.fc?' · FCIS '+tcHM(X.fc.at):'')+' · số tháng đến '+(META.asof||'–');
  const T=[0,1,2,3].map(i=>P.some(o=>o.t[i]==null)?null:sum(o=>o.t[i])), A=[sum(o=>o.net),sum(o=>o.gn),sum(o=>o.khm),sum(o=>o.hd)];
  $('tcKv').innerHTML=TCL.map((l,i)=>'<div class="tck"><small>'+l+'</small><div class="tcv">'+(has?(i<2?tcF1(A[i]):A[i]):'–')+' <span>/ '+(T[i]==null?'–':tcF(T[i]))+(i<2?' tr':'')+'</span></div>'+tcBar(has?A[i]:0,T[i])+'<small>'+(has&&T[i]?tcF(A[i]/T[i]*100)+'% mục tiêu ngày':'&nbsp;')+'</small></div>').join('');
  const mt=X.K.rfw.mt!=null?X.K.rfw.mt:sum(o=>o.rmt), con=sum(o=>o.con);
  $('tcRf').innerHTML=[['RFW MT',tcF(mt)+' tr'],['RFW TH',has?tcF(con)+' tr':'–'],[con>mt||!has?'Vượt MT':'Dưới MT',has?tcF(Math.abs(con-mt))+' tr':'–'],['Back roll hôm nay',has?tcF1(sum(o=>o.br))+' tr':'–']].map(x=>'<div><small>'+x[0]+'</small><b>'+x[1]+'</b></div>').join('');
  $('tcMoc').hidden=!X.same; if(X.same){ $('tcD').textContent='Tính từ số chốt '+META.asof+', còn '+X.D+' ngày kể cả hôm nay. Đổi số % để xem mốc khác.'; tcGoal(X); }
  $('tcNote').textContent=TC.s.mt==='meo'&&X.same?'Phần còn thiếu của tháng chia cho '+X.D+' ngày còn lại, giống mục tiêu Mèo gửi 12 nhóm.':'Lấy đúng cột MT ngày trong tab BC ngày. KHM tính 1 khách mỗi PGD.';
  const L=[...P]; if(TC.s.so==='net') L.sort((a,b)=>(b.M.net.mt-b.M.net.th)-(a.M.net.mt-a.M.net.th)); if(TC.s.so==='rfw') L.sort((a,b)=>(has?(b.con-b.rmt)-(a.con-a.rmt):(b.M.rfw.th-b.M.rfw.mt)-(a.M.rfw.th-a.M.rfw.mt)));
  $('tcList').innerHTML=L.map(o=>tcCard(o,X)).join('');
  box.querySelectorAll('[data-tc]').forEach(b=>b.setAttribute('aria-pressed',String(TC.s[b.dataset.tc]===b.dataset.v2))); }
function renderTC(){ const box=$('tcBox'); if(!box) return; if(!isAdm()){ box.innerHTML='<div class="panel"><p class="t-muted">Trang này chỉ dành cho QLKV.</p></div>'; return; }
  if(!$('tcKv')){ const inp=(k,l,u,mx)=>'<div class="tcc"><label class="tcq" for="tci_'+k+'">'+l+' <input id="tci_'+k+'" data-g="'+k+'" type="number" inputmode="numeric" min="1" max="'+mx+'" value="'+(+TC.s[k])+'"> '+u+'</label><div id="tc'+k[0].toUpperCase()+k.slice(1)+'"></div></div>', seg=(k,a)=>a.map(x=>'<button type="button" class="btn" data-tc="'+k+'" data-v2="'+x[0]+'">'+x[1]+'</button>').join('');
    box.innerHTML='<div class="tchero"><div class="tctop"><div><h2>Khu vực 5.5 hôm nay</h2><small id="tcSub"></small></div></div><div id="tcKv"></div><div id="tcRf"></div></div><p class="tcwarn" id="tcWarn" role="status" hidden></p>'+
      '<div id="tcMoc"><h2>Mốc anh cần đạt cuối tháng</h2><p class="sub" id="tcD"></p><div class="tcm">'+inp('gn','NET đạt','% MT',150)+inp('gg','GNN đạt','% MT',150)+inp('gr','RFW đạt','%',100)+'</div></div>'+
      '<div><div class="tcbarx"><h2>12 PGD hôm nay <small>(triệu đồng)</small></h2><div><small>Mục tiêu ngày</small><div>'+seg('mt',[['meo','Theo Mèo gửi nhóm'],['bc','Theo BC ngày']])+'</div></div><div><small>Xếp thẻ</small><div>'+seg('so',[['fix','Cố định'],['net','Thiếu NET'],['rfw','Vượt RFW']])+'</div></div></div><p class="sub" id="tcNote"></p><div id="tcList"></div></div>';
    box.querySelectorAll('[data-tc]').forEach(b=>b.onclick=()=>{ TC.s[b.dataset.tc]=b.dataset.v2; tcSave(); tcDraw(); });
    box.querySelectorAll('input[data-g]').forEach(x=>x.oninput=()=>{ const v=+x.value; if(!(v>=1&&v<=+x.max)) return; TC.s[x.dataset.g]=v; tcSave(); tcDraw(); });
    const open=e=>{ const c=e.target.closest('.tcc[data-i]'); if(!c) return; sel=+c.dataset.i; $('pick').value=String(sel); show('hs'); };
    $('tcList').onclick=open; $('tcList').onkeydown=e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); open(e); } }; }
  tcDraw(); if(!TC.busy&&Date.now()-TC.t>60e3) tcFetch(); }

/* ---------- v31 (24/12): Admin + Khu vực dùng menu biểu tượng (rail) với nhóm mới; TPGD giữ menu cũ ---------- */
const ICO=p=>'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';
const NAVG=[
  {k:'dh',n:'Điều hành',s:'Điều hành',v:['dkm','vpk','kd'],i:ICO('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>')},
  {k:'hn',n:'Hôm nay',s:'Hôm nay',v:['tc','tq','va','nr','cb','no'],i:ICO('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>')},
  {k:'ct',n:'Chỉ tiêu',s:'Chỉ tiêu',v:['q4','dn','gn','tt','mb','dt'],i:ICO('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>')},
  {k:'kh',n:'Khách hàng & kênh',s:'Kênh',v:['kn','pt'],i:ICO('<path d="M4 5h16l-6 7v6l-4 2v-8z"/>')},
  {k:'pg',n:'PGD',s:'PGD',v:['hs','xh'],i:ICO('<path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-6h6v6M9 10h.01M15 10h.01"/>')},
  {k:'rv',n:'Họp review',s:'Review',v:['ht','rm','ck','hd','bb'],i:ICO('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>')},
  {k:'qt',n:'Quản trị',s:'Quản trị',v:['nk','kt','raw'],i:ICO('<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>')}];
const isIcon=()=>!!(USER&&(USER.role==='admin'||USER.role==='khuvuc'));
let NAV0=null;
function navRegroup(){ const on=isIcon(); document.body.classList.toggle('iconnav',on); if(!on||NAV0) return;
  const list=document.querySelector('.navlist'); if(!list) return; NAV0=true;
  const btn=v=>list.querySelector('.navbtn[data-v="'+v+'"]');
  const frag=document.createDocumentFragment();
  NAVG.forEach(g=>{ const d=document.createElement('div'); d.className='navg'+(g.k==='dh'?' dhg':''); d.dataset.g=g.k; d.innerHTML='<h4>'+esc(g.n)+'</h4>'; g.v.forEach(v=>{ const b=btn(v); if(b) d.appendChild(b); }); frag.appendChild(d); });
  list.querySelectorAll('.navbtn').forEach(b=>{ const d=frag.lastChild; d.appendChild(b); }); // mục lạ (nếu có) vào Quản trị
  list.innerHTML=''; list.appendChild(frag);
  list.querySelectorAll('.navg[data-g]').forEach(d=>{ const h=d.querySelector('h4'); if(!h) return; const n=d.querySelectorAll('.navbtn').length;
    h.setAttribute('role','button'); h.tabIndex=0; h.innerHTML='<span>'+h.textContent+'</span><i class="ncnt"></i><b class="nchev" aria-hidden="true">›</b>';
    const tg=()=>{ d.classList.toggle('nopen'); }; h.addEventListener('click',tg); h.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); tg(); } }); });
  PAGES.dn='NET · DPD0 · TLT · RFW'; const dn=btn('dn')||list.querySelector('.navbtn[data-v="dn"]'); if(dn){ const sp=dn.querySelector('span'); if(sp) sp.textContent=PAGES.dn; }
  // thanh dưới điện thoại: Hôm nay · Chỉ tiêu · PGD · Review · Thêm
  const BN=[[isAdm()?'tc':'tq','tc tq va nr cb no','Hôm nay','hn'],['dn','q4 dn tt gn mb dt','Chỉ tiêu','ct'],['hs','hs xh','PGD','pg'],['ht','ht rm ck hd bb','Review','rv']];
  const bns=[...document.querySelectorAll('.bnav .bn[data-v]')];
  BN.forEach((x,i)=>{ const b=bns[i]; if(!b) return; b.dataset.v=x[0]; b.dataset.grp=x[1]; b.innerHTML=NAVG.find(g=>g.k===x[3]).i+'<span>'+x[2]+'</span>'; });
  const mb=$('moreBtn'); if(mb) mb.dataset.grp='kn pt dkm vpk kd nk kt raw';
  if($('pageTitle')&&view==='dn') $('pageTitle').textContent=PAGES.dn; }
function railVis(g){ return g.v.map(v=>document.querySelector('.navlist .navbtn[data-v="'+v+'"]')).filter(b=>b&&!b.hidden); }
function navRail(){ const side=$('side'); if(!side) return; let r=$('rail');
  if(!isIcon()){ if(r) r.hidden=true; return; }
  if(!r){ r=document.createElement('nav'); r.id='rail'; r.className='rail'; r.setAttribute('aria-label','Menu'); side.appendChild(r);
    r.addEventListener('mouseleave',()=>railClose(220)); }
  r.hidden=false;
  const ini=String((USER&&(USER.name||USER.email))||'?').trim().charAt(0).toUpperCase();
  r.innerHTML='<div class="rlogo"><img src="logo-cat.png?v=1" alt=""></div>'+NAVG.map(g=>{ const n=railVis(g).length; if(!n) return '';
    return (g.k==='qt'?'<i class="rsep"></i>':'')+'<button type="button" class="rbtn" data-g="'+g.k+'" aria-haspopup="'+(n>1?'menu':'false')+'" title="'+esc(g.n)+'">'+g.i+'<small>'+esc(g.s)+'</small></button>'+(g.k==='dh'?'<i class="rsep"></i>':''); }).join('')+
    '<span class="rgrow"></span><button type="button" class="rbtn ruser" data-g="me" title="Tài khoản"><b>'+esc(ini)+'</b></button>';
  r.querySelectorAll('.rbtn').forEach(b=>{ b.addEventListener('click',()=>railOpen(b,true)); b.addEventListener('mouseenter',()=>{ if(matchMedia('(hover:hover)').matches) railOpen(b,false); }); });
  railMark(); }
function navAcc(){ if(!isIcon()) return; const g=NAVG.find(x=>x.v.includes(view));
  document.querySelectorAll('.navlist .navg[data-g]').forEach(d=>{ d.classList.toggle('nopen',!!g&&d.dataset.g===g.k); const c=d.querySelector('.ncnt'); if(c) c.textContent=[...d.querySelectorAll('.navbtn')].filter(b=>!b.hidden).length; }); }
function railMark(){ navAcc(); const r=$('rail'); if(!r) return; const g=NAVG.find(x=>x.v.includes(view)); r.querySelectorAll('.rbtn').forEach(b=>b.classList.toggle('on',!!g&&b.dataset.g===g.k)); }
let RFT=0;
function railClose(ms){ clearTimeout(RFT); const go=()=>{ const f=$('railFly'); if(f) f.hidden=true; document.querySelectorAll('.rbtn.open').forEach(b=>b.classList.remove('open')); };
  if(ms) RFT=setTimeout(go,ms); else go(); }
function railOpen(b,click){ clearTimeout(RFT); const k=b.dataset.g; let f=$('railFly');
  if(click&&b.classList.contains('open')){ railClose(); return; }
  if(k!=='me'){ const g=NAVG.find(x=>x.k===k), its=railVis(g); if(click&&its.length===1){ railClose(); show(its[0].dataset.v); return; } }
  if(!f){ f=document.createElement('div'); f.id='railFly'; f.className='rfly'; f.setAttribute('role','menu'); document.body.appendChild(f);
    f.addEventListener('mouseenter',()=>clearTimeout(RFT)); f.addEventListener('mouseleave',()=>railClose(220)); }
  if(k==='me'){ const role={admin:'Admin',khuvuc:'Khu vực'}[USER&&USER.role]||'';
    f.innerHTML='<b class="rfh">Tài khoản</b><div class="rfme"><span>'+esc((USER&&(USER.name||USER.email))||'')+'</span><small>Phân quyền · '+esc(role)+'</small><small>'+esc(($('permBadge')||{}).title||'')+'</small></div><button type="button" class="rfi" data-out="1">Đăng xuất</button>';
    f.querySelector('[data-out]').onclick=()=>{ railClose(); $('logoutBtn').click(); }; }
  else { const g=NAVG.find(x=>x.k===k);
    f.innerHTML='<b class="rfh">'+esc(g.n)+'</b>'+railVis(g).map(n=>{ const v=n.dataset.v, badge=n.querySelector('.ckb:not([hidden])');
      return '<button type="button" class="rfi'+(v===view?' on':'')+'" role="menuitem" data-v="'+v+'">'+esc(PAGES[v]||n.textContent.trim())+(badge?'<em>'+esc(badge.textContent)+'</em>':'')+'</button>'; }).join('');
    f.querySelectorAll('.rfi').forEach(x=>x.onclick=()=>{ railClose(); show(x.dataset.v); }); }
  document.querySelectorAll('.rbtn.open').forEach(x=>x.classList.remove('open')); b.classList.add('open');
  const rc=b.getBoundingClientRect(); f.hidden=false; f.style.left=(rc.right+8)+'px';
  f.style.top=Math.max(8,Math.min(rc.top-6,innerHeight-f.offsetHeight-8))+'px'; }
document.addEventListener('click',e=>{ if(!e.target.closest('#railFly,#rail')) railClose(); });
function boot(SRC, meta){ const prev=sel>=0?POINTS[sel]:null; loadData(SRC, meta);
  sel=prev&&POINTS.includes(prev)?POINTS.indexOf(prev):-1;
  $('title').textContent='Khu vực '+REGION.replace(/^\(([\d.]+)\)\s*/,'$1 · ');
  $('asof').textContent='Số liệu ngày '+(META.asof||'–')+(META.fetched?' · cập nhật '+META.fetched:'');
  $('pick').innerHTML='<option value="-1">Toàn khu vực ('+POINTS.length+' PGD)</option>'+POINTS.map((n,i)=>'<option value="'+i+'">'+esc(short(n))+'</option>').join('');
  $('pick').value=String(sel);
  const rv=$('rawPick').value; $('rawPick').innerHTML=Object.entries(TB).map(([k,t])=>'<option value="'+esc(k)+'">'+esc(t.name)+'</option>').join(''); if(rv&&TB[rv]) $('rawPick').value=rv;
  deriveAll(); booted=true; applyRole(); rdCheck(); try{ ckPrefetch(); }catch(e){}
  if(USER&&USER.role==='pgd'&&sel<0&&POINTS.length) sel=0; $('pick').value=String(sel); }
const VIEWS=['tc','tq','va','kd','dkm','vpk','nr','ht','rm','hs','ck','hd','bb','xh','cb','q4','dn','tt','gn','kn','pt','dt','mb','no','kt','raw','nk'];
let start='tq'; try{ const h=location.hash.slice(1); const s=localStorage.getItem('kpi55-view'); if(VIEWS.includes(h)) start=h; else if(VIEWS.includes(s)) start=s; }catch(e){}
function startView(){ const q=new URLSearchParams(location.search).get('pgd');
  if(q){ const i=POINTS.findIndex(n=>matchPgd(n,q)); if(i>=0){ sel=i; $('pick').value=String(i); start='hs'; } }
  if(USER&&USER.role==='pgd'&&(start==='xh'||start==='kt')) start='hs';
  if(!(USER&&USER.role==='admin')&&start==='bb') start='tq';
  if(start==='cb'&&!rdOk()) start='tq';
  if(USER&&USER.role==='pgd'&&start==='nr') start='tq';
  try{ if(USER&&USER.role!=='pgd'&&!q&&META.asof&&localStorage.getItem('kpi55-nr-day')!==META.asof){ localStorage.setItem('kpi55-nr-day',META.asof); start='nr'; } }catch(e){}   // sáng mở KPI55 là thấy ngay báo cáo NET ngày mới
  if(isAdm()&&!q&&!VIEWS.includes(location.hash.slice(1))) start='tc';   // v32: anh mở KPI55 là vào Trang chính
  if(!isAdm()&&start==='tc') start='tq';
  show(start); setTimeout(()=>{ try{ dnPopup(); }catch(err){} },400); }
/* ---------- v8: Trợ lý báo cáo (bot dạng nút) ---------- */
const BOT={open:false, booted:false};
function botCall(){ const u=USER||{}, w=String(u.name||'').trim().split(/\s+/).filter(Boolean), given=w.length?w[w.length-1]:'';
  if(u.role==='admin') return given?'đại ca '+given:'đại ca';
  const xh=String(u.xh||'').trim().toLowerCase();
  const pron=xh==='anh'||xh==='chị'||xh==='chi'?(xh==='chi'?'chị':xh):(w.some(x=>/^thị$/i.test(x))?'chị':w.some(x=>/^văn$/i.test(x))?'anh':'anh/chị');
  return given?pron+' '+given:pron; }
const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1);
const isPgdUser=()=>!!(USER&&USER.role==='pgd');
const botName=e=>e===REGION?'Khu vực 5.5':short(e);
function daysLeft(){ const m=String(META.asof||'').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); if(!m) return null;
  const d=+m[1], last=new Date(+m[3],+m[2],0).getDate(); return Math.max(0,last-d); }
const vsHtml=(d,v)=>{ if(v.vs==null&&v.t1==null) return '–'; const bad=v.vs==null?false:(d.low?v.vs>0:v.vs<0);
  return (v.vs!=null?'<b class="'+(bad?'neg':'pos')+'">'+fvs(d,v.vs)+'</b>':'–')+(v.t1!=null?'<small>T-1 '+fu(d.u,v.t1)+'</small>':''); };
const pillHt=(k,v)=>{ const s2=st(v.ht,k,v.th); return '<span class="pill '+sc(s2)+'">'+(s2[1]==='solid'?'ÂM':pct0(v.ht))+'</span>'; };
const kname=k=>CODE[k]||KM[k].s;
function kTable(keys,e){ return '<table class="bt"><tr><th>Chỉ tiêu</th><th>Thực hiện</th><th>% đạt</th><th>vs T-1</th></tr>'+keys.map(k=>{ const d=KM[k], v=kv(k,e);
  return '<tr><td>'+esc(kname(k))+'</td><td class="n">'+fu(d.u,v.th)+'<small>'+(d.low?'Trần ':'MT ')+fu(d.u,v.mt)+'</small></td><td class="n">'+pillHt(k,v)+(v.hdb!=null?'<small>DB '+pct0(v.hdb)+'</small>':'')+'</td><td class="n">'+vsHtml(d,v)+'</td></tr>'; }).join('')+'</table>'; }
const notReached=e=>MAIN.filter(k=>{ const v=kv(k,e); return v.ht!=null&&(v.ht<T.good||(k==='net'&&v.th<0)); });
const sumKV=(keys,e)=>keys.reduce((o,k)=>{ const v=kv(k,e); o.th+=v.th||0; o.mt+=v.mt||0; o.t1+=v.t1||0; if(v.th!=null) o.n++; return o; },{th:0,mt:0,t1:0,n:0});
const chg=(a,b,low)=>{ if(!b) return '<small>–</small>'; const x=a/b-1, bad=low?x>0:x<0; return '<b class="'+(bad?'neg':'pos')+'">'+spct(x)+'</b>'; };
const chgPP=(a,b)=>{ if(a==null||b==null) return '<small>–</small>'; const x=a-b; return '<b class="'+(x<0?'neg':'pos')+'">'+pp(x)+'</b>'; };

/* các câu trả lời */
function bSum(e){ const [ok,,,n]=cnt3(MAIN,e), mb=subScore(SUBMB,e), bh=subScore(SUBBH,e);
  const ch=CH.map((c,i)=>({lab:c[1],v:kv('c'+i+'khm',e)})), tot=sumKV(CH.map((c,i)=>'c'+i+'khm'),e), best=ch.filter(o=>o.v.th!=null).sort((a,b)=>b.v.th-a.v.th)[0];
  let s='<b>'+esc(botName(e))+' · số liệu '+esc(META.asof||'')+'</b>: KPI chính đạt <b>'+ok+'/'+n+'</b>.'+kTable(MAIN,e)+
    'KPI phụ: MBBank <b>'+pct0(mb)+'</b> · Bảo hiểm <b>'+pct0(bh)+'</b>';
  if(tot.n) s+='<br>Kênh bán: <b>'+fmt(tot.th)+'</b> KHM / MT '+fmt(tot.mt)+(best&&tot.th?', mạnh nhất <b>'+esc(best.lab)+'</b> ('+pct0(best.v.th/tot.th)+' KHM)':'');
  if(e===REGION&&canRank()&&POINTS.length>1){ const w=ranking().slice(-1)[0]; s+='<br>PGD cần chú ý nhất: <b>'+esc(short(w.n))+'</b> ('+notReached(w.n).length+'/6 KPI chính chưa đạt).'; }
  else { const nr=notReached(e); if(nr.length) s+='<br>Cần ưu tiên: <b>'+nr.map(k=>CODE[k]).join(', ')+'</b>.'; }
  return s; }
function bPush(){ const list=POINTS.map(n=>({n,m:notReached(n)})).filter(o=>o.m.length>=3).sort((a,b)=>b.m.length-a.m.length);
  if(!list.length) return 'Không có PGD nào có từ 3 KPI chính chưa đạt 👍';
  return '<b>'+list.length+' PGD cần đẩy</b> (từ 3 KPI chính chưa đạt):<table class="bt">'+list.map(o=>'<tr><td>'+esc(short(o.n))+'<small>'+o.m.map(k=>CODE[k]).join(', ')+'</small></td><td class="n">'+o.m.length+'/6</td></tr>').join('')+'</table>'; }
function bRankK(k){ const d=KM[k], rows=POINTS.map(n=>({n,v:kv(k,n)})).filter(o=>o.v.ht!=null).sort((a,b)=>b.v.ht-a.v.ht);
  return '<b>Xếp hạng '+esc(kname(k))+'</b>'+(d.low?' (chỉ tiêu trần)':'')+':<table class="bt"><tr><th></th><th>Thực hiện</th><th>% đạt</th><th>vs T-1</th></tr>'+
    rows.map((o,i)=>'<tr><td>'+(i+1)+'. '+esc(short(o.n))+'</td><td class="n">'+fu(d.u,o.v.th)+'</td><td class="n">'+pillHt(k,o.v)+'</td><td class="n">'+vsHtml(d,o.v)+'</td></tr>').join('')+'</table>'; }
function bRankSub(lab,keys){ const rows=POINTS.map(n=>({n,s:subScore(keys,n)})).filter(o=>o.s!=null).sort((a,b)=>b.s-a.s);
  return '<b>Xếp hạng điểm '+lab+'</b> (bình quân % đạt '+keys.length+' chỉ tiêu):<table class="bt">'+rows.map((o,i)=>'<tr><td>'+(i+1)+'. '+esc(short(o.n))+'</td><td class="n"><span class="pill '+sc(st(o.s))+'">'+pct0(o.s)+'</span></td></tr>').join('')+'</table>'; }
function bGap(e){ const dl=daysLeft(), keys=MAIN.concat(SUBMB,SUBBH), rows=keys.map(k=>({k,d:KM[k],v:kv(k,e)})).filter(o=>gapTxt(o.d,o.v));
  if(!rows.length) return '<b>'+esc(botName(e))+'</b> đã đạt tất cả chỉ tiêu 🎉';
  return '<b>'+esc(botName(e))+'</b> còn '+rows.length+' chỉ tiêu chưa đạt'+(dl!=null?' (còn '+dl+' ngày trong tháng)':'')+':<table class="bt">'+rows.map(o=>{ const g=gapTxt(o.d,o.v), amt=o.d.u==='amt'||o.d.u==='cnt';
    const per=amt&&dl&&!o.d.low?'<small>~'+fu(o.d.u,(o.v.mt-o.v.th)/dl)+'/ngày</small>':'';
    return '<tr><td>'+esc(kname(o.k))+(isMain(o.k)?'':'<small>'+(SUBMB.includes(o.k)?'MBBank':'Bảo hiểm')+'</small>')+'</td><td class="n">'+esc(g)+per+'</td></tr>'; }).join('')+'</table>'; }
function bSub(e){ return '<b>KPI phụ · '+esc(botName(e))+'</b><div class="bsec">MBBank · điểm <b>'+pct0(subScore(SUBMB,e))+'</b></div>'+kTable(SUBMB,e)+
  '<div class="bsec">Bảo hiểm · điểm <b>'+pct0(subScore(SUBBH,e))+'</b></div>'+kTable(SUBBH,e); }
function bKB(e){ const rows=CH.map((c,i)=>{ const g=s=>kv('c'+i+s,e); return {lab:c[1],f:g('form'),k:g('khm'),c:g('f2s'),gn:g('gn')}; });
  const S=f=>rows.reduce((o,r)=>{ o.th+=r[f].th||0; o.t1+=r[f].t1||0; o.mt+=r[f].mt||0; return o; },{th:0,t1:0,mt:0}), F=S('f'), Kk=S('k'), G=S('gn');
  return '<b>Kênh bán · '+esc(botName(e))+'</b><table class="bt"><tr><th>Kênh</th><th>Form</th><th>KHM</th><th>F2S</th><th>GN</th></tr>'+
    rows.map(r=>'<tr><td>'+esc(r.lab)+'</td><td class="n">'+fmt(r.f.th)+'<small>MT '+fmt(r.f.mt)+'</small></td><td class="n">'+fmt(r.k.th)+'<small>MT '+fmt(r.k.mt)+'</small></td><td class="n">'+pct1(r.c.th)+'</td><td class="n">'+fmt(r.gn.th)+'</td></tr>').join('')+
    '<tr class="tot"><td>Tổng 4 kênh</td><td class="n">'+fmt(F.th)+'<small>MT '+fmt(F.mt)+'</small></td><td class="n">'+fmt(Kk.th)+'<small>MT '+fmt(Kk.mt)+'</small></td><td class="n">'+(F.th?pct1(Kk.th/F.th):'–')+'</td><td class="n">'+fmt(G.th)+'</td></tr></table>'+
    'So với T-1: Form '+chg(F.th,F.t1)+' · KHM '+chg(Kk.th,Kk.t1)+' · Giải ngân '+chg(G.th,G.t1); }
function bCT(ci,e){ const c=CHD[ci], T0={f:0,f1:0,k:0,k1:0,cw:0,cw1:0,t:0,t1:0,task:false};
  const blk=(title,sub,o,task,tot)=>'<div class="bblk'+(tot?' tot':'')+'"><b>'+esc(title)+'</b>'+(sub?' <small class="inl">'+esc(sub)+'</small>':'')+
    '<table class="bt"><tr><th></th><th>Tháng này</th><th>T-1</th><th>So sánh</th></tr>'+
    '<tr><td>Form</td><td class="n">'+fmt(o.f)+'</td><td class="n">'+fmt(o.f1)+'</td><td class="n">'+chg(o.f,o.f1)+'</td></tr>'+
    '<tr><td>KHM</td><td class="n">'+fmt(o.k)+'</td><td class="n">'+fmt(o.k1)+'</td><td class="n">'+chg(o.k,o.k1)+'</td></tr>'+
    '<tr><td>Chuyển đổi</td><td class="n">'+pct1(o.c)+'</td><td class="n">'+pct1(o.c1)+'</td><td class="n">'+chgPP(o.c,o.c1)+'</td></tr>'+
    (task?'<tr><td>Task</td><td class="n">'+fmt(o.t)+'</td><td class="n">'+fmt(o.t1)+'</td><td class="n">'+chg(o.t,o.t1)+'</td></tr>':'')+'</table></div>';
  let html=''; c.progs.forEach(([g,lab,,inK,inL,cvK,pre],pi)=>{ const id='x'+ci+'_'+pi, fi=kv(id+'in',e), kh=kv(id+'khm',e), cv=kv(id+'cv',e), tk=pre?kv(id+'pre',e):null;
    const o={f:fi.th,f1:fi.t1,k:kh.th,k1:kh.t1,c:cv.th,c1:cv.t1,t:tk&&tk.th,t1:tk&&tk.t1};
    T0.f+=o.f||0; T0.f1+=o.f1||0; T0.k+=o.k||0; T0.k1+=o.k1||0; if(o.c!=null) T0.cw+=(o.c)*(o.f||0); if(o.c1!=null) T0.cw1+=(o.c1)*(o.f1||0); if(pre){ T0.task=true; T0.t+=o.t||0; T0.t1+=o.t1||0; }
    html+=blk(lab,inL+' → '+cvK,o,!!pre,false); });
  T0.c=T0.f?T0.cw/T0.f:null; T0.c1=T0.f1?T0.cw1/T0.f1:null;
  return '<b>Chi tiết '+esc(c.lab)+' · '+esc(botName(e))+'</b>'+html+blk('Tổng '+c.lab,'',T0,T0.task,true)+'<p class="bnote">Chuyển đổi tổng = bình quân theo số form.</p>'; }
function bProfile(e){ const [ok,,,n]=cnt3(MAIN,e); let rk='';
  if(canRank()){ const r=ranking(), pos=r.findIndex(x=>x.n===e); if(pos>=0) rk=' · hạng <b>'+(pos+1)+'/'+r.length+'</b>'; }
  const tot=sumKV(CH.map((c,i)=>'c'+i+'khm'),e), nr=notReached(e);
  return '<b>'+esc(botName(e))+'</b>: KPI chính đạt <b>'+ok+'/'+n+'</b>'+rk+'.'+kTable(MAIN,e)+'KPI phụ: MBBank <b>'+pct0(subScore(SUBMB,e))+'</b> · Bảo hiểm <b>'+pct0(subScore(SUBBH,e))+'</b>'+
    (tot.n?'<br>Kênh bán: '+fmt(tot.th)+' KHM / MT '+fmt(tot.mt):'')+(nr.length?'<br>Cần ưu tiên: <b>'+nr.map(k=>CODE[k]).join(', ')+'</b>.':''); }
function bCmp(e){ return '<b>'+esc(botName(e))+' so với khu vực</b> (% đạt MT):<table class="bt"><tr><th></th><th>PGD</th><th>Khu vực</th><th></th></tr>'+MAIN.map(k=>{ const a=kv(k,e), b=kv(k,REGION), up=a.ht!=null&&b.ht!=null?a.ht>=b.ht:null;
  return '<tr><td>'+CODE[k]+'</td><td class="n">'+pillHt(k,a)+'</td><td class="n">'+pct0(b.ht)+'</td><td class="n">'+(up==null?'':'<b class="'+(up?'pos':'neg')+'">'+(up?'Cao hơn':'Thấp hơn')+'</b>')+'</td></tr>'; }).join('')+'</table>'; }

/* menu nút và luồng hỏi */
const myPgd=()=>POINTS[0];
function pickEnt(path,fn,withRegion){ if(isPgdUser()) return fn(myPgd(),path+' · '+short(myPgd()));
  return {text:'Của đâu?',opts:(withRegion===false?[]:[['Toàn khu vực',()=>fn(REGION,path+' · Toàn khu vực')]]).concat(POINTS.map(n=>[short(n),()=>fn(n,path+' · '+short(n))]))}; }
const done=(html,path)=>({html,path});
const BA={
 sum:()=>done(bSum(isPgdUser()?myPgd():REGION),'Tóm tắt hôm nay'),
 me:()=>done(bProfile(myPgd()),'Tình hình PGD mình'),
 push:()=>done(bPush(),'PGD cần đẩy'),
 rank:()=>({text:'Xếp hạng theo chỉ tiêu nào?',opts:MAIN.concat(SUBMB,SUBBH).map(k=>[kname(k),()=>done(bRankK(k),'Xếp hạng · '+kname(k))])
   .concat([['Điểm MBBank',()=>done(bRankSub('MBBank',SUBMB),'Xếp hạng · Điểm MBBank')],['Điểm Bảo hiểm',()=>done(bRankSub('Bảo hiểm',SUBBH),'Xếp hạng · Điểm Bảo hiểm')]])
   .concat(CH.map((c,i)=>['KHM '+c[1],()=>done(bRankK('c'+i+'khm'),'Xếp hạng · KHM '+c[1])]))}),
 gap:()=>pickEnt('Còn thiếu bao nhiêu',(e,p)=>done(bGap(e),p)),
 pgd:()=>pickEnt('Xem 1 PGD',(e,p)=>done(bProfile(e),p),false),
 cmp:()=>done(bCmp(myPgd()),'So với khu vực'),
 no:()=>done(bNO(isPgdUser()?myPgd():(sel>=0?POINTS[sel]:REGION)),'Cảnh báo nợ 5 ngày tới'),
 sub:()=>pickEnt('KPI phụ',(e,p)=>done(bSub(e),p)),
 kb:()=>pickEnt('Kênh bán',(e,p)=>done(bKB(e),p)),
 ct:()=>({text:'Chi tiết kênh nào?',opts:CHD.map((c,ci)=>[c.lab,()=>pickEnt('Chi tiết kênh · '+c.lab,(e,p)=>done(bCT(ci,e),p))])})
};
function botButtons(){ return isPgdUser()?[['me','Tình hình PGD mình'],['gap','Còn thiếu bao nhiêu'],['cmp','So với khu vực'],['sub','KPI phụ (MB · BH)'],['kb','Kênh bán'],['ct','Chi tiết kênh'],['no','Cảnh báo nợ']]
  :[['sum','Tóm tắt hôm nay'],['push','PGD cần đẩy'],['rank','Xếp hạng'],['gap','Còn thiếu bao nhiêu'],['pgd','Xem 1 PGD'],['sub','KPI phụ (MB · BH)'],['kb','Kênh bán'],['ct','Chi tiết kênh'],['no','Cảnh báo nợ']]; }
function botSay(html,who){ const box=$('botMsgs'), d=document.createElement('div'); d.className='bm '+who; d.innerHTML=html; box.appendChild(d); box.scrollTop=box.scrollHeight; return d; }
function botLog(path){ try{ if(window.kpiApi) window.kpiApi('botlog',{q:path}).catch(()=>{}); }catch(e){} }
function botRun(res){ setTimeout(()=>{ let r; try{ r=res(); }catch(err){ botSay('Xin lỗi, em chưa đọc được số liệu phần này.','b'); return; }
  if(r.html!=null){ botSay(r.html,'b'); botLog(r.path); return; }
  botSay(esc(r.text),'b'); const o=document.createElement('div'); o.className='bopts';
  r.opts.forEach(([lab,fn])=>{ const b=document.createElement('button'); b.type='button'; b.textContent=lab; b.onclick=()=>{ o.remove(); botSay(esc(lab),'u'); botRun(fn); }; o.appendChild(b); });
  const box=$('botMsgs'); box.appendChild(o); box.scrollTop=box.scrollHeight; },180); }
function botHello(){ const box=$('botMsgs'); box.innerHTML=''; const c=botCall();
  botSay('Chào '+esc(c)+' 👋 Em trả lời nhanh số liệu '+(isPgdUser()?'của <b>'+esc(short(myPgd()))+'</b>':'<b>Khu vực 5.5</b>')+': KPI chính, KPI phụ, kênh bán và chi tiết kênh. '+esc(cap1(c))+' bấm một nút bên dưới nhé.','b');
  $('botBar').innerHTML=botButtons().map(([a,l])=>'<button type="button" data-a="'+a+'">'+esc(l)+'</button>').join('')+'<button type="button" data-a="reset" class="sec">Làm lại</button>'; }
function botToggle(o){ BOT.open=o==null?!BOT.open:o; $('botSheet').hidden=!BOT.open; $('botFab').setAttribute('aria-expanded',String(BOT.open)); document.body.classList.toggle('botopen',BOT.open);
  if(BOT.open){ if(!BOT.booted||BOT.user!==(USER&&USER.email)){ BOT.booted=true; BOT.user=USER&&USER.email; botHello(); } } }
(function botWire(){ const fab=$('botFab'); if(!fab) return;
  fab.addEventListener('click',()=>{ if(!booted) return; botToggle(); });
  $('botClose').addEventListener('click',()=>botToggle(false));
  $('botBar').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const a=b.dataset.a;
    if(a==='reset'){ botHello(); return; } $('botMsgs').querySelectorAll('.bopts').forEach(x=>x.remove()); botSay(esc(b.textContent),'u'); botRun(BA[a]); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&BOT.open) botToggle(false); }); })();
function renderBotLog(){ const box=$('nkBot'); if(!box) return; const L=(ACT&&ACT.bot)||[];
  if(!L.length){ box.innerHTML='<p class="t-muted">Chưa có ai hỏi bot.</p>'; return; }
  const today=new Date().toDateString(), td=L.filter(r=>new Date(r.t).toDateString()===today);
  const by={}, q={}; td.forEach(r=>{ const k=r.name||r.email; by[k]=(by[k]||0)+1; const t=String(r.detail).split(' · ')[0]; q[t]=(q[t]||0)+1; });
  const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]);
  box.innerHTML='<p class="bstat">Hôm nay <b>'+td.length+'</b> lượt hỏi từ <b>'+Object.keys(by).length+'</b> người.</p>'+
    (td.length?'<div class="bgrid"><div><h4>Ai hỏi nhiều</h4><ul>'+top(by).slice(0,8).map(([k,v])=>'<li><span>'+esc(k)+'</span><b class="num">'+v+'</b></li>').join('')+'</ul></div><div><h4>Hỏi gì nhiều</h4><ul>'+top(q).slice(0,8).map(([k,v])=>'<li><span>'+esc(k)+'</span><b class="num">'+v+'</b></li>').join('')+'</ul></div></div>':'')+
    '<h4>Gần đây</h4><ul class="nlist">'+L.slice(0,60).map(r=>'<li><div><p><b>'+esc(r.name||r.email)+'</b> · '+esc(r.detail)+'</p><span class="t-muted">'+fdt(r.t)+'</span></div></li>').join('')+'</ul>'; }

/* ---------- v9: Cảnh báo nợ · DN cần thu 5 ngày tiếp theo ---------- */
let DNSTART=null;
function dnData(){ const D=dnDataRaw(); return D&&!D.stale?D:null; }
function dnDataRaw(){ if(!DNRAW||DNRAW.length<3) return null;
  let nd=DNRAW[0].length-1; const h=DNRAW[0].map(c=>String(c).trim().toUpperCase()); const it=h.indexOf('TOTAL'); if(it>0) nd=it-1;
  const m=String(META.asof||'').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/), tg=String(DNRAW[0][0]||'').match(/T(\d{1,2})\/(\d{4})/), now0=new Date();
  const mon=tg?+tg[1]:(m?+m[2]:now0.getMonth()+1), yr=tg?+tg[2]:(m?+m[3]:now0.getFullYear());
  const stale=!!tg&&(mon!==now0.getMonth()+1||yr!==now0.getFullYear());   // v24: file nợ có ghi tháng (tải từ bản này) mà khác tháng hiện tại → coi là cũ; file cũ chưa ghi tháng thì coi như tháng của số liệu
  const rows=[]; for(let r=1;r<DNRAW.length;r++){ const nm=String(DNRAW[r][0]||'').trim(); if(!/^[A-Z]{2,5}\d/.test(nm)) continue;
    const code=pgdCode(nm), n=POINTS.find(p=>pgdCode(p)===code)||nm; rows.push({n,d:Array.from({length:nd},(_,i)=>num(DNRAW[r][i+1])||0)}); }
  if(!rows.length) return null;
  const now=new Date(), today=(now.getMonth()+1===mon&&now.getFullYear()===yr)?now.getDate():(m?+m[1]:1);
  const davg=d=>{ const mx=Math.max(...d); const v=d.filter(x=>x>=0.1*mx&&x>0); return v.length?v.reduce((a,b)=>a+b,0)/v.length:0; };
  rows.forEach(o=>{ o.tot=o.d.reduce((a,b)=>a+b,0); o.avg=davg(o.d); });
  const reg={n:REGION,d:Array.from({length:nd},(_,i)=>rows.reduce((s,o)=>s+o.d[i],0))}; reg.tot=reg.d.reduce((a,b)=>a+b,0); reg.avg=davg(reg.d);
  return {rows,reg,nd,mon,yr,today,stale,tagged:!!tg}; }
function dnWin(D,start){ const s=start==null?D.today:start, w=[]; for(let i=s+1;i<=s+5;i++) w.push(i); return w; }   // ngày (1-based) sau ngày s
const dnV=(o,day)=>day>=1&&day<=o.d.length?o.d[day-1]:null;
const dnLv=(v,avg)=>v!=null&&v>0&&v>=1.5*avg?'hot':v!=null&&v>0&&v>=avg?'mid':'';
const dnF=v=>v==null?'·':v>0?nf0.format(v):'–';
const dnE=()=>(USER&&USER.role==='pgd'&&POINTS.length)?(sel>=0?POINTS[sel]:POINTS[0]):ent();   // TP không có số toàn khu vực
function dnEnt(D,e){ return e===REGION?D.reg:D.rows.find(o=>o.n===e)||null; }
function dnSum(D,o,W){ const s=W.reduce((a,d)=>a+(dnV(o,d)||0),0), hot=W.filter(d=>dnLv(dnV(o,d),o.avg)==='hot'); const pk=W.reduce((a,d)=>(dnV(o,d)||0)>(dnV(o,a)||0)?d:a,W[0]); return {s,hot,pk}; }
const dnDL=(D,d)=>d+'/'+D.mon;
function dnStripHTML(){ const D=dnData(); if(!D) return ''; const e=dnE(), o=dnEnt(D,e); if(!o) return ''; const W=dnWin(D), x=dnSum(D,o,W);
  const nh=e===REGION?D.rows.filter(r=>dnSum(D,r,W).hot.length).length:0;
  return '<span class="dsi">⚠️</span><span class="dst"><b>5 ngày tới cần thu '+fmt(x.s)+' tr</b><small>'+dnDL(D,W[0])+'–'+dnDL(D,W[4])+' · cao điểm '+dnDL(D,x.pk)+' ('+fmt(dnV(o,x.pk))+' tr)'+(nh?' · '+nh+' PGD có ngày cao điểm':'')+'</small></span><span class="dsa">Xem ›</span>'; }
/* v23: 5 ngày đỉnh nợ trong tháng (DN cần thu cao nhất) – khu vực kèm 3 PGD đóng góp lớn nhất mỗi ngày */
const DNWD=['CN','T2','T3','T4','T5','T6','T7'];
function dnPeaks(D,o,n){ return Array.from({length:D.nd},(_,i)=>i+1).filter(d=>(dnV(o,d)||0)>0).sort((a,b)=>dnV(o,b)-dnV(o,a)).slice(0,n||5); }
function dnPeakHTML(D,e,o){ const P=dnPeaks(D,o); if(!P.length) return ''; const isReg=e===REGION, tot=o.tot||1, now=D.today;
  const sumP=P.reduce((a,d)=>a+dnV(o,d),0), rank=P.slice().sort((a,b)=>a-b);
  const card=(d,i)=>{ const v=dnV(o,d), wd=DNWD[new Date(D.yr,D.mon-1,d).getDay()], left=d-now, st=left>0?'còn '+left+' ngày':left===0?'hôm nay':'đã qua';
    const tops=isReg?D.rows.map(r=>({r,v:dnV(r,d)||0})).filter(z=>z.v>0).sort((a,b)=>b.v-a.v).slice(0,3):[];
    return '<div class="dnpk'+(left<0?' past':left<=2?' soon':'')+'"><div class="dnpkh"><span class="dnpkr">#'+(i+1)+'</span><b>'+wd+' '+dnDL(D,d)+'</b><span class="pill '+(left<0?'':left<=2?'crit':'warn')+'">'+st+'</span></div>'+
      '<div class="dnpkv num">'+fmt(v)+' <small>tr</small></div><div class="sub">'+(o.avg?nf1.format(v/o.avg)+'× bình quân ngày':'')+' · '+pct0(v/tot)+' cả tháng</div>'+
      (tops.length?'<ul class="dnpkl">'+tops.map(z=>'<li><span>'+esc(short(z.r.n))+'</span><b class="num">'+fmt(z.v)+'</b></li>').join('')+'</ul>':'')+'</div>'; };
  return '<div class="panel"><div class="ph"><h2>5 ngày đỉnh nợ tháng '+D.mon+' · '+esc(short(e))+'</h2><span class="sub">'+fmt(sumP)+' tr = '+pct0(sumP/tot)+' DN cần thu cả tháng dồn vào 5 ngày: '+rank.map(d=>dnDL(D,d)).join(', ')+'</span></div>'+
    '<div class="dnpks">'+P.map(card).join('')+'</div><p class="foot">Xếp theo DN cần thu từ cao xuống thấp. '+(isReg?'Mỗi ngày kèm 3 PGD có DN cần thu lớn nhất. ':'')+'Nhắc khách trước 1–2 ngày, dồn nhân sự gọi nhắc vào các ngày này.</p></div>'; }
function renderNO(){ const box=$('noBox'); if(!box) return; const D=dnData();
  if(!D){ const R=dnDataRaw(); if(R&&R.stale){ const adm=USER&&USER.role==='admin';
    box.innerHTML='<div class="panel"><div class="stnote warn">📄 <b>File nợ cần thu '+(R.tagged?'là tháng '+R.mon+' (có số tới '+R.nd+'/'+R.mon+')':'là file cũ (có số tới ngày '+R.nd+')')+'</b>, chưa có số tháng '+(new Date().getMonth()+1)+'. Cảnh báo nợ tạm ẩn để không nhầm ngày.'+(adm?'':' Khu vực sẽ cập nhật sớm.')+'</div>'+
      (adm?'<div class="dnup"><label class="btn primary">📤 Cập nhật file DN cần thu tháng '+(new Date().getMonth()+1)+'<input type="file" accept=".xlsx,.xls" id="dnFile" hidden></label><small>Chọn file Excel trên máy, dashboard tự cập nhật.</small></div>':'')+'</div>';
    const f=$('dnFile'); if(f) f.onchange=()=>{ dnUpload(f.files[0]); f.value=''; }; return; } }
  const wireUp=()=>{ const f=$('dnFile'); if(f) f.onchange=()=>{ dnUpload(f.files[0]); f.value=''; }; };
  if(!D){ box.innerHTML='<div class="panel"><p class="t-muted">Chưa có dữ liệu DN cần thu.'+(USER&&USER.role==='admin'?' Bấm nút dưới để tải file lên.':' Admin sẽ cập nhật sớm.')+'</p>'+(USER&&USER.role==='admin'?'<div class="dnup"><label class="btn">📤 Cập nhật file DN cần thu<input type="file" accept=".xlsx,.xls" id="dnFile" hidden></label><small>Chọn file Excel trên máy (ví dụ "DN cần thu T10.xlsx"), dashboard tự cập nhật.</small></div>':'')+'</div>'; wireUp(); return; }
  const e=dnE(), o=dnEnt(D,e)||D.reg, st0=DNSTART==null?D.today:DNSTART, W=dnWin(D,st0), x=dnSum(D,o,W), mx=Math.max(...W.map(d=>dnV(o,d)||0),1), miss=W.filter(d=>d>D.nd);
  const chips=Array.from({length:Math.max(1,D.nd-1)},(_,i)=>i+1).map(d=>'<button type="button" class="dnc'+(d===st0?' on':'')+'" data-d="'+d+'">'+dnDL(D,d)+(d===D.today?' · hôm nay':'')+'</button>').join('');
  const card=r=>{ const y=dnSum(D,r,W), i=POINTS.indexOf(r.n); return '<div class="dncard'+(i>=0?' click':'')+'"'+(i>=0?' data-i="'+i+'"':'')+'><div class="dnt"><b>'+esc(short(r.n))+(y.hot.length?'<span class="pill crit">'+y.hot.length+' cao điểm</span>':'')+'</b><span class="num">'+fmt(y.s)+' tr</span></div><div class="dn5">'+
    W.map(d=>{ const v=dnV(r,d); return '<div class="'+dnLv(v,r.avg)+'"><small>'+dnDL(D,d)+'</small><span class="num">'+dnF(v)+'</span></div>'; }).join('')+'</div></div>'; };
  const list=e===REGION?D.rows.slice().sort((a,b)=>dnSum(D,b,W).s-dnSum(D,a,W).s):[];
  box.innerHTML='<div class="panel dnpick"><div class="ph"><h2>Tính từ sau ngày</h2><span class="sub">5 ngày tiếp theo, không tính ngày chọn</span></div><div class="dnchips">'+chips+'</div></div>'+
    '<div class="panel"><div class="ph"><h2>'+esc(short(e))+' · '+dnDL(D,W[0])+'–'+dnDL(D,W[4])+'</h2><button type="button" class="btn" id="noCopy">Sao chép cảnh báo</button></div>'+
    '<div class="dnhero"><div><div class="dnbig num">'+fmt(x.s)+' <small>triệu</small></div><p class="sub">Bằng '+(o.tot?pct0(x.s/o.tot):'–')+' DN cần thu cả tháng · cao điểm '+dnDL(D,x.pk)+' ('+fmt(dnV(o,x.pk))+' tr)</p></div>'+
    '<div class="dndays">'+W.map(d=>{ const v=dnV(o,d); return '<div><b class="num">'+dnF(v)+'</b><i class="'+dnLv(v,o.avg)+'" style="height:'+Math.max(4,(v||0)/mx*100)+'%"></i><span>'+dnDL(D,d)+'</span></div>'; }).join('')+'</div></div>'+
    '<div class="dnlg"><span><i class="hot"></i>Cao điểm ≥ 1,5× bình quân ngày</span><span><i class="mid"></i>Cao ≥ bình quân</span><span><i></i>Bình thường</span></div>'+(miss.length?'<p class="sub">Chưa có số từ ngày '+dnDL(D,miss[0])+'.</p>':'')+'</div>'+dnPeakHTML(D,e,o)+
    (list.length?'<div class="panel"><div class="ph"><h2>Theo PGD · xếp theo DN cần thu 5 ngày</h2></div><div class="dnlist">'+list.map(card).join('')+'</div><p class="foot">Đơn vị triệu đồng. Bình quân ngày của mỗi PGD tính trên các ngày phát sinh đáng kể trong tháng. Ô đỏ là ngày cao điểm: nhắc khách trước 1–2 ngày.</p></div>':'');
  if(USER&&USER.role==='admin') box.insertAdjacentHTML('beforeend','<div class="panel">'+(USER&&USER.role==='admin'?'<div class="dnup"><label class="btn">📤 Cập nhật file DN cần thu<input type="file" accept=".xlsx,.xls" id="dnFile" hidden></label><small>Chọn file Excel trên máy (ví dụ "DN cần thu T10.xlsx"), dashboard tự cập nhật.</small></div>':'')+'</div>'); wireUp();
  box.querySelectorAll('.dnc').forEach(b=>b.addEventListener('click',()=>{ DNSTART=+b.dataset.d; renderNO(); }));
  box.querySelectorAll('.dncard.click').forEach(c=>c.addEventListener('click',()=>{ sel=+c.dataset.i; $('pick').value=String(sel); render(); }));
  $('noCopy').onclick=()=>copyText(reportNO());
  const on=box.querySelector('.dnc.on'); if(on) on.scrollIntoView({block:'nearest',inline:'center'}); }
function reportNO(){ const D=dnData(); if(!D) return 'Chưa có dữ liệu DN cần thu.'; const e=dnE(), o=dnEnt(D,e)||D.reg, W=dnWin(D,DNSTART), x=dnSum(D,o,W), L=[];
  L.push('⚠️ CẢNH BÁO DN CẦN THU 5 NGÀY TỚI ('+dnDL(D,W[0])+'–'+dnDL(D,W[4])+') · '+(e===REGION?'Khu vực '+REGION.replace(/^\(([\d.]+)\)\s*/,'$1 – '):short(e)));
  L.push('▪ Tổng: '+fmt(x.s)+' tr · '+W.map(d=>dnDL(D,d)+': '+dnF(dnV(o,d))).join(' · '));
  { const P=dnPeaks(D,o); if(P.length) L.push('▪ 5 ngày đỉnh nợ T'+D.mon+': '+P.map(d=>dnDL(D,d)+' ('+fmt(dnV(o,d))+' tr)').join(', ')); }
  if(e===REGION){ D.rows.slice().sort((a,b)=>dnSum(D,b,W).s-dnSum(D,a,W).s).forEach(r=>{ const y=dnSum(D,r,W); L.push('▪ '+short(r.n)+': '+fmt(y.s)+' tr'+(y.hot.length?' · cao điểm '+y.hot.map(d=>dnDL(D,d)).join(', '):'')); });
    L.push('→ TP các PGD có ngày cao điểm bố trí nhắc khách trước 1–2 ngày.'); }
  else { if(x.hot.length) L.push('▪ Ngày cao điểm: '+x.hot.map(d=>dnDL(D,d)+' ('+fmt(dnV(o,d))+' tr)').join(', ')); L.push('→ Nhắc khách trước 1–2 ngày, ưu tiên ngày cao điểm.'); }
  return L.join('\n'); }
function bNO(e){ const D=dnData(); if(!D) return 'Chưa có dữ liệu DN cần thu.'; const o=dnEnt(D,e)||D.reg, W=dnWin(D), x=dnSum(D,o,W);
  let h='<b>DN cần thu '+dnDL(D,W[0])+'–'+dnDL(D,W[4])+' · '+esc(botName(e))+'</b>: <b>'+fmt(x.s)+' tr</b><table class="bt"><tr><th>Ngày</th><th>Cần thu</th><th></th></tr>'+
    W.map(d=>{ const v=dnV(o,d), l=dnLv(v,o.avg); return '<tr><td>'+dnDL(D,d)+'</td><td class="n">'+dnF(v)+'</td><td class="n">'+(l==='hot'?'<b class="neg">Cao điểm</b>':l==='mid'?'Cao':'')+'</td></tr>'; }).join('')+'</table>';
  if(e===REGION){ const top=D.rows.map(r=>({r,y:dnSum(D,r,W)})).filter(z=>z.y.hot.length).sort((a,b)=>b.y.s-a.y.s); if(top.length) h+='PGD có ngày cao điểm: '+top.map(z=>'<b>'+esc(short(z.r.n))+'</b> ('+z.y.hot.map(d=>dnDL(D,d)).join(', ')+')').join(' · '); }
  return h; }
/* cửa sổ cảnh báo nợ hiện ngay sau khi đăng nhập (mỗi người, mỗi ngày một lần) */
function dnPopup(force){ const pgdU=isPgdUser();
  if(pgdU&&CK.rows==null){ CK.popWait=true; ckLoad(); return; }
  const D=dnData(), e=dnE(), o=D?(dnEnt(D,e)||D.reg):null, W=D?dnWin(D):[], x=D?dnSum(D,o,W):{s:0,hot:[]};
  if(!pgdU&&!x.s) return;
  const now=new Date(), key='kpi55-dnpop-'+((USER&&USER.email)||'')+'-'+now.getFullYear()+'-'+(now.getMonth()+1)+'-'+now.getDate();
  if(!force){ try{ if(localStorage.getItem(key)) return; }catch(err){} }
  let m=$('dnPop'); if(!m){ m=document.createElement('div'); m.id='dnPop'; m.className='dnpop'; m.setAttribute('role','dialog'); m.setAttribute('aria-modal','true'); document.body.appendChild(m); }
  const isReg=e===REGION, mx=Math.max(...W.map(d=>dnV(o,d)||0),1);
  const tops=D&&isReg?D.rows.map(r=>({r,y:dnSum(D,r,W)})).filter(z=>z.y.hot.length).sort((a,b)=>b.y.s-a.y.s).slice(0,5):[];
  const debt=!D||!x.s?'':'<div class="dnph"><span class="dnpi">⚠️</span><div><b>'+(pgdU?'Nợ cần thu 5 ngày tới':'Cảnh báo nợ · 5 ngày tới')+'</b><small>'+esc(isReg?'Toàn khu vực':short(e))+' · '+dnDL(D,W[0])+'–'+dnDL(D,W[4])+'</small></div></div>'+
    '<div class="dnpbig num">'+fmt(x.s)+' <small>triệu cần thu</small></div>'+
    '<div class="dndays sm">'+W.map(d=>{ const v=dnV(o,d); return '<div><b class="num">'+dnF(v)+'</b><i class="'+dnLv(v,o.avg)+'" style="height:'+Math.max(4,(v||0)/mx*100)+'%"></i><span>'+dnDL(D,d)+'</span></div>'; }).join('')+'</div>'+
    (x.hot.length?'<p class="dnpn">Ngày cao điểm: <b>'+x.hot.map(d=>dnDL(D,d)+' ('+fmt(dnV(o,d))+' tr)').join(', ')+'</b></p>':'')+
    (tops.length?'<div class="dnpl"><p>PGD có ngày cao điểm</p>'+tops.map(z=>'<div><span>'+esc(short(z.r.n))+'</span><b class="num">'+fmt(z.y.s)+' tr</b><small>'+z.y.hot.map(d=>dnDL(D,d)).join(', ')+'</small></div>').join('')+'</div>':'')+
    '<p class="dnpt">Nhắc khách trước 1–2 ngày, ưu tiên ngày cao điểm.</p>';
  const ck=pgdU?ckPopHTML(e):'';
  if(!ck&&!debt) return;
  m.innerHTML='<div class="dnpbox'+(pgdU?' ckwide':'')+'">'+ck+(debt?'<div class="ckps last">'+debt+'</div>':'')+
    '<div class="dnpa">'+(debt?'<button type="button" class="btn" id="dnpCopy">Sao chép</button><button type="button" class="btn" id="dnpGo">Xem nợ</button>':'')+(pgdU?'<button type="button" class="btn" id="dnpCk">Xem cam kết</button>':'')+'<button type="button" class="btn primary" id="dnpOk">Đã nắm</button></div></div>';
  const close=()=>{ m.hidden=true; try{ localStorage.setItem(key,'1'); }catch(err){} };
  m.hidden=false; $('dnpOk').onclick=close;
  if($('dnpGo')) $('dnpGo').onclick=()=>{ close(); show('no'); }; if($('dnpCopy')) $('dnpCopy').onclick=()=>copyText(reportNO()); if($('dnpCk')) $('dnpCk').onclick=()=>{ close(); show('ck'); };
  if(pgdU) ckPopWire(m,e,close);
  m.onclick=ev=>{ if(ev.target===m) close(); }; try{ $('dnpOk').focus({preventScroll:true}); }catch(err){} const bx=m.querySelector('.dnpbox'); if(bx) bx.scrollTop=0; }
/* ---------- v10: nhắc nhập form Marketing PGD (12 form/ngày) theo %HT dự báo và so cùng kỳ T-1 ---------- */
const FORM_DAY=12;
function monthInfo(){ const m=String(META.asof||'').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); if(!m) return null; const d=+m[1], last=new Date(+m[3],+m[2],0).getDate(); return {d:Math.max(1,d), last, left:Math.max(0,last-d)}; }
function formCheck(n){ const M=monthInfo(), v=kv('c1form',n); if(!M||v.th==null) return null;
  const db=v.db!=null?v.db:v.th/M.d*M.last, hdb=v.hdb!=null?v.hdb:(v.mt?db/v.mt:null), avg=v.th/M.d;
  const shortDB=hdb!=null&&hdb<1, shortT1=v.vs!=null&&v.vs<0;
  const o={n,th:v.th,mt:v.mt,db,hdb,vs:v.vs,avg,M,ok:!shortDB&&!shortT1};
  if(shortDB&&v.mt){ o.gapDB=Math.max(0,Math.ceil(v.mt-db)); o.needDay=M.left?Math.ceil((v.mt-v.th)/M.left):null; }
  if(shortT1){ const t1same=v.th/(1+v.vs); o.gapT1=Math.max(0,Math.ceil(t1same-v.th)); }
  o.perDay=Math.max(FORM_DAY,o.needDay||0); return o; }
function formRowTxt(o){ const x=[]; if(o.gapDB) x.push('hụt dự báo '+fmt(o.gapDB)+' form'); if(o.gapT1) x.push('thấp hơn T-1 '+fmt(o.gapT1)+' form'); return x.join(' · '); }
function formWarnHTML(){ const M=monthInfo(); if(!M) return ''; const e=ent();
  const head='<div class="fwh"><span class="fwi">📌</span><div><b>Mỗi PGD nhập tối thiểu '+FORM_DAY+' form Marketing/ngày</b><small>Nhập đều mỗi ngày, không để ngày trống · thông tin khách phải liên hệ được</small></div></div>';
  if(e!==REGION||(USER&&USER.role==='pgd')){ const o=formCheck(e===REGION?POINTS[0]:e); if(!o) return '';
    const cell=(l,v,c)=>'<div><span>'+l+'</span><b class="num '+(c||'')+'">'+v+'</b></div>';
    let h=head+'<div class="fwme">'+cell('%HT dự báo',o.hdb==null?'–':pct0(o.hdb),o.hdb!=null&&o.hdb<1?'neg':'pos')+cell('So cùng kỳ T-1',o.vs==null?'–':spct(o.vs),o.vs!=null&&o.vs<0?'neg':'pos')+cell('Bình quân',nf1.format(o.avg)+'/ngày',o.avg<FORM_DAY?'neg':'pos')+'</div>';
    if(o.ok) return h+'<p class="fwt pos">Đang đúng nhịp: dự báo đạt MT và cao hơn cùng kỳ. Giữ tối thiểu '+FORM_DAY+' form/ngày.</p>';
    return h+'<p class="fwt">⚠️ '+esc(formRowTxt(o))+'. Cần nhập <b>'+fmt(o.perDay)+' form/ngày</b> trong '+M.left+' ngày còn lại'+(o.gapT1&&!o.gapDB?' (bù '+fmt(o.gapT1)+' form trong tuần này)':'')+'.</p>'; }
  const rows=POINTS.map(formCheck).filter(Boolean), bad=rows.filter(r=>!r.ok).sort((a,b)=>((b.gapDB||0)+(b.gapT1||0))-((a.gapDB||0)+(a.gapT1||0)));
  return head+'<p class="fwt">'+(rows.length-bad.length)+'/'+rows.length+' PGD đúng nhịp (dự báo đạt MT và không thấp hơn T-1) · số liệu '+M.d+'/'+M.last+' ngày.</p>'+
    (bad.length?'<div class="fwl">'+bad.map(r=>'<div><span>'+esc(short(r.n))+'</span><b class="num neg">'+fmt(r.perDay)+'/ngày</b><small>'+esc(formRowTxt(r))+'</small></div>').join('')+'</div><p class="fwt" style="font-size:11.5px;color:var(--muted)">Số /ngày = form cần nhập mỗi ngày còn lại để đạt MT (tối thiểu '+FORM_DAY+').</p>':'<p class="fwt pos">Tất cả PGD đều đúng nhịp. 👍</p>'); }
/* ---------- v9: Trinh sát · Cơ hội & Cảnh báo (chạy khi bấm nút) ---------- */
/* Quyền: admin luôn dùng được; người khác chỉ khi admin cấp (kiểm tra trên máy chủ). */
const isAdm=()=>!!(USER&&USER.role==='admin');
const rdOk=()=>!!USER&&(isAdm()||RD.allowed===true);
function rdCheck(){ if(!USER||isAdm()||RD.chk===USER.email||!window.kpiApi) return; RD.chk=USER.email; RD.allowed=false;
  window.kpiApi('ai',{op:'check'}).then(j=>{ RD.allowed=!!(j&&j.allowed); applyRole(); if(RD.allowed) render(); }).catch(()=>{}); }
const ROLELAB={khuvuc:'Khu vực',pgd:'TPGD',admin:'Admin'};
const pgdLabel=code=>{ const n=POINTS.find(x=>matchPgd(x,code)); return n?short(n):String(code||''); };
function rdPermRender(){ const box=$('rdPerm'), pn=$('rdPermPanel'); if(!box||!pn) return; pn.hidden=!isAdm(); if(!isAdm()) return;
  if(RD.perm==null){ RD.perm='loading'; window.kpiApi('ai',{op:'users'}).then(j=>{ RD.perm=j.users||[]; rdPermRender(); }).catch(e=>{ RD.perm={err:e.message}; rdPermRender(); }); }
  if(RD.perm==='loading'){ box.innerHTML='<p class="sub">Đang tải danh sách tài khoản…</p>'; return; }
  if(RD.perm.err){ box.innerHTML='<p class="neg">Chưa đọc được danh sách: '+esc(RD.perm.err)+'</p><p class="sub">Kiểm tra đã cài TrinhSat_AI.gs và nhánh “ai” trong Code.gs.</p>'; return; }
  const U=RD.perm.filter(u=>u.role!=='admin').sort((x,y)=>(x.role===y.role?0:x.role==='khuvuc'?-1:1)||pgdLabel(x.pgd).localeCompare(pgdLabel(y.pgd),'vi')||String(x.name).localeCompare(String(y.name),'vi'));
  const q=norm(RD.permQ||''), on=U.filter(u=>u.allowed).length;
  const vis=U.filter(u=>!q||norm([u.name,u.email,pgdLabel(u.pgd),ROLELAB[u.role]||u.role].join(' ')).includes(q));
  box.innerHTML='<div class="rdpbar"><span class="sub">Đang bật <b>'+on+'</b>/'+U.length+' tài khoản · Admin luôn dùng được</span>'+(U.length>8?'<input type="search" id="rdPermQ" placeholder="Tìm tên, PGD…" value="'+esc(RD.permQ||'')+'">':'')+'</div>'+
    (vis.length?'<ul class="rdperm">'+vis.map(u=>{ const sub=[ROLELAB[u.role]||u.role, u.pgd?pgdLabel(u.pgd):'', u.email].filter(Boolean).join(' · ');
      return '<li><div class="rdpu"><b>'+esc(u.name||u.email)+'</b><small>'+esc(sub)+(u.active?'':' · <span class="neg">tài khoản đang khóa</span>')+'</small></div>'+
        '<button type="button" class="sw" role="switch" aria-checked="'+(u.allowed?'true':'false')+'" aria-label="Cho '+esc(u.name||u.email)+' dùng Trinh sát" data-sw="'+esc(u.email)+'"'+(RD.permBusy?' disabled':'')+'><i></i></button></li>'; }).join('')+'</ul>'
      :'<p class="sub">'+(U.length?'Không tìm thấy tài khoản.':'Tab Users chưa có tài khoản nào ngoài admin.')+'</p>');
  const qi=$('rdPermQ'); if(qi&&RD.permQF){ qi.focus(); qi.setSelectionRange(qi.value.length,qi.value.length); } }
async function rdPermToggle(email){ if(RD.permBusy||!Array.isArray(RD.perm)) return; const u=RD.perm.find(x=>x.email===email); if(!u) return;
  u.allowed=!u.allowed; RD.permBusy=true; rdPermRender();
  const list=RD.perm.filter(x=>x.allowed&&x.role!=='admin').map(x=>x.email);
  try{ await window.kpiApi('ai',{op:'set',emails:list}); toast((u.allowed?'Đã bật cho ':'Đã tắt cho ')+(u.name||u.email)); }
  catch(e){ u.allowed=!u.allowed; toast('Chưa lưu được: '+e.message); }
  RD.permBusy=false; rdPermRender(); }
const RD={done:false, allowed:false, chk:'', perm:null, at:null, busy:false, key:'', list:[], ai:null, aiBusy:false, more:{w:false,o:false}};
const RACT={dpd0:'Đẩy giải ngân, hạn chế tất toán sớm.', net:'Rà KH sắp tất toán, ưu tiên giữ chân và tái vay.', gnn:'Rà hồ sơ treo, gọi lại KH đã có form chưa giải ngân.',
  khm:'Dồn lead vào kênh có chuyển đổi cao nhất.', thu:'Chia lại danh sách nhắc nợ, gọi sớm nhóm DPD0.', rfw:'Siết chất lượng hồ sơ mới, rà các khoản GN đã chuyển quá hạn.',
  mbnr:'Nhắc KH nạp/rút qua MBBank khi giao dịch tại quầy.', mbtk:'Mở TK MBBank ngay khi giải ngân cho KH mới.'};
const ract=k=>RACT[k]||(SUBBH.includes(k)?'Tư vấn bảo hiểm kèm mỗi hồ sơ giải ngân.':'Đưa vào ghi chú hành động cho PGD.');
const rtrk=e=>e===REGION?R:P[POINTS.indexOf(e)];
function rdScope(){ if(isPgdUser()) return [myPgd()]; if(sel>=0) return [POINTS[sel]]; return [REGION].concat(canRank()?POINTS:[]); }
function rdScanEnt(e,out){ const nm=botName(e), dl=daysLeft(), o=rtrk(e);
  const W=(sev,k,title,txt,act)=>out.push({t:'w',sev,e,k,title,txt:nm+': '+txt,act});
  const O=(sev,k,title,txt,act)=>out.push({t:'o',sev,e,k,title,txt:nm+': '+txt,act});
  /* 1. KPI chính + KPI phụ */
  MAIN.concat(SUBMB,SUBBH).forEach(k=>{ const d=KM[k], v=kv(k,e); if(v.ht==null) return; const main=isMain(k), g=gapTxt(d,v);
    if(k==='net'&&v.th!=null&&v.th<0){ W(3,k,'NET âm','Tăng Net đang âm '+fmt(v.th)+' (MT '+fmt(v.mt)+').',ract(k)); return; }
    if(v.ht<T.warn){ if(!main&&v.ht>=0.7) return;
      W(main?(v.ht<0.7?3:2):1,k,kname(k)+' mới đạt '+pct0(v.ht),d.label+' '+fu(d.u,v.th)+' / '+(d.low?'trần ':'MT ')+fu(d.u,v.mt)+(g?', '+g:'')+'.',ract(k)); return; }
    if(v.ht<T.good&&!d.low){ const pv=dl?(v.mt-v.th)/dl:0, per=(d.u==='amt'||d.u==='cnt')&&pv>=1?' (~'+fu(d.u,pv)+'/ngày)':'';
      O(main?2:1,k,'Sắp đạt '+kname(k),d.label+' đạt '+pct0(v.ht)+', '+g+per+'.','Dồn lực vài ngày là chốt được chỉ tiêu.'); }
    if(main&&d.vs==='pct'&&v.vs!=null&&v.vs<=-0.15) W(2,k,kname(k)+' giảm '+spct(v.vs)+' so T-1',d.label+' '+fu(d.u,v.th)+', cùng kỳ tháng trước '+fu(d.u,v.t1)+'.',ract(k)); });
  /* 2. Rủi ro từ Tracking MT Vùng */
  if(o){ if(o.prfwTH>T.rfw*R.prfwMT&&R.prfwMT) W(3,'rfw','%RFW cao bất thường','%RFW '+pct2(o.prfwTH)+', gấp '+nf1.format(o.prfwTH/R.prfwMT)+' lần MT khu vực.',ract('rfw'));
    if(o.gnrfw>0) W(2,'rfw','Giải ngân mới đã quá hạn',fmt(o.gnrfw)+' giải ngân trong tháng đã chuyển quá hạn.','Gọi ngay các KH này, xem lại người thẩm định hồ sơ.');
    if(o.prgVs>T.rg) W(2,'rg','Rút gốc tăng','%rút gốc tăng '+pct1(o.prgVs)+' so T-1 (rút gốc '+fmt(o.rgTH)+').','Liên hệ KH có ý định tất toán, chào gói tái vay.'); }
  /* 3. Kênh bán */
  const chs=CH.map((c,i)=>({lab:c[1],f:kv('c'+i+'form',e),k:kv('c'+i+'khm',e),c:kv('c'+i+'f2s',e)}));
  const fTot=chs.reduce((a,x)=>a+(x.f.th||0),0), kTot=chs.reduce((a,x)=>a+(x.k.th||0),0), avg=fTot?kTot/fTot:null;
  chs.forEach(x=>{ if(x.c.vs!=null&&x.c.vs<=-0.05&&(x.f.th||0)>=10) W(1,'khm','F2S '+x.lab+' giảm '+pp(x.c.vs),'chuyển đổi kênh '+x.lab+' còn '+pct1(x.c.th)+'.','Kiểm tra tốc độ gọi lại lead của kênh '+x.lab+'.');
    if(x.f.vs!=null&&x.f.vs<=-0.2&&(x.f.t1||0)>=20) W(1,'khm','Form '+x.lab+' giảm '+spct(x.f.vs),'kênh '+x.lab+' có '+fmt(x.f.th)+' form, tháng trước '+fmt(x.f.t1)+'.','Tăng hoạt động tạo lead của kênh '+x.lab+'.');
    if(x.k.vs!=null&&x.k.vs>=0.2&&(x.k.th||0)>=5) O(1,'khm','KHM '+x.lab+' tăng '+spct(x.k.vs),'kênh '+x.lab+' đã có '+fmt(x.k.th)+' KHM.','Giữ đà, phân thêm lead cho kênh này.'); });
  const best=chs.filter(x=>x.c.th!=null&&(x.f.th||0)>=5).sort((a,b)=>b.c.th-a.c.th)[0];
  if(best&&avg&&fTot&&best.f.th/fTot<0.25&&best.c.th>avg*1.3) O(2,'khm','Kênh '+best.lab+' chuyển đổi tốt','F2S '+pct1(best.c.th)+' (bình quân '+pct1(avg)+') nhưng chỉ chiếm '+pct0(best.f.th/fTot)+' form.','Đổ thêm lead vào kênh '+best.lab+'.');
  /* 4. Bán chéo */
  const gnn=kv('gnn',e), khm=kv('khm',e), bk=kv('bhbk',e), tk=kv('mbtk',e);
  if(gnn.ht!=null&&gnn.ht>=T.good&&bk.ht!=null&&bk.ht<T.warn) O(2,'bhbk','Bán kèm bảo hiểm','GN NET đạt '+pct0(gnn.ht)+' nhưng phí BH bán kèm mới '+pct0(bk.ht)+'.','Gắn tư vấn BH vào mỗi hồ sơ giải ngân.');
  if(khm.ht!=null&&khm.ht>=T.good&&tk.ht!=null&&tk.ht<T.warn) O(1,'mbtk','Mở TK MBBank cho KH mới','KHM đạt '+pct0(khm.ht)+' nhưng mở TK MBBank mới '+pct0(tk.ht)+'.',ract('mbtk')); }
function rdScanRegionTop(out){ MAIN.forEach(k=>{ const r=kv(k,REGION); if(r.ht==null||r.ht>=T.good) return;
  const top=POINTS.map(n=>({n,v:kv(k,n)})).filter(x=>x.v.ht!=null).sort((a,b)=>b.v.ht-a.v.ht)[0];
  if(top&&top.v.ht>=1.1) out.push({t:'o',sev:1,e:top.n,k,title:'Nhân rộng cách làm '+kname(k),txt:short(top.n)+' đạt '+pct0(top.v.ht)+' trong khi khu vực mới '+pct0(r.ht)+'.',act:'Mời '+short(top.n)+' chia sẻ cách làm cho các PGD yếu.'}); }); }
function rdAnalyze(){ const sc0=rdScope(), out=[]; sc0.forEach(e=>rdScanEnt(e,out));
  if(sc0[0]===REGION&&sc0.length>1) rdScanRegionTop(out);
  if(DIRTY&&!isPgdUser()) out.push({t:'w',sev:1,e:REGION,k:'',title:'Dữ liệu có ô lẫn chữ',txt:DIRTY+' ô số có ký tự lạ, số có thể bị đọc sai.',act:'Mở trang Kiểm tra dữ liệu để xem ô nào.'});
  const rk=x=>(x.k&&isMain(x.k)?1:0)+(x.e===REGION?0.5:0);
  out.sort((a,b)=>b.sev-a.sev||rk(b)-rk(a)); RD.list=out; RD.key=ent(); }
const RSEV={w:{3:['Khẩn','crit'],2:['Cao','warn'],1:['Theo dõi','na']},o:{2:['Nên làm','good'],1:['Gợi ý','na']}};
function rdRow(x,i){ const s=RSEV[x.t][x.sev]||['','na'];
  return '<button type="button" class="rdrow '+x.t+x.sev+'" data-i="'+i+'"><span class="rdm"><b>'+esc(x.title)+'</b><span>'+esc(x.txt)+'</span><em>→ '+esc(x.act)+'</em></span><span class="pill '+s[1]+'">'+s[0]+'</span></button>'; }
function rdList(id,t,lim){ const all=RD.list.map((x,i)=>[x,i]).filter(([x])=>x.t===t), open=RD.more[t], show=open?all:all.slice(0,lim);
  $(id).innerHTML=all.length?show.map(([x,i])=>rdRow(x,i)).join('')+(all.length>lim?'<button type="button" class="link rdmore" data-m="'+t+'">'+(open?'Thu gọn':'Xem thêm '+(all.length-lim))+'</button>':'')
    :'<p class="sub">'+(t==='w'?'Không có cảnh báo nào 👍':'Chưa thấy cơ hội rõ ràng.')+'</p>';
  return all.length; }
function mdLite(t){ return String(t).split(/\n/).map(l=>{ l=esc(l).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
  if(/^#{1,4}\s/.test(l)) return '<h4>'+l.replace(/^#+\s/,'')+'</h4>'; if(/^\s*([-•*]|\d+\.)\s/.test(l)) return '<li>'+l.replace(/^\s*([-•*]|\d+\.)\s/,'')+'</li>'; return l.trim()?'<p>'+l+'</p>':''; })
  .join('').replace(/(?:<li>.*?<\/li>)+/g,m=>'<ul>'+m+'</ul>'); }
function renderCB(){ if(!rdOk()){ show('tq'); return; } rdPermRender(); const sc0=rdScope();
  $('rdScope').textContent='Phạm vi: '+(sc0[0]===REGION?'Khu vực 5.5'+(sc0.length>1?' + '+(sc0.length-1)+' PGD':''):short(sc0[0]))+'. Đổi phạm vi bằng ô “Đang xem”.';
  $('rdScan').disabled=RD.busy; $('rdScan').textContent=RD.busy?'Đang lấy số mới…':(RD.done?'Quét lại':'Quét & phân tích');
  if(!RD.done){ $('rdMeta').textContent='Chưa quét'; $('rdSum').innerHTML=''; ['rdWarn','rdOpp'].forEach(id=>$(id).innerHTML='<p class="sub">Bấm “Quét & phân tích” để bot lấy số mới nhất và tìm tín hiệu.</p>');
    $('rdWn').textContent=$('rdOn').textContent=''; $('rdCopy').hidden=true; $('rdAi').disabled=true; return; }
  if(RD.key!==ent()){ rdAnalyze(); RD.ai=null; RD.more={w:false,o:false}; }
  $('rdMeta').textContent='Quét lúc '+RD.at.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})+' · số liệu '+(META.asof||'–');
  const c=s=>RD.list.filter(x=>x.t==='w'&&x.sev===s).length, no=RD.list.filter(x=>x.t==='o').length;
  $('rdSum').innerHTML='<span class="chip crit">'+c(3)+' khẩn</span><span class="chip warn">'+c(2)+' cao</span><span class="chip na">'+c(1)+' theo dõi</span><span class="chip good">'+no+' cơ hội</span>';
  $('rdWn').textContent=rdList('rdWarn','w',6)+' tín hiệu'; $('rdOn').textContent=rdList('rdOpp','o',6)+' tín hiệu';
  $('rdCopy').hidden=false; $('rdAi').disabled=RD.aiBusy||!RD.list.length; $('rdAi').textContent=RD.aiBusy?'AI đang viết…':(RD.ai&&RD.ai.text?'Viết lại':'Viết nhận xét');
  $('rdAiBox').innerHTML=RD.ai?(RD.ai.err?'<p class="neg">'+esc(RD.ai.err)+'</p>':mdLite(RD.ai.text)+(RD.ai.cached?'<p class="foot">Nhận xét đã lưu từ lần trước (cùng số liệu).</p>':''))
    :'<p class="sub">AI chỉ đọc danh sách tín hiệu và 6 KPI chính ở trên, không đọc file gốc.</p>'; }
function rdText(){ const L=['TRINH SÁT KPI · '+botName(ent())+' · số liệu '+(META.asof||'')], W=RD.list.filter(x=>x.t==='w'), Op=RD.list.filter(x=>x.t==='o');
  L.push('','⚠️ CẢNH BÁO ('+W.length+')'); W.slice(0,10).forEach((x,i)=>L.push((i+1)+'. ['+RSEV.w[x.sev][0]+'] '+x.txt+' → '+x.act));
  L.push('','💡 CƠ HỘI ('+Op.length+')'); Op.slice(0,8).forEach((x,i)=>L.push((i+1)+'. '+x.txt+' → '+x.act));
  if(RD.ai&&RD.ai.text) L.push('','🤖 NHẬN XÉT',RD.ai.text.replace(/\*\*/g,'')); return L.join('\n'); }
async function rdScan(){ if(RD.busy||!rdOk()) return; RD.busy=true; renderCB();
  try{ if(window.kpiLoad) await window.kpiLoad(true); } finally{ RD.busy=false; }
  RD.done=true; RD.at=new Date(); RD.ai=null; RD.more={w:false,o:false}; rdAnalyze(); botLog('Trinh sát · quét · '+botName(ent())); render(); }
function rdKpiRow(n){ const o={pgd:botName(n)}; MAIN.forEach(k=>{ const d=KM[k], v=kv(k,n); o[kname(k)]=v.ht==null?null:pct0(v.ht)+' ('+fu(d.u,v.th)+' / '+(d.low?'trần ':'MT ')+fu(d.u,v.mt)+')'; });
  o.diem_MB=pct0(subScore(SUBMB,n)); o.diem_BH=pct0(subScore(SUBBH,n)); return o; }
async function rdAi(){ if(RD.aiBusy||!RD.done||!rdOk()) return; RD.aiBusy=true; renderCB(); const e=ent();
  const payload={pham_vi:botName(e), so_lieu_ngay:META.asof||'', con_lai_ngay:daysLeft(),
    kpi_chinh:MAIN.map(k=>{ const d=KM[k], v=kv(k,e); return {kpi:kname(k), thuc_hien:fu(d.u,v.th), muc_tieu:fu(d.u,v.mt), pct_dat:pct0(v.ht), so_T1:fvs(d,v.vs)||null}; }),
    kpi_phu:SUBMB.concat(SUBBH).map(k=>{ const d=KM[k], v=kv(k,e); return {kpi:kname(k), thuc_hien:fu(d.u,v.th), muc_tieu:fu(d.u,v.mt), pct_dat:pct0(v.ht)}; }),
    kenh_ban:CH.map((c,i)=>{ const f=kv('c'+i+'form',e), k=kv('c'+i+'khm',e), cv=kv('c'+i+'f2s',e); return {kenh:c[1], form:fmt(f.th), form_vs_T1:f.vs==null?null:spct(f.vs), khm:fmt(k.th)+' / MT '+fmt(k.mt), f2s:pct1(cv.th), f2s_vs_T1:cv.vs==null?null:pp(cv.vs)}; }),
    bang_pgd:(e===REGION&&canRank())?ranking().map((r,i)=>Object.assign({hang:i+1, diem:nf0.format(r.score)}, rdKpiRow(r.n))):null,
    so_voi_khu_vuc:(e!==REGION&&kv('net',REGION).mt!=null)?rdKpiRow(REGION):null,
    tin_hieu:RD.list.slice(0,40).map(x=>({loai:x.t==='w'?'canh_bao':'co_hoi', muc:RSEV[x.t][x.sev][0], noi_dung:x.txt, goi_y:x.act}))};
  try{ const j=await window.kpiApi('ai',{payload}); RD.ai={text:String(j.text||'').trim()||'(AI không trả nội dung)', cached:!!j.cached}; botLog('Trinh sát · AI · '+botName(e)); }
  catch(err){ RD.ai={err:'Chưa viết được nhận xét: '+err.message}; }
  finally{ RD.aiBusy=false; if(view==='cb') renderCB(); } }
(function rdWire(){ if(!$('rdScan')) return; $('rdScan').addEventListener('click',rdScan); $('rdAi').addEventListener('click',rdAi);
  $('rdCopy').addEventListener('click',()=>copyText(rdText()));
  $('v-cb').addEventListener('input',e=>{ if(e.target.id!=='rdPermQ') return; RD.permQ=e.target.value; RD.permQF=true; rdPermRender(); RD.permQF=false; });
  $('v-cb').addEventListener('click',e=>{ const sw=e.target.closest('[data-sw]'); if(sw){ rdPermToggle(sw.dataset.sw); return; }
    const m=e.target.closest('[data-m]'); if(m){ RD.more[m.dataset.m]=!RD.more[m.dataset.m]; renderCB(); return; }
    const r=e.target.closest('.rdrow'); if(!r) return; const x=RD.list[+r.dataset.i]; if(!x) return;
    if(x.e===REGION){ if(!isPgdUser()){ sel=-1; $('pick').value='-1'; } show('tq'); return; }
    const i=POINTS.indexOf(x.e); if(i>=0){ sel=i; $('pick').value=String(i); show('hs'); } }); })();

/* Admin tải file DN cần thu (.xlsx) lên thẳng từ máy: đọc file trên trình duyệt, gửi Apps Script ghi vào tab "DN can thu" */
function dnLoadXLSX(){ return window.XLSX?Promise.resolve(window.XLSX):new Promise((ok,no)=>{ const sc=document.createElement('script'); sc.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; sc.onload=()=>ok(window.XLSX); sc.onerror=()=>no(new Error('Không tải được bộ đọc Excel')); document.head.appendChild(sc); }); }
async function dnUpload(file){ if(!file||!window.kpiApi) return; toast('Đang đọc file…');
  try{ const X=await dnLoadXLSX(), wb=X.read(await file.arrayBuffer(),{type:'array',cellDates:true}), ws=wb.Sheets[wb.SheetNames[0]];
    const rows=X.utils.sheet_to_json(ws,{header:1,raw:true,defval:''});
    if(rows.length<3) throw new Error('File không có dữ liệu');
    const w=rows[0].length; const out=rows.map((r,i)=>{ const a=[]; for(let c=0;c<w;c++){ let v=r[c]; if(v instanceof Date) v=c; if(i===0&&c>0&&String(v).trim().toUpperCase()!=='TOTAL'&&typeof v!=='number') v=c; a.push(v==null?'':v); } return a; });
    { const t=new Date(); out[0][0]='Ngày T'+(t.getMonth()+1)+'/'+t.getFullYear(); }
    toast('Đang cập nhật…'); const j=await window.kpiApi('dnUpload',{rows:out}); toast('Đã cập nhật '+j.rows+' dòng DN cần thu');
    const rb=$('refreshBtn'); if(rb) rb.click(); }
  catch(err){ toast(err.message||'Không cập nhật được'); } }
window.KPI={boot, start:startView, render:()=>render(), setUser, setHistory, snapshotRows, monthOf, setNotes:r=>{NOTES=r||[];}, setActivity:a=>{ACT=a;}, view:()=>view};
})();

/* ================= Đăng nhập Google + gọi API ================= */
(function(){
  const C=window.KPI_CONFIG||{}, $=id=>document.getElementById(id);
  let token=null, first=true; try{ token=sessionStorage.getItem('kpi55-token'); }catch(e){}
  const msg=t=>{ $('liveMsg').textContent=t||''; };
  const askConfirm=text=>new Promise(res=>{ $('confirmText').textContent=text; $('confirmBox').hidden=false;
    const done=v=>{ $('confirmBox').hidden=true; $('confirmYes').onclick=$('confirmNo').onclick=null; res(v); };
    $('confirmYes').onclick=()=>done(true); $('confirmNo').onclick=()=>done(false); $('confirmYes').focus(); });
  async function api(action, extra){
    const r=await fetch(C.API_URL,{method:'POST',body:JSON.stringify(Object.assign({action,token},extra||{}))});
    if(!r.ok) throw new Error('Máy chủ trả lỗi '+r.status);
    const j=await r.json();
    if(!j.ok){ if(j.error==='SESSION_EXPIRED'){ signOut('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.'); throw new Error('Phiên đã hết hạn'); } throw new Error(j.error||'Lỗi không xác định'); }
    return j; }
  function showLogin(m){ $('app').hidden=true; $('login').hidden=false; $('loginMsg').textContent=m||''; renderBtn(); }
  function renderBtn(){
    if(!(window.google&&google.accounts&&google.accounts.id)){ setTimeout(renderBtn,300); return; }
    google.accounts.id.initialize({client_id:C.GOOGLE_CLIENT_ID, callback:onCred, auto_select:false, cancel_on_tap_outside:true});
    google.accounts.id.renderButton($('gbtn'),{theme:'outline',size:'large',text:'signin_with',shape:'pill',locale:'vi',width:280}); }
  async function onCred(resp){
    $('loginMsg').textContent='Đang kiểm tra quyền truy cập…';
    try{ const j=await api('login',{idToken:resp.credential}); token=j.token; try{ sessionStorage.setItem('kpi55-token',token); }catch(e){} openApp(); }
    catch(e){ $('loginMsg').textContent=e.message; } }
  function showUser(u){ $('who').textContent=(u.name?u.name+' · ':'')+u.email;
    const lab={admin:'Admin',khuvuc:'Khu vực',pgd:'PGD '+(u.pgd||'')}[u.role]||u.role; $('roleChip').textContent=lab;
    $('snapBtn').hidden=u.role!=='admin'; window.KPI_SITE=location.origin+location.pathname; }
  async function openApp(){ $('login').hidden=true; $('app').hidden=false; await load(); }
  window.kpiApi=(a,x)=>api(a,x);
  window.kpiLoad=f=>load(f);
  window.kpiNeed=async v=>{ if(v==='nk'){ try{ KPI.setActivity(await api('activity')); }catch(e){ KPI.setActivity({error:e.message}); } KPI.render(); } };
  // Hiện ngay số liệu lần trước (lưu trong phiên), rồi tải số mới ở nền
  const CK='kpi55-cache';
  function showData(j){ KPI.setUser(j.user); showUser(j.user); KPI.boot(j.sheets,j.meta);
    if(first){ KPI.start(); first=false; } else KPI.render(); }
  async function load(fresh){ fresh=fresh===true; $('refreshBtn').disabled=true; document.body.classList.add('busy');
    let cached=null; if(first){ try{ cached=JSON.parse(sessionStorage.getItem(CK)||'null'); }catch(e){} }
    if(cached){ try{ showData(cached); msg('Số liệu lúc '+(cached.meta.fetched||'')+' · đang cập nhật…'); }catch(e){ cached=null; } }
    if(!cached){ msg('Đang tải số liệu…'); if(first) $('skel').hidden=false; }
    try{ const j=await api('data',{fresh}); showData(j);
      try{ sessionStorage.setItem(CK,JSON.stringify(j)); }catch(e){}
      msg('Cập nhật lúc '+(j.meta.fetched||''));
      api('history').then(h=>{ KPI.setHistory(h.rows); KPI.render(); }).catch(()=>{});
      api('notes').then(n=>{ KPI.setNotes(n.rows); KPI.render(); }).catch(()=>{});
      if(KPI.view()==='nk') window.kpiNeed('nk'); }
    catch(e){ msg(e.message); }
    finally{ $('refreshBtn').disabled=false; document.body.classList.remove('busy'); $('skel').hidden=true; } }
  function signOut(m){
    if(token) fetch(C.API_URL,{method:'POST',body:JSON.stringify({action:'logout',token})}).catch(()=>{});
    token=null; try{ sessionStorage.removeItem('kpi55-token'); sessionStorage.removeItem('kpi55-cache'); if(m) sessionStorage.setItem('kpi55-msg',m); }catch(e){}
    try{ google.accounts.id.disableAutoSelect(); }catch(e){}
    location.replace(location.pathname+location.search); }          // tải lại trang để xóa sạch số liệu khỏi bộ nhớ
  $('refreshBtn').addEventListener('click',()=>load(true));
  $('logoutBtn').addEventListener('click',()=>signOut());
  $('snapBtn').addEventListener('click',async()=>{ const m=KPI.monthOf();
    if(!m){ msg('Không xác định được tháng của số liệu'); return; }
    if(!(await askConfirm('Chốt số tháng '+m+'? Số đã chốt trước đó của tháng này (nếu có) sẽ được thay bằng số hiện tại.'))) return;
    $('snapBtn').disabled=true; msg('Đang chốt tháng '+m+'…');
    try{ const j=await api('snapshot',{month:m, rows:KPI.snapshotRows()}); msg('Đã chốt '+j.count+' dòng số liệu tháng '+j.month); const h=await api('history'); KPI.setHistory(h.rows); KPI.render(); }
    catch(e){ msg(e.message); } finally{ $('snapBtn').disabled=false; } });
  let pending=''; try{ pending=sessionStorage.getItem('kpi55-msg')||''; sessionStorage.removeItem('kpi55-msg'); }catch(e){}
  if(!C.API_URL||/DAN_|YOUR_/.test(C.API_URL)||!C.GOOGLE_CLIENT_ID||/DAN_|YOUR_/.test(C.GOOGLE_CLIENT_ID)){ showLogin('Chưa cấu hình config.js (API_URL và GOOGLE_CLIENT_ID). Xem README.'); return; }
  if(token) openApp(); else showLogin(pending);
})();
