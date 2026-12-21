/* Contact form: opens an email draft */
const sel=$('#service');
READY.then(()=>{
 offers.forEach(o=>sel.add(new Option(o.name)));
 const q=new URLSearchParams(location.search).get('service');if(q&&offers.some(o=>o.name===q))sel.value=q;
});
const brief=()=>[sel.value,$('#client').value,$('#details').value].join('\n\n');
$('#copybrief').onclick=e=>copy(brief(),e.currentTarget,'Copy brief');
$('#brief').onsubmit=e=>{e.preventDefault();track('ev','contact');$('.status').textContent='Send the draft from your email app. If it didn’t open, copy your brief and email us directly.';location.href='mailto:'+EMAIL+'?subject='+encodeURIComponent('TML enquiry – '+sel.value)+'&body='+encodeURIComponent(brief())};
