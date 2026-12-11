'use strict';
const modules = [
 {id:'overview',label:'Overview',title:'Digital overview',description:'One workspace to analyze, understand and improve digital products.'},
 {id:'visual',label:'Visual',title:'Visual intelligence',description:'Explore captured interfaces and evidence-linked annotations.'},
 {id:'seo',label:'SEO',title:'Search intelligence',description:'Technical SEO, search visibility and optimization opportunities.'},
 {id:'engineering',label:'Engineering',title:'Engineering quality',description:'Evaluate technical health, API quality and development practices.'},
 {id:'performance',label:'Performance',title:'Performance',description:'Assess speed, accessibility and reliability.'},
 {id:'growth',label:'Growth',title:'Growth intelligence',description:'Explore product improvements and competitor insights.'},
 {id:'reports',label:'Reports',title:'Reports',description:'Consolidate evidence, findings and recommendations.'}
];
const nav=document.querySelector('#modules');
const content=document.querySelector('#content');
let active='overview';
let region='navigation';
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
document.querySelector('#command').addEventListener('submit',event=>{
 event.preventDefault();
 const query=document.querySelector('#query').value.trim();
 document.querySelector('#feedback').textContent=query?'Prototype only: analysis engine is not connected. No request was sent.':'Enter a URL or analysis request.';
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
 document.querySelector('#command').addEventListener('submit',syncDockHeight);
}
