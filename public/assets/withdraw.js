const f=document.getElementById('withdraw');
if(f){const res=f.querySelector('.wres'),btn=f.querySelector('button');
 f.onsubmit=async e=>{e.preventDefault();btn.disabled=true;res.textContent='Sending…';res.className='wres';
  const d=Object.fromEntries(new FormData(f));
  try{const r=await fetch('/api/withdraw',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});
   const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||'Something went wrong. Please email us instead.');
   const when=new Date(j.at).toLocaleString('en-GB',{dateStyle:'long',timeStyle:'short'});
   f.innerHTML='<div class="wdone"><h2>Withdrawal received</h2><p>Reference <b>'+j.ref+'</b> · '+when+'</p><p>'+(j.mailed?'We’ve sent a confirmation to '+d.email.replace(/[<>&]/g,'')+'. ':'Please save this page or take a screenshot as your confirmation. ')+'We’ll refund you within 14 days, as described in our <a href="/refunds.html">refund policy</a>.</p></div>';
   window.scrollTo({top:f.offsetTop-120,behavior:'smooth'});
  }catch(err){res.textContent=err.message;res.className='wres err';btn.disabled=false}};
}
