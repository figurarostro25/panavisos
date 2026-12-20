import { chromium, webkit } from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';

const styles=await Promise.all(['styles.css','seasonal.css','contact-links.css','catalog-refresh.css','panavisos-responsive.css'].map(f=>fs.readFile('app/'+f,'utf8')));
const html=`<!doctype html><html lang="es"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body>
<header class="home-topbar marketplace-topbar"><form class="home-header-search"><label class="home-keyword"><input id="home-search" placeholder="¿Qué estás buscando?"></label><select class="catalog-location-select home-location" id="home-province"><option>Todo Panamá</option><option>Chiriquí</option></select></form></header>
<main class="market-home home-market-home"><div class="market-layout"><section class="market-results"><div class="listing-tools"><label class="catalog-sort"><select id="sort"><option>Recientes</option></select></label><select id="mobile-province" class="catalog-location-select mobile-location-toggle"><option>Todo Panamá</option></select></div><div class="catalog-quick-filters"><select id="quick-filter"><option>Oferta</option></select></div><section class="market-filters"><input type="number" id="filter-min" placeholder="Precio mínimo"><input id="filter-text" placeholder="Buscar"></section></section></div></main>
<div class="publish-shell"><main class="publish-workspace"><form class="publish-form" onsubmit="return false"><div class="publish-category-chooser"><div class="publish-category-search"><input id="publish-category-search" type="search" placeholder="Ej. apartamento"></div><label class="publish-category-direct"><select id="publish-category-select"><option>Servicios</option></select></label></div><label class="field"><span>Operación</span><select id="publish-operation"><option>Oferta</option><option>Venta</option></select></label><label class="field"><span>Título</span><input id="publish-title" required placeholder="Ej: Laptop Lenovo ThinkPad en buen estado"></label><label class="field"><span>Precio USD</span><input id="publish-price" type="number" min="0" value="399"></label><label class="field"><span>Vigencia de la oferta</span><input id="publish-expiry" type="date" value="2027-01-20"></label><label class="field"><span>Descripción</span><textarea id="publish-description" placeholder="Describe tu anuncio">Oferta de diseño web</textarea></label><label class="field"><span>WhatsApp</span><input id="publish-phone" value="60000000"></label><label class="field"><span>Provincia</span><select id="publish-province"><option>Panamá</option></select></label><label><input type="checkbox" checked> Acepto</label></form></main></div>
<section class="account-card"><label class="field"><span>Nombre</span><input id="account-name" placeholder="Tu nombre"></label><label class="field"><span>Correo</span><input id="account-mail" type="email" placeholder="correo@ejemplo.com"></label><label class="field"><span>Contraseña</span><input id="auth-password" type="password" value="example-test"></label><label class="field"><span>Descripción</span><textarea id="profile-bio" placeholder="Cuenta qué ofreces"></textarea></label></section>
<section class="request-shell"><form class="request-form"><input id="request-name" placeholder="Tu nombre"><input type="email" id="request-email"><textarea id="request-notes" placeholder="Condiciones"></textarea><select id="request-select"><option>Panamá</option></select><input type="radio" checked></form></section>
<section class="lead-form-card"><input id="lead-email" type="email" placeholder="correo@ejemplo.com"><input id="lead-phone" type="tel" placeholder="+507"><textarea id="lead-desc" placeholder="Cuéntanos"></textarea><select id="lead-timeline"><option>Este mes</option></select></section>
<section class="seller-contact-card"><input id="contact-email" type="email"><textarea id="contact-message" placeholder="Mensaje"></textarea></section>
<section class="feedback-panel"><input id="report-name" placeholder="Nombre"><textarea id="report-message" placeholder="Motivo"></textarea></section>
<section class="panel"><input id="admin-title" placeholder="Título"><input id="admin-email" type="email"><input id="admin-price" type="number"><textarea id="admin-desc" placeholder="Descripción"></textarea><select id="admin-status"><option>Activo</option></select></section>
</body></html>`;

function rgb(s){const m=s.match(/[0-9.]+/g);if(!m||m.length<3)throw new Error('Unrecognized color '+s);return m.slice(0,3).map(Number)}
function lum(s){return rgb(s).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)}
function ratio(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
const controls='input:not([type=checkbox],[type=radio],[type=file],[type=hidden]),textarea,select';
const failures=[];
const check=(ok,msg)=>{if(!ok)failures.push(msg)};
for(const [engine,kind] of [[chromium,'Chromium'],[webkit,'WebKit']]){
  const browser=await engine.launch({headless:true});
  try{
    for(const width of [390,1440]){
      for(const theme of ['light','dark']){
        // Also test against the opposite OS preference.
        const page=await browser.newPage({viewport:{width,height:844},colorScheme:theme==='light'?'dark':'light'});
        await page.setContent(html);
        await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
        for(const content of styles)await page.addStyleTag({content});
        await page.locator('#publish-title').fill('Sitio web de presencia');
        assert.equal(await page.locator('#publish-title').inputValue(),'Sitio web de presencia');
        const results=await page.locator(controls).evaluateAll(fields=>fields.map(el=>{
          const cs=getComputedStyle(el),ph=el.hasAttribute('placeholder')?getComputedStyle(el,'::placeholder'):null;
          return {id:el.id,fg:cs.color,fill:cs.webkitTextFillColor||cs.color,bg:cs.backgroundColor,caret:cs.caretColor,scheme:cs.colorScheme,ph:ph?.color,phFill:ph?.webkitTextFillColor||ph?.color,visible:el.getClientRects().length>0};
        }));
        for(const r of results.filter(r=>r.visible)){
          const context=kind+' '+width+' '+theme+' '+r.id+' '+JSON.stringify(r);
          check(ratio(r.fg,r.bg)>=4.5,'Text contrast '+context);
          check(ratio(r.fill,r.bg)>=4.5,'Text fill contrast '+context);
          check(ratio(r.caret,r.bg)>=4.5,'Caret contrast '+context);
          if(r.ph){check(ratio(r.ph,r.bg)>=4.5,'Placeholder contrast '+context);check(ratio(r.phFill,r.bg)>=4.5,'Placeholder fill '+context);}
        }
        const publish=results.filter(r=>r.id.startsWith('publish-'));
        for(const r of publish){assert(theme==='light'?lum(r.bg)>.9:lum(r.bg)<.1,'Mixed publishing field theme: '+JSON.stringify(r));}
        assert.equal(results.find(r=>r.id==='publish-title').scheme.includes(theme),true);
        console.log('CHECK '+kind+' '+width+'px '+theme+': '+results.filter(r=>r.visible).length+' visible controls, text/caret/placeholder contrast and entered title');
        // No theme yet: the form must still use a consistent light palette on dark OS.
        if(theme==='light'){
          await page.evaluate(()=>delete document.documentElement.dataset.theme);
          const cs=await page.locator('#publish-title').evaluate(el=>{const s=getComputedStyle(el);return [s.color,s.webkitTextFillColor,s.backgroundColor,s.colorScheme]});
          check(ratio(cs[1],cs[2])>=4.5&&cs[3].includes('light'),'Initial paint contrast');
        }
        await page.close();
      }
    }
  }finally{await browser.close()}
}

assert.equal(failures.length,0,failures.join('\n'));console.log('PASS ALL contrast checks');
