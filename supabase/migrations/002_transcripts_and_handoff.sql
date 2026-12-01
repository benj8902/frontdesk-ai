-- Handoff flag: which conversations need the owner's attention, and why
alter table conversations
  add column needs_followup boolean not null default false,
  add column followup_reason text;

-- Add token usage to a conversation in one atomic step
create or replace function add_conversation_usage(conv_id uuid, in_tokens int, out_tokens int)
returns void
language sql
as $$
  update conversations
  set input_tokens = input_tokens + in_tokens,
      output_tokens = output_tokens + out_tokens
  where id = conv_id;
$$;

-- Only the server's secret key may call it, not the public key
revoke execute on function add_conversation_usage(uuid, int, int) from public, anon, authenticated;

create index on conversations (business_id, needs_followup) where needs_followup;