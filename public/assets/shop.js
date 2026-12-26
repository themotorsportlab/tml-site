/* Cart, packages and Stripe checkout. Needs data.js and site.js. */
let cart={};
const O=id=>offers.find(o=>o.id===id);
function loadCart(){cart={};const saved=store.get(CART,{});for(const [k,v] of Object.entries(saved))if(O(k)&&Number.isInteger(v)&&v>0&&v<=99)cart[k]=v}
const isPay=id=>O(id)?.kind==='pay';
const payableOnly=()=>Object.keys(cart).length>0&&Object.keys(cart).every(isPay);
let P=null,CODE=null;
try{CODE=JSON.parse(sessionStorage.getItem('tml-code'))}catch{}
const pr=id=>P&&PR?PR.priceFor(O(id),currency,C):null;
const unit=id=>{const p=pr(id);return p?p.now/100:0};
// plain text (quote email)
function priceLabel(id){
 const o=O(id);if(!o||!P)return '…';
 if(o.kind==='quote')return 'On request';
 const p=pr(id);if(!p)return '…';
 const t=money(p.now/100)+(o.kind==='monthly'?' / mo':'');
 return (o.kind==='monthly'?'From ':'')+t+(p.pct?' (−'+p.pct+'%, was '+money(p.was/100)+')':'');
}
// rich price: struck old price, new price in red, discount badge
function priceHTML(id){
 const o=O(id);if(!o||!P)return '…';
 if(o.kind==='quote')return 'On request';
 const p=pr(id);if(!p)return '…';
 const pre=o.kind==='monthly'?'From ':'',post=o.kind==='monthly'?' / mo':'';
 if(!p.pct)return pre+money(p.now/100)+post;
 return '<span class="sale">'+pre+money(p.now/100)+post+'</span> <s>'+money(p.was/100)+'</s> <em class="off">−'+p.pct+'%</em>';
}
function save(bump){store.set(CART,cart);cartCount(bump);renderCart()}
function add(id){if(!O(id))return;track('ev','add_to_cart',id);cart[id]=Math.min(99,(cart[id]||0)+1);save(true);openCart()}

/* ---------- categories (shop page only) ---------- */
const CAT_ORDER=['Sim racing','Karting','Video','Graphics','Sponsors'];
const slug=s=>s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
let cat='';
const inCat=o=>!cat||(o.cats||[]).includes(cat);
const shopCats=()=>{const rank=c=>{const i=CAT_ORDER.indexOf(c);return i<0?99:i};return [...new Set(offers.flatMap(o=>o.cats||[]))].sort((a,b)=>rank(a)-rank(b))};
// The iRacing livery, also when it was added by hand in /admin under another id.
const livery=()=>offers.find(o=>o.id==='sim-livery')||offers.find(o=>o.kind==='pay'&&/iracing/i.test(o.name)&&/liver/i.test(o.name));
const offerFromHash=()=>{const h=location.hash.slice(1);return h==='sim-livery'?livery():offers.find(o=>o.id===h)};
// #sim-racing opens a category, #sim-livery opens that service's category and scrolls to it.
function catFromHash(){const h=location.hash.slice(1);cat=$('#shopcats')&&h?shopCats().find(c=>slug(c)===h)||offerFromHash()?.cats?.[0]||'':''}
function showOffer(){
 const o=$('#shopcats')&&offerFromHash(),el=o&&$$('[data-add]').find(b=>b.dataset.add===o.id)?.closest('.pkg,.qrow');if(!el)return;
 el.classList.add('picked');requestAnimationFrame(()=>el.scrollIntoView({block:'center'}));
}
function renderHome(){
 const el=$('#liveries'),o=livery();if(!el||!o)return;
 $('#livPrice').dataset.price=o.id;$('#livPrice').innerHTML=priceHTML(o.id);
 const b=$('#livAdd');b.dataset.add=o.id;if(o.kind!=='pay')b.firstChild.textContent='Request a livery ';
 $('#homecats').innerHTML=shopCats().map(c=>'<a href="/shop.html#'+slug(c)+'">'+esc(c)+'</a>').join('');
 el.hidden=false;$('#heroLivery').hidden=false;
}
function renderCats(){
 const el=$('#shopcats');if(!el)return;
 const list=shopCats();el.hidden=!list.length;
 el.innerHTML=['',...list].map(c=>'<button data-cat="'+esc(c)+'" aria-pressed="'+(c===cat)+'">'+esc(c||'All')+'</button>').join('');
}
function showCat(){
 renderPackages();renderQuotes();payChips();
 $$('#shopcats button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cat===cat));
 const pay=offers.some(o=>o.kind==='pay'&&inCat(o)),custom=offers.some(o=>o.kind!=='pay'&&inCat(o));
 $('#packages').hidden=!pay;$('#custom').hidden=!custom;
}
if($('#shopcats')){
 $('#shopcats').onclick=e=>{const b=e.target.closest('[data-cat]');if(!b)return;cat=b.dataset.cat;history.replaceState(null,'',location.pathname+location.search+(cat?'#'+slug(cat):''));showCat()};
 addEventListener('hashchange',()=>{const old=cat;catFromHash();if(cat!==old)showCat();showOffer()});
}

/* ---------- packages + quote rows ---------- */
function renderPackages(){
 const el=$('#packages');if(!el)return;
 const list=offers.filter(o=>o.kind==='pay'&&inCat(o)).slice(0,$('#shopcats')?99:6),n=String(list.length).padStart(2,'0');
 el.style.setProperty('--cols',list.length===4?2:Math.min(3,list.length||1));
 el.innerHTML=list.map((o,i)=>'<article class="pkg rv" style="--d:'+(i%3*.1)+'s;--shot:url(\''+esc(o.image)+'\')"><div class="num"><span>'+String(i+1).padStart(2,'0')+' / '+n+'</span><em>Fixed price</em></div><h3>'+esc(o.name)+'</h3><p>'+esc(o.text)+'</p><div class="price"><span class="v"><span data-price="'+esc(o.id)+'">'+priceHTML(o.id)+'</span><small class="paywith" data-paywith></small></span><button class="btn primary" data-add="'+esc(o.id)+'">Add <span class="arr">→</span></button></div></article>').join('')+(list.length>4?'<div class="pkg-fill"></div>'.repeat((3-list.length%3)%3):'');
 reveal(el);
}
function renderQuotes(){
 const el=$('#quotes');if(!el)return;
 let n=3;
 n=offers.filter(o=>o.kind==='pay'&&inCat(o)).length;
 el.innerHTML=offers.filter(o=>o.kind!=='pay'&&inCat(o)).map(o=>'<div class="qrow rv"><span class="mono">'+String(++n).padStart(2,'0')+'</span><h3>'+esc(o.name)+'</h3><p>'+esc(o.text)+'</p><div class="side"><small data-price="'+esc(o.id)+'">'+priceHTML(o.id)+'</small><button class="addq" data-add="'+esc(o.id)+'">Add to quote +</button></div></div>').join('');
 reveal(el);
}
const PM={visa:'VISA',mastercard:'Mastercard',amex:'AMEX',applepay:'Apple Pay',googlepay:'Google Pay',klarna:'Klarna',paypal:'PayPal',link:'Link'};
const PM_LABEL={visa:'Visa',mastercard:'Mastercard',amex:'American Express',applepay:'Apple Pay',googlepay:'Google Pay',klarna:'Klarna',paypal:'PayPal',link:'Link'};
function payChips(){
 const list=(C?.settings?.payMethods||[]);
 const html=payReady&&list.length?'<span class="pm" aria-label="Accepted: '+list.map(m=>PM_LABEL[m]).join(', ')+'">'+list.map(m=>'<i class="pm-'+m+'">'+PM[m]+'</i>').join('')+'</span>':'Secure card payment';
 $$('[data-paywith]').forEach(el=>el.innerHTML=html);
}
function refreshPrices(){payChips();$$('[data-price]').forEach(el=>el.innerHTML=priceHTML(el.dataset.price));renderCart()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-add]');if(b)add(b.dataset.add)});
document.addEventListener('currency',refreshPrices);

/* ---------- drawer ---------- */
const drawer=$('.drawer'),shade=$('.shade');
let cartOrigin;
function openCart(){if(!drawer)return;cartOrigin=document.activeElement;drawer.classList.add('on');shade.classList.add('on');document.body.classList.add('lock');drawer.inert=false;setTimeout(()=>$('.x',drawer).focus(),50)}
function closeCart(){if(!drawer?.classList.contains('on'))return;drawer.classList.remove('on');shade.classList.remove('on');document.body.classList.remove('lock');drawer.inert=true;cartOrigin?.focus({preventScroll:true})}
window.openCart=openCart;
if(drawer){
 drawer.inert=true;
 $('.x',drawer).onclick=closeCart;shade.onclick=closeCart;
 addEventListener('keydown',e=>{if(e.key==='Escape')closeCart()});
 drawer.addEventListener('click',e=>{
  const b=e.target.closest('[data-q]');if(!b)return;
  const [act,i]=b.dataset.q.split(/:(.*)/);
  cart[i]=act==='rm'?0:Math.min(99,(cart[i]||0)+(act==='-'?-1:1));if(!cart[i])delete cart[i];save();
 });
}
function totals(){
 let fixed=0,monthly=0,req=0;
 for(const [i,n] of Object.entries(cart)){const k=O(i)?.kind;if(k==='pay')fixed+=(unit(i)||0)*n;else if(k==='monthly')monthly+=(unit(i)||0)*n;else req+=n}
 return {fixed,monthly,req};
}
function renderCart(){
 if(!drawer)return;
 const body=$('.body',drawer),foot=$('.foot',drawer),ids=Object.keys(cart);
 if(!ids.length){body.innerHTML='<div class="empty"><span class="display">Grid is empty</span>Add a package to get started.</div>';foot.hidden=true;return}
 foot.hidden=false;
 body.innerHTML=ids.map(i=>{const n=cart[i],o=O(i),id=esc(i);return '<div class="line"><span class="th" style="--shot:url(\''+esc(o.image)+'\')"></span><div><strong>'+esc(o.name)+'</strong><small>'+priceHTML(i)+'</small><div class="qty"><button data-q="-:'+id+'" aria-label="Decrease '+esc(o.name)+'" '+(n<2?'disabled':'')+'>−</button><span>'+n+'</span><button data-q="+:'+id+'" aria-label="Increase '+esc(o.name)+'" '+(n>98?'disabled':'')+'>+</button></div></div><button class="rm" data-q="rm:'+id+'">Remove</button></div>'}).join('');
 const t=totals(),pay=payableOnly()&&!!P;
 const off=pay&&CODE?Math.round(t.fixed*CODE.percent)/100:0;
 $('.sum .v',foot).innerHTML=P?(off?'<s>'+money(t.fixed)+'</s> <span class="sale">'+money(t.fixed-off)+'</span>':money(t.fixed)):'…';
 $('.codebox').hidden=!pay||!payReady;
 $('.codeon').hidden=!CODE;$('.codeform').hidden=!!CODE;
 if(CODE)$('.codeon b').textContent=CODE.code+' · −'+CODE.percent+'%';
 $('.sum .label',foot).textContent=pay?'Total':'Fixed-price items';
 const extra=[t.monthly&&('+ from '+money(t.monthly)+' / month'),t.req&&('+ '+t.req+' item'+(t.req>1?'s':'')+' priced on request')].filter(Boolean).join(' · ');
 $('.note',foot).textContent=pay?'Secure card payment by Stripe. You’ll receive a receipt by email.':(extra?extra+'. We’ll confirm one quote by email.':'');
 $('.paybtn',foot).hidden=!pay||!payReady;$('.consent',foot).hidden=!pay||!payReady;$('.paybtn',foot).disabled=!$('#consent').checked;
 $('.quotebtn',foot).classList.toggle('primary',!pay||!payReady);$('.quotebtn',foot).classList.toggle('ghost',pay&&payReady);
}

/* ---------- discount code ---------- */
if($('.codeform')){
 $('.codeform').onsubmit=async e=>{
  e.preventDefault();const inp=$('.codeform input'),btn=$('.codeform button'),msg=$('.codemsg');
  btn.disabled=true;msg.textContent='';
  try{
   const r=await fetch('/api/code',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:inp.value})});
   const j=await r.json().catch(()=>({}));
   if(!r.ok)throw Error(j.error||'This code is not valid.');
   CODE={code:j.code,percent:j.percent};track('ev','code',j.code);sessionStorage.setItem('tml-code',JSON.stringify(CODE));inp.value='';renderCart();
  }catch(err){msg.textContent=err.message}
  btn.disabled=false;
 };
 $('.codeon button').onclick=()=>{CODE=null;sessionStorage.removeItem('tml-code');renderCart()};
}

/* ---------- quote by email ---------- */
function quoteText(){
 const f=$('.qform');const t=totals();
 return ['Hi TML team,','I’d like a quote for:',...Object.entries(cart).map(([i,n])=>n+' × '+O(i).name+' ('+priceLabel(i)+')'),'','Currency: '+currency,t.fixed?'Fixed-price items: '+money(t.fixed):'','',f.elements.info.value,f.elements.customer.value].filter((x,i,a)=>x!==''||a[i-1]!=='').join('\n');
}
if($('.qform')){
 $('.quotebtn').onclick=()=>{$('.qform').classList.add('on');$('.qform input').focus()};
 $('.qform').onsubmit=e=>{e.preventDefault();track('ev','quote');location.href='mailto:'+EMAIL+'?subject='+encodeURIComponent('Studio shop quote')+'&body='+encodeURIComponent(quoteText())};
 $('.qform .copy').onclick=e=>copy(quoteText(),e.currentTarget,'Copy request');
}

/* ---------- Stripe checkout ---------- */
let payReady=false,mode='off';
const ATT='tml-attempt';
const attempt=()=>{try{return JSON.parse(sessionStorage.getItem(ATT))}catch{return null}};
async function api(path,data){
 const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
 if(r.status===409)return {retry:true};
 if(r.status===400){const j=await r.json().catch(()=>({}));if(j.error==='code')return j}
 if(r.status===502){const j=await r.json().catch(()=>({}));throw Error(j.detail||'stripe')}
 if(!r.ok)throw Error('Checkout unavailable');
 return r.json();
}
function loadStripe(){return window.Stripe?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://js.stripe.com/v3/';s.onload=ok;s.onerror=()=>no(Error('the payment form could not load; check your connection or ad blocker'));document.head.append(s)})}
let embedded;
async function startCheckout(btn){
 track('ev','checkout');
 btn.disabled=true;const label=btn.innerHTML;btn.textContent='Starting secure checkout…';
 try{
  const data=JSON.stringify({cart,currency,code:CODE?.code||''});
  let a=attempt();
  for(let tries=0;tries<2;tries++){
   if(!a||a.data!==data||tries){a={nonce:crypto.randomUUID(),data};sessionStorage.setItem(ATT,JSON.stringify(a))}
   var res=await api('/api/pay',{nonce:a.nonce,cart,currency,code:CODE?.code||'',consent:$('#consent').checked});
   if(!res.retry)break;
  }
  if(res.error==='code'){CODE=null;sessionStorage.removeItem('tml-code');renderCart();$('.codemsg').textContent='That code is no longer valid.';btn.disabled=false;btn.innerHTML=label;return}
  if(!res.secret)throw Error('no session');
  await loadStripe();
  embedded?.destroy();
  embedded=await Stripe(res.pk).createEmbeddedCheckoutPage({fetchClientSecret:async()=>res.secret});
  closeCart();$('.checkout').classList.add('on');document.body.classList.add('lock');
  embedded.mount('#stripeMount');$('.checkout .back').focus();
 }catch(err){btn.disabled=false;btn.innerHTML=label;$('.codemsg').textContent='Checkout could not start ('+String(err.message||err).slice(0,260)+'). Please try again or request a quote.';$('.codebox').hidden=false;return}
 btn.disabled=false;btn.innerHTML=label;
}
function closeCheckout(){embedded?.destroy();embedded=null;$('#stripeMount').innerHTML='';$('.checkout').classList.remove('on');document.body.classList.remove('lock')}
if($('#consent'))$('#consent').onchange=e=>{$('.paybtn').disabled=!e.target.checked};
if($('.paybtn')){
 $('.paybtn').onclick=e=>startCheckout(e.currentTarget);
 $('.checkout .back').onclick=closeCheckout;
}

/* ---------- return from Stripe ---------- */
async function confirmReturn(){
 const q=new URLSearchParams(location.search),sid=q.get('session_id');
 if(q.get('return')!=='1'||!sid)return;
 history.replaceState(null,'',location.pathname);
 const box=$('.checkout');box.classList.add('on');document.body.classList.add('lock');
 $('#stripeMount').hidden=true;
 const msg=$('.done-card');msg.hidden=false;
 const set=(h,p)=>{$('.display',msg).textContent=h;$('p',msg).textContent=p};
 set('Confirming','Waiting for Stripe to confirm your payment. Please don’t pay again.');
 for(let i=0;i<14;i++){
  try{const r=await fetch('/api/status?session_id='+encodeURIComponent(sid));if(r.ok&&(await r.json()).paid){
   const a=attempt();if(a&&a.data===JSON.stringify({cart,currency,code:CODE?.code||''})){cart={};CODE=null;sessionStorage.removeItem('tml-code');save()}
   sessionStorage.removeItem(ATT);
   track('ev','purchase');
   set('Chequered flag','Payment received. Your receipt is on its way by email, and we’ll be in touch to agree the brief.');$('.flag',msg).hidden=false;return}}catch{}
  await new Promise(r=>setTimeout(r,2500));
 }
 set('Still confirming','We haven’t received confirmation yet. If you completed payment, you’ll get an email receipt from Stripe. Questions? '+EMAIL);
}

/* ---------- boot ---------- */
(async()=>{
 try{P=await READY}catch{}
 loadCart();cartCount();catFromHash();renderCats();if($('#shopcats')){showCat();showOffer()}else{renderPackages();renderQuotes();renderHome()}
 refreshPrices();
 try{const c=await (await fetch('/api/config')).json();mode=c.mode;payReady=mode==='test'||mode==='live'}catch{payReady=false}
 if(mode==='test'){document.body.classList.add('sandbox');$('.notice')?.classList.add('on')}
 payChips();
 renderCart();confirmReturn();
 if(location.hash==='#cart'){history.replaceState(null,'',location.pathname);openCart()}
})();
