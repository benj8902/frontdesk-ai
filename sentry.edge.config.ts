// This file configures the initialization of Sentry for edge features (middleware, edge routes, and so on).
// The config you add here will be used whenever one of the edge features is loaded.
// Note that this config is unrelated to the Vercel Edge Runtime and is also required when running locally.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: "https://51b748b14b787577d6864878bbac9463@o4512562116689920.ingest.us.sentry.io/4512562141069312",

  // Turns off collection of data that could identify users. Adjust per category:
  // https://docs.sentry.io/platforms/javascript/configuration/options/#dataCollection
    // Chats contain customer names and phone numbers. Collect only what's needed to debug.
    dataCollection: {
      userInfo: false,                          // no IP addresses or user identity
      cookies: false,
      httpHeaders: {
        request: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
        response: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
      },
      httpBodies: [],                           // no request/response bodies (chat messages)
      urlQueryParams: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
      genAI: { inputs: false, outputs: false }, // no prompts or Claude replies
      databaseQueryData: false,
      stackFrameVariables: false,               // local variables could hold customer messages
    },
});
