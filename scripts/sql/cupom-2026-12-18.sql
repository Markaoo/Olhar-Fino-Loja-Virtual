-- Cupom de primeira compra (18/12/2026, pedido do dono: PRIMEIRACOMPRA, 10%).
-- 1) store_coupon_first_purchase: confere se o comprador já tem pedido pago na loja
--    online (mesmo e-mail, CPF ou celular). Só a chave secreta (service_role) chama.
-- 2) store_create_online_order: passa a guardar o cupom no evento "pedido_criado",
--    para a equipe ver no histórico. Nenhuma tabela foi alterada.

create or replace function public.store_coupon_first_purchase(p_email text, p_cpf text, p_phone text)
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select not exists (
    select 1 from store.online_orders o
    where o.payment_status = 'aprovado'
      and (
        lower(o.buyer_email) = lower(trim(p_email))
        or (nullif(p_cpf, '') is not null and o.address ->> 'cpf' = p_cpf)
        or (nullif(p_phone, '') is not null and o.buyer_phone = p_phone)
      )
  );
$$;

revoke all on function public.store_coupon_first_purchase(text, text, text) from public, anon, authenticated;
grant execute on function public.store_coupon_first_purchase(text, text, text) to service_role;

create or replace function public.store_create_online_order(p jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  v_shop uuid;
  v_order store.online_orders;
  v_items jsonb := p -> 'items';
  v_sum integer;
  line jsonb;
  image_path text;
begin
  select value::uuid into v_shop from store.config where key = 'shop_id';
  if v_shop is null then raise exception 'Loja não configurada para pedidos online'; end if;

  select * into v_order from store.online_orders where public_ref = p ->> 'ref';
  if found then
    return jsonb_build_object('id', v_order.id, 'ref', v_order.public_ref, 'existing', true);
  end if;

  if jsonb_typeof(v_items) <> 'array' or jsonb_array_length(v_items) not between 1 and 10 then
    raise exception 'Itens inválidos';
  end if;
  select coalesce(sum((i ->> 'total_cents')::integer), 0) into v_sum from jsonb_array_elements(v_items) i;
  if v_sum <> (p ->> 'subtotal_cents')::integer or (p ->> 'total_cents')::integer < v_sum then
    raise exception 'Totais do pedido não conferem';
  end if;

  insert into store.online_orders (
    shop_id, public_ref, mode, payment_method, delivery, buyer_name, buyer_email, buyer_phone,
    address, needs_prescription, subtotal_cents, total_cents
  ) values (
    v_shop, p ->> 'ref', p ->> 'mode', p ->> 'payment_method', p ->> 'delivery',
    trim(p ->> 'buyer_name'), lower(trim(p ->> 'buyer_email')), p ->> 'buyer_phone',
    case when p ->> 'delivery' = 'entrega' then p -> 'address' else null end,
    coalesce((p ->> 'needs_prescription')::boolean, false),
    (p ->> 'subtotal_cents')::integer, (p ->> 'total_cents')::integer
  ) returning * into v_order;

  if v_order.mode='live' then
    for line in select j from jsonb_array_elements(v_items) j order by j->>'variant_id' loop
      update store.product_variants v set held_by=v_order.id, hold_until=now()+interval '35 minutes'
      from store.products pr
      where pr.slug=v.product_slug and pr.shop_id=v_shop and pr.published
        and v.id=line->>'variant_id' and v.product_slug=line->>'product_slug'
        and v.sold_at is null and (v.hold_until is null or v.hold_until<=now())
      returning v.images[1] into image_path;
      if not found then raise exception 'FRAME_UNAVAILABLE'; end if;
      if line ? 'frame_path' and image_path is distinct from (line->>'frame_path') then
        raise exception 'FRAME_CHANGED';
      end if;
    end loop;
  end if;

  insert into store.online_order_items (
    order_id, shop_id, position, product_slug, variant_id, name, color, lens_lines, lens_config, unit_cents, total_cents, frame_path, frame_jpeg
  )
  select v_order.id, v_shop, (ord - 1)::smallint, i ->> 'product_slug', i ->> 'variant_id', i ->> 'name', i ->> 'color',
         coalesce(array(select jsonb_array_elements_text(i -> 'lens_lines')), '{}'),
         coalesce(i -> 'lens_config', '{}'::jsonb) - 'prescription',
         (i ->> 'unit_cents')::integer, (i ->> 'total_cents')::integer,
         v.images[1], decode(i->>'frame_jpeg','base64')
  from jsonb_array_elements(v_items) with ordinality as t(i, ord)
  left join store.product_variants v on v.id=i->>'variant_id' and v.product_slug=i->>'product_slug';

  insert into store.online_order_events (order_id, shop_id, kind, source, detail)
  values (v_order.id, v_shop, 'pedido_criado', 'loja_virtual',
          jsonb_strip_nulls(jsonb_build_object('pagamento', v_order.payment_method, 'entrega', v_order.delivery,
            'total_cents', v_order.total_cents, 'cupom', p -> 'coupon')));

  return jsonb_build_object('id', v_order.id, 'ref', v_order.public_ref, 'existing', false);
end;
$function$;
