(() => {
 const toggle=document.getElementById('vision'),tools=document.getElementById('vision-controls');
 let on=false,size=21;
 try{on=localStorage.getItem('umka-vision')==='1';size=Math.max(21,Math.min(30,Number(localStorage.getItem('umka-font'))||21))}catch{}
 function apply(){
  document.documentElement.classList.toggle('vision',on);
  document.documentElement.classList.toggle('vision-medium',on&&size===24);
  document.documentElement.classList.toggle('vision-large',on&&size===27);
  document.documentElement.classList.toggle('vision-xlarge',on&&size===30);
  toggle.setAttribute('aria-pressed',String(on));
  toggle.textContent=on?'◐ Обычная версия':'◐ Версия для слабовидящих';tools.hidden=!on;
  document.getElementById('font-minus').disabled=size<=21;
  document.getElementById('font-plus').disabled=size>=30;
  try{localStorage.setItem('umka-vision',on?'1':'0');localStorage.setItem('umka-font',String(size))}catch{}
 }
 toggle.addEventListener('click',()=>{on=!on;apply()});
 document.getElementById('font-minus').addEventListener('click',()=>{size=Math.max(21,size-3);apply()});
 document.getElementById('font-plus').addEventListener('click',()=>{size=Math.min(30,size+3);apply()});
 document.getElementById('font-reset').addEventListener('click',()=>{size=21;apply()});
 apply();
})();

// Согласование направления с выбранной группой и специальным тарифом.
(() => {
 const form=document.querySelector('form[action="/contact"]');
 if(!form)return;
 const program=form.elements.program,slot=form.elements.slot,tariff=form.elements.tariff;
 if(!program||!slot||!tariff)return;
 function chosen(s){return s.options[s.selectedIndex]?.dataset.program||'';}
 function sync(){
  for(const s of [slot,tariff]){
   if(chosen(s)&&chosen(s)!==program.value)s.value='';
   for(const o of s.options)o.disabled=!!o.dataset.program&&o.dataset.program!==program.value;
  }
 }
 program.addEventListener('change',sync);
 sync();
})();
