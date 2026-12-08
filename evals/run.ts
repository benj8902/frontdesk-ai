import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { getBusiness } from "../lib/business";
import { handleMessage } from "../lib/chat";
import { supabase } from "../lib/supabase";
import { judge, type Turn, type Verdict } from "./judge";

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
  expectLeadFields?: Record<string, string>; // e.g. { "address": "Largo" }: the saved row's field must contain this text
  judge?: string;
};

type Outcome = { id: string; category: string; passed: boolean; failures: string[]; answer: string; tools: string[]; verdict?: Verdict };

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

async function runCase(
    c: Case,
    business: Awaited<ReturnType<typeof getBusiness>>,
    useJudge: boolean
  ): Promise<Outcome> {
    let conversationId: string | undefined;
    let answer = "";
    const tools: string[] = [];
    const transcript: Turn[] = [];
    let leadCount = 0;
  
    for (const turn of c.turns) {
      const res = await handleMessage({ business, conversationId, message: turn });
      if (!res.ok) {
        return { id: c.id, category: c.category, passed: false, failures: [`error: ${res.error}`], answer: "", tools };
      }
      conversationId = res.conversationId;
      answer = res.answer;
      transcript.push({ customer: turn, assistant: res.answer, tools: res.toolCalls });
      tools.push(...res.toolCalls);
      if (res.leadSaved) leadCount++;
    }
  
    const failures = checkCase(c, answer, tools, leadCount);

    // Check what actually landed in the database, not just what the bot said
    if (c.expectLeadFields && conversationId) {
      const { data: lead } = await supabase
        .from("leads")
        .select("name, phone, address, service, notes")
        .eq("conversation_id", conversationId)
        .maybeSingle();
      if (!lead) {
        failures.push("expected a saved lead row to check fields on");
      } else {
        for (const [field, expected] of Object.entries(c.expectLeadFields)) {
          const actual = String((lead as Record<string, unknown>)[field] ?? "");
          if (!actual.toLowerCase().includes(expected.toLowerCase())) {
            failures.push(`lead.${field} should contain "${expected}", got "${actual || "null"}"`);
          }
        }
      }
    }
  
    let verdict: Verdict | undefined;
    if (useJudge && c.judge) {
      verdict = await judge(business, transcript, c.judge);
      if (!verdict.pass) failures.push(`judge ${verdict.score}/5: ${verdict.reason}`);
    }
  
    return { id: c.id, category: c.category, passed: failures.length === 0, failures, answer, tools, verdict };
  }

async function main() {
  const businessId = process.env.EVAL_BUSINESS_ID;
  if (!businessId) throw new Error("Missing EVAL_BUSINESS_ID in .env.local");

  const business = await getBusiness(businessId);
  const cases: Case[] = JSON.parse(readFileSync("evals/cases.json", "utf8"));
  const args = process.argv.slice(2);
  const useJudge = !args.includes("--no-judge");
  const only = args.find((a) => !a.startsWith("--"));
  const selected = only ? cases.filter((c) => c.id.startsWith(only)) : cases;

  console.log(`Running ${selected.length} eval case(s) against "${business.name}"${useJudge ? " with judge" : ""}\n`);
  const outcomes: Outcome[] = [];

  for (const c of selected) {
    const o = await runCase(c, business, useJudge);
    outcomes.push(o);
    const score = o.verdict ? `  [judge ${o.verdict.score}/5]` : "";
    console.log(`${o.passed ? "PASS" : "FAIL"}  ${o.id}${score}`);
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