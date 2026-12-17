-- 17/12/2026 — Tempo na página e rolagem (aplicado no Supabase como migração store_funil_engajamento).
-- page_time: segundos com a página na tela. scroll: quanto da página a pessoa viu (0 a 100%). Ambos em value_cents.

alter table store.site_events drop constraint if exists site_events_event_check;
alter table store.site_events add constraint site_events_event_check check (event = any (array[
  'page_view','view_product','tryon_start','add_to_cart','view_cart','begin_checkout','lead',
  'submit_checkout','order_created','purchase','whatsapp_click','page_time','scroll']));

-- store_staff_panel: origens separadas também por utm_content (vídeo do anúncio), com tempo mediano e
-- quantas viram metade da página, e as 40 últimas visitas. Mesma checagem de papel da versão anterior.
CREATE OR REPLACE FUNCTION public.store_staff_panel(p_user uuid, p_days integer DEFAULT 7)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
       with sess as (
         select session_id,
                coalesce(nullif(max(source), ''), 'direto') origem, coalesce(max(campaign), '') campanha, coalesce(max(content), '') conteudo,
                bool_or(event = 'page_view') visitou, bool_or(event = 'view_product') produto, bool_or(event = 'add_to_cart') carrinho,
                bool_or(event = 'begin_checkout') checkout, bool_or(event = 'order_created') pedido,
                max(value_cents) filter (where event = 'scroll') rolagem
         from store.site_events where created_at >= since group by session_id),
       tempo as (
         select session_id, sum(seg) seg from (
           select session_id, path, max(value_cents) seg from store.site_events
           where created_at >= since and event = 'page_time' group by 1, 2) t group by 1)
       select origem, campanha, conteudo,
              count(*) filter (where visitou) visitas, count(*) filter (where produto) produto,
              count(*) filter (where carrinho) carrinho, count(*) filter (where checkout) checkout, count(*) filter (where pedido) pedidos,
              round(percentile_cont(0.5) within group (order by t.seg))::int tempo_mediano,
              count(*) filter (where rolagem >= 50) rolou_metade
       from sess left join tempo t using (session_id) group by 1, 2, 3 limit 40) s),
    'visits', (select coalesce(jsonb_agg(v order by v.inicio desc), '[]'::jsonb) from (
       select min(created_at) inicio, coalesce(nullif(max(source), ''), 'direto') origem, max(content) conteudo, max(device) aparelho,
              (array_agg(path order by id))[1] entrada,
              count(distinct path) filter (where event = 'page_view') paginas,
              (select sum(m) from (select max(e2.value_cents) m from store.site_events e2
                 where e2.session_id = e.session_id and e2.event = 'page_time' group by e2.path) x)::int segundos,
              max(value_cents) filter (where event = 'scroll') rolagem,
              case when bool_or(event = 'order_created') then 'pedido' when bool_or(event = 'begin_checkout') then 'checkout'
                   when bool_or(event = 'add_to_cart') then 'carrinho' when bool_or(event = 'tryon_start') then 'provador'
                   when bool_or(event = 'view_product') then 'produto' else 'só entrou' end ate_onde
       from store.site_events e where created_at >= since group by session_id
       order by min(created_at) desc limit 40) v),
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
end $function$;
