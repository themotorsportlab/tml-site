/* Partners, work, testimonials, calendar, FAQ and newsletter — all edited in /admin → Innehåll */
const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const dshort=d=>{const [y,m,dd]=d.split('-');return +dd+' '+MONTHS[+m-1]};
function dateRange(a,b){
 if(!b||b===a)return dshort(a);
 const [,m1]=a.split('-'),[,m2,d2]=b.split('-');
 return m1===m2?+a.slice(8)+'–'+(+d2)+' '+MONTHS[+m1-1]:dshort(a)+' – '+dshort(b);
}
const ext=u=>u?' href="'+esc(u)+'" target="_blank" rel="noopener"':'';
const showSec=(id,on)=>{const s=document.getElementById(id);if(s){s.hidden=!on;if(on)reveal(s)}return s};

READY.then(c=>{
 const day=PR.today();
 /* ---- partners ---- */
 const live=(c.partners||[]).filter(p=>PR.running(p,day));
 const home=live.filter(p=>p.place!=='films'),onFilms=live.filter(p=>p.place!=='home');
 const plink=(p,inner)=>p.url?'<a href="'+esc(p.url)+'" target="_blank" rel="sponsored noopener" data-partner="'+esc(p.id)+'">'+inner+'</a>':'<span>'+inner+'</span>';
 const pbox=$('#partners .plogos');
 if(pbox&&home.length){
  pbox.innerHTML=home.map(p=>plink(p,p.logo?'<img src="'+esc(p.logo)+'" alt="'+esc(p.name)+'" loading="lazy">':'<b>'+esc(p.name)+'</b>')).join('');
  showSec('partners',true);
 }
 const pres=$('#presented');
 if(pres&&onFilms.length){
  const p=onFilms[0];
  pres.innerHTML='<div class="wrap">'+plink(p,'<span class="label">Presented by</span>'+(p.logo?'<img src="'+esc(p.logo)+'" alt="'+esc(p.name)+'">':'<b>'+esc(p.name)+'</b>')+(p.tagline?'<em>'+esc(p.tagline)+'</em>':'')+'<span class="arr">→</span>')+'</div>';
  pres.hidden=false;
 }
 document.addEventListener('click',e=>{const a=e.target.closest('[data-partner]');if(a)track('ev','partner',a.dataset.partner)});

 /* ---- work / cases ---- */
 const cases=c.cases||[],cbox=$('#cases');
 if(cbox&&cases.length){
  const max=document.body.classList.contains('p-home')?2:cases.length;
  cbox.innerHTML=cases.slice(0,max).map((k,i)=>{
   let media='';
   if(k.before&&k.after)media='<div class="ba" style="--x:50%"><img src="'+esc(k.after)+'" alt="After" loading="lazy"><div class="bb"><img src="'+esc(k.before)+'" alt="Before" loading="lazy"></div><span class="tagb">Before</span><span class="taga">After</span><input type="range" min="0" max="100" value="50" aria-label="Compare before and after"></div>';
   else if(k.yt)media='<button class="cvid'+(k.short?' short':'')+'" data-yt="'+esc(k.yt)+'" data-short="'+(k.short?1:0)+'" data-title="'+esc(k.title)+'"><img src="https://i.ytimg.com/vi/'+esc(k.yt)+'/hqdefault.jpg" alt="" loading="lazy"><span class="pl"></span></button>';
   else if(k.after||k.before)media='<div class="ba"><img src="'+esc(k.after||k.before)+'" alt="" loading="lazy"></div>';
   return '<article class="case rv" style="--d:'+(i%2*.1)+'s">'+media+'<div class="ctext"><span class="label"><b>'+esc(k.service||'Commissioned work')+'</b>'+(k.client?' · '+esc(k.client):'')+'</span><h3>'+esc(k.title)+'</h3>'+(k.text?'<p>'+esc(k.text)+'</p>':'')+(k.yt&&k.before&&k.after?'<button class="btn ghost s" data-yt="'+esc(k.yt)+'" data-short="'+(k.short?1:0)+'" data-title="'+esc(k.title)+'">▶ Watch the film</button>':'')+(k.url?'<a class="more"'+ext(k.url)+'>See more ↗</a>':'')+'</div></article>';
  }).join('')+(cases.length>max?'<div class="rv" style="margin-top:10px"><a class="btn ghost" href="/work.html#work">More work <span class="arr">→</span></a></div>':'');
  showSec('work',true);
  $$('.ba input',cbox).forEach(r=>r.oninput=()=>r.parentNode.style.setProperty('--x',r.value+'%'));
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-yt]');if(!b)return;
  const id=b.dataset.yt;
  if(!films.find(f=>f.id==='case-'+id))films.push({id:'case-'+id,yt:id,short:b.dataset.short==='1',title:b.dataset.title,cat:'Our work'});
  openFilm('case-'+id);
 });

 /* ---- testimonials ---- */
 const qs=c.quotes||[],sbox=$('#says');
 if(sbox&&qs.length){
  sbox.innerHTML=qs.slice(0,6).map((q,i)=>'<figure class="say rv" style="--d:'+(i%3*.08)+'s"><blockquote>“'+esc(q.quote)+'”</blockquote><figcaption>'+(q.url?'<a'+ext(q.url)+'>':'')+'<b>'+esc(q.name)+'</b>'+(q.url?'</a>':'')+(q.role?'<span>'+esc(q.role)+'</span>':'')+'</figcaption></figure>').join('');
  const logos=qs.filter(q=>q.logo);
  $('#clogos').innerHTML=logos.map(q=>'<img src="'+esc(q.logo)+'" alt="'+esc(q.role||q.name)+'" loading="lazy">').join('');
  showSec('voices',true);
 }

 /* ---- calendar ---- */
 const up=(c.events||[]).filter(e=>(e.end||e.date)>=day),cal=$('#cal');
 if(cal&&up.length){
  const max=document.body.classList.contains('p-home')?4:12;
  cal.innerHTML=up.slice(0,max).map((e,i)=>{
   const days=Math.round((Date.parse(e.date)-Date.parse(day))/864e5);
   const when=days<=0?'This weekend':days<=7?'In '+days+' day'+(days>1?'s':''):days<=21?'In '+Math.round(days/7)+' weeks':'';
   let start='';
   if(e.start){const t=new Date(e.start),o={weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hour12:false};
    let mine='',zone='';try{mine=new Intl.DateTimeFormat('en-GB',{...o,timeZoneName:'short'}).format(t);zone=Intl.DateTimeFormat().resolvedOptions().timeZone}catch{}
    start='<span class="st"><b>Start</b> '+esc(mine)+' <i>your time</i>'+(zone!=='America/New_York'?' · '+esc(new Intl.DateTimeFormat('en-US',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'America/New_York',timeZoneName:'short'}).format(t))+' <i>US Eastern</i>':'')+'</span>'}
   return '<div class="ev rv" style="--d:'+(i%4*.06)+'s"><span class="dt mono">'+dateRange(e.date,e.end)+'</span><span class="se"><b>'+esc(e.series)+'</b>'+esc(e.track)+(e.note?'<small>'+esc(e.note)+'</small>':'')+start+(e.watch?'<span class="wt"><b>Watch</b> '+esc(e.watch)+'</span>':'')+'</span>'+(when?'<em>'+when+'</em>':'<i></i>')+'</div>';
  }).join('');
  showSec('calendar',true);
 }

 /* ---- FAQ ---- */
 const fq=c.faq||[],fbox=$('#faq');
 if(fbox&&fq.length){
  fbox.innerHTML=fq.map(f=>'<details class="rv"><summary>'+esc(f.q)+'<i></i></summary><p>'+esc(f.a)+'</p></details>').join('');
  const ld=document.createElement('script');ld.type='application/ld+json';
  ld.textContent=JSON.stringify({'@context':'https://schema.org','@type':'FAQPage',mainEntity:fq.map(f=>({'@type':'Question',name:f.q,acceptedAnswer:{'@type':'Answer',text:f.a}}))});
  document.head.append(ld);
  showSec('faqsec',true);
 }
});

/* ---- newsletter ---- */
$$('.newsform').forEach(f=>f.onsubmit=async e=>{
 e.preventDefault();const btn=$('button',f),msg=$('.newsmsg',f);btn.disabled=true;msg.textContent='';msg.className='newsmsg';
 try{
  const r=await fetch('/api/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:f.email.value,website:f.website.value})});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||'Something went wrong. Please try again.');
  track('ev','subscribe');
  f.innerHTML=j.mailed===false?'<p class="newsok">Thanks! We couldn’t send the confirmation email just now — please try again later.</p>':'<p class="newsok"><b>Almost there.</b> Check your inbox and tap the link to confirm.</p>';
 }catch(err){msg.textContent=err.message;msg.classList.add('err');btn.disabled=false}
});
(function newsNotice(){
 const q=new URLSearchParams(location.search).get('news');
 const t={confirmed:'You’re subscribed — welcome to the pit wall.',bye:'You’ve been unsubscribed. Sorry to see you go.',invalid:'That link is no longer valid.'}[q];
 if(!t)return;
 const n=document.createElement('div');n.className='newsnote';n.setAttribute('role','status');n.textContent=t;document.body.append(n);
 history.replaceState(null,'',location.pathname);setTimeout(()=>n.classList.add('on'),300);setTimeout(()=>n.classList.remove('on'),5300);
})();
