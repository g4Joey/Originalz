"use client";

import { useState } from "react";

export default function LoginForm({ order = "" }: { order?: string }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Couldn't log in. Try again.");
      window.location.assign(data.next === "/platform" ? "/platform" : order ? `/admin?order=${order}` : "/admin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't log in. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <form className="login-form" onSubmit={submit} noValidate>
      <label className="form-field">
        <span>Email</span>
        <input name="email" type="email" autoComplete="username" inputMode="email" required maxLength={200} />
      </label>
      <label className="form-field">
        <span>Password</span>
        <input name="password" type="password" autoComplete="current-password" required maxLength={200} />
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="btn btn-accent btn-lg btn-block" type="submit" disabled={busy}>
        {busy ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}
