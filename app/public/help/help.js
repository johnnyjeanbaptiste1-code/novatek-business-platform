const input=document.querySelector('#help-search'),category=document.querySelector('#help-category');
if(input&&category){
 const cards=[...document.querySelectorAll('.topic-card')],count=document.querySelector('#help-count'),empty=document.querySelector('#no-results');
 const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const apply=()=>{const terms=normalize(input.value).trim().split(/\s+/).filter(Boolean);let shown=0;for(const card of cards){const text=normalize(card.dataset.search);card.hidden=!!((category.value&&card.dataset.category!==category.value)||!terms.every(t=>text.includes(t)));if(!card.hidden)shown++;}count.textContent=`${count.dataset.prefix} ${shown} ${count.dataset.of} ${cards.length}`;empty.hidden=shown!==0;};
 input.form.addEventListener('submit',e=>{e.preventDefault();apply()});input.addEventListener('input',apply);category.addEventListener('change',apply);
}
