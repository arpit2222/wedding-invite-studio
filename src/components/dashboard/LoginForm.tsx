"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginForm() {
  const router = useRouter();
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  return (
    <form
      className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm ring-1 ring-stone-200"
      onSubmit={async (e) => {
        e.preventDefault();
        const res = await fetch("/api/login", { method: "POST", body: JSON.stringify({ key }) });
        if (res.ok) router.push("/dashboard");
        else setError((await res.json()).error ?? "Sign-in failed");
      }}
    >
      <h1 className="text-xl font-semibold text-stone-900">Studio dashboard</h1>
      <p className="mt-1 text-sm text-stone-500">Enter the admin key set on this server.</p>
      <input
        type="password"
        value={key}
        onChange={(e) => setKey(e.target.value)}
        className="mt-6 w-full rounded-lg border border-stone-300 px-3 py-2"
        placeholder="Admin key"
        autoFocus
      />
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      <button className="mt-4 w-full rounded-lg bg-stone-900 py-2 font-medium text-white">Sign in</button>
    </form>
  );
}
