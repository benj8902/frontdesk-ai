import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getBusinessBySlug } from "@/lib/business";
import Chat, { DEFAULT_ACCENT } from "../../chat";

const HEX = /^#[0-9a-fA-F]{6}$/;

// The widget's iframe loads /embed/<slug>?color=%23RRGGBB. Rendered per request so a
// business's name and details are always current; unknown slugs get a 404.
export default async function EmbedPage({ params, searchParams }: PageProps<"/embed/[slug]">) {
  await connection();
  const { slug } = await params;
  const { color } = await searchParams;
  const business = await getBusinessBySlug(slug);
  if (!business) notFound();

  // Only a plain 6-digit hex is accepted, so the query string can't inject CSS
  const accent = typeof color === "string" && HEX.test(color) ? color : DEFAULT_ACCENT;

  return <Chat slug={business.slug} name={business.name} accent={accent} variant="embed" />;
}
