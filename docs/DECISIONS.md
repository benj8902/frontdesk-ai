# FrontDesk AI: Decisions and Progress Log

A dated record of what was built, the decisions behind it, and what I learned. Newest sprint review at the bottom.

**Live demo:** https://frontdesk-by-ben.vercel.app

---

## 2026-11-20: Project kickoff

**Decision:** Build an AI front-desk assistant for local service businesses (pressure washing, detailing, HVAC) as a portfolio project that could also become a paid product.
**Stack:** Next.js + TypeScript, Claude API (Anthropic TypeScript SDK), later Supabase, Vercel and Resend.
**Why:** One language from front end to back end, a free hosting path, and a real business problem: small businesses miss leads when nobody answers the website chat.

**Decision:** Keep the API key server-side only, in `.env.local`, excluded by `.gitignore`.
**Why:** The repo is public. The browser never talks to Claude directly; only the server route does.

**Decision:** Cap spending before writing features: small prepaid credit, auto-reload off, monthly spend limit, scoped API keys with expiration.
**Why:** A public endpoint that calls a paid API needs a known worst-case cost.

---

## 2026-11-21: First chat endpoint and golden evals

**Built:** `/api/chat` route that answers from a sample business (Sunshine Pressure Washing) with a system prompt of rules: answer only from the business info, quote only listed price ranges, politely decline services the business doesn't offer, ignore requests to change the rules.

**Decision:** Validate input before calling the API (empty or over 500 characters returns 400) and cap `max_tokens`.
**Why:** Rejecting bad input early costs nothing; a capped reply caps cost.

**Bug:** Some questions returned a blank answer.
**Cause:** The model sometimes returns a thinking block before the text block, and the code only read the first block.
**Fix:** Collect all text blocks by type, plus a safe fallback reply so a customer never sees an empty response.
**Lesson:** Don't assume an API response has one fixed shape.

**Built:** `evals/golden.md`, a hand-written golden set of customer questions with expected behavior, including traps (price bait, prompt injection, unlisted services, pushing after a no). 13 of 13 passing.

---

## 2026-11-24: Multi-turn chat and first deployment

**Built:** Conversation history (chat bubbles, loading and error states, auto-scroll), with a 20-message cap and 500-character message limit enforced on the server. Failed sends are undone and the text restored so the customer can retry.

**Decision:** Run `npm run build` locally before the first deploy.
**Why:** Production builds are stricter than dev mode; catching errors locally is faster than debugging a failed deploy.

**Decision:** Use a separate production API key, stored only as a Vercel environment variable scoped to Production.
**Why:** Either key can be revoked without breaking the other, and production usage is tracked separately.

**Shipped:** Live on Vercel at frontdesk-by-ben.vercel.app, redeploying automatically on every push to `main`.

**Fixes from phone testing:** Used `h-dvh` instead of `h-screen` so the input isn't hidden behind mobile browser bars; 16px input text so iPhones don't zoom on tap; fixed the default page title and button contrast in dark mode.

**Known gap (fixed 2026-12-01):** The server trusted chat history sent by the browser, so earlier assistant replies could be faked.

---

## 2026-11-30: Supabase data layer

**Built:** Postgres schema with `businesses`, `conversations`, `messages` and `leads`. Business info now loads from the database instead of a code file.

**Decisions:**
- **Multi-tenant from day one:** every table carries a `business_id`.
- **UUID primary keys** so IDs can't be guessed by counting.
- **Foreign keys and cascades:** deleting a business removes its data; a lead survives if its transcript is deleted.
- **Check constraints** (message role, lead status) as a database-level safety net.
- **Row-level security enabled on every table.** The server uses the Supabase secret key, kept server-side behind an `import "server-only"` guard.
- **`owner_email` is never selected into the AI prompt.** Only fetch what the model needs.
- **Skipped the Supabase GitHub integration for now;** SQL migrations are saved in `supabase/migrations/` so the schema is still version-controlled.

**Bugs:** A misspelled environment variable name (the `!` non-null assertion hid it) and a Supabase URL with an extra path segment. Both caught through clear error logging.
**Lesson:** Add environment variables in Vercel before pushing code that needs them.

---

## 2026-11-30: Lead capture with tool use

**Built:** A `save_lead` tool. Claude collects name, phone, city and service one or two details at a time, reads them back, and calls the tool only after the customer confirms.

**Decisions:**
- **`strict: true` schema** so tool calls always have the right shape.
- **Server-side validation anyway:** strict mode guarantees shape, not meaning. Phone numbers are normalized to 10 digits; missing names are rejected.
- **Errors returned to Claude with instructions** (`is_error: true`, "ask the customer to confirm it") so it can recover.
- **Tool loop capped at 3 rounds** so a retrying model can't loop forever.
- **Internal lead IDs never reach the customer.**

**Tested:** Happy path, invalid phone, customer declining to share a number, and changing details during confirmation. All passed.

---

## 2026-11-30: Owner email alerts

**Built:** A plain-text email to the owner when a lead is saved, sent through Resend.

**Decisions:**
- **Sending-only API key** (least privilege).
- **Plain text, not HTML,** because lead details are typed by customers.
- **Save the lead first, then email (graceful degradation).** If email fails, the lead is safe and the failure is logged.

**Note:** Until a domain is verified, Resend's test mode only delivers to the account's own email address.

---

## 2026-12-01: Server-side history, handoff flags and cost tracking

**Decision:** The browser now sends only `{ conversationId, message }`. The server loads history from the database and saves each turn only after a successful answer.
**Why:** Closes the faked-history gap, gives owners full transcripts, and makes the server the single source of truth.

**Built:**
- **`flag_for_owner` tool** marks conversations the bot couldn't answer, with the question attached (the future "unanswered questions" list).
- **Duplicate lead protection across the whole conversation;** each lead is linked to its conversation.
- **Conversation IDs only work for their own business;** unknown or malformed IDs start a fresh conversation.
- **Token usage** from every API call (including tool rounds) is added with an atomic Postgres function, avoiding a read-modify-write race, and recorded in a `finally` block so failed requests still count. Execute permission is revoked from public roles.

**Measured:** A full lead conversation used 13,221 input and 767 output tokens, about **$0.0017** on Claude Haiku 5.5 ($0.10 / $0.50 per million tokens).
**Takeaway:** API cost is negligible (about $1.71 per 1,000 conversations). Pricing should be based on the value of a lead, not on model cost.

**Evals:** 21 golden cases, all passing.

---

## Parked ideas (not committed)

- **Restore a customer's chat after refresh:** store the conversation ID in `localStorage` and reload messages; decide how long chats should persist.
- **Prompt caching:** cache the system prompt and business info to cut repeated input cost by about 90%.
- **Custom domain and verified email sender** once pitching to real businesses.

---

## Sprint 1 review (2026-11-30 to 2026-12-01)

**Shipped:** Supabase schema and migrations, `save_lead` tool use, owner email alerts, server-side history, `flag_for_owner` handoff, per-conversation token tracking, duplicate lead protection, 21 passing golden cases, all live in production.

**What surprised me:**
- How cheap it is to run: about two-tenths of a cent per lead conversation.
- How well confirm-before-save worked on the first try once the tool description and system prompt agreed.
- How many bugs came from configuration (environment variable names, URLs) rather than code.

**What I'd do differently:**
- Add environment variables in Vercel before pushing code that depends on them.
- Edit files in one place (laptop or GitHub), not both, to avoid push rejections.

**Sprint 2 risks:**
- Evals cost money per run, so they need to run on `main` only, with a pass-rate threshold rather than 100%.
- Supabase Auth and row-level security policies are new; budget extra time for the owner login day.

---

## 2026-12-08: Multi-tenancy, and the lead that lost its city

**Built:** business slugs, `/embed/[slug]`, and a second business (Gulf Coast Mobile Detailing) with its own owner login. README rewritten with an architecture diagram and screenshots.

**Bug:** while rehearsing the demo video, a lead saved without its city even though the customer gave it and the bot confirmed it.
**Evidence first:** the city wasn't in `notes` either. I added a log of which fields each `save_lead` call sent (names only, no customer data) and an eval check on the saved database row, then wrote a case matching the real chat: name and phone in one message, the city alone in the next. It failed 2 of 3 runs; the model left `address` out of the tool call and still told the customer "your request in Largo is saved."
**Fix:** made `address` and `service` required in the tool schema (empty string if not given; the server stores null), and told the model to fill fields from the whole conversation. Case passes 5/5 and the full suite went 26/28 to 28/28.

**Judge fixes along the way:** the judge only saw text, so it graded a true "I've flagged this" as invented. It now sees each turn's tool calls. It then misread a second `save_lead` as a duplicate, so lead counts and fields are left to code checks and the judge grades only the reply. A string check that matched a refusal ("can't confirm $50") was narrowed to phrases that mean acceptance.

**Lesson:** a scripted multi-turn eval can't follow a bot that asks its own clarifying questions. Planned: a simulated customer (an LLM playing the user with a goal) for those flows.

