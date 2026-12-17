-- Funil de navegação (anônimo) e leads de checkout abandonado. 17/12/2026.
-- Tudo no schema store, sem política de acesso: só as funções abaixo leem e gravam.
-- O site chama com a chave secreta; o painel da equipe passa o id do usuário,
-- conferido em public.memberships (gerente ou atendente).

create table if not exists store.site_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  session_id text not null check (session_id ~ '^[a-z0-9]{8,40}$'),
  event text not null check (event in (
    'page_view','view_product','tryon_start','add_to_cart','view_cart',
    'begin_checkout','lead','submit_checkout','order_created','purchase','whatsapp_click')),
  path text check (length(path) <= 200),
  product_slug text check (length(product_slug) <= 120),
  value_cents integer check (value_cents between 0 and 10000000),
  source text check (length(source) <= 60),
  medium text check (length(medium) <= 60),
  campaign text check (length(campaign) <= 120),
  content text check (length(content) <= 120),
  device text check (device in ('celular','computador'))
);
create index if not exists site_events_created_idx on store.site_events (created_at);
create index if not exists site_events_session_idx on store.site_events (session_id, event);
alter table store.site_events enable row level security;

create table if not exists store.checkout_leads (
  id uuid primary key,
  shop_id uuid not null,
  session_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null check (length(name) between 2 and 120),
  phone text not null check (phone ~ '^[1-9][0-9]9[0-9]{8}$'),
  email text check (length(email) <= 160),
  cart jsonb not null default '[]'::jsonb,
  total_cents integer not null default 0,
  step text not null default 'dados' check (step in ('dados','endereco','pagamento')),
  source text, campaign text,
  status text not null default 'aberto' check (status in ('aberto','contatado','convertido','descartado')),
  contacted_at timestamptz, contacted_by uuid,
  order_ref text
);
create index if not exists checkout_leads_shop_idx on store.checkout_leads (shop_id, created_at desc);
alter table store.checkout_leads enable row level security;

-- Grava um evento do funil. Também apaga eventos com mais de 180 dias (de vez em quando).
create or replace function public.store_track(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into store.site_events(session_id, event, path, product_slug, value_cents, source, medium, campaign, content, device)
  values (p->>'session', p->>'event', left(p->>'path', 200), left(p->>'product', 120),
          nullif(p->>'value', '')::integer, left(p->>'source', 60), left(p->>'medium', 60),
          left(p->>'campaign', 120), left(p->>'content', 120), p->>'device');
  if random() < 0.01 then
    delete from store.site_events where created_at < now() - interval '180 days';
  end if;
end $$;

-- Cria ou atualiza o lead do checkout. Não mexe em lead já convertido.
-- Leads não convertidos com mais de 30 dias são apagados (prazo informado na política de privacidade).
create or replace function public.store_save_lead(p jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare shop uuid := (select value::uuid from store.config where key = 'shop_id');
begin
  if coalesce((p->>'optout')::boolean, false) then
    delete from store.checkout_leads where id = (p->>'id')::uuid and status <> 'convertido';
    return true;
  end if;
  insert into store.checkout_leads as l (id, shop_id, session_id, name, phone, email, cart, total_cents, step, source, campaign)
  values ((p->>'id')::uuid, shop, p->>'session', p->>'name', p->>'phone', nullif(p->>'email', ''),
          coalesce(p->'cart', '[]'::jsonb), coalesce((p->>'total')::integer, 0), coalesce(p->>'step', 'dados'),
          left(p->>'source', 60), left(p->>'campaign', 120))
  on conflict (id) do update set name = excluded.name, phone = excluded.phone, email = excluded.email,
    cart = excluded.cart, total_cents = excluded.total_cents, step = excluded.step, updated_at = now()
    where l.status <> 'convertido';
  delete from store.checkout_leads where status <> 'convertido' and created_at < now() - interval '30 days';
  return true;
end $$;

-- Pedido criado a partir do lead.
create or replace function public.store_lead_converted(p_lead uuid, p_ref text) returns void
language sql security definer set search_path = '' as $$
  update store.checkout_leads set status = 'convertido', order_ref = left(p_ref, 40), updated_at = now() where id = p_lead;
$$;

-- Painel da equipe: funil, origens, leads e vendas do período.
create or replace function public.store_staff_panel(p_user uuid, p_days integer default 7) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare shop uuid := (select value::uuid from store.config where key = 'shop_id');
        since timestamptz := now() - make_interval(days => greatest(1, least(p_days, 90)));
begin
  if not exists (select 1 from public.memberships m where m.shop_id = shop and m.user_id = p_user
                 and m.active and m.role = any(array['manager', 'attendant'])) then
    raise exception 'Sem permissão';
  end if;
  return jsonb_build_object(
    'days', greatest(1, least(p_days, 90)),
    'funnel', (select coalesce(jsonb_object_agg(event, n), '{}'::jsonb) from (
       select event, count(distinct session_id) n from store.site_events where created_at >= since group by event) f),
    'sources', (select coalesce(jsonb_agg(s order by s.visitas desc), '[]'::jsonb) from (
       select coalesce(nullif(source, ''), 'direto') as origem, coalesce(campaign, '') as campanha,
              count(distinct session_id) filter (where event = 'page_view') visitas,
              count(distinct session_id) filter (where event = 'view_product') produto,
              count(distinct session_id) filter (where event = 'add_to_cart') carrinho,
              count(distinct session_id) filter (where event = 'begin_checkout') checkout,
              count(distinct session_id) filter (where event = 'order_created') pedidos
       from store.site_events where created_at >= since group by 1, 2 limit 30) s),
    'products', (select coalesce(jsonb_agg(p order by p.vistas desc), '[]'::jsonb) from (
       select product_slug as slug, count(distinct session_id) filter (where event = 'view_product') vistas,
              count(distinct session_id) filter (where event = 'add_to_cart') carrinho
       from store.site_events where created_at >= since and product_slug is not null group by 1 limit 15) p),
    'daily', (select coalesce(jsonb_agg(to_jsonb(d) - 'ord' order by d.ord), '[]'::jsonb) from (
       select to_char(created_at at time zone 'America/Sao_Paulo', 'DD/MM') dia, min(created_at) ord,
              count(distinct session_id) filter (where event = 'page_view') visitas,
              count(distinct session_id) filter (where event = 'begin_checkout') checkout,
              count(distinct session_id) filter (where event = 'order_created') pedidos
       from store.site_events where created_at >= since group by 1) d),
    'orders', (select jsonb_build_object('criados', count(*), 'pagos', count(*) filter (where payment_status = 'aprovado'),
                 'receita_cents', coalesce(sum(total_cents) filter (where payment_status = 'aprovado'), 0))
               from store.online_orders where shop_id = shop and mode = 'live' and created_at >= since),
    'leads', (select coalesce(jsonb_agg(l order by l.created_at desc), '[]'::jsonb) from (
       select id, created_at, updated_at, name, phone, email, cart, total_cents, step, source, campaign, status, contacted_at, order_ref,
              exists (select 1 from store.online_orders o where o.shop_id = shop and o.buyer_phone = cl.phone
                      and o.created_at >= cl.created_at - interval '1 day') as comprou
       from store.checkout_leads cl where shop_id = shop and created_at >= now() - interval '30 days' limit 200) l)
  );
end $$;

create or replace function public.store_lead_status(p_user uuid, p_lead uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare shop uuid := (select value::uuid from store.config where key = 'shop_id');
begin
  if p_status not in ('aberto', 'contatado', 'descartado') then raise exception 'Status inválido'; end if;
  if not exists (select 1 from public.memberships m where m.shop_id = shop and m.user_id = p_user
                 and m.active and m.role = any(array['manager', 'attendant'])) then
    raise exception 'Sem permissão';
  end if;
  update store.checkout_leads set status = p_status, updated_at = now(),
    contacted_at = case when p_status = 'contatado' then now() else contacted_at end,
    contacted_by = case when p_status = 'contatado' then p_user else contacted_by end
  where id = p_lead and shop_id = shop and status <> 'convertido';
end $$;

revoke all on function public.store_track(jsonb), public.store_save_lead(jsonb), public.store_lead_converted(uuid, text),
  public.store_staff_panel(uuid, integer), public.store_lead_status(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.store_track(jsonb), public.store_save_lead(jsonb), public.store_lead_converted(uuid, text),
  public.store_staff_panel(uuid, integer), public.store_lead_status(uuid, uuid, text) to service_role;
