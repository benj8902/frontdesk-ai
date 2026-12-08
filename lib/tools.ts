import type Anthropic from "@anthropic-ai/sdk";

export const tools: Anthropic.Tool[] = [
  {
    name: "save_lead",
    description:
      "Save a customer's contact details as a lead so the business owner can follow up. " +
      "Only call this after the customer has given their name and phone number AND confirmed " +
      "they want the owner to contact them. Never invent or guess any details. " +
      "Fill each field from the whole conversation, not just the latest message. " +
      "If a lead was already saved in this conversation and the customer adds details, call " +
      "save_lead again: put a newly given city or service in its own field and anything else " +
      "in notes; it updates the existing lead.",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Customer's name as they gave it" },
        phone: { type: "string", description: "Customer's phone number as they gave it" },
        address: {
          type: "string",
          description:
            "City or street address the customer gave anywhere in this conversation. " +
            "Empty string only if they never said where the job is.",
        },
        service: {
          type: "string",
          description: "Which service they want, e.g. driveway cleaning. Empty string if they haven't said.",
        },
        notes: { type: "string", description: "Useful details: size, timing, special requests" },
      },
      // address and service are required so the model must decide on them every call
      // instead of silently leaving them out; saveLead turns "" into null.
      required: ["name", "phone", "address", "service"],
      additionalProperties: false,
    },
  },
  {
    name: "flag_for_owner",
    description:
      "Flag this conversation for the business owner when the customer asks something you " +
      "cannot answer from the business info, such as an unlisted service, a policy question, " +
      "or a special request. Call it once per unanswered question, then tell the customer " +
      "the owner will follow up.",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        question: {
          type: "string",
          description: "The customer's question you couldn't answer, in one short sentence",
        },
      },
      required: ["question"],
      additionalProperties: false,
    },
  },
];