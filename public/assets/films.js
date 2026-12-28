/* Motorsport Insights */
let selected='All',limit=9;
function gallery(){
 const rows=films.filter(f=>selected==='All'||f.cat===selected);
 $('#gallery').innerHTML=rows.slice(0,limit).map(filmCard).join('')||'<p class="label">New films coming soon.</p>';
 $('#more').hidden=rows.length<=limit;
 $$('#filters button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===selected));
 reveal($('#gallery'));
}
READY.then(()=>{
 const cats=['All',...new Set(films.map(f=>f.cat))];
 $('#filters').innerHTML=cats.map(c=>'<button aria-pressed="false">'+esc(c)+'</button>').join('');
 $$('#filters button').forEach(b=>b.onclick=()=>{selected=b.textContent;limit=9;gallery()});
 $('#more').onclick=()=>{limit+=9;gallery();$('#gallery').children[limit-9]?.focus({preventScroll:true})};
 gallery();
});
