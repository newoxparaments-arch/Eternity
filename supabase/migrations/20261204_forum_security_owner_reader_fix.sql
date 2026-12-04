create or replace function public.get_forum_message_security_admin(p_limit integer default 200)
returns table(created_at timestamptz, message_id bigint, client_ip inet, user_agent text)
language sql stable security definer set search_path = public
as $$
  select s.created_at, s.message_id, s.client_ip, s.user_agent
  from public.forum_message_security s
  where public.is_active_admin()
     or lower(coalesce(auth.jwt()->>'email','')) = lower('limaoliveira825@gmail.com')
  order by s.created_at desc
  limit greatest(1, least(coalesce(p_limit, 200), 200));
$$;
revoke all on function public.get_forum_message_security_admin(integer) from public;
grant execute on function public.get_forum_message_security_admin(integer) to authenticated;
