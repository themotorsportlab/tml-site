/* Home: start lights, featured films, counters */
(function lights(){
 const el=$('.lights');if(!el)return;
 let seen=false;try{seen=sessionStorage.getItem('tml-lights')}catch{}
 const go=()=>{el.classList.add('done');document.body.classList.add('ready');try{sessionStorage.setItem('tml-lights','1')}catch{};setTimeout(()=>el.remove(),900)};
 if(seen||reduce){el.remove();document.body.classList.add('ready');return}
 $('.skip',el).onclick=go;
 const pods=$$('.pod',el);
 pods.forEach((p,i)=>setTimeout(()=>p.classList.add('on'),250+i*260));
 setTimeout(()=>{pods.forEach(p=>p.classList.remove('on'));setTimeout(go,180)},250+5*260+500+Math.random()*350);
})();
READY.then(()=>{
 const long=films.find(f=>!f.short)||films[0];
 if(!long){$('.feature').closest('section').hidden=true;return}
 $('#featured').innerHTML=filmCard(long);
 $('#latest').innerHTML=films.filter(f=>f!==long).slice(0,3).map(filmCard).join('');
 $('#nfilms').dataset.count=films.length;
 $('#ncats').dataset.count=new Set(films.map(f=>f.cat)).size;
 reveal($('.feature'));
});
