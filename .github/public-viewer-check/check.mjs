import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const styles=await Promise.all(['styles.css','seasonal.css','contact-links.css','catalog-refresh.css','panavisos-responsive.css'].map(f=>fs.readFile('app/'+f,'utf8')));
const picture='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><rect width="600" height="600" fill="teal"/><circle cx="300" cy="300" r="230" fill="white"/></svg>');
const desc='Una descripción de un anuncio con bastante información sobre productos, servicios, contactos y condiciones. '.repeat(60);
const fixture=(many)=>`<!doctype html><html lang="es"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><header class="topbar public-listing-topbar"><a class="brand">PanAvisos</a><strong>Catálogo</strong></header><main class="public-detail-page"><section class="miniweb-layout"><div class="miniweb-gallery"><div class="miniweb-stage"><button class="listing-photo-open" type="button" aria-label="Fotografía completa"><img src="${picture}" width="1200" height="900" alt="Fotografía de prueba"></button><span class="gallery-photo-count">1 / ${many?10:1}</span></div>${many?'<div class="gallery-thumbs">'+Array.from({length:10},()=>'<button type="button"><img src="'+picture+'" alt=""></button>').join('')+'</div>':''}</div><aside class="miniweb-info"><h1>Tu sitio web 100% a canje y las primeras cinco solicitudes gratis</h1><p>USD 0</p><section class="seller-contact-card" id="seller-contact"><label class="field"><span>Nombre</span><input id="name" placeholder="Tu nombre"></label><label class="field"><span>Mensaje</span><textarea>Consulta</textarea></label><button type="button">Enviar</button></section><h2>Descripción</h2><p>${desc}</p><h2>Ubicación</h2><div class="seller-panel" id="seller-end">Información del vendedor</div></aside></section><section class="seller-more" id="related">Más anuncios del vendedor</section></main></body></html>`;
const browser=await chromium.launch({headless:true});
try{
for(const width of [390,1024,1440,1800])for(const theme of ['light','dark']){
 const page=await browser.newPage({viewport:{width,height:844}});
 await page.setContent(fixture(width===1024||width===390));
 await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
 for(const content of styles)await page.addStyleTag({content});
 const state=await page.evaluate(()=>{const lay=document.querySelector('.miniweb-layout'),gallery=document.querySelector('.miniweb-gallery'),stage=document.querySelector('.miniweb-stage'),info=document.querySelector('.miniweb-info'),img=stage.querySelector('img');const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom}};return {layout:rect(lay),gallery:rect(gallery),stage:rect(stage),info:rect(info),img:rect(img),display:getComputedStyle(lay).display,overflow:getComputedStyle(info).overflowY,fit:getComputedStyle(img).objectFit,scrollHeight:info.scrollHeight,clientHeight:info.clientHeight,docWidth:document.documentElement.scrollWidth,related:rect(document.querySelector('#related'))}});
 assert(state.docWidth<=width+1,'Page horizontal overflow at '+width);
 if(width>900){
  assert.equal(state.display,'grid');
  assert.equal(state.overflow,'auto');
  assert.equal(state.fit,'contain');
  assert(state.img.h>100&&state.stage.h>100,'Image must be visible');
  assert(state.layout.h<=844-110,'Viewer must fit available viewport');
  assert(Math.abs(state.gallery.h-state.info.h)<2,'Columns have same height');
  assert(state.scrollHeight>state.clientHeight+100,'Long info must be scrollable');
  assert(state.related.y>=state.layout.bottom-1,'Related ads remain below viewer');
  await page.locator('#name').fill('Nombre de prueba');
  await page.locator('.miniweb-info').evaluate(el=>el.scrollTop=el.scrollHeight);
  const after=await page.evaluate(()=>{const p=document.querySelector('.miniweb-stage').getBoundingClientRect();const i=document.querySelector('.miniweb-info');const bottom=document.querySelector('#seller-end').getBoundingClientRect().bottom;return {top:p.y,height:p.height,scroll:i.scrollTop,bottom,infoBottom:i.getBoundingClientRect().bottom}});
  assert(after.scroll>100,'Detail scrolled');
  assert(Math.abs(after.top-state.stage.y)<1&&Math.abs(after.height-state.stage.h)<1,'Photo moved or resized while reading');
  assert(after.bottom<=after.infoBottom+1,'Bottom details not reachable');
  await page.locator('.miniweb-info').evaluate(el=>el.scrollTop=0);
  assert.equal(await page.locator('#name').inputValue(),'Nombre de prueba');
 }else{
  assert.equal(state.display,'block');
  assert(Math.abs(state.stage.w-state.stage.h)<2,'Mobile photo remains square');
  assert(state.info.y>=state.stage.bottom-1,'Mobile info follows photo');
  assert.notEqual(state.overflow,'auto','Mobile must use page scrolling');
 }
 console.log('PASS '+width+'px '+theme+' public viewer');
 await page.close();
}
}finally{await browser.close()}
