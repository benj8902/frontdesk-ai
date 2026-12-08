import type { Metadata } from "next";
import Chat from "./chat";

export const metadata: Metadata = {
  title: "Sunshine Pressure Washing | FrontDesk AI",
};

// The demo landing page for the flagship business. It stays static (no database
// call) so it loads instantly and the E2E tests can run without Supabase.
// Widget embeds load any business by slug at /embed/[slug].
export default function Home() {
  return <Chat slug="sunshine" name="Sunshine Pressure Washing" />;
}
