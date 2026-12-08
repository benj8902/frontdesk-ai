// Shown instantly inside the widget while the business is looked up.
// Next.js wraps the page in a Suspense boundary using this file, which Cache Components requires
// for pages that wait on request-time data.
export default function Loading() {
  return (
    <div className="flex h-dvh items-center justify-center bg-white dark:bg-[#121418]" aria-label="Loading chat">
      <div className="flex gap-1.5">
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            aria-hidden="true"
            className="h-2 w-2 animate-bounce rounded-full bg-gray-300 dark:bg-gray-600"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </div>
    </div>
  );
}
