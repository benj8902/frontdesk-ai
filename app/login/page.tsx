"use client";
import { useActionState } from "react";
import { login } from "./actions";

export default function LoginPage() {
  const [error, formAction, pending] = useActionState(login, null);

  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <form action={formAction} className="w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-semibold">Owner login</h1>
        <label className="block">
          <span className="text-sm">Email</span>
          <input name="email" type="email" required autoComplete="email"
            className="mt-1 w-full rounded border px-3 py-2 text-base" />
        </label>
        <label className="block">
          <span className="text-sm">Password</span>
          <input name="password" type="password" required autoComplete="current-password"
            className="mt-1 w-full rounded border px-3 py-2 text-base" />
        </label>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button disabled={pending}
          className="w-full rounded bg-blue-600 py-2 text-white disabled:opacity-50">
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}