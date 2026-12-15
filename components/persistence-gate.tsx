import { Redirect, useSegments } from "expo-router";
import type { PropsWithChildren } from "react";
import { Pressable, Text, View } from "react-native";
import { useActivitySession } from "@/lib/activity-session";

export function PersistenceGate({ children }: PropsWithChildren) {
  const { persistenceStatus, persistenceMessage, retryPersistence } = useActivitySession();
  const segments = useSegments();
  if (["demo", "recommendation", "admin-banner", "oauth", "feedback"].includes(String(segments[0]))) return <Redirect href="/" />;
  const blocked = persistenceStatus === "loading" || persistenceStatus === "blocked" || persistenceStatus === "error";
  return <View style={{ flex: 1 }}>
    <View style={{ backgroundColor: blocked ? "#FFF4DA" : "#E7F4EE", padding: 12, paddingTop: 28 }}>
      <Text accessibilityLiveRegion="polite" testID="persistence-status" style={{ color: "#17312D", fontSize: 16, fontWeight: "700" }}>{persistenceStatus === "saving" ? "正在保存及讀回驗證…" : persistenceMessage || "正在讀取本機資料…"}</Text>
      {blocked && persistenceStatus !== "loading" ? <Pressable accessibilityRole="button" accessibilityLabel="重試本機資料" testID="retry-persistence" onPress={() => { void retryPersistence(); }} style={{ backgroundColor: "#0F766E", padding: 14, borderRadius: 12, marginTop: 8 }}><Text style={{ color: "white", fontSize: 17, fontWeight: "700" }}>重試本機資料（不清除原件）</Text></Pressable> : null}
    </View>
    {blocked ? <View style={{ padding: 24 }}><Text style={{ fontSize: 18, lineHeight: 28 }}>資料尚未驗證，暫停修改與完成活動。請保留本機資料；不要清除儲存空間或重新安裝。</Text></View> : children}
  </View>;
}
