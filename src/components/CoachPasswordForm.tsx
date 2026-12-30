"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function CoachPasswordForm({ email, passwordSet }: { email: string; passwordSet: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(passwordSet);
  const [editing, setEditing] = useState(!passwordSet);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = event.currentTarget;
    const data = new FormData(form);
    const response = await fetch("/api/coach/password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        password: data.get("password"),
        confirm: data.get("confirm"),
      }),
    });
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(payload.error ?? "Could not save that password.");
      setBusy(false);
      return;
    }
    form.reset();
    setSaved(true);
    setEditing(false);
    setBusy(false);
    router.refresh();
  }

  if (saved && !editing) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted">Coach email: {email}.</p>
        <p className="rounded-2xl bg-paper px-3 py-3 text-sm text-forest ring-1 ring-line">
          Coach password is saved.
        </p>
        <button
          type="button"
          onClick={() => {
            setEditing(true);
            setError("");
          }}
          className="min-h-11 rounded-2xl bg-forest px-4 py-3 font-semibold text-white"
        >
          Change password
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <p className="text-sm text-muted">
        Coach email: {email}. {saved ? "Enter a new password to replace the saved one." : "Set a password before the app is opened without Grok Bot sign-in."}
      </p>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">New password</span>
        <input
          required
          name="password"
          type="password"
          minLength={8}
          autoComplete="new-password"
          className="w-full rounded-xl bg-paper px-3 py-3 ring-1 ring-line"
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Confirm password</span>
        <input
          required
          name="confirm"
          type="password"
          minLength={8}
          autoComplete="new-password"
          className="w-full rounded-xl bg-paper px-3 py-3 ring-1 ring-line"
        />
      </label>
      {error ? <p className="text-sm text-clay">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={busy}
          className="min-h-11 rounded-2xl bg-forest px-4 py-3 font-semibold text-white disabled:opacity-60"
        >
          {busy ? "Saving…" : saved ? "Update password" : "Set password"}
        </button>
        {saved ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setEditing(false);
              setError("");
            }}
            className="min-h-11 rounded-2xl px-4 py-3 font-semibold text-ink ring-1 ring-line disabled:opacity-60"
          >
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  );
}
