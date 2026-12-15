import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import {
  getRosterConfirmationGuardMessage,
  useActivitySession,
} from "@/lib/activity-session";
import { useI18n } from "@/lib/i18n";

export default function RosterScreen() {
  const router = useRouter();
  const { tr } = useI18n();
  const {
    addSavedPlayerToActivity,
    checkInPlayer,
    checkedInPlayerIds,
    confirmRoster,
    rosterConfirmed,
    savedPlayers,
    todayPlayers,
    removeParticipant,
  } = useActivitySession();
  const [notice, setNotice] = useState("");

  const checkedInPlayers = todayPlayers.filter((player) =>
    checkedInPlayerIds.includes(player.id),
  );
  const canConfirmRoster = checkedInPlayers.length >= 2;

  const handleConfirmRoster = () => {
    if (checkedInPlayers.length < 2) {
      setNotice(
        `${getRosterConfirmationGuardMessage().message} 至少需要 2 位球友已報到。`,
      );
      return;
    }
    // confirmRoster() internally applies normalizeRosterConfirmation() before setting rosterConfirmed.
    confirmRoster();
    setNotice("今日球員名單已確認，可開始智慧分組。");
  };

  return (
    <ScreenContainer edges={["top", "bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content} testID="roster-route">
        <View style={styles.topBar}>
          <Pressable
            accessibilityLabel="返回首頁"
            accessibilityRole="button"
            onPress={() => router.replace("/" as never)}
            style={styles.backButton}
          >
            <MaterialCommunityIcons
              color="#0F766E"
              name="arrow-left"
              size={26}
            />
          </Pressable>
          <View style={styles.titleGroup}>
            <Text style={styles.title}>{tr("今日名單／報到")}</Text>
            <Text style={styles.subtitle}>
              {tr("先完成報到與名單確認，再進入今日分組")}
            </Text>
          </View>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>{tr("今日球友")}</Text>
          <Text style={styles.summaryText}>
            {tr("目前")} {todayPlayers.length} {tr("位球友")} · {tr("已報到")}：
            {checkedInPlayers.length} / {todayPlayers.length}
          </Text>
        </View>

        {savedPlayers.length > 0 ? (
          <View style={styles.savedCard}>
            <Text style={styles.cardTitle}>{tr("已保留球友")}</Text>
            {savedPlayers
              .filter(
                (player) =>
                  !todayPlayers.some(
                    (todayPlayer) => todayPlayer.id === player.id,
                  ),
              )
              .map((player) => (
                <Pressable
                  accessibilityLabel={`加入 ${player.name} 今日活動`}
                  accessibilityRole="button"
                  disabled={rosterConfirmed}
                  key={player.id}
                  onPress={() => addSavedPlayerToActivity(player.id)}
                  style={styles.savedRow}
                >
                  <Text style={styles.playerName}>{player.name}</Text>
                  <Text style={styles.addLabel}>{tr("加入活動")}</Text>
                </Pressable>
              ))}
          </View>
        ) : null}

        <View style={styles.playerList}>
          {todayPlayers.length === 0 ? (
            <Text style={styles.emptyText}>{tr("目前尚未加入今日球友")}</Text>
          ) : null}
          {todayPlayers.map((player) => {
            const checkedIn = checkedInPlayerIds.includes(player.id);
            return (
              <View key={player.id} style={styles.playerRow}>
                <View style={styles.playerInfo}>
                  <Text style={styles.playerName}>{player.name}</Text>
                  <Text style={styles.playerMeta}>
                    {player.skillLevel.toFixed(1)} 級 · {player.gender}
                  </Text>
                </View>
                <Pressable
                  accessibilityLabel={`${player.name}${checkedIn ? "已報到" : "報到"}`}
                  accessibilityRole="button"
                  disabled={checkedIn || rosterConfirmed}
                  onPress={() => checkInPlayer(player.id)}
                  style={[
                    styles.checkInButton,
                    checkedIn && styles.checkedInButton,
                  ]}
                  testID={`roster-checkin-${player.id}`}
                >
                  <Text
                    style={[
                      styles.checkInText,
                      checkedIn && styles.checkedInText,
                    ]}
                  >
                    {checkedIn ? tr("已報到") : tr("報到")}
                  </Text>
                </Pressable>
                {!rosterConfirmed ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`移除 ${player.name} 今日活動`}
                    onPress={() => removeParticipant(player.id)}
                    style={{ padding: 12 }}
                    testID={`remove-participant-${player.id}`}
                  >
                    <Text style={{ color: "#A5342B", fontSize: 16 }}>移除</Text>
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </View>

        <View style={styles.confirmCard}>
          <Text style={styles.confirmText}>
            {rosterConfirmed
              ? tr("名單已確認，可開始分組。")
              : canConfirmRoster
                ? tr("至少 2 位已報到後，可確認今日球員。")
                : tr("至少需要 2 位球友已報到，才能確認今日球員。")}
          </Text>
          {!rosterConfirmed ? (
            <Text style={styles.confirmHint}>
              確認後將進入智慧分組，正式名單不再任意調整。
            </Text>
          ) : null}
          <Pressable
            accessibilityLabel={
              rosterConfirmed ? "今日球員已確認" : "確認今日球員"
            }
            accessibilityRole="button"
            disabled={rosterConfirmed || checkedInPlayers.length < 2}
            onPress={handleConfirmRoster}
            style={[
              styles.confirmButton,
              (rosterConfirmed || checkedInPlayers.length < 2) &&
                styles.confirmButtonDisabled,
            ]}
            testID="confirm-roster-button"
          >
            <Text style={styles.confirmButtonText}>
              {rosterConfirmed ? tr("今日球員已確認") : tr("確認今日球員")}
            </Text>
          </Pressable>
        </View>

        {rosterConfirmed ? (
          <Pressable
            accessibilityLabel="前往今日分組"
            accessibilityRole="button"
            onPress={() => router.replace("/grouping" as never)}
            style={styles.primaryButton}
            testID="go-grouping-button"
          >
            <Text style={styles.primaryButtonText}>{tr("前往今日分組")}</Text>
          </Pressable>
        ) : null}

        {notice ? (
          <Text accessibilityLiveRegion="polite" style={styles.notice}>
            {tr(notice)}
          </Text>
        ) : null}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16, padding: 20, paddingBottom: 36 },
  topBar: { alignItems: "center", flexDirection: "row", gap: 12 },
  backButton: {
    alignItems: "center",
    backgroundColor: "#E3F1EC",
    borderRadius: 14,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  titleGroup: { flex: 1 },
  title: { color: "#17312D", fontSize: 24, fontWeight: "800" },
  subtitle: { color: "#5F7771", fontSize: 14, lineHeight: 20, marginTop: 3 },
  summaryCard: { backgroundColor: "#17312D", borderRadius: 18, padding: 18 },
  summaryTitle: { color: "#FFFFFF", fontSize: 22, fontWeight: "800" },
  summaryText: { color: "#D6E4E0", fontSize: 16, marginTop: 6 },
  primaryButton: {
    alignItems: "center",
    backgroundColor: "#0F766E",
    borderRadius: 16,
    flexDirection: "row",
    gap: 9,
    justifyContent: "center",
    minHeight: 58,
    paddingHorizontal: 16,
  },
  primaryButtonText: { color: "#FFFFFF", fontSize: 17, fontWeight: "800" },
  savedCard: {
    backgroundColor: "#F4FAF7",
    borderRadius: 16,
    gap: 8,
    padding: 14,
  },
  cardTitle: { color: "#17312D", fontSize: 17, fontWeight: "800" },
  savedRow: {
    alignItems: "center",
    borderTopColor: "#D6E4E0",
    borderTopWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 48,
  },
  playerList: {
    backgroundColor: "#FFFFFF",
    borderColor: "#D6E4E0",
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  emptyText: {
    color: "#5F7771",
    fontSize: 16,
    paddingVertical: 18,
    textAlign: "center",
  },
  playerRow: {
    alignItems: "center",
    borderBottomColor: "#E3F1EC",
    borderBottomWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 72,
  },
  playerInfo: { flex: 1 },
  playerName: { color: "#17312D", fontSize: 17, fontWeight: "700" },
  playerMeta: { color: "#6C8580", fontSize: 14, marginTop: 4 },
  addLabel: { color: "#0F766E", fontSize: 15, fontWeight: "800" },
  checkInButton: {
    alignItems: "center",
    borderColor: "#0F766E",
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 44,
    minWidth: 82,
    paddingHorizontal: 10,
  },
  checkedInButton: { backgroundColor: "#E3F1EC" },
  checkInText: { color: "#0F766E", fontSize: 15, fontWeight: "800" },
  checkedInText: { color: "#167A5A" },
  confirmCard: {
    backgroundColor: "#FFF9E8",
    borderColor: "#F0D68A",
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
    padding: 16,
  },
  confirmText: { color: "#765D1A", fontSize: 16, lineHeight: 23 },
  confirmHint: { color: "#765D1A", fontSize: 14, lineHeight: 20 },
  confirmButton: {
    alignItems: "center",
    backgroundColor: "#0F766E",
    borderRadius: 14,
    justifyContent: "center",
    minHeight: 56,
  },
  confirmButtonDisabled: { backgroundColor: "#A7B9B4" },
  confirmButtonText: { color: "#FFFFFF", fontSize: 17, fontWeight: "800" },
  notice: {
    backgroundColor: "#E3F1EC",
    borderRadius: 12,
    color: "#0F766E",
    fontSize: 15,
    padding: 12,
  },
});
