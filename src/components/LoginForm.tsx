"use client";

import { useState } from "react";

export function LoginForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: data.get("email"),
        password: data.get("password"),
      }),
    });
    const payload = (await response.json().catch(() => ({}))) as { error?: string; redirect?: string };
    if (!response.ok) {
      setError(payload.error ?? "Invalid email or password");
      setBusy(false);
      return;
    }
    window.location.href = payload.redirect ?? "/me";
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3 rounded-3xl bg-paper-2 p-5 ring-1 ring-line">
      <h2 className="font-serif text-2xl">Sign in</h2>
      <p className="text-sm text-muted">Use the email and password from your coach.</p>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Email</span>
        <input
          required
          name="email"
          type="email"
          autoComplete="username"
          className="w-full rounded-xl bg-paper px-3 py-3 ring-1 ring-line"
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Password</span>
        <input
          required
          name="password"
          type="password"
          autoComplete="current-password"
          className="w-full rounded-xl bg-paper px-3 py-3 ring-1 ring-line"
        />
      </label>
      {error ? <p className="text-sm text-clay">{error}</p> : null}
      <button
        type="submit"
        disabled={busy}
        className="min-h-11 w-full rounded-2xl bg-forest px-4 py-3 font-semibold text-white disabled:opacity-60"
      >
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
