import { useRouter } from "expo-router";
import { FlatList, Pressable, Text, View } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { useActivitySession } from "@/lib/activity-session";

export default function ActivityHistoryScreen() {
  const router = useRouter();
  const { completedActivities } = useActivitySession();
  return <ScreenContainer edges={["top", "bottom", "left", "right"]}>
    <FlatList data={[...completedActivities].reverse()} keyExtractor={(record) => record.operationId}
      contentContainerStyle={{ padding: 20, gap: 16 }}
      ListHeaderComponent={<View style={{ gap: 12 }}><Pressable accessibilityRole="button" onPress={() => router.replace("/")} style={{ padding: 14, backgroundColor: "#E3F1EC", borderRadius: 12 }}><Text style={{ fontSize: 18, color: "#0F766E" }}>返回首頁</Text></Pressable><Text style={{ fontSize: 25, fontWeight: "800", color: "#17312D" }}>活動歷史</Text><Text style={{ fontSize: 16, lineHeight: 24 }}>PlayerHistory、MatchHistory 與活動摘要均保留於本機，不自動刪除。</Text></View>}
      ListEmptyComponent={<Text style={{ padding: 24, fontSize: 18 }}>尚無已驗證完成紀錄。舊活動未被刪除或自動轉換。</Text>}
      renderItem={({ item }) => <View testID={`history-${item.activityId}`} style={{ backgroundColor: "white", borderColor: "#C8DED7", borderWidth: 1, borderRadius: 16, padding: 18, gap: 10 }}>
        <Text style={{ fontSize: 20, fontWeight: "800", color: "#17312D" }}>{item.completedAt.slice(0, 10)} · {item.summary.participantCount} 位 · 四輪完成</Text>
        <Text selectable style={{ fontSize: 13, color: "#5D716D" }}>{item.activityId}</Text>
        <Text style={{ fontSize: 16, lineHeight: 24 }}>PlayerHistory：{item.players.map((p) => p.name).join("、")}</Text>
        <Text style={{ fontSize: 16 }}>MatchHistory：{item.summary.matchResultsSnapshot.length} 場</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="查看歷史比分" onPress={() => router.push({ pathname: "/activity-complete", params: { id: item.operationId } } as never)} style={{ backgroundColor: "#0F766E", borderRadius: 12, padding: 16 }}><Text style={{ color: "white", fontSize: 17 }}>查看歷史比分與分組證據</Text></Pressable>
      </View>} />
  </ScreenContainer>;
}
