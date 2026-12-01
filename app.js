'use strict';
const $ = (q, base = document) => base.querySelector(q);
const $$ = (q, base = document) => [...base.querySelectorAll(q)];
const menu = $('.menu-toggle');
const nav = $('#main-nav');
function closeMenu(){nav.classList.remove('is-open');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Abrir menu');}
menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';nav.classList.toggle('is-open',open);menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Fechar menu':'Abrir menu');});
$$('a',nav).forEach(a=>a.addEventListener('click',closeMenu));
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});
document.addEventListener('click',e=>{if(!nav.contains(e.target)&&!menu.contains(e.target))closeMenu();});
window.matchMedia('(min-width:761px)').addEventListener('change',closeMenu);
const sectionObserver=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){$$('a',nav).forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'+entry.target.id));}});},{rootMargin:'-15% 0px -55% 0px',threshold:0});
$$('main section[id]').forEach(s=>sectionObserver.observe(s));

const photoButtons=$$('.gallery-item');
const filters=$$('.filter');
let visiblePhotos=[...photoButtons];
filters.forEach(button=>button.addEventListener('click',()=>{
  const category=button.dataset.filter;
  filters.forEach(f=>{const selected=f===button;f.classList.toggle('active',selected);f.setAttribute('aria-pressed',String(selected));});
  photoButtons.forEach(p=>{p.hidden=category!=='todos'&&p.dataset.category!==category;});
  visiblePhotos=photoButtons.filter(p=>!p.hidden);
  $('#gallery-count').textContent=visiblePhotos.length+(visiblePhotos.length===1?' foto':' fotos');
  $('#gallery-grid').classList.toggle('is-filtered',category!=='todos');
  $('#gallery-grid').classList.toggle('single-filter',visiblePhotos.length===1);
}));
const dialog=$('#photo-dialog');
let currentPhoto=0;
let lastPhotoButton=null;
function renderPhoto(){
  const photo=visiblePhotos[currentPhoto];const img=$('img',photo);
  $('#large-photo').src=img.getAttribute('src');$('#large-photo').alt=img.alt;
  $('#photo-title').textContent=$('.gallery-label',photo).firstChild.textContent.trim();
  $('#photo-counter').textContent=(currentPhoto+1)+' / '+visiblePhotos.length;
  $('#prev-photo').hidden=visiblePhotos.length===1;$('#next-photo').hidden=visiblePhotos.length===1;
}
photoButtons.forEach(button=>button.addEventListener('click',()=>{lastPhotoButton=button;currentPhoto=visiblePhotos.indexOf(button);renderPhoto();dialog.showModal();document.body.classList.add('body-locked');}));
function changePhoto(step){currentPhoto=(currentPhoto+step+visiblePhotos.length)%visiblePhotos.length;renderPhoto();}
$('#prev-photo').addEventListener('click',()=>changePhoto(-1));$('#next-photo').addEventListener('click',()=>changePhoto(1));
$('#close-photo').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
dialog.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();changePhoto(1);}if(e.key==='ArrowLeft'){e.preventDefault();changePhoto(-1);}});
dialog.addEventListener('close',()=>{document.body.classList.remove('body-locked');lastPhotoButton?.focus({preventScroll:true});});

const arrival=$('#arrival');const departure=$('#departure');const form=$('#stay-form');
function localISO(date){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');}
function tomorrowOf(value){const d=new Date(value+'T12:00:00');d.setDate(d.getDate()+1);return localISO(d);}
const today=localISO(new Date());arrival.min=today;departure.min=tomorrowOf(today);
function nights(){if(!arrival.value||!departure.value)return 0;return Math.round((Date.parse(departure.value+'T00:00:00Z')-Date.parse(arrival.value+'T00:00:00Z'))/86400000);}
function dateLabel(value){return new Intl.DateTimeFormat('pt-BR',{timeZone:'UTC',day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date(value+'T12:00:00Z'));}
function validationMessage(){
  if(!arrival.value||!departure.value)return 'Preencha as datas de chegada e saída.';
  if(arrival.value<today)return 'A chegada precisa ser hoje ou em uma data futura.';
  if(nights()<1)return 'A saída deve ser depois da chegada. Escolha pelo menos uma noite.';
  return '';
}
function updateSummary(){
  const n=nights();const guests=$('#guests').value;const summary=$('#stay-summary');
  departure.min=arrival.value?tomorrowOf(arrival.value):tomorrowOf(today);
  const invalid=!!arrival.value&&!!departure.value&&(n<1||arrival.value<today);
  summary.classList.toggle('invalid',invalid);
  $('span',summary).textContent=invalid?validationMessage():n>0?n+' '+(n===1?'noite':'noites')+' · '+(guests==='6'?'6 ou mais pessoas':guests+(guests==='1'?' pessoa':' pessoas'))+' · valores sob consulta':'Escolha as datas para calcular as noites.';
  $('#form-error').textContent='';$('#message-result').hidden=true;
}
$$('input,select',form).forEach(control=>control.addEventListener('change',updateSummary));
form.addEventListener('submit',e=>{
  e.preventDefault();const error=validationMessage();if(error){$('#form-error').textContent=error;return;}
  const guests=$('#guests').value;const purpose=$('#purpose').value;const needs=$$('fieldset input:checked',form).map(el=>el.value);
  const purposeText={trabalho:'uma viagem a trabalho',equipe:'uma viagem com equipe',passagem:'uma passagem pela cidade',visita:'uma visita à cidade'};
  const n=nights();let message='Olá, Hotel Palas! Gostaria de consultar disponibilidade e valores para '+purposeText[purpose]+'.\n\nChegada: '+dateLabel(arrival.value)+'\nSaída: '+dateLabel(departure.value)+'\nPeríodo: '+n+' '+(n===1?'noite':'noites')+'\nHóspedes: '+(guests==='6'?'6 ou mais pessoas':guests+(guests==='1'?' pessoa':' pessoas'))+'.\n';
  if(needs.length)message+='\nPreciso confirmar: '+needs.join(', ')+'.\n';
  if(purpose==='equipe')message+='\nPodem informar as opções de quartos para acomodar a equipe?\n';
  message+='\nPodem informar também os horários de entrada, saída, café da manhã e as condições da reserva? Obrigado(a)!';
  $('#prepared-message').value=message;$('#result-nights').textContent=n+' '+(n===1?'noite':'noites');$('#copy-feedback').textContent='';$('#message-result').hidden=false;
  $('#message-result').scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest'});
});
async function copyText(value){
  if(navigator.clipboard&&window.isSecureContext){try{await navigator.clipboard.writeText(value);return true;}catch{}}
  const temporary=document.createElement('textarea');temporary.value=value;temporary.style.position='fixed';temporary.style.opacity='0';document.body.appendChild(temporary);temporary.select();let copied=false;try{copied=document.execCommand('copy');}catch{}temporary.remove();return copied;
}
$('#copy-message').addEventListener('click',async()=>{const ok=await copyText($('#prepared-message').value);$('#copy-feedback').textContent=ok?'Mensagem copiada. Você decide quando enviar.':'Selecione a mensagem acima e copie manualmente.';if(!ok){$('#prepared-message').focus();$('#prepared-message').select();}});
$('#copy-address').addEventListener('click',async()=>{const ok=await copyText('Hotel Palas — Rua Primavera, 395, Tarumã–SP, CEP 19822-116');$('#address-feedback').textContent=ok?'Endereço copiado. Boa viagem!':'Rua Primavera, 395, Tarumã–SP, CEP 19822-116';});
