const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};

/* ---------- content (edited in /admin) ---------- */
let C=null,films=[],offers=[],EMAIL='info@themotorsportlab.com',PR=null;
const READY=Promise.all([fetch('/api/content').then(r=>{if(!r.ok)throw 0;return r.json()}).catch(()=>fetch('/content.json').then(r=>r.json())),import('/assets/pricing.mjs')]).then(([c,pr])=>{
 C=c;PR=pr;offers=c.offers;films=c.films.filter(f=>f.yt);EMAIL=c.settings.email;
 promo(c);
 $$('[data-set=email]').forEach(a=>{a.href='mailto:'+EMAIL;if(a.dataset.text!=='keep')a.textContent=EMAIL});
 $$('[data-set=youtube]').forEach(a=>{a.href=c.settings.youtube;a.hidden=!c.settings.youtube});
 $$('[data-set=tiktok]').forEach(a=>{a.href=c.settings.tiktok;a.hidden=!c.settings.tiktok});
 ['instagram','facebook'].forEach(k=>$$('[data-set='+k+']').forEach(a=>{a.href=c.settings[k]||'';a.hidden=!c.settings[k]}));
 // The page keeps its own text until these fields have been rewritten in /admin.
 const own=(k,old)=>{const t=(c.settings[k]||'').trim();if(t&&t!==old)$$('[data-set='+k+']').forEach(el=>el.textContent=t)};
 own('heroText','Independent racing films and technical explainers, plus a creative studio for drivers and teams.');
 own('studioText','Video, graphics and sponsor materials for drivers and teams. Fixed-price packages you can book today.');
 const st=c.settings,name=st.legalName||'The Motorsport Lab';
 $$('[data-set=legalName]').forEach(el=>el.textContent=name);
 $$('[data-set=orgLine]').forEach(el=>el.textContent=st.orgNumber?' · Org. no '+st.orgNumber:'');
 $$('[data-set=orgText]').forEach(el=>el.innerHTML=(st.orgNumber?'Org. no: '+esc(st.orgNumber):'')+(st.vatNumber?' · VAT no: '+esc(st.vatNumber):'')+(st.orgNumber||st.vatNumber?'<br>':''));
 $$('[data-set=addressText]').forEach(el=>el.innerHTML=st.address?esc(st.address).replace(/\n/g,', ')+'<br>':'');
 $$('[data-set=addressInline]').forEach(el=>el.textContent=st.address?st.address.replace(/\n/g,', ')+', ':'');
 $$('[data-set=phoneText]').forEach(el=>el.innerHTML=st.phone?'<br>Phone: '+esc(st.phone):'');
 return c;
});

/* ---------- cookie-free statistics ---------- */
function track(t,e,d){
 if(navigator.webdriver||location.pathname.startsWith('/admin'))return;
 const body=JSON.stringify({t,e,d,p:location.pathname,r:document.referrer,u:new URLSearchParams(location.search).get('utm_source')||''});
 try{if(!navigator.sendBeacon?.('/api/hit',new Blob([body],{type:'application/json'})))fetch('/api/hit',{method:'POST',body,headers:{'Content-Type':'application/json'},keepalive:true})}catch{}
}
track('pv');

/* ---------- currency ---------- */
function guessCurrency(){
 const l=(navigator.language||'en').toLowerCase();
 if(l.startsWith('sv'))return 'SEK';if(/^(nb|nn|no)/.test(l))return 'NOK';if(l.startsWith('da'))return 'DKK';
 if(l==='en-gb')return 'GBP';if(l==='en-us')return 'USD';if(l.endsWith('-ca'))return 'CAD';if(l==='en-au')return 'AUD';
 return 'EUR'
}
let currency=store.get('tml-currency',null)||guessCurrency();
const money=(n,c=currency)=>{const f=Math.abs(n*100-Math.round(n)*100)>.5;return new Intl.NumberFormat('en-GB',{style:'currency',currency:c,currencyDisplay:['SEK','NOK','DKK'].includes(c)?'code':'symbol',minimumFractionDigits:f?2:0,maximumFractionDigits:f?2:0}).format(n)};
/* site-wide campaign strip */
function promo(c){
 const k=PR.liveCampaign(c);if(!k||!head)return;
 const until=k.until?' · until '+new Date(k.until+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'}):'';
 head.insertAdjacentHTML('afterbegin','<a class="promo" href="/shop.html"><b>'+esc(k.name||'Sale')+'</b> '+k.percent+'% off '+(c.offers.some(o=>o.kind!=='quote'&&o.fullPrice)?'selected':'all')+' packages'+esc(until)+' <span>Shop now →</span></a>');
 document.body.classList.add('has-promo');
}
function setCurrency(c){currency=c;store.set('tml-currency',c);$$('select[data-currency]').forEach(s=>s.value=c);document.dispatchEvent(new Event('currency'))}
READY.then(c=>{
 if(!c.currencies.includes(currency))currency='EUR';
 $$('select[data-currency]').forEach(s=>{s.innerHTML=c.currencies.map(x=>'<option>'+x+'</option>').join('');s.value=currency;s.onchange=()=>setCurrency(s.value)});
});

/* ---------- cart count ---------- */
const CART='tml-cart-v3';
function cartCount(bump){
 const n=Object.values(store.get(CART,{})).reduce((a,b)=>a+(+b||0),0);
 document.body.classList.toggle('has-cart',n>0);
 $$('.cartbtn .n').forEach(el=>{el.textContent=n;if(bump){el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump')}});
}

/* ---------- price list (home and division pages): order straight from the row ---------- */
function priceList(box){
 const list=box.dataset.picks.split(',').map(id=>offers.find(o=>o.id===id)).filter(Boolean);
 const draw=()=>{box.innerHTML=list.map(o=>{
  const p=o.kind==='quote'?null:PR.priceFor(o,currency,C),m=o.kind==='monthly';
  return '<div class="prow"><h3><a href="/shop.html#'+esc(o.id)+'">'+esc(o.name)+'</a></h3><p>'+esc(o.text.split(/(?<=\.)\s/)[0])+'</p><span class="amt">'+(p?(m?'From ':'')+(p.pct?'<s>'+money(p.was/100)+'</s> ':'')+money(p.now/100)+(m?' / month':''):'On request')+'</span>'+
   '<a class="btn '+(o.kind==='pay'?'primary':'ghost')+'" href="/shop.html?buy='+encodeURIComponent(o.id)+'" aria-label="'+(o.kind==='pay'?'Order ':'Get a quote for ')+esc(o.name)+'">'+(o.kind==='pay'?'Order':'Get a quote')+'</a></div>'}).join('')};
 draw();document.addEventListener('currency',draw);return list.length;
}

/* ---------- header, menu, progress ---------- */
const head=$('header.top'),bar=$('.progress');
function onScroll(){
 const y=scrollY,h=document.documentElement.scrollHeight-innerHeight;
 head?.classList.toggle('solid',y>40);
 bar?.style.setProperty('--p',h>0?y/h:0);
}
addEventListener('scroll',onScroll,{passive:true});onScroll();
$('.menubtn')?.addEventListener('click',()=>{const o=head.classList.toggle('open');$('.menubtn').setAttribute('aria-expanded',o);document.body.classList.toggle('lock',o)});
const shut=()=>{head?.classList.remove('open');document.body.classList.remove('lock');$('.menubtn')?.setAttribute('aria-expanded',false)};
$$('nav.links a').forEach(a=>a.addEventListener('click',shut));
matchMedia('(min-width:1321px)').addEventListener('change',shut);
$$('.cartbtn').forEach(b=>b.addEventListener('click',()=>{if(window.openCart)openCart();else location.href='/shop.html#cart'}));

/* ---------- reveal on scroll ---------- */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px'});
function reveal(root=document){$$('.rv:not(.in)',root).forEach(el=>io.observe(el))}

/* ---------- film cards + YouTube player ---------- */
const poster=f=>f.cover||'https://i.ytimg.com/vi/'+f.yt+'/'+(f.short?'oardefault':'hqdefault')+'.jpg';
function coverFail(img){if(img.dataset.fb!=='1'&&/oardefault|maxresdefault/.test(img.src)){img.dataset.fb='1';img.src=img.src.replace(/oardefault|maxresdefault/,'hqdefault')}else img.remove()}
function filmCard(f,i=0){
 return '<a class="card rv" style="--d:'+(i%3*.08)+'s" href="/film/'+esc(f.id)+'" data-film="'+esc(f.id)+'"><span class="still'+(f.short?' short':'')+'"><span class="fb"></span><img loading="lazy" src="'+esc(poster(f))+'" alt="" onerror="coverFail(this)"><span class="pl"></span>'+(f.time?'<em class="t">'+esc(f.time)+'</em>':'')+'</span><span class="sweep"></span><b>'+esc(f.cat)+'</b><strong>'+esc(f.title)+'</strong></a>';
}
// Our own productions, longest first (used on Home and Our Work)
const secs=f=>(f.time||'').split(':').reduce((a,v)=>a*60+(+v||0),0);
const selectedWork=n=>[...films].sort((a,b)=>secs(b)-secs(a)).slice(0,n);
function workCard(f,i){return filmCard(f,i).replace('hqdefault.jpg','maxresdefault.jpg').replace('</strong></a>','</strong><span class="kind">Independent editorial, produced by The Motorsport Lab</span></a>')}
let lastFocus;
function openFilm(id,push=true){
 const f=films.find(x=>x.id===id),p=$('.player');if(!f||!p)return;
 lastFocus=document.activeElement;
 if(push&&location.hash!=='#watch/'+id)history.pushState({film:1},'','#watch/'+id);
 $('h3',p).textContent=f.title;$('.label',p).textContent=f.cat;
 $('.yt',p).href='https://www.youtube.com/'+(f.short?'shorts/':'watch?v=')+f.yt;
 const frame=$('.frame',p);frame.classList.toggle('vertical',f.short);
 frame.innerHTML='<iframe src="https://www.youtube-nocookie.com/embed/'+encodeURIComponent(f.yt)+'?autoplay=1&rel=0&modestbranding=1&playsinline=1" title="'+esc(f.title)+'" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
 p.classList.add('on');document.body.classList.add('lock');$('.x',p).focus();
 track('ev','film',f.id);
}
function closeFilm(fromHistory){
 const p=$('.player');if(!p?.classList.contains('on'))return;
 $('.frame',p).innerHTML='';p.classList.remove('on');document.body.classList.remove('lock');
 if(!fromHistory&&location.hash.startsWith('#watch/'))history.pushState(null,'',location.pathname);
 lastFocus?.focus({preventScroll:true});
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-film]');if(b){e.preventDefault();openFilm(b.dataset.film)}});
function route(){const m=location.hash.match(/^#watch\/(.+)$/);if(m)openFilm(m[1],false);else closeFilm(true)}
addEventListener('popstate',route);
if($('.player')){
 $('.player .x').onclick=()=>closeFilm();
 $('.player .share').onclick=e=>copy(location.href,e.currentTarget,'Copy link');
 READY.then(route);
}
async function copy(txt,btn,label){try{await navigator.clipboard.writeText(txt);btn.textContent='Copied';setTimeout(()=>btn.textContent=label,1800)}catch{prompt('Copy this text',txt)}}

/* ---------- credits dialog ---------- */
const credits=$('#credits');
$$('[data-credits]').forEach(b=>b.onclick=()=>credits.showModal());
credits?.querySelector('.x').addEventListener('click',()=>credits.close());

addEventListener('keydown',e=>{if(e.key==='Escape'){if(head?.classList.contains('open')){shut();$('.menubtn').focus()}closeFilm()}});
cartCount();
$$('.yr').forEach(el=>el.textContent=new Date().getFullYear());
requestAnimationFrame(()=>reveal());
