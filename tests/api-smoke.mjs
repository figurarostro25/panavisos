// Integration smoke test using only synthetic data and local HTTP servers.
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";

const u1="00000000-0000-4000-8000-000000000001",u2="00000000-0000-4000-8000-000000000002";
const category={id:"00000000-0000-4000-8000-000000000010",name:"Electrónica",slug:"marketplace",sort_order:1};
const property={id:"00000000-0000-4000-8000-000000000020",name:"Bienes raíces",slug:"bienes-raices",sort_order:2};
const company={user_id:u1,name:"Tienda Prueba",enabled:true,description:"Catálogo de prueba",industry:"Electrónica",location:"Panamá",logo_url:null,cover_url:null,website_url:null};
const profile={id:u1,full_name:"Usuario de prueba",avatar_url:null,profession:"Comerciante",bio:"Datos ficticios",website_url:null,interests:null};
const make=(id,slug,title,user_id=u1,cat=category,status="active")=>({id,slug,title,user_id,category_id:cat.id,category:cat,status,operation:"Venta",price:45,description:"Producto sintético para comprobar navegación, sin publicación real.",province:"Panama",district:"Panama",created_at:"2026-12-31T00:00:00Z",expires_at:null,featured:false,images:[],profile:user_id===u1?profile:{id:u2,full_name:"Otro anunciante"},advertiser_name:"Vendedor de prueba",whatsapp:"",advertiser_phone:""});
const listings=[make("l1","producto-uno","Producto de prueba uno"),make("l2","producto-dos","Producto de prueba dos"),make("l3","producto-tres","Otro producto",u2),make("l4","propiedad-prueba","Propiedad de prueba",u2,property),make("l5","vendido-prueba","Producto cerrado",u1,category,"sold")];
function matches(row,query) {
  for(const key of ["id","user_id","slug","category_id","status","enabled"]){
    const value=query.get(key);if(!value)continue;
    const actual=String(row[key]);
    if(value.startsWith("eq.")&&actual!==value.slice(3))return false;
    if(value.startsWith("neq.")&&actual===value.slice(4))return false;
    if(value.startsWith("in.(")&&!value.slice(4,-1).split(",").includes(actual))return false;
  }
  return true;
}
const fake=createServer((req,res)=>{
  const url=new URL(req.url,"http://127.0.0.1");
  res.setHeader("Content-Type","application/json");
  const table=url.pathname.split("/").at(-1);
  const rows=({listings,categories:[category,property],profiles:[profile],company_profiles:[company],banners:[],app_settings:[]})[table]||[];
  const filtered=rows.filter(r=>matches(r,url.searchParams)).slice(0,Number(url.searchParams.get("limit")||100));
  res.end(JSON.stringify(req.headers.accept?.includes("vnd.pgrst.object") ? filtered[0]||null : filtered));
});
await new Promise(resolve=>fake.listen(0,"127.0.0.1",resolve));
const port=fake.address().port, sitePort=3317;
const site=`http://127.0.0.1:${sitePort}`;
const server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","-p",String(sitePort),"-H","127.0.0.1"],{env:{...process.env,SUPABASE_URL:`http://127.0.0.1:${port}`,SUPABASE_SERVICE_ROLE_KEY:"synthetic-test-key",NEXT_TELEMETRY_DISABLED:"1"},stdio:"inherit",windowsHide:true});
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const waitFor=async(fn,label)=>{for(let i=0;i<80;i++){try{const r=await fn();if(r)return r;}catch{}await sleep(250);}throw Error("Timeout: "+label);};

try {
  await waitFor(async()=> (await fetch(site+"/api/catalog")).ok,"site");
  const catalog=await fetch(site+"/api/catalog").then(r=>r.json());
  assert.equal(catalog.listings.length,4);assert.equal(catalog.listings[0].company.name,"Tienda Prueba");
  assert(!("whatsapp" in catalog.listings[0])); assert(!("advertiser_phone" in catalog.listings[0]));
  const privateContact=await fetch(site+"/api/listings/producto-uno/contact"); assert.equal(privateContact.status,401);
  const detail=await fetch(site+"/api/listings/producto-uno").then(r=>r.json());
  assert.equal(detail.sellerListings[0].slug,"producto-dos");
  assert(detail.relatedListings.some(x=>x.slug==="producto-tres"));
  const unauthorized=await fetch(site+"/api/account/company"); assert.equal(unauthorized.status,401);
  console.log("PASS API: catálogo, recomendaciones, acceso no autorizado.");
  if (process.env.PANAVISOS_SMOKE_SERVE === "1") {
    console.log("Synthetic preview running at " + site);
    await new Promise(resolve=>process.once("SIGINT",resolve));
  }
}finally{server.kill();fake.close();}

