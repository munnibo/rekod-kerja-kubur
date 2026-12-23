import '@fontsource-variable/atkinson-hyperlegible-next/wght.css';
import './style.css';
import { db as cloudDb, assets as as, downloads as dl, backup, restore, login, logout } from './cloud.js';

const $=i=>document.getElementById(i),h=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const D={clients:new Map,graves:new Map,jobs:new Map,config:new Map},got={};
let db=null,view='jadual',filt='akan',place='',month='',ready=false,F=null,tt=0,armed=0;
const pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),today=()=>iso(new Date);
const toD=s=>{const[a,b,c]=String(s).split('-').map(Number);return new Date(a,b-1,c)};
const BL=['Jan','Feb','Mac','Apr','Mei','Jun','Jul','Ogo','Sep','Okt','Nov','Dis'],HR=['Ahad','Isnin','Selasa','Rabu','Khamis','Jumaat','Sabtu'];
const tgl=(s,day)=>{if(!s)return'';const d=toD(s);return isNaN(d)?'':(day?HR[d.getDay()]+', ':'')+d.getDate()+' '+BL[d.getMonth()]+' '+d.getFullYear()};
const plus=(s,n)=>{const d=toD(s);d.setDate(d.getDate()+n);return iso(d)};
const addM=(s,n)=>{const d=toD(s),k=d.getDate(),e=new Date(d.getFullYear(),d.getMonth()+n+1,0);return iso(new Date(e.getFullYear(),e.getMonth(),Math.min(k,e.getDate())))};
const nextT=(s,u,i)=>u==.5?plus(s,15*i):addM(s,u*i),ulg=u=>u==.5?'2 kali sebulan':'ulang setiap '+u+' bulan';
const rm=n=>'RM '+(Number(n)||0).toLocaleString('en-MY',{minimumFractionDigits:2,maximumFractionDigits:2}),r2=n=>Math.round((Number(n)||0)*100)/100;
const all=c=>[...D[c]].map(([id,x])=>({...x,id})),one=(c,i)=>D[c].has(i)?{...D[c].get(i),id:i}:null;
const cfg=()=>({nama:'',bank:'',servis:['Tanam rumput','Baikpulih pusara','Pasang kepuk & batu nisan','Cat batu nisan','Cuci kepuk','Penjagaan bulanan (2x sebulan)'].map(n=>({n,p:null})),...(D.config.get('main')||{})});
const paid=j=>r2((j.bayar||[]).reduce((a,b)=>a+(Number(b.a)||0),0)),bal=j=>Math.max(0,r2((Number(j.harga)||0)-paid(j)));
const gOf=j=>one('graves',j.kubur)||{},cOf=g=>one('clients',g.client)||{};
const arw=g=>[g.arwah,g.bin].filter(Boolean).join(' ')||'Kubur tanpa nama',ser=j=>(j.servis||[]).join(', ')||'Kerja kubur';
const loc=g=>[g.tempat,g.lot&&'Lot '+g.lot].filter(Boolean).join(' · ');
const wa=t=>{let n=String(t||'').replace(/\D/g,'');if(n[0]=='0')n='6'+n;else if(n[0]=='1')n='60'+n;return n.length>9?n:''};
const map=g=>/^https:\/\//.test(g.peta||'')?g.peta:g.tempat?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(g.tempat):'';
const hit=(...x)=>{const q=$('q').value.trim().toLowerCase();return!q||q.split(/\s+/).every(w=>x.join(' ').toLowerCase().includes(w))};
function msg(j){const g=gOf(j),c=cOf(g),k=cfg(),b=bal(j);let s=`Salam ${c.nama||''},\n\n`;
 const di=`${ser(j)} untuk kubur arwah ${arw(g)}${g.tempat?' di '+loc(g):''}`;
 if(j.siap){s+=`Kerja ${di} telah siap pada ${tgl(j.tarikhSiap||j.tarikh)}.\n`;s+=b?`Jumlah: ${rm(j.harga)}\n${paid(j)?'Sudah dibayar: '+rm(paid(j))+'\n':''}Baki: ${rm(b)}\n${k.bank?'\nBayaran ke:\n'+k.bank+'\n':''}`:paid(j)?`Bayaran ${rm(paid(j))} telah diterima.\n`:''}
 else s+=`Kerja ${di} dijadualkan pada ${tgl(j.tarikh,1)}.\nHarga: ${rm(j.harga)}\n`;
 return s+'\nTerima kasih.'+(k.nama?'\n'+k.nama:'')}
const waB=j=>{const n=wa(cOf(gOf(j)).tel);return n?`<a class="b" href="https://wa.me/${n}?text=${encodeURIComponent(msg(j))}" target="_blank" rel="noopener">WhatsApp</a>`:`<button data-do="copy" data-id="${h(j.id)}">Salin mesej</button>`};
const B=(a,id,t,c='')=>`<button data-do="${a}" data-id="${h(id)}" class="${c}">${t}</button>`;
const ic=n=>`<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
const mapB=g=>map(g)?`<a class="b" href="${h(map(g))}" target="_blank" rel="noopener">${ic('pin')}Peta</a>`:'';
const foto=j=>(j.gambar||[]).length?`<div class="ph">${j.gambar.map((g,i)=>`<button data-do="lihat" data-id="${h(g)}" aria-label="Lihat gambar ${i+1}"><img src="/_blob/${h(encodeURIComponent(g))}" alt="Gambar kerja ${i+1}" loading="lazy"></button>`).join('')}</div>`:'';
const aksi=(j,b)=>`<div class="a">${j.siap?(b?B('bayar',j.id,'Rekod bayaran','p'):''):B('siap',j.id,ic('tanda')+'Tanda siap','p')}${mapB(gOf(j))}${waB(j)}${j.siap?B('siap',j.id,(j.gambar||[]).length?'Ubah gambar':'Tambah gambar'):''}${j.siap&&b?'':B('bayar',j.id,'Bayaran')}${B('job',j.id,'Ubah')}</div>`;
const tempat=g=>`<div class="at">${ic('pin')}<div><p>${h(loc(g))||'Lokasi belum diisi'}</p>${g.tanda?`<p class="m">${h(g.tanda)}</p>`:''}</div></div>`;
const hrg=j=>`<p class="amt">${rm(j.harga)}${!j.siap&&paid(j)?` <span class="m">(sudah bayar ${rm(paid(j))})</span>`:''}</p>`;
const orang=c=>`<p class="m">${h(c.nama||'Tiada client')}${c.tel?' · '+h(c.tel):''}</p>`;
function card(j){const g=gOf(j),c=cOf(g),b=bal(j),late=!j.siap&&j.tarikh<today(),t=j.siap?j.tarikhSiap||j.tarikh:j.tarikh,d=toD(t);
 const tag=j.siap?(b?['r',paid(j)?'Baki '+rm(b):'Belum bayar']:['o',j.harga?'Sudah bayar':'Siap']):late?['r','Lewat']:null;
 return `<article><div class="top"><time class="dt ${late?'r':''}" datetime="${h(t)}" title="${tgl(t,1)}"><b>${d.getDate()}</b>${BL[d.getMonth()]??''}</time><div><h3>${h(arw(g))}</h3><p>${h(ser(j))}</p></div></div>${tag?`<span class="tag ${tag[0]}">${tag[1]}</span>`:''}${tempat(g)}${orang(c)}<p class="m">${j.siap?'Siap '+tgl(t):tgl(t,1)}${+j.ulang?' · '+ulg(+j.ulang):''}</p>${j.nota?`<p>${h(j.nota)}</p>`:''}${hrg(j)}${foto(j)}${aksi(j,b)}</article>`}
function nextCard(j){const g=gOf(j),T=today();
 return `<article class="next"><p class="lead">${j.tarikh<T?'Lewat sejak '+tgl(j.tarikh):j.tarikh==T?'Kerja hari ini':'Kerja seterusnya, '+tgl(j.tarikh,1)}</p><h3>${h(arw(g))}</h3><p>${h(ser(j))}</p>${tempat(g)}${orang(cOf(g))}${j.nota?`<p>${h(j.nota)}</p>`:''}${hrg(j)}${foto(j)}${aksi(j,bal(j))}</article>`}
const sec=(t,l,f=card)=>l.length?`<h2>${h(t)}<small>${l.length}</small></h2><div class="g">${l.map(f).join('')}</div>`:'';
const none=()=>`<div class="empty"><h2>Tiada padanan</h2><p>Cuba perkataan atau tapisan lain.</p></div>`;
const jhit=j=>{const g=gOf(j),c=cOf(g);return hit(arw(g),loc(g),g.tanda,c.nama,c.tel,ser(j))};
const V={
jadual(){const J=all('jobs'),T=today();if(!J.length)return`<div class="empty"><h2>Mula dengan kerja pertama</h2><p>Isi client, kubur arwah, lokasi, servis dan harga dalam satu borang. Lepas itu semuanya tersusun di sini ikut tarikh.</p>${B('job','','Tambah kerja pertama','p')}</div>`;
 const pl=[...new Set(all('graves').map(g=>g.tempat).filter(Boolean))].sort();if(place&&!pl.includes(place))place='';
 const L=J.filter(j=>jhit(j)&&(!place||gOf(j).tempat==place)),up=L.filter(j=>!j.siap).sort((a,b)=>a.tarikh<b.tarikh?-1:1),wk=plus(T,7);
 let o=`<div class="chips">${[['akan','Akan datang'],['siap','Sudah siap']].map(([k,t])=>`<button data-f="${k}" aria-pressed="${filt==k}">${t}</button>`).join('')}${pl.length>1?`<select id="pl" aria-label="Tanah perkuburan" style="width:auto;max-width:100%"><option value="">Semua lokasi</option>${pl.map(p=>`<option ${p==place?'selected':''}>${h(p)}</option>`).join('')}</select>`:''}</div>`;
 const nx=filt=='akan'?up.find(j=>j.tarikh>=T)||up[0]:null;if(nx){up.splice(up.indexOf(nx),1);o+=nextCard(nx)}
 const s=filt=='siap'?sec('Sudah siap',L.filter(j=>j.siap).sort((a,b)=>(b.tarikhSiap||b.tarikh)<(a.tarikhSiap||a.tarikh)?-1:1).slice(0,150)):sec('Lewat',up.filter(j=>j.tarikh<T))+sec('Hari ini',up.filter(j=>j.tarikh==T))+sec('7 hari akan datang',up.filter(j=>j.tarikh>T&&j.tarikh<=wk))+sec('Kemudian',up.filter(j=>j.tarikh>wk));
 return o+(s||(nx?'':$('q').value||place?none():`<div class="empty"><h2>${filt=='siap'?'Belum ada kerja siap':'Tiada kerja dijadualkan'}</h2><p>${filt=='siap'?'Kerja yang kau tanda siap akan muncul di sini.':'Semua kerja sudah siap. Tekan Tambah untuk jadualkan yang baru.'}</p></div>`))},
kubur(){const G=all('graves');if(!G.length)return`<div class="empty"><h2>Belum ada kubur</h2><p>Simpan nama arwah, tanah perkuburan, nombor lot dan tanda berdekatan supaya senang dicari di lapangan.</p>${B('grave','','Tambah kubur','p')}</div>`;
 const L=G.filter(g=>hit(arw(g),loc(g),g.tanda,g.nota,cOf(g).nama)),m={};for(const g of L)(m['p:'+(g.tempat||'Lokasi belum diisi')]??=[]).push(g);
 return Object.keys(m).sort().map(k=>sec(k.slice(2),m[k].sort((a,b)=>arw(a).localeCompare(arw(b))),g=>{const J=all('jobs').filter(j=>j.kubur==g.id).sort((a,b)=>a.tarikh<b.tarikh?1:-1),dn=J.filter(j=>j.siap),nx=J.filter(j=>!j.siap).pop();
 return`<article><h3>${h(arw(g))}</h3>${g.meninggal?`<p class="m">Meninggal ${tgl(g.meninggal)}</p>`:''}${g.lot?`<p><b>Lot ${h(g.lot)}</b></p>`:''}${g.tanda?`<p>${h(g.tanda)}</p>`:''}<p class="m">Client: ${h(cOf(g).nama||'tiada')}</p>${g.nota?`<p>${h(g.nota)}</p>`:''}<p class="m">${nx?'Kerja seterusnya '+tgl(nx.tarikh):'Tiada kerja dijadualkan'}</p>${dn.length?`<details><summary>${dn.length} kerja sudah siap</summary><ul>${dn.map(j=>`<li>${tgl(j.tarikhSiap||j.tarikh)}: ${h(ser(j))}, ${rm(j.harga)}</li>`).join('')}</ul></details>`:''}<div class="a">${B('jobfor',g.id,'Tambah kerja','p')}${mapB(g)}${B('grave',g.id,'Ubah')}</div></article>`})).join('')||none()},
client(){const C=all('clients');if(!C.length)return`<div class="empty"><h2>Belum ada client</h2><p>Simpan nama dan nombor telefon waris. Satu client boleh ada beberapa kubur.</p>${B('client','','Tambah client','p')}</div>`;
 const L=C.filter(c=>hit(c.nama,c.tel,c.nota,...all('graves').filter(g=>g.client==c.id).map(arw))).sort((a,b)=>String(a.nama).localeCompare(b.nama));
 return sec('Semua client',L,c=>{const G=all('graves').filter(g=>g.client==c.id),ids=G.map(g=>g.id),ow=all('jobs').filter(j=>j.siap&&ids.includes(j.kubur)).reduce((a,j)=>a+bal(j),0),n=wa(c.tel);
 return`<article><div class="top"><h3>${h(c.nama)}</h3>${ow?`<span class="tag r">Hutang ${rm(ow)}</span>`:''}</div>${c.tel?`<p>${h(c.tel)}</p>`:''}${c.nota?`<p class="m">${h(c.nota)}</p>`:''}${G.length?`<ul>${G.map(g=>`<li>${h(arw(g))}${loc(g)?', '+h(loc(g)):''}</li>`).join('')}</ul>`:'<p class="m">Belum ada kubur</p>'}<div class="a">${B('gravefor',c.id,'Tambah kubur')}${n?`<a class="b" href="https://wa.me/${n}" target="_blank" rel="noopener">WhatsApp</a>`:''}${B('client',c.id,'Ubah')}</div></article>`})||none()},
bayaran(){const J=all('jobs'),P=J.flatMap(j=>(j.bayar||[]).map(b=>({...b,j}))),ow=J.filter(j=>j.siap&&bal(j)&&jhit(j)).sort((a,b)=>a.tarikh<b.tarikh?-1:1);
 const now=new Date,ms=[0,1,2,3,4,5].map(i=>iso(new Date(now.getFullYear(),now.getMonth()-i,1)).slice(0,7));if(!ms.includes(month))month=ms[0];
 const sum=m=>P.filter(p=>String(p.t).slice(0,7)==m).reduce((a,p)=>a+(Number(p.a)||0),0),mx=Math.max(1,...ms.map(sum)),nm=m=>BL[+m.slice(5)-1]+' '+m.slice(0,4),L=P.filter(p=>String(p.t).slice(0,7)==month&&jhit(p.j)).sort((a,b)=>a.t<b.t?1:-1);
 return(sec('Perlu dikutip',ow)||`<h2>Perlu dikutip</h2><p class="m">Tiada kerja siap yang belum dibayar.</p>`)+`<h2>Kutipan 6 bulan</h2>${ms.map(m=>`<button class="mo" data-m="${m}" aria-pressed="${m==month}"><span>${nm(m)}</span><span><i style="width:${sum(m)/mx*100}%"></i></span><b>${rm(sum(m))}</b></button>`).join('')}<h2>Bayaran diterima ${nm(month)}</h2>${L.map(p=>`<div class="row"><span>${h(arw(gOf(p.j)))}<br><span class="m">${tgl(p.t)} · ${h(p.c||'')} · ${h(cOf(gOf(p.j)).nama||'')}</span></span><b class="amt" style="flex:none">${rm(p.a)}</b></div>`).join('')||'<p class="m">Tiada bayaran direkodkan.</p>'}${dl&&J.length?`<div class="a">${B('csv','','Muat turun semua kerja (CSV)')}</div>`:''}`},
tetapan(){const k=cfg();return`<h2>Tetapan</h2><p>Nama servis dan maklumat bank akan dimasukkan dalam mesej WhatsApp.</p><div class="row"><span>Nama servis</span><b>${h(k.nama||'Belum diisi')}</b></div><div class="row"><span>Bank / DuitNow</span><b style="white-space:pre-line;text-align:right">${h(k.bank||'Belum diisi')}</b></div>${k.servis.map(s=>`<div class="row"><span>${h(s.n)}</span><b>${s.p==null?'Harga belum diset':rm(s.p)}</b></div>`).join('')}<div class="a">${B('config','','Ubah tetapan','p')}</div><h2>Sandaran</h2><p>Simpan satu salinan semua rekod dan gambar dalam telefon atau komputer. Pulihkan hanya menambah rekod yang tiada; rekod sedia ada tidak ditindih.</p><div class="a">${B('sandar','','Muat turun sandaran')}${B('pulih','','Pulihkan sandaran')}</div><h2>Akaun</h2><p>Log keluar jika telefon atau komputer ini dikongsi.</p><div class="a">${B('keluar','','Log keluar')}</div><input id="rf" type="file" accept=".json,application/json" hidden>`}};
function draw(){if(!ready)return;const J=all('jobs'),T=today();
 $('biz').textContent=cfg().nama||'SisKubur';$('hari').textContent=tgl(T,1);$('f1').textContent=J.filter(j=>!j.siap&&j.tarikh==T).length;$('f2').textContent=rm(J.filter(j=>j.siap).reduce((a,j)=>a+bal(j),0));$('f3').textContent=rm(J.flatMap(j=>j.bayar||[]).filter(b=>String(b.t).slice(0,7)==T.slice(0,7)).reduce((a,b)=>a+(Number(b.a)||0),0));
 const op=[...$('v').querySelectorAll('details')].map(x=>x.open);$('v').innerHTML=V[view]();$('v').querySelectorAll('details').forEach((x,i)=>x.open=!!op[i])}
function go(){const n=location.hash.slice(1);view=V[n]?n:'jadual';for(const a of $('nav').children)a.hash=='#'+view?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
 $('bar').hidden=view=='tetapan';$('add').lastChild.textContent={kubur:'Tambah kubur',client:'Tambah client'}[view]||'Tambah kerja';draw()}
addEventListener('hashchange',()=>{$('q').value='';go();scrollTo(0,0)});
// borang
const fi=(l,id,v='',t='text',x='')=>`<label class="f">${l}<input id="${id}" type="${t}" value="${h(v)}" ${x}></label>`,ta=(l,id,v='',x='')=>`<label class="f">${l}<textarea id="${id}" rows="2" ${x}>${h(v)}</textarea></label>`;
const se=(l,id,o,v)=>`<label class="f">${l}<select id="${id}">${o.map(([a,b])=>`<option value="${h(a)}" ${String(a)==String(v)?'selected':''}>${h(b)}</option>`).join('')}</select></label>`;
const cF=c=>fi('Nama client / waris','cn',c.nama,'text','required maxlength="120"')+fi('No. telefon','ct',c.tel,'tel','placeholder="012-345 6789"')+ta('Nota client','cx',c.nota);
const pick=(l,id,L,v,nw)=>se(l,id,[...L,['new',nw]],v||(L.length?L[0][0]:'new'));
const cL=()=>all('clients').sort((a,b)=>String(a.nama).localeCompare(b.nama)).map(c=>[c.id,c.nama+(c.tel?' ('+c.tel+')':'')]),gL=()=>all('graves').sort((a,b)=>arw(a).localeCompare(arw(b))).map(g=>[g.id,arw(g)+(g.tempat?', '+loc(g):'')]);
const gF=(g,cl)=>`<div class="two">${fi('Nama arwah','ga',g.arwah,'text','required maxlength="120"')}${fi('Bin / binti','gb',g.bin,'text','placeholder="bin Ahmad"')}</div>${fi('Tanah perkuburan','gt',g.tempat,'text','required list="tl" placeholder="Nama tanah perkuburan dan kawasan"')}<datalist id="tl">${[...new Set(all('graves').map(x=>x.tempat).filter(Boolean))].map(x=>`<option value="${h(x)}">`).join('')}</datalist><div class="two">${fi('No. lot / plot','gl',g.lot)}${fi('Tarikh meninggal','gd',g.meninggal,'date')}</div>${fi('Tanda untuk cari kubur','gm',g.tanda,'text','placeholder="Contoh: baris 3, tepi pokok kemboja"')}${fi('Link Google Maps','gp',g.peta,'url','placeholder="https://maps.app.goo.gl/…" pattern="https://.*"')}${ta('Nota kubur','gx',g.nota)}${pick('Client','gc',cL(),cl||g.client,'+ Client baru')}<fieldset class="n" id="nc">${cF({})}</fieldset>`;
const foot=(del)=>`<p class="err" id="er" role="alert" hidden></p><div class="foot"><button type="submit" class="p" id="sv">Simpan</button><button type="button" data-do="tutup">Tutup</button>${del?'<button type="button" class="del" data-do="padam">Padam</button>':''}</div>`;
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
function form(t,id='',pre=''){F={t,id,pre,ids:[nid(),nid(),nid()],man:!!id};armed=0;let b='',ti='';
 if(t=='client'){ti=id?'Ubah client':'Client baru';b=cF(one('clients',id)||{})}
 if(t=='grave'){ti=id?'Ubah kubur':'Kubur baru';b=gF(one('graves',id)||{},pre)}
 if(t=='job'){const j=one('jobs',id)||{},k=cfg().servis.map(s=>s.n),S=[...new Set([...k,...(j.servis||[])])];ti=id?'Ubah kerja':'Kerja baru';
  b=pick('Kubur','jg',gL(),j.kubur||pre,'+ Kubur baru')+`<fieldset class="n" id="ng">${gF({},'')}</fieldset><div class="f" id="sl">Jenis servis</div><div class="chips" role="group" aria-labelledby="sl">${S.map((s,i)=>`<label><input type="checkbox" class="sx" id="s${i}" value="${h(s)}" ${(j.servis||[]).includes(s)?'checked':''}>${h(s)}</label>`).join('')}</div>${fi('Servis lain','jo','','text','placeholder="Contoh: potong rumput"')}<div class="two">${fi('Tarikh kerja','jt',j.tarikh||today(),'date','required')}${fi('Harga (RM)','jh',j.harga??'','number','min="0" step="0.01" inputmode="decimal" required')}</div>${se('Ulang kerja','ju',[[0,'Sekali sahaja'],[.5,'2 kali sebulan (setiap 15 hari)'],[1,'Setiap bulan'],[2,'Setiap 2 bulan'],[3,'Setiap 3 bulan'],[6,'Setiap 6 bulan'],[12,'Setiap tahun']],j.ulang||0)}${id?se('Status','js',[['0','Belum siap'],['1','Sudah siap']],j.siap?1:0):''}${ta('Nota kerja','jx',j.nota)}`}
 if(t=='bayar'){const j=one('jobs',id);if(!j)return F=null;ti='Bayaran';b=`<p style="margin:0"><b>${h(arw(gOf(j)))}</b><br>${h(ser(j))}</p><div class="row"><span>Harga</span><b class="amt">${rm(j.harga)}</b></div>${(j.bayar||[]).map((p,i)=>`<div class="row"><span>${tgl(p.t)} · ${h(p.c)}</span><span><b class="amt">${rm(p.a)}</b> <button type="button" data-do="buang" data-id="${i}">Buang</button></span></div>`).join('')}<div class="row"><span>Baki</span><b class="amt">${rm(bal(j))}</b></div><div class="two">${fi('Bayaran diterima (RM)','ba',bal(j)||'','number','min="0.01" step="0.01" inputmode="decimal" required')}${fi('Tarikh','bt',today(),'date','required')}</div>${se('Cara bayar','bc',['Tunai','QR','Transfer',"Touch 'n Go",'Lain-lain'].map(x=>[x,x]),'Tunai')}`}
 if(t=='siap'){const j=one('jobs',id);if(!j)return F=null;F.ph=(j.gambar||[]).map(g=>({id:g}));ti=j.siap?'Gambar kerja':'Kerja siap';b=`<p style="margin:0"><b>${h(arw(gOf(j)))}</b><br>${h(ser(j))}</p>${j.siap?'':fi('Tarikh siap','sd',today(),'date','required')}${as?fi('Gambar selepas kerja (tidak wajib)','gf','','file','accept="image/*" multiple')+'<p class="m" style="margin:6px 0 0">Ambil gambar terus atau pilih dari telefon. Boleh lebih daripada satu.</p>':'<p class="m">Muat naik gambar tidak tersedia di sini.</p>'}<div class="phe" id="pe"></div>`}
 if(t=='config'){const k=cfg();ti='Tetapan';b=fi('Nama servis kau','kn',k.nama)+ta('Maklumat bank / DuitNow','kb',k.bank,'placeholder="Nama bank, no. akaun, nama pemilik"')+`<div class="f">Senarai servis dan harga biasa (RM)</div><div id="sr">${k.servis.map(sr).join('')}</div><button type="button" data-do="sr" style="margin-top:8px">Tambah servis</button>`}
 $('d').innerHTML=`<form id="fm"><h2>${ti}</h2>${b}${foot(id&&t!='siap'&&t!='bayar'&&t!='config')}</form>`;sync();if(t=='siap'){phs();if(!one('jobs',id).siap)$('sv').textContent='Simpan & tanda siap'}if(!$('d').open)$('d').showModal();$('d').scrollTop=0}
const phs=()=>{if($('pe'))$('pe').innerHTML=F.ph.map((p,i)=>`<div><img src="${p.url||'/_blob/'+h(encodeURIComponent(p.id))}" alt="Gambar ${i+1}"><button type="button" data-do="phx" data-id="${i}">Buang</button></div>`).join('')};
const kecil=f=>new Promise((ok,no)=>{const u=URL.createObjectURL(f),m=new Image;m.onload=()=>{const k=Math.min(1,1280/Math.max(m.naturalWidth,m.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(m.naturalWidth*k));c.height=Math.max(1,Math.round(m.naturalHeight*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(m,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?ok(b):no(Error()),'image/jpeg',.78)};m.onerror=()=>{URL.revokeObjectURL(u);no(Error())};m.src=u});
async function pilih(L){const f=F;let bad=0;busy++;$('sv').disabled=true;say('');for(const x of L)try{const b=await kecil(x);if(F!==f)break;F.ph.push({blob:b,url:URL.createObjectURL(b)});phs()}catch{bad++}busy--;if(F===f){$('sv').disabled=false;if(bad)say(bad+' gambar tak dapat dibaca. Cuba format JPG atau PNG.')}}
const buangG=L=>L.forEach(g=>as?.delete(g).catch(()=>{}));
let busy=0,sn=0;const sr=(s={})=>{sn++;return`<div class="sv"><input id="n${sn}" class="kn" aria-label="Nama servis" value="${h(s.n)}"><input id="p${sn}" class="kp" type="number" min="0" step="0.01" inputmode="decimal" aria-label="Harga" placeholder="Harga" value="${h(s.p)}"><button type="button" data-do="srx" aria-label="Buang servis">✕</button></div>`};
const tog=(i,on)=>{if($(i)){$(i).hidden=!on;$(i).disabled=!on}};
function sync(){if($('jg'))tog('ng',$('jg').value=='new');if($('gc'))tog('nc',$('gc').value=='new')}
const say=t=>{if($('er')){$('er').textContent=t;$('er').hidden=!t}};
const why=e=>e?.code=='conflict'?'Rekod ini baru diubah di peranti lain. Semak semula, kemudian simpan sekali lagi.':e?.code=='auth'?'Log masuk dahulu, kemudian cuba sekali lagi.':e?.code=='password'?'Kata laluan salah.':e?.code=='locked'?'Terlalu banyak cubaan. Tunggu 15 minit.':e?.code=='network'?'Tiada sambungan. Periksa internet dan cuba lagi.':e?.code=='setup'?'Kata laluan app belum disediakan di Cloudflare (APP_PASSWORD).':e?.code=='backup'?'Fail sandaran tidak sah atau tidak lengkap.':e?.code=='images'?'Gambar tak dapat disimpan. Had percuma mungkin sudah penuh; cuba esok atau buang gambar lama.':e?.code=='too_large'?'Fail atau rekod terlalu besar.':e?.code=='quota_or_state'?'Ruang gambar penuh. Buang gambar lama dahulu.':e?.code=='quota_exceeded'?'Ruang simpanan penuh. Padam rekod lama dahulu.':e?.code=='invalid_argument'?'Akaun ini tiada kebenaran untuk mengubah rekod.':'Tak dapat disimpan. Periksa internet dan cuba lagi.';
const toast=(t,un)=>{clearTimeout(tt);$('toast').innerHTML=`<span>${h(t)}</span>${un?'<button>Batalkan</button>':''}`;$('toast').hidden=false;const b=$('toast').querySelector('button');if(b)b.onclick=()=>{$('toast').hidden=true;un().catch(e=>toast(why(e)))};tt=setTimeout(()=>$('toast').hidden=true,un?9000:4000)};
const val=i=>$(i).value.trim(),strip=({id,...x})=>x,put=async(c,id,x)=>{await db.doc(c+'/'+id).set(x);D[c].set(id,x);draw()};
const rC=()=>({nama:val('cn'),tel:val('ct'),nota:val('cx')});
async function sG(id){let c=$('gc').value;if(c=='new'){c=F.ids[0];await put('clients',c,rC())}
 await put('graves',id,{arwah:val('ga'),bin:val('gb'),tempat:val('gt'),lot:val('gl'),meninggal:val('gd'),tanda:val('gm'),peta:val('gp'),nota:val('gx'),client:c});return id}
async function done(j,x){const id=j.id,o=strip(j),n={...o,...x,siap:true,tarikhSiap:x.tarikhSiap||today()};let nx=null;
 if(+n.ulang&&!n.next){let i=1,t=nextT(n.tarikh,+n.ulang,i);while(t<=today()&&i<600)t=nextT(n.tarikh,+n.ulang,++i);nx=n.next=nid();
  await put('jobs',nx,{kubur:n.kubur,servis:n.servis,tarikh:t,harga:n.harga,ulang:n.ulang,nota:n.nota||'',siap:false,bayar:[]});n.nt=t}
 const nt=n.nt;delete n.nt;await put('jobs',id,n);
 toast(nt?'Siap. Kerja seterusnya '+tgl(nt):'Kerja ditanda siap',async()=>{await put('jobs',id,n.gambar?{...o,gambar:n.gambar}:o);if(nx){await db.doc('jobs/'+nx).delete();D.jobs.delete(nx);draw()}})}
async function save(){const{t,id}=F;
 if(t=='client')await put('clients',id||F.ids[0],rC());
 if(t=='grave')await sG(id||F.ids[1]);
 if(t=='job'){const S=[...document.querySelectorAll('.sx:checked')].map(x=>x.value);if(val('jo'))S.push(val('jo'));if(!S.length){say('Pilih sekurang-kurangnya satu jenis servis.');return}
  let g=$('jg').value;if(g=='new')g=await sG(F.ids[1]);
  const o=one('jobs',id)||{siap:false,bayar:[]},x={kubur:g,servis:S,tarikh:val('jt'),harga:r2(val('jh')),ulang:+$('ju').value,nota:val('jx')},s=$('js')?.value=='1';
  if(s&&!o.siap){close();await done(o,x);return}
  const n={...strip(o),...x,siap:s};if(!s)delete n.tarikhSiap;await put('jobs',id||F.ids[2],n)}
 if(t=='bayar'){const j=one('jobs',id),a=r2(val('ba'));if(a>bal(j)){say('Jumlah melebihi baki '+rm(bal(j))+'. Ubah harga kerja dahulu jika perlu.');return}
  await put('jobs',id,{...strip(j),bayar:[...(j.bayar||[]),{a,t:val('bt'),c:$('bc').value}]});close();toast('Bayaran '+rm(a)+' disimpan',()=>put('jobs',id,strip(j)));return}
 if(t=='siap'){const f=F,nw=f.ph.filter(p=>!p.id),sd=$('sd')&&val('sd');let i=0;for(const p of nw){$('sv').textContent=`Memuat naik ${++i}/${nw.length}…`;p.id=(await as.upload(p.blob,{type:'image/jpeg'})).id}
  const j=one('jobs',id),g=f.ph.map(p=>p.id),old=(j.gambar||[]).filter(x=>!g.includes(x));if(j.siap){await put('jobs',id,{...strip(j),gambar:g});toast('Gambar disimpan')}else await done(j,{tarikhSiap:sd,gambar:g});
  buangG(old);close();return}
 if(t=='config')await put('config','main',{nama:val('kn'),bank:val('kb'),servis:[...document.querySelectorAll('.sv')].map(r=>({n:r.querySelector('.kn').value.trim(),p:r.querySelector('.kp').value===''?null:r2(r.querySelector('.kp').value)})).filter(s=>s.n)});
 close();toast('Disimpan')}
const close=()=>{F=null;if($('d').open)$('d').close()};$('d').addEventListener('close',()=>{F=null});
async function guard(fn,b){if(b?.disabled)return;if(!db){toast('Belum bersambung ke simpanan');return}if(b)b.disabled=true;const s=setTimeout(()=>F?say('Masih menyimpan. Periksa internet dan jangan tutup lagi.'):toast('Masih menyimpan. Periksa internet.'),10000);try{await fn()}catch(e){F?say(why(e)):toast(why(e))}clearTimeout(s);if(b){b.disabled=false;if(F?.t=='siap')b.textContent='Cuba simpan lagi'}}
function rel(){const o=[];const J=g=>all('jobs').filter(j=>j.kubur==g).forEach(j=>o.push(['jobs',j.id])),G=g=>{o.push(['graves',g]);J(g)};
 if(F.t=='client'){o.push(['clients',F.id]);all('graves').filter(g=>g.client==F.id).forEach(g=>G(g.id))}if(F.t=='grave')G(F.id);if(F.t=='job')o.push(['jobs',F.id]);return o}
const cell=s=>{s=String(s??'');if(/^[=+\-@\t]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'};
async function kerja(t,fn){if(busy)return;busy++;note('');toast(t);clearTimeout(tt);try{toast(await fn())}catch(e){toast(why(e))}busy--}
const A={keluar:()=>kerja('Log keluar…',async()=>{await logout();location.reload();return'Sudah log keluar'}),sandar:()=>kerja('Menyediakan sandaran…',async()=>{await dl.save({filename:'sandaran-siskubur-'+today()+'.json',data:await backup()});return'Sandaran dimuat turun'}),pulih:()=>$('rf').click(),client:i=>form('client',i),grave:i=>form('grave',i),job:i=>form('job',i),jobfor:i=>form('job','',i),gravefor:i=>form('grave','',i),bayar:i=>form('bayar',i),config:()=>form('config'),tutup:close,
 siap:i=>form('siap',i),phx:i=>{F.ph.splice(+i,1);phs()},
 lihat:i=>{const u='/_blob/'+encodeURIComponent(i);$('pv').innerHTML=`<img src="${h(u)}" alt="Gambar kerja"><div class="a">${dl?B('simpanG',i,'Muat turun','p'):''}${B('tutupG','','Tutup')}</div>`;$('pv').showModal()},tutupG:()=>$('pv').close(),
 simpanG:async i=>{try{const b=await(await fetch('/_blob/'+encodeURIComponent(i))).blob();await dl.save({filename:'gambar-kerja-'+i.slice(0,6)+'.jpg',data:b})}catch{$('pv').close();toast('Muat turun tidak dibuat')}},
 copy:i=>navigator.clipboard.writeText(msg(one('jobs',i))).then(()=>toast('Mesej disalin'),()=>toast('Tak dapat salin')),
 sr:()=>$('sr').insertAdjacentHTML('beforeend',sr()),srx:(i,b)=>b.parentNode.remove(),
 buang:(i,b)=>guard(async()=>{const id=F.id,j=one('jobs',id);await put('jobs',id,{...strip(j),bayar:j.bayar.filter((_,k)=>k!=i)});form('bayar',id);toast('Bayaran dibuang',()=>put('jobs',id,strip(j)))},b),
 padam:(i,b)=>{const R=rel();if(!armed){armed=1;b.textContent=R.length>1?`Padam sekali ${R.filter(r=>r[0]=='graves').length} kubur, ${R.filter(r=>r[0]=='jobs').length} kerja?`:'Pasti padam?';return}
  guard(async()=>{const old=R.map(([c,id])=>[c,id,D[c].get(id)]);for(const[c,id]of [...R].reverse()){await db.doc(c+'/'+id).delete();D[c].delete(id)}close();draw();const gs=old.flatMap(o=>o[2]?.gambar||[]),gt=setTimeout(()=>buangG(gs),12000);toast('Rekod dipadam',async()=>{clearTimeout(gt);for(const[c,id,x]of old)await put(c,id,x)})},b)},
 csv:()=>{const L=[['Tarikh','Status','Tarikh siap','Client','Telefon','Arwah','Tanah perkuburan','Lot','Servis','Harga','Dibayar','Baki','Nota'],...all('jobs').sort((a,b)=>a.tarikh<b.tarikh?-1:1).map(j=>{const g=gOf(j),c=cOf(g);return[j.tarikh,j.siap?'Siap':'Belum siap',j.tarikhSiap||'',c.nama,c.tel,arw(g),g.tempat,g.lot,ser(j),j.harga,paid(j),bal(j),j.nota]})];
  dl.save({filename:'rekod-kerja-kubur-'+today()+'.csv',data:'\ufeff'+L.map(r=>r.map(cell).join(',')).join('\r\n')}).catch(()=>toast('Muat turun tidak dibuat'))}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.do)A[b.dataset.do](b.dataset.id,b);if(b.dataset.f){filt=b.dataset.f;draw()}if(b.dataset.m){month=b.dataset.m;draw()}});
$('add').onclick=()=>ready?form(view=='kubur'?'grave':view=='client'?'client':'job'):toast('Rekod masih dimuatkan');
$('q').oninput=draw;
document.addEventListener('change',e=>{if(e.target.id=='gf'&&F){const L=[...e.target.files];e.target.value='';pilih(L);return}if(e.target.id=='rf'){const f=e.target.files[0];e.target.value='';if(f)kerja('Memulihkan rekod…',async()=>{const n=await restore(await f.text(),(i,t)=>{$('toast').firstChild.textContent=`Memulihkan ${i}/${t}…`});return n?n+' rekod dipulihkan':'Semua rekod dalam sandaran sudah ada'});return}if(e.target.id=='pl'){place=e.target.value;draw()}sync();
 if(e.target.className=='sx'&&F&&!F.id&&e.target.checked&&/2x sebulan/i.test(e.target.value)&&$('ju').value=='0')$('ju').value='0.5';
 if(e.target.className=='sx'&&F&&!F.man){const p=cfg().servis,s=[...document.querySelectorAll('.sx:checked')].map(x=>p.find(k=>k.n==x.value)?.p).filter(x=>x!=null);$('jh').value=s.length?r2(s.reduce((a,b)=>a+Number(b),0)):''}});
document.addEventListener('input',e=>{if(e.target.id=='jh'&&F)F.man=true});
$('d').addEventListener('submit',e=>{e.preventDefault();say('');guard(save,$('sv'))});
const note=t=>{$('note').textContent=t;$('note').hidden=!t};
go();
const tm=setTimeout(()=>note('Rekod belum dapat dimuatkan sepenuhnya. Periksa internet.'),10000);
db=cloudDb;
for(const c of Object.keys(D))db.collection(c).onSnapshot(sn=>{D[c]=new Map(sn.docs.map(x=>[x.id,x.data()]));got[c]=1;
 if(Object.keys(got).length==4){clearTimeout(tm);note('');ready=true;draw()}},e=>{clearTimeout(tm);note(e?.code=='auth'?'':e?.code=='setup'?why(e):'Sambungan ke rekod terputus. Rekod terkini akan muncul semula apabila internet pulih.')});
addEventListener('perlu-login',()=>{if(!$('lg').open)$('lg').showModal()});
$('lg').addEventListener('cancel',e=>e.preventDefault());
$('ls').onchange=e=>$('lp').type=e.target.checked?'text':'password';
$('lf').onsubmit=async e=>{e.preventDefault();$('lb').disabled=true;$('le').hidden=true;
 try{await login($('lp').value);$('lp').value='';$('ls').checked=false;$('lp').type='password';$('lg').close()}catch(x){$('le').textContent=why(x);$('le').hidden=false}$('lb').disabled=false};
db.start();
