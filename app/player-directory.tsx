import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { useActivitySession } from "@/lib/activity-session";
import type { Player } from "@/lib/grouping";

export default function PlayerDirectoryScreen() {
  const router = useRouter();
  const { savedPlayers, todayPlayers, rosterConfirmed, addSavedPlayerToActivity, updatePlayer } = useActivitySession();
  const [editing, setEditing] = useState<Player | null>(null);
  const [name, setName] = useState("");
  const [level, setLevel] = useState("3");
  const [gender, setGender] = useState<"男" | "女">("女");
  const [notice, setNotice] = useState("");
  const players = [...new Map([...savedPlayers, ...todayPlayers].map((p) => [p.id, p])).values()];
  return <ScreenContainer edges={["top", "bottom", "left", "right"]}>
    <FlatList data={players} keyExtractor={(p) => p.id} contentContainerStyle={{ padding: 20, gap: 14 }}
      ListHeaderComponent={<View style={{ gap: 12 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="返回首頁" onPress={() => router.replace("/")} style={{ padding: 16, backgroundColor: "#E3F1EC", borderRadius: 12 }}><Text style={{ fontSize: 18, color: "#0F766E" }}>返回首頁</Text></Pressable>
        <Text style={{ fontSize: 26, fontWeight: "800", color: "#17312D" }}>球友資料</Text>
        <Text style={{ fontSize: 16, lineHeight: 24 }}>已保留球友 {savedPlayers.length} 位。名單確認後暫停編輯；歷史以不可變球員 ID 保存，編輯不改寫舊活動。</Text>
        {editing ? <View style={{ padding: 16, backgroundColor: "#F0F7F4", borderRadius: 16, gap: 12 }}>
          <Text style={{ fontSize: 18 }}>編輯 {editing.name}</Text>
          <TextInput accessibilityLabel="編輯球友姓名" value={name} onChangeText={setName} style={{ borderWidth: 1, borderColor: "#AFCBC0", padding: 14, fontSize: 18, borderRadius: 10 }} />
          <TextInput accessibilityLabel="編輯球技等級" keyboardType="decimal-pad" value={level} onChangeText={setLevel} style={{ borderWidth: 1, borderColor: "#AFCBC0", padding: 14, fontSize: 18, borderRadius: 10 }} />
          <View style={{ flexDirection: "row", gap: 12 }}>{(["女", "男"] as const).map((g) => <Pressable key={g} accessibilityRole="button" onPress={() => setGender(g)} style={{ padding: 16, backgroundColor: gender === g ? "#0F766E" : "#E3F1EC", borderRadius: 12 }}><Text style={{ fontSize: 18, color: gender === g ? "white" : "#17312D" }}>{g}</Text></Pressable>)}</View>
          <Pressable accessibilityRole="button" accessibilityLabel="儲存球友編輯" testID="save-player-edit" onPress={() => { if (updatePlayer(editing.id, { name, skillLevel: Number(level), gender })) { setEditing(null); setNotice("已送出編輯，請確認上方保存/讀回狀態。"); } else setNotice("姓名重複、欄位無效或名單已鎖定；原資料保留。"); }} style={{ padding: 16, backgroundColor: "#0F766E", borderRadius: 12 }}><Text style={{ color: "white", fontSize: 18 }}>儲存編輯</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={() => setEditing(null)} style={{ padding: 16 }}><Text style={{ fontSize: 18 }}>取消</Text></Pressable>
        </View> : null}
        {notice ? <Text accessibilityLiveRegion="polite" style={{ fontSize: 16, lineHeight: 24 }}>{notice}</Text> : null}
      </View>}
      ListEmptyComponent={<Text style={{ padding: 20, fontSize: 18 }}>尚未保留球友；從首頁「我要參加」新增，活動完成時選擇保留。</Text>}
      renderItem={({ item: player }) => {
        const joined = todayPlayers.some((p) => p.id === player.id);
        return <View style={{ backgroundColor: "white", borderColor: "#D7E5E0", borderWidth: 1, borderRadius: 16, padding: 16, gap: 10 }}>
          <Text style={{ fontSize: 21, fontWeight: "700", color: "#17312D" }}>{player.name}</Text>
          <Text style={{ fontSize: 16 }}>{player.skillLevel.toFixed(1)} 級 · {player.gender}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={`編輯 ${player.name}`} disabled={rosterConfirmed} testID={`edit-player-${player.id}`} onPress={() => { setEditing(player); setName(player.name); setLevel(String(player.skillLevel)); setGender(player.gender); }} style={{ padding: 14, backgroundColor: "#E3F1EC", borderRadius: 12 }}><Text style={{ fontSize: 17, color: "#0F766E" }}>編輯</Text></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`加入 ${player.name} 今日活動`} disabled={rosterConfirmed || joined} onPress={() => addSavedPlayerToActivity(player.id)} style={{ padding: 14, backgroundColor: "#0F766E", borderRadius: 12 }}><MaterialCommunityIcons name="account-plus-outline" color="white" size={20} /><Text style={{ fontSize: 17, color: "white" }}>{joined ? "已加入" : rosterConfirmed ? "名單已鎖定" : "加入活動"}</Text></Pressable>
          </View>
        </View>;
      }} />
  </ScreenContainer>;
}
