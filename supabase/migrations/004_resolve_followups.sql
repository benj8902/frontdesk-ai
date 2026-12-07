-- Owners can clear the follow-up flag on their own conversations, and nothing else
create policy "owners update own conversations" on conversations
  for update to authenticated
  using (business_id in (select id from businesses where owner_id = (select auth.uid())))
  with check (business_id in (select id from businesses where owner_id = (select auth.uid())));
revoke update on conversations from authenticated;
grant update (needs_followup) on conversations to authenticated;