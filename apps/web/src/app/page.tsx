"use client";

import { useEffect, useState } from "react";
import { ai, supabase } from "@/lib/clients";

export default function Home() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUserEmail(data.session?.user.email ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      setUserEmail(session?.user.email ?? null),
    );
    return () => data.subscription.unsubscribe();
  }, []);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  const signIn = () =>
    run(async () => {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    });

  const signUp = () =>
    run(async () => {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      setError("Conta criada. Se o projeto exigir confirmação, confira seu e-mail.");
    });

  const ask = () => run(async () => setAnswer(await ai.ask(prompt)));

  return (
    <main>
      <h1>{process.env.NEXT_PUBLIC_APP_NAME ?? "app-base"}</h1>

      {!userEmail ? (
        <section style={{ display: "grid", gap: 8 }}>
          <input placeholder="e-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input
            placeholder="senha"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <div style={{ display: "flex", gap: 8 }}>
            <button disabled={busy} onClick={signIn}>Entrar</button>
            <button disabled={busy} onClick={signUp}>Criar conta</button>
          </div>
        </section>
      ) : (
        <section style={{ display: "grid", gap: 8 }}>
          <p>
            Logado como <b>{userEmail}</b>{" "}
            <button onClick={() => supabase.auth.signOut()}>Sair</button>
          </p>
          <textarea
            rows={3}
            placeholder="Pergunte algo para a IA"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
          <button disabled={busy || !prompt.trim()} onClick={ask}>
            {busy ? "Pensando..." : "Perguntar"}
          </button>
          {answer && <pre style={{ whiteSpace: "pre-wrap" }}>{answer}</pre>}
        </section>
      )}

      {error && <p style={{ color: "crimson" }}>{error}</p>}
    </main>
  );
}
