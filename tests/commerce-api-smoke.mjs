// Synthetic Supabase REST/Auth adapter backed by real, isolated in-memory PostgreSQL (PGlite).
// Never uses real credentials, a remote DB, or production records.
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
const db=new PGlite();
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const [seller,buyer,other,cat,l1,l2]=[1,2,3,4,5,6].map(id);
const category={id:cat,name:'Electrónica',slug:'electronica-y-audio',sort_order:1};
const users=[seller,buyer,other].map((id,i)=>({id,email:`prueba${i+1}@example.invalid`,user_metadata:{full_name:`Usuario de prueba ${i+1}`},app_metadata:{provider:'email'},aud:'authenticated',role:'authenticated',created_at:'2026-01-01T00:00:00.000Z'}));
const tokens=users.map(u=>Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url')+'.'+Buffer.from(JSON.stringify({sub:u.id,exp:Math.floor(Date.now()/1000)+3600,role:'authenticated'})).toString('base64url')+'.synthetic');
const profiles=users.map(u=>({id:u.id,full_name:u.user_metadata.full_name,status:'active',role:'user',phone:null,avatar_url:null,email:u.email}));
const listings=[l1,l2].map((id,i)=>({id,user_id:seller,category_id:cat,category,slug:`producto-prueba-${i+1}`,title:i?'Mouse inalámbrico de prueba':'Audífonos de prueba',operation:'Venta',price:i?15:45,status:'active',expires_at:null,created_at:'2026-01-01T00:00:00Z',province:'Panama',district:'Panama',description:'Producto ficticio para verificar el flujo de compra. No está a la venta.',images:[{id:String(i),url:'http://127.0.0.1:3320/brand/panavisos-logo.svg',position:0}],profile:profiles[0],advertiser_name:'Tienda de prueba',public_contact_consent:false}));
await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key);create table profiles(id uuid primary key,status text);create table categories(id uuid primary key,slug text);create table listings(id uuid primary key,user_id uuid,category_id uuid,slug text,title text,operation text,price numeric(12,2),status text,expires_at timestamptz);`);
for(const u of users){await db.query('insert into auth.users values($1)',[u.id]);await db.query("insert into profiles values($1,'active')",[u.id]);}
await db.query('insert into categories values($1,$2)',[cat,category.slug]);
for(const l of listings)await db.query('insert into listings values($1,$2,$3,$4,$5,$6,$7,$8,$9)',[l.id,l.user_id,l.category_id,l.slug,l.title,l.operation,l.price,l.status,l.expires_at]);
for(const path of ['upgrade-company-profiles.sql','upgrade-commerce.sql'])await db.exec(await readFile(new URL('../supabase/'+path,import.meta.url),'utf8'));
await db.query("insert into company_profiles(user_id,enabled,name,industry) values($1,true,'Tienda de prueba','Electrónica')",[seller]);
await db.query('select pa_save_inventory($1,$2,true,5,48)',[seller,l1]);await db.query('select pa_save_inventory($1,$2,true,3,24)',[seller,l2]);
const read=async req=>{let data='';for await(const chunk of req)data+=chunk;return data?JSON.parse(data):{};};
const filter=(rows,url)=>rows.filter(row=>{for(const key of ['id','user_id','slug','status','category_id','enabled','order_id']){const v=url.searchParams.get(key);if(!v)continue;if(v.startsWith('eq.')&&String(row[key])!==v.slice(3))return false;if(v.startsWith('neq.')&&String(row[key])===v.slice(4))return false;if(v.startsWith('in.(')&&!v.slice(4,-1).split(',').includes(String(row[key])))return false;}const or=url.searchParams.get('or')||'';if(or.includes('buyer_id.eq.')){const actor=or.match(/buyer_id\.eq\.([0-9a-f-]+)/)?.[1];if(row.buyer_id!==actor&&row.seller_id!==actor)return false;}return true;});
const rpcArgs={pa_public_stock:['p_listing'],pa_my_inventory:['p_actor'],pa_save_inventory:['p_actor','p_listing','p_enabled','p_stock','p_hours'],pa_create_order:['p_actor','p_request','p_items'],pa_order_action:['p_actor','p_order','p_action'],pa_send_order_message:['p_actor','p_order','p_body']};
const fake=createServer(async(req,res)=>{const url=new URL(req.url,'http://127.0.0.1');const table=url.pathname.split('/').at(-1);res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Headers','*');res.setHeader('Access-Control-Allow-Methods','*');res.setHeader('Content-Type','application/json');const send=(obj,status=200)=>{res.statusCode=status;res.end(JSON.stringify(obj));};if(req.method==='OPTIONS')return send({});try{
 const actor=users[tokens.indexOf((req.headers.authorization||'').replace(/^Bearer /i,''))];
 if(url.pathname==='/auth/v1/user')return actor?send(actor):send({msg:'Invalid synthetic token'},401);
 if(url.pathname==='/auth/v1/token'){const body=await read(req);const i=users.findIndex(u=>u.email===body.email);return i<0||body.password!=='demo-only-123'?send({msg:'Invalid synthetic login'},400):send({access_token:tokens[i],refresh_token:'synthetic-refresh-'+i,token_type:'bearer',expires_in:3600,user:users[i]});}
 if(url.pathname==='/auth/v1/logout')return send({});
 if(url.pathname.includes('/rpc/')&&rpcArgs[table]){const b=await read(req);const args=rpcArgs[table].map(k=>k==='p_items'?JSON.stringify(b[k]):b[k]);const r=await db.query(`select public.${table}(${args.map((_,i)=>'$'+(i+1)).join(',')}) as result`,args);return send(r.rows[0].result);}
 if(table==='company_profiles'&&req.method==='POST'){const b=await read(req);const r=await db.query(`insert into company_profiles(user_id,enabled,name,description,industry,location,logo_url,cover_url,website_url) values($1,$2,$3,$4,$5,$6,$7,$8,$9) on conflict(user_id) do update set enabled=excluded.enabled,name=excluded.name,description=excluded.description,industry=excluded.industry,location=excluded.location,logo_url=excluded.logo_url,cover_url=excluded.cover_url,website_url=excluded.website_url returning *`,[b.user_id,b.enabled,b.name,b.description,b.industry,b.location,b.logo_url,b.cover_url,b.website_url]);return send(r.rows[0]);}
 let rows=({listings,categories:[category],profiles,banners:[],admin_messages:[],app_settings:[]})[table]||[];
 if(['company_profiles','pa_orders','pa_order_messages'].includes(table)){rows=(await db.query(`select * from public.${table}`)).rows;if(table==='pa_orders')for(const row of rows)row.items=(await db.query('select * from pa_order_items where order_id=$1',[row.id])).rows;}
 rows=filter(rows,url).slice(0,Number(url.searchParams.get('limit')||100));if(req.method==='HEAD'){res.setHeader('Content-Range',`0-0/${rows.length}`);return res.end();}
 return send(req.headers.accept?.includes('vnd.pgrst.object')?rows[0]||null:rows);
 }catch(e){return send({message:e.message,code:e.code||'P0001'},400);}});
await new Promise(r=>fake.listen(3320,'127.0.0.1',r));
const site='http://127.0.0.1:3321';
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-p','3321','-H','127.0.0.1'],{env:{...process.env,SUPABASE_URL:'http://127.0.0.1:3320',SUPABASE_SERVICE_ROLE_KEY:'synthetic-do-not-use',PANAVISOS_COMMERCE_ENABLED:'1',NEXT_TELEMETRY_DISABLED:'1'},stdio:'inherit',windowsHide:true});
const request=async (path,who,body,method)=>{const r=await fetch(site+path,{method:method||(body?'POST':'GET'),headers:{...(who!=null?{Authorization:`Bearer ${tokens[who]}`}:{ }),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,data:await r.json()};};
try{
 let started=false;for(let i=0;i<80;i++){try{const r=await request('/api/commerce?availability=1');if(r.data.enabled){started=true;break;}}catch{}await new Promise(r=>setTimeout(r,250));}assert(started);
 assert.equal((await request('/api/account/company')).status,401);
 assert.equal((await request('/api/account/company',0)).data.company.name,'Tienda de prueba');
 const update=await request('/api/account/company',0,{enabled:true,name:'Tienda actualizada',user_id:buyer},'PUT');assert.equal(update.status,200);assert.equal(update.data.company.user_id,seller);
 assert.equal((await request('/api/account/company',1)).data.company,null);
 assert.equal((await request('/api/catalog')).data.listings[0].company.name,'Tienda actualizada');
 assert.equal((await request('/api/commerce?listing='+l1)).data.quote.available,5);
 assert.equal((await request('/api/commerce')).status,401);
 assert.equal((await request('/api/commerce',1,{action:'inventory',listing_id:l1,enabled:true,stock:100,reservation_hours:48})).status,409);
 const reserve={action:'reserve',request_id:id(20),items:[{listing_id:l1,quantity:2,unit_price:45},{listing_id:l2,quantity:1,unit_price:15}]};
 const placed=await request('/api/commerce',1,reserve);assert.equal(placed.status,200,JSON.stringify(placed));const order=placed.data.result;
 assert.equal((await request('/api/commerce',1,reserve)).data.result,order);
 assert.equal((await request('/api/commerce?listing='+l1)).data.quote.available,3);
 assert.equal((await request('/api/commerce?order='+order,2)).status,404);
 assert.equal((await request('/api/commerce',2,{action:'message',order_id:order,message:'Intruso'})).status,403);
 assert.equal((await request('/api/commerce',1,{action:'paid',order_id:order})).status,403);
 assert.equal((await request('/api/commerce',1,{action:'message',order_id:order,message:'Pago pendiente de coordinar'})).status,200);
 const vendor=await request('/api/commerce?order='+order,0);assert.equal(vendor.data.order.side,'seller');assert.equal(vendor.data.messages[0].mine,false);assert(!('buyer_id'in vendor.data.order));
 assert.equal((await request('/api/commerce',0,{action:'paid',order_id:order})).status,200);
 assert.equal((await request('/api/commerce?order='+order,1)).data.order.status,'paid');
 console.log('PASS integrated HTTP: company ownership, authenticated checkout, messages, unauthorized access, payment and stock.');
 if(process.env.PANAVISOS_SMOKE_SERVE==='1'){console.log('Synthetic local preview at '+site+' (no real data).');await new Promise(r=>process.once('SIGINT',r));}
}finally{server.kill();fake.close();await db.close();}
