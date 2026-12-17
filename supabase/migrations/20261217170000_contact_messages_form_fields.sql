-- Already applied to the live project on 17 Dec 2026. Kept here as a record.
-- The contact form sends company, subject and CV request, but the table lacked these columns.
alter table public.contact_messages
  add column if not exists company_name text,
  add column if not exists subject text,
  add column if not exists request_cv boolean not null default false;

alter table public.contact_messages
  drop constraint if exists contact_messages_lengths,
  add constraint contact_messages_lengths check (
    char_length(name) <= 200
    and char_length(email) <= 320
    and char_length(coalesce(company_name, '')) <= 200
    and char_length(coalesce(subject, '')) <= 300
    and char_length(message) <= 5000
  ) not valid;

notify pgrst, 'reload schema';
