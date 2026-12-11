'use strict';
const modules = [
 {id:'overview',label:'Overview',title:'Digital overview',description:'Enter a public website URL to capture a screenshot.'},
 {id:'visual',label:'Visual',title:'Visual intelligence',description:'Capture a website, preview its screenshot and download it as a PNG.'},
 {id:'seo',label:'SEO',title:'Search intelligence',description:'Technical SEO, search visibility and optimization opportunities.'},
 {id:'engineering',label:'Engineering',title:'Engineering quality',description:'Evaluate technical health, API quality and development practices.'},
 {id:'performance',label:'Performance',title:'Performance',description:'Assess speed, accessibility and reliability.'},
 {id:'growth',label:'Growth',title:'Growth intelligence',description:'Explore product improvements and competitor insights.'},
 {id:'reports',label:'Reports',title:'Reports',description:'Consolidate evidence, findings and recommendations.'}
];
const nav=document.querySelector('#modules');
const content=document.querySelector('#content');
const command = document.querySelector('#command');
const query = document.querySelector('#query');
const submit = command.querySelector('button[type="submit"]');
const feedback = document.querySelector('#feedback');
let active='overview';
let region='navigation';
let capture = null;

function renderCapture() {
 const view = document.querySelector('#live-capture').content.cloneNode(true);
 view.querySelector('.live-capture').setAttribute('aria-busy', String(capture.pending));
 view.querySelector('.capture-url').textContent = capture.url;
 const status = view.querySelector('.capture-status');
 status.hidden = !capture.detail;
 status.textContent = capture.detail;
 status.classList.toggle('capture-warning', capture.warning);
 if (capture.imageUrl) {
  const image = view.querySelector('.capture-image');
  image.src = capture.imageUrl;
  image.alt = `Screenshot of ${new URL(capture.url).hostname}`;
  image.hidden = false;
  const download = view.querySelector('.capture-download');
  download.href = capture.imageUrl;
  download.hidden = false;
 }
 content.replaceChildren(view);
}

function selectRegion(id){
 region=id;
 content.querySelectorAll('[data-region]').forEach(el=>{
  const selected=el.dataset.region===id;
  el.classList.toggle('selected',selected);
  el.setAttribute('aria-pressed',String(selected));
 });
}
function button(label,handler,cls){
 const el=document.createElement('button');el.type='button';el.textContent=label;
 if(cls)el.className=cls;
 el.addEventListener('click',handler);return el;
}
function render(){
 const mod=modules.find(m=>m.id===active);
 document.querySelector('#title').textContent=mod.title;
 document.querySelector('#description').textContent=mod.description;
 document.querySelector('#breadcrumb').textContent='WORKSPACE / '+mod.label.toUpperCase();
 nav.replaceChildren(...modules.map(m=>{
  const b=button(m.label,()=>navigate(m.id));if(m.id===active)b.setAttribute('aria-current','page');return b;
 }));
 content.replaceChildren();
 if(active==='visual'){
  if (capture) {
   renderCapture();
   return;
  }
  content.append(document.querySelector('#visual').content.cloneNode(true));
  content.querySelectorAll('[data-region]').forEach(el=>el.addEventListener('click',()=>selectRegion(el.dataset.region)));
  selectRegion(region);
 }else if(active==='overview'){
  const grid=document.createElement('div');grid.className='module-grid';
  modules.filter(m=>m.id!=='overview').forEach(m=>{
   const b=button(m.label,()=>navigate(m.id),'module-card');
   const p=document.createElement('p');p.textContent=m.description;b.append(p);grid.append(b);
  });content.append(grid);
 }else{
  const section=document.createElement('section');section.className='section';
  const h=document.createElement('h2');h.textContent='Module foundation';
  const p=document.createElement('p');p.className='muted';p.textContent='This module is reserved for future implementation. No live analysis is available in this prototype.';
  section.append(h,p);content.append(section);
 }
}
function navigate(id){if(!modules.some(m=>m.id===id))return;active=id;render();nav.querySelector('[aria-current="page"]')?.focus({preventScroll:true});}
query.addEventListener('input', () => query.removeAttribute('aria-invalid'));
command.addEventListener('submit', async event => {
 event.preventDefault();
 if (capture?.pending) return;

 let url;
 try {
  url = normalizeCaptureUrl(query.value);
 } catch (error) {
  feedback.textContent = error.message;
  query.setAttribute('aria-invalid', 'true');
  query.focus();
  return;
 }

 query.removeAttribute('aria-invalid');
 if (capture?.imageUrl) URL.revokeObjectURL(capture.imageUrl);
 capture = {url, pending: true, detail: 'Waiting for the screenshot…', warning: false};
 submit.disabled = true;
 submit.textContent = 'Capturing…';
 feedback.textContent = 'Capturing website…';
 active = 'visual';
 render();
 document.querySelector('.scroll-area').scrollTop = 0;

 try {
  const {blob, videoTimedOut} = await captureScreenshot(url);
  capture.imageUrl = URL.createObjectURL(blob);
  capture.warning = videoTimedOut;
  capture.detail = videoTimedOut ? 'A video frame did not load before the time limit.' : '';
  feedback.textContent = videoTimedOut ? `Screenshot ready. ${capture.detail}` : 'Screenshot ready.';
 } catch (error) {
  capture.detail = error.message;
  capture.warning = true;
  feedback.textContent = error.message;
 } finally {
  capture.pending = false;
  submit.disabled = false;
  submit.textContent = 'Capture';
  if (active === 'visual') renderCapture();
 }
});
render();

// Reserve space and scale the fade when the dock changes height (e.g. feedback).
const dock=document.querySelector('.dock');
const shell=document.querySelector('.app-shell');
function syncDockHeight(){
 shell.style.setProperty('--dock-height', Math.ceil(dock.getBoundingClientRect().height)+'px');
}
syncDockHeight();
if(typeof ResizeObserver==='function'){
 const dockObserver=new ResizeObserver(syncDockHeight);
 dockObserver.observe(dock);
}else{
 window.addEventListener('resize',syncDockHeight);
 command.addEventListener('submit',syncDockHeight);
}
