import { getBusiness, type Business } from "@/lib/business";
import { handleMessage } from "@/lib/chat";
import { checkRateLimit } from "../../../lib/rate-limit";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const limit = await checkRateLimit(ip);
  if (!limit.ok) {
    return Response.json(
      {
        error: limit.reason === "ip"
          ? "You're sending messages too fast. Please wait a few minutes and try again."
          : "Our chat is very busy right now. Please call us instead.",
      },
      { status: 429, headers: { "Retry-After": "300" } }
    );
  }
  let business: Business;
  try {
    business = await getBusiness(process.env.BUSINESS_ID!);
  } catch (err) {
    console.error(err);
    return Response.json({ error: "The assistant is unavailable right now." }, { status: 500 });
  }

  const body = (await req.json()) as { conversationId?: string; message?: string };
  const result = await handleMessage({ business, conversationId: body.conversationId, message: body.message });

  if (!result.ok) {
    return Response.json({ error: result.error, conversationId: result.conversationId }, { status: result.status });
  }
  return Response.json({ answer: result.answer, conversationId: result.conversationId, leadSaved: result.leadSaved });
}