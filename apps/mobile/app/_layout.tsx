import { Stack } from "expo-router";

export default function Layout() {
  return <Stack screenOptions={{ title: process.env.EXPO_PUBLIC_APP_NAME ?? "Profile Gamer" }} />;
}
