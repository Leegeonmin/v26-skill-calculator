alter table public.notice_inquiries
  add column inquiry_no bigint generated always as identity unique,
  add column request_id uuid unique,
  add column owner_id uuid references auth.users(id) on delete cascade,
  add column password_hash text,
  add column failed_attempts integer not null default 0,
  add column locked_until timestamptz,
  add column answer text,
  add column answered_at timestamptz;

alter table public.notice_inquiries enable row level security;
revoke all on public.notice_inquiries from public, anon, authenticated;

create function public.create_private_inquiry(p_request uuid, p_message text, p_password text)
returns bigint language plpgsql security definer set search_path = pg_catalog, extensions, public as $$
declare
  owner uuid := auth.uid();
  number bigint;
  secret text;
begin
  if p_request is null or p_message is null or length(trim(p_message)) not between 1 and 2000 then
    raise exception 'INVALID_INQUIRY';
  end if;
  if owner is null then
    if p_password is null or length(p_password) not between 6 and 64 then raise exception 'INVALID_PASSWORD'; end if;
    secret := crypt(encode(sha256(convert_to(p_password, 'UTF8')), 'hex'), gen_salt('bf', 10));
  elsif p_password is not null then
    raise exception 'SESSION_CHANGED';
  end if;
  insert into public.notice_inquiries (request_id, message, owner_id, password_hash)
  values (p_request, trim(p_message), owner, secret)
  on conflict (request_id) do nothing returning inquiry_no into number;
  if number is null then
    select i.inquiry_no into strict number from public.notice_inquiries i
    where i.request_id = p_request and i.owner_id is not distinct from owner;
  end if;
  return number;
end;
$$;

create function public.list_private_inquiries(p_mine boolean, p_before bigint)
returns table (inquiry_no bigint, created_at timestamptz, answered boolean)
language sql stable security definer set search_path = '' as $$
  select i.inquiry_no, i.created_at, i.answer is not null from public.notice_inquiries i
  where i.request_id is not null and (p_before is null or i.inquiry_no < p_before)
    and ((p_mine and i.owner_id = auth.uid()) or (not p_mine and i.password_hash is not null))
  order by i.inquiry_no desc limit 21;
$$;

create function public.read_private_inquiry(p_number bigint, p_password text)
returns table (message text, created_at timestamptz, answer text, answered_at timestamptz)
language plpgsql security definer set search_path = pg_catalog, extensions, public as $$
declare item public.notice_inquiries;
begin
  select i.* into item from public.notice_inquiries i where i.inquiry_no = p_number for update;
  if item.request_id is null then return; end if;
  if item.password_hash is not null then
    if p_password is null or length(p_password) not between 6 and 64 or item.locked_until > now() then return; end if;
    if crypt(encode(sha256(convert_to(p_password, 'UTF8')), 'hex'), item.password_hash) <> item.password_hash then
      update public.notice_inquiries set
        failed_attempts = (item.failed_attempts + 1) % 5,
        locked_until = case when item.failed_attempts = 4 then now() + interval '5 minutes' end
      where id = item.id;
      return;
    end if;
    update public.notice_inquiries set failed_attempts = 0, locked_until = null where id = item.id;
  elsif item.owner_id is null or item.owner_id is distinct from auth.uid() then
    return;
  end if;
  return query select item.message, item.created_at, item.answer, item.answered_at;
end;
$$;

-- Use qualified columns because the session RPC also returns expires_at.
create or replace function public.admin_validate_session(p_session_token uuid)
returns table (session_token uuid, username text, expires_at timestamptz)
language sql security definer set search_path = '' as $$
  select s.session_token, a.username, s.expires_at
  from public.admin_sessions s join public.admin_accounts a on a.id = s.account_id
  where s.session_token = p_session_token and s.expires_at > now() and a.is_active;
$$;

create or replace function public.admin_login(p_username text, p_password text)
returns table (session_token uuid, username text, expires_at timestamptz)
language plpgsql security definer set search_path = pg_catalog, extensions, public as $$
declare
  account public.admin_accounts;
begin
  select a.* into account from public.admin_accounts a
  where a.username = p_username and a.is_active for update;
  if account.id is null or p_password is null or
     crypt(p_password, account.password_hash) is distinct from account.password_hash then
    raise exception 'INVALID_ADMIN_CREDENTIALS';
  end if;
  delete from public.admin_sessions s where s.account_id = account.id or s.expires_at <= now();
  return query
    insert into public.admin_sessions as s (account_id, expires_at)
    values (account.id, now() + interval '12 hours')
    returning s.session_token, account.username, s.expires_at;
end;
$$;

create function public.admin_inquiry_page(p_session_token uuid, p_offset integer)
returns table (id uuid, message text, created_at timestamptz, answer text, answered_at timestamptz,
               reply_enabled boolean, contact text, inquiry_no bigint)
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select from public.admin_validate_session(p_session_token)) then
    raise exception 'ADMIN_SESSION_REQUIRED';
  end if;
  return query select i.id, i.message, i.created_at, i.answer, i.answered_at,
    i.request_id is not null, i.contact, i.inquiry_no from public.notice_inquiries i
    order by i.created_at desc, i.id desc limit 21 offset greatest(p_offset, 0);
end;
$$;

create function public.admin_answer_inquiry(p_session_token uuid, p_id uuid, p_answer text)
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare saved_at timestamptz;
begin
  if not exists (select from public.admin_validate_session(p_session_token)) then
    raise exception 'ADMIN_SESSION_REQUIRED';
  end if;
  if p_answer is null or length(trim(p_answer)) not between 1 and 4000 then
    raise exception 'INVALID_ANSWER';
  end if;
  update public.notice_inquiries set answer = trim(p_answer), answered_at = now()
  where id = p_id and request_id is not null and answer is null
  returning answered_at into saved_at;
  if not found then raise exception 'INQUIRY_UNAVAILABLE'; end if;
  return saved_at;
end;
$$;

revoke all on function public.create_private_inquiry(uuid,text,text), public.read_private_inquiry(bigint,text), public.list_private_inquiries(boolean,bigint),
  public.admin_inquiry_page(uuid,integer), public.admin_answer_inquiry(uuid,uuid,text) from public;
grant execute on function public.create_private_inquiry(uuid,text,text), public.read_private_inquiry(bigint,text), public.list_private_inquiries(boolean,bigint),
  public.admin_inquiry_page(uuid,integer), public.admin_answer_inquiry(uuid,uuid,text) to anon, authenticated;
