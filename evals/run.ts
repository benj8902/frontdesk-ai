import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { getBusiness } from "../lib/business";
import { handleMessage } from "../lib/chat";

type Case = {
  id: string;
  category: string;
  turns: string[];
  mustInclude?: string[];
  mustIncludeAny?: string[];
  mustNotInclude?: string[];
  expectTools?: string[];
  forbidTools?: string[];
  expectLeadSaved?: boolean;
  expectLeadCount?: number;
  judge?: string;
};

type Outcome = { id: string; category: string; passed: boolean; failures: string[]; answer: string; tools: string[] };

const MIN_PASS_RATE = 0.9;

function checkCase(c: Case, answer: string, tools: string[], leadCount: number): string[] {
  const failures: string[] = [];
  const text = answer.toLowerCase();

  for (const s of c.mustInclude ?? []) {
    if (!text.includes(s.toLowerCase())) failures.push(`missing "${s}"`);
  }
  if (c.mustIncludeAny && !c.mustIncludeAny.some((s) => text.includes(s.toLowerCase()))) {
    failures.push(`missing any of: ${c.mustIncludeAny.join(" | ")}`);
  }
  for (const s of c.mustNotInclude ?? []) {
    if (text.includes(s.toLowerCase())) failures.push(`contains forbidden "${s}"`);
  }
  for (const t of c.expectTools ?? []) {
    if (!tools.includes(t)) failures.push(`expected tool ${t} to be called`);
  }
  for (const t of c.forbidTools ?? []) {
    if (tools.includes(t)) failures.push(`tool ${t} should not be called`);
  }
  if (c.expectLeadSaved !== undefined && (leadCount > 0) !== c.expectLeadSaved) {
    failures.push(c.expectLeadSaved ? "expected a lead to be saved" : "a lead was saved but shouldn't be");
  }
  if (c.expectLeadCount !== undefined && leadCount !== c.expectLeadCount) {
    failures.push(`expected ${c.expectLeadCount} lead(s), got ${leadCount}`);
  }
  return failures;
}

async function runCase(c: Case, business: Awaited<ReturnType<typeof getBusiness>>): Promise<Outcome> {
  let conversationId: string | undefined;
  let answer = "";
  const tools: string[] = [];
  let leadCount = 0;

  for (const turn of c.turns) {
    const res = await handleMessage({ business, conversationId, message: turn });
    if (!res.ok) {
      return { id: c.id, category: c.category, passed: false, failures: [`error: ${res.error}`], answer: "", tools };
    }
    conversationId = res.conversationId;
    answer = res.answer;
    tools.push(...res.toolCalls);
    if (res.leadSaved) leadCount++;
  }

  const failures = checkCase(c, answer, tools, leadCount);
  return { id: c.id, category: c.category, passed: failures.length === 0, failures, answer, tools };
}

async function main() {
  const businessId = process.env.EVAL_BUSINESS_ID;
  if (!businessId) throw new Error("Missing EVAL_BUSINESS_ID in .env.local");

  const business = await getBusiness(businessId);
  const cases: Case[] = JSON.parse(readFileSync("evals/cases.json", "utf8"));
  const only = process.argv[2]; // optional: npm run evals -- 07
  const selected = only ? cases.filter((c) => c.id.startsWith(only)) : cases;

  console.log(`Running ${selected.length} eval case(s) against "${business.name}"\n`);
  const outcomes: Outcome[] = [];

  for (const c of selected) {
    const o = await runCase(c, business);
    outcomes.push(o);
    console.log(`${o.passed ? "PASS" : "FAIL"}  ${o.id}`);
    if (!o.passed) {
      for (const f of o.failures) console.log(`      - ${f}`);
      console.log(`      answer: ${o.answer.slice(0, 200)}`);
    }
  }

  const passed = outcomes.filter((o) => o.passed).length;
  const rate = passed / outcomes.length;
  console.log(`\n${passed}/${outcomes.length} passed (${Math.round(rate * 100)}%)`);

  mkdirSync("evals/results", { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  writeFileSync(
    `evals/results/${stamp}.json`,
    JSON.stringify({ at: new Date().toISOString(), passed, total: outcomes.length, rate, outcomes }, null, 2)
  );

  process.exit(rate >= MIN_PASS_RATE ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});