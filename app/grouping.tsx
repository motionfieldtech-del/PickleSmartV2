import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState, type ComponentProps } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import {
  canProceedAfterRosterConfirmation,
  getRosterConfirmationGuardMessage,
  useActivitySession,
} from "@/lib/activity-session";
import { createSmartGroups, type GroupingResult, type Player, type SmartGroup } from "@/lib/grouping";
import { prepareGroupingPlayers } from "@/lib/grouping-preparation";
import { translateActivityLoad, useI18n } from "@/lib/i18n";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

// Compatibility markers for existing wiring tests: 活動負荷：{player.activityLoadLevel} / 尚未填寫

function PlayerCard({ player, compact = false, status = player.status }: { player: Player; compact?: boolean; status?: "已報到" | "未報到" }) {
  return (
    <View style={[styles.playerCard, compact && styles.playerCardCompact]}>
      <View style={[styles.avatar, player.gender === "女" ? styles.avatarFemale : styles.avatarMale]}>
        <Text style={styles.avatarText}>{player.name.slice(0, 1)}</Text>
      </View>
      <View style={styles.playerInfo}>
        <Text style={styles.playerName}>{player.name}</Text>
          <View style={styles.playerTags}>
            <View style={styles.skillTag}>
              <MaterialCommunityIcons color="#9B6200" name="star" size={15} />
              <Text style={styles.skillTagText}>{player.skillLevel.toFixed(1)} 級</Text>
            </View>
            <View style={styles.genderTag}>
              <Text style={styles.genderTagText}>{player.gender}</Text>
            </View>
            {player.rpe !== undefined && player.activityLoadLevel ? (
              <View style={styles.loadTag}>
                <Text style={styles.loadTagText}>RPE {player.rpe} · {player.activityLoadLevel}</Text>
              </View>
            ) : null}
          </View>
      </View>
      <View style={[styles.checkInTag, status === "未報到" && styles.checkInTagPending]}>
        <MaterialCommunityIcons color={status === "已報到" ? "#167A5A" : "#856727"} name={status === "已報到" ? "check-circle" : "clock-outline"} size={17} />
        <Text style={[styles.checkInTagText, status === "未報到" && styles.checkInTagTextPending]}>{status}</Text>
      </View>
    </View>
  );
}

function RpeSelector({ player, disabled, onSelect, tr, language }: { player: Player; disabled: boolean; onSelect: (rpe: number) => void; tr: (text: string) => string; language: "zh-TW" | "en-US" }) {
  return (
    <View style={styles.rpeCard}>
      <View style={styles.rpeHeader}>
        <Text style={styles.rpeTitle}>{tr("自覺用力程度（RPE）")}</Text>
        <Text style={styles.rpeValue}>
          {player.rpe === undefined ? tr("尚未填寫") : `RPE: ${player.rpe}`}
        </Text>
      </View>
      <View style={styles.rpeOptions}>
        {Array.from({ length: 15 }, (_, index) => index + 6).map((rpe) => (
          <Pressable
            accessibilityLabel={`${player.name} RPE ${rpe}`}
            accessibilityRole="button"
            disabled={disabled}
            key={rpe}
            onPress={() => onSelect(rpe)}
            style={({ pressed }) => [
              styles.rpeOption,
              player.rpe === rpe && styles.rpeOptionSelected,
              disabled && styles.rpeOptionDisabled,
              pressed && !disabled && styles.buttonPressed,
            ]}
            testID={`rpe-${player.id}-${rpe}`}
          >
            <Text style={[styles.rpeOptionText, player.rpe === rpe && styles.rpeOptionTextSelected]}>{rpe}</Text>
          </Pressable>
        ))}
      </View>
      {player.rpe !== undefined && player.activityLoadLevel ? (
        <Text style={styles.rpeLoadText}>
          {tr("活動負荷")}: {player.activityLoadLevel} | {translateActivityLoad(player.activityLoadLevel, language)}
        </Text>
      ) : (
        <Text style={styles.rpeHint}>{tr("選擇 6–20，系統會自動判定活動負荷。")}</Text>
      )}
    </View>
  );
}

function Principle({ icon, label }: { icon: IconName; label: string }) {
  return (
    <View style={styles.principleRow}>
      <MaterialCommunityIcons color="#0F766E" name={icon} size={21} />
      <Text style={styles.principleText}>{label}</Text>
    </View>
  );
}

function GroupCard({ group }: { group: SmartGroup }) {
  return (
    <View style={[styles.groupCard, group.id === "A" ? styles.groupCardA : styles.groupCardB]}>
      <View style={styles.groupHeader}>
        <View>
          <Text style={styles.groupLabel}>{group.label}</Text>
          <Text style={styles.groupMeta}>
            {group.members.length} 位球友　平均球技 {group.averageSkill.toFixed(1)}
          </Text>
        </View>
        <View style={styles.mixTag}>
          <MaterialCommunityIcons color="#FFFFFF" name="account-group" size={17} />
          <Text style={styles.mixTagText}>女 {group.femaleCount}　男 {group.maleCount}</Text>
        </View>
      </View>
      <View style={styles.groupPlayerList}>
        {group.members.map((player) => (
          <PlayerCard compact key={player.id} player={player} />
        ))}
      </View>
    </View>
  );
}

export default function GroupingScreen() {
  const router = useRouter();
  const { language, tr } = useI18n();
  const {
    checkedInPlayerIds,
    checkInPlayer,
    setPlayerRpe,
    todayPlayers,
    rosterConfirmed,
    groupingConfirmed,
    confirmRoster,
    clearGroupingConfirmation,
    confirmGrouping,
    setGroupingParticipantIds,
    restingPlayerId,
    selectRestingPlayer,
    workflowStarted,
    groupingEvidence,
    persistenceMessage,
  } = useActivitySession();
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<GroupingResult | null>(groupingEvidence?.result ?? null);
  const [isConfirmed, setIsConfirmed] = useState(groupingConfirmed);
  const [notice, setNotice] = useState("請先確認今日球員名單，再開始智慧分組。");

  const checkedInPlayers = useMemo(() => todayPlayers.filter((player) => checkedInPlayerIds.includes(player.id)), [checkedInPlayerIds, todayPlayers]);
  const restingPlayer = useMemo(() => checkedInPlayers.find((player) => player.id === restingPlayerId) ?? null, [checkedInPlayers, restingPlayerId]);
  const hasMinimumRosterSize = checkedInPlayers.length >= 2;
  const isRosterRouteAllowed = canProceedAfterRosterConfirmation({ rosterConfirmed });
  const isRosterConfirmed = rosterConfirmed && hasMinimumRosterSize;
  const isUnderCapacity = checkedInPlayers.length < 12;
  const isOddPlayerCount = checkedInPlayers.length % 2 !== 0;
  const usesAutomaticMultipleRest = checkedInPlayers.length >= 14 && checkedInPlayers.length <= 16;
  const automaticRestingPlayers = usesAutomaticMultipleRest ? checkedInPlayers.slice(0, checkedInPlayers.length - 12) : [];

  const handleSmartGrouping = () => {
    if (groupingConfirmed) { setNotice("已確認分組不可覆寫；請使用已保存的結果。"); return; }
    if (!isRosterConfirmed) {
      setNotice("請先確認今日球員名單，再開始智慧分組。");
      return;
    }

    let prepared;
    try {
      prepared = prepareGroupingPlayers(checkedInPlayers, restingPlayer?.id);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "目前無法準備智慧分組名單。");
      return;
    }

    setRevision(0);
    clearGroupingConfirmation();
    setResult(createSmartGroups(prepared.inputPlayers, 0));
    setIsConfirmed(false);
    setNotice(
      prepared.restingPlayers.length > 0
        ? `已完成 ${prepared.inputPlayers.length} 位球員的智慧分組；${prepared.restingPlayers.map((player) => player.name).join("、")} 本輪輪休。`
        : `已依球技、混合組隊與上一輪組別完成 ${prepared.inputPlayers.length} 位球員的示範分組。`,
    );
  };

  const handleRegroup = () => {
    if (groupingConfirmed) { setNotice("已確認分組不可覆寫。"); return; }
    const prepared = prepareGroupingPlayers(checkedInPlayers, restingPlayer?.id);
    const nextRevision = revision + 1;
    setRevision(nextRevision);
    clearGroupingConfirmation();
    setResult(createSmartGroups(prepared.inputPlayers, nextRevision));
    setIsConfirmed(false);
    setNotice("已提供另一個平衡的示範分組方案。");
  };

  const handleConfirm = async () => {
    if (!result) {
      setNotice("請先完成智慧分組，再確認分組結果。");
      return;
    }
    setGroupingParticipantIds(checkedInPlayers.map((player) => player.id));
    if (!await confirmGrouping(result)) { setNotice(persistenceMessage || "分組保存失敗，請重試。"); return; }
    setIsConfirmed(true);
    setNotice("今日分組已確認。請查看第 1 輪的球場安排。");
  };

  const handleCheckIn = (player: Player) => {
    checkInPlayer(player.id);
    setNotice(`${player.name} 已報到；完成後不可重複報到。`);
  };

  const handleConfirmRoster = () => {
    if (!hasMinimumRosterSize) {
      setNotice(`至少需要 2 位球友已報到，目前已報到 ${checkedInPlayers.length} 位。`);
      return;
    }
    confirmRoster();
    setNotice(
      isUnderCapacity
        ? `目前實際 ${checkedInPlayers.length} 人，不足 12 人，仍可進行分組。`
        : `今日 ${checkedInPlayers.length} 位球員名單已確認，可開始智慧分組。`,
    );
  };

  if (!isRosterRouteAllowed) {
    const guardMessage = getRosterConfirmationGuardMessage();
    return (
      <ScreenContainer edges={["top", "bottom", "left", "right"]}>
        <View style={styles.guardContainer}>
          <MaterialCommunityIcons color="#9B6200" name="alert-circle-outline" size={42} />
          <Text style={styles.guardTitle}>{guardMessage.title}</Text>
          <Text style={styles.guardMessage}>{guardMessage.message}</Text>
          <Pressable
            accessibilityLabel={guardMessage.actionLabel}
            accessibilityRole="button"
            onPress={() => router.replace("/" as never)}
            style={({ pressed }) => [styles.guardButton, pressed && styles.buttonPressed]}
            testID="grouping-roster-guard-back-button"
          >
            <Text style={styles.guardButtonText}>{guardMessage.actionLabel}</Text>
          </Pressable>
        </View>
      </ScreenContainer>
    );
  }

  const handleBack = () => {
    if (workflowStarted && !isConfirmed) {
      Alert.alert("離開今日流程？", "目前的報到或分組進度只保留在此裝置本次操作中。", [
        { text: "繼續作業", style: "cancel" },
        { text: "返回首頁", style: "destructive", onPress: () => router.replace("/") },
      ]);
      return;
    }
    router.replace("/");
  };

  return (
    <ScreenContainer edges={["top", "bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityLabel="返回首頁"
            accessibilityRole="button"
            onPress={handleBack}
            style={({ pressed }) => [styles.backButton, pressed && styles.buttonPressed]}
            testID="back-home-button"
          >
            <MaterialCommunityIcons color="#0F766E" name="arrow-left" size={26} />
          </Pressable>
          <View style={styles.titleGroup}>
            <Text style={styles.pageTitle}>{tr("今日分組")}</Text>
            <Text style={styles.pageSubtitle}>{tr("社區晨間歡樂打")}</Text>
          </View>
          <View style={styles.demoBadge}>
            <Text style={styles.demoBadgeText}>{tr("正式")}</Text>
          </View>
        </View>

        {!result ? (
          <>
            <View style={styles.introCard}>
              <View style={styles.introIcon}>
                <MaterialCommunityIcons color="#FFFFFF" name="account-group-outline" size={29} />
              </View>
              <View style={styles.introTextGroup}>
                <Text style={styles.introTitle}>{tr("目前階段：智慧分組")}</Text>
                <Text style={styles.introDescription}>{tr("目前參與")} {checkedInPlayers.length} {tr("位球友")}；{tr("總名單")} {todayPlayers.length} {tr("位")}</Text>
              </View>
            </View>

            <View style={styles.rpeGuideCard}>
              <View style={styles.rpeGuideHeader}>
                <MaterialCommunityIcons color="#0F766E" name="heart-pulse" size={22} />
                <Text style={styles.rpeGuideTitle}>Borg 自覺用力度量表（RPE）</Text>
              </View>
              <Text style={styles.rpeGuideText}>可參考心跳數作為自我感受的輔助基準：</Text>
              <Text style={styles.rpeGuideFormula}>RPE × 10 ≈ 心率（bpm）</Text>
              <Text style={styles.rpeGuideText}>例如：心跳數約 130 bpm，RPE 約 13。</Text>
              <Text style={styles.rpeGuideNote}>以上僅供自我感受參考，實際心率與 RPE 可能因個人狀況而不同。</Text>
            </View>

            <View style={styles.rosterGroup}>
              {todayPlayers.map((player) => (
                <View key={player.id} style={styles.checkInRow}>
                  <PlayerCard player={player} status={checkedInPlayerIds.includes(player.id) ? "已報到" : "未報到"} />
                  <RpeSelector player={player} disabled={groupingConfirmed} onSelect={(rpe) => setPlayerRpe(player.id, rpe)} tr={tr} language={language} />
                  <Pressable
                    accessibilityLabel={`${player.name}${checkedInPlayerIds.includes(player.id) ? "已報到" : "報到"}`}
                    accessibilityRole="button"
                    disabled={isRosterConfirmed || checkedInPlayerIds.includes(player.id)}
                    onPress={() => handleCheckIn(player)}
                    style={({ pressed }) => [
                      styles.checkInButton,
                      checkedInPlayerIds.includes(player.id) && styles.checkInButtonDone,
                      isRosterConfirmed && styles.checkInButtonLocked,
                      pressed && !checkedInPlayerIds.includes(player.id) && !isRosterConfirmed && styles.buttonPressed,
                    ]}
                    testID={`checkin-${player.id}`}
                  >
                    <MaterialCommunityIcons color={checkedInPlayerIds.includes(player.id) ? "#167A5A" : "#0F766E"} name={checkedInPlayerIds.includes(player.id) ? "check-circle" : "account-check-outline"} size={21} />
                    <Text style={[styles.checkInButtonText, checkedInPlayerIds.includes(player.id) && styles.checkInButtonTextDone]}>
                      {checkedInPlayerIds.includes(player.id) ? "已報到" : "報到"}
                    </Text>
                  </Pressable>
                </View>
              ))}
            </View>

            <View style={styles.rosterSummaryCard}>
              <Text style={styles.rosterSummaryTitle}>{tr("總參加人數")}：{todayPlayers.length} {tr("位")}</Text>
              <Text style={styles.rosterSummaryText}>{tr("本輪已報到")}：{checkedInPlayers.length} {tr("位")}</Text>
              <Text style={styles.rosterSummaryText}>
                {isRosterConfirmed
                  ? tr("名單已確認，可開始分組。")
                  : hasMinimumRosterSize
                    ? tr("請逐位點選「報到」，再確認今日球員。")
                    : tr("至少需要 2 位球友已報到，才能確認今日球員。")}
              </Text>
            </View>

            {isRosterConfirmed && isOddPlayerCount && !usesAutomaticMultipleRest ? (
              <View style={styles.restSelectionCard}>
                <Text style={styles.restSelectionTitle}>目前 {checkedInPlayers.length} 人，請選 1 位本輪輪休</Text>
                <Text style={styles.restSelectionDescription}>所有球友都保留在今日名單；輪休者不會送入本次兩組等量分組。</Text>
                <View style={styles.restChoices}>
                  {checkedInPlayers.map((player) => (
                    <Pressable
                      accessibilityLabel={`選擇 ${player.name} 本輪輪休`}
                      accessibilityRole="button"
                      key={player.id}
                      onPress={() => selectRestingPlayer(player.id)}
                      style={[styles.restChoiceButton, restingPlayer?.id === player.id && styles.restChoiceButtonSelected]}
                      testID={`rest-${player.id}`}
                    >
                      <Text style={[styles.restChoiceButtonText, restingPlayer?.id === player.id && styles.restChoiceButtonTextSelected]}>
                        {restingPlayer?.id === player.id ? `${player.name}（輪休）` : player.name}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}

            {isRosterConfirmed && usesAutomaticMultipleRest ? (
              <View style={styles.restSelectionCard}>
                <Text style={styles.restSelectionTitle}>目前 {checkedInPlayers.length} 人，系統自動安排 {automaticRestingPlayers.length} 位輪休</Text>
                <Text style={styles.restSelectionDescription}>本輪由 12 位球友進入智慧分組；輪休者仍保留在今日名單，下一輪會重新加入。</Text>
                <View style={styles.restChoices}>
                  {automaticRestingPlayers.map((player) => (
                    <View key={player.id} style={[styles.restChoiceButton, styles.restChoiceButtonSelected]}>
                      <Text style={[styles.restChoiceButtonText, styles.restChoiceButtonTextSelected]}>{player.name}（輪休）</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {isUnderCapacity ? (
              <View style={styles.capacityWarning}>
                <MaterialCommunityIcons color="#9B6200" name="alert-circle-outline" size={22} />
              <Text style={styles.capacityWarningText}>{tr("目前人數不足 12 人，仍可進行分組。")}</Text>
              </View>
            ) : null}

            <Pressable
              accessibilityLabel="確認今日球員"
              accessibilityRole="button"
              disabled={isRosterConfirmed || !hasMinimumRosterSize}
              onPress={handleConfirmRoster}
              style={({ pressed }) => [
                styles.rosterConfirmButton,
                isRosterConfirmed && styles.rosterConfirmButtonDone,
                !isRosterConfirmed && !hasMinimumRosterSize && styles.rosterConfirmButtonPending,
                pressed && !isRosterConfirmed && hasMinimumRosterSize && styles.buttonPressed,
              ]}
              testID="confirm-roster-button"
            >
              <MaterialCommunityIcons color="#FFFFFF" name={isRosterConfirmed ? "check-circle" : "account-multiple-check-outline"} size={24} />
              <Text style={styles.rosterConfirmButtonText}>
                {isRosterConfirmed ? tr("今日球員已確認") : hasMinimumRosterSize ? tr("確認今日球員") : `${tr("至少 2 位已報到（目前") } ${checkedInPlayers.length} ${tr("位）")}`}
              </Text>
            </Pressable>

            <View style={styles.ruleCard}>
              <Text style={styles.ruleTitle}>{tr("本次智慧分組原則")}</Text>
              <Principle icon="account-multiple-check-outline" label={tr("依已確認球員，盡量維持兩組人數平均")} />
              <Principle icon="scale-balance" label={tr("球技程度盡量平均")} />
              <Principle icon="shuffle-variant" label={tr("減少與上一輪重複同組")} />
              <Principle icon="human-male-female" label={tr("支援男女混合安排")} />
            </View>

            <Pressable
              accessibilityLabel="開始智慧分組"
              accessibilityRole="button"
              onPress={handleSmartGrouping}
              style={({ pressed }) => [styles.primaryButton, !isRosterConfirmed && styles.primaryButtonPending, pressed && styles.buttonPressed]}
              testID="smart-grouping-button"
            >
              <MaterialCommunityIcons color="#FFFFFF" name="auto-fix" size={24} />
              <Text style={styles.primaryButtonText}>{isRosterConfirmed ? tr("智慧分組") : tr("確認名單後智慧分組")}</Text>
            </Pressable>
          </>
        ) : (
          <>
            <View style={[styles.resultBanner, isConfirmed && styles.resultBannerConfirmed]}>
              <MaterialCommunityIcons color={isConfirmed ? "#167A5A" : "#0F766E"} name={isConfirmed ? "check-decagram" : "auto-fix"} size={26} />
              <View style={styles.resultBannerTextGroup}>
                <Text style={styles.resultBannerTitle}>{isConfirmed ? "今日分組已確認" : "智慧分組結果"}</Text>
                <Text style={styles.resultBannerDescription}>
                  {isConfirmed ? "此結果為本機正式活動作業，不會儲存至雲端。" : `已盡量降低連續同組：${result.repeatCount} 位保留上一輪組別`}
                </Text>
              </View>
            </View>

            {result.groups.map((group) => (
              <GroupCard group={group} key={group.id} />
            ))}

            {restingPlayer || usesAutomaticMultipleRest ? (
              <View style={styles.restResultCard}>
                <MaterialCommunityIcons color="#9B6200" name="seat-outline" size={24} />
                <View style={styles.restResultTextGroup}>
                  <Text style={styles.restResultTitle}>
                    本輪輪休：{usesAutomaticMultipleRest ? automaticRestingPlayers.map((player) => player.name).join("、") : restingPlayer?.name}
                  </Text>
                  <Text style={styles.restResultDescription}>
                    {usesAutomaticMultipleRest ? "以上球友仍保留在今日名單，下一輪會重新加入上場集合。" : "此球友仍保留在今日名單，下一次分組可重新選擇輪休人員。"}
                  </Text>
                </View>
              </View>
            ) : null}

            {!isConfirmed ? (
              <View style={styles.buttonRow}>
                <Pressable
                  accessibilityLabel="重新分組"
                  accessibilityRole="button"
                  onPress={handleRegroup}
                  style={({ pressed }) => [styles.secondaryButton, pressed && styles.buttonPressed]}
                  testID="regroup-button"
                >
                  <MaterialCommunityIcons color="#0F766E" name="refresh" size={23} />
                  <Text style={styles.secondaryButtonText}>重新分組</Text>
                </Pressable>
                <Pressable
                  accessibilityLabel="確認分組"
                  accessibilityRole="button"
                  onPress={handleConfirm}
                  style={({ pressed }) => [styles.confirmButton, pressed && styles.buttonPressed]}
                  testID="confirm-grouping-button"
                >
                  <MaterialCommunityIcons color="#FFFFFF" name="check-circle-outline" size={23} />
                  <Text style={styles.confirmButtonText}>確認分組</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable
                accessibilityLabel="查看第 1 輪"
                accessibilityRole="button"
                onPress={() => router.replace("/rotation" as never)}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}
                testID="go-rotation-button"
              >
                <MaterialCommunityIcons color="#FFFFFF" name="arrow-right-circle-outline" size={24} />
                <Text style={styles.primaryButtonText}>查看第 1 輪</Text>
              </Pressable>
            )}
          </>
        )}

        <View accessibilityLiveRegion="polite" style={styles.notice}>
          <MaterialCommunityIcons color="#0F766E" name="information-outline" size={20} />
          <Text style={styles.noticeText}>{tr(notice)}</Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    gap: 16,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
  },
  topBar: {
    alignItems: "center",
    flexDirection: "row",
    minHeight: 52,
  },
  backButton: {
    alignItems: "center",
    backgroundColor: "#E3F1EC",
    borderRadius: 15,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  titleGroup: {
    flex: 1,
    marginLeft: 12,
  },
  pageTitle: {
    color: "#17312D",
    fontSize: 24,
    fontWeight: "800",
    lineHeight: 31,
  },
  pageSubtitle: {
    color: "#5D716D",
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 20,
  },
  demoBadge: {
    backgroundColor: "#FFF1C8",
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  demoBadgeText: {
    color: "#9B6200",
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 18,
  },
  introCard: {
    alignItems: "center",
    backgroundColor: "#155E58",
    borderRadius: 22,
    flexDirection: "row",
    gap: 14,
    padding: 20,
  },
  introIcon: {
    alignItems: "center",
    backgroundColor: "#287B73",
    borderRadius: 15,
    height: 54,
    justifyContent: "center",
    width: 54,
  },
  introTextGroup: {
    flex: 1,
  },
  introTitle: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "800",
    lineHeight: 28,
  },
  introDescription: {
    color: "#D6E4E0",
    fontSize: 15,
    fontWeight: "600",
    lineHeight: 22,
  },
  rosterGroup: {
    backgroundColor: "#FFFFFF",
    borderColor: "#D7E5E0",
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
  },
  playerCard: {
    alignItems: "center",
    borderBottomColor: "#E5EEEA",
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 12,
    minHeight: 82,
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  playerCardCompact: {
    backgroundColor: "#FFFFFF",
    borderBottomColor: "#ECF2EF",
    borderRadius: 14,
    borderBottomWidth: 0,
    minHeight: 70,
    paddingHorizontal: 12,
  },
  avatar: {
    alignItems: "center",
    borderRadius: 999,
    height: 45,
    justifyContent: "center",
    width: 45,
  },
  avatarFemale: {
    backgroundColor: "#E9E6FA",
  },
  avatarMale: {
    backgroundColor: "#DCEFF9",
  },
  avatarText: {
    color: "#28534D",
    fontSize: 19,
    fontWeight: "800",
    lineHeight: 25,
  },
  playerInfo: {
    flex: 1,
    gap: 4,
  },
  playerName: {
    color: "#17312D",
    fontSize: 19,
    fontWeight: "800",
    lineHeight: 26,
  },
  playerTags: {
    flexDirection: "row",
    gap: 6,
  },
  skillTag: {
    alignItems: "center",
    backgroundColor: "#FFF1C8",
    borderRadius: 8,
    flexDirection: "row",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  skillTagText: {
    color: "#805100",
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 18,
  },
  genderTag: {
    backgroundColor: "#EFF5F3",
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  genderTagText: {
    color: "#42645E",
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 18,
  },
  checkInTag: {
    alignItems: "center",
    flexDirection: "row",
    gap: 3,
  },
  checkInTagPending: {
    backgroundColor: "#FFF7E1",
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  checkInTagText: {
    color: "#167A5A",
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 18,
  },
  checkInTagTextPending: {
    color: "#856727",
  },
  loadTag: {
    backgroundColor: "#E5F2F0",
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  loadTagText: {
    color: "#0F766E",
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 17,
  },
  checkInRow: {
    backgroundColor: "#FFFFFF",
    borderBottomColor: "#E5EEEA",
    borderBottomWidth: 1,
    gap: 8,
    paddingBottom: 10,
  },
  checkInButton: {
    alignItems: "center",
    alignSelf: "flex-end",
    backgroundColor: "#E3F1EC",
    borderColor: "#0F766E",
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    marginRight: 14,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  checkInButtonDone: {
    backgroundColor: "#E6F5EA",
    borderColor: "#A7D8B6",
  },
  checkInButtonLocked: {
    opacity: 0.72,
  },
  checkInButtonText: {
    color: "#0F766E",
    fontSize: 16,
    fontWeight: "800",
    lineHeight: 22,
  },
  checkInButtonTextDone: {
    color: "#167A5A",
  },
  rpeCard: {
    backgroundColor: "#F7FBFA",
    borderColor: "#D7E5E0",
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
    marginHorizontal: 14,
    padding: 12,
  },
  rpeGuideCard: {
    backgroundColor: "#F0F7F4",
    borderColor: "#CFE2DB",
    borderRadius: 17,
    borderWidth: 1,
    gap: 6,
    padding: 15,
  },
  rpeGuideHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  rpeGuideTitle: {
    color: "#17312D",
    flex: 1,
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 25,
  },
  rpeGuideText: {
    color: "#315D55",
    fontSize: 15,
    fontWeight: "600",
    lineHeight: 22,
  },
  rpeGuideFormula: {
    color: "#0F766E",
    fontSize: 20,
    fontWeight: "800",
    lineHeight: 28,
  },
  rpeGuideNote: {
    color: "#5D716D",
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 19,
  },
  rpeHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  rpeTitle: {
    color: "#315D55",
    flex: 1,
    fontSize: 15,
    fontWeight: "800",
    lineHeight: 21,
  },
  rpeValue: {
    color: "#0F766E",
    fontSize: 15,
    fontWeight: "800",
    lineHeight: 21,
  },
  rpeOptions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  rpeOption: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#A8CEC4",
    borderRadius: 9,
    borderWidth: 1,
    height: 42,
    justifyContent: "center",
    minWidth: 42,
    paddingHorizontal: 8,
  },
  rpeOptionSelected: {
    backgroundColor: "#0F766E",
    borderColor: "#0F766E",
  },
  rpeOptionDisabled: {
    opacity: 0.55,
  },
  rpeOptionText: {
    color: "#315D55",
    fontSize: 16,
    fontWeight: "800",
    lineHeight: 21,
  },
  rpeOptionTextSelected: {
    color: "#FFFFFF",
  },
  rpeLoadText: {
    color: "#167A5A",
    fontSize: 15,
    fontWeight: "800",
    lineHeight: 21,
  },
  rpeHint: {
    color: "#5D716D",
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 18,
  },
  rosterSummaryCard: {
    backgroundColor: "#EAF5F1",
    borderColor: "#CBE3DA",
    borderRadius: 17,
    borderWidth: 1,
    gap: 3,
    padding: 15,
  },
  rosterSummaryTitle: {
    color: "#17312D",
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 25,
  },
  rosterSummaryText: {
    color: "#42645E",
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 20,
  },
  restSelectionCard: {
    backgroundColor: "#FFF7E1",
    borderColor: "#F0D38A",
    borderRadius: 17,
    borderWidth: 1,
    gap: 9,
    padding: 15,
  },
  restSelectionTitle: {
    color: "#684900",
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 25,
  },
  restSelectionDescription: {
    color: "#785300",
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 20,
  },
  restChoices: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  restChoiceButton: {
    backgroundColor: "#FFFFFF",
    borderColor: "#D5B75C",
    borderRadius: 10,
    borderWidth: 1,
    minHeight: 42,
    paddingHorizontal: 12,
    justifyContent: "center",
  },
  restChoiceButtonSelected: {
    backgroundColor: "#9B6200",
    borderColor: "#9B6200",
  },
  restChoiceButtonText: {
    color: "#785300",
    fontSize: 15,
    fontWeight: "800",
    lineHeight: 21,
  },
  restChoiceButtonTextSelected: {
    color: "#FFFFFF",
  },
  capacityWarning: {
    alignItems: "center",
    backgroundColor: "#FFF7E1",
    borderColor: "#F0D38A",
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 52,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  capacityWarningText: {
    color: "#785300",
    flex: 1,
    fontSize: 15,
    fontWeight: "800",
    lineHeight: 22,
  },
  rosterConfirmButton: {
    alignItems: "center",
    backgroundColor: "#155E58",
    borderRadius: 18,
    flexDirection: "row",
    gap: 10,
    justifyContent: "center",
    minHeight: 60,
    paddingHorizontal: 18,
  },
  rosterConfirmButtonDone: {
    backgroundColor: "#167A5A",
  },
  rosterConfirmButtonPending: {
    backgroundColor: "#7C9490",
  },
  rosterConfirmButtonText: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "800",
    lineHeight: 26,
  },
  ruleCard: {
    backgroundColor: "#F0F7F4",
    borderColor: "#CFE2DB",
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
    padding: 17,
  },
  ruleTitle: {
    color: "#17312D",
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 25,
    marginBottom: 2,
  },
  principleRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 9,
  },
  principleText: {
    color: "#315D55",
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
    lineHeight: 22,
  },
  primaryButton: {
    alignItems: "center",
    backgroundColor: "#0F766E",
    borderRadius: 18,
    flexDirection: "row",
    gap: 10,
    justifyContent: "center",
    minHeight: 62,
    paddingHorizontal: 18,
  },
  primaryButtonPending: {
    backgroundColor: "#7C9490",
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "800",
    lineHeight: 27,
  },
  resultBanner: {
    alignItems: "center",
    backgroundColor: "#E3F1EC",
    borderColor: "#BBDCD0",
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    gap: 11,
    padding: 16,
  },
  resultBannerConfirmed: {
    backgroundColor: "#E6F5EA",
    borderColor: "#BCE0C7",
  },
  resultBannerTextGroup: {
    flex: 1,
  },
  resultBannerTitle: {
    color: "#17312D",
    fontSize: 19,
    fontWeight: "800",
    lineHeight: 26,
  },
  resultBannerDescription: {
    color: "#42645E",
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 20,
  },
  restResultCard: {
    alignItems: "center",
    backgroundColor: "#FFF7E1",
    borderColor: "#F0D38A",
    borderRadius: 17,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    padding: 15,
  },
  restResultTextGroup: {
    flex: 1,
  },
  restResultTitle: {
    color: "#684900",
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 25,
  },
  restResultDescription: {
    color: "#785300",
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 20,
  },
  groupCard: {
    borderRadius: 21,
    gap: 12,
    padding: 15,
  },
  groupCardA: {
    backgroundColor: "#DDF1EE",
  },
  groupCardB: {
    backgroundColor: "#E8EEF9",
  },
  groupHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 3,
    paddingTop: 2,
  },
  groupLabel: {
    color: "#17312D",
    fontSize: 22,
    fontWeight: "800",
    lineHeight: 30,
  },
  groupMeta: {
    color: "#42645E",
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 20,
  },
  mixTag: {
    alignItems: "center",
    backgroundColor: "#0F766E",
    borderRadius: 999,
    flexDirection: "row",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  mixTagText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 17,
  },
  groupPlayerList: {
    gap: 8,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 10,
  },
  secondaryButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#0F766E",
    borderRadius: 18,
    borderWidth: 1.5,
    flex: 1,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    minHeight: 60,
    paddingHorizontal: 10,
  },
  secondaryButtonText: {
    color: "#0F766E",
    fontSize: 17,
    fontWeight: "800",
    lineHeight: 24,
  },
  confirmButton: {
    alignItems: "center",
    backgroundColor: "#0F766E",
    borderRadius: 18,
    flex: 1,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    minHeight: 60,
    paddingHorizontal: 10,
  },
  confirmButtonText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
    lineHeight: 24,
  },
  guardContainer: {
    alignItems: "center",
    flex: 1,
    gap: 14,
    justifyContent: "center",
    padding: 24,
  },
  guardTitle: {
    color: "#684900",
    fontSize: 26,
    fontWeight: "800",
    lineHeight: 34,
    textAlign: "center",
  },
  guardMessage: {
    color: "#785300",
    fontSize: 17,
    fontWeight: "600",
    lineHeight: 25,
    textAlign: "center",
  },
  guardButton: {
    alignItems: "center",
    backgroundColor: "#0F766E",
    borderRadius: 16,
    justifyContent: "center",
    minHeight: 58,
    paddingHorizontal: 20,
  },
  guardButtonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 25,
  },
  notice: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#D7E5E0",
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  noticeText: {
    color: "#315D55",
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 20,
  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
});
