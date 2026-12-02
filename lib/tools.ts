import type Anthropic from "@anthropic-ai/sdk";

export const tools: Anthropic.Tool[] = [
  {
    name: "save_lead",
    description:
      "Save a customer's contact details as a new lead so the business owner can follow up. " +
      "Only call this after the customer has given their name and phone number AND confirmed " +
      "they want the owner to contact them. Never invent or guess any details. " +
      "If a lead was already saved in this conversation and the customer adds details, call " +
      "save_lead again with the new details in notes; it updates the existing lead.",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Customer's name as they gave it" },
        phone: { type: "string", description: "Customer's phone number as they gave it" },
        address: { type: "string", description: "Service address or city, if given" },
        service: { type: "string", description: "Which service they want, e.g. driveway cleaning" },
        notes: { type: "string", description: "Useful details: size, timing, special requests" },
      },
      required: ["name", "phone"],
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