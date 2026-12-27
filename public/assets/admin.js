const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const IMAGES=['/assets/night.webp','/assets/grid.webp','/assets/dunne.webp','/assets/day.webp'];
const KIND={pay:'Kortbetalning',monthly:'Månadspris',quote:'Offert'};
let data=null,saved='',openId=null,uses={};
const todaySE=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Stockholm',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const fmt=v=>v==null||v===''?'':String(v).replace('.',',');
function parseMoney(v){v=String(v).trim().replace(/\s/g,'').replace(',','.');if(!v)return null;if(!/^\d+(\.\d{0,2})?$/.test(v))return NaN;return Math.round(parseFloat(v)*100)/100}
function periodStatus(p,active=true){
 if(!active)return ['off','Avstängd'];const d=todaySE();
 if(p.from&&d<p.from)return ['wait','Startar '+p.from];
 if(p.until&&d>p.until)return ['off','Avslutad '+p.until];
 return ['on','Pågår nu'+(p.until?' · till och med '+p.until:'')];
}

/* ---------- api ---------- */
async function api(action,body,raw){
 const r=await fetch('/api/admin/'+action,{method:'POST',credentials:'same-origin',headers:raw?{'Content-Type':raw}:{'Content-Type':'application/json'},body:raw?body:JSON.stringify(body||{})});
 let j={};try{j=await r.json()}catch{}
 if(r.status===401&&action!=='login'){showLogin();throw Error('Du har loggats ut. Logga in igen.')}
 if(!r.ok)throw Error(j.error||'Något gick fel ('+r.status+')');
 return j;
}
function toast(msg,bad){const t=$('#toast');t.textContent=msg;t.classList.toggle('bad',!!bad);t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),bad?5000:2600)}

/* ---------- login ---------- */
function showLogin(){$('#app').hidden=true;$('#login').hidden=false;$('#login input').focus()}
$('#login form').onsubmit=async e=>{
 e.preventDefault();const f=e.target,btn=$('button',f);btn.disabled=true;$('.err').textContent='';
 try{await api('login',{password:f.password.value});f.reset();await start()}catch(err){$('.err').textContent=err.message}
 btn.disabled=false;
};
$('#logout').onclick=async()=>{if(dirty()&&!confirm('Du har osparade ändringar. Logga ut ändå?'))return;await api('logout').catch(()=>{});location.reload()};
async function start(){
 const j=await api('me');data=j.content;uses=j.uses||{};
 data.campaign||={active:false,name:'',percent:10,from:'',until:''};['partners','cases','quotes','events','faq'].forEach(k=>data[k]||=[]);data.codes||=[];data.settings.payMethods||=['visa','mastercard','amex','applepay','googlepay'];
 saved=JSON.stringify(data);
 $('#login').hidden=true;$('#app').hidden=false;render();loadKeys();
}

/* ---------- state ---------- */
const dirty=()=>JSON.stringify(data)!==saved;
function changed(){$('#savebar').hidden=!dirty()}
addEventListener('beforeunload',e=>{if(data&&dirty()){e.preventDefault();e.returnValue=''}});
$('#undo').onclick=()=>{data=JSON.parse(saved);openId=null;render();toast('Ändringarna ångrades')};
$('#save').onclick=async()=>{
 const b=$('#save');b.disabled=true;b.textContent='Sparar…';
 try{const j=await api('save',data);data=j.content;saved=JSON.stringify(data);render();toast('Sparat ✓ Syns direkt på sidan')}
 catch(err){toast(err.message,true)}
 b.disabled=false;b.textContent='Spara';
};

/* ---------- tabs ---------- */
$$('.tabs button').forEach(b=>b.onclick=()=>{
 $$('.tabs button').forEach(x=>x.removeAttribute('aria-current'));b.setAttribute('aria-current','page');
 $$('.tab').forEach(t=>t.hidden=t.id!=='t-'+b.dataset.tab);openId=null;render();scrollTo(0,0);
 if(b.dataset.tab==='stats')loadStats();
 if(b.dataset.tab==='enq')loadEnquiries();
 if(b.dataset.tab==='book')loadBookings();
});

/* ---------- helpers ---------- */
const slug=s=>(s||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)||'item';
function uniqueId(base,list){let id=slug(base),n=2;while(list.some(x=>x.id===id))id=slug(base)+'-'+n++;return id}
function ytParse(v){
 v=(v||'').trim();if(/^[A-Za-z0-9_-]{11}$/.test(v))return {id:v};
 try{const u=new URL(v);const h=u.hostname.replace(/^www\.|^m\./,'');
  if(h==='youtu.be')return {id:u.pathname.slice(1,12)};
  if(h.endsWith('youtube.com')||h.endsWith('youtube-nocookie.com')){
   const m=u.pathname.match(/^\/(shorts|embed|live)\/([A-Za-z0-9_-]{11})/);if(m)return {id:m[2],short:m[1]==='shorts'};
   const q=u.searchParams.get('v');if(q)return {id:q};
  }}catch{}
 return null;
}
const filmThumb=f=>f.cover||(f.yt?'https://i.ytimg.com/vi/'+f.yt+'/'+(f.short?'oardefault':'hqdefault')+'.jpg':'');
function move(list,i,d){const j=i+d;if(j<0||j>=list.length)return;[list[i],list[j]]=[list[j],list[i]];render();changed()}

/* image upload, resized in the phone before sending */
function pickImage(){return new Promise(ok=>{const p=$('#picker');p.value='';p.onchange=()=>ok(p.files[0]||null);p.click()})}
async function uploadImage(){
 const file=await pickImage();if(!file)return null;
 toast('Laddar upp bild…');
 const img=await createImageBitmap(file).catch(()=>null);if(!img){toast('Kunde inte läsa bilden',true);return null}
 const k=Math.min(1,1600/Math.max(img.width,img.height)),c=document.createElement('canvas');
 c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
 const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.86));
 try{const j=await api('upload',blob,'image/jpeg');toast('Bild uppladdad – glöm inte att spara');return j.path}catch(err){toast(err.message,true);return null}
}

/* ---------- films ---------- */
function renderFilms(){
 const cats=[...new Set(data.films.map(f=>f.cat))];
 $('#films').innerHTML=data.films.map((f,i)=>{
  const open=openId==='f:'+f.id,th=filmThumb(f);
  return '<div class="card'+(f.yt?'':' dim')+'" data-i="'+i+'"><div class="sum" data-open="f:'+esc(f.id)+'"><span class="th'+(f.short?' v':'')+'" style="background-image:url(\''+esc(th)+'\')"></span><span class="meta"><strong>'+esc(f.title||'Ny film')+'</strong><small>'+esc(f.cat)+(f.time?' · '+esc(f.time):'')+'</small>'+(f.short?'<span class="tag">Short</span>':'')+(f.yt?'':'<span class="tag warn">Saknar länk – visas inte</span>')+'</span><span aria-hidden="true">'+(open?'▴':'▾')+'</span></div>'+
  (open?'<div class="edit">'+
   '<label class="f"><span>YouTube-länk</span><input data-k="ytlink" inputmode="url" placeholder="Klistra in länken från YouTube" value="'+esc(f.yt?(f.short?'https://youtube.com/shorts/':'https://youtu.be/')+f.yt:'')+'"><small>Fungerar med vanliga länkar, Shorts-länkar och youtu.be.</small></label>'+
   '<label class="f"><span>Titel</span><input data-k="title" maxlength="120" value="'+esc(f.title)+'"></label>'+
   '<div class="row2"><label class="f"><span>Kategori</span><input data-k="cat" maxlength="30" list="cats" value="'+esc(f.cat)+'"></label><label class="f"><span>Längd (valfritt)</span><input data-k="time" placeholder="0:45" maxlength="8" value="'+esc(f.time)+'"></label></div>'+
   '<label class="f" style="display:flex;gap:10px;align-items:center"><input type="checkbox" data-k="short" style="width:22px;height:22px" '+(f.short?'checked':'')+'><span style="margin:0">Det är en Short (stående video)</span></label>'+
   '<div class="f"><span>Omslagsbild</span><div class="cover"><span class="th'+(f.short?' v':'')+'" style="background-image:url(\''+esc(th)+'\')"></span><div class="acts"><button class="b ghost s" data-act="cover">Ladda upp egen</button>'+(f.cover?'<button class="b ghost s" data-act="nocover">Använd YouTubes</button>':'')+'</div></div></div>'+
   '<div class="acts"><button class="icon" data-act="up" '+(i?'':'disabled')+' aria-label="Flytta upp">▲</button><button class="icon" data-act="down" '+(i<data.films.length-1?'':'disabled')+' aria-label="Flytta ner">▼</button><span class="sp"></span><button class="b danger s" data-act="del">Ta bort</button></div>'+
  '</div>':'')+'</div>';
 }).join('')+'<datalist id="cats">'+cats.map(c=>'<option value="'+esc(c)+'">').join('')+'</datalist>';
}
$('#addFilm').onclick=()=>{
 const f={id:uniqueId('film-'+Date.now().toString(36),data.films),cat:data.films[0]?.cat||'Formula 1',title:'',yt:'',short:false,time:'',cover:''};
 data.films.unshift(f);openId='f:'+f.id;render();changed();setTimeout(()=>$('#films [data-k=ytlink]')?.focus(),50);
};
$('#films').addEventListener('input',e=>{
 const card=e.target.closest('[data-i]'),f=data.films[card.dataset.i],k=e.target.dataset.k;if(!k)return;
 if(k==='ytlink'){const p=ytParse(e.target.value);e.target.style.borderColor=e.target.value&&!p?'var(--bad)':'';if(p){f.yt=p.id;if(p.short!==undefined)f.short=p.short;}else if(!e.target.value)f.yt='';refreshSum(card,f)}
 else if(k==='short'){f.short=e.target.checked;refreshSum(card,f)}
 else {f[k]=e.target.value;refreshSum(card,f)}
 changed();
});
function refreshSum(card,f){
 const th=filmThumb(f);$$('.th',card).forEach(t=>{t.style.backgroundImage="url('"+th+"')";t.classList.toggle('v',f.short)});
 $('.meta strong',card).textContent=f.title||'Ny film';
 $('.meta small',card).textContent=f.cat+(f.time?' · '+f.time:'');
 card.classList.toggle('dim',!f.yt);
 $$('.tag',card).forEach(t=>t.remove());
 $('.meta',card).insertAdjacentHTML('beforeend',(f.short?'<span class="tag">Short</span>':'')+(f.yt?'':'<span class="tag warn">Saknar länk – visas inte</span>'));
}
$('#films').addEventListener('click',async e=>{
 const o=e.target.closest('[data-open]');if(o){openId=openId===o.dataset.open?null:o.dataset.open;render();return}
 const a=e.target.closest('[data-act]');if(!a)return;
 const i=+a.closest('[data-i]').dataset.i,f=data.films[i];
 if(a.dataset.act==='up')move(data.films,i,-1);
 if(a.dataset.act==='down')move(data.films,i,1);
 if(a.dataset.act==='del'&&confirm('Ta bort ”'+(f.title||'filmen')+'”?')){data.films.splice(i,1);openId=null;render();changed()}
 if(a.dataset.act==='cover'){const p=await uploadImage();if(p){f.cover=p;render();changed()}}
 if(a.dataset.act==='nocover'){f.cover='';render();changed()}
});

/* ---------- offers ---------- */
function renderOffers(){
 $('#offers').innerHTML=data.offers.map((o,i)=>{
  const open=openId==='o:'+o.id;
  const price=o.prices?(o.kind==='monthly'?'från ':'')+fmt(o.prices.EUR)+' € · '+fmt(o.prices.SEK)+' kr':'Pris på förfrågan';
  const saleOn=o.sale&&o.sale.percent&&periodStatus(o.sale)[0]==='on';
  return '<div class="card" data-i="'+i+'"><div class="sum" data-open="o:'+esc(o.id)+'"><span class="th" style="background-image:url(\''+esc(o.image)+'\')"></span><span class="meta"><strong>'+esc(o.name||'Ny tjänst')+'</strong><small>'+esc(price)+'</small><span class="tag'+(o.kind==='pay'?' pay':'')+'">'+KIND[o.kind]+'</span>'+(o.sale&&o.sale.percent?'<span class="tag sale">Rea −'+o.sale.percent+'%'+(saleOn?'':' (ej aktiv)')+'</span>':'')+'</span><span aria-hidden="true">'+(open?'▴':'▾')+'</span></div>'+
  (open?'<div class="edit">'+
   '<label class="f"><span>Namn</span><input data-k="name" maxlength="60" value="'+esc(o.name)+'"></label>'+
   '<label class="f"><span>Beskrivning</span><textarea data-k="text" maxlength="400" rows="4">'+esc(o.text)+'</textarea></label>'+
   '<label class="f"><span>Kategorier i butiken (skilj åt med komma, max 5)</span><input data-cats placeholder="t.ex. Sim racing, Graphics" value="'+esc((o.cats||[]).join(', '))+'"></label>'+
   '<label class="f"><span>Typ</span><select data-k="kind">'+Object.entries(KIND).map(([k,v])=>'<option value="'+k+'"'+(o.kind===k?' selected':'')+'>'+v+'</option>').join('')+'</select></label>'+
   (o.kind!=='quote'?'<div class="f"><span>Ordinarie pris'+(o.kind==='monthly'?' per månad (från)':'')+' – inkl. moms, t.ex. 99,90</span><div class="prices">'+data.currencies.map(c=>'<label><span>'+c+'</span><input inputmode="decimal" data-price="'+c+'" value="'+fmt(o.prices?.[c])+'"></label>').join('')+'</div><div class="acts" style="margin-top:10px"><button class="b ghost s" data-act="calc">Räkna från EUR</button></div></div>'+
   '<div class="sub"><strong>Rea på den här tjänsten</strong>'+(o.sale&&o.sale.percent?'<p class="status '+periodStatus(o.sale)[0]+'">'+periodStatus(o.sale)[1]+'</p>':'')+
   '<div class="row2"><label class="f"><span>Rabatt i %</span><input inputmode="numeric" data-sale="percent" placeholder="t.ex. 20" value="'+(o.sale?.percent||'')+'"></label><div></div></div>'+
   '<div class="row2"><label class="f"><span>Från (valfritt)</span><input type="date" data-sale="from" value="'+(o.sale?.from||'')+'"></label><label class="f"><span>Till och med (valfritt)</span><input type="date" data-sale="until" value="'+(o.sale?.until||'')+'"></label></div>'+
   (o.sale&&o.sale.percent?'<button class="b ghost s" data-act="nosale">Ta bort rea</button>':'')+'</div>'+
   '<label class="toggle"><span>Undanta från kampanjer</span><input type="checkbox" data-full '+(o.fullPrice?'checked':'')+'></label>':'')+
   '<div class="f"><span>Bild</span><div class="pics">'+[...new Set([...IMAGES,o.image])].map(src=>'<button data-img="'+esc(src)+'" aria-pressed="'+(o.image===src)+'" style="background-image:url(\''+esc(src)+'\')" aria-label="Välj bild"></button>').join('')+'<button class="up" data-act="img">+ Egen<br>bild</button></div></div>'+
   '<div class="acts"><button class="icon" data-act="up" '+(i?'':'disabled')+' aria-label="Flytta upp">▲</button><button class="icon" data-act="down" '+(i<data.offers.length-1?'':'disabled')+' aria-label="Flytta ner">▼</button><span class="sp"></span><button class="b danger s" data-act="del">Ta bort</button></div>'+
  '</div>':'')+'</div>';
 }).join('');
}
function roundPrice(c,v){const x=v*data.rates[c];if(['SEK','NOK','DKK'].includes(c))return Math.max(10,Math.round(x/10)*10);if(x>=100)return Math.round(x/5)*5;return Math.max(1,Math.round(x*10)/10)}
$('#addOffer').onclick=()=>{
 const o={id:uniqueId('service-'+Date.now().toString(36),data.offers),name:'',kind:'quote',text:'',image:IMAGES[0]};
 data.offers.push(o);openId='o:'+o.id;render();changed();setTimeout(()=>$('#offers .card:last-child [data-k=name]')?.focus(),50);
};
$('#offers').addEventListener('input',e=>{
 const card=e.target.closest('[data-i]'),o=data.offers[card.dataset.i];
 if(e.target.dataset.price){const v=parseMoney(e.target.value);e.target.style.color=Number.isNaN(v)?'var(--bad)':'';o.prices[e.target.dataset.price]=Number.isNaN(v)?null:v}
 else if('cats' in e.target.dataset)o.cats=e.target.value.split(',').map(s=>s.trim()).filter(Boolean)
 else if('full' in e.target.dataset){if(e.target.checked)o.fullPrice=true;else delete o.fullPrice}
 else if(e.target.dataset.sale){o.sale||={percent:0,from:'',until:''};const k=e.target.dataset.sale;if(k==='percent'){const v=e.target.value.replace(/\D/g,'');e.target.value=v;o.sale.percent=v?+v:0}else o.sale[k]=e.target.value;if(!o.sale.percent&&!o.sale.from&&!o.sale.until)delete o.sale}
 else if(e.target.dataset.k==='kind'){o.kind=e.target.value;if(o.kind==='quote')delete o.prices;else if(!o.prices)o.prices=Object.fromEntries(data.currencies.map(c=>[c,null]));render()}
 else if(e.target.dataset.k){o[e.target.dataset.k]=e.target.value;$('.meta strong',card).textContent=o.name||'Ny tjänst'}
 changed();
});
$('#offers').addEventListener('click',async e=>{
 const op=e.target.closest('[data-open]');if(op){openId=openId===op.dataset.open?null:op.dataset.open;render();return}
 const card=e.target.closest('[data-i]');if(!card)return;
 const i=+card.dataset.i,o=data.offers[i];
 const pic=e.target.closest('[data-img]');if(pic){o.image=pic.dataset.img;render();changed();return}
 const a=e.target.closest('[data-act]');if(!a)return;
 if(a.dataset.act==='calc'){const eur=o.prices?.EUR;if(!eur){toast('Fyll i EUR-priset först',true);return}data.currencies.forEach(c=>{if(c!=='EUR')o.prices[c]=roundPrice(c,eur)});render();changed();toast('Priserna räknades om – kolla och spara')}
 if(a.dataset.act==='img'){const p=await uploadImage();if(p){o.image=p;render();changed()}}
 if(a.dataset.act==='nosale'){delete o.sale;render();changed()}
 if(a.dataset.act==='up')move(data.offers,i,-1);
 if(a.dataset.act==='down')move(data.offers,i,1);
 if(a.dataset.act==='del'&&confirm('Ta bort ”'+(o.name||'tjänsten')+'”?')){data.offers.splice(i,1);openId=null;render();changed()}
});

/* ---------- settings ---------- */
const PMS=[['visa','Visa'],['mastercard','Mastercard'],['amex','American Express'],['applepay','Apple Pay'],['googlepay','Google Pay'],['klarna','Klarna'],['paypal','PayPal'],['link','Link (Stripe)']];
function renderSettings(){
 const on=data.settings.payMethods||[];
 $('#paymethods').innerHTML=PMS.map(([k,l])=>'<label class="toggle"><span>'+l+'</span><input type="checkbox" data-pm="'+k+'" '+(on.includes(k)?'checked':'')+'></label>').join('');
 $$('[data-s]').forEach(el=>el.value=data.settings[el.dataset.s]||'');
 $('#rates').innerHTML=data.currencies.filter(c=>c!=='EUR').map(c=>'<label class="f" style="margin:0"><span>1 EUR i '+c+'</span><input inputmode="decimal" data-rate="'+c+'" value="'+data.rates[c]+'"></label>').join('');
 $('#savedAt').textContent=data.savedAt?'Senast sparat '+new Date(data.savedAt).toLocaleString('sv-SE'):'';
}
$('#t-settings').addEventListener('input',e=>{
 if(e.target.dataset.pm){const k=e.target.dataset.pm,l=data.settings.payMethods||=[];if(e.target.checked){if(!l.includes(k))l.push(k)}else data.settings.payMethods=l.filter(x=>x!==k);data.settings.payMethods.sort((a,b)=>PMS.findIndex(p=>p[0]===a)-PMS.findIndex(p=>p[0]===b))}
 if(e.target.dataset.s)data.settings[e.target.dataset.s]=e.target.value;
 if(e.target.dataset.rate){const v=parseFloat(e.target.value.replace(',','.'));if(v>0)data.rates[e.target.dataset.rate]=v}
 changed();
});

/* ---------- campaigns & codes ---------- */
function renderPromo(){
 const c=data.campaign,[st,txt]=periodStatus(c,c.active);
 $('#campaign').innerHTML='<label class="toggle"><span>Kampanj på</span><input type="checkbox" data-c="active" '+(c.active?'checked':'')+'></label>'+
  '<p class="status '+st+'">'+txt+'</p>'+
  '<div class="row2"><label class="f"><span>Namn (visas i banderollen)</span><input data-c="name" maxlength="40" placeholder="t.ex. Winter Sale" value="'+esc(c.name)+'"></label><label class="f"><span>Rabatt i %</span><input data-c="percent" inputmode="numeric" value="'+(c.percent||'')+'"></label></div>'+
  '<div class="row2"><label class="f"><span>Från (valfritt)</span><input type="date" data-c="from" value="'+(c.from||'')+'"></label><label class="f"><span>Till och med (valfritt)</span><input type="date" data-c="until" value="'+(c.until||'')+'"></label></div>';
 $('#codes').innerHTML=data.codes.length?data.codes.map((k,i)=>{
  const open=openId==='c:'+i,[s2,t2]=periodStatus(k,k.active),used=uses[k.code]||0;
  return '<div class="card" data-i="'+i+'"><div class="sum" data-open="c:'+i+'"><span class="th" style="display:grid;place-items:center;font-weight:800;color:#ff6b60">−'+(k.percent||0)+'%</span><span class="meta"><strong class="code">'+esc(k.code||'NY KOD')+'</strong><small>Använd '+used+(k.maxUses?' av '+k.maxUses:'')+' gånger</small><span class="tag'+(s2==='on'?' pay':'')+'">'+t2.split(' ·')[0]+'</span></span><span aria-hidden="true">'+(open?'▴':'▾')+'</span></div>'+
  (open?'<div class="edit">'+
   '<label class="toggle"><span>Aktiv</span><input type="checkbox" data-k="active" '+(k.active?'checked':'')+'></label>'+
   '<div class="row2"><label class="f"><span>Kod</span><input data-k="code" class="code" maxlength="24" autocapitalize="characters" placeholder="t.ex. TML10" value="'+esc(k.code)+'"></label><label class="f"><span>Rabatt i %</span><input data-k="percent" inputmode="numeric" value="'+(k.percent||'')+'"></label></div>'+
   '<div class="row2"><label class="f"><span>Från (valfritt)</span><input type="date" data-k="from" value="'+(k.from||'')+'"></label><label class="f"><span>Till och med (valfritt)</span><input type="date" data-k="until" value="'+(k.until||'')+'"></label></div>'+
   '<label class="f"><span>Max antal användningar (valfritt)</span><input data-k="maxUses" inputmode="numeric" placeholder="Obegränsat" value="'+(k.maxUses||'')+'"><small>Räknas när en betalning går igenom.</small></label>'+
   '<div class="acts"><span class="sp"></span><button class="b danger s" data-act="del">Ta bort kod</button></div>'+
  '</div>':'')+'</div>'}).join(''):'<p class="hint">Inga rabattkoder än.</p>';
}
$('#campaign').addEventListener('input',e=>{
 const k=e.target.dataset.c;if(!k)return;const c=data.campaign;
 if(k==='active')c.active=e.target.checked;
 else if(k==='percent'){const v=e.target.value.replace(/\D/g,'');e.target.value=v;c.percent=v?+v:0}
 else c[k]=e.target.value;
 const [st,txt]=periodStatus(c,c.active);const p=$('#campaign .status');p.className='status '+st;p.textContent=txt;
 changed();
});
$('#addCode').onclick=()=>{data.codes.unshift({code:'',percent:10,active:true,maxUses:null,from:'',until:''});openId='c:0';render();changed();setTimeout(()=>$('#codes [data-k=code]')?.focus(),50)};
$('#codes').addEventListener('input',e=>{
 const card=e.target.closest('[data-i]'),k=data.codes[card.dataset.i],key=e.target.dataset.k;if(!key)return;
 if(key==='active')k.active=e.target.checked;
 else if(key==='code'){const v=e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g,'');e.target.value=v;k.code=v;$('.meta strong',card).textContent=v||'NY KOD'}
 else if(key==='percent'||key==='maxUses'){const v=e.target.value.replace(/\D/g,'');e.target.value=v;k[key]=v?+v:(key==='maxUses'?null:0);$('.th',card).textContent='−'+(k.percent||0)+'%';$('.meta small',card).textContent='Använd '+(uses[k.code]||0)+(k.maxUses?' av '+k.maxUses:'')+' gånger'}
 else k[key]=e.target.value;
 changed();
});
$('#codes').addEventListener('click',e=>{
 const op=e.target.closest('[data-open]');if(op){openId=openId===op.dataset.open?null:op.dataset.open;render();return}
 const a=e.target.closest('[data-act=del]');if(!a)return;const i=+a.closest('[data-i]').dataset.i;
 if(confirm('Ta bort koden '+(data.codes[i].code||'')+'?')){data.codes.splice(i,1);openId=null;render();changed()}
});

$('#testmail').onclick=async e=>{
 const b=e.currentTarget,r=$('#testmailres');b.disabled=true;b.textContent='Skickar…';r.textContent='';r.style.color='';
 try{const j=await api('testmail');r.textContent='✓ Skickat till '+j.to+' från '+j.from+'. Kolla inkorgen (och skräpposten).';r.style.color='var(--ok)'}
 catch(err){r.textContent='✗ '+err.message;r.style.color='var(--bad)'}
 b.disabled=false;b.textContent='Skicka testmejl';
};
/* ---------- statistics ---------- */
let statDays=30;
$$('#range button').forEach(b=>b.onclick=()=>{$$('#range button').forEach(x=>x.removeAttribute('aria-pressed'));b.setAttribute('aria-pressed','true');statDays=+b.dataset.d;loadStats()});
const nf=n=>new Intl.NumberFormat('sv-SE').format(n);
const pct=x=>(x*100).toLocaleString('sv-SE',{maximumFractionDigits:1})+' %';
const country=c=>{try{return new Intl.DisplayNames(['sv'],{type:'region'}).of(c)}catch{return c}};
const flag=c=>/^[A-Z]{2}$/.test(c)?String.fromCodePoint(...[...c].map(x=>127397+x.charCodeAt(0))):'🏳';
function barList(obj,{label=k=>k,max=8,gray=false}={}){
 const rows=Object.entries(obj||{}).sort((a,b)=>b[1]-a[1]).slice(0,max);if(!rows.length)return '<p class="empty">Inga data än.</p>';
 const top=rows[0][1];return '<div class="bars">'+rows.map(([k,n])=>'<div class="r"><span>'+esc(label(k))+'</span><b>'+nf(n)+'</b><i class="'+(gray?'g':'')+'" style="width:'+Math.max(1,n/top*100)+'%"></i></div>').join('')+'</div>';
}
function dayChart(days){
 const W=640,H=180,P={l:30,r:6,t:8,b:22},n=days.length,mx=Math.max(1,...days.map(d=>d.visitors));
 const nice=mx<=5?5:Math.ceil(mx/(10**Math.floor(Math.log10(mx))))*10**Math.floor(Math.log10(mx));
 const bw=(W-P.l-P.r)/n,y=v=>P.t+(H-P.t-P.b)*(1-v/nice);
 let g='';for(const v of [0,nice/2,nice])g+='<line x1="'+P.l+'" x2="'+(W-P.r)+'" y1="'+y(v)+'" y2="'+y(v)+'" stroke="rgba(244,245,242,.08)"/><text x="'+(P.l-6)+'" y="'+(y(v)+4)+'" text-anchor="end" font-size="10" fill="#b1b4bb">'+nf(Math.round(v))+'</text>';
 const step=Math.ceil(n/6);let bars='',hits='',lab='';
 days.forEach((d,i)=>{const x=P.l+i*bw,w=Math.max(1,bw-2),h=H-P.b-y(d.visitors);
  if(d.visitors)bars+='<path d="M'+(x+1)+','+(H-P.b)+'v'+(-Math.max(0,h-Math.min(4,w/2)))+'q0,-'+Math.min(4,w/2)+' '+Math.min(4,w/2)+',-'+Math.min(4,w/2)+'h'+Math.max(0,w-2*Math.min(4,w/2))+'q'+Math.min(4,w/2)+',0 '+Math.min(4,w/2)+','+Math.min(4,w/2)+'v'+Math.max(0,h-Math.min(4,w/2))+'z" fill="#b78cff"/>';
  if(d.orders)bars+='<circle cx="'+(x+bw/2)+'" cy="'+(y(d.visitors)-8)+'" r="3.5" fill="#4ade80" stroke="#1f191a" stroke-width="2"/>';
  hits+='<rect x="'+x+'" y="'+P.t+'" width="'+bw+'" height="'+(H-P.t-P.b)+'" fill="transparent" data-i="'+i+'"/>';
  if(i%step===0||i===n-1)lab+='<text x="'+(x+bw/2)+'" y="'+(H-6)+'" text-anchor="middle" font-size="10" fill="#b1b4bb">'+d.day.slice(5).replace('-','/')+'</text>';
 });
 return '<div class="chart"><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Besökare per dag">'+g+bars+lab+hits+'</svg><div class="tip"></div></div>';
}
async function loadStats(){
 const box=$('#stats');box.innerHTML='<p class="hint">Laddar…</p>';
 let s;try{s=await api('stats',{days:statDays})}catch(err){box.innerHTML='<p class="hint" style="color:var(--bad)">'+esc(err.message)+'</p>';return}
 const t=s.totals,cur=Object.entries(t.byCurrency).map(([c,v])=>nf(v/100)+' '+c).join(' · ');
 const films=Object.fromEntries(Object.entries(s.films).map(([id,n])=>[data.films.find(f=>f.id===id)?.title||id,n]));
 const items=Object.fromEntries(Object.entries(s.items).map(([id,n])=>[data.offers.find(o=>o.id===id)?.name||id,n]));
 const f=s.funnel,fun={'Besökte butiken':f.shop,'Lade i varukorgen':f.cart,'Startade kassan':f.checkout,'Betalade':f.purchase};
 box.innerHTML=
  '<div class="kpis">'+
   '<div class="kpi live"><span>Just nu</span><b>'+nf(t.live)+'</b><small>senaste 5 min</small></div>'+
   '<div class="kpi"><span>Besökare</span><b>'+nf(t.visitors)+'</b><small>'+nf(t.pageviews)+' sidvisningar</small></div>'+
   '<div class="kpi"><span>Försäljning</span><b>'+nf(t.revenueSEK)+' kr</b><small>'+(cur||'Inga köp än')+'</small></div>'+
   '<div class="kpi"><span>Ordrar</span><b>'+nf(t.orders)+'</b><small>betalda via butiken</small></div>'+
   '<div class="kpi"><span>Konvertering</span><b>'+pct(t.conversion)+'</b><small>besökare som köpte</small></div>'+
   '<div class="kpi"><span>Nyhetsbrev</span><b>'+nf(s.events.subscribe||0)+'</b><small>nya anmälningar</small></div>'+
   '<div class="kpi"><span>Offertförfrågningar</span><b>'+nf(s.events.quote+s.events.contact)+'</b><small>från butik och kontakt</small></div>'+
  '</div>'+
  (statDays>1?'<div class="panel"><h3>Besökare per dag <small><span style="color:#b78cff">■</span> besökare &nbsp;<span style="color:#4ade80">●</span> dag med köp</small></h3>'+dayChart(s.days)+'</div>':'')+
  '<div class="panel funnel"><h3>Köptratt <small>unika besökare</small></h3>'+barList(fun,{label:k=>k,max:4})+'</div>'+
  '<div class="grid2">'+
   '<div class="panel"><h3>Populära sidor</h3>'+barList(s.pages,{label:p=>({'/':'Startsidan','/index.html':'Startsidan','/shop':'Butiken','/shop.html':'Butiken','/films':'Filmer','/films.html':'Filmer','/insights.html':'Insights','/media.html':'Media','/commercial.html':'Commercial','/operations.html':'Operations','/work.html':'Our Work','/about.html':'About','/contact':'Kontakt','/contact.html':'Kontakt'})[p]||p})+'</div>'+
   '<div class="panel"><h3>Varifrån de kommer</h3>'+barList(s.refs,{label:r=>r==='(direct)'?'Direkt / okänt':r})+'</div>'+
   '<div class="panel"><h3>Länder</h3>'+barList(s.countries,{label:c=>flag(c)+' '+country(c)})+'</div>'+
   '<div class="panel"><h3>Enheter</h3>'+barList({'Mobil':s.devices.mobile||0,'Dator':s.devices.desktop||0},{gray:true})+'</div>'+
   '<div class="panel"><h3>Mest tittade filmer</h3>'+barList(films)+'</div>'+
   '<div class="panel"><h3>Lagt i varukorgen</h3>'+barList(items)+'</div>'+
  '</div>'+
  (Object.keys(s.partners||{}).length?'<div class="panel"><h3>Klick på partners</h3>'+barList(Object.fromEntries(Object.entries(s.partners).map(([id,n])=>[(data.partners||[]).find(p=>p.id===id)?.name||id,n])))+'</div>':'')+
  (Object.keys(s.utm).length?'<div class="panel"><h3>Kampanjlänkar (utm_source)</h3>'+barList(s.utm)+'</div>':'')+
  '<div class="panel orders"><h3>Senaste ordrar</h3>'+(s.orders.length?s.orders.map(o=>'<div class="o"><span>'+esc(o.items.map(i=>i.qty+' × '+i.name).join(', ')||'Order')+'</span><b>'+nf(o.total/100)+' '+o.currency+'</b><small>TML-'+esc(o.id)+(o.code?' · kod '+esc(o.code):'')+'</small><small>'+esc(o.day||'')+'</small></div>').join(''):'<p class="empty">Inga ordrar i perioden.</p>')+'</div>';
 const ch=$('#stats .chart');
 if(ch){const tip=$('.tip',ch);
  ch.addEventListener('pointermove',e=>{const r=e.target.closest('[data-i]');if(!r){tip.classList.remove('on');return}
   const d=s.days[+r.dataset.i],b=ch.getBoundingClientRect(),rb=r.getBoundingClientRect();
   tip.innerHTML='<b>'+d.day+'</b><br>'+nf(d.visitors)+' besökare · '+nf(d.pageviews)+' visningar'+(d.orders?'<br>'+d.orders+' order':'');
   tip.style.left=Math.min(b.width-70,Math.max(70,rb.left-b.left+rb.width/2))+'px';tip.style.top=(rb.top-b.top+20)+'px';tip.classList.add('on')});
  ch.addEventListener('pointerleave',()=>tip.classList.remove('on'));}
}



/* Stockholm wall time <-> UTC "YYYY-MM-DDTHH:MMZ" */
function seOffset(d){const p=new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Stockholm',hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).formatToParts(d).reduce((a,x)=>(a[x.type]=x.value,a),{});return Date.UTC(+p.year,p.month-1,+p.day,+p.hour,+p.minute)-Math.floor(d.getTime()/6e4)*6e4}
function utcToSE(v){const d=new Date(v);return new Date(d.getTime()+seOffset(d)).toISOString().slice(0,16)}
function seToUTC(v){if(!v)return '';const guess=new Date(v+'Z');const d=new Date(guess.getTime()-seOffset(guess));return d.toISOString().slice(0,16)+'Z'}
/* ---------- content lists (Innehåll) ---------- */
const PLACE={home:'Startsidan',films:'Filmsidan',both:'Båda'};
const LUI={
 partners:{hint:'Sponsorer och partners. Visas som loggor på startsidan och/eller som ”Presented by” på filmsidan. Länkarna märks som sponsrade. Klick räknas i statistiken. Utan datum syns de hela tiden.',add:'+ Ny partner',
  sum:x=>[x.name||'Ny partner',PLACE[x.place||'home']+(x.from||x.until?' · '+(x.from||'…')+' – '+(x.until||'…'):'')],thumb:x=>x.logo,
  fields:[['name','text','Namn',60],['url','url','Länk till deras sida'],['logo','image','Logga (helst PNG med genomskinlig bakgrund)'],['tagline','text','Kort text (visas på filmsidan)',80],['place','place','Var ska den synas?'],['from','date','Från (valfritt)'],['until','date','Till och med (valfritt)']],
  make:()=>({name:'',url:'',logo:'',tagline:'',place:'home',from:'',until:''})},
 cases:{hint:'Före och efter: ladda upp en bild på kundens material och en på resultatet, så får besökaren en dragbar jämförelse. Du kan också lägga in en YouTube-länk till den färdiga filmen. De två första visas på startsidan, alla i butiken.',add:'+ Nytt case',
  sum:x=>[x.title||'Nytt case',[x.service,x.client].filter(Boolean).join(' · ')],thumb:x=>x.after||x.before||(x.yt?'https://i.ytimg.com/vi/'+x.yt+'/hqdefault.jpg':''),
  fields:[['title','text','Rubrik',80],['client','text','Kund (förare/team)',60],['service','text','Tjänst (t.ex. Race edit)',40],['text','area','Beskrivning',500],['before','image','Före-bild (råmaterial)'],['after','image','Efter-bild (resultat)'],['yt','yt','YouTube-länk till färdiga filmen (valfritt)'],['url','url','Länk, t.ex. till inlägget (valfritt)']],
  make:()=>({title:'',client:'',service:'',text:'',yt:'',short:false,before:'',after:'',url:''})},
 quotes:{hint:'Lägg bara in riktiga omdömen som kunden har godkänt att du visar. Loggor visas i en rad under omdömena.',add:'+ Nytt omdöme',
  sum:x=>[x.name||'Nytt omdöme',x.role||''],thumb:x=>x.logo,
  fields:[['quote','area','Citat',320],['name','text','Namn',60],['role','text','Roll/team (t.ex. GT4-förare, Team X)',60],['logo','image','Logga (valfritt)'],['url','url','Länk (valfritt)']],
  make:()=>({quote:'',name:'',role:'',logo:'',url:''})},
 events:{hint:'Kommande tävlingshelger. Visas på startsidan (4 närmaste) och i butiken. Passerade helger försvinner automatiskt.',add:'+ Ny tävling',
  sum:x=>[(x.series||'Ny tävling')+(x.track?' – '+x.track:''),x.date?x.date+(x.end&&x.end!==x.date?' – '+x.end:''):'Inget datum'],thumb:null,
  fields:[['date','date','Startdatum'],['end','date','Slutdatum (valfritt)'],['series','text','Serie (t.ex. STCC, Porsche Carrera Cup)',40],['track','text','Bana (t.ex. Mantorp Park)',60],['note','text','Notering (valfritt)',100],['start','datetime','Starttid för racet, svensk tid (valfritt) – besökare ser den i sin egen tidszon'],['watch','text','Var man ser loppet (valfritt, på engelska)',200]],
  make:()=>({date:'',end:'',series:'',track:'',note:'',start:'',watch:''})},
 faq:{hint:'Visas längst ner i butiken. Google kan även visa frågorna direkt i sökresultaten.',add:'+ Ny fråga',
  sum:x=>[x.q||'Ny fråga',''],thumb:null,
  fields:[['q','text','Fråga',140],['a','area','Svar',900]],
  make:()=>({q:'',a:''})},
};
let curList='partners',subs=null;
function fieldHTML(x,[k,type,label,max]){
 const v=x[k]??'';
 if(type==='area')return '<label class="f"><span>'+label+'</span><textarea data-k="'+k+'" rows="4" maxlength="'+max+'">'+esc(v)+'</textarea></label>';
 if(type==='date')return '<label class="f"><span>'+label+'</span><input type="date" data-k="'+k+'" value="'+esc(v)+'"></label>';
 if(type==='datetime')return '<label class="f"><span>'+label+'</span><input type="datetime-local" data-dt="'+k+'" value="'+esc(v?utcToSE(v):'')+'"></label>';
 if(type==='place')return '<label class="f"><span>'+label+'</span><select data-k="'+k+'">'+Object.entries(PLACE).map(([a,b])=>'<option value="'+a+'"'+(v===a?' selected':'')+'>'+b+'</option>').join('')+'</select></label>';
 if(type==='image')return '<div class="f"><span>'+label+'</span><div class="imgf"><span class="th" style="background-image:url(\''+esc(v)+'\')"></span><div class="acts"><button class="b ghost s" data-up="'+k+'">'+(v?'Byt bild':'Ladda upp')+'</button>'+(v?'<button class="b ghost s" data-rm="'+k+'">Ta bort</button>':'')+'</div></div></div>';
 if(type==='yt')return '<label class="f"><span>'+label+'</span><input data-k="ytlink" inputmode="url" placeholder="Klistra in länken" value="'+esc(v?(x.short?'https://youtube.com/shorts/':'https://youtu.be/')+v:'')+'"></label>';
 return '<label class="f"><span>'+label+'</span><input data-k="'+k+'"'+(type==='url'?' type="url" inputmode="url" placeholder="https://"':'')+' maxlength="'+(max||300)+'" value="'+esc(v)+'"></label>';
}
function renderLists(){
 const box=$('#lists');if(!box)return;
 $$('#csec button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===curList));
 if(curList==='news'){renderNews();return}
 const ui=LUI[curList],arr=data[curList]||=[];
 box.innerHTML='<div class="h" style="margin-top:0"><p class="hint" style="margin:0">'+ui.hint+'</p></div><button class="b primary s" id="addItem" style="margin:6px 0 14px">'+ui.add+'</button><div class="list">'+(arr.length?arr.map((x,i)=>{
  const open=openId==='L:'+x.id,[t,sub]=ui.sum(x),th=ui.thumb?ui.thumb(x):null;
  return '<div class="card" data-i="'+i+'"><div class="sum" data-open="L:'+esc(x.id)+'">'+(ui.thumb?'<span class="th lthumb" style="background-image:url(\''+esc(th||'')+'\')">'+(th?'':'—')+'</span>':'')+'<span class="meta"><strong>'+esc(t)+'</strong><small>'+esc(sub)+'</small></span><span aria-hidden="true">'+(open?'▴':'▾')+'</span></div>'+
  (open?'<div class="edit">'+ui.fields.map(f=>fieldHTML(x,f)).join('')+
   '<div class="acts"><button class="icon" data-act="up" '+(i?'':'disabled')+' aria-label="Flytta upp">▲</button><button class="icon" data-act="down" '+(i<arr.length-1?'':'disabled')+' aria-label="Flytta ner">▼</button><span class="sp"></span><button class="b danger s" data-act="del">Ta bort</button></div></div>':'')+'</div>';
 }).join(''):'<p class="hint">Inget här än. Sektionen syns inte på sidan förrän du lagt till något.</p>')+'</div>';
 $('#addItem').onclick=()=>{const x={id:uniqueId(curList+'-'+Date.now().toString(36),arr),...ui.make()};arr.unshift(x);openId='L:'+x.id;render();changed();setTimeout(()=>$('#lists .edit input,#lists .edit textarea')?.focus(),50)};
}
$('#csec').onclick=e=>{const b=e.target.closest('[data-l]');if(!b)return;curList=b.dataset.l;openId=null;renderLists();if(curList==='news')loadSubs()};
$('#lists').addEventListener('input',e=>{
 if(curList==='news')return;
 const card=e.target.closest('[data-i]');if(!card)return;const x=data[curList][card.dataset.i],k=e.target.dataset.k;if(!k&&!e.target.dataset.dt)return;
 if(e.target.dataset.dt){x[e.target.dataset.dt]=seToUTC(e.target.value)}
 else if(k==='ytlink'){const p=ytParse(e.target.value);e.target.style.borderColor=e.target.value&&!p?'var(--bad)':'';if(p){x.yt=p.id;x.short=!!p.short}else if(!e.target.value){x.yt='';x.short=false}}
 else x[k]=e.target.value;
 const [t,sub]=LUI[curList].sum(x);$('.meta strong',card).textContent=t;$('.meta small',card).textContent=sub;
 changed();
});
$('#lists').addEventListener('click',async e=>{
 if(curList==='news')return;
 const o=e.target.closest('[data-open]');if(o){openId=openId===o.dataset.open?null:o.dataset.open;renderLists();return}
 const card=e.target.closest('[data-i]');if(!card)return;const arr=data[curList],i=+card.dataset.i,x=arr[i];
 const up=e.target.closest('[data-up]');if(up){const p=await uploadImage();if(p){x[up.dataset.up]=p;renderLists();changed()}return}
 const rm=e.target.closest('[data-rm]');if(rm){x[rm.dataset.rm]='';renderLists();changed();return}
 const a=e.target.closest('[data-act]');if(!a)return;
 if(a.dataset.act==='up')move(arr,i,-1);
 if(a.dataset.act==='down')move(arr,i,1);
 if(a.dataset.act==='del'&&confirm('Ta bort?')){arr.splice(i,1);openId=null;render();changed()}
});

/* ---------- newsletter ---------- */
let draft={subject:'',text:''};
async function loadSubs(){try{subs=await api('subs')}catch(err){subs={error:err.message}}if(curList==='news')renderNews()}
function renderNews(){
 const box=$('#lists');
 if(!subs){box.innerHTML='<p class="hint">Laddar…</p>';return}
 if(subs.error){box.innerHTML='<p class="hint" style="color:var(--bad)">'+esc(subs.error)+'</p>';return}
 const n=subs.active.length;
 box.innerHTML='<p class="hint">Besökare skriver in sin mejl längst ner på varje sida och bekräftar via en länk (dubbel bekräftelse, som GDPR rekommenderar). Varje utskick får en avregistreringslänk automatiskt.</p>'+
  '<div class="kpis" style="margin-bottom:16px"><div class="kpi"><span>Prenumeranter</span><b>'+nf(n)+'</b><small>bekräftade</small></div><div class="kpi"><span>Väntar</span><b>'+nf(subs.pending)+'</b><small>har inte bekräftat än</small></div></div>'+
  '<div class="card open newsbox"><h3 style="margin:0 0 12px">Skriv ett utskick</h3>'+
  '<label class="f"><span>Ämne</span><input id="nsub" maxlength="150" placeholder="New film: …" value="'+esc(draft.subject)+'"></label>'+
  '<label class="f"><span>Text (skriv på engelska, länkar fungerar som vanliga länkar)</span><textarea id="ntext" rows="8" maxlength="20000" placeholder="Hi,\n\nOur new film is out: https://themotorsportlab.com/films\n\nDaniel">'+esc(draft.text)+'</textarea></label>'+
  '<div class="acts"><button class="b ghost s" id="ntest">Skicka test till mig</button><span class="sp"></span><button class="b primary s" id="nsend" '+(n?'':'disabled')+'>Skicka till '+nf(n)+'</button></div><p class="hint" id="nres" style="margin:12px 0 0"></p></div>'+
  (n?'<div class="card open" style="margin-top:16px"><div class="acts"><strong style="flex:1">Bekräftade adresser</strong><button class="b ghost s" id="ncopy">Kopiera alla</button></div><div class="sublist">'+subs.active.map(s=>esc(s.email)).join('<br>')+'</div></div>':'');
 $('#nsub').oninput=e=>draft.subject=e.target.value;$('#ntext').oninput=e=>draft.text=e.target.value;
 $('#ntest').onclick=()=>sendNews(true);$('#nsend').onclick=()=>sendNews(false);
 if($('#ncopy'))$('#ncopy').onclick=async e=>{try{await navigator.clipboard.writeText(subs.active.map(s=>s.email).join(', '));toast('Kopierat')}catch{prompt('Kopiera',subs.active.map(s=>s.email).join(', '))}};
}
async function sendNews(test){
 const r=$('#nres');r.style.color='';
 if(!draft.subject.trim()||!draft.text.trim()){r.textContent='Skriv både ämne och text.';r.style.color='var(--bad)';return}
 if(!test&&!confirm('Skicka ”'+draft.subject+'” till '+subs.active.length+' prenumeranter nu? Det går inte att ångra.'))return;
 $$('#ntest,#nsend').forEach(b=>b.disabled=true);
 try{
  if(test){const j=await api('news',{...draft,test:true});r.textContent='✓ Test skickat till '+j.to+'.';r.style.color='var(--ok)'}
  else{let offset=0,sent=0,failed=[];for(;;){r.textContent='Skickar… '+sent+' av '+subs.active.length;const j=await api('news',{...draft,offset});sent+=j.sent;failed.push(...j.failed);offset=j.next;if(j.done)break}
   r.textContent='✓ Skickat till '+sent+(failed.length?'. Misslyckades: '+failed.join(', '):'.');r.style.color=failed.length?'var(--bad)':'var(--ok)';if(!failed.length)draft={subject:'',text:''}}
 }catch(err){r.textContent='✗ '+err.message;r.style.color='var(--bad)'}
 $$('#ntest,#nsend').forEach(b=>b.disabled=false);
}


/* ---------- passkeys (Face ID) & email link ---------- */
const WA=window.SimpleWebAuthnBrowser,canPk=!!(window.PublicKeyCredential&&WA);
if(canPk)$('#pkLogin').hidden=false;
if(new URLSearchParams(location.search).get('link')==='expired'){$('#altres').textContent='Länken har redan använts eller gått ut. Skicka en ny.';history.replaceState(null,'','/admin.html')}
$('#pkLogin').onclick=async e=>{
 const b=e.currentTarget,r=$('#altres');b.disabled=true;r.textContent='';
 try{const o=await api('pk-options');const resp=await WA.startAuthentication({optionsJSON:o.options});await api('pk-login',{cid:o.cid,response:resp});await start()}
 catch(err){r.textContent=err.name==='NotAllowedError'?'Avbrutet.':err.message}
 b.disabled=false;
};
$('#sendLink').onclick=async e=>{
 const b=e.currentTarget,r=$('#altres');b.disabled=true;r.textContent='Skickar…';
 try{const j=await api('send-link');r.textContent='✓ Länk skickad till '+j.to+'. Den gäller i 15 minuter.'}catch(err){r.textContent=err.message}
 b.disabled=false;
};
async function loadKeys(){
 const box=$('#pkList');if(!box)return;
 try{const j=await api('pk-list');box.innerHTML=j.keys.length?j.keys.map(k=>'<div class="pkrow"><span>'+esc(k.name)+'<small>Tillagd '+new Date(k.at).toLocaleDateString('sv-SE')+(k.used?' · senast använd '+new Date(k.used).toLocaleDateString('sv-SE'):'')+'</small></span><button class="b danger s" data-pk="'+esc(k.id)+'">Ta bort</button></div>').join(''):'<p class="hint" style="margin:0">Inga enheter tillagda än.</p>'}catch{}
}
$('#pkAdd').onclick=async e=>{
 if(!canPk){toast('Den här webbläsaren stöder inte Face ID-inloggning',true);return}
 const b=e.currentTarget;b.disabled=true;
 try{const o=await api('pk-reg-options');const resp=await WA.startRegistration({optionsJSON:o.options});
  const name=/iPhone/.test(navigator.userAgent)?'iPhone':/iPad/.test(navigator.userAgent)?'iPad':/Android/.test(navigator.userAgent)?'Android':/Mac/.test(navigator.userAgent)?'Mac':'Enhet';
  await api('pk-register',{cid:o.cid,response:resp,name});toast('Face ID tillagt ✓ Nästa gång loggar du in med ett tryck');loadKeys()}
 catch(err){toast(err.name==='NotAllowedError'?'Avbrutet':err.name==='InvalidStateError'?'Den här enheten är redan tillagd':err.message,true)}
 b.disabled=false;
};
$('#pkList').onclick=async e=>{const b=e.target.closest('[data-pk]');if(!b||!confirm('Ta bort Face ID för den här enheten?'))return;await api('pk-delete',{id:b.dataset.pk}).catch(err=>toast(err.message,true));loadKeys()};

function render(){renderFilms();renderOffers();renderPromo();renderSettings();if(curList!=='news'||!$('#nsub'))renderLists();changed()}

/* ---------- boot ---------- */
start().catch(err=>{showLogin();if(!/Logga in/.test(err.message))$('.err').textContent=err.message});

/* ---------- enquiries ---------- */
async function loadEnquiries(){
 const box=$('#enqlist');box.innerHTML='<p class="hint">Laddar…</p>';
 let list;try{list=(await api('enquiries')).list}catch(err){box.innerHTML='<p class="hint" style="color:var(--bad)">'+esc(err.message)+'</p>';return}
 box.innerHTML=list.length?list.map(q=>'<div class="panel"><h3>'+esc(q.company||q.name)+' <small>'+esc(new Date(q.at).toLocaleString('sv-SE',{dateStyle:'medium',timeStyle:'short'}))+' · '+esc(q.ref)+'</small></h3>'+
  '<p>'+[['Namn',q.name],['E-post',q.email],['Tjänster',q.services.join(', ')],['Event',q.event],['Plats',q.location],['Datum',q.date],['Budget',q.budget]].filter(x=>x[1]).map(x=>'<b>'+x[0]+':</b> '+esc(x[1])).join('<br>')+'</p>'+
  '<p style="white-space:pre-wrap;margin:14px 0">'+esc(q.description)+'</p>'+
  '<p><a class="b primary s" href="mailto:'+esc(encodeURIComponent(q.email).replace('%40','@'))+'?subject='+esc(encodeURIComponent('Re: '+q.ref+' – The Motorsport Lab'))+'">Svara</a> <button class="b ghost s" data-del="'+esc(q.key)+'">Ta bort</button></p></div>').join(''):'<p class="hint">Inga förfrågningar än. De visas här och mejlas till dig när någon skickar formuläret.</p>';
 $$('[data-del]',box).forEach(b=>b.onclick=async()=>{if(!confirm('Ta bort förfrågan? Det går inte att ångra.'))return;try{await api('enquiry-delete',{key:b.dataset.del});loadEnquiries()}catch(err){toast(err.message,true)}});
}

/* ---------- bookings ---------- */
const WD=[[1,'Måndag'],[2,'Tisdag'],[3,'Onsdag'],[4,'Torsdag'],[5,'Fredag'],[6,'Lördag'],[0,'Söndag']];
const HALVES=Array.from({length:48},(_,i)=>String(i>>1).padStart(2,'0')+':'+(i%2?'30':'00'));
async function loadBookings(){
 const box=$('#booklist');box.innerHTML='<p class="hint">Laddar…</p>';
 let j;try{j=await api('bookings')}catch(err){box.innerHTML='<p class="hint" style="color:var(--bad)">'+esc(err.message)+'</p>';return}
 const when=x=>x.kind==='call'?new Date(x.slot).toLocaleString('sv-SE',{timeZone:'Europe/Stockholm',weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):x.from+(x.to===x.from?'':' till '+x.to);
 const st={confirmed:['pay','Bekräftad'],requested:['warn','Väntar på svar'],cancelled:['','Avbokad']};
 box.innerHTML=j.list.length?j.list.map(x=>'<div class="panel"><h3>'+esc(when(x))+' <span class="tag '+st[x.status][0]+'">'+st[x.status][1]+'</span></h3><p>'+
  [['Typ',x.kind==='call'?'Samtal, 20 min':'Tävlingsdatum'],['Namn',x.name],['Företag/team',x.company],['E-post',x.email],['Event',x.event],['Plats',x.location],['Område',x.service],['Referens',x.ref]].filter(r=>r[1]).map(r=>'<b>'+r[0]+':</b> '+esc(r[1])).join('<br>')+'</p>'+
  (x.note?'<p style="white-space:pre-wrap;margin:12px 0 0">'+esc(x.note)+'</p>':'')+
  (x.status==='cancelled'?'':'<p style="margin-top:14px">'+(x.status==='requested'?'<button class="b primary s" data-bk="confirmed" data-ref="'+esc(x.ref)+'">Bekräfta</button> ':'')+'<button class="b ghost s" data-bk="cancelled" data-ref="'+esc(x.ref)+'">'+(x.status==='requested'?'Tacka nej':'Avboka')+'</button></p>')+'</div>').join(''):'<p class="hint">Inga bokningar än.</p>';
 $$('[data-bk]',box).forEach(b=>b.onclick=async()=>{
  if(b.dataset.bk==='cancelled'&&!confirm('Kunden får ett mejl om att bokningen är avbokad. Fortsätta?'))return;
  b.disabled=true;try{const r=await api('booking-status',{ref:b.dataset.ref,status:b.dataset.bk});toast(r.mailed?'Klart. Kunden har fått ett mejl.':'Klart, men mejlet gick inte iväg. Hör av dig till kunden själv.',!r.mailed);loadBookings()}catch(err){b.disabled=false;toast(err.message,true)}
 });
 const c=j.config,opt=(v)=>HALVES.map(t=>'<option'+(t===v?' selected':'')+'>'+t+'</option>').join('');
 $('#bookcfg').innerHTML='<label class="toggle"><span>Ta emot samtalsbokningar</span><input type="checkbox" id="bkOn" '+(c.active?'checked':'')+'></label>'+
  '<p class="hint">Tiderna gäller svensk tid. När reglaget är av kan besökare fortfarande skicka förfrågan om tävlingsdatum.</p>'+
  WD.map(([d,n])=>{const h=c.hours[d];return '<div class="bkday" data-d="'+d+'"><label><input type="checkbox" '+(h?'checked':'')+'> '+n+'</label><select aria-label="'+n+' från">'+opt(h?.[0]||'10:00')+'</select><select aria-label="'+n+' till">'+opt(h?.[1]||'15:00')+'</select></div>'}).join('')+
  '<div class="row2" style="margin-top:18px"><label class="f"><span>Minsta framförhållning (timmar)</span><input id="bkNotice" inputmode="numeric" value="'+c.notice+'"></label><label class="f"><span>Bokningsbart antal dagar framåt</span><input id="bkDays" inputmode="numeric" value="'+c.days+'"></label></div>'+
  '<label class="f"><span>Möteslänk som skickas till kunden (valfritt)</span><input id="bkMeet" type="url" placeholder="https://meet.google.com/…" value="'+esc(c.meet)+'"></label>'+
  '<label class="f"><span>Spärrade dagar, en per rad</span><textarea id="bkBlock" rows="3" placeholder="2027-05-06">'+esc(c.blocked.join('\n'))+'</textarea></label>'+
  '<button class="b primary" id="bkSave" style="width:100%">Spara tiderna</button>';
 $('#bkSave').onclick=async e=>{
  const hours={};$$('.bkday').forEach(r=>{const [a,b]=$$('select',r);hours[r.dataset.d]=$('input',r).checked?[a.value,b.value]:null});
  e.target.disabled=true;
  try{await api('booking-config',{active:$('#bkOn').checked,hours,notice:+$('#bkNotice').value,days:+$('#bkDays').value,meet:$('#bkMeet').value,blocked:$('#bkBlock').value.split(/[\s,]+/).filter(Boolean)});toast('Tiderna är sparade');loadBookings()}
  catch(err){toast(err.message,true);e.target.disabled=false}
 };
}
