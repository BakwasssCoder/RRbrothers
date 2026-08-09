-- Helper RPCs used by the app layer.

create or replace function public.increment_units_sold(p_product uuid, p_qty int)
returns void language sql security definer set search_path = public as $$
  update products set units_sold = units_sold + p_qty where id = p_product;
$$;

-- Lightweight product view counter (fire-and-forget from the product page).
create or replace function public.increment_product_views(p_product uuid)
returns void language sql security definer set search_path = public as $$
  update products set view_count = view_count + 1 where id = p_product;
$$;

-- Promote a user to admin by email. Run once after the owner signs up:
--   select public.make_admin('owner@rrbrothers.com');
create or replace function public.make_admin(p_email text)
returns text language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  select id into v_id from auth.users where lower(email) = lower(p_email);
  if v_id is null then return 'No user found with that email. Ask them to sign up first.'; end if;
  insert into profiles (id, email, role) values (v_id, p_email, 'admin')
    on conflict (id) do update set role = 'admin';
  return 'OK — ' || p_email || ' is now an admin.';
end $$;

grant execute on function public.increment_units_sold(uuid,int) to anon, authenticated, service_role;
grant execute on function public.increment_product_views(uuid) to anon, authenticated, service_role;
grant execute on function public.validate_coupon(text,numeric,text) to anon, authenticated, service_role;
grant execute on function public.adjust_stock(uuid,uuid,int,movement_reason,text,uuid) to service_role;
grant execute on function public.admin_dashboard_metrics(int) to authenticated, service_role;
