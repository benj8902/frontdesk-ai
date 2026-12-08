# FrontDesk AI

![CI](https://github.com/benj8902/frontdesk-ai/actions/workflows/ci.yml/badge.svg)
![Evals](https://github.com/benj8902/frontdesk-ai/actions/workflows/evals.yml/badge.svg)

**An AI front desk for local service businesses.** It answers website visitors from the business's own prices, service area and policies, never invents a price, captures the lead, and emails the owner, all from one script tag on the business's site.

- **Try it:** [Sunshine Pressure Washing demo site](https://frontdesk-by-ben.vercel.app/demo.html) · [Gulf Coast Mobile Detailing demo site](https://frontdesk-by-ben.vercel.app/demo-detailer.html) (same app, two businesses)
- **2-minute demo video:** _coming soon_
- **Built with:** Next.js · TypeScript · Claude API (tool use) · Supabase Postgres + Auth + RLS · Vercel · Playwright · GitHub Actions · Sentry

<p>
  <img src="docs/screenshots/chat-mobile.png" alt="Customer chatting with the assistant on a phone" width="250" />
  <img src="docs/screenshots/lead-email.png" alt="Lead alert email the owner receives" width="250" />
</p>

## What it does

- **Answers from real business data:** services, price ranges, service area, hours and policies. Questions it can't answer are flagged for the owner instead of guessed.
- **Captures leads with tool use:** the model calls `save_lead` when it has a name and a valid phone number; the server validates it, saves it to Postgres, and emails the owner. Later details update the same lead instead of creating a duplicate.
- **One-line install:** a script tag adds a chat bubble to any website.
- **Owner dashboard:** leads with status tracking, full chat transcripts, and a "needs follow-up" list of questions the bot handed off.
- **Multi-tenant:** one deployment serves many businesses, and each owner sees only their own data.

![Owner dashboard](docs/screenshots/dashboard.png)

## Architecture

```mermaid
flowchart LR
  V["Visitor on a business's website"] -->|"widget.js"| E["/embed/[slug] (iframe)"]
  E -->|"POST /api/chat"| API["Next.js API route (Vercel)"]
  API --> RL[("Rate limits")]
  API --> C["Claude Haiku<br/>tools: save_lead, flag_for_owner"]
  API --> DB[("Supabase Postgres<br/>businesses, conversations,<br/>messages, leads")]
  API --> R["Resend: lead email to owner"]
  O["Business owner"] -->|"login"| D["/dashboard"]
  D -->|"queries as the owner (RLS)"| DB
  API -.->|"errors"| S["Sentry"]
```

**How a message flows:** the widget loads `/embed/<business-slug>` in an iframe. Each message goes to `/api/chat`, which rate limits it, looks up the business by slug, loads the conversation history from Postgres, and calls Claude with the business info and two tools. Tool calls run on the server (`save_lead` validates and saves; `flag_for_owner` marks the conversation for follow-up), and the turn, token usage and cost are saved. The business logic lives in `lib/chat.ts`, separate from the HTTP route, so the evals run the exact production code path.

## Add it to any website

```html
<script src="https://frontdesk-by-ben.vercel.app/widget.js" data-business="sunshine" defer></script>
```

`data-business` picks the business. Optional: `data-color="#16a34a"` to match the site's brand. The chat runs in an iframe, so it never clashes with the host site's code or styles, and it only loads on the first click.

## How it's tested

- **Evals (the model's behavior):** 28 cases (23 behavior + 5 prompt-injection) run as real multi-turn conversations through the production code path. Code checks verify replies, tool calls, and what actually landed in the database; an LLM judge (Claude Sonnet) grades each reply against a per-case rubric and sees which tools the bot called, so it can tell a true "I've flagged this" from an invented one. Run with `npm run evals`.
  - Baseline was 24/26. The judge caught a reply cut off mid tool call (`max_tokens`) and a false "I passed your note along" claim from a missing feature. Fixed both; now 26/26.
  - A demo run lost a customer's city. A new eval that checks the saved row reproduced it (failing 2 of 3 runs): the model sometimes left `address` out of `save_lead` while telling the customer it was saved. Making `address` and `service` required fields fixed it; now 28/28.
- **End-to-end (the UI):** Playwright tests on desktop Chrome and an iPhone 14 viewport. `/api/chat` is mocked with `page.route`, so the tests are fast, free and need no API keys. They cover answers rendering, the conversation and business round-trip, error recovery, blank-message blocking, the input limit, and the mobile layout. Run with `npm run test:e2e`.
- **CI (GitHub Actions):** every push runs the type check and Playwright against a production build. Pushes to `main` that change the bot's code also run the full eval suite against the real model, and the build fails below a 90% pass rate. CI has its own API keys, stored as GitHub secrets.
- **Not automated:** viewport-height behavior behind Safari's address bar can't be reproduced in emulation, so it's checked by hand on a real iPhone before releases.

<img src="docs/screenshots/e2e-report.png" alt="Playwright report: all tests passing on desktop and mobile" width="600" />

## Security & access

- **Tenant isolation:** every table carries `business_id`. Conversations are matched on both id and business, so one tenant can never continue another's chat.
- **Row-level security:** the dashboard queries Postgres as the logged-in owner, and RLS policies return only that owner's business, leads, conversations and messages. A column-level grant lets owners change only a lead's status. The public key returns nothing on its own.
- **Least privilege:** the secret database key is used only in server-only modules. The owner's email is never put in the model's prompt. Owner sign-ups are disabled; owners are added manually.
- **Abuse and cost limits:** `/api/chat` is rate limited per visitor (15 messages / 5 min, using a hashed IP) and globally (300 / day) as a cost circuit-breaker, enforced atomically in Postgres. Messages are capped at 500 characters and 20 per conversation.
- **Clickjacking:** only `/embed` pages may be framed. Every other page, including the dashboard, sends `frame-ancestors 'none'`.
- **Monitoring:** Sentry error tracking, with personal data and session replay turned off.

## Decisions and lessons

[`docs/DECISIONS.md`](docs/DECISIONS.md) is a dated log of what was built, why, and what broke along the way.

## Out of scope (for now)

- Phone or voice answering
- Taking payment for the customer's job
- Booking appointments without the owner confirming
- Languages other than English

## Roadmap

- [x] Chat that answers only from the business's own info
- [x] Lead capture with tool use, owner email alerts
- [x] Server-side transcripts, handoff flags, and cost tracking
- [x] Eval suite with LLM judge and prompt-injection cases
- [x] Playwright E2E and CI with an eval pass-rate gate
- [x] Owner login, dashboard, transcripts and row-level security
- [x] Embeddable widget, rate limiting, error tracking
- [x] Multi-tenant: second business live
- [ ] Demo video and first pilot businesses
- [ ] v2: retrieval (RAG) vs. full context, measured with evals; Stripe billing; photo-based estimates

## Run it locally

Requires Node 22+, a Claude API key and a Supabase project.

```bash
git clone https://github.com/benj8902/frontdesk-ai.git
cd frontdesk-ai
npm install
```

Create `.env.local`:

```
ANTHROPIC_API_KEY=...
SUPABASE_URL=https://<project>.supabase.co
SUPABASE_SECRET_KEY=...
SUPABASE_PUBLISHABLE_KEY=...
RESEND_API_KEY=...        # optional: lead emails are skipped without it
EVAL_BUSINESS_ID=...      # only for npm run evals
```

Run the SQL files in `supabase/migrations/` in order, then `supabase/seed.sql` and `supabase/seed_detailer.sql`. Then:

```bash
npm run dev          # http://localhost:3000
npm run test:e2e     # Playwright
npm run evals        # model evals (uses the API)
```
