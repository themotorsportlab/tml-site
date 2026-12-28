/* Project enquiry form: posts to /api/enquiry, with an email draft as fallback */
const form=$('#enquiry-form'),res=$('.eres',form);
const want=new URLSearchParams(location.search).get('service');
$$('[name=services]',form).forEach(i=>i.checked=i.value===want);
const values=()=>{const d=Object.fromEntries(new FormData(form));d.services=$$('[name=services]:checked',form).map(i=>i.value);return d};
const draft=d=>'mailto:'+EMAIL+'?subject='+encodeURIComponent('Project enquiry: '+(d.company||d.name))+'&body='+encodeURIComponent([['Name',d.name],['Company or racing team',d.company],['Email',d.email],['Championship or event',d.event],['Event location',d.location],['Project date',d.date],['Required services',d.services.join(', ')],['Estimated budget',d.budget],['Project description',d.description.slice(0,1200)]].filter(x=>x[1]).map(x=>x.join(': ')).join('\n'));
const fail=(text,el)=>{res.textContent=text;$$('[aria-invalid]',form).forEach(x=>x.removeAttribute('aria-invalid'));if(el){el.setAttribute('aria-invalid','true');el.focus()}};
form.addEventListener('input',()=>{res.textContent='';$$('[aria-invalid]',form).forEach(x=>x.removeAttribute('aria-invalid'))});
form.onsubmit=async e=>{
 e.preventDefault();res.textContent='';
 const d=values(),f=form.elements;
 if(!d.services.length)return fail('Choose at least one service.',$('[name=services]',form));
 if(!d.name.trim())return fail('Enter your name.',f.name);
 if(!f.email.value||!f.email.checkValidity())return fail('Enter a valid email address.',f.email);
 if(d.description.trim().length<10)return fail('Describe your project in a sentence or two.',f.description);
 const btn=$('button.btn',form),label=btn.innerHTML;btn.disabled=true;btn.textContent='Sending…';
 try{
  const r=await fetch('/api/enquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});
  const j=await r.json().catch(()=>({}));
  if(!r.ok||!j.ok)throw Error(j.error||'');
  track('ev','contact');
  const done=document.createElement('div');done.className='edone';done.tabIndex=-1;done.setAttribute('role','status');
  done.innerHTML='<h2 class="display">Enquiry received<span class="slash">.</span></h2><p>Thank you. Your reference is <b>'+esc(j.ref)+'</b>. We’ll reply to '+esc(d.email)+'.'+(j.mailed?' A copy is on its way to your inbox.':'')+'</p>';
  form.replaceWith(done);done.focus();done.scrollIntoView({block:'center'});
 }catch(err){
  btn.disabled=false;btn.innerHTML=label;
  res.innerHTML=esc(err.message&&!/fetch|network/i.test(err.message)?err.message:'The form could not be sent.')+' You can also <a href="'+esc(draft(d))+'">send it by email</a>.';
 }
};
