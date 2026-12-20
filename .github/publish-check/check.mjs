import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const styles=await Promise.all(['styles.css','seasonal.css','contact-links.css','catalog-refresh.css','panavisos-responsive.css'].map(f=>fs.readFile('app/'+f,'utf8')));
const fields=Array.from({length:12},(_,i)=>'<label class="field"><span>Campo '+i+'</span><input placeholder="Escribe" value="Prueba"></label>').join('');
const html='<html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div class="publish-shell"><header class="marketplace-topbar publish-topbar"><a>PanAvisos</a></header><main class="publish-workspace"><form class="publish-form"><div class="publish-head"><h1>Crear anuncio</h1></div><div class="step-pane">'+fields+'<label class="field"><span>Vigencia</span><input id="date" type="date"></label><label class="field"><span>Descripción</span><textarea id="description" rows="8"></textarea></label><label class="field"><span>Último campo</span><input id="last" value="Texto"></label></div><div class="publish-bottom-bar"><p class="publish-bottom-error">Revisa los campos</p><button type="button" class="secondary">Anterior</button><button id="next" type="button" class="primary" onclick="this.dataset.clicked=\'yes\'">Siguiente</button></div></form><section class="publish-preview"><div class="preview-shell"><div class="preview-media"></div><aside class="preview-info">Detalles</aside></div></section></main></div></body></html>';
const browser=await chromium.launch({headless:true});
try{for(const width of [390,1024,1440]){for(const theme of ['light','dark']){
 const page=await browser.newPage({viewport:{width,height:620}});
 await page.setContent(html);
 await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
 for(const content of styles)await page.addStyleTag({content});
 for(const id of ['date','description','last']){
  await page.locator('#'+id).scrollIntoViewIfNeeded();
  const boxes=await page.evaluate(id=>{const bar=document.querySelector('.publish-bottom-bar'),a=bar.getBoundingClientRect(),b=document.getElementById(id).getBoundingClientRect();return {barTop:a.top,fieldBottom:b.bottom,position:getComputedStyle(bar).position}},id);
  assert.equal(boxes.position,'static');assert(boxes.barTop>=boxes.fieldBottom-1,JSON.stringify(boxes));
 }
 await page.locator('#description').fill('Texto escrito sin botones encima');
 await page.locator('#next').click();
 assert.equal(await page.locator('#next').getAttribute('data-clicked'),'yes');
 assert.equal(await page.locator('#description').inputValue(),'Texto escrito sin botones encima');
 console.log('PASS '+width+' '+theme+' no superposition; description editable and Siguiente clickable');
 await page.close();
}}}finally{await browser.close()}
