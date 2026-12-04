-- Link each business to the Supabase Auth user who owns it
alter table businesses
  add column owner_id uuid references auth.users(id) on delete set null;
create index on businesses (owner_id);

-- Owners can read their own business
create policy "owners read own business" on businesses
  for select to authenticated
  using (owner_id = (select auth.uid()));

-- Owners can read their own leads
create policy "owners read own leads" on leads
  for select to authenticated
  using (business_id in (select id from businesses where owner_id = (select auth.uid())));

-- Owners can update their own leads, but only the status column (see grants below)
create policy "owners update own leads" on leads
  for update to authenticated
  using (business_id in (select id from businesses where owner_id = (select auth.uid())))
  with check (business_id in (select id from businesses where owner_id = (select auth.uid())));
revoke update on leads from authenticated;
grant update (status) on leads to authenticated;

-- Owners can read their own conversations and messages (follow-ups, transcripts)
create policy "owners read own conversations" on conversations
  for select to authenticated
  using (business_id in (select id from businesses where owner_id = (select auth.uid())));

create policy "owners read own messages" on messages
  for select to authenticated
  using (conversation_id in (
    select c.id from conversations c
    join businesses b on b.id = c.business_id
    where b.owner_id = (select auth.uid())
  ));