-- Independent PanAvisos commerce module. Additive only; no existing rows or grants changed.
-- Calls are server-only; the Next API authenticates the actor before passing a UUID.
begin;
create table if not exists public.pa_inventory (
  listing_id uuid primary key,
  seller_id uuid not null,
  enabled boolean not null default false,
  stock integer not null default 0 check (stock between 0 and 100000),
  reservation_hours integer not null default 48 check (reservation_hours between 1 and 168),
  updated_at timestamptz not null default now()
);
create table if not exists public.pa_orders (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null,
  seller_id uuid not null check (seller_id <> buyer_id),
  request_id uuid not null,
  request_items jsonb not null,
  status text not null default 'pending' check (status in ('pending','paid','cancelled')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  paid_at timestamptz,
  cancelled_at timestamptz,
  unique(buyer_id, request_id)
);
create table if not exists public.pa_order_items (
  order_id uuid not null references public.pa_orders(id) on delete restrict,
  listing_id uuid not null,
  title text not null,
  slug text not null,
  quantity integer not null check (quantity between 1 and 100),
  unit_price numeric(12,2) not null check (unit_price > 0),
  primary key(order_id,listing_id)
);
create table if not exists public.pa_order_messages (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.pa_orders(id) on delete restrict,
  sender_id uuid not null,
  body text not null check (char_length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists pa_inventory_seller_idx on public.pa_inventory(seller_id);
create index if not exists pa_orders_buyer_idx on public.pa_orders(buyer_id,created_at desc);
create index if not exists pa_orders_seller_idx on public.pa_orders(seller_id,created_at desc);
create index if not exists pa_orders_pending_idx on public.pa_orders(expires_at) where status='pending';
create index if not exists pa_items_listing_idx on public.pa_order_items(listing_id);
create index if not exists pa_order_messages_idx on public.pa_order_messages(order_id,created_at);
alter table public.pa_inventory enable row level security;
alter table public.pa_orders enable row level security;
alter table public.pa_order_items enable row level security;
alter table public.pa_order_messages enable row level security;
revoke all on public.pa_inventory,public.pa_orders,public.pa_order_items,public.pa_order_messages from public,anon,authenticated;
grant select,insert,update on public.pa_inventory,public.pa_orders,public.pa_order_items,public.pa_order_messages to service_role;

-- The physical-goods allowlist is deliberately conservative. Cars, pets, property,
-- services, employment, donations and ambiguous categories stay classifieds.
create or replace function public.pa_product_category(p_slug text) returns boolean
language sql immutable security invoker set search_path='' as $$
 select coalesce(p_slug = any(array['marketplace','antiguedades-coleccion','arte-manualidades','autopartes','bebes-y-ninos','bicicletas','bocinas-y-audifonos','bolsos-equipaje','celulares-y-accesorios','computadoras-y-tablets','deportes-aire-libre','electrodomesticos','electronica-y-audio','herramientas-y-construccion','hogar-y-muebles','instrumentos-musicales','jardineria','joyas-accesorios','juguetes-juegos','libros-peliculas-musica','moda-y-accesorios','ropa-calzado-hombre','ropa-calzado-mujer','venta-de-garaje','videojuegos']),false)
$$;

-- Expiry is evaluated from server time, even without a scheduled cleanup worker.
create or replace function public.pa_reserved(p_listing uuid, p_at timestamptz) returns bigint
language sql stable security invoker set search_path='' as $$
 select coalesce(sum(i.quantity),0) from public.pa_order_items i join public.pa_orders o on o.id=i.order_id
 where i.listing_id=p_listing and o.status='pending' and o.expires_at>p_at
$$;

create or replace function public.pa_public_stock(p_listing uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('listing_id',l.id,'seller_id',l.user_id,'slug',l.slug,'title',l.title,'price',l.price,
   'available',greatest(0,i.stock-public.pa_reserved(i.listing_id,statement_timestamp())), 'reservation_hours',i.reservation_hours)
 from public.pa_inventory i join public.listings l on l.id=i.listing_id and l.user_id=i.seller_id
 join public.categories c on c.id=l.category_id join public.profiles p on p.id=l.user_id
 where i.listing_id=p_listing and i.enabled and l.status='active' and l.operation='Venta' and l.price>0
 and (l.expires_at is null or l.expires_at>statement_timestamp()) and p.status='active' and public.pa_product_category(c.slug)
$$;

create or replace function public.pa_save_inventory(p_actor uuid,p_listing uuid,p_enabled boolean,p_stock integer,p_hours integer) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare v_inventory public.pa_inventory%rowtype; v_reserved bigint;
begin
 if p_actor is null or p_enabled is null or p_stock is null or p_hours is null or p_stock not between 0 and 100000 or p_hours not between 1 and 168 then raise exception 'invalid_inventory'; end if;
 if not exists(select 1 from public.listings l join public.categories c on c.id=l.category_id join public.profiles p on p.id=l.user_id
 where l.id=p_listing and l.user_id=p_actor and p.status='active' and l.operation='Venta' and l.price>0 and public.pa_product_category(c.slug)) then raise exception 'listing_not_eligible'; end if;
 insert into public.pa_inventory(listing_id,seller_id) values(p_listing,p_actor) on conflict(listing_id) do nothing;
 select * into v_inventory from public.pa_inventory where listing_id=p_listing for update;
 if v_inventory.seller_id<>p_actor then raise exception 'forbidden'; end if;
 v_reserved:=public.pa_reserved(p_listing,clock_timestamp());
 if p_stock<v_reserved then raise exception 'stock_below_reserved'; end if;
 update public.pa_inventory set enabled=p_enabled,stock=p_stock,reservation_hours=p_hours,updated_at=clock_timestamp() where listing_id=p_listing;
 return jsonb_build_object('listing_id',p_listing,'enabled',p_enabled,'stock',p_stock,'reserved',v_reserved,'available',p_stock-v_reserved,'reservation_hours',p_hours);
end $$;

create or replace function public.pa_my_inventory(p_actor uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('listing_id',i.listing_id,'enabled',i.enabled,'stock',i.stock,'reservation_hours',i.reservation_hours,'reserved',public.pa_reserved(i.listing_id,statement_timestamp()),'available',greatest(0,i.stock-public.pa_reserved(i.listing_id,statement_timestamp())))),'[]'::jsonb)
 from public.pa_inventory i where i.seller_id=p_actor
$$;

-- All reservations in one order are atomic; each cart group belongs to one seller.
-- Stock rows are locked in deterministic UUID order, including during payment.
create or replace function public.pa_create_order(p_actor uuid,p_request uuid,p_items jsonb) returns uuid
language plpgsql security invoker set search_path='' as $$
declare v_id uuid; v_seller uuid; v_hours integer:=168; v_count integer; v_requested integer; v_valid integer:=0; v_now timestamptz; v_row record; v_qty integer; v_price numeric;
begin
 if p_actor is null or p_request is null or jsonb_typeof(p_items) is distinct from 'array' then raise exception 'invalid_cart'; end if;
 if jsonb_array_length(p_items) not between 1 and 20 then raise exception 'invalid_cart'; end if;
 if not exists(select 1 from public.profiles where id=p_actor and status='active') then raise exception 'forbidden'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_actor::text,919));
 select id into v_id from public.pa_orders where buyer_id=p_actor and request_id=p_request;
 if found then
   if not exists(select 1 from public.pa_orders where id=v_id and request_items=p_items) then raise exception 'request_mismatch'; end if;
   return v_id;
 end if;
 if (select count(*) from public.pa_orders where buyer_id=p_actor and status='pending' and expires_at>clock_timestamp())>=5 then raise exception 'too_many_pending'; end if;
 if exists(select 1 from jsonb_array_elements(p_items) j where jsonb_typeof(j) is distinct from 'object' or jsonb_typeof(j->'quantity') is distinct from 'number' or (j->>'quantity') !~ '^[0-9]{1,3}$' or (j->>'quantity')::int not between 1 and 100 or (j->>'listing_id') is null or jsonb_typeof(j->'unit_price') is distinct from 'number' or (j->>'unit_price') !~ '^[0-9]{1,10}(\.[0-9]{1,2})?$') then raise exception 'invalid_cart'; end if;
 select count(distinct (j->>'listing_id')::uuid) into v_requested from jsonb_array_elements(p_items) j;
 if v_requested<>jsonb_array_length(p_items) then raise exception 'duplicate_item'; end if;
 perform i.listing_id from public.pa_inventory i where i.listing_id in(select (j->>'listing_id')::uuid from jsonb_array_elements(p_items) j) order by i.listing_id for update;
 get diagnostics v_count=row_count;
 if v_count<>v_requested then raise exception 'unavailable'; end if;
 perform l.id from public.listings l where l.id in(select (j->>'listing_id')::uuid from jsonb_array_elements(p_items) j) order by l.id for share;
 v_now:=clock_timestamp();
 for v_row in select i.*,l.user_id,l.status,l.operation,l.price,l.expires_at,c.slug category_slug,p.status profile_status
 from public.pa_inventory i join public.listings l on i.listing_id=l.id join public.categories c on c.id=l.category_id join public.profiles p on p.id=l.user_id
 where i.listing_id in(select (j->>'listing_id')::uuid from jsonb_array_elements(p_items) j) order by i.listing_id
 loop
   v_valid:=v_valid+1;
   if not v_row.enabled or v_row.user_id is distinct from v_row.seller_id or v_row.status<>'active' or v_row.operation<>'Venta' or v_row.price<=0 or v_row.profile_status<>'active' or not public.pa_product_category(v_row.category_slug) or (v_row.expires_at is not null and v_row.expires_at<=v_now) then raise exception 'unavailable'; end if;
   if v_row.seller_id=p_actor then raise exception 'own_listing'; end if;
   if v_seller is null then v_seller:=v_row.seller_id; elsif v_seller<>v_row.seller_id then raise exception 'mixed_sellers'; end if;
   select (j->>'quantity')::int,(j->>'unit_price')::numeric into v_qty,v_price from jsonb_array_elements(p_items) j where (j->>'listing_id')::uuid=v_row.listing_id;
   if v_row.price<>v_price then raise exception 'price_changed'; end if;
   if v_row.stock-public.pa_reserved(v_row.listing_id,v_now)<v_qty then raise exception 'insufficient_stock'; end if;
   v_hours:=least(v_hours,v_row.reservation_hours);
 end loop;
 if v_seller is null or v_valid<>v_requested then raise exception 'unavailable'; end if;
 insert into public.pa_orders(buyer_id,seller_id,request_id,request_items,expires_at) values(p_actor,v_seller,p_request,p_items,v_now+make_interval(hours=>v_hours)) returning id into v_id;
 insert into public.pa_order_items(order_id,listing_id,title,slug,quantity,unit_price)
 select v_id,l.id,l.title,l.slug,(j->>'quantity')::int,l.price from jsonb_array_elements(p_items) j join public.listings l on l.id=(j->>'listing_id')::uuid
 where l.user_id=v_seller and l.status='active' and l.operation='Venta' and l.price>0;
 get diagnostics v_count=row_count;
 if v_count<>v_requested then raise exception 'unavailable'; end if;
 return v_id;
end $$;

create or replace function public.pa_order_action(p_actor uuid,p_order uuid,p_action text) returns text
language plpgsql security invoker set search_path='' as $$
declare v_order public.pa_orders%rowtype; v_row record; v_now timestamptz;
begin
 select * into v_order from public.pa_orders where id=p_order for update;
 if not found or p_actor is null or p_actor not in(v_order.seller_id,v_order.buyer_id) then raise exception 'forbidden'; end if;
 if p_action='paid' and p_actor<>v_order.seller_id then raise exception 'forbidden'; end if;
 if p_action not in('paid','cancelled') or p_action is null then raise exception 'invalid_action'; end if;
 if v_order.status=p_action then return v_order.status; end if;
 if v_order.status<>'pending' then raise exception 'closed_order'; end if;
 if p_action='paid' then
   perform i.listing_id from public.pa_inventory i join public.pa_order_items x on x.listing_id=i.listing_id where x.order_id=p_order order by i.listing_id for update of i;
   v_now:=clock_timestamp();
   if v_order.expires_at<=v_now then raise exception 'expired_order'; end if;
   for v_row in select * from public.pa_order_items where order_id=p_order loop
     update public.pa_inventory set stock=stock-v_row.quantity,updated_at=v_now where listing_id=v_row.listing_id and seller_id=v_order.seller_id and stock>=v_row.quantity;
     if not found then raise exception 'insufficient_stock'; end if;
   end loop;
   update public.pa_orders set status='paid',paid_at=v_now where id=p_order;
 else
   if v_order.expires_at<=clock_timestamp() then raise exception 'expired_order'; end if;
   update public.pa_orders set status='cancelled',cancelled_at=clock_timestamp() where id=p_order;
 end if;
 return p_action;
end $$;

create or replace function public.pa_send_order_message(p_actor uuid,p_order uuid,p_body text) returns uuid
language plpgsql security invoker set search_path='' as $$
declare v_id uuid;
begin
 if p_actor is null or not exists(select 1 from public.pa_orders where id=p_order and p_actor in(buyer_id,seller_id)) then raise exception 'forbidden'; end if;
 if p_body is null or char_length(trim(p_body)) not between 1 and 1000 then raise exception 'invalid_message'; end if;
 if (select count(*) from public.pa_order_messages where order_id=p_order and sender_id=p_actor and created_at>clock_timestamp()-interval '1 minute')>=10 then raise exception 'too_many_messages'; end if;
 insert into public.pa_order_messages(order_id,sender_id,body) values(p_order,p_actor,trim(p_body)) returning id into v_id;
 return v_id;
end $$;

revoke execute on function public.pa_product_category(text), public.pa_reserved(uuid,timestamptz), public.pa_public_stock(uuid), public.pa_save_inventory(uuid,uuid,boolean,integer,integer), public.pa_my_inventory(uuid), public.pa_create_order(uuid,uuid,jsonb), public.pa_order_action(uuid,uuid,text), public.pa_send_order_message(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.pa_product_category(text), public.pa_reserved(uuid,timestamptz), public.pa_public_stock(uuid), public.pa_save_inventory(uuid,uuid,boolean,integer,integer), public.pa_my_inventory(uuid), public.pa_create_order(uuid,uuid,jsonb), public.pa_order_action(uuid,uuid,text), public.pa_send_order_message(uuid,uuid,text) to service_role;
commit;
