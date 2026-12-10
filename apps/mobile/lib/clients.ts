import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAiClient, createSupabaseClient } from "@app/core";

// O Expo só embute variáveis acessadas literalmente como process.env.EXPO_PUBLIC_X.
export const supabase = createSupabaseClient({
  url: process.env.EXPO_PUBLIC_SUPABASE_URL,
  anonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  storage: AsyncStorage,
  detectSessionInUrl: false,
});

export const ai = createAiClient(supabase);
