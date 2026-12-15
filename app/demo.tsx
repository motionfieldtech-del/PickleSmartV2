import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { createDemoPlayers } from "@/lib/demo-session";
import { createSmartGroups, type GroupingResult, type Player } from "@/lib/grouping";
import { prepareGroupingPlayers } from "@/lib/grouping-preparation";
import { demoRotationStrategy } from "@/lib/rotation";
import { useI18n } from "@/lib/i18n";

function DemoPlayerRow({ player, checkedIn, onCheckIn, tr }: { player: Player; checkedIn: boolean; onCheckIn: () => void; tr: (text: string) => string }) {
  return (
    <View style={styles.playerRow}>
      <View style={[styles.avatar, player.gender === "女" ? styles.avatarFemale : styles.avatarMale]}>
        <Text style={styles.avatarText}>{player.name.slice(-2)}</Text>
      </View>
      <View style={styles.playerTextGroup}>
        <Text style={styles.playerName}>{player.name}</Text>
        <Text style={styles.playerMeta}>{player.skillLevel.toFixed(1)} · {tr(player.gender)}</Text>
      </View>
      <Pressable
        accessibilityLabel={`${player.name}${checkedIn ? "已報到" : "示範報到"}`}
        accessibilityRole="button"
        disabled={checkedIn}
        onPress={onCheckIn}
        style={[styles.checkInButton, checkedIn && styles.checkInButtonDone]}
      >
        <Text style={[styles.checkInButtonText, checkedIn && styles.checkInButtonTextDone]}>{tr(checkedIn ? "已報到" : "報到")}</Text>
      </Pressable>
    </View>
  );
}

export default function DemoScreen() {
  const router = useRouter();
  const { tr } = useI18n();
  const [scenario, setScenario] = useState<12 | 13>(12);
  const [checkedInPlayerIds, setCheckedInPlayerIds] = useState<string[]>([]);
  const [rosterConfirmed, setRosterConfirmed] = useState(false);
  const [restingPlayerId, setRestingPlayerId] = useState<string | null>(null);
  const [result, setResult] = useState<GroupingResult | null>(null);
  const [groupingConfirmed, setGroupingConfirmed] = useState(false);
  const demoPlayers = useMemo(() => createDemoPlayers(scenario), [scenario]);
  const checkedInPlayers = useMemo(() => demoPlayers.filter((player) => checkedInPlayerIds.includes(player.id)), [checkedInPlayerIds, demoPlayers]);
  const restingPlayer = checkedInPlayers.find((player) => player.id === restingPlayerId) ?? null;
  const activePlayers = useMemo(() => {
    if (checkedInPlayers.length < 2) {
      return [];
    }
    try {
      return prepareGroupingPlayers(checkedInPlayers, restingPlayerId ?? undefined).inputPlayers;
    } catch {
      return [];
    }
  }, [checkedInPlayers, restingPlayerId]);
  const schedule = useMemo(
    () => groupingConfirmed && activePlayers.length === 12 ? demoRotationStrategy.createSchedule(activePlayers, 0) : null,
    [activePlayers, groupingConfirmed],
  );

  const resetDemo = (nextScenario: 12 | 13) => {
    setScenario(nextScenario);
    setCheckedInPlayerIds([]);
    setRosterConfirmed(false);
    setRestingPlayerId(null);
    setResult(null);
    setGroupingConfirmed(false);
  };

  const handleCheckInAll = () => setCheckedInPlayerIds(demoPlayers.map((player) => player.id));

  const handleGrouping = () => {
    if (!rosterConfirmed || activePlayers.length < 2) {
      return;
    }
    setResult(createSmartGroups(activePlayers));
    setGroupingConfirmed(false);
  };

  return (
    <ScreenContainer edges={["top", "bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <Pressable accessibilityLabel="返回首頁" accessibilityRole="button" onPress={() => router.replace("/")} style={styles.backButton}>
            <MaterialCommunityIcons color="#0F766E" name="arrow-left" size={26} />
          </Pressable>
          <View style={styles.titleGroup}>
          <Text style={styles.pageTitle}>{tr("示範教學")}</Text>
          <Text style={styles.pageSubtitle}>{tr("NPC 練習環境，不會影響今日活動")}</Text>
          </View>
        </View>

        <View style={styles.isolationCard}>
          <MaterialCommunityIcons color="#0F766E" name="shield-check-outline" size={24} />
          <Text style={styles.isolationText}>{tr("此頁的玩家、報到、輪休、分組與輪轉均為示範資料，與正式活動完全分離。")}</Text>
        </View>

        <View style={styles.scenarioCard}>
          <Text style={styles.cardTitle}>{tr("選擇示範情境")}</Text>
          <View style={styles.scenarioChoices}>
            {([12, 13] as const).map((count) => (
              <Pressable
                accessibilityLabel={`使用 ${count} 人示範`}
                accessibilityRole="button"
                key={count}
                onPress={() => resetDemo(count)}
                style={[styles.scenarioButton, scenario === count && styles.scenarioButtonSelected]}
                testID={`demo-${count}-players-button`}
              >
                <Text style={[styles.scenarioButtonText, scenario === count && styles.scenarioButtonTextSelected]}>{tr(`示範 ${count} 人`)}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.scenarioDescription}>{tr(scenario === 12 ? "標準 12 人：全員上場並展示四輪輪轉。" : "13 人：主持人先選 1 位輪休，再讓 12 人上場。")}</Text>
        </View>

        <View style={styles.summaryCard}>
          <View><Text style={styles.summaryLabel}>{tr("示範總人數")}</Text><Text style={styles.summaryValue}>{demoPlayers.length} {tr("位")}</Text></View>
          <View><Text style={styles.summaryLabel}>{tr("已報到")}</Text><Text style={styles.summaryValue}>{checkedInPlayers.length} {tr("位")}</Text></View>
          <View><Text style={styles.summaryLabel}>{tr("本輪上場")}</Text><Text style={styles.summaryValue}>{activePlayers.length} {tr("位")}</Text></View>
        </View>

        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}><Text style={styles.cardTitle}>{tr("示範 NPC 名單")}</Text><Text style={styles.countText}>{checkedInPlayers.length} / {demoPlayers.length}</Text></View>
          {demoPlayers.map((player) => (
            <DemoPlayerRow checkedIn={checkedInPlayerIds.includes(player.id)} key={player.id} onCheckIn={() => setCheckedInPlayerIds((current) => current.includes(player.id) ? current : [...current, player.id])} player={player} tr={tr} />
          ))}
          <Pressable accessibilityLabel="全部示範報到" accessibilityRole="button" onPress={handleCheckInAll} style={styles.secondaryButton} testID="demo-checkin-all-button">
            <Text style={styles.secondaryButtonText}>{tr("全部示範報到")}</Text>
          </Pressable>
          <Pressable
            accessibilityLabel="確認示範名單"
            accessibilityRole="button"
            disabled={checkedInPlayers.length !== demoPlayers.length}
            onPress={() => setRosterConfirmed(true)}
            style={[styles.primaryButton, checkedInPlayers.length !== demoPlayers.length && styles.buttonDisabled]}
            testID="demo-confirm-roster-button"
          >
            <Text style={styles.primaryButtonText}>{tr(rosterConfirmed ? "示範名單已確認" : "確認示範名單")}</Text>
          </Pressable>
        </View>

        {rosterConfirmed && scenario === 13 ? (
          <View style={styles.restCard}>
            <Text style={styles.cardTitle}>主持人選擇本輪輪休</Text>
            <Text style={styles.restDescription}>示範總人數維持 13 人；輪休 1 人後，本輪上場與分組對象為 12 人。</Text>
            <View style={styles.restChoices}>
              {checkedInPlayers.map((player) => (
                <Pressable key={player.id} onPress={() => setRestingPlayerId(player.id)} style={[styles.restButton, restingPlayerId === player.id && styles.restButtonSelected]} testID={`demo-rest-${player.id}`}>
                  <Text style={[styles.restButtonText, restingPlayerId === player.id && styles.restButtonTextSelected]}>{player.name}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {rosterConfirmed ? (
          <Pressable
            accessibilityLabel="開始示範智慧分組"
            accessibilityRole="button"
            disabled={activePlayers.length < 2}
            onPress={handleGrouping}
            style={[styles.primaryButton, activePlayers.length < 2 && styles.buttonDisabled]}
            testID="demo-smart-grouping-button"
          >
            <Text style={styles.primaryButtonText}>{tr("開始示範智慧分組")}</Text>
          </Pressable>
        ) : null}

        {result ? (
          <View style={styles.sectionCard}>
            <Text style={styles.cardTitle}>{tr("示範分組結果")}</Text>
            {restingPlayer ? <Text style={styles.restResult}>本輪輪休：{restingPlayer.name}；示範總人數仍為 {demoPlayers.length} 人。</Text> : null}
            {result.groups.map((group) => <Text key={group.id} style={styles.groupText}>{group.label}：{group.members.map((player) => player.name).join("、")}</Text>)}
            <Pressable accessibilityLabel="確認示範分組" accessibilityRole="button" onPress={() => setGroupingConfirmed(true)} style={styles.primaryButton} testID="demo-confirm-grouping-button">
              <Text style={styles.primaryButtonText}>{tr("確認示範分組")}</Text>
            </Pressable>
          </View>
        ) : null}

        {schedule ? (
          <View style={styles.sectionCard}>
            <Text style={styles.cardTitle}>{tr("四輪示範輪轉")}</Text>
            <Text style={styles.roundIntro}>12 位本輪上場 NPC 依既有示範輪轉規則安排。</Text>
            {schedule.rounds.map((round) => <Text key={round.roundNumber} style={styles.roundText}>第 {round.roundNumber} 輪 · {round.courts.map((court) => `球場 ${court.courtNumber}：${court.players.map((player) => player.name).join("、")}`).join("　")}</Text>)}
          </View>
        ) : null}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, gap: 16, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28 },
  topBar: { alignItems: "center", flexDirection: "row", minHeight: 52 },
  backButton: { alignItems: "center", backgroundColor: "#E3F1EC", borderRadius: 15, height: 48, justifyContent: "center", width: 48 },
  titleGroup: { flex: 1, marginLeft: 12 },
  pageTitle: { color: "#17312D", fontSize: 24, fontWeight: "800", lineHeight: 31 },
  pageSubtitle: { color: "#5D716D", fontSize: 14, fontWeight: "600", lineHeight: 20 },
  isolationCard: { alignItems: "center", backgroundColor: "#EAF5F1", borderColor: "#BBDCD0", borderRadius: 16, borderWidth: 1, flexDirection: "row", gap: 9, padding: 14 },
  isolationText: { color: "#315D55", flex: 1, fontSize: 14, fontWeight: "700", lineHeight: 21 },
  scenarioCard: { backgroundColor: "#F0F7F4", borderColor: "#CFE2DB", borderRadius: 18, borderWidth: 1, gap: 10, padding: 16 },
  cardTitle: { color: "#17312D", fontSize: 19, fontWeight: "800", lineHeight: 26 },
  scenarioChoices: { flexDirection: "row", gap: 10 },
  scenarioButton: { alignItems: "center", backgroundColor: "#FFFFFF", borderColor: "#0F766E", borderRadius: 12, borderWidth: 1, flex: 1, justifyContent: "center", minHeight: 52 },
  scenarioButtonSelected: { backgroundColor: "#0F766E" },
  scenarioButtonText: { color: "#0F766E", fontSize: 17, fontWeight: "800", lineHeight: 24 },
  scenarioButtonTextSelected: { color: "#FFFFFF" },
  scenarioDescription: { color: "#42645E", fontSize: 14, fontWeight: "600", lineHeight: 20 },
  summaryCard: { backgroundColor: "#FFFFFF", borderColor: "#D7E5E0", borderRadius: 18, borderWidth: 1, flexDirection: "row", justifyContent: "space-around", paddingVertical: 14 },
  summaryLabel: { color: "#5D716D", fontSize: 13, fontWeight: "700", lineHeight: 18, textAlign: "center" },
  summaryValue: { color: "#17312D", fontSize: 19, fontWeight: "800", lineHeight: 26, textAlign: "center" },
  sectionCard: { backgroundColor: "#FFFFFF", borderColor: "#D7E5E0", borderRadius: 18, borderWidth: 1, gap: 10, padding: 15 },
  sectionHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  countText: { color: "#0F766E", fontSize: 16, fontWeight: "800", lineHeight: 22 },
  playerRow: { alignItems: "center", borderTopColor: "#E5EEEA", borderTopWidth: 1, flexDirection: "row", gap: 9, paddingTop: 10 },
  avatar: { alignItems: "center", borderRadius: 999, height: 40, justifyContent: "center", width: 40 },
  avatarFemale: { backgroundColor: "#E9E6FA" }, avatarMale: { backgroundColor: "#DCEFF9" },
  avatarText: { color: "#28534D", fontSize: 13, fontWeight: "800", lineHeight: 18 },
  playerTextGroup: { flex: 1 }, playerName: { color: "#17312D", fontSize: 17, fontWeight: "800", lineHeight: 23 }, playerMeta: { color: "#617975", fontSize: 13, fontWeight: "700", lineHeight: 18 },
  checkInButton: { alignItems: "center", backgroundColor: "#E3F1EC", borderColor: "#0F766E", borderRadius: 11, borderWidth: 1, justifyContent: "center", minHeight: 42, minWidth: 70, paddingHorizontal: 10 },
  checkInButtonDone: { backgroundColor: "#E6F5EA", borderColor: "#A7D8B6" }, checkInButtonText: { color: "#0F766E", fontSize: 15, fontWeight: "800", lineHeight: 21 }, checkInButtonTextDone: { color: "#167A5A" },
  primaryButton: { alignItems: "center", backgroundColor: "#0F766E", borderRadius: 17, justifyContent: "center", minHeight: 58, paddingHorizontal: 16 },
  primaryButtonText: { color: "#FFFFFF", fontSize: 18, fontWeight: "800", lineHeight: 25 }, buttonDisabled: { backgroundColor: "#91A8A3", opacity: 0.75 },
  secondaryButton: { alignItems: "center", backgroundColor: "#FFFFFF", borderColor: "#0F766E", borderRadius: 17, borderWidth: 1.5, justifyContent: "center", minHeight: 54, paddingHorizontal: 16 },
  secondaryButtonText: { color: "#0F766E", fontSize: 17, fontWeight: "800", lineHeight: 24 },
  restCard: { backgroundColor: "#FFF7E1", borderColor: "#F0D38A", borderRadius: 18, borderWidth: 1, gap: 9, padding: 15 }, restDescription: { color: "#785300", fontSize: 14, fontWeight: "600", lineHeight: 20 },
  restChoices: { flexDirection: "row", flexWrap: "wrap", gap: 8 }, restButton: { backgroundColor: "#FFFFFF", borderColor: "#D5B75C", borderRadius: 10, borderWidth: 1, minHeight: 40, paddingHorizontal: 10, justifyContent: "center" }, restButtonSelected: { backgroundColor: "#9B6200", borderColor: "#9B6200" },
  restButtonText: { color: "#785300", fontSize: 14, fontWeight: "800", lineHeight: 20 }, restButtonTextSelected: { color: "#FFFFFF" }, restResult: { color: "#785300", fontSize: 15, fontWeight: "800", lineHeight: 22 },
  groupText: { color: "#315D55", fontSize: 15, fontWeight: "700", lineHeight: 23 }, roundIntro: { color: "#42645E", fontSize: 14, fontWeight: "600", lineHeight: 20 }, roundText: { color: "#315D55", fontSize: 14, fontWeight: "700", lineHeight: 21 },
});
