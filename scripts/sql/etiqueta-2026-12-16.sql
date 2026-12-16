-- Etiqueta do Melhor Envio pelo sistema interno (16/12/2026).
-- Aplicada no Supabase "Olhar Fino" como migração "online_order_shipping_label".
-- Só mexe no schema store (pedidos online) e em funções novas; nenhuma tabela do interno muda.

alter table store.online_orders add column if not exists shipping jsonb;

-- Dados do pedido para a etiqueta. Só a chave secreta (servidor do site) chama,
-- passando o usuário da equipe já conferido no Auth; a função confere o papel dele na loja.
create or replace function public.store_label_order(p_order uuid, p_user uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v store.online_orders;
begin
  select * into v from store.online_orders where id = p_order;
  if not found then raise exception 'Pedido não encontrado'; end if;
  if not exists (select 1 from public.memberships m where m.shop_id = v.shop_id and m.user_id = p_user
                 and m.active and m.role = any(array['manager', 'attendant'])) then
    raise exception 'Sem permissão para gerar etiqueta';
  end if;
  return jsonb_build_object(
    'id', v.id, 'ref', v.public_ref, 'mode', v.mode, 'payment_status', v.payment_status, 'stage', v.stage,
    'delivery', v.delivery, 'name', v.buyer_name, 'email', v.buyer_email, 'phone', v.buyer_phone,
    'address', v.address, 'total_cents', v.total_cents, 'shipping', coalesce(v.shipping, '{}'::jsonb),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('name', i.name, 'color', i.color, 'total_cents', i.total_cents)
               order by i.position), '[]'::jsonb) from store.online_order_items i where i.order_id = v.id));
end $$;

-- Guarda o andamento da etiqueta (carrinho, compra, rastreio) e registra no histórico.
create or replace function public.store_label_save(p_order uuid, p_user uuid, p_shipping jsonb, p_kind text, p_detail jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare v_shop uuid;
begin
  select shop_id into v_shop from store.online_orders where id = p_order for update;
  if not found then raise exception 'Pedido não encontrado'; end if;
  if not exists (select 1 from public.memberships m where m.shop_id = v_shop and m.user_id = p_user
                 and m.active and m.role = any(array['manager', 'attendant'])) then
    raise exception 'Sem permissão para gerar etiqueta';
  end if;
  if p_kind not in ('etiqueta_cpf', 'etiqueta_carrinho', 'etiqueta_comprada', 'etiqueta_gerada', 'etiqueta_erro', 'etiqueta_rastreio') then
    raise exception 'Evento inválido';
  end if;
  update store.online_orders
     set shipping = coalesce(shipping, '{}'::jsonb) || coalesce(p_shipping, '{}'::jsonb), updated_at = now(), version = version + 1
   where id = p_order;
  if p_kind <> 'etiqueta_rastreio' then
    insert into store.online_order_events (order_id, shop_id, kind, source, actor_id, detail)
    values (p_order, v_shop, p_kind, 'equipe', p_user, coalesce(p_detail, '{}'::jsonb));
  end if;
end $$;

revoke all on function public.store_label_order(uuid, uuid) from public, anon, authenticated;
revoke all on function public.store_label_save(uuid, uuid, jsonb, text, jsonb) from public, anon, authenticated;
grant execute on function public.store_label_order(uuid, uuid) to service_role;
grant execute on function public.store_label_save(uuid, uuid, jsonb, text, jsonb) to service_role;

-- A lista da equipe passa a trazer a etiqueta (sem o CPF, que fica só no servidor).
create or replace function public.online_orders_list(p_shop uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.has_role(p_shop, array['manager', 'attendant', 'cashier']) then
    raise exception 'Sem permissão para ver pedidos online';
  end if;
  return coalesce((
    select jsonb_agg(row_to_json(x) order by x.created_at desc)
    from (
      select o.id, o.public_ref, o.mode, o.payment_method, o.payment_status, o.stage, o.delivery,
             o.buyer_name, o.buyer_email, o.buyer_phone, o.address - 'cpf' as address, o.needs_prescription,
             (o.address ? 'cpf' or coalesce(o.shipping, '{}'::jsonb) ? 'cpf') as has_cpf, coalesce(o.shipping, '{}'::jsonb) - 'cpf' as shipping,
             o.subtotal_cents, o.total_cents, o.customer_id, o.sale_id, o.paid_at, o.created_at, o.updated_at,
             (select coalesce(jsonb_agg(jsonb_build_object('name', i.name, 'color', i.color,
                        'variant_id',i.variant_id,'frame_path',i.frame_path,'snapshot',i.frame_jpeg is not null, 'lens_lines', i.lens_lines,
                        'total_cents', i.total_cents) order by i.position), '[]'::jsonb)
                from store.online_order_items i where i.order_id = o.id) as items,
             (select coalesce(jsonb_agg(jsonb_build_object('kind', e.kind, 'source', e.source, 'detail', e.detail,
                        'created_at', e.created_at) order by e.created_at), '[]'::jsonb)
                from store.online_order_events e where e.order_id = o.id) as events
      from store.online_orders o
      where o.shop_id = p_shop
      order by o.created_at desc
      limit 300
    ) x
  ), '[]'::jsonb);
end $$;
