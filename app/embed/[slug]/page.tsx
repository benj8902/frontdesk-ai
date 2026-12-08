import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getBusinessBySlug } from "@/lib/business";
import Chat from "../../chat";

// The widget's iframe loads /embed/<slug>. Rendered per request so a business's
// name and details are always current; unknown slugs get a 404.
//
// Allowed to block instead of streaming a shell: the lookup is one fast query, and
// blocking lets an unknown slug return a real 404 status (a streamed page has
// already sent 200 before notFound() runs).
export const instant = false;

export default async function EmbedPage({ params }: PageProps<"/embed/[slug]">) {
  await connection();
  const { slug } = await params;
  const business = await getBusinessBySlug(slug);
  if (!business) notFound();

  return <Chat slug={business.slug} name={business.name} />;
}
