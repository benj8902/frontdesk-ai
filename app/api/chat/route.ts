import { getBusinessBySlug, type Business } from "@/lib/business";
import { handleMessage } from "@/lib/chat";
import { checkRateLimit } from "../../../lib/rate-limit";

type ChatRequest = { business?: string; conversationId?: string; message?: string };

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

  let body: ChatRequest;
  try {
    body = (await req.json()) as ChatRequest;
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  // Which business is this chat for? The widget sends its public slug.
  // A conversationId from a different business is ignored by getOrCreateConversation,
  // so one tenant can never continue another tenant's conversation.
  let business: Business | null;
  try {
    business = await getBusinessBySlug(body.business ?? "");
  } catch (err) {
    console.error(err);
    return Response.json({ error: "The assistant is unavailable right now." }, { status: 500 });
  }
  if (!business) {
    return Response.json({ error: "Unknown business." }, { status: 404 });
  }

  const result = await handleMessage({ business, conversationId: body.conversationId, message: body.message });

  if (!result.ok) {
    return Response.json({ error: result.error, conversationId: result.conversationId }, { status: result.status });
  }
  return Response.json({ answer: result.answer, conversationId: result.conversationId, leadSaved: result.leadSaved });
}
