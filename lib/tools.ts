import type Anthropic from "@anthropic-ai/sdk";

export const tools: Anthropic.Tool[] = [
  {
    name: "save_lead",
    description:
      "Save a customer's contact details as a new lead so the business owner can follow up. " +
      "Only call this after the customer has given their name and phone number AND confirmed " +
      "they want the owner to contact them. Never invent or guess any details.",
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
];