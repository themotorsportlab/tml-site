/* Home: selected productions and latest insights, from the content edited in /admin */
READY.then(()=>{
 if(!priceList($('[data-picks]')))$('#packages-home').hidden=true;
 const work=selectedWork(3),grid=$('#workgrid');
 if(!work.length)$('#selected').hidden=true;
 grid.innerHTML=work.map(workCard).join('');
 const rows=films.filter(f=>!work.includes(f)).slice(0,5);
 if(!rows.length)$('#insights').hidden=true;
 $('#irows').innerHTML=rows.map(f=>'<a class="irow" href="/film/'+esc(f.id)+'" data-film="'+esc(f.id)+'"><img loading="lazy" src="'+esc(f.cover||'https://i.ytimg.com/vi/'+f.yt+'/'+(f.short?'oardefault':'hqdefault')+'.jpg')+'" alt=""><b>'+esc(f.cat)+'</b><strong>'+esc(f.title)+'</strong><span class="tm mono">'+esc(f.time||'')+'</span></a>').join('');
 reveal();
});
