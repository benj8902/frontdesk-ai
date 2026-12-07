# FrontDesk AI

![CI](https://github.com/benj8902/frontdesk-ai/actions/workflows/ci.yml/badge.svg)
![Evals](https://github.com/benj8902/frontdesk-ai/actions/workflows/evals.yml/badge.svg)

**Live demo:** https://frontdesk-by-ben.vercel.app

## Add it to any website

```html
<script src="https://frontdesk-by-ben.vercel.app/widget.js" defer></script>
```

One script tag adds a chat bubble that opens the assistant in an iframe, so it never clashes with the host site's code or styles. The iframe loads only on first click. Only `/embed` may be framed (`frame-ancestors *`). Every other page, including the owner dashboard, sends `frame-ancestors 'none'` to block clickjacking. Optional: `data-color="#16a34a"` to match the site's brand.

An AI front-desk assistant for local service businesses. It answers customer questions from the business's own information, collects job details, and gets the lead to the owner without ever making up a price.

> **Status:** in active development (started Nov 2026). This README doubles as the spec. Items marked *(planned)* aren't built yet.

## The problem

Small service businesses (pressure washing, auto detailing, HVAC, lawn care) lose leads because nobody answers the website chat or phone while the owner is on a job or after hours. Generic chatbots make it worse: they can't answer real questions about the business, or they confidently invent prices and services the business doesn't offer.

## Who it's for

- **Owners** of 1–10 person local service businesses who want more booked jobs without hiring a receptionist.
- **Their website visitors**, who want a fast, accurate answer: Do you serve my area? Roughly what does it cost? When can you come out?

## MVP features

- Answers only from the business's own info: services, service area, hours, price ranges, policies
- Never invents prices or services; anything it can't answer gets an honest "the owner will follow up"
- Embeddable chat widget a business adds to its site with one script tag *(planned)*
- Collects lead details (name, phone, address, service, notes) and saves them *(planned)*
- Emails the owner when a new lead comes in *(planned)*
- Owner dashboard: leads, transcripts, and the questions the bot couldn't answer *(planned)*
- Multi-tenant: each business sees only its own data *(planned)*

## Security & access

- **Owner dashboard:** `/dashboard` sits behind Supabase Auth. Sign-ups are disabled, and owners are added manually.
- **Row-level security:** Postgres RLS limits each owner to their own business's leads and conversations. A column-level grant lets owners change only a lead's status.
- **Least privilege:** dashboard queries run as the logged-in user. The secret key is used only by server code that needs it (chat and lead capture). The public key returns nothing on its own.
- **Abuse and cost limits:** `/api/chat` is rate limited per visitor (15 messages / 5 min, using a hashed IP) and globally (300 / day) as a cost circuit-breaker, enforced atomically in Postgres. Messages are capped at 500 characters and 20 per conversation.
- **Monitoring:** Sentry error tracking, with personal data and session replay turned off.

## How it's tested

- **Evals:** 26 cases (21 behavior + 5 prompt-injection) run as real multi-turn conversations through the production code path, graded by code checks plus an LLM judge (Claude Sonnet) against a per-case rubric. Run with `npm run evals`.
  - Baseline was 24/26. The judge caught a reply cut off mid tool call (`max_tokens`) and a false "I passed your note along" claim from a missing feature. Fixed both; now 26/26.
- **End-to-end (Playwright):** 6 tests covering the chat UI on desktop Chrome and an iPhone 14 viewport. `/api/chat` is faked with `page.route`, so the tests are fast, free and don't need API keys. They cover answers rendering, conversation ID round-trip, error recovery, blank-message blocking, the input limit, and the mobile layout fitting the screen. Run with `npm run test:e2e`.
- **CI (GitHub Actions):** every push runs the type check and Playwright tests. Pushes to `main` that change the bot's code also run the full eval suite against the real model, and the run fails if the pass rate drops below 90%. CI uses its own API keys, stored as GitHub secrets.

## Stack

Next.js + TypeScript · Claude API (Anthropic TypeScript SDK) · Supabase (Postgres, auth, pgvector) · Vercel · Resend · Playwright · GitHub Actions

## Out of scope (for now)

- Phone or voice answering
- Taking payment for the customer's job
- Booking appointments without the owner confirming
- Training or fine-tuning models
- Languages other than English

## Roadmap

- [x] Project setup and first Claude API call
- [x] Chat endpoint that answers from a sample business
- [x] Conversation history
- [x] First deployment on Vercel
- [x] Lead capture with tool use (save_lead -> Postgres)
- [x] Owner email alert for new leads
- [x] Server-side transcripts, handoff flags, and cost tracking
- [x] Eval suite and Playwright E2E tests running in CI
- [x] Owner login, dashboard, and row-level security
- [ ] Embeddable widget, hardening, demo video
- [ ] v2: retrieval (RAG) vs. full context, measured with evals; Stripe billing; photo-based estimates

## Run it locally

Requires Node 20.19 or newer (22 LTS recommended) and a Claude API key.

```bash
git clone https://github.com/benj8902/frontdesk-ai.git
cd frontdesk-ai
npm install
echo "ANTHROPIC_API_KEY=your-key-here" > .env.local
npm run dev
```

Then open http://localhost:3000.
