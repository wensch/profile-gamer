import { useEffect, useState } from "react";
import { Button, ScrollView, Text, TextInput, View } from "react-native";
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

  const input = { borderWidth: 1, borderColor: "#999", borderRadius: 6, padding: 10 } as const;

  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 10 }}>
      {!userEmail ? (
        <View style={{ gap: 10 }}>
          <TextInput
            style={input}
            placeholder="e-mail"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <TextInput
            style={input}
            placeholder="senha"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          <Button title="Entrar" disabled={busy} onPress={signIn} />
          <Button title="Criar conta" disabled={busy} onPress={signUp} />
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          <Text>Logado como {userEmail}</Text>
          <Button title="Sair" onPress={() => supabase.auth.signOut()} />
          <TextInput
            style={[input, { minHeight: 80 }]}
            multiline
            placeholder="Pergunte algo para a IA"
            value={prompt}
            onChangeText={setPrompt}
          />
          <Button
            title={busy ? "Pensando..." : "Perguntar"}
            disabled={busy || !prompt.trim()}
            onPress={ask}
          />
          {answer ? <Text selectable>{answer}</Text> : null}
        </View>
      )}
      {error ? <Text style={{ color: "crimson" }}>{error}</Text> : null}
    </ScrollView>
  );
}
