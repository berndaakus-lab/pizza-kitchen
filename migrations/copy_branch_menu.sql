-- Copy one branch's menu (categories + dishes: text, prices, photos, order,
-- availability, prep time) to another branch, e.g. when you open a new one.
--
-- 1. Run this whole file once in the Supabase SQL Editor.
-- 2. Find the branch ids:   select id, name from branches order by sort_order;
-- 3. Copy (FROM first, TO second):
--      select * from copy_branch_menu('FROM-BRANCH-ID', 'TO-BRANCH-ID');
--
-- Safe to run again: anything the target already has (same name) is left as it
-- is. Nothing is deleted.

create or replace function copy_branch_menu(p_from uuid, p_to uuid)
returns table (categories_added int, dishes_added int)
language plpgsql as $$
declare
  c record; m record;
  v_cat uuid;
  n_cats int := 0; n_items int := 0;
begin
  if p_from = p_to then raise exception 'FROM and TO are the same branch'; end if;
  if not exists (select 1 from branches where id = p_from) then raise exception 'FROM branch not found'; end if;
  if not exists (select 1 from branches where id = p_to)   then raise exception 'TO branch not found';   end if;

  for c in select * from categories where branch_id = p_from order by sort_order loop
    if not exists (select 1 from categories t
                   where t.branch_id = p_to and lower(trim(t.name)) = lower(trim(c.name))) then
      insert into categories
      select * from jsonb_populate_record(null::categories,
        to_jsonb(c) || jsonb_build_object('id', gen_random_uuid(), 'branch_id', p_to, 'created_at', now()));
      n_cats := n_cats + 1;
    end if;
  end loop;

  -- Each dish goes into the target's category of the same name.
  for m in select mi.*, cat.name as category_name
           from menu_items mi left join categories cat on cat.id = mi.category_id
           where mi.branch_id = p_from order by mi.sort_order loop
    v_cat := null;
    if m.category_name is not null then
      select id into v_cat from categories
      where branch_id = p_to and lower(trim(name)) = lower(trim(m.category_name))
      order by sort_order limit 1;
    end if;

    if not exists (select 1 from menu_items
                   where branch_id = p_to and lower(trim(name)) = lower(trim(m.name))
                     and category_id is not distinct from v_cat) then
      insert into menu_items
      select * from jsonb_populate_record(null::menu_items,
        (to_jsonb(m) - 'category_name')
        || jsonb_build_object('id', gen_random_uuid(), 'branch_id', p_to, 'category_id', v_cat, 'created_at', now()));
      n_items := n_items + 1;
    end if;
  end loop;

  return query select n_cats, n_items;
end $$;

-- Never callable from the website; SQL Editor and server only.
revoke execute on function copy_branch_menu(uuid, uuid) from public, anon, authenticated;
grant  execute on function copy_branch_menu(uuid, uuid) to service_role;
