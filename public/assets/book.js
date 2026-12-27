/* Booking page: introduction calls in open slots (shown in the visitor's time zone) and requests for race dates */
const bf=$('#booking'),bres=$('.eres',bf),TZ=Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Stockholm';
const DAYS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
let B=null,month='',day='',slot='',from='',to='';
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const at=d=>new Date(d+'T12:00');
const long=d=>at(d).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const hhmm=s=>new Date(s).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
const plus=(d,n)=>{const x=at(d);x.setDate(x.getDate()+n);return iso(x)};
const kind=()=>bf.elements.kind.value,race=()=>kind()==='race';
const byDay=()=>{const m={};for(const s of B.slots)(m[iso(new Date(s))]??=[]).push(s);return m};
const taken=(a,b=a)=>B.busy.some(r=>r.from<=b&&a<=r.to);
const free=d=>race()?d>B.today&&d<=plus(B.today,550)&&!taken(d):!!byDay()[d];
const bfail=(t,el)=>{bres.textContent=t;if(el){el.setAttribute('aria-invalid','true');el.focus()}};

function calendar(focus){
 const [y,m]=month.split('-').map(Number),first=new Date(y,m-1,1),n=new Date(y,m,0).getDate(),lead=(first.getDay()+6)%7;
 $('#bmonth').textContent=first.toLocaleDateString('en-GB',{month:'long',year:'numeric'});
 let h=DAYS.map(d=>'<span class="dow" aria-hidden="true">'+d+'</span>').join('')+'<i></i>'.repeat(lead);
 for(let i=1;i<=n;i++){
  const d=month+'-'+String(i).padStart(2,'0'),on=race()?d===from||d===to:d===day,mid=race()&&from&&to&&d>from&&d<to;
  h+='<button type="button" data-day="'+d+'"'+(free(d)?'':' disabled')+' aria-pressed="'+!!(on||mid)+'" class="'+(on?'on':mid?'mid':'')+'" aria-label="'+long(d)+'">'+i+'</button>';
 }
 $('#bgrid').innerHTML=h;
 $('#bprev').disabled=month<=B.today.slice(0,7);
 const last=race()?plus(B.today,550):B.slots.at(-1)&&iso(new Date(B.slots.at(-1)))||B.today;
 $('#bnext').disabled=month>=last.slice(0,7);
 if(focus)$('[data-day="'+focus+'"]')?.focus({preventScroll:true});
}
function side(){
 const box=$('#btimes'),form=$('#bform');
 bf.classList.toggle('is-race',race());
 $$('.race',bf).forEach(x=>x.hidden=!race());
 $('#bhelp').textContent=race()?'Choose the first day, then the last. For a single day, continue after the first choice.':B.active&&B.slots.length?'Times are shown in your time zone, '+TZ.replace(/_/g,' ')+'.':'';
 if(race()){
  box.innerHTML=from?'':'<p class="bhint">Choose your dates in the calendar.</p>';form.hidden=!from;
  $('#bsum').innerHTML=from?'<b>'+(from===to?esc(long(from)):esc(long(from))+' to '+esc(long(to)))+'</b>A request. We reply by email with a yes or no.':'';
  $('#bsend').textContent='Request these dates';return;
 }
 $('#bsend').textContent='Confirm booking';form.hidden=!slot;
 if(!B.active||!B.slots.length){box.innerHTML='<div class="bhint"><h2>No open call times right now</h2><p>Tell us what you need and suggest a time. We will reply by email.</p><a class="btn primary" href="/contact.html">Write to us</a></div>';return}
 if(!day){box.innerHTML='<p class="bhint">Choose a day to see the open times.</p>';return}
 if(slot){box.innerHTML='';$('#bsum').innerHTML='<b>'+esc(long(day))+', '+hhmm(slot)+'</b>20-minute online call. <button type="button" id="bchange">Change time</button>';$('#bchange').onclick=()=>{slot='';side();$('#btimes button')?.focus()};return}
 box.innerHTML='<h2>'+esc(long(day))+'</h2><div class="btimes">'+byDay()[day].map(s=>'<button type="button" data-slot="'+s+'">'+hhmm(s)+'</button>').join('')+'</div>';
}
function draw(focus){calendar(focus);side()}
function reset(){day=slot=from=to='';bres.textContent='';month=(!race()&&B.slots[0]?iso(new Date(B.slots[0])):race()?plus(B.today,1):B.today).slice(0,7);draw()}
const bring=el=>{if(innerWidth<900)el.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'})};

$('#bgrid').onclick=e=>{
 const d=e.target.closest('[data-day]')?.dataset.day;if(!d)return;bres.textContent='';
 if(race()){
  if(from&&from===to&&d>from&&d<=plus(from,9)&&!taken(from,d))to=d;else from=to=d;
  draw(d);if(from!==to)bring($('.bside'));
 }else{day=d;slot='';draw(d);bring($('.bside'))}
};
$('#btimes').onclick=e=>{const s=e.target.closest('[data-slot]')?.dataset.slot;if(!s)return;slot=s;side();bring($('.bside'));bf.elements.name.focus({preventScroll:true})};
const turn=n=>{const x=at(month+'-01');x.setMonth(x.getMonth()+n);month=iso(x).slice(0,7);calendar()};
$('#bprev').onclick=()=>turn(-1);$('#bnext').onclick=()=>turn(1);
$$('[name=kind]',bf).forEach(r=>r.onchange=reset);
bf.addEventListener('input',()=>{bres.textContent='';$$('[aria-invalid]',bf).forEach(x=>x.removeAttribute('aria-invalid'))});

bf.onsubmit=async e=>{
 e.preventDefault();bres.textContent='';
 const f=bf.elements;
 if(race()?!from:!slot)return;
 if(race()&&!f.event.value.trim())return bfail('Enter the championship or event.',f.event);
 if(!f.name.value.trim())return bfail('Enter your name.',f.name);
 if(!f.email.value||!f.email.checkValidity())return bfail('Enter a valid email address.',f.email);
 const d={...Object.fromEntries(new FormData(bf)),...(race()?{from,to}:{slot,tz:TZ})},btn=$('#bsend'),label=btn.textContent;
 btn.disabled=true;btn.textContent='Sending…';
 try{
  const r=await fetch('/api/booking',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}),j=await r.json().catch(()=>({}));
  if(j.taken){B=await load();slot='';if(!byDay()[day])day='';btn.disabled=false;draw();$('#btimes').insertAdjacentHTML('afterbegin','<p class="eres" role="alert">'+esc(j.error)+'</p>');return}
  if(!r.ok||!j.ok)throw Error(j.error||'');
  track('ev','contact');
  const done=document.createElement('div');done.className='edone';done.tabIndex=-1;done.setAttribute('role','status');
  done.innerHTML='<h2 class="display">'+(race()?'Request received.':'You’re booked.')+'</h2><p><b>'+esc(race()?(from===to?long(from):long(from)+' to '+long(to)):long(day)+', '+hhmm(slot)+' ('+TZ.replace(/_/g,' ')+')')+'</b></p><p>'+
   (j.preview?'This is a preview. Nothing was booked and no email was sent.':(race()?'The dates are not confirmed yet. We will reply to '+esc(d.email)+'.':j.mailed?'The invitation is on its way to '+esc(d.email)+'.':'Please note the time. We will send the meeting link to '+esc(d.email)+' before the call.')+' Your reference is <b>'+esc(j.ref)+'</b>.')+'</p><p><a class="go" href="/shop.html">See fixed-price packages <span class="arr" aria-hidden="true">→</span></a></p>';
  bf.replaceWith(done);done.focus();done.scrollIntoView({block:'center'});
 }catch(err){
  btn.disabled=false;btn.textContent=label;
  bres.innerHTML=esc(err.message&&!/fetch|network/i.test(err.message)?err.message:'The booking could not be sent.')+' You can also <a href="mailto:'+esc(EMAIL)+'?subject=Booking">email us</a>.';
 }
};

const load=async()=>{const r=await fetch('/api/booking');if(!r.ok)throw 0;return r.json()};
(async()=>{
 const c=location.hash.match(/^#cancel=([\w-]+)\.([\w-]+)$/);
 if(c){
  history.replaceState(null,'',location.pathname);
  const box=$('#bcancel'),p=$('p',box),btn=$('button',box);box.hidden=false;bf.hidden=true;p.textContent='Reference '+c[1]+'. The time will be released.';
  btn.onclick=async()=>{btn.disabled=true;try{const r=await fetch('/api/booking',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'cancel',ref:c[1],token:c[2]})}),j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error);$('h2',box).textContent='Booking cancelled.';p.textContent='Nothing will be charged. You are welcome to book another time.';btn.remove();$('a',box).textContent='Book another time'}catch(err){btn.disabled=false;p.textContent=(err.message||'It could not be cancelled.')+' You can also email '+EMAIL+'.'}};
  return;
 }
 const s=new URLSearchParams(location.search).get('service');if([...bf.elements.service.options].some(o=>o.value===s))bf.elements.service.value=s;
 if(location.hash==='#race')$('[value=race]',bf).checked=true;
 try{B=await load()}catch{B={active:false,slots:[],busy:[],today:iso(new Date())}}
 reset();
})();
