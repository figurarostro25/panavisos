import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const categories=[{id:'p',slug:'propiedades',name:'Propiedades'},{id:'m',slug:'autos',name:'Vehículos'},{id:'s',slug:'servicios',name:'Servicios'},{id:'e',slug:'empleos',name:'Empleos'}];
const listings=categories.flatMap((category,c)=>Array.from({length:3},(_,i)=>({id:category.id+i,slug:category.slug+'-prueba-'+i,category_id:category.id,category,title:category.name+' prueba '+i,description:'Anuncio de prueba',province:'Panama',district:'Panamá',price:100+c*10+i,operation:c===2?'Servicio':'Venta',status:'active',item_condition:'Nuevo',images:[],created_at:'2026-12-01T00:00:00Z'})));
const browser=await chromium.launch({headless:true});
try{for(const width of [320,390,1440]){
 const p=await browser.newPage({viewport:{width,height:844}});
 await p.route('**/api/catalog',r=>r.fulfill({json:{categories,listings,banners:[]}}));
 await p.goto('http://127.0.0.1:3000/');
 const nav=p.getByRole('navigation',{name:'Explorar anuncios'});
 await p.waitForFunction(()=>document.querySelectorAll('.listing-feed-grid .marketplace-card').length===12);
 assert.equal(await nav.getByRole('button').count(),4);
 assert.equal(await nav.getByRole('button',{name:'Todos',exact:true}).getAttribute('aria-pressed'),'true');
 assert.equal(await p.locator('.catalog-view-all').count(),0);
 const widths=await nav.getByRole('button').evaluateAll(els=>els.map(el=>({width:el.clientWidth,scroll:el.scrollWidth,height:el.clientHeight})));
 assert(widths[0].width<widths[1].width);
 assert(widths.every(w=>w.scroll<=w.width+2&&w.height>=44),JSON.stringify(widths));
 for(const [label,count,selector] of [['Propiedades',3,'.property-result-card'],['Marketplace',3,'.marketplace-card'],['Empleos y servicios',6,'.marketplace-card'],['Todos',12,'.marketplace-card']]){
  const button=nav.getByRole('button',{name:label,exact:true});
  await button.click();assert.equal(await button.getAttribute('aria-pressed'),'true');
  await p.waitForFunction(({selector,count})=>document.querySelectorAll('.listing-feed-grid '+selector).length===count,{selector,count});
  assert.equal(await nav.locator('[aria-pressed="true"]').count(),1);
 }
 await p.reload();
 await p.waitForFunction(()=>document.querySelectorAll('.listing-feed-grid .marketplace-card').length===12);
 assert.equal(await nav.getByRole('button',{name:'Todos',exact:true}).getAttribute('aria-pressed'),'true');
 console.log('PASS '+width+'px: default Todos, four options, categories filter and reset, layout');
 await p.goto('http://127.0.0.1:3000/?categoria=propiedades');
 await p.waitForFunction(()=>document.querySelectorAll('.listing-feed-grid .property-result-card').length===3);
 assert.equal(await nav.getByRole('button',{name:'Propiedades',exact:true}).getAttribute('aria-pressed'),'true');
 console.log('PASS '+width+'px: property deep link preserved');
 await p.close();
}}finally{await browser.close()}
