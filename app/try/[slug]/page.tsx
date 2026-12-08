import type { Metadata } from "next";
import Script from "next/script";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getBusinessBySlug } from "@/lib/business";

// Personal demo pages for pilot outreach: /try/<slug>. Not indexed by search engines.
export const metadata: Metadata = {
  title: "Your FrontDesk AI demo",
  robots: { index: false, follow: false },
};

export default async function TryPage({ params }: PageProps<"/try/[slug]">) {
  await connection();
  const { slug } = await params;
  const business = await getBusinessBySlug(slug);
  if (!business) notFound();

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-6 leading-relaxed">
      <p className="text-sm uppercase tracking-wide text-gray-500">A demo prepared for</p>
      <h1 className="text-3xl font-semibold">{business.name}</h1>

      <p>
        This is an AI front desk set up with {business.name}&apos;s public information: services,
        service area, hours and policies. Open the chat bubble in the bottom-right corner and ask it
        what your customers ask you.
      </p>

      <ul className="list-disc space-y-1 pl-5">
        <li>It answers only from your information and never makes up a price.</li>
        <li>Anything it can&apos;t answer gets flagged for you instead of guessed.</li>
        <li>When a customer wants a quote, it collects their name, phone and city and emails you the lead.</li>
        <li>Adding it to your website is one line of code.</li>
      </ul>

      <p className="rounded-lg border bg-gray-50 p-4 text-sm text-gray-600 dark:bg-transparent">
        Demo only. Not affiliated with or endorsed by {business.name}. Nothing typed here reaches
        real customers. Built by Ben Jacobs, based in Clearwater.
      </p>

      <Script src="/widget.js" data-business={business.slug} strategy="afterInteractive" />
    </main>
  );
}
