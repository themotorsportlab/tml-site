/* Division pages: the packages that can be ordered today, with live prices */
READY.then(()=>{
 const box=$('[data-picks]'),list=box.dataset.picks.split(',').map(id=>offers.find(o=>o.id===id)).filter(Boolean);
 if(!list.length)return;
 const draw=()=>{box.innerHTML=list.map(o=>{const p=o.kind==='quote'?null:PR.priceFor(o,currency,C);
  return '<a class="pick" href="/shop.html#'+esc(o.id)+'"><h3>'+esc(o.name)+'</h3><p>'+esc(o.text.split(/(?<=\.)\s/)[0])+'</p><span>'+(p?(o.kind==='monthly'?'From ':'')+money(p.now/100)+(o.kind==='monthly'?' / month':''):'On request')+'</span></a>'}).join('')};
 draw();document.addEventListener('currency',draw);$('#picks').hidden=false;
});
