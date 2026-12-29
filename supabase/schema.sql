-- =====================================================================
--  FM STORE — banco de dados completo
--  Rode este arquivo inteiro, uma vez, em: Supabase > SQL Editor > Run
-- =====================================================================

-- ---------- Administradores ----------
create table admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null default 'equipe' check (role in ('dono','equipe')),
  created_at timestamptz not null default now()
);

create function is_admin() returns boolean
language sql stable security definer set search_path = public
as $$ select exists(select 1 from admins where user_id = auth.uid()) $$;

create function is_owner() returns boolean
language sql stable security definer set search_path = public
as $$ select exists(select 1 from admins where user_id = auth.uid() and role = 'dono') $$;

-- ---------- Catálogo ----------
create table categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  description text,
  image_url text,
  active boolean not null default true,
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table sizes (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) > 0),
  position int not null default 0
);

create table colors (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) > 0),
  hex text,
  position int not null default 0
);

-- Tamanhos e cores iniciais, para o dono já poder colocar estoque. Ele muda, apaga ou cria outros no painel.
insert into sizes(name, position) values ('P',1),('M',2),('G',3),('GG',4),('XG',5) on conflict do nothing;
insert into colors(name, hex, position) values ('Preto','#111111',1),('Branco','#ffffff',2) on conflict do nothing;

create table products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  sku text not null unique,
  description text,
  category_id uuid references categories(id) on delete set null,
  price numeric(10,2) not null check (price >= 0),
  promo_price numeric(10,2) check (promo_price is null or (promo_price >= 0 and promo_price < price)),
  active boolean not null default true,
  is_new boolean not null default false,
  new_position int not null default 0,
  pinned_best boolean not null default false,
  best_position int not null default 0,
  size_guide text,
  size_guide_image text,
  created_at timestamptz not null default now()
);
create index on products(category_id);

create table product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  url text not null,
  position int not null default 0
);
create index on product_images(product_id);

-- Variação = produto + tamanho + cor. É aqui que fica o estoque.
create table product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  size_id uuid not null references sizes(id) on delete restrict,
  color_id uuid not null references colors(id) on delete restrict,
  stock int not null default 0 check (stock >= 0),
  reserved int not null default 0 check (reserved >= 0),
  active boolean not null default true,
  unique (product_id, size_id, color_id)
);

create table stock_movements (
  id bigint generated always as identity primary key,
  variant_id uuid references product_variants(id) on delete set null,
  product_name text not null,
  variant_label text not null,
  kind text not null check (kind in ('entrada','saida','ajuste','venda','devolucao')),
  delta int not null,
  balance int not null,
  reason text not null,
  order_id uuid,
  created_by uuid,
  created_at timestamptz not null default now()
);

-- ---------- Clientes, pedidos, pagamentos, entregas ----------
create table customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null unique,
  email text,
  created_at timestamptz not null default now()
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity (start with 1001) unique,
  token uuid not null default gen_random_uuid(),
  customer_id uuid references customers(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  status text not null check (status in ('aguardando_confirmacao','aguardando_pagamento','pagamento_confirmado','em_preparacao','pronto','enviado','concluido','cancelado')),
  payment_method text not null check (payment_method in ('pix','na_entrega')),
  payment_status text not null default 'pendente' check (payment_status in ('pendente','confirmado','recusado','cancelado','reembolsado')),
  delivery_method text not null check (delivery_method in ('entrega','retirada')),
  subtotal numeric(10,2) not null,
  discount numeric(10,2) not null default 0,
  shipping numeric(10,2) not null default 0,
  total numeric(10,2) not null,
  stock_state text not null default 'nenhum' check (stock_state in ('nenhum','reservado','baixado')),
  created_at timestamptz not null default now()
);
create index on orders(created_at);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  variant_id uuid references product_variants(id) on delete set null,
  product_name text not null,
  sku text not null,
  category_name text,
  size_name text not null,
  color_name text not null,
  image_url text,
  quantity int not null check (quantity > 0),
  original_price numeric(10,2) not null,
  unit_price numeric(10,2) not null
);
create index on order_items(order_id);

create table payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references orders(id) on delete cascade,
  method text not null,
  provider text not null default 'manual',
  provider_ref text,
  status text not null default 'pendente',
  amount numeric(10,2) not null,
  updated_at timestamptz not null default now()
);

create table deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references orders(id) on delete cascade,
  method text not null,
  zone_name text,
  estimate text,
  cep text, state text, city text, district text, street text, house_number text, complement text,
  pickup_address text,
  fee numeric(10,2) not null default 0
);

create table order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references orders(id) on delete cascade,
  kind text not null,
  description text not null,
  created_by uuid,
  created_at timestamptz not null default now()
);

create table order_notes (
  id bigint generated always as identity primary key,
  order_id uuid not null references orders(id) on delete cascade,
  note text not null check (length(trim(note)) > 0),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

create table delivery_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  match_type text not null check (match_type in ('cep','cidade','estado','todos')),
  match_value text not null default '',
  fee numeric(10,2) not null check (fee >= 0),
  free_over numeric(10,2) check (free_over is null or free_over >= 0),
  estimate text,
  active boolean not null default true,
  position int not null default 0
);

-- ---------- Avaliações ----------
create table reviews (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (length(trim(customer_name)) > 0),
  body text not null check (length(trim(body)) > 0),
  rating int not null check (rating between 1 and 5),
  review_date date not null default current_date,
  photo_url text,
  product_id uuid references products(id) on delete set null,
  order_number bigint references orders(number) on delete set null,
  verified boolean generated always as (order_number is not null) stored,
  published boolean not null default false,
  position int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- Configurações e página inicial ----------
create table store_settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null
);

insert into store_settings(data) values ('{
  "name": "FM Store",
  "logo_url": "",
  "whatsapp": "5532991373856",
  "whatsapp_message": "Oi! Vim pelo site da FM Store.",
  "email": "",
  "address": "",
  "hours": "",
  "instagram": "", "facebook": "", "tiktok": "",
  "about": "", "exchange_policy": "", "terms": "", "privacy": "",
  "background": {"style": "escuro", "image_url": "", "image_dim": 80},
  "low_stock": 3,
  "reserve_on_order": true,
  "payments": {
    "pix":        {"enabled": true,  "provider": "manual", "pix_key": "", "pix_name": "", "pix_city": ""},
    "na_entrega": {"enabled": true}
  },
  "delivery": {"entrega": true, "retirada": true, "pickup_address": "", "pickup_estimate": ""}
}');

create table home_sections (
  key text primary key,
  enabled boolean not null default true,
  position int not null,
  title text not null default '',
  subtitle text not null default '',
  config jsonb not null default '{}'
);

insert into home_sections(key, position, title, subtitle, config) values
  ('destaques',     1, 'Produtos em destaque', '', '{}'),
  ('categorias',    2, 'Categorias', '', '{}'),
  ('novidades',     3, 'Novidades', '', '{"limit": 8}'),
  ('mais_vendidos', 4, 'Mais vendidos', '', '{"limit": 8, "auto": true}'),
  ('campanha',      5, '', '', '{"image_url": "", "button_label": "Ver produtos", "button_link": "/produtos"}'),
  ('avaliacoes',    6, 'O que falam da FM Store', '', '{}'),
  ('contato',       7, 'Fala com a FM Store', 'Dúvida de tamanho, cor ou pedido? Chama no WhatsApp.', '{"button_label": "Chamar no WhatsApp"}');

create table featured_items (
  product_id uuid primary key references products(id) on delete cascade,
  position int not null default 0,
  image_url text
);

-- ---------- Regras de pedido e estoque ----------
create function _variant_label(v product_variants) returns text
language sql stable set search_path = public
as $$ select (select name from sizes where id = v.size_id) || ' / ' || (select name from colors where id = v.color_id) $$;

-- Leva o estoque de um pedido ao estado desejado: nenhum, reservado ou baixado.
create function _set_order_stock(p_order uuid, p_target text) returns void
language plpgsql security definer set search_path = public
as $$
declare o orders; it record; v product_variants; num bigint;
begin
  select * into o from orders where id = p_order for update;
  if o.stock_state = p_target then return; end if;
  num := o.number;
  for it in
    select variant_id, sum(quantity)::int q, min(product_name) pname
    from order_items where order_id = p_order group by variant_id order by variant_id
  loop
    select * into v from product_variants where id = it.variant_id for update;
    if not found then
      if p_target <> 'nenhum' then raise exception 'A variação de "%" não existe mais.', it.pname; end if;
      continue;
    end if;
    -- desfaz o estado atual
    if o.stock_state = 'reservado' then
      v.reserved := greatest(v.reserved - it.q, 0);
    elsif o.stock_state = 'baixado' then
      v.stock := v.stock + it.q;
    end if;
    -- aplica o novo
    if p_target <> 'nenhum' and v.stock - v.reserved < it.q then
      raise exception 'Estoque insuficiente de "%" (%). Disponível: %.', it.pname, _variant_label(v), greatest(v.stock - v.reserved, 0);
    end if;
    if p_target = 'reservado' then v.reserved := v.reserved + it.q;
    elsif p_target = 'baixado' then v.stock := v.stock - it.q;
    end if;
    update product_variants set stock = v.stock, reserved = v.reserved where id = v.id;
    if p_target = 'baixado' then
      insert into stock_movements(variant_id, product_name, variant_label, kind, delta, balance, reason, order_id, created_by)
      values (v.id, it.pname, _variant_label(v), 'venda', -it.q, v.stock, 'Pedido #' || num, p_order, auth.uid());
    elsif o.stock_state = 'baixado' then
      insert into stock_movements(variant_id, product_name, variant_label, kind, delta, balance, reason, order_id, created_by)
      values (v.id, it.pname, _variant_label(v), 'devolucao', it.q, v.stock, 'Estorno do pedido #' || num, p_order, auth.uid());
    end if;
  end loop;
  update orders set stock_state = p_target where id = p_order;
end $$;

-- Criação do pedido pela loja. Preços, frete e estoque são calculados AQUI, nunca no navegador.
create function create_order(payload jsonb) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  cfg jsonb; o orders; it jsonb; v record; q int;
  c_name text := trim(coalesce(payload->>'name',''));
  c_phone text := regexp_replace(coalesce(payload->>'phone',''), '\D', '', 'g');
  c_email text := nullif(trim(coalesce(payload->>'email','')), '');
  pay text := payload->>'payment_method';
  del text := payload->>'delivery_method';
  a jsonb := coalesce(payload->'address', '{}');
  cep text := regexp_replace(coalesce(payload->'address'->>'cep',''), '\D', '', 'g');
  z delivery_zones; sub numeric := 0; disc numeric := 0; fee numeric := 0; cust uuid; f text;
begin
  select data into cfg from store_settings where id = 1;
  if length(c_name) < 3 or position(' ' in c_name) = 0 or length(c_name) > 150 then raise exception 'Informe seu nome completo.'; end if;
  if length(c_phone) not between 10 and 13 then raise exception 'Informe um telefone válido com DDD.'; end if;
  if c_email is not null and c_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'E-mail inválido.'; end if;
  if pay is null or not coalesce((cfg->'payments'->pay->>'enabled')::boolean, false) then raise exception 'Essa forma de pagamento não está disponível.'; end if;
  if del is null or del not in ('entrega','retirada') or not coalesce((cfg->'delivery'->>del)::boolean, false) then raise exception 'Essa forma de entrega não está disponível.'; end if;
  if jsonb_typeof(payload->'items') is distinct from 'array' or jsonb_array_length(payload->'items') not between 1 and 50 then raise exception 'Seu carrinho está vazio.'; end if;
  if del = 'entrega' then
    if length(cep) <> 8 then raise exception 'Informe um CEP válido.'; end if;
    foreach f in array array['state','city','district','street','number'] loop
      if trim(coalesce(a->>f,'')) = '' then raise exception 'Preencha o endereço completo.'; end if;
    end loop;
  end if;

  insert into orders(customer_name, customer_phone, customer_email, status, payment_method, delivery_method, subtotal, total)
  values (c_name, c_phone, c_email,
          case when pay = 'na_entrega' then 'aguardando_confirmacao' else 'aguardando_pagamento' end,
          pay, del, 0, 0)
  returning * into o;

  for it in select * from jsonb_array_elements(payload->'items') loop
    q := (it->>'quantity')::int;
    if q is null or q < 1 or q > 999 then raise exception 'Quantidade inválida.'; end if;
    select pv.id vid, pv.stock - pv.reserved avail, p.id pid, p.name, p.sku, p.price, p.promo_price,
           s.name size_name, c.name color_name, cat.name cat_name,
           (select url from product_images where product_id = p.id order by position limit 1) img
      into v
      from product_variants pv
      join products p on p.id = pv.product_id
      join sizes s on s.id = pv.size_id
      join colors c on c.id = pv.color_id
      left join categories cat on cat.id = p.category_id
     where pv.id = (it->>'variant_id')::uuid and pv.active and p.active and coalesce(cat.active, true);
    if not found then raise exception 'Um produto do carrinho não está mais disponível.'; end if;
    insert into order_items(order_id, product_id, variant_id, product_name, sku, category_name, size_name, color_name, image_url, quantity, original_price, unit_price)
    values (o.id, v.pid, v.vid, v.name, v.sku, v.cat_name, v.size_name, v.color_name, v.img, q, v.price, coalesce(v.promo_price, v.price));
    sub  := sub  + v.price * q;
    disc := disc + (v.price - coalesce(v.promo_price, v.price)) * q;
  end loop;

  -- valida o estoque com as linhas travadas; reserva se a loja estiver configurada assim
  perform _set_order_stock(o.id, 'reservado');
  if not coalesce((cfg->>'reserve_on_order')::boolean, true) then
    perform _set_order_stock(o.id, 'nenhum');
  end if;

  if del = 'entrega' then
    select * into z from delivery_zones dz
     where dz.active and (
          (dz.match_type = 'cep' and regexp_replace(dz.match_value,'\D','','g') <> '' and cep like regexp_replace(dz.match_value,'\D','','g') || '%')
       or (dz.match_type = 'cidade' and lower(trim(dz.match_value)) = lower(trim(a->>'city')))
       or (dz.match_type = 'estado' and upper(trim(dz.match_value)) = upper(trim(a->>'state')))
       or dz.match_type = 'todos')
     order by case dz.match_type when 'cep' then 1 when 'cidade' then 2 when 'estado' then 3 else 4 end, dz.position
     limit 1;
    if not found then raise exception 'Ainda não entregamos nesse endereço. Fale com a loja pelo WhatsApp.'; end if;
    fee := case when z.free_over is not null and sub - disc >= z.free_over then 0 else z.fee end;
  end if;

  insert into customers(name, phone, email) values (c_name, c_phone, c_email)
  on conflict (phone) do update set phone = excluded.phone
  returning id into cust;

  update orders set customer_id = cust, subtotal = sub, discount = disc, shipping = fee, total = sub - disc + fee where id = o.id;
  insert into payments(order_id, method, provider, amount)
  values (o.id, pay, coalesce(cfg->'payments'->pay->>'provider', 'manual'), sub - disc + fee);
  insert into deliveries(order_id, method, zone_name, estimate, cep, state, city, district, street, house_number, complement, pickup_address, fee)
  values (o.id, del,
    case when del = 'entrega' then z.name end,
    case when del = 'entrega' then z.estimate else cfg->'delivery'->>'pickup_estimate' end,
    case when del = 'entrega' then cep end,
    case when del = 'entrega' then a->>'state' end,
    case when del = 'entrega' then a->>'city' end,
    case when del = 'entrega' then a->>'district' end,
    case when del = 'entrega' then a->>'street' end,
    case when del = 'entrega' then a->>'number' end,
    case when del = 'entrega' then nullif(trim(coalesce(a->>'complement','')), '') end,
    case when del = 'retirada' then cfg->'delivery'->>'pickup_address' end, fee);
  insert into order_events(order_id, kind, description) values (o.id, 'criado', 'Pedido feito pelo site');
  return jsonb_build_object('number', o.number, 'token', o.token);
end $$;

-- O cliente consulta o próprio pedido com o link secreto (token).
create function get_order(p_token uuid) returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'number', o.number, 'created_at', o.created_at, 'status', o.status,
    'payment_method', o.payment_method, 'payment_status', o.payment_status, 'provider', p.provider,
    'delivery_method', o.delivery_method, 'customer_name', o.customer_name,
    'subtotal', o.subtotal, 'discount', o.discount, 'shipping', o.shipping, 'total', o.total,
    'delivery', to_jsonb(d) - 'id' - 'order_id',
    'items', (select jsonb_agg(to_jsonb(i) - 'id' - 'order_id') from order_items i where i.order_id = o.id))
  from orders o join payments p on p.order_id = o.id join deliveries d on d.order_id = o.id
  where o.token = p_token
$$;

create function _apply_order_change(p_order uuid, p_status text, p_payment text) returns void
language plpgsql security definer set search_path = public
as $$
declare o orders; st text; ps text; target text;
begin
  select * into o from orders where id = p_order for update;
  if not found then raise exception 'Pedido não encontrado.'; end if;
  st := coalesce(p_status, o.status);
  ps := coalesce(p_payment, o.payment_status);
  if p_payment = 'confirmado' and p_status is null and st in ('aguardando_confirmacao','aguardando_pagamento') then st := 'pagamento_confirmado'; end if;
  if p_status in ('pagamento_confirmado','concluido') and p_payment is null then ps := 'confirmado'; end if;
  if p_status = 'cancelado' and p_payment is null then ps := case when o.payment_status = 'confirmado' then 'reembolsado' else 'cancelado' end; end if;

  if st in ('pagamento_confirmado','em_preparacao','pronto','enviado','concluido') then target := 'baixado';
  elsif st = 'cancelado' then target := 'nenhum';
  else target := case when o.status = 'cancelado'
      and coalesce((select (data->>'reserve_on_order')::boolean from store_settings), true) then 'reservado'
    when o.stock_state = 'baixado' then
      case when coalesce((select (data->>'reserve_on_order')::boolean from store_settings), true) then 'reservado' else 'nenhum' end
    else o.stock_state end;
  end if;
  perform _set_order_stock(p_order, target);
  update orders set status = st, payment_status = ps where id = p_order;
  update payments set status = ps, updated_at = now() where order_id = p_order;
  if st <> o.status then
    insert into order_events(order_id, kind, description, created_by) values (p_order, 'status', o.status || ' → ' || st, auth.uid());
  end if;
  if ps <> o.payment_status then
    insert into order_events(order_id, kind, description, created_by) values (p_order, 'pagamento', o.payment_status || ' → ' || ps, auth.uid());
  end if;
end $$;

create function admin_update_order(p_order uuid, p_status text default null, p_payment text default null) returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not is_admin() then raise exception 'Acesso negado.'; end if;
  perform _apply_order_change(p_order, p_status, p_payment);
end $$;

create function admin_move_stock(p_variant uuid, p_kind text, p_qty int, p_reason text) returns void
language plpgsql security definer set search_path = public
as $$
declare v product_variants; nv int;
begin
  if not is_admin() then raise exception 'Acesso negado.'; end if;
  if trim(coalesce(p_reason,'')) = '' then raise exception 'Informe o motivo.'; end if;
  if p_qty is null or p_qty < 0 or (p_kind <> 'ajuste' and p_qty = 0) then raise exception 'Quantidade inválida.'; end if;
  select * into v from product_variants where id = p_variant for update;
  if not found then raise exception 'Variação não encontrada.'; end if;
  nv := case p_kind when 'entrada' then v.stock + p_qty when 'saida' then v.stock - p_qty when 'ajuste' then p_qty end;
  if nv is null then raise exception 'Tipo de movimentação inválido.'; end if;
  if nv < v.reserved then raise exception 'Há % unidade(s) reservada(s) em pedidos. O estoque não pode ficar abaixo disso.', v.reserved; end if;
  update product_variants set stock = nv where id = p_variant;
  insert into stock_movements(variant_id, product_name, variant_label, kind, delta, balance, reason, created_by)
  values (p_variant, (select name from products where id = v.product_id), _variant_label(v), p_kind, nv - v.stock, nv, trim(p_reason), auth.uid());
end $$;

-- Ranking público de mais vendidos: só ids, sem expor números de venda.
create function best_seller_ids(p_limit int) returns setof uuid
language sql stable security definer set search_path = public
as $$
  select i.product_id from order_items i
  join orders o on o.id = i.order_id
  join products p on p.id = i.product_id and p.active
  where o.stock_state = 'baixado' and o.status <> 'cancelado' and o.payment_status not in ('reembolsado','recusado')
  group by i.product_id order by sum(i.quantity) desc limit greatest(p_limit, 0)
$$;

create function admin_add_member(p_email text, p_role text) returns void
language plpgsql security definer set search_path = public
as $$
declare uid uuid;
begin
  if not is_owner() then raise exception 'Só o dono pode gerenciar a equipe.'; end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email));
  if uid is null then raise exception 'Nenhum usuário com esse e-mail. Crie primeiro em Supabase > Authentication > Users.'; end if;
  if uid = auth.uid() then raise exception 'Você não pode alterar o seu próprio papel.'; end if;
  insert into admins(user_id, email, role) values (uid, lower(trim(p_email)), p_role)
  on conflict (user_id) do update set role = excluded.role;
end $$;

-- Quem pode chamar o quê
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function is_admin(), is_owner() to anon, authenticated;
grant execute on function create_order(jsonb), get_order(uuid), best_seller_ids(int) to anon, authenticated;
grant execute on function admin_update_order(uuid,text,text), admin_move_stock(uuid,text,int,text),
  admin_add_member(text,text) to authenticated;

-- ---------- Row Level Security ----------
alter table admins enable row level security;
alter table categories enable row level security;
alter table sizes enable row level security;
alter table colors enable row level security;
alter table products enable row level security;
alter table product_images enable row level security;
alter table product_variants enable row level security;
alter table stock_movements enable row level security;
alter table customers enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table payments enable row level security;
alter table deliveries enable row level security;
alter table order_events enable row level security;
alter table order_notes enable row level security;
alter table delivery_zones enable row level security;
alter table reviews enable row level security;
alter table store_settings enable row level security;
alter table home_sections enable row level security;
alter table featured_items enable row level security;

create policy "admins leitura" on admins for select using (is_admin());
create policy "admins remover" on admins for delete using (is_owner() and user_id <> auth.uid());

create policy "publico" on categories for select using (active or is_admin());
create policy "admin" on categories for all using (is_admin()) with check (is_admin());
create policy "publico" on sizes for select using (true);
create policy "admin" on sizes for all using (is_admin()) with check (is_admin());
create policy "publico" on colors for select using (true);
create policy "admin" on colors for all using (is_admin()) with check (is_admin());
create policy "publico" on products for select using (
  is_admin() or (active and (category_id is null or exists(select 1 from categories c where c.id = category_id and c.active))));
create policy "admin" on products for all using (is_admin()) with check (is_admin());
create policy "publico" on product_images for select using (exists(select 1 from products p where p.id = product_id));
create policy "admin" on product_images for all using (is_admin()) with check (is_admin());
create policy "publico" on product_variants for select using (is_admin() or (active and exists(select 1 from products p where p.id = product_id)));
create policy "admin" on product_variants for all using (is_admin()) with check (is_admin());
create policy "publico" on featured_items for select using (true);
create policy "admin" on featured_items for all using (is_admin()) with check (is_admin());
create policy "publico" on home_sections for select using (true);
create policy "admin" on home_sections for all using (is_admin()) with check (is_admin());
create policy "publico" on reviews for select using (published or is_admin());
create policy "admin" on reviews for all using (is_admin()) with check (is_admin());
create policy "publico" on delivery_zones for select using (active or is_admin());
create policy "dono" on delivery_zones for all using (is_owner()) with check (is_owner());
create policy "publico" on store_settings for select using (true);
create policy "dono" on store_settings for update using (is_owner()) with check (is_owner());

create policy "admin le" on stock_movements for select using (is_admin());
create policy "admin le" on customers for select using (is_admin());
create policy "admin le" on orders for select using (is_admin());
create policy "admin le" on order_items for select using (is_admin());
create policy "admin le" on payments for select using (is_admin());
create policy "admin le" on deliveries for select using (is_admin());
create policy "admin le" on order_events for select using (is_admin());
create policy "admin" on order_notes for all using (is_admin()) with check (is_admin());

-- Permissões de tabela (o RLS acima decide as linhas)
grant usage on schema public to anon, authenticated, service_role;
grant select on categories, sizes, colors, products, product_images, product_variants,
  featured_items, home_sections, reviews, delivery_zones, store_settings to anon;
grant select, insert, update, delete on categories, sizes, colors, products, product_images,
  featured_items, home_sections, reviews, delivery_zones, order_notes to authenticated;
grant select, delete on product_variants to authenticated;
-- estoque só muda pelas funções (com histórico); o admin edita apenas estes campos direto
revoke insert, update on product_variants from anon, authenticated;
grant insert (product_id, size_id, color_id, active), update (active) on product_variants to authenticated;
grant select, update on store_settings to authenticated;
grant select, delete on admins to authenticated;
grant select on stock_movements, customers, orders, order_items, payments, deliveries, order_events to authenticated;

-- ---------- Imagens (Storage) ----------
insert into storage.buckets (id, name, public) values ('santa', 'santa', true) on conflict do nothing;
create policy "santa leitura" on storage.objects for select using (bucket_id = 'santa');
create policy "santa envio" on storage.objects for insert with check (bucket_id = 'santa' and public.is_admin());
create policy "santa troca" on storage.objects for update using (bucket_id = 'santa' and public.is_admin());
create policy "santa apaga" on storage.objects for delete using (bucket_id = 'santa' and public.is_admin());
