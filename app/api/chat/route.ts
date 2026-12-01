import { getBusiness, type Business } from "@/lib/business";
import { handleMessage } from "@/lib/chat";

export async function POST(req: Request) {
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