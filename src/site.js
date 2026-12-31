/* Toute la Natation Arabe — site layer: URL state, scroll-spy, progress, mobile tabs,
   share sheet, live results polling, table cards. Runs after the app script and
   reads its globals (LANG, POOL, CITY, RECPOOL, RESULTS, COTE_UPDATED, renderAll…). */
(function(){
'use strict';
// premier affichage (16 Dec 2026) : les copies figées du bandeau, de la barre du bas, etc. laissent la place aux vraies, construites ci-dessous dans la même image
document.querySelectorAll('.ca-ghost').forEach(e=>e.remove());
const SITE = window.CA_SITE || {url: location.origin};
const L = {
  fr:{share:"Partager",share_t:"Partager cette page",copy:"Copier le lien",copied:"Lien copié",close:"Fermer",top:"Haut de page",menu:"Menu",more:"Plus",menu_t:"Toutes les rubriques",
      live:"En direct",new_res:"Nouveaux résultats",new_res_d:n=>`${n} nouvelle(s) ligne(s) dans Articles.`,upd:"Mise à jour"},
  ar:{share:"مشاركة",share_t:"مشاركة هذه الصفحة",copy:"نسخ الرابط",copied:"تم نسخ الرابط",close:"إغلاق",top:"أعلى الصفحة",menu:"القائمة",more:"المزيد",menu_t:"كل الأقسام",
      live:"مباشر",new_res:"نتائج جديدة",new_res_d:n=>`${n} سطر(أسطر) جديدة في النتائج.`,upd:"تحديث"}
};
const l = k => L[LANG==='ar'?'ar':'fr'][k];
const $ = (s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ICON = {
  share:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>',
  pekin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 18c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2"/><circle cx="15" cy="6" r="2"/><path d="M5 13l5-4 4 3"/></svg>',
  programme:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M7 14h3M14 14h3M7 17.5h3"/></svg>',
  engagements:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-3.6 3.2-5.5 6.5-5.5s6 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M16.5 14.6c2.6.1 4.5 1.8 5 4.9"/></svg>',
  cote:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 4h13v15a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2z"/><path d="M17 8h3v11a2 2 0 0 1-2 2"/><path d="M7.5 8h6M7.5 12h6M7.5 16h4" stroke-linecap="round"/></svg>',
  palmares:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M8 3h8v6a4 4 0 0 1-8 0z"/><path d="M8 5H4.5v1.5A3.5 3.5 0 0 0 8 10M16 5h3.5v1.5A3.5 3.5 0 0 1 16 10M12 13v4M9 17h6v4H9z"/></svg>',
  medailles:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M2 21h20M9 21V9h6v12M3 21v-7h6M15 21v-5h6"/><path d="M12 3.5l.9 1.8 2 .3-1.45 1.4.35 2L12 8l-1.8 1 .35-2L9.1 5.6l2-.3z"/></svg>',
  records:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/></svg>',
  calendrier:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/><path d="M7.5 14h2M11 14h2M14.5 14h2M7.5 17.5h2M11 17.5h2"/></svg>',
  nations:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V3.5"/><path d="M5 4h12l-2.5 4L17 12H5"/></svg>',
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 11 12 3.5 21 11"/><path d="M5.5 9.5V20.5h13V9.5"/><path d="M10 20.5v-6h4v6"/></svg>',
  plus:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
  legendes:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21l1.5-7L2 9.3l7-.8z"/></svg>'
};

/* ---------- language from path, in-place switch with pushState ---------- */
const BASE=(SITE.base||'');
const ROOT=(SITE.root!=null?SITE.root:BASE+'/');
/* multi-page mode: each section is its own page (SITE.pages = {order:[ids], url:{ar:{id:url},fr:{id:url}}}) */
const PAGES=SITE.pages||null; let PAGE=document.documentElement.getAttribute('data-page'); // let : change sans rechargement (goPage, 20 Dec 2026)
const MULTI=!!(PAGES&&PAGE);
const pageURL=(id,lg)=>PAGES.url[lg||(LANG==='ar'?'ar':'fr')][id];
function pathLang(){
  if(MULTI){const here=location.pathname; for(const lg of ['fr','ar']) if(Object.values(PAGES.url[lg]).some(u=>new URL(u,location.href).pathname===here)) return lg; return LANG;}
  return location.pathname.slice(BASE.length).startsWith('/fr')?'fr':'ar';}
function langURL(lg){return MULTI? pageURL(PAGE,lg)+location.search : BASE+(lg==='fr'?'/fr/':'/')+location.search+location.hash;}
function setLang(lg,push){
  if(LANG!==lg){LANG=lg; try{localStorage.setItem('ca-lang',lg)}catch(e){} renderAll();}
  if(push) history.pushState(null,'',langURL(lg));
  const sec=MULTI&&PAGE!=='home'?document.getElementById(PAGE):null, h2=sec&&(PAGE==='contact'?CT[lg].title:(sec.querySelector('h2')||{}).textContent);
  document.title = h2 ? h2.trim()+' — '+t('brand') : (lg==='ar'?t('brand')+' — السبّاحون العرب في بطولات العالم للسباحة':'La natation du monde arabe');
  decorate(); contactLang(); visitsLang(); installLang();
}
$('#btn-fr').onclick=()=>setLang('fr',true);
$('#btn-ar').onclick=()=>setLang('ar',true);
addEventListener('popstate',e=>{ if(MULTI){ const id=pageOf(location.href); if(id&&!/(^|\s)dp-lock(\s|$)/.test(document.documentElement.className)){ if(id!==PAGE) goPage(id,{push:false,y:e.state&&e.state.y}); return; } location.reload(); return; }
  setLang(pathLang(),false); readURL(); renderAll(); decorate();});

/* ---------- URL state: ?pool=&nat=&city=&rec=&bj=&q= ---------- */
function readURL(){
  const p=new URLSearchParams(location.search);
  const pool=p.get('pool'); if(['all','LC','SC','OW'].includes(pool)) POOL=pool;
  const rec=p.get('rec'); if(['LC','SC'].includes(rec)) RECPOOL=rec;
  const city=p.get('city'); CITY = city && MEDALS.some(m=>m[2]===city) ? city : null;
  const sw=p.get('sw'); ATH = sw && MEDALS.some(m=>m[4]===sw) ? sw : null;
  const nat=p.get('nat'), bj=p.get('bj'), q=p.get('q');
  renderAll();
  if(nat && $(`#f-med-nat option[value="${nat}"]`)){$('#f-med-nat').value=nat;}
  if(bj && $(`#f-bj-nat option[value="${bj}"]`)){$('#f-bj-nat').value=bj;}
  if(q) $('#f-bj-q').value=q;
  const g=p.get('g'); if(g==='M'||g==='W') GEN=g;
  $$('#seg-pool button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===POOL));
  $$('#seg-rec button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===RECPOOL));
  renderBJ(); renderPie(); if(typeof renderGBar==='function') renderGBar(); renderMedals(); renderMedPie(); renderRecords();
}
function writeURL(){
  const p=new URLSearchParams();
  if(POOL!=='all') p.set('pool',POOL);
  const nat=$('#f-med-nat').value; if(nat&&nat!=='all') p.set('nat',nat);
  if(CITY) p.set('city',CITY);
  if(ATH) p.set('sw',ATH);
  if(RECPOOL!=='SC') p.set('rec',RECPOOL);
  const bj=$('#f-bj-nat').value; if(bj&&bj!=='all') p.set('bj',bj);
  const q=$('#f-bj-q').value.trim(); if(q) p.set('q',q);
  if(typeof GEN!=='undefined'&&GEN) p.set('g',GEN);
  const s=p.toString(); const url=location.pathname+(s?'?'+s:'')+location.hash;
  if(url!==location.pathname+location.search+location.hash) history.replaceState(null,'',url);
}
let wt; const queueWrite=()=>{clearTimeout(wt); wt=setTimeout(()=>{writeURL(); decorate();},60);};
document.addEventListener('click',e=>{if(e.target.closest('#seg-pool,#seg-rec,#wmap,#wchips,#f-city')) queueWrite();});
document.addEventListener('click',e=>{if(e.target.closest('#gbar,#bj-filt,#ath-list,#f-ath')) queueWrite();},true);
document.addEventListener('change',e=>{if(e.target.matches('select')) queueWrite();});
document.addEventListener('input',e=>{if(e.target.id==='f-bj-q') queueWrite();});

/* phone tab bar (6 Dec 2026, after Beijing): 6 sections + « Plus » (opens the full menu) */
const APRES=true; // 6 Dec 2026: site after Beijing (dossier Pékin 2026, menu en rubriques, compte à rebours vers le prochain rendez-vous)
const TAB_IDS=(window.CA_TABS||(APRES?['home','calendrier','cote','palmares','records']:['calendrier','medailles','cote','palmares','records','legendes']));
/* ---------- chrome: progress, tools, tabs, share sheet, top button, toasts ---------- */
document.body.insertAdjacentHTML('afterbegin','<div id="ca-progress" aria-hidden="true"></div>');
document.body.insertAdjacentHTML('beforeend',`
<nav id="ca-tabs" aria-label="Navigation" style="grid-template-columns:repeat(${TAB_IDS.length+1},1fr)">
  ${TAB_IDS.map(id=>`<a href="#${id}" data-s="${id}" data-pg="${id}">${ICON[id]}<span></span></a>`).join('')}<button type="button" id="ca-tab-plus" aria-haspopup="dialog">${ICON.plus}<span></span></button>
</nav>
<div id="ca-share" role="dialog" aria-modal="true" aria-labelledby="ca-share-t"><div class="sheet">
  <h3 id="ca-share-t"></h3><p id="ca-share-u"></p><div class="grid">
    <a data-net="x" target="_blank" rel="noopener">X</a><a data-net="fb" target="_blank" rel="noopener">Facebook</a><a data-net="wa" target="_blank" rel="noopener">WhatsApp</a>
    <a data-net="li" target="_blank" rel="noopener">LinkedIn</a><a data-net="tg" target="_blank" rel="noopener">Telegram</a><button data-net="copy"></button>
  </div><button class="ca-btn close"></button></div></div>
<div id="ca-menu" role="dialog" aria-modal="true" aria-labelledby="ca-menu-t"><div class="sheet"><h3 id="ca-menu-t"></h3><nav class="list"></nav><button class="ca-btn close"></button></div></div>
<button id="ca-top" aria-label="">↑</button>
<div id="ca-toasts" aria-live="polite"></div>`);
const tools=document.createElement('div'); tools.className='tools';
tools.innerHTML=`<span class="ca-live" id="ca-live"><i></i><b></b></span><button class="ca-btn" id="ca-menu-btn" aria-haspopup="dialog"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg><span></span></button><button class="ca-btn" id="ca-share-btn">${ICON.share}<span></span></button>`;
const langBox=$('.issue .lang'); langBox.parentNode.insertBefore(tools,langBox); tools.appendChild(langBox);

/* shorter labels for the 7-tab phone bar */
const TAB_SHORT={fr:{pekin:'Pékin',home:'Accueil'},ar:{records:'الأرقام',home:'الرئيسية'}};
const tabNames={cote:(APRES?'nav_news':'nav_cote'),calendrier:'nav_cal',nations:'nav_nat',pekin:'nav_bj',medailles:'nav_res',programme:'nav_prog',engagements:'nav_eng',palmares:'nav_med',records:'nav_rec',legendes:'nav_leg'};
function decorate(){
  const TS=TAB_SHORT[LANG==='ar'?'ar':'fr'];
  $$('#ca-tabs a').forEach(a=>a.querySelector('span').textContent=TS[a.dataset.s]||t(tabNames[a.dataset.s]));
  $('#ca-tab-plus span').textContent=l('more');
  $('#ca-share-btn span').textContent=l('share');
  $('#ca-menu-btn span').textContent=l('menu'); $('#ca-menu-t').textContent=l('menu_t'); $('#ca-menu .close').textContent=l('close');
  $('#ca-share-t').textContent=l('share_t');
  $('[data-net="copy"]').textContent=l('copy');
  $('#ca-share .close').textContent=l('close');
  $('#ca-top').setAttribute('aria-label',l('top'));
  $('#ca-live b').textContent=l('live');
  labelTables(); fixLinks(); if(typeof apLang==='function') apLang(); if(typeof rapportLang==='function') rapportLang();
}

function shareData(){
  const sec=current? $('#'+current+' h2'):null;
  return {title:document.title, text:(sec?sec.textContent.trim()+' · ':'')+t('brand'), url:location.href};
}
async function openShare(){
  const d=shareData();
  if(navigator.share && matchMedia('(pointer:coarse)').matches){try{await navigator.share(d);return;}catch(e){if(e.name==='AbortError')return;}}
  const u=encodeURIComponent(d.url), tx=encodeURIComponent(d.text);
  const nets={x:`https://twitter.com/intent/tweet?url=${u}&text=${tx}`,fb:`https://www.facebook.com/sharer/sharer.php?u=${u}`,
    wa:`https://wa.me/?text=${tx}%20${u}`,li:`https://www.linkedin.com/sharing/share-offsite/?url=${u}`,tg:`https://t.me/share/url?url=${u}&text=${tx}`};
  $$('#ca-share a[data-net]').forEach(a=>a.href=nets[a.dataset.net]);
  $('#ca-share-u').textContent=d.url;
  $('#ca-share').classList.add('on'); $('#ca-share .close').focus();
}
const closeShare=()=>$('#ca-share').classList.remove('on');
$('#ca-share-btn').onclick=openShare;
$('#ca-share .close').onclick=closeShare;
$('#ca-share').addEventListener('click',e=>{if(e.target.id==='ca-share')closeShare();});
addEventListener('keydown',e=>{if(e.key==='Escape')closeShare();});
$('[data-net="copy"]').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);}catch(e){} toast(l('copied')); closeShare();};
/* phone: full section menu (the tab bar only holds 7 sections) */
function openMenu(){
  const list=$('#ca-menu .list'); list.innerHTML='';
  const nv=$('nav.sections');
  if(nv&&nv.querySelector('.ca-grp')) [...nv.children].forEach(ch=>{
    if(ch.matches('a')){const c=ch.cloneNode(true); c.id=''; list.appendChild(c); return;}
    const h=document.createElement('div'); h.className='ca-mh'; h.textContent=ch.querySelector('button').textContent.replace('▾','').trim(); list.appendChild(h);
    ch.querySelectorAll('.ca-ddm a').forEach(a=>{const c=a.cloneNode(true); c.id=''; list.appendChild(c);});
  });
  else $$('nav.sections a').forEach(a=>{const c=a.cloneNode(true); c.id=''; list.appendChild(c);});
  $('#ca-menu').classList.add('on'); (list.querySelector('[aria-current]')||list.querySelector('a')||$('#ca-menu .close')).focus();
}
const closeMenu=()=>$('#ca-menu').classList.remove('on');
$('#ca-menu-btn').onclick=openMenu; $('#ca-tab-plus').onclick=openMenu;
$('#ca-menu .close').onclick=closeMenu;
$('#ca-menu').addEventListener('click',e=>{if(e.target.id==='ca-menu'||e.target.closest('#ca-menu .list a'))closeMenu();});
addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});
$('#ca-top').onclick=()=>scrollTo({top:0,behavior:reduce?'auto':'smooth'});

function toast(title,body){
  const el=document.createElement('div'); el.className='ca-toast'; el.innerHTML=`<b></b>${body?'<span></span>':''}`;
  el.querySelector('b').textContent=title; if(body) el.querySelector('span').textContent=body;
  $('#ca-toasts').appendChild(el); setTimeout(()=>el.remove(),6000);
}

/* ---------- scroll: progress bar, sticky shadow, scroll-spy, reveal ---------- */
const bar=$('#ca-progress'), issue=$('.issue'), topBtn=$('#ca-top');
let ticking=false;
addEventListener('scroll',()=>{if(ticking)return; ticking=true; requestAnimationFrame(()=>{
  const h=document.documentElement, max=h.scrollHeight-h.clientHeight;
  bar.style.transform=`scaleX(${max>0?Math.min(1,h.scrollTop/max):0})`;
  issue.classList.toggle('stuck',issue.getBoundingClientRect().top<=1 && h.scrollTop>40);
  topBtn.classList.toggle('on',h.scrollTop>900);
  ticking=false;});},{passive:true});

const setMast=()=>document.documentElement.style.setProperty('--ca-mast',-$('.mast').offsetHeight+'px');
setMast(); addEventListener('resize',setMast); document.fonts&&document.fonts.ready.then(setMast);
buildContact();
let current=MULTI&&PAGE!=='home'?PAGE:null;
const sections=$$('section.page');
const spy=new IntersectionObserver(es=>{
  es.forEach(e=>{if(e.isIntersecting){current=e.target.id; markNav();}});
},{rootMargin:'-45% 0px -50% 0px'});
if(!MULTI) sections.forEach(s=>spy.observe(s));
function markNav(){
  if(MULTI){$$('nav.sections [data-pg], #ca-tabs [data-pg]').forEach(a=>a.setAttribute('aria-current',a.dataset.pg===PAGE)); $('#ca-tab-plus').setAttribute('aria-current',PAGE!=='home'&&!TAB_IDS.includes(PAGE)); return;}
  $$('nav.sections a, #ca-tabs a').forEach(a=>a.setAttribute('aria-current',a.getAttribute('href')==='#'+current));
  const want=location.pathname+location.search+(current?'#'+current:'');
  if(want!==location.pathname+location.search+location.hash) history.replaceState(null,'',want);
}
if(!reduce && 'IntersectionObserver' in window){
  document.documentElement.classList.add('js-reveal');
  const rv=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('seen'); rv.unobserve(e.target);}}),{rootMargin:'0px 0px -8% 0px'});
  sections.forEach(s=>rv.observe(s));
  // anything already above the fold or targeted by a deep link shows at once
  if(location.hash){const tg=document.getElementById(location.hash.slice(1)); if(tg) tg.classList.add('seen');}
  if(MULTI) sections.forEach(s=>s.classList.add('seen'));
}

/* ---------- tables become cards on phones (cells get their header as label) ---------- */
function labelTables(){
  $$('.tbl').forEach(box=>{
    const tb=box.querySelector('table.data'); if(!tb) return;
    if(tb.querySelector('td[rowspan]')){box.classList.remove('cards');return;}
    const heads=$$('thead th',tb).map(th=>th.textContent.trim());
    $$('tbody tr',tb).forEach(tr=>[...tr.cells].forEach((td,i)=>td.setAttribute('data-label',heads[i]||'')));
    box.classList.add('cards');
  });
}
new MutationObserver(()=>{clearTimeout(labelTables.t); labelTables.t=setTimeout(labelTables,30);})
  .observe($('main'),{childList:true,subtree:true});

/* ---------- live results: /data/results.json polled every 5 min ---------- */
const LIVE_FROM=Date.UTC(2026,11,1,0,0), LIVE_TO=Date.UTC(2026,11,6,15,0);
function liveNow(){const n=Date.now(); return n>=LIVE_FROM && n<=LIVE_TO;}
async function pullResults(first){
  try{
    const r=await fetch(ROOT+'data/results.json?t='+Date.now(),{cache:'no-store'}); if(!r.ok) return;
    const j=await r.json(); if(!Array.isArray(j.results)) return;
    const before=RESULTS.length, dep=JSON.stringify(j.depeches||[]);
    if(j.results.length!==before || (j.updated||'')!==COTE_UPDATED || dep!==JSON.stringify(DEPECHES)){
      RESULTS=j.results; COTE_UPDATED=j.updated||''; DEPECHES=j.depeches||[];
      renderCote(); decorate();
      if(!first && j.results.length>before) toast(l('new_res'), l('new_res_d')(j.results.length-before));
    }
  }catch(e){}
}
$('#ca-live').classList.toggle('on',liveNow());
pullResults(true);
setInterval(()=>{ $('#ca-live').classList.toggle('on',liveNow()); if(!document.hidden) pullResults(false); }, liveNow()?5*60e3:30*60e3);
document.addEventListener('visibilitychange',()=>{if(!document.hidden && liveNow()) pullResults(false);});

/* ---------- contact / corrections form ---------- */
const CONTACT_API='https://tlna-contact.ousmellouli.workers.dev/submit';
const TS_KEY='0x4AAAAAAGUd2zpvILL23V1G';
const CT={
  fr:{nav:"Contact",eyebrow:"Le courrier des lecteurs",title:"Proposer une correction",
      intro:"Un temps erroné, un nageur oublié, une information à compléter sur votre équipe ou votre pays ? Écrivez-nous : chaque proposition est lue par la rédaction et vérifiée avant publication.",
      type:"Objet",types:{time:"Correction d'un temps ou d'un résultat",swimmer:"Nageur ou nageuse manquant(e)",team:"Information sur une équipe ou un pays",other:"Autre remarque"},
      name:"Votre nom",email:"Votre e-mail (pour vous répondre)",country:"Pays ou équipe concerné(e)",none:"—",
      subject:"Nageur, nageuse ou épreuve",subject_ph:"ex. Ahmed Hafnaoui, 400 m nage libre",
      change:"Votre proposition",change_ph:"Décrivez la correction ou l'ajout, avec le bon temps si possible.",
      source:"Lien vers une source",source_ph:"https://… (résultats officiels, article, fédération)",
      send:"Envoyer",sending:"Envoi…",ok:"Merci ! Votre proposition a bien été reçue. La rédaction vous répondra si besoin.",
      err:"L'envoi a échoué. Réessayez ou écrivez à contact@sibeha.com.",err_captcha:"Vérification anti-robot non validée. Réessayez.",
      err_rate:"Trop d'envois depuis votre connexion. Réessayez dans une heure.",err_empty:"Décrivez votre proposition (5 caractères au moins).",
      mail:"Vous pouvez aussi écrire directement à",rep:"Signaler une erreur",privacy:"Vos coordonnées servent uniquement à vous répondre."},
  ar:{nav:"اتصل بنا",eyebrow:"بريد القرّاء",title:"اقترح تصحيحاً",
      intro:"زمن خاطئ، أو سبّاح منسيّ، أو معلومة ناقصة عن فريقك أو بلدك؟ راسلنا: تقرأ هيئة التحرير كل اقتراح وتتحقق منه قبل النشر.",
      type:"الموضوع",types:{time:"تصحيح زمن أو نتيجة",swimmer:"سبّاح أو سبّاحة غير مذكور(ة)",team:"معلومة عن فريق أو بلد",other:"ملاحظة أخرى"},
      name:"اسمك",email:"بريدك الإلكتروني (للرد عليك)",country:"البلد أو الفريق المعني",none:"—",
      subject:"السبّاح أو السبّاحة أو السباق",subject_ph:"مثال: أحمد الحفناوي، 400م حرة",
      change:"اقتراحك",change_ph:"صف التصحيح أو الإضافة، مع الزمن الصحيح إن أمكن.",
      source:"رابط إلى مصدر",source_ph:"https://… (نتائج رسمية، مقال، اتحاد)",
      send:"إرسال",sending:"جارٍ الإرسال…",ok:"شكراً! وصل اقتراحك. ستردّ عليك هيئة التحرير عند الحاجة.",
      err:"تعذّر الإرسال. حاول مجدداً أو راسل contact@sibeha.com.",err_captcha:"لم يكتمل التحقق من أنك لست روبوتاً. حاول مجدداً.",
      err_rate:"عدد كبير من الإرسالات من اتصالك. حاول بعد ساعة.",err_empty:"صف اقتراحك (5 أحرف على الأقل).",
      mail:"يمكنك أيضاً الكتابة مباشرة إلى",rep:"الإبلاغ عن خطأ",privacy:"تُستخدم بياناتك للرد عليك فقط."}
};
const c=k=>CT[LANG==='ar'?'ar':'fr'][k];
const escH=s=>String(s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
const FLAG_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>';
function buildContact(){
  const sec=document.createElement('section'); sec.className='page'; sec.id='contact';
  sec.innerHTML=`<div class="wrap">
  <div class="runhead"><span class="pg">10</span><span class="sl">/</span><span class="ttl" data-c="nav"></span></div>
  <div class="kicker" data-c="eyebrow"></div><h2 class="big" data-c="title"></h2><p class="standfirst" data-c="intro"></p>
  <form id="ca-form" class="ca-form" novalidate>
    <label class="full"><span data-c="type"></span><select name="type" required></select></label>
    <label><span data-c="name"></span><input name="name" maxlength="120" autocomplete="name"></label>
    <label><span data-c="email"></span><input name="email" type="email" maxlength="200" autocomplete="email" dir="ltr"></label>
    <label><span data-c="country"></span><select name="country"></select></label>
    <label><span data-c="subject"></span><input name="subject" maxlength="300"></label>
    <label class="full"><span data-c="change"></span><textarea name="change" rows="6" maxlength="5000" required></textarea></label>
    <label class="full"><span data-c="source"></span><input name="source" type="url" maxlength="500" dir="ltr"></label>
    <div class="full ca-form-end"><div id="ca-ts"></div><button type="submit" class="ca-send" data-c="send"></button></div>
    <p class="full ca-msg" id="ca-msg" role="status" aria-live="polite"></p>
    <p class="full ca-mail"><span data-c="mail"></span> <a href="mailto:contact@sibeha.com" dir="ltr">contact@sibeha.com</a>. <span data-c="privacy"></span></p>
  </form></div>`;
  const src=$('#sources'); src.parentNode.insertBefore(sec,src.nextSibling);
  const nav=$('nav.sections'); if(nav){const a=document.createElement('a');a.href='#contact';a.dataset.c='nav';a.dataset.pg='contact';nav.appendChild(a);}
  const old=document.getElementById('fab-art'); if(old) old.remove();
  const fab=document.createElement('a'); fab.id='ca-fab'; fab.className='fab-contact'; fab.href='#contact'; fab.dataset.pg='contact'; if(MULTI&&PAGE==='contact') fab.hidden=true;
  fab.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M4 5h16v11H8l-4 4z"/><path d="M8 9.5h8M8 12.5h5"/></svg><span data-c="nav"></span>'; document.body.appendChild(fab);
  const foot=$('footer .wrap'); if(foot){const p=document.createElement('p');p.className='ca-foot-contact';p.innerHTML=`<a href="#contact" data-c="title" data-pg="contact"></a> · <a href="mailto:contact@sibeha.com" dir="ltr">contact@sibeha.com</a>`;foot.appendChild(p);}
  $('#ca-form').addEventListener('submit',sendContact);
}
function contactLang(){
  $$('[data-c]').filter(e=>!e.closest('#wmap,#wchips')).forEach(e=>e.textContent=c(e.dataset.c));
  const f=$('#ca-form'); if(!f) return;
  const ty=f.type.value||'time'; f.type.innerHTML=Object.entries(c('types')).map(([k,v])=>`<option value="${k}">${escH(v)}</option>`).join(''); f.type.value=ty;
  const co=f.country.value; const ar=LANG==='ar';
  f.country.innerHTML=`<option value="">${c('none')}</option>`+Object.keys(NATIONS).sort((a,b)=>NATIONS[a][ar?1:0].localeCompare(NATIONS[b][ar?1:0],ar?'ar':'fr')).map(k=>`<option value="${k}">${escH(NATIONS[k][ar?1:0])}</option>`).join('')+`<option value="other">${ar?'آخر':'Autre'}</option>`;
  f.country.value=co;
  f.subject.placeholder=c('subject_ph'); f.change.placeholder=c('change_ph'); f.source.placeholder=c('source_ph');
  $$('.ca-rep').forEach(b=>{b.title=c('rep');b.setAttribute('aria-label',c('rep'));});
  if(tsReady) renderTS();
}
/* Turnstile, loaded only when the form comes near the screen */
let tsReady=false, tsId=null, tsLoading=false;
window.caTsLoad=()=>{tsReady=true; renderTS();};
function loadTS(){ if(tsLoading) return; tsLoading=true; const s=document.createElement('script'); s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=caTsLoad'; s.async=true; document.head.appendChild(s); }
function renderTS(){ rpTS(); if(!window.turnstile||!$('#ca-ts')) return; if(tsId!==null){try{turnstile.remove(tsId)}catch(e){}} tsId=turnstile.render('#ca-ts',{sitekey:TS_KEY,language:LANG==='ar'?'ar':'fr',theme:'light',size:'flexible'}); }
async function sendContact(ev){
  ev.preventDefault(); const f=ev.target, msg=$('#ca-msg'), btn=f.querySelector('.ca-send');
  const say=(k,ok)=>{msg.textContent=c(k);msg.className='full ca-msg '+(ok?'ok':'bad');};
  if(f.change.value.trim().length<5){say('err_empty');f.change.focus();return;}
  if(f.email.value && !f.email.checkValidity()){f.email.reportValidity();return;}
  const token=window.turnstile&&tsId!==null?turnstile.getResponse(tsId):'';
  if(!token){loadTS(); say('err_captcha'); return;}
  btn.disabled=true; btn.textContent=c('sending'); msg.textContent='';
  const data={lang:LANG,type:f.type.value,name:f.name.value,email:f.email.value,country:f.country.value?(NATIONS[f.country.value]?NATIONS[f.country.value][0]+' ('+f.country.value+')':f.country.value):'',subject:f.subject.value,change:f.change.value,source:f.source.value,page:location.href,token};
  try{
    const r=await fetch(CONTACT_API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
    const j=await r.json().catch(()=>({}));
    if(r.ok&&j.ok){say('ok',true); f.subject.value='';f.change.value='';f.source.value='';}
    else say(j.error==='captcha'?'err_captcha':j.error==='rate'?'err_rate':j.error==='empty'?'err_empty':'err');
  }catch(e){say('err');}
  btn.disabled=false; btn.textContent=c('send'); if(window.turnstile&&tsId!==null) turnstile.reset(tsId);
}
/* "Signaler une erreur" buttons that prefill the form */
function txt(e){return e?e.textContent.replace(/\s+/g,' ').trim():'';}
function addRep(host,info){ if(!host||host.querySelector(':scope > .ca-rep')) return; const b=document.createElement('button'); b.type='button'; b.className='ca-rep'; b.innerHTML=FLAG_SVG; b.title=c('rep'); b.setAttribute('aria-label',c('rep')); b._info=info; host.appendChild(b); }
function markReports(){
  $$('#t-rec-m tbody tr, #t-rec-w tbody tr').forEach(tr=>{const td=tr.cells; if(td.length<4) return; addRep(td[td.length-1],()=>({type:'time',country:txt(td[3].querySelector('.nat'))||'',subject:`${txt(td[2]).replace(/\s*(Pékin 2026|بكين 2026)$/,'')} — ${txt(td[0])} — ${txt(td[1])}`}));});
  $$('#rec-board .rb-c[data-sw]').forEach(d=>addRep(d,()=>({type:'time',country:d.dataset.nat||'',subject:`${d.dataset.sw} — ${d.dataset.ev} — ${d.dataset.tm}`})));
  $$('#t-med tbody tr').forEach(tr=>{const td=tr.cells; if(td.length<8) return; addRep(td[td.length-1],()=>({type:'time',country:txt(td[4].querySelector('.nat')),subject:`${txt(td[3])} — ${txt(td[5])} — ${txt(td[1])} ${txt(td[0])} — ${txt(td[7])}`}));});
  $$('#fiches .fiche').forEach(a=>addRep(a,()=>({type:'other',subject:txt(a.querySelector('h3'))})));
  $$('#lgrid .lcard').forEach(a=>addRep(a,()=>({type:'other',country:txt(a.querySelector('.nat')),subject:txt(a.querySelector('h3'))})));
  $$('#ngrid .ncard').forEach(a=>addRep(a,()=>({type:'team',country:txt(a.querySelector('.nat'))})));
}
document.addEventListener('click',e=>{
  const b=e.target.closest('.ca-rep'); if(!b||!b._info) return; e.preventDefault();
  const i=b._info();
  if(MULTI&&PAGE!=='contact'){try{sessionStorage.setItem('ca-prefill',JSON.stringify(i));}catch(e){} location.href=pageURL('contact'); return;}
  prefill(i);
});
function prefill(i){
  const f=$('#ca-form'); f.type.value=i.type||'other';
  const cc=(i.country||'').trim(); f.country.value=NATIONS[cc]?cc:''; f.subject.value=i.subject||'';
  $('#contact').scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'}); loadTS();
  setTimeout(()=>f.change.focus({preventScroll:true}),reduce?0:600);
}
let repT=0; new MutationObserver(()=>{clearTimeout(repT);repT=setTimeout(markReports,60);}).observe($('main')||document.body,{childList:true,subtree:true});
markReports();
if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting)){loadTS();io.disconnect();}},{rootMargin:'600px'});io.observe($('#contact'));} else loadTS();

/* ---------- multi-page: home table of contents, prev/next pager, links ---------- */
const WC=['pekin','programme','medailles','engagements','classement','cote'];
const PG_INFO={pekin:['02','nav_bj','bj_card','bj_eyebrow'],programme:['03','nav_prog','prog_title','prog_eyebrow'],medailles:['04','nav_res','res_card','res_eyebrow'],nosres:['04','nav_nosres','nav_nosres','nav_nosres'],engagements:['05','nav_eng','eng_card','eng_eyebrow'],classement:['06','nav_rank','rank_card','rank_eyebrow'],cote:['07','nav_cote','cote_card','cote_intro'],tunisie25:['08','nav_tn','tn_card','tn_eyebrow'],restn:['08','nav_restn','nav_restn','nav_restn'],rectn:['08','nav_rectn','nav_rectn','nav_rectn'],algerie25:['08','nav_dz','dz_card','dz_eyebrow'],tndz:['08','nav_fx','nav_fx','nav_fx'],calendrier:['09','nav_cal','cal_title','cal_eyebrow'],palmares:['10','nav_med','med_card','med_eyebrow'],
  nations:['11','nav_nat','nat_card','nat_eyebrow'],records:['12','nav_rec','rec_card','rec_eyebrow'],legendes:['13','nav_leg','leg_title','leg_eyebrow'],
  finales:['14','nav_fin','fin_card','fin_eyebrow'],sources:['15','nav_src','src_title','src_eyebrow'],contact:['16','*nav','*title','*eyebrow']};
const PL={fr:{home:'Accueil',toc:'Au sommaire',toc_s:'Chaque rubrique a sa propre page.',prev:'Précédent',next:'Suivant',read:'Lire'},
          ar:{home:'الرئيسية',toc:'في هذا العدد',toc_s:'لكل قسم صفحته الخاصة.',prev:'السابق',next:'التالي',read:'اقرأ'}};
const pl=k=>PL[LANG==='ar'?'ar':'fr'][k];
const tk=k=>k[0]==='*'?c(k.slice(1)):t(k);
function plain(h){const d=document.createElement('div'); d.innerHTML=h; return d.textContent;}
function buildPages(){
  document.body.classList.add('ca-multi');
  const nav=$('nav.sections');
  if(nav){const a=document.createElement('a'); a.href='#'; a.dataset.pg='home'; a.dataset.pl='home'; nav.insertBefore(a,nav.firstChild);}
  const brand=$('.brand'); if(brand && !brand.closest('a')){const a=document.createElement('a'); a.className='ca-brand-link'; a.dataset.pg='home'; brand.parentNode.insertBefore(a,brand); a.appendChild(brand);}
  pgBuild();
}
function pgBuild(){ // blocs propres à la page affichée (sommaire de l'accueil, liens page précédente / suivante)
  if(PAGE==='home'){ if($('main > .ca-toc')) return;
    const front=$('main > .wrap:not(.ap-une)'); const toc=document.createElement('div'); toc.className='wrap ca-toc';
    toc.innerHTML=`<div class="ca-toc-h"><span class="lbl" data-pl="toc"></span></div><div class="ca-toc-g">${PAGES.order.filter(id=>id!=='home').map(id=>
      `<a class="ca-card" data-pg="${id}" href="#${id}"><span class="pg">${PG_INFO[id][0]}</span><span class="k" data-tk="${PG_INFO[id][1]}"></span><b data-tk="${PG_INFO[id][2]}"></b><span class="d" data-tk="${PG_INFO[id][3]}"></span><span class="go"><span data-pl="read"></span> <i>→</i></span>${WC.includes(id)?`<img class="wc" src="${ROOT}photos/wa-beijing26.svg" alt="World Aquatics Swimming Championships (25m) Beijing 26" width="402" height="342" loading="lazy" decoding="async">`:`<img class="wc ml" src="${ROOT}photos/mellouli-legend.svg" alt="" width="1168" height="880" loading="lazy" decoding="async">`}</a>`).join('')}</div>`;
    front.parentNode.insertBefore(toc,front.nextSibling);
  } else {
    const sec=document.getElementById(PAGE); const ord=PAGES.order, i=ord.indexOf(PAGE);
    const lnk=(id,dir)=>!id?'<span></span>':`<a class="ca-pg ${dir}" data-pg="${id}" href="#${id}"><small data-pl="${dir}"></small>${id==='home'?'<b data-pl="home"></b>':`<b data-tk="${PG_INFO[id][1]}"></b>`}</a>`;
    if(sec&&!sec.querySelector('.ca-pager')){const p=document.createElement('nav'); p.className='ca-pager'; p.setAttribute('aria-label','Pages'); p.innerHTML=lnk(ord[i-1],'prev')+lnk(ord[i+1],'next'); sec.querySelector('.wrap').appendChild(p);}
  }
}
function fixLinks(){
  if(!MULTI) return;
  $$('[data-pg]').forEach(a=>{const u=pageURL(a.dataset.pg); if(u) a.setAttribute('href',u);});
  $$('[data-pl]').forEach(e=>e.textContent=pl(e.dataset.pl));
  $$('[data-tk]').forEach(e=>{e.textContent=plain(tk(e.dataset.tk));});
}

/* ---------- visitor counter + map (worker tlna-stats, country level, no cookies) ---------- */
const STATS_API='https://tlna-stats.ousmellouli.workers.dev';
const LIVE_HOST=/(^|\.)(sibeha|toutelanatationarabe)\.com$/.test(location.hostname);
const VS={fr:{visitors:'visiteurs',visitor:'visiteur',views:'pages vues',countries:'pays',map:'Voir la carte',title:'D’où viennent nos lecteurs',
    eyebrow:'Les visiteurs',today:'aujourd’hui',since:d=>`Depuis le ${d}`,top:'Pays les plus représentés',none:'Aucune visite enregistrée pour l’instant.',
    note:'Comptage anonyme par pays, sans cookie. Un visiteur = un navigateur.',other:'Autres / inconnu',demo:'Aperçu avec des chiffres fictifs'},
  ar:{visitors:'زائر',visitor:'زائر',views:'صفحة مشاهَدة',countries:'دولة',map:'خريطة الزوار',title:'من أين يأتي قرّاؤنا',
    eyebrow:'الزوار',today:'اليوم',since:d=>`منذ ${d}`,top:'أكثر الدول زيارةً',none:'لا توجد زيارات مسجّلة بعد.',
    note:'إحصاء مجهول الهوية حسب الدولة، بدون ملفات تعريف الارتباط. الزائر = متصفح واحد.',other:'أخرى / غير معروف',demo:'معاينة بأرقام وهمية'}};
const vs=k=>VS[LANG==='ar'?'ar':'fr'][k];
/* number + noun with Arabic plural rules (1, 2, 3-10, 11+); French: singular for 0-1 */
const AR_PL={visitors:['زائر','زائران','زوار','زائراً'],countries:['دولة','دولتان','دول','دولة'],views:['صفحة مشاهَدة','صفحتان مشاهَدتان','صفحات مشاهَدة','صفحة مشاهَدة']};
const FR_SG={visitors:'visiteur',countries:'pays',views:'page vue'};
function vsn(k,n){ n=Number(n||0);
  if(LANG!=='ar') return n<=1?FR_SG[k]:vs(k);
  const f=AR_PL[k], m=n%100; return n===1?f[0]:n===2?f[1]:(m>=3&&m<=10)?f[2]:f[3]; }
const nf=n=>Number(n||0).toLocaleString(LANG==='ar'?'ar-u-nu-latn':'fr-FR');
let VDATA=null, VMAP=null;
const DEMO={visitors:12480,views:41230,today:{visitors:612,views:1904},since:'2026-11-26',demo:1,
  countries:[['TN',3920,13100],['DZ',1710,5200],['EG',1390,4300],['MA',1120,3500],['SA',820,2600],['FR',760,2700],['QA',410,1300],['AE',380,1200],['KW',300,900],['JO',260,800],['LB',230,700],['US',220,650],['CN',210,700],['IQ',180,520],['OM',150,430],['BH',120,380],['LY',110,300],['DE',95,260],['CA',90,240],['SY',85,230],['PS',80,220],['GB',75,210],['IT',60,170],['SD',40,110],['ES',35,90]]};
/* owner opt-out: open the site once with ?moi on each browser -> that browser is never counted again (?moi=0 undoes it) */
function ownerFlag(){
  let me=false; try{ me=localStorage.getItem('tlna_moi')==='1'; }catch(e){}
  const q=new URLSearchParams(location.search); if(!q.has('moi')) return me;
  me=q.get('moi')!=='0';
  try{ me?localStorage.setItem('tlna_moi','1'):localStorage.removeItem('tlna_moi'); }catch(e){}
  q.delete('moi'); history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:'')+location.hash);
  const t=document.createElement('div'); t.className='ca-moi';
  t.textContent=me?(LANG==='ar'?'✓ لن تُحتسب زياراتك من هذا المتصفح':'✓ Tes visites depuis ce navigateur ne sont plus comptées')
                  :(LANG==='ar'?'تُحتسب زياراتك من جديد':'Tes visites sont de nouveau comptées');
  t.style.cssText='position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:9999;background:#003254;color:#fff;padding:12px 18px;border-radius:10px;font:600 15px/1.35 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.25);max-width:calc(100vw - 32px);text-align:center';
  document.body.appendChild(t); setTimeout(()=>t.remove(),5000);
  return me;
}
function countVisit(){
  if(ownerFlag()||!LIVE_HOST) return;
  let n=0; try{ if(!localStorage.getItem('tlna_v')){ n=1; localStorage.setItem('tlna_v','1'); } }catch(e){}
  try{ fetch(STATS_API+'/hit',{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({n}),keepalive:true}).catch(()=>{}); }catch(e){}
}
async function loadVisits(){
  if(!LIVE_HOST){VDATA=DEMO; return;}
  try{ const r=await fetch(STATS_API+'/stats'); if(r.ok) VDATA=await r.json(); }catch(e){}
}
function buildVisits(){
  const f=$('footer .wrap'); if(!f||$('#ca-visits')) return;
  f.insertAdjacentHTML('beforeend',`<div id="ca-visits" class="ca-visits" hidden><span class="n"><b id="ca-vn">—</b> <span id="ca-vl"></span></span><span class="s" id="ca-vs"></span><button type="button" class="ca-vbtn" id="ca-vbtn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg><span></span></button></div>`);
  document.body.insertAdjacentHTML('beforeend',`<div id="ca-vmap" role="dialog" aria-modal="true" aria-labelledby="ca-vmap-t"><div class="sheet"><span class="lbl" id="ca-vmap-e"></span><h3 id="ca-vmap-t"></h3><p class="kpis" id="ca-vmap-k"></p><div class="map" id="ca-vmap-m"></div><div class="legend" id="ca-vmap-g"></div><h4 id="ca-vmap-h"></h4><ol id="ca-vmap-l"></ol><p class="note" id="ca-vmap-n"></p><button class="ca-btn close" id="ca-vmap-x"></button></div></div>`);
  $('#ca-vbtn').onclick=openVMap; $('#ca-vmap-x').onclick=closeVMap;
  $('#ca-vmap').addEventListener('click',e=>{if(e.target.id==='ca-vmap')closeVMap();});
  addEventListener('keydown',e=>{if(e.key==='Escape')closeVMap();});
}
function cname(cc){const n=VMAP&&VMAP.n[cc]; return cc==='XX'||!n?vs('other'):(LANG==='ar'?n[1]:n[0])||cc;}
function visitsLang(){
  const box=$('#ca-visits'); if(!box) return;
  if(!VDATA){box.hidden=true; return;} box.hidden=false;
  $('#ca-vn').textContent=nf(VDATA.visitors);
  $('#ca-vl').textContent=vsn('visitors',VDATA.visitors);
  const nc=VDATA.countries.filter(c=>c[0]!=='XX'&&c[1]>0).length;
  $('#ca-vs').textContent=`${nf(nc)} ${vsn('countries',nc)} · ${nf(VDATA.today.visitors)} ${vs('today')}`+(VDATA.demo?` · ${vs('demo')}`:'');
  $('#ca-vbtn span').textContent=vs('map');
  if($('#ca-vmap').classList.contains('on')) renderVMap();
}
const VCOL=['#DCE8F2','#B7CDE0','#7FA9CC','#3F7FB5','#00569C','#003254'];
function bucket(v,max){ if(!v) return -1; const r=Math.log(v+1)/Math.log(max+1); return Math.min(VCOL.length-1,Math.floor(r*VCOL.length)); }
function renderVMap(){
  const d=VDATA, AR=LANG==='ar';
  $('#ca-vmap-e').textContent=vs('eyebrow')+(d.demo?' · '+vs('demo'):'');
  $('#ca-vmap-t').textContent=vs('title');
  const nc=d.countries.filter(c=>c[0]!=='XX'&&c[1]>0).length;
  $('#ca-vmap-k').innerHTML=[[d.visitors,vsn('visitors',d.visitors)],[d.views,vsn('views',d.views)],[nc,vsn('countries',nc)],[d.today.visitors,vsn('visitors',d.today.visitors)+' '+vs('today')]].map(([n,l])=>`<span><b>${nf(n)}</b>${escH(l)}</span>`).join('');
  $('#ca-vmap-h').textContent=vs('top');
  $('#ca-vmap-n').textContent=vs('note')+' '+vs('since')(d.since.split('-').reverse().join('/'))+'.';
  $('#ca-vmap-x').textContent=l('close');
  if(!VMAP){$('#ca-vmap-m').innerHTML='<div class="ld"></div>'; return;}
  const by={}; d.countries.forEach(c=>by[c[0]]=c[1]);
  const max=Math.max(1,...d.countries.filter(c=>c[0]!=='XX').map(c=>c[1]));
  const [vx,vy,vw,vh]=VMAP.vb;
  const tip=cc=>`${cname(cc)} · ${nf(by[cc]||0)} ${vsn('visitors',by[cc]||0)}`;
  let s=`<svg viewBox="${vx} ${vy} ${vw} ${vh}" role="img" aria-label="${escH(vs('title'))}">`;
  for(const [cc,p] of Object.entries(VMAP.c)){const b=bucket(by[cc],max); s+=`<path d="${p}" fill="${b<0?'#ECEBE7':VCOL[b]}" stroke="#fff" stroke-width=".5"><title>${escH(tip(cc))}</title></path>`;}
  for(const [cc,[x,y]] of Object.entries(VMAP.p)){ if(!by[cc]) continue; const b=bucket(by[cc],max); s+=`<circle cx="${x}" cy="${y}" r="4" fill="${VCOL[b]}" stroke="#fff" stroke-width="1"><title>${escH(tip(cc))}</title></circle>`;}
  $('#ca-vmap-m').innerHTML=s+'</svg>';
  const lows=[]; VCOL.forEach((c,i)=>{const v=Math.max(1,Math.ceil(Math.pow(max+1,i/VCOL.length)-1-1e-9)); if(v<=max&&bucket(v,max)===i&&!lows.some(x=>x[1]===v)) lows.push([i,v]);});
  $('#ca-vmap-g').innerHTML=lows.map(([i,v],k)=>{const nx=lows[k+1]; const lab=nx?(nx[1]-1>v?`${nf(v)}–${nf(nx[1]-1)}`:nf(v)):(v<max?`${nf(v)}–${nf(max)}`:nf(v)); return `<span><i style="background:${VCOL[i]}"></i>${lab}</span>`;}).join('');
  const top=d.countries.filter(c=>c[1]>0).slice(0,12);
  $('#ca-vmap-l').innerHTML=top.length?top.map(c=>`<li><span class="c">${escH(cname(c[0]))}</span><span class="bar"><i style="width:${(100*c[1]/top[0][1]).toFixed(1)}%"></i></span><b>${nf(c[1])}</b></li>`).join(''):`<li class="none">${escH(vs('none'))}</li>`;
}
async function openVMap(){
  $('#ca-vmap').classList.add('on'); renderVMap(); $('#ca-vmap-x').focus();
  if(!VMAP){ try{ const r=await fetch(ROOT+'visitors-map.json'); VMAP=await r.json(); }catch(e){} renderVMap(); }
}
const closeVMap=()=>{const m=$('#ca-vmap'); if(m) m.classList.remove('on');};


/* ---------- après Pékin (6 Dec 2026): menu en rubriques, dossier Pékin 2026, bandeau, accueil ---------- */
const AP={fr:{tn:'Tunisie 25 m',news:'Actualités',bj:'Pékin 2026',hist:'Histoire',bilan:'Le bilan',dossier:'Dossier',dossier_t:'Pékin 2026 · le bilan',
    une:'À la une',une_t:'Pékin 2026 : la remise en question',une_d:'Zéro médaille, sept records régionaux, cinq finales. Une présence importante avec 53 nageurs de 20 pays : tout ce qu’il faut retenir des Mondiaux du Water Cube rangé dans ce dossier 👇',
    open:'Ouvrir le dossier',recs:'records arabes',fins:'finales',swims:'nageurs',nats:'nations',next:'Prochain rendez-vous',in:'dans',days:'jours',
    cal:'Tout le calendrier',latest:'Derniers articles',all:'Tous les articles',cdlbl:'dans',arch:'Archives · 1–6 décembre 2026',rapport:'★ Le rapport complet'},
  ar:{tn:'تونس 25م',news:'الأخبار',bj:'بكين 2026',hist:'التاريخ',bilan:'الحصيلة',dossier:'ملف',dossier_t:'بكين 2026 · الحصيلة',
    une:'في الواجهة',une_t:'بكين 2026: وقفة مراجعة',une_d:'صفر ميدالية، سبعة أرقام قياسية إقليمية، خمسة نهائيات. حضور مهم بـ53 سباحاً من 20 دولة: كل ما يجب تذكّره من بطولة العالم في المكعب المائي في هذا الملف 👇',
    open:'افتح الملف',recs:'أرقام عربية',fins:'نهائيات',swims:'سباحاً',nats:'دولة',next:'الموعد القادم',in:'بعد',days:'يوماً',
    cal:'الروزنامة كاملة',latest:'آخر المقالات',all:'كل المقالات',cdlbl:'بعد',arch:'أرشيف · 1–6 ديسمبر 2026',rapport:'★ التقرير الكامل'}};
const ap=k=>AP[LANG==='ar'?'ar':'fr'][k];
const BJ_IDS=['pekin','programme','medailles','nosres','engagements','classement'];
const BJ_FIG=[[7,'recs'],[5,'fins'],[53,'swims'],[20,'nats']]; // final figures, Beijing 1–6 Dec 2026
function apNext(){ if(typeof CAL==='undefined') return null; const today=new Date().toISOString().slice(0,10);
  return CAL.filter(e=>e.d1&&e.big&&e.ok&&e.d1>today).sort((a,b)=>a.d1<b.d1?-1:1)[0]||null; }
const apDays=s=>jMoins(s); // « J - N » partout (16 Dec 2026)

/* ---------- sommaire de l'accueil, après Pékin (14 Dec 2026) : par rubriques, comme le menu ---------- */
const TOC_T={fr:{lede:'Tout le site, rubrique par rubrique.',dos_k:'Le dossier',dos_t:'Pékin 2026',dos_d:'Mondiaux 25 m · Water Cube · 1–\u20606\u00a0décembre 2026',
    s_bilan:'Records, finales, primes : ce qu’il faut retenir',s_prog:'Les épreuves jour par jour, séries et finales',s_res:'Tous les résultats et les champions du monde',
    s_eng:'Les 53 nageurs engagés, épreuve par épreuve',s_rank:'Le classement mondial 2026 de nos nageurs',
    tn_k:'Championnats nationaux',tn_t:'Tunisie 25 m',tn_d:'Championnats toutes catégories · piscine olympique d’El Menzah, Tunis\n14–18 décembre 2026',tn_go:'Programme, résultats et records',tn_soon:'Coup d’envoi',tn_tom:'Coup d’envoi demain, 9 h',tn_live:'En cours · jour',tn_done:'Terminés · tous les résultats',tn_today:'aujourd’hui',g_now:'L’actualité',g_hist:'Histoire',g_ref:'Références',news_t:'Les récaps et analyses',news_d:'Dernier article :',cal_d:'Prochain rendez-vous :',cal_in:'dans',days:'jours'},
  ar:{lede:'كل الموقع، قسماً بقسم.',dos_k:'الملف',dos_t:'بكين 2026',dos_d:'بطولة العالم 25م · المكعب المائي · 1–6 ديسمبر 2026',
    s_bilan:'الأرقام القياسية والنهائيات والجوائز',s_prog:'السباقات يوماً بيوم',s_res:'كل النتائج وأبطال العالم',s_eng:'53 سباحاً مسجّلاً، سباقاً بسباق',s_rank:'الترتيب العالمي 2026 لسبّاحينا',
    tn_k:'البطولة الوطنية',tn_t:'تونس 25م',tn_d:'بطولة تونس لكل الأصناف · المسبح الأولمبي بالمنزه، تونس · 14–18 ديسمبر 2026',tn_go:'البرنامج والنتائج والأرقام',tn_soon:'الانطلاق بعد',tn_tom:'الانطلاق غداً، 9:00',tn_live:'جارية · اليوم',tn_done:'انتهت · كل النتائج',tn_today:'اليوم',g_now:'الأخبار',g_hist:'التاريخ',g_ref:'مراجع',news_t:'الملخصات والتحليلات',news_d:'آخر مقال:',cal_d:'الموعد القادم:',cal_in:'بعد',days:'يوماً'}};
const tt=k=>TOC_T[LANG==='ar'?'ar':'fr'][k];
/* home card for the Championnats de Tunisie 25 m (14–18 Dec 2026), data from TN25_DAYS (src/app.html) */
function tnCard(){
  if(typeof TN25_DAYS==='undefined') return '';
  const D=TN25_DAYS, L=LANG==='ar';
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Tunis'}).format(new Date());
  const di=D.findIndex(d=>d.d===today), d0=D[0].d, d1=D[D.length-1].d;
  const days=Math.round((Date.parse(d0)-Date.parse(today))/864e5);
  const st=today>d1?`<span data-tt="tn_done"></span>`:di>=0?`<span data-tt="tn_live"></span> ${di+1}/5`:days===1?`<span data-tt="tn_tom"></span>`:`<span data-tt="tn_soon"></span> · J\u00a0-\u00a0${days}`;
  const nInd=D.reduce((a,d)=>a+d.ev.filter(e=>e[0][0]!=='R').length,0), nEn=D.reduce((a,d)=>a+d.ev.reduce((b,e)=>b+e[2],0),0);
  const figs=[[5,L?'أيام':'jours'],[nInd,L?'سباقاً':'épreuves'],[TN25_CLUBS.length,L?'نادياً':'clubs'],[nEn,L?'تسجيلاً':'engagés']];
  const dn=i=>(L?TN25_T.ar:TN25_T.fr).day[i]+' '+(L?TN25_T.ar:TN25_T.fr).dd[i];
  const evs=d=>[...new Set(d.ev.filter(e=>e[0][0]!=='R').map(e=>tnEv(e[0]).replace(/ [HF]$/,'')))].join(' · ');
  return `<section class="tc-tn${today>d1?' done':''}"><a class="tc-tn-l" data-pg="tunisie25" href="#tunisie25"><img src="${ROOT}photos/ftn-logo-240.webp" alt="Fédération tunisienne de natation" width="240" height="240" loading="lazy">
      <span class="lbl" data-tt="tn_k"></span><b data-tt="tn_t"></b><small data-tt="tn_d"></small><span class="tc-tn-st">${st}</span>
      <span class="ap-figs">${figs.map(([n,k])=>`<span><b>${n}</b><small>${k}</small></span>`).join('')}</span><span class="tc-tn-go"><span data-tt="tn_go"></span> →</span></a>
    <ol class="tc-dos-r tc-tn-r">${D.map((d,i)=>`<li${i===di?' class="now"':''}><a data-pg="tunisie25" href="#tunisie25"><span class="n">${dn(i)}</span><span class="s">${evs(d)}</span><i>${i===di?`<em data-tt="tn_today"></em>`:'→'}</i></a></li>`).join('')}</ol></section>`;
}
// carte d'accueil du Championnat d'Algérie 25 m : même gabarit que la carte Tunisie (tnCard)
function azCard(){
  if(typeof AZ_DAYS==='undefined'||LANG==='ar') return '';
  const D=AZ_DAYS, S=azStats(), today=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Algiers'}).format(new Date());
  const di=D.findIndex(d=>d.d===today), over=today>D[D.length-1].d;
  const st=over?'Terminés · tous les résultats':di>=0?`En cours · jour ${di+1}/5`:'Coup d’envoi le 26 décembre';
  const day=d=>{const t=azDate(d).replace(/ décembre$/,' déc.'); return t[0].toUpperCase()+t.slice(1);};
  const evs=d=>[...new Set(d.ev.map(e=>e[0][0]==='R'?'relais':azEv(e[0]).replace(/ [HF]$/,'')))].join(' · ').replace(/(1500 m nage libre · 800 m|800 m nage libre · 1500 m) nage libre/,'800 et 1500 m');
  const figs=[[5,'jours'],[S.tot,'finales'],[S.rec.filter(r=>r[5]==='RA'||r[5]==='RN').length,'records'],[703,'nageurs']];
  return `<section class="tc-tn tc-dz${over?' done':''}"><a class="tc-tn-l" data-pg="algerie25" href="#algerie25"><img src="${ROOT}flags/dz.svg" alt="Algérie" width="240" height="240" loading="lazy">
      <span class="lbl">Championnats nationaux</span><b>Algérie 25 m</b><small>Championnat d’Algérie Open d’hiver · complexe Miloud-Hadefi, Oran<span class="tc-dt">26–30 décembre 2026</span></small><span class="tc-tn-st">${st}</span>
      <span class="ap-figs">${figs.map(([n,k])=>`<span><b>${n}</b><small>${k}</small></span>`).join('')}</span><span class="tc-tn-go"><span>Programme, résultats et records</span> →</span></a>
    <ol class="tc-dos-r tc-tn-r">${D.map((d,i)=>`<li${i===di?' class="now"':''}><a data-pg="algerie25" href="#algerie25"><span class="n">${day(d.d)}</span><span class="s">${evs(d)}</span><i>${i===di?'<em>aujourd’hui</em>':'→'}</i></a></li>`).join('')}</ol></section>`;
}
// carte d'accueil de l'analyse Tunisie – Algérie (même gabarit que tnCard / azCard)
function fxCard(){
  if(LANG==='ar') return '';
  const U=pageURL('tndz')||'#tndz', L=[['fx-duel','Le duel','44 épreuves, chrono contre chrono'],['fx-podium','Le podium commun','29 médailles contre 103'],['fx-podium','Les victoires tunisiennes','Bel Haj Brik, Ben Abbes, Douma, l’EST'],['fx-stars','Les têtes d’affiche','Ben Abbes – Syoud, Bel Haj Brik – Medjahed'],['fx-rec','Les records nationaux','17 pour la Tunisie, 19 pour l’Algérie']];
  const figs=[[4,'Tunisie'],[40,'Algérie'],[44,'épreuves'],['2,4 s','écart / 100 m']];
  return `<section class="tc-tn tc-fx"><a class="tc-tn-l" data-pg="tndz" href="${U}"><span class="tc-fx-fl"><img src="${ROOT}flags/tn.svg" alt="Tunisie" width="60" height="40" loading="lazy"><img src="${ROOT}flags/dz.svg" alt="Algérie" width="60" height="40" loading="lazy"></span>
      <span class="lbl">Analyse · championnats nationaux</span><b>Tunisie – Algérie</b><small>Le face-à-face des deux championnats en petit bassin · El Menzah et Oran<span class="tc-dt">Décembre 2026</span></small><span class="tc-tn-st">Au chrono : 4 – 40</span>
      <span class="ap-figs">${figs.map(([n,k])=>`<span><b>${n}</b><small>${k}</small></span>`).join('')}</span><span class="tc-tn-go"><span>Lire l’analyse</span> →</span></a>
    <ol class="tc-dos-r tc-tn-r">${L.map(([a,n,s])=>`<li><a href="${U}#${a}"><span class="n">${n}</span><span class="s">${s}</span><i>→</i></a></li>`).join('')}</ol></section>`;
}
function apToc(){
  const toc=$('.ca-toc'); if(!toc||toc.classList.contains('ap-toc')) return; toc.classList.add('ap-toc');
  const card=id=>`<a class="ca-card" data-pg="${id}" href="#${id}"><span class="k" data-tk="${PG_INFO[id][1]}"></span><b data-tk="${PG_INFO[id][2]}"></b><span class="d" data-tk="${PG_INFO[id][3]}"></span><span class="go"><span data-pl="read"></span> <i>→</i></span><img class="wc ml" src="${ROOT}photos/mellouli-legend.svg" alt="" width="1168" height="880" loading="lazy" decoding="async"></a>`;
  const subs=[['pekin','s_bilan','bilan'],['programme','s_prog'],['medailles','s_res'],['engagements','s_eng'],['classement','s_rank']];
  const dep=(typeof DEPECHES!=='undefined'?DEPECHES:[]).filter(d=>d.slug).slice(-1)[0];
  const nx=apNext();
  toc.innerHTML=`<div class="ca-toc-h"><span class="lbl" data-pl="toc"></span><p data-tt="lede"></p></div>
    <section class="tc-dos"><a class="tc-dos-l tc-dos-ill" data-pg="pekin" href="#pekin" style="background-image:linear-gradient(180deg,rgba(0,40,70,0) 45%,rgba(0,40,70,.5) 100%),linear-gradient(100deg,rgba(0,50,84,.94) 0%,rgba(0,50,84,.82) 42%,rgba(0,60,110,.45) 75%,rgba(0,60,110,.25) 100%),url(${ROOT}photos/dossier-pekin-dragon-1480.webp)"><img src="${ROOT}photos/wa-beijing26.svg" alt="World Aquatics Swimming Championships (25m) Beijing 26" width="402" height="342" loading="lazy">
        <span class="lbl" data-tt="dos_k"></span><b data-tt="dos_t"></b><small data-tt="dos_d"></small>
        <span class="ap-figs">${BJ_FIG.map(([n,k])=>`<span><b>${n}</b><small data-ap="${k}"></small></span>`).join('')}</span></a>
      <ol class="tc-dos-r">${subs.map(([id,s,lab])=>`<li><a data-pg="${id}" href="#${id}"><span class="n" ${lab?`data-ap="${lab}"`:`data-tk="${PG_INFO[id][1]}"`}></span><span class="s" data-tt="${s}"></span><i>→</i></a></li>`).join('')}</ol></section>
    <h3 class="tc-g" data-tt="g_now"></h3>${fxCard()}${azCard()}${tnCard()}
    <div class="tc-row tc-2">
      <a class="ca-card tc-news" data-pg="cote" href="#cote"><span class="k" data-ap="news"></span><b data-tt="news_t"></b>${dep?`<span class="d"><span data-tt="news_d"></span> ${dep.fr.t}</span>`:''}<span class="go"><span data-pl="read"></span> <i>→</i></span>${dep?`<img class="tc-ph" src="${ROOT}photos/${dep.img}" alt="" loading="lazy">`:''}</a>
      <a class="ca-card tc-cal" data-pg="calendrier" href="#calendrier"><span class="k" data-tk="nav_cal"></span><b data-tk="cal_title"></b>${nx?`<span class="d"><span data-tt="cal_d"></span> <span class="ap-nx-t"></span></span><span class="tc-cd"><b>${apDays(nx.d1)}</b> <small data-tt="days"></small></span>`:''}<span class="go"><span data-pl="read"></span> <i>→</i></span></a>
    </div>
    <h3 class="tc-g" data-tt="g_hist"></h3>
    <div class="tc-row tc-3">${['palmares','finales','legendes'].map(card).join('')}</div>
    <h3 class="tc-g" data-tt="g_ref"></h3>
    <div class="tc-row tc-3 tc-sm">${['records','sources','contact'].map(card).join('')}</div>`;
}
function apTocLang(){ $$('[data-tt]').forEach(e=>e.textContent=tt(e.dataset.tt)); }

function apresPekin(){
  if(!APRES) return;
  document.documentElement.classList.add('ca-apres');
  // 1. desktop menu in rubriques
  const nav=$('nav.sections');
  if(nav&&!nav.querySelector('.ca-grp')){
    const A=id=>nav.querySelector(`a[data-pg="${id}"]`);
    const grp=(key,ids)=>{const g=document.createElement('div'); g.className='ca-grp'; g.dataset.k=key;
      g.innerHTML=`<button type="button" aria-haspopup="true"><span data-ap="${key}"></span> ▾</button><div class="ca-ddm"></div>`;
      ids.forEach(id=>{const a=A(id); if(a) g.lastChild.appendChild(a);}); return g;};
    const order=[A('home'),A('cote'),A('algerie25'),grp('tn',['tunisie25','restn','rectn']),A('calendrier'),grp('bj',BJ_IDS),grp('hist',['palmares','finales','legendes']),A('records'),A('sources')].filter(Boolean);
    const rest=[...nav.querySelectorAll(':scope > a')].filter(a=>!order.includes(a));
    order.concat(rest).forEach(x=>nav.appendChild(x));
    const tnA=A('tunisie25'); if(tnA){tnA.dataset.i='nav_tn_dd';} const cote=A('cote'); if(cote){cote.dataset.i='nav_news';} const bj=A('pekin'); if(bj){bj.dataset.i='nav_bilan';}
    nav.addEventListener('click',e=>{const b=e.target.closest('.ca-grp > button'); if(!b) return; const g=b.parentNode, on=!g.classList.contains('open'); $$('.ca-grp.open',nav).forEach(x=>x.classList.toggle('open',false)); g.classList.toggle('open',on);});
    document.addEventListener('click',e=>{if(!e.target.closest('.ca-grp')) $$('.ca-grp.open').forEach(x=>x.classList.toggle('open',false));});
  }
  // 2. masthead: next event countdown instead of « Numéro spécial » + session clock
  const nx=apNext(), fl=$('.mast .flash');
  if(nx&&fl){ fl.classList.add('ap-flash'); fl.innerHTML=`<i class="cd-cap" data-ap-nx="1"></i><b class="ap-cd">${jLbl(nx.d1)}</b><span class="ap-cd-d"></span>`; }
  mastX(nx,fl);
  const sc=$('.mast .spec-col'); if(sc) sc.classList.add('ap-hide');
  const live=$('#ca-live'); if(live) live.classList.add('ap-hide');
  apPage();
}
function apPage(){ // blocs propres à la page affichée : bandeau Dossier Pékin, « À la une » de l'accueil
  if(!APRES) return; const nx=apNext();
  // 3. Pékin 2026 dossier strip on its pages
  if(BJ_IDS.includes(PAGE)){ const w=$(`#${PAGE} > .wrap`); if(w&&!w.querySelector('.ap-dos')){
    const d=document.createElement('div'); d.className='ap-dos';
    d.innerHTML=`<div class="ap-dos-h"><img src="${ROOT}photos/wa-beijing26.svg" alt="" width="60" height="51"><div><span class="lbl" data-ap="dossier"></span><b data-ap="dossier_t"></b><small data-ap="arch"></small></div>
      <div class="ap-figs">${BJ_FIG.map(([n,k])=>`<span><b>${n}</b><small data-ap="${k}"></small></span>`).join('')}</div></div>
      <nav class="ap-sub">${BJ_IDS.map(id=>`<a data-pg="${id}" href="#${id}" ${id==='pekin'?'data-ap="bilan"':`data-tk="${PG_INFO[id][1]}"`}${id===PAGE?' aria-current="true"':''}></a>`).join('')}<a data-pg="cote" href="#cote" data-ap="news"></a><a class="ap-rp" href="${pageURL('pekin')}#rapport" data-ap="rapport"></a></nav>`;
    const rh=w.querySelector('.runhead'); w.insertBefore(d,rh?rh.nextSibling:w.firstChild); }}
  // 4. home: « À la une »
  if(PAGE==='home'&&!$('.ap-une')){ const front=$('main > .wrap'); const u=document.createElement('div'); u.className='wrap ap-une';
    const deps=(typeof DEPECHES!=='undefined'?DEPECHES:[]).filter(d=>d.slug).slice(-3).reverse();
    u.innerHTML=`<a class="ap-hero ap-ink" data-pg="pekin" href="#pekin" style="background-image:url(${ROOT}photos/hero-pekin-lavis-1480.webp)"><div class="ap-hero-t"><span class="lbl" data-ap="une"></span><h2 data-ap="une_t"></h2><p data-ap="une_d"></p>
        <div class="ap-figs big">${BJ_FIG.map(([n,k])=>`<span><b>${n}</b><small data-ap="${k}"></small></span>`).join('')}</div><span class="ap-go"><span data-ap="open"></span> →</span></div>
        <img src="${ROOT}photos/wa-beijing26.svg" alt="" width="402" height="342"></a>
      <div class="ap-side">${nx?`<a class="ap-next" data-pg="calendrier" href="#calendrier"><span class="lbl" data-ap="next"></span><b class="ap-nx-t"></b><span class="ap-nx-d"></span><span class="ap-go"><span data-ap="cal"></span> →</span></a>`:''}
        <div class="ap-latest"><span class="lbl" data-ap="latest"></span>${deps.map(d=>`<a href="${pageURL('cote')}${d.slug}/"><img src="${ROOT}photos/${d.img}" alt="" loading="lazy"><span><small>${(d.when||'').split('|')[0]}</small><b>${d.fr.t}</b></span></a>`).join('')}
        <a class="ap-go" data-pg="cote" href="#cote"><span data-ap="all"></span> →</a></div></div>`;
    front.parentNode.insertBefore(u,front); }
  if(PAGE==='home') apToc();
  apLang();
}
/* ---------- bandeau, coin droit (14 Dec 2026) : FTN « LIVE » pendant les Championnats de Tunisie + carte compte à rebours Budapest 2027 ----------
   MX_V = variante de design (a « Duo », b « Billet », c « Tableau d'affichage »). Le bloc FTN se cache tout seul après le dernier jour (heure de Tunis). */
const MX_V='b'; // choix d'Ous le 14 Dec 2026 : « Billet » (les styles a et c restent dans site.css)
const MX_T={fr:{live:'Live',soon:'Bientôt',tn:'Championnats de Tunisie 25 m',tn_s:'Champ. de Tunisie 25 m',day:'Jour',d:'j',h:'h',m:'min',s:'s',
    D:'jours',H:'heures',M:'min',S:'sec',in:'Dans',wc:'Mondiaux grand bassin',ms:['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.']},
  ar:{live:'مباشر',soon:'قريباً',tn:'بطولة تونس 25 م',tn_s:'بطولة تونس 25 م',day:'اليوم',d:'ي',h:'س',m:'د',s:'ث',
    D:'يوماً',H:'ساعة',M:'دقيقة',S:'ثانية',in:'بعد',wc:'بطولة العالم 50 م',ms:['جانفي','فيفري','مارس','أفريل','ماي','جوان','جويلية','أوت','سبتمبر','أكتوبر','نوفمبر','ديسمبر']}};
const mxt=k=>MX_T[LANG==='ar'?'ar':'fr'][k];
function mxTN(){ // état des Championnats de Tunisie : null (fini), {soon}, {live, day}
  if(typeof TN25_DAYS==='undefined') return null;
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Tunis'}).format(new Date());
  const D=TN25_DAYS, d0=D[0].d, d1=D[D.length-1].d; if(today>d1) return null;
  const di=D.findIndex(d=>d.d===today); return {d0,d1,live:di>=0,day:di+1,n:D.length};
}
function mastX(nx,fl){
  const mast=$('.mast'); if(!mast||!fl) return; const w=mast.querySelector('.wrap');
  mast.classList.add('mx','mx-'+MX_V);
  // 1. FTN, coin droit
  let side=w.querySelector('.mx-side'); if(!side){ side=document.createElement('div'); side.className='mx-side'; w.insertBefore(side,fl); side.appendChild(fl); }
  const tn=mxTN(); let a=w.querySelector('.mx-tn');
  if(tn&&!a){ a=document.createElement('a'); a.className='mx-tn'+(tn.live?' on':''); a.dataset.pg='tunisie25'; a.href='#tunisie25';
    a.innerHTML=`<span class="mx-tn-logo"><img src="${ROOT}photos/ftn-logo-240.webp" alt="Fédération tunisienne de natation" width="240" height="240" decoding="async"></span>
      <span class="mx-tn-tx"><span class="mx-live"><i></i><b data-mx="${tn.live?'live':'soon'}"></b></span><b class="mx-tn-t" data-mx="tn"></b><small class="mx-tn-d"></small></span>`;
    side.insertBefore(a,fl); }
  // 2. Budapest 2027, tout à droite
  if(nx){ fl.className='flash ap-flash mx-bud'; fl.dataset.d1=nx.d1;
    fl.innerHTML=`<span class="mx-bud-logo"><img class="full" src="${ROOT}photos/wa-budapest27.webp" alt="World Aquatics Championships Budapest 27" width="295" height="360" decoding="async"><img class="mark" src="${ROOT}photos/wa-budapest27-mark.webp" alt="" width="228" height="200" decoding="async"></span>
      <span class="mx-bud-cd"><i class="cd-cap mx-cap"></i>
        <span class="mx-big"><b class="mx-j">${jLbl(nx.d1)}</b></span>
        <span class="mx-tiles">${['d','h','m','s'].map(u=>`<span class="mx-tile t-${u}"><b data-mx-u="${u}">00</b><small data-mx="${u.toUpperCase()}"></small></span>`).join('')}</span>
        <span class="mx-clock"><b data-mx-u="h">00</b>:<b data-mx-u="m">00</b>:<b data-mx-u="s">00</b></span>
        <span class="mx-dates"></span></span>`;
    mxTick(); if(!window._mxT) window._mxT=setInterval(mxTick,1000); }
  mxLang();
}
function mxTick(){
  const fl=$('.mx-bud'); if(!fl) return;
  // départ de la natation, minuit à Budapest (UTC+2 en juillet)
  let r=Math.max(0,Date.parse(fl.dataset.d1+'T00:00:00+02:00')-Date.now())/1000|0;
  const v={d:r/86400|0,h:(r%86400)/3600|0,m:(r%3600)/60|0,s:r%60};
  $$('[data-mx-u]',fl).forEach(e=>{const u=e.dataset.mxU; const x=u==='d'?String(v.d):String(v[u]).padStart(2,'0'); if(e.textContent!==x) e.textContent=x;});
}
function mxLang(){
  $$('[data-mx]').forEach(e=>e.textContent=mxt(e.dataset.mx));
  const tn=mxTN(), ms=mxt('ms');
  if(tn){ const [,m0,a]=tn.d0.split('-').map(Number), [,,b]=tn.d1.split('-').map(Number);
    $$('.mx-tn-d').forEach(e=>e.textContent=`${a}–${b} ${ms[m0-1]}${tn.live?` · ${mxt('day')} ${tn.day}/${tn.n}`:''}`); }
  const nx=apNext(); if(!nx) return; const L=LANG==='ar'?'ar':'fr', city=nx[L][1].split(',')[0].split('·')[0].trim();
  const [y,m,d]=nx.d1.split('-').map(Number), [,,d2]=nx.d2.split('-').map(Number);
  $$('.mx-cap').forEach(e=>e.textContent=`${city} ${y}`);
  $$('.mx-dates').forEach(e=>e.textContent=`${mxt('wc')} · ${d}–${d2} ${ms[m-1]} ${y}`);
}
function apLang(){
  if(!APRES) return;
  apTocLang();
  $$('[data-ap]').forEach(e=>e.textContent=ap(e.dataset.ap));
  if(typeof mxLang==='function') mxLang();
  const nx=apNext(); if(!nx) return; const L=LANG==='ar'?'ar':'fr';
  const ms=CAL_T[L].ms, [y,m,d]=nx.d1.split('-').map(Number), [,,d2]=nx.d2.split('-').map(Number);
  const city=nx[L][1].split(',')[0].split('·')[0].trim();
  $$('[data-ap-nx]').forEach(e=>e.textContent=`${city} ${y} ${ap('cdlbl')}`);
  $$('.ap-cd-d').forEach(e=>e.textContent=`${d}–${d2} ${ms[m-1]} ${y}`.toUpperCase());
  $$('.ap-nx-t').forEach(e=>e.textContent=nx[L][0]);
  $$('.ap-nx-d').forEach(e=>e.innerHTML=`${d}–${d2} ${ms[m-1]} ${y} · ${nx[L][1]} · <em>${jLbl(nx.d1)}</em>`);
}


/* ---------- « Le rapport complet Pékin 2026 » : inscription (6 Dec 2026, aperçu ; Worker « abonnés » pas encore en ligne) ---------- */
const SUB_API=''; // https://tlna-abonnes.<compte>.workers.dev une fois le Worker en ligne
const RP_READY=false; // passe à true quand le PDF et le Worker sont prêts
const RP_SOON={fr:{k:'En préparation · gratuit',tz:'Bientôt · Le rapport complet Pékin 2026, gratuit pour nos abonnés',tzb:'Être prévenu',go:'Me prévenir à sa sortie',ld:'Rapport en cours de rédaction',
    ok_t:'Vous êtes sur la liste',ok_d:e=>`Merci ! Le rapport sera envoyé à ${e} dès sa sortie.`},
  ar:{k:'قيد الإعداد · مجاناً',tz:'قريباً · التقرير الكامل لبكين 2026، مجاناً لمشتركينا',tzb:'أعلِمني',go:'أعلِمني عند صدوره',ld:'التقرير قيد التحرير',
    ok_t:'أنت على القائمة',ok_d:e=>`شكراً! سيصلك التقرير على ${e} فور صدوره.`}};
const RP={fr:{k:'Réservé aux abonnés · gratuit',t:'Le rapport complet Pékin 2026',
    d:'Une analyse que vous ne trouverez nulle part ailleurs, envoyée en PDF dans votre boîte mail :',
    b:['Chaque nageur arabe à la loupe : temps, progression, rang mondial','Ceux qui sont passés tout près d’une finale ou d’un record','Pékin 2026 face aux éditions précédentes','Les objectifs pour Budapest 2027 et Los Angeles 2028'],
    em:'Votre adresse e-mail',ct:'Votre pays (facultatif)',go:'Recevoir le rapport',
    cs:'J’accepte de recevoir le rapport et la lettre d’information de « La natation du monde arabe ». Je peux me désabonner à tout moment, en un clic.',
    tz:'Nouveau · Le rapport complet Pékin 2026, gratuit pour nos abonnés',tzb:'Le recevoir',pv:'Données personnelles',ok_t:'Vérifiez votre boîte mail',ok_d:e=>`Nous venons d’envoyer un lien de confirmation à ${e}. Cliquez dessus pour télécharger le rapport.`,
    err_em:'Adresse e-mail invalide.',err_ts:'Merci de valider la case anti-robot.',err_x:'Erreur, réessayez plus tard.',err_cs:'Merci de cocher la case de consentement.',
    pv_t:'Vos données personnelles',
    pv_p:['Nous enregistrons seulement votre adresse e-mail, votre pays si vous le donnez, ainsi que la date et le texte de votre consentement.','Elles servent uniquement à vous envoyer le rapport et notre lettre d’information. Elles ne sont jamais vendues ni partagées.','Elles sont conservées sur l’infrastructure Cloudflare du site et dans notre messagerie, tant que vous restez abonné. Chaque e-mail contient un lien de désinscription en un clic, qui efface vos données.','Pour toute question ou pour exercer vos droits (accès, rectification, suppression) : contact@sibeha.com.'],close:'Fermer'},
  ar:{k:'للمشتركين · مجاناً',t:'التقرير الكامل لبكين 2026',d:'تحليل لن تجده في مكان آخر، يصلك بصيغة PDF على بريدك:',
    b:['كل سبّاح عربي تحت المجهر: الأزمنة، التطور، الترتيب العالمي','من اقترب من النهائي أو من الرقم القياسي','بكين 2026 مقارنةً بالنسخ السابقة','الأهداف لبودابست 2027 ولوس أنجلوس 2028'],
    em:'بريدك الإلكتروني',ct:'بلدك (اختياري)',go:'استلم التقرير',cs:'أوافق على استلام التقرير والنشرة الإخبارية. يمكنني إلغاء الاشتراك في أي وقت بنقرة واحدة.',
    tz:'جديد · التقرير الكامل لبكين 2026، مجاناً لمشتركينا',tzb:'استلمه',pv:'البيانات الشخصية',ok_t:'تحقّق من بريدك',ok_d:e=>`أرسلنا رابط تأكيد إلى ${e}. اضغط عليه لتحميل التقرير.`,err_em:'بريد إلكتروني غير صالح.',err_ts:'يرجى تأكيد أنك لست روبوتاً.',err_x:'حدث خطأ، أعد المحاولة لاحقاً.',err_cs:'يرجى تأكيد الموافقة.',
    pv_t:'بياناتك الشخصية',pv_p:['نحفظ بريدك الإلكتروني وبلدك إن ذكرته، وتاريخ موافقتك ونصّها.','نستعملها فقط لإرسال التقرير والنشرة. لا تُباع ولا تُشارك أبداً.','يمكنك إلغاء الاشتراك بنقرة واحدة في كل رسالة، فتُحذف بياناتك.','للاستفسار: contact@sibeha.com'],close:'إغلاق'}};
/* Icône « Bientôt » du bandeau jaune (14 Dec 2026, aperçu) : a « Longueur » (nageur qui fait l'aller-retour dans un couloir),
   b « Vague » (ondes qui avancent), c « Rédaction » (page qui s'écrit). */
const RP_V='b'; // choix d'Ous le 14 Dec 2026 : « Vague » (les styles a et c restent dans site.css)
const RP_WAVE='M0 0q5-4 10 0t10 0t10 0t10 0t10 0t10 0';
const RP_ICO={a:'<i class="rp-lap"><b></b></i>',
  b:`<svg class="rp-wave" viewBox="0 0 40 20" aria-hidden="true"><path class="w1" transform="translate(0 7)" d="${RP_WAVE}"/><path class="w2" transform="translate(0 13)" d="${RP_WAVE}"/></svg>`,
  c:'<i class="rp-doc"><b></b><b></b><b></b></i>'};
const rp=k=>{const L=LANG==='ar'?'ar':'fr'; return (!RP_READY&&k in RP_SOON[L])?RP_SOON[L][k]:RP[L][k];};
function buildRapport(){
  if(!APRES) return;
  const rpURL=pageURL('pekin')+'#rapport';
  const tz=c=>`<a class="rp-tz ${c}" href="${rpURL}"><span class="rp-tz-k${RP_READY?'':' rp-ico rp-ico-'+RP_V}">${RP_READY?'PDF':RP_ICO[RP_V]}</span><span class="rp-tz-t"></span><span class="rp-tz-b"></span></a>`;
  if(PAGE==='home'){ const side=$('.ap-une .ap-side'); if(side&&!side.querySelector('.rp-tz')) side.insertAdjacentHTML('afterbegin',tz('home')); rapportLang(); return; }
  if(PAGE!=='pekin') return;
  const w=$('#pekin > .wrap'); if(!w||w.querySelector('.rp-box')) return;
  const box=document.createElement('section'); box.className='rp-box'; box.id='rapport';
  box.innerHTML=`<div class="rp-l"><span class="lbl rp-k"></span><h3 class="rp-t"></h3><p class="rp-d"></p><ul class="rp-b"></ul>${RP_READY?'':'<div class="rp-ld"><span class="rp-ld-t"></span><span class="rp-bar"><i></i></span></div>'}</div>
    <form class="rp-f" novalidate><label><span class="rp-em-l"></span><input type="email" name="email" autocomplete="email" required></label>
      <label><span class="rp-ct-l"></span><select name="country"><option value=""></option>${Object.keys(NATIONS).map(c=>`<option value="${c}">${NATIONS[c][0]}</option>`).join('')}<option value="OTH">Autre pays</option></select></label>
      <label class="rp-cs"><input type="checkbox" name="consent"><span></span></label>
      <div class="rp-ts"></div><p class="rp-err" role="alert"></p><button type="submit" class="rp-go"></button><button type="button" class="rp-pv"></button>
      <div class="rp-ok" hidden><b></b><p></p></div></form>
    <dialog class="rp-dlg"><h4></h4><div></div><button type="button"></button></dialog>`;
  const pager=w.querySelector('.ca-pager'); w.insertBefore(box,pager||null);
  const dos=w.querySelector('.ap-dos'); if(dos&&!w.querySelector('.rp-tz')){ dos.insertAdjacentHTML('afterend',tz('top')); w.querySelector('.rp-tz').addEventListener('click',e=>{e.preventDefault(); box.scrollIntoView({behavior:'smooth'}); setTimeout(()=>box.querySelector('input[type=email]').focus({preventScroll:true}),600);}); }
  const f=box.querySelector('form');
  f.addEventListener('submit',async e=>{e.preventDefault(); const err=box.querySelector('.rp-err'); err.textContent='';
    const em=f.email.value.trim(); if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)){err.textContent=rp('err_em'); return;}
    if(!f.consent.checked){err.textContent=rp('err_cs'); return;}
    const body={email:em,country:f.country.value,consent:rp('cs'),source:'rapport-pekin-2026',lang:LANG};
    const go=box.querySelector('.rp-go'); go.disabled=true;
    try{
      if(SUB_API){ const r=await fetch(SUB_API+'/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}); if(!r.ok) throw 0; }
      else { const token=window.turnstile&&rpTsId!==null?turnstile.getResponse(rpTsId):''; if(!token){ err.textContent=rp('err_ts'); go.disabled=false; return; }
        const co=f.country.value; const r=await fetch(CONTACT_API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({lang:LANG,type:'other',name:'',email:em,
          country:co?(NATIONS[co]?NATIONS[co][0]+' ('+co+')':co):'',subject:'Abonnement · rapport complet Pékin 2026',change:'Inscription au rapport complet Pékin 2026 et à la lettre d’information. Consentement coché : « '+rp('cs')+' »',source:'rapport-pekin-2026',page:location.href,token})});
        const j=await r.json().catch(()=>({})); if(!r.ok||!j.ok) throw 0; }
    }catch(x){ err.textContent=rp('err_x'); go.disabled=false; if(window.turnstile&&rpTsId!==null) turnstile.reset(rpTsId); return; }
    [...f.querySelectorAll('label,.rp-go,.rp-pv')].forEach(x=>x.hidden=true);
    const ok=box.querySelector('.rp-ok'); ok.hidden=false; ok.querySelector('b').textContent=rp('ok_t'); ok.querySelector('p').textContent=rp('ok_d')(em);});
  rpTS(); if(!window.turnstile) loadTS();
  box.querySelector('.rp-pv').onclick=()=>box.querySelector('.rp-dlg').showModal();
  box.querySelector('.rp-dlg button').onclick=()=>box.querySelector('.rp-dlg').close();
  rapportLang();
}
let rpTsId=null;
function rpTS(){ const el=$('.rp-ts'); if(!el||!window.turnstile||rpTsId!==null) return; rpTsId=turnstile.render(el,{sitekey:TS_KEY,language:LANG==='ar'?'ar':'fr',theme:'light',size:'flexible'}); }
function rapportLang(){
  $$('.rp-tz-t').forEach(e=>e.textContent=rp('tz')); $$('.rp-tz-b').forEach(e=>e.textContent=rp('tzb')+' →');
  const box=$('.rp-box'); if(!box) return;
  box.querySelector('.rp-k').textContent=rp('k'); const ld=box.querySelector('.rp-ld-t'); if(ld) ld.textContent=rp('ld'); box.querySelector('.rp-t').textContent=rp('t'); box.querySelector('.rp-d').textContent=rp('d');
  box.querySelector('.rp-b').innerHTML=rp('b').map(x=>`<li>${x}</li>`).join('');
  box.querySelector('.rp-em-l').textContent=rp('em'); box.querySelector('.rp-ct-l').textContent=rp('ct');
  box.querySelector('.rp-cs span').textContent=rp('cs'); box.querySelector('.rp-go').textContent=rp('go'); box.querySelector('.rp-pv').textContent=rp('pv');
  const d=box.querySelector('.rp-dlg'); d.querySelector('h4').textContent=rp('pv_t'); d.querySelector('div').innerHTML=rp('pv_p').map(p=>`<p>${p}</p>`).join(''); d.querySelector('button').textContent=rp('close');
}
/* ---------- « Installer l'app » (9 Dec 2026): PWA install, no App Store ----------
   Android/Chrome/Edge/Samsung: native prompt (beforeinstallprompt). iPhone/iPad: illustrated steps.
   Shown as a yellow strip on top of the phone tab bar (closable) + first entry of the « Plus » menu. */
const IL={fr:{t:"Installer l’app",s:"Gratuite · sans App Store",go:"Installer",x:"Masquer",done:"App installée",done_d:"Retrouvez Sibeha sur votre écran d’accueil.",
  h:"Installer l’app Sibeha",intro:"Gratuite, sans App Store ni Play Store : l’app s’ouvre en plein écran depuis votre écran d’accueil, comme une vraie application.",
  ios:[["Dans Safari, touchez le bouton Partager en bas de l’écran.","Si vous ne le voyez pas, touchez d’abord ••• à droite de la barre d’adresse."],
       ["Faites défiler et touchez « Sur l’écran d’accueil ».","Au besoin, touchez « Plus » pour afficher la suite de la liste."],
       ["Touchez « Ajouter » en haut à droite.","L’icône jaune Sibeha apparaît sur votre écran d’accueil."]],
  and:[["Touchez le menu ⋮ en haut à droite du navigateur.",""],["Touchez « Installer l’application » ou « Ajouter à l’écran d’accueil ».",""],["Confirmez avec « Installer ».","L’icône jaune Sibeha apparaît sur votre écran d’accueil."]],
  ok:"J’ai compris"},
 ar:{t:"ثبّت التطبيق",s:"مجاني · دون متجر التطبيقات",go:"تثبيت",x:"إخفاء",done:"تم تثبيت التطبيق",done_d:"ستجد التطبيق على شاشتك الرئيسية.",
  h:"ثبّت التطبيق",intro:"مجاني ودون متجر التطبيقات: يفتح التطبيق بملء الشاشة من شاشتك الرئيسية.",
  ios:[["في سفاري، المس زر المشاركة أسفل الشاشة.","إن لم تجده، المس ••• بجانب شريط العنوان أولاً."],["مرّر والمس «إضافة إلى الشاشة الرئيسية».",""],["المس «إضافة».",""]],
  and:[["المس القائمة ⋮ أعلى المتصفح.",""],["المس «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».",""],["أكّد بـ«تثبيت».",""]],ok:"فهمت"}};
const il=k=>IL[LANG==='ar'?'ar':'fr'][k];
const STANDALONE=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const IOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let deferredPrompt=null;
const IC_APP='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M12 7v7M9 11l3 3 3-3M10 18.5h4"/></svg>';
const IC_SHARE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M7 10H5v11h14V10h-2"/></svg>';
const IC_ADD='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
const IC_DOTS='<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>';
const IC_DL='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';
const IC_OK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
function instDismissed(){try{return +localStorage.getItem('ca-inst-x')>Date.now();}catch(e){return false;}}
function buildInstall(){
  if(STANDALONE) return;
  document.body.insertAdjacentHTML('beforeend',`<div id="ca-inst" role="dialog" aria-modal="true" aria-labelledby="ca-inst-h"><div class="sheet">
    <h3 id="ca-inst-h"></h3><p class="intro"></p><ol class="steps"></ol><button class="ca-btn close"></button></div></div>`);
  const tabs=$('#ca-tabs');
  if(tabs && !instDismissed()){
    tabs.insertAdjacentHTML('afterbegin',`<div id="ca-inst-strip"><button type="button" class="go">${IC_APP}<span class="tx"><b></b><small></small></span><span class="btn"></span></button><button type="button" class="x" aria-label="">×</button></div>`);
    document.documentElement.classList.add('ca-inst-on');
    $('#ca-inst-strip .go').onclick=installApp;
    $('#ca-inst-strip .x').onclick=()=>{try{localStorage.setItem('ca-inst-x',Date.now()+30*864e5);}catch(e){} $('#ca-inst-strip').remove(); document.documentElement.classList.remove('ca-inst-on');};
  }
  $('#ca-inst .close').onclick=closeInst;
  $('#ca-inst').addEventListener('click',e=>{if(e.target.id==='ca-inst')closeInst();});
  addEventListener('keydown',e=>{if(e.key==='Escape')closeInst();});
  const om=()=>{openMenu(); const list=$('#ca-menu .list'); if(list&&!list.querySelector('.ca-inst-item')){const b=document.createElement('button'); b.type='button'; b.className='ca-inst-item'; b.innerHTML=`${IC_APP}<span><b>${escI(il('t'))}</b><small>${escI(il('s'))}</small></span>`; b.onclick=()=>{closeMenu(); installApp();}; list.prepend(b);}};
  $('#ca-tab-plus').onclick=om; $('#ca-menu-btn').onclick=om;
  installLang();
}
const escI=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function installLang(){
  const st=$('#ca-inst-strip'); if(st){st.querySelector('b').textContent=il('t'); st.querySelector('small').textContent=il('s'); st.querySelector('.btn').textContent=il('go'); st.querySelector('.x').setAttribute('aria-label',il('x'));}
  const it=$('#ca-menu .ca-inst-item'); if(it) it.remove();
}
function fillSteps(kind){
  const icons=kind==='ios'?[IC_SHARE,IC_ADD,IC_OK]:[IC_DOTS,IC_DL,IC_OK];
  $('#ca-inst-h').textContent=il('h'); $('#ca-inst .intro').textContent=il('intro'); $('#ca-inst .close').textContent=il('ok');
  $('#ca-inst .steps').innerHTML=il(kind).map(([a,b],i)=>`<li><span class="n">${i+1}</span><span class="ic">${icons[i]}</span><span class="tx">${escI(a)}${b?`<small>${escI(b)}</small>`:''}</span></li>`).join('');
}
function closeInst(){const m=$('#ca-inst'); if(m) m.classList.remove('on');}
async function installApp(){
  if(deferredPrompt){const p=deferredPrompt; deferredPrompt=null; try{await p.prompt(); const r=await p.userChoice; if(r&&r.outcome==='accepted') return;}catch(e){} return;}
  fillSteps(IOS?'ios':'and'); $('#ca-inst').classList.add('on'); $('#ca-inst .close').focus();
}
addEventListener('beforeinstallprompt',e=>{e.preventDefault(); deferredPrompt=e;});
addEventListener('appinstalled',()=>{deferredPrompt=null; const s=$('#ca-inst-strip'); if(s) s.remove(); document.documentElement.classList.remove('ca-inst-on'); toast(il('done'),il('done_d'));});
if('serviceWorker' in navigator && isSecureContext && !/claude|claudeusercontent/.test(location.hostname)) addEventListener('load',()=>{navigator.serviceWorker.register(ROOT+'sw.js',{scope:ROOT}).catch(()=>{});});

/* ---------- boot ---------- */
if(MULTI && location.hash){const h=location.hash.slice(1); if(PAGES.order.includes(h) && h!==PAGE){location.replace(pageURL(h,pathLang())+location.search); return;}}
/* Colonnes publicitaires (sponsors) : passer PUB à true pour réserver deux colonnes de 160 px sur les grands écrans (≥ 1500 px). */
const PUB=false;
if(PUB){ document.documentElement.classList.add('ca-pub'); ['l','r'].forEach(x=>document.body.insertAdjacentHTML('beforeend',`<aside class="ca-pub-${x}" aria-label="Publicité"><span>Publicité</span></aside>`)); }
if(MULTI){ buildPages(); apresPekin(); buildRapport(); }
if(LANG!==pathLang()){LANG=pathLang(); renderAll();}
buildVisits(); buildInstall();
readURL();
setLang(LANG,false);
document.documentElement.classList.remove('ca-boot'); // anti-flash : le nouveau bandeau, le menu et l'accueil sont prêts
countVisit(); loadVisits().then(visitsLang);
/* ---------- changement de rubrique sans rechargement (20 Dec 2026) ----------
   Chaque page contient déjà toutes les rubriques : un clic sur une rubrique l'affiche tout de suite (même page, nouvelle adresse),
   au lieu de recharger 2 Mo. Le bandeau et le menu ne bougent pas. Clic du milieu, Ctrl/Cmd+clic, article ouvert, autre langue :
   navigation normale. Retour / Suivant du navigateur gérés. Garde-fou : NOAJAX=true rétablit le rechargement classique. */
const NOAJAX=false;
function pageOf(href){ if(!MULTI) return null; let u; try{u=new URL(href,location.href);}catch(e){return null;}
  if(u.origin!==location.origin) return null; const L=LANG==='ar'?'ar':'fr', P=PAGES.url[L];
  for(const id of PAGES.order){ if(P[id]&&new URL(P[id],location.href).pathname===u.pathname) return id; } return null; }
function goPage(id,o){ o=o||{};
  if(id===PAGE&&o.push!==false){ if(o.hash){const t=document.getElementById(o.hash); if(t) t.scrollIntoView({block:'start'});} else scrollTo(0,0); return; }
  if(o.push!==false){ try{history.replaceState({...(history.state||{}),y:scrollY},'');}catch(e){} history.pushState({y:0},'',pageURL(id)+(o.hash?'#'+o.hash:'')); }
  $$('video').forEach(v=>{try{v.pause();}catch(e){}}); $$('.ca-grp.open').forEach(x=>x.classList.remove('open')); closeMenu&&closeMenu();
  PAGE=id; current=id!=='home'?id:null; document.documentElement.setAttribute('data-page',id);
  pgBuild(); apPage(); buildRapport();
  const fab=$('#ca-fab'); if(fab) fab.hidden=id==='contact';
  markNav(); setLang(LANG,false); // (setLang : titre de l'onglet + textes des blocs ajoutés)
  const y=o.y||0, t=o.hash&&document.getElementById(o.hash); if(t) t.scrollIntoView({block:'start'}); else scrollTo(0,y);
  // les graphiques et cartes de la rubrique avaient été dessinés quand elle était cachée : on les redessine à sa vraie largeur, juste après l'affichage
  requestAnimationFrame(()=>setTimeout(()=>{ for(const f of [window.fitRec, id==='medailles'&&window.mdMap]) if(typeof f==='function') try{f()}catch(e){}
    dispatchEvent(new Event('resize')); if(t) t.scrollIntoView({block:'start'}); else if(y) scrollTo(0,y); },0));
  countVisit();
}
if(MULTI&&!NOAJAX&&'scrollRestoration' in history) history.scrollRestoration='manual';
if(MULTI&&!NOAJAX&&history.pushState) document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey) return;
  const a=e.target.closest('a[href]'); if(!a||a.target&&a.target!=='_self'||a.hasAttribute('download')) return;
  if(/(^|\s)dp-lock(\s|$)/.test(document.documentElement.className)) return; // un article est ouvert : navigation normale
  const id=pageOf(a.href); if(!id) return;
  const h=new URL(a.href,location.href).hash.slice(1);
  if(id===PAGE&&h) return; // ancre dans la même page : comportement normal
  e.preventDefault(); goPage(id,{hash:h});
});
if(MULTI){markNav(); if(PAGE==='contact'){let i=null; try{i=JSON.parse(sessionStorage.getItem('ca-prefill')||'null'); sessionStorage.removeItem('ca-prefill');}catch(e){} if(i) prefill(i);}}
if(location.hash){const tg=document.getElementById(location.hash.slice(1));
  if(tg){const go=()=>tg.scrollIntoView({block:'start'}); go(); (document.fonts?document.fonts.ready:Promise.resolve()).then(()=>setTimeout(go,50)); addEventListener('load',()=>setTimeout(go,50),{once:true});}}
})();
