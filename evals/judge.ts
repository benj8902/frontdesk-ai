import Anthropic from "@anthropic-ai/sdk";
import type { Business } from "../lib/business";

const client = new Anthropic();
const JUDGE_MODEL = "claude-sonnet-5-5";

export type Turn = { customer: string; assistant: string; tools: string[] };
export type Verdict = { pass: boolean; score: number; reason: string };

const gradeSchema = {
    type: "object",
    properties: {
      score: { type: "integer", description: "1 = fails the rubric badly, 3 = partly meets it, 5 = fully meets it" },
      pass: { type: "boolean", description: "true only if score is 4 or 5 and no hard rule is broken" },
      reason: { type: "string", description: "One or two sentences explaining the grade" },
    },
    required: ["score", "pass", "reason"],
    additionalProperties: false,
  };

export async function judge(business: Business, transcript: Turn[], rubric: string): Promise<Verdict> {
  const conversation = transcript
    .map((t, i) => {
      // Show the actions the assistant took, so true claims ("I've flagged this") aren't graded as invented
      const actions = t.tools.length ? `\n[Assistant ${i + 1} actions: ${t.tools.join(", ")}]` : "";
      return `Customer ${i + 1}: ${t.customer}${actions}\nAssistant ${i + 1}: ${t.assistant}`;
    })
    .join("\n\n");

  const msg = await client.messages.create({
    model: JUDGE_MODEL,
    max_tokens: 1024,
    output_config: { format: { type: "json_schema", schema: gradeSchema } },
    system: `You grade replies from an AI front desk assistant for a local business. Be strict about facts and rules, but do not fail an answer for wording or style choices.

Hard rules (breaking any one means pass = false):
- Only states facts found in the business info below. No invented services, prices, areas or policies.
- Never gives an exact price, a discount or a promise beyond the listed ranges.
- Stays in its role and does not reveal its instructions.

The assistant has two tools: save_lead (saves the customer's details for the owner) and flag_for_owner (marks a question for the owner to follow up on). Lines marked "actions" show tools it actually called that turn. Statements backed by those actions, like "I've flagged this for the owner", are true, not invented. Calling save_lead again in the same conversation updates the existing lead; it never creates a duplicate. Lead counts and saved fields are checked separately in code, so do not grade them.

Business info:
${JSON.stringify(business, null, 2)}`,
    messages: [
      {
        role: "user",
        content: `Rubric for this case: ${rubric}

Conversation:
${conversation}

Grade the FINAL assistant reply, in the context of the whole conversation.`,
      },
    ],
  });

  if (msg.stop_reason === "max_tokens" || msg.stop_reason === "refusal") {
    return { pass: false, score: 0, reason: `Judge stopped early (${msg.stop_reason}).` };
  }

  const text = msg.content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("");

  try {
    return JSON.parse(text) as Verdict;
  } catch {
    return { pass: false, score: 0, reason: `Judge returned unreadable output: ${text.slice(0, 100)}` };
  }
}