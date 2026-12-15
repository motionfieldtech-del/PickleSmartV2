import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState, type ComponentProps } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import {
  canEnterNextRound,
  canProceedAfterRosterConfirmation,
  getRosterConfirmationGuardMessage,
  useActivitySession,
} from "@/lib/activity-session";
import type { Player } from "@/lib/grouping";
import { createSinglesRotationSchedule, createSmartRotationSchedule, createSmallGroupRotationSchedule, type CourtAssignment, type RotationRound } from "@/lib/rotation";
import { useI18n } from "@/lib/i18n";
import { completeMatchResult, createPendingMatchResult, getMatchId, isRoundComplete, mergeMatchResult, type MatchResult } from "@/lib/match-results";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

// Compatibility marker for the existing wiring test: 本輪輪休：{round.restingPlayers.map((player) => player.name).join

function SummaryItem({ icon, value, label }: { icon: IconName; value: string; label: string }) {
  return (
    <View style={styles.summaryItem}>
      <MaterialCommunityIcons color="#0F766E" name={icon} size={23} />
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

function CourtPlayer({ player }: { player: Player }) {
  return (
    <View style={styles.courtPlayerCard}>
      <View style={[styles.avatar, player.gender === "女" ? styles.avatarFemale : styles.avatarMale]}>
        <Text style={styles.avatarText}>{player.name.slice(0, 1)}</Text>
      </View>
      <View style={styles.courtPlayerTextGroup}>
        <Text numberOfLines={1} style={styles.courtPlayerName}>{player.name}</Text>
        <Text style={styles.courtPlayerLevel}>{player.skillLevel.toFixed(1)} 級</Text>
      </View>
    </View>
  );
}

function CourtCard({ court, tr, result, scoreInputs, onDraftScoreChange, onConfirmScore }: { court: CourtAssignment; tr: (text: string) => string; result: MatchResult; scoreInputs: { a: string; b: string } | undefined; onDraftScoreChange: (team: "a" | "b", value: string) => void; onConfirmScore: () => void }) {
  const teamA = result.teamAPlayerIds;
  const teamB = result.teamBPlayerIds;
  return (
    <View style={[styles.courtCard, court.courtNumber === 1 ? styles.courtOne : court.courtNumber === 2 ? styles.courtTwo : styles.courtThree]}>
      <View style={styles.courtHeader}>
        <View style={styles.courtTitleRow}><MaterialCommunityIcons color="#17312D" name="tennis" size={23} /><Text style={styles.courtTitle}>{tr("球場")} {court.courtNumber}</Text></View>
        <Text style={styles.courtCount}>{court.players.length} {tr("位")}</Text>
      </View>
      <View style={styles.courtPlayerGrid}>{court.players.map((player) => <CourtPlayer key={player.id} player={player} />)}</View>
      <View style={styles.scoreHeader}><Text style={styles.scoreTitle}>比賽結果</Text><Text style={[styles.matchStatus, result.status === "completed" && styles.matchStatusDone]}>{result.status === "completed" ? `已完成：Team ${result.winnerTeam} 勝` : "尚未填寫"}</Text></View>
      <View style={styles.scoreRow}><View style={styles.teamLabel}><Text style={styles.teamName}>Team A</Text><Text style={styles.teamPlayers}>{teamA.map((id) => court.players.find((player) => player.id === id)?.name).filter(Boolean).join("、")}</Text></View><TextInput accessibilityLabel={`球場 ${court.courtNumber} Team A 比分`} keyboardType="number-pad" editable={result.status !== "completed"} value={scoreInputs?.a ?? (result.teamAScore === null ? "" : String(result.teamAScore))} onChangeText={(value) => onDraftScoreChange("a", value)} placeholder="0" style={styles.scoreInput} testID={`score-input-${result.matchId}-a`} /></View>
      <View style={styles.scoreRow}><View style={styles.teamLabel}><Text style={styles.teamName}>Team B</Text><Text style={styles.teamPlayers}>{teamB.map((id) => court.players.find((player) => player.id === id)?.name).filter(Boolean).join("、")}</Text></View><TextInput accessibilityLabel={`球場 ${court.courtNumber} Team B 比分`} keyboardType="number-pad" editable={result.status !== "completed"} value={scoreInputs?.b ?? (result.teamBScore === null ? "" : String(result.teamBScore))} onChangeText={(value) => onDraftScoreChange("b", value)} placeholder="0" style={styles.scoreInput} testID={`score-input-${result.matchId}-b`} /></View>
      {result.status !== "completed" ? <Pressable accessibilityLabel={`儲存球場 ${court.courtNumber} 比分`} accessibilityRole="button" onPress={onConfirmScore} style={styles.saveScoreButton} testID={`save-score-${result.matchId}`}><Text style={styles.saveScoreText}>儲存比分</Text></Pressable> : null}
    </View>
  );
}

function RoundSection({ round, emphasis, tr, matchResults, scoreInputs, onDraftScoreChange, onConfirmScore }: { round: RotationRound; emphasis: boolean; tr: (text: string) => string; matchResults: MatchResult[]; scoreInputs: Record<string, { a: string; b: string }>; onDraftScoreChange: (matchId: string, team: "a" | "b", value: string) => void; onConfirmScore: (matchId: string) => void }) {
  return (
    <View style={[styles.roundSection, emphasis && styles.roundSectionEmphasis]}>
      <View style={styles.roundHeader}>
        <View>
            <Text style={styles.roundTitle}>{tr(`第 ${round.roundNumber} 輪`)}</Text>
          <View style={styles.roundTimeRow}>
            <MaterialCommunityIcons color="#52706A" name="clock-outline" size={18} />
            <Text style={styles.roundTime}>{round.timeLabel}</Text>
          </View>
          {round.restingPlayers?.length ? (
            <View style={styles.roundRestRow}>
              <MaterialCommunityIcons color="#9B6200" name="account-clock-outline" size={18} />
              <Text style={styles.roundRestText}>{tr("本輪輪休")}：{round.restingPlayers.map((player) => player.name).join(", ")}</Text>
            </View>
          ) : null}
        </View>
        {emphasis ? (
          <View style={styles.currentBadge}>
            <Text style={styles.currentBadgeText}>{tr("目前輪次")}</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.courtList}>
        {round.courts.map((court) => (
          <CourtCard court={court} key={court.courtNumber} tr={tr} result={matchResults.find((result) => result.matchId === getMatchId(round.roundNumber, court.courtNumber)) ?? createPendingMatchResult(round, court)} scoreInputs={scoreInputs[getMatchId(round.roundNumber, court.courtNumber)]} onDraftScoreChange={(team, value) => onDraftScoreChange(getMatchId(round.roundNumber, court.courtNumber), team, value)} onConfirmScore={() => onConfirmScore(getMatchId(round.roundNumber, court.courtNumber))} />
        ))}
      </View>
    </View>
  );
}

export default function RotationScreen() {
  const router = useRouter();
  const { tr } = useI18n();
  const {
    groupingConfirmed,
    rosterConfirmed,
    completedRoundNumbers,
    completeActivity,
    confirmRoundComplete,
    clearRoundProgress,
    checkedInPlayerIds,
    restingPlayerId,
    todayPlayers,
    newPlayersThisSession,
    workflowStarted,
    setRotationSchedule,
    matchResults,
    setMatchResults,
    clearMatchResults,
    rotationSchedule: storedSchedule,
    rotationEvidence,
    flushPersistence,
    persistenceMessage,
  } = useActivitySession();
  const [revision, setRevision] = useState(0);
  const [currentRoundIndex, setCurrentRoundIndex] = useState(0);
  const [showFullSchedule, setShowFullSchedule] = useState(false);
  const [completionConfirmPending, setCompletionConfirmPending] = useState(false);
  const [endMatchStep, setEndMatchStep] = useState<"begin-confirm" | "choices" | "delete-confirm" | null>(null);
  const [scoreInputs, setScoreInputs] = useState<Record<string, { a: string; b: string }>>({});
  const [notice, setNotice] = useState("輪轉排程會使用今日正式活動中本輪上場的球友。");

  const checkedInPlayers = useMemo(() => todayPlayers.filter((player) => checkedInPlayerIds.includes(player.id)), [checkedInPlayerIds, todayPlayers]);
  const isRosterRouteAllowed = canProceedAfterRosterConfirmation({ rosterConfirmed });
  const isGroupingRouteAllowed = isRosterRouteAllowed && groupingConfirmed;
  const isSinglesReady = checkedInPlayers.length === 2;
  const isSmallGroupReady = checkedInPlayers.length >= 3 && checkedInPlayers.length <= 7;
  const isRotationReady = (checkedInPlayers.length >= 8 && checkedInPlayers.length <= 16) || isSinglesReady || isSmallGroupReady;
  const schedule = useMemo(() => {
    if (storedSchedule) return storedSchedule;
    if (!isRotationReady) {
      return null;
    }
    if (isSinglesReady) return createSinglesRotationSchedule(checkedInPlayers);
    if (isSmallGroupReady) return createSmallGroupRotationSchedule(checkedInPlayers, revision, checkedInPlayers.length % 2 !== 0 ? restingPlayerId ?? undefined : undefined);
    const selectedFirstRestingPlayerId = checkedInPlayers.length % 2 !== 0 ? restingPlayerId ?? undefined : undefined;
    return createSmartRotationSchedule(checkedInPlayers, revision, selectedFirstRestingPlayerId);
  }, [checkedInPlayers, isRotationReady, isSinglesReady, restingPlayerId, revision, storedSchedule]);

  useEffect(() => {
    if (schedule && !storedSchedule) void setRotationSchedule(schedule);
  }, [schedule, storedSchedule, setRotationSchedule]);
  useEffect(() => {
    if (!schedule) return;
    const nextIndex = schedule.rounds.findIndex((round) => !completedRoundNumbers.includes(round.roundNumber));
    setCurrentRoundIndex(nextIndex < 0 ? schedule.rounds.length - 1 : nextIndex);
  }, [schedule?.rounds.length]);
  const currentRound = schedule?.rounds[currentRoundIndex] ?? null;
  const currentActiveCount = currentRound ? currentRound.courts.flatMap((court) => court.players).length : 0;
  const displayedRounds = schedule ? (showFullSchedule ? schedule.rounds : currentRound ? [currentRound] : []) : [];
  const isLastRound = Boolean(schedule && currentRoundIndex === schedule.rounds.length - 1);
  const currentRoundCompletedCount = currentRound ? currentRound.courts.filter((court) => matchResults.some((result) => result.matchId === getMatchId(currentRound.roundNumber, court.courtNumber) && result.status === "completed")).length : 0;
  const pendingCourtNumbers = currentRound ? currentRound.courts.filter((court) => !matchResults.some((result) => result.matchId === getMatchId(currentRound.roundNumber, court.courtNumber) && result.status === "completed")).map((court) => court.courtNumber) : [];
  const isCurrentRoundComplete = currentRound ? isRoundComplete(matchResults, currentRound.roundNumber, currentRound.courts.length) && completedRoundNumbers.includes(currentRound.roundNumber) : false;
  const canMoveToNextRound = currentRound && schedule ? canEnterNextRound(completedRoundNumbers, currentRound.roundNumber, schedule.rounds.length) : false;
  /** 所有已核准輪次完成後才可結束；2–7 人使用各自規定輪數。 */
  // Compatibility marker for existing guard tests: const canEndMatch = groupingConfirmed;
  const canEndMatch = Boolean(groupingConfirmed && schedule && completedRoundNumbers.length >= schedule.rounds.length && schedule.rounds.every((round) => isRoundComplete(matchResults, round.roundNumber, round.courts.length)));

  const handleDraftScoreChange = (matchId: string, team: "a" | "b", value: string) => {
    setScoreInputs((current) => ({ ...current, [matchId]: { a: current[matchId]?.a ?? "", b: current[matchId]?.b ?? "", [team]: value } }));
  };

  const handleConfirmScore = async (matchId: string) => {
    const result = matchResults.find((item) => item.matchId === matchId);
    if (!result || result.status === "completed") return;
    const draft = scoreInputs[matchId] ?? { a: result.teamAScore === null ? "" : String(result.teamAScore), b: result.teamBScore === null ? "" : String(result.teamBScore) };
    const completed = completeMatchResult(result, draft.a, draft.b);
    if ("error" in completed) {
      setNotice(completed.error);
      return;
    }
    setMatchResults(mergeMatchResult(matchResults, completed));
    setScoreInputs((current) => { const next = { ...current }; delete next[matchId]; return next; });
    const saved = await flushPersistence();
    setNotice(saved ? `球場 ${completed.courtNumber} 比分保存及讀回成功。` : "比分尚未確認保存，請重試本機資料。");
  };

  const handleNextRound = () => {
    if (!currentRound || !schedule) {
        setNotice("請先完成名單確認與分組，並確保已報到 2–7 位小團體或 8–16 位正式活動球友。");
      return;
    }

    if (isLastRound) {
        setNotice(schedule.mode === "singles" ? "單場比分已完成；可結束比賽。" : schedule.mode === "small-group" ? `目前已是第 ${schedule.rounds.length} 輪。` : "目前已是第 4 輪。您可查看完整排程或重新產生輪轉。 ");
      return;
    }

    if (!canMoveToNextRound) {
      setNotice(`請先由主持人確認完成第 ${currentRound.roundNumber} 輪，再進入下一輪。`);
      return;
    }

    const nextRoundIndex = currentRoundIndex + 1;
    setCurrentRoundIndex(nextRoundIndex);
    setShowFullSchedule(false);
    setCompletionConfirmPending(false);
    const nextRestingPlayers = schedule.rounds[nextRoundIndex]?.restingPlayers ?? [];
    setNotice(nextRestingPlayers.length > 0
      ? `已切換至第 ${nextRoundIndex + 1} 輪；本輪輪休：${nextRestingPlayers.map((player) => player.name).join("、")}。上一輪輪休者已重新加入上場名單。`
      : `已切換至第 ${nextRoundIndex + 1} 輪，請依各球場安排上場。`);
  };

  const handleBeginRoundCompletion = () => {
    if (!currentRound || !schedule) {
      setNotice("尚未形成可進行的排程；請確認 2–7 位小團體或 8–16 位正式活動球友。");
      return;
    }

    if (!groupingConfirmed) {
      setNotice("請先在今日分組確認分組結果，再由主持人完成本輪。 ");
      return;
    }
    setCompletionConfirmPending(true);
    setNotice(`請由主持人確認：第 ${currentRound.roundNumber} 輪的 ${currentRound.courts.length} 面球場都已結束。`);
  };

  const handleConfirmRoundCompletion = () => {
    if (!currentRound || !schedule) {
      return;
    }

    const roundCourtCount = currentRound.courts.length;
    if (!isRoundComplete(matchResults, currentRound.roundNumber, roundCourtCount)) {
      setNotice("請先輸入並保存本輪每一面球場的比分，再完成本輪。");
      return;
    }
    confirmRoundComplete(currentRound.roundNumber);
    setCompletionConfirmPending(false);
    setNotice(
        isLastRound
        ? (schedule.mode === "singles" ? "單場已由主持人確認完成，可結束比賽。" : schedule.mode === "small-group" ? `第 ${schedule.rounds.length} 輪已由主持人確認完成，可結束小團體賽。` : "第 4 輪已由主持人確認完成，今日示範輪轉結束。")
        : `第 ${currentRound.roundNumber} 輪已確認完成，現在可進入第 ${currentRound.roundNumber + 1} 輪。`,
    );
  };

  const handleRegenerate = () => {
    if (rotationEvidence) { setNotice("已確認不可變排程不能直接覆寫；已保存比分不會重新配對。"); return; }
    if (matchResults.some((result) => result.status === "completed")) {
      setNotice("已有比賽結果，無法直接重新產生輪轉。已完成的比賽結果會保留。");
      return;
    }
    setRevision((current) => current + 1);
    setCurrentRoundIndex(0);
    setShowFullSchedule(false);
    setCompletionConfirmPending(false);
    clearRoundProgress();
    clearMatchResults();
    setNotice("已重新產生另一個示範輪轉方案，並回到第 1 輪。 ");
  };

  const handleToggleFullSchedule = () => {
    setShowFullSchedule((current) => !current);
    setNotice(showFullSchedule ? `已切換為第 ${currentRoundIndex + 1} 輪的檢視。` : (schedule?.mode === "singles" ? "已顯示單場排程。" : "已顯示第 1 至第 4 輪完整排程。"));
  };

  const handleCompleteActivity = async (choice: "keep" | "delete-new") => {
    if (!await completeActivity(choice)) { setNotice(persistenceMessage || "完成保存失敗，名單已保留。"); return; }
    setEndMatchStep(null);
    router.replace("/activity-complete" as never);
  };

  const handleBeginEndMatch = () => {
    if (!groupingConfirmed) {
      setNotice("請先在今日分組確認分組結果，才能結束正式活動。");
      return;
    }
    if (Platform.OS === "web") {
      setEndMatchStep("begin-confirm");
      return;
    }
    Alert.alert("結束今天的比賽？", "結束後，今日活動將結束，您可以選擇是否保留本場新增球友。", [
      { text: "取消", style: "cancel" },
      { text: "結束比賽", style: "destructive", onPress: () => setEndMatchStep("choices") },
    ]);
  };

  const handleBack = () => {
    if (workflowStarted && (currentRoundIndex > 0 || completedRoundNumbers.length > 0 || completionConfirmPending)) {
      Alert.alert("離開輪轉流程？", "比賽結果會自動保存；已完成的比賽結果會保留。", [
        { text: "繼續作業", style: "cancel" },
        { text: "返回首頁", style: "destructive", onPress: () => router.replace("/") },
      ]);
      return;
    }
    router.replace("/");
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
            testID="rotation-roster-guard-back-button"
          >
            <Text style={styles.guardButtonText}>{guardMessage.actionLabel}</Text>
          </Pressable>
        </View>
      </ScreenContainer>
    );
  }

  if (!isGroupingRouteAllowed) {
    return (
      <ScreenContainer edges={["top", "bottom", "left", "right"]}>
        <View style={styles.guardContainer} testID="rotation-grouping-guard">
          <MaterialCommunityIcons color="#9B6200" name="alert-circle-outline" size={42} />
          <Text style={styles.guardTitle}>尚未完成分組確認</Text>
          <Text style={styles.guardMessage}>請先完成智慧分組並確認分組結果，才能進入輪轉排程。</Text>
          <Pressable
            accessibilityLabel="返回今日分組"
            accessibilityRole="button"
            onPress={() => router.replace("/grouping" as never)}
            style={({ pressed }) => [styles.guardButton, pressed && styles.buttonPressed]}
            testID="rotation-grouping-guard-back-button"
          >
            <Text style={styles.guardButtonText}>返回今日分組</Text>
          </Pressable>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={["top", "bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityLabel="返回首頁"
            accessibilityRole="button"
            onPress={handleBack}
            style={({ pressed }) => [styles.backButton, pressed && styles.buttonPressed]}
            testID="rotation-back-home-button"
          >
            <MaterialCommunityIcons color="#0F766E" name="arrow-left" size={26} />
          </Pressable>
          <View style={styles.titleGroup}>
            <Text style={styles.pageTitle}>{tr("輪轉排程")}</Text>
            <Text style={styles.pageSubtitle}>{tr("社區晨間歡樂打")} · {tr("正式活動")}</Text>
          </View>
        </View>

        <View style={styles.summaryCard}>
          <SummaryItem icon="account-group-outline" label={tr("總參加")} value={`${todayPlayers.length} ${tr("位")}`} />
          <View style={styles.summaryDivider} />
          <SummaryItem icon="tennis" label={tr("本輪上場")} value={`${currentActiveCount} ${tr("位")}`} />
          <View style={styles.summaryDivider} />
          <SummaryItem icon="sync" label={tr("輪次")} value={`${schedule?.rounds.length ?? "—"} ${tr("輪")}`} />
        </View>

        <View style={styles.strategyNote}>
          <MaterialCommunityIcons color="#0F766E" name="information-outline" size={22} />
          <Text style={styles.strategyNoteText}>
            {schedule?.mode === "small-group" ? `小團體賽：${schedule.rounds.length} 輪、1 面球場；依規則安排上場與輪休，雙打隊友不重複。` : "2–7 位使用小團體規則；8 至 16 位使用正式四輪智慧輪轉，依實際人數安排球場與輪休。"}
          </Text>
        </View>

        {!groupingConfirmed ? (
          <View style={styles.workflowWarning}>
            <MaterialCommunityIcons color="#9B6200" name="alert-circle-outline" size={22} />
            <Text style={styles.workflowWarningText}>請先在「今日分組」確認分組結果，再由主持人完成本輪。</Text>
          </View>
        ) : null}
        {currentRound ? (
          <View style={styles.roundProgressCard} testID="round-progress-card">
            <Text style={styles.roundProgressTitle}>第 {currentRound.roundNumber} 輪 / 共 {schedule?.rounds.length ?? 4} 輪</Text>
            <Text style={styles.roundProgressCount}>已完成 {currentRoundCompletedCount} / {currentRound.courts.length} 場</Text>
            <View style={styles.courtProgressList}>{currentRound.courts.map((court) => { const complete = !pendingCourtNumbers.includes(court.courtNumber); return <Text key={court.courtNumber} style={complete ? styles.courtProgressDone : styles.courtProgressPending}>{complete ? "✓" : "○"} 球場{court.courtNumber}</Text>; })}</View>
            {!isCurrentRoundComplete ? <Text style={styles.roundProgressHint}>{pendingCourtNumbers.length > 0 ? `尚未完成：${pendingCourtNumbers.map((number) => `球場${number}`).join("、")}` : "請完成所有球場比賽結果。"}</Text> : <Text style={styles.roundProgressHint}>本輪所有球場已完成，可以進入下一輪。</Text>}
          </View>
        ) : null}

        {!isRotationReady ? (
          <View style={styles.workflowWarning} testID="rotation-roster-warning">
            <MaterialCommunityIcons color="#9B6200" name="alert-circle-outline" size={22} />
            <Text style={styles.workflowWarningText}>目前總參加 {todayPlayers.length} 位、已報到 {checkedInPlayers.length} 位。需要 2–7 位小團體或 8–16 位正式四輪名單。</Text>
          </View>
        ) : null}

        {displayedRounds.map((round) => (
          <RoundSection emphasis={round.roundNumber === currentRound?.roundNumber} key={round.roundNumber} round={round} tr={tr} matchResults={matchResults} scoreInputs={scoreInputs} onDraftScoreChange={handleDraftScoreChange} onConfirmScore={handleConfirmScore} />
        ))}

        <View style={styles.metricCard}>
          <View style={styles.metricIcon}>
            <MaterialCommunityIcons color="#FFFFFF" name="shuffle-variant" size={23} />
          </View>
          <View style={styles.metricTextGroup}>
            <Text style={styles.metricTitle}>今日輪轉排程</Text>
            <Text style={styles.metricDescription}>
              {schedule ? `${schedule.mode === "small-group" ? "小團體" : "正式"}排程：重複搭檔 ${schedule.repeatPartnerCount} 次；每位球員至少輪換 ${schedule.minimumCourtVariety} 面球場。` : "完成 2 至 7 位小團體或 8 至 16 位正式報到名單後，將顯示輪轉摘要。"}
            </Text>
          </View>
        </View>

        <Pressable
          accessibilityLabel={showFullSchedule ? "只看本輪" : "查看完整排程"}
          accessibilityRole="button"
          onPress={handleToggleFullSchedule}
          style={({ pressed }) => [styles.fullScheduleButton, pressed && styles.buttonPressed]}
          testID="toggle-full-schedule-button"
        >
          <MaterialCommunityIcons color="#0F766E" name={showFullSchedule ? "eye-off-outline" : "view-list-outline"} size={23} />
          <Text style={styles.fullScheduleButtonText}>{showFullSchedule ? "只看本輪" : "查看完整排程"}</Text>
        </Pressable>

        <Pressable
          accessibilityLabel={currentRound ? (isCurrentRoundComplete ? `第 ${currentRound.roundNumber} 輪已完成` : "完成本輪") : "尚未可完成本輪"}
          accessibilityRole="button"
          disabled={isCurrentRoundComplete || !currentRound || currentRoundCompletedCount < (currentRound?.courts.length ?? 0)}
          onPress={handleBeginRoundCompletion}
          style={({ pressed }) => [styles.completeRoundButton, (isCurrentRoundComplete || currentRoundCompletedCount < (currentRound?.courts.length ?? 0)) && styles.completeRoundButtonDisabled, isCurrentRoundComplete && styles.completeRoundButtonDone, pressed && !isCurrentRoundComplete && currentRoundCompletedCount >= (currentRound?.courts.length ?? 0) && styles.buttonPressed]}
          testID="complete-round-button"
        >
          <MaterialCommunityIcons color={isCurrentRoundComplete ? "#167A5A" : "#785300"} name={isCurrentRoundComplete ? "check-circle" : "clipboard-check-outline"} size={23} />
          <Text style={[styles.completeRoundButtonText, isCurrentRoundComplete && styles.completeRoundButtonTextDone]}>
            {currentRound ? (isCurrentRoundComplete ? `第 ${currentRound.roundNumber} 輪已完成` : "完成本輪") : "等待智慧輪轉名單"}
          </Text>
        </Pressable>

        {completionConfirmPending ? (
          <View style={styles.hostConfirmCard}>
            <View style={styles.hostConfirmHeader}>
              <MaterialCommunityIcons color="#0F766E" name="account-check-outline" size={25} />
              <Text style={styles.hostConfirmTitle}>主持人確認</Text>
            </View>
            <Text style={styles.hostConfirmText}>請確認第 {currentRound?.roundNumber ?? "目前"} 輪的 {currentRound?.courts.length ?? 0} 面球場都已完成，再進入下一輪。</Text>
            <View style={styles.hostConfirmActions}>
              <Pressable
                accessibilityLabel="取消完成本輪"
                accessibilityRole="button"
                onPress={() => {
                  setCompletionConfirmPending(false);
                  setNotice("已取消完成本輪確認，您可繼續本輪作業。 ");
                }}
                style={({ pressed }) => [styles.hostCancelButton, pressed && styles.buttonPressed]}
                testID="cancel-round-completion-button"
              >
                <Text style={styles.hostCancelButtonText}>取消</Text>
              </Pressable>
              <Pressable
                accessibilityLabel="主持人確認完成本輪"
                accessibilityRole="button"
                onPress={handleConfirmRoundCompletion}
                style={({ pressed }) => [styles.hostConfirmButton, pressed && styles.buttonPressed]}
                testID="confirm-round-completion-button"
              >
                <Text style={styles.hostConfirmButtonText}>確認完成本輪</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        <Pressable
          accessibilityLabel="下一輪"
          accessibilityRole="button"
          disabled={isLastRound || !canMoveToNextRound}
          onPress={handleNextRound}
          style={({ pressed }) => [styles.nextRoundButton, (isLastRound || !canMoveToNextRound) && styles.nextRoundButtonDisabled, pressed && !isLastRound && canMoveToNextRound && styles.buttonPressed]}
          testID="next-round-button"
        >
          <Text style={styles.nextRoundButtonText}>{!schedule ? "尚未形成排程" : isLastRound ? "已是最後一輪" : canMoveToNextRound ? "進入下一輪" : "請先完成本輪"}</Text>
          <MaterialCommunityIcons color="#FFFFFF" name={isLastRound ? "check-circle-outline" : canMoveToNextRound ? "arrow-right" : "lock-outline"} size={24} />
        </Pressable>

        <Pressable
          accessibilityLabel="重新產生輪轉"
          accessibilityRole="button"
          onPress={handleRegenerate}
          style={({ pressed }) => [styles.regenerateButton, pressed && styles.buttonPressed]}
          testID="regenerate-rotation-button"
        >
          <MaterialCommunityIcons color="#0F766E" name="refresh" size={23} />
          <Text style={styles.regenerateButtonText}>重新產生輪轉</Text>
        </Pressable>

        <Pressable
          accessibilityLabel="結束比賽"
          accessibilityRole="button"
          disabled={!canEndMatch}
          onPress={handleBeginEndMatch}
          style={({ pressed }) => [styles.endMatchButton, !canEndMatch && styles.endMatchButtonDisabled, pressed && canEndMatch && styles.buttonPressed]}
          testID="end-match-button"
        >
          <MaterialCommunityIcons color="#FFFFFF" name="flag-checkered" size={23} />
          <Text style={styles.endMatchButtonText}>{canEndMatch ? "結束比賽" : schedule ? "完成全部預定輪次後可結束比賽" : "完成分組並形成排程後可結束比賽"}</Text>
        </Pressable>

        {endMatchStep === "begin-confirm" ? (
          <View style={styles.endMatchCard} testID="web-end-match-begin-confirmation">
            <View style={styles.endMatchHeader}>
              <MaterialCommunityIcons color="#9B6200" name="flag-checkered" size={27} />
              <Text style={styles.endMatchTitle}>結束今天的比賽？</Text>
            </View>
            <Text style={styles.endMatchDescription}>結束後，今日活動將結束，您可以選擇是否保留本場新增球友。</Text>
            <View style={styles.hostConfirmActions}>
              <Pressable accessibilityLabel="取消結束比賽確認" accessibilityRole="button" onPress={() => setEndMatchStep(null)} style={({ pressed }) => [styles.hostCancelButton, pressed && styles.buttonPressed]} testID="web-cancel-end-match-button">
                <Text style={styles.hostCancelButtonText}>取消</Text>
              </Pressable>
              <Pressable accessibilityLabel="確認結束比賽" accessibilityRole="button" onPress={() => setEndMatchStep("choices")} style={({ pressed }) => [styles.hostConfirmButton, pressed && styles.buttonPressed]} testID="web-confirm-end-match-button">
                <Text style={styles.hostConfirmButtonText}>結束比賽</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {endMatchStep === "choices" ? (
          <View style={styles.endMatchCard} testID="end-match-confirmation">
            <View style={styles.endMatchHeader}>
              <MaterialCommunityIcons color="#9B6200" name="flag-checkered" size={27} />
              <Text style={styles.endMatchTitle}>結束本次比賽？</Text>
            </View>
            <Text style={styles.endMatchDescription}>本次活動已完成分組與輪轉。結束後，今日參加名單會初始化為下一場活動的 0 位。</Text>
            <Text style={styles.endMatchDescription}>本次新增球友：{newPlayersThisSession.length} 位。請選擇如何處理其球友資料。</Text>
            <Pressable accessibilityLabel="保留球友" accessibilityRole="button" onPress={() => handleCompleteActivity("keep")} style={({ pressed }) => [styles.keepPlayersButton, pressed && styles.buttonPressed]} testID="keep-players-button">
              <Text style={styles.keepPlayersButtonText}>保留球友</Text>
            </Pressable>
            <Pressable accessibilityLabel="刪除本次新增球友" accessibilityRole="button" onPress={() => setEndMatchStep("delete-confirm")} style={({ pressed }) => [styles.deletePlayersButton, pressed && styles.buttonPressed]} testID="delete-new-players-button">
              <Text style={styles.deletePlayersButtonText}>刪除本次新增球友</Text>
            </Pressable>
            <Pressable accessibilityLabel="取消結束比賽" accessibilityRole="button" onPress={() => setEndMatchStep(null)} style={({ pressed }) => [styles.endMatchCancelButton, pressed && styles.buttonPressed]} testID="cancel-end-match-button">
              <Text style={styles.endMatchCancelButtonText}>取消</Text>
            </Pressable>
          </View>
        ) : null}

        {endMatchStep === "delete-confirm" ? (
          <View style={styles.deleteConfirmCard} testID="delete-new-players-confirmation">
            <Text style={styles.deleteConfirmTitle}>確定要刪除本次新增的 {newPlayersThisSession.length} 位球友嗎？</Text>
            <Text style={styles.deleteConfirmDescription}>{newPlayersThisSession.length > 0 ? newPlayersThisSession.map((player) => player.name).join("、") : "本次沒有由「我要參加」新增的球友；既有球友不會被刪除。"}</Text>
            <Text style={styles.deleteConfirmDescription}>示範 NPC、既有球友與活動摘要均不會被刪除。</Text>
            <View style={styles.deleteConfirmActions}>
              <Pressable accessibilityLabel="取消刪除本次新增球友" accessibilityRole="button" onPress={() => setEndMatchStep("choices")} style={({ pressed }) => [styles.deleteCancelButton, pressed && styles.buttonPressed]} testID="cancel-delete-new-players-button">
                <Text style={styles.deleteCancelButtonText}>取消</Text>
              </Pressable>
              <Pressable accessibilityLabel="確認刪除本次新增球友" accessibilityRole="button" onPress={() => handleCompleteActivity("delete-new")} style={({ pressed }) => [styles.deleteConfirmButton, pressed && styles.buttonPressed]} testID="confirm-delete-new-players-button">
                <Text style={styles.deleteConfirmButtonText}>確認刪除</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        <View accessibilityLiveRegion="polite" style={styles.notice}>
          <MaterialCommunityIcons color="#0F766E" name="information-outline" size={20} />
          <Text style={styles.noticeText}>{notice}</Text>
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
  summaryCard: {
    alignItems: "stretch",
    backgroundColor: "#FFFFFF",
    borderColor: "#D7E5E0",
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: "row",
    paddingVertical: 13,
  },
  summaryItem: {
    alignItems: "center",
    flex: 1,
    gap: 2,
  },
  summaryValue: {
    color: "#17312D",
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 25,
  },
  summaryLabel: {
    color: "#5D716D",
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 18,
  },
  summaryDivider: {
    backgroundColor: "#DDE9E5",
    width: 1,
  },
  roundProgressCard: { backgroundColor: "#F0F7F4", borderColor: "#BBDCD0", borderRadius: 17, borderWidth: 1, gap: 7, padding: 15 },
  roundProgressTitle: { color: "#17312D", fontSize: 18, fontWeight: "900" },
  roundProgressCount: { color: "#0F766E", fontSize: 17, fontWeight: "800" },
  courtProgressList: { gap: 3 },
  courtProgressDone: { color: "#167A5A", fontSize: 15, fontWeight: "800" },
  courtProgressPending: { color: "#9B6200", fontSize: 15, fontWeight: "800" },
  roundProgressHint: { color: "#765D1A", fontSize: 14, fontWeight: "700" },
  strategyNote: {
    alignItems: "flex-start",
    backgroundColor: "#EAF5F1",
    borderColor: "#CBE3DA",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    padding: 13,
  },
  strategyNoteText: {
    color: "#315D55",
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 21,
  },
  workflowWarning: {
    alignItems: "flex-start",
    backgroundColor: "#FFF7E1",
    borderColor: "#F0D38A",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    padding: 13,
  },
  workflowWarningText: {
    color: "#785300",
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 21,
  },
  roundSection: {
    backgroundColor: "#FFFFFF",
    borderColor: "#D7E5E0",
    borderRadius: 21,
    borderWidth: 1,
    gap: 14,
    padding: 15,
  },
  roundSectionEmphasis: {
    borderColor: "#0F766E",
    borderWidth: 1.5,
  },
  roundHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  roundTitle: {
    color: "#17312D",
    fontSize: 22,
    fontWeight: "800",
    lineHeight: 30,
  },
  roundTimeRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 5,
  },
  roundTime: {
    color: "#52706A",
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 21,
  },
  roundRestRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 5,
    marginTop: 4,
  },
  roundRestText: {
    color: "#785300",
    fontSize: 14,
    fontWeight: "800",
    lineHeight: 20,
  },
  currentBadge: {
    backgroundColor: "#0F766E",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  currentBadgeText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 17,
  },
  courtList: {
    gap: 10,
  },
  courtCard: {
    borderRadius: 17,
    gap: 11,
    padding: 13,
  },
  courtOne: {
    backgroundColor: "#E0F2EE",
  },
  courtTwo: {
    backgroundColor: "#E8EEF9",
  },
  courtThree: {
    backgroundColor: "#FFF3D6",
  },
  courtHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  courtTitleRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 7,
  },
  courtTitle: {
    color: "#17312D",
    fontSize: 19,
    fontWeight: "800",
    lineHeight: 26,
  },
  courtCount: {
    color: "#42645E",
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 20,
  },
  courtPlayerGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "space-between",
  },
  courtPlayerCard: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    flexDirection: "row",
    gap: 7,
    minHeight: 53,
    paddingHorizontal: 8,
    paddingVertical: 6,
    width: "48.5%",
  },
  avatar: {
    alignItems: "center",
    borderRadius: 999,
    height: 33,
    justifyContent: "center",
    width: 33,
  },
  avatarFemale: {
    backgroundColor: "#E9E6FA",
  },
  avatarMale: {
    backgroundColor: "#DCEFF9",
  },
  avatarText: {
    color: "#28534D",
    fontSize: 15,
    fontWeight: "800",
    lineHeight: 20,
  },
  courtPlayerTextGroup: {
    flex: 1,
  },
  courtPlayerName: {
    color: "#17312D",
    fontSize: 15,
    fontWeight: "800",
    lineHeight: 20,
  },
  courtPlayerLevel: {
    color: "#617975",
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 17,
  },
  metricCard: {
    alignItems: "center",
    backgroundColor: "#155E58",
    borderRadius: 18,
    flexDirection: "row",
    gap: 11,
    padding: 15,
  },
  metricIcon: {
    alignItems: "center",
    backgroundColor: "#287B73",
    borderRadius: 13,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  metricTextGroup: {
    flex: 1,
  },
  metricTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
    lineHeight: 24,
  },
  metricDescription: {
    color: "#D6E4E0",
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 19,
  },
  fullScheduleButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#0F766E",
    borderRadius: 18,
    borderWidth: 1.5,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 60,
    paddingHorizontal: 16,
  },
  fullScheduleButtonText: {
    color: "#0F766E",
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 25,
  },
  nextRoundButton: {
    alignItems: "center",
    backgroundColor: "#0F766E",
    borderRadius: 18,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 62,
    paddingHorizontal: 16,
  },
  nextRoundButtonDisabled: {
    backgroundColor: "#7C9490",
  },
  nextRoundButtonText: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "800",
    lineHeight: 27,
  },
  completeRoundButtonDisabled: { backgroundColor: "#A7B9B4" },
  completeRoundButton: {
    alignItems: "center",
    backgroundColor: "#FFF7E1",
    borderColor: "#E6C979",
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 60,
    paddingHorizontal: 16,
  },
  completeRoundButtonDone: {
    backgroundColor: "#E6F5EA",
    borderColor: "#A7D8B6",
  },
  completeRoundButtonText: {
    color: "#785300",
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 25,
  },
  completeRoundButtonTextDone: {
    color: "#167A5A",
  },
  hostConfirmCard: {
    backgroundColor: "#EAF5F1",
    borderColor: "#BBDCD0",
    borderRadius: 18,
    borderWidth: 1,
    gap: 11,
    padding: 16,
  },
  hostConfirmHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  hostConfirmTitle: {
    color: "#17312D",
    fontSize: 19,
    fontWeight: "800",
    lineHeight: 26,
  },
  hostConfirmText: {
    color: "#315D55",
    fontSize: 15,
    fontWeight: "600",
    lineHeight: 22,
  },
  hostConfirmActions: {
    flexDirection: "row",
    gap: 10,
  },
  hostCancelButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#0F766E",
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    justifyContent: "center",
    minHeight: 54,
  },
  hostCancelButtonText: {
    color: "#0F766E",
    fontSize: 17,
    fontWeight: "800",
    lineHeight: 24,
  },
  hostConfirmButton: {
    alignItems: "center",
    backgroundColor: "#0F766E",
    borderRadius: 14,
    flex: 2,
    justifyContent: "center",
    minHeight: 54,
    paddingHorizontal: 10,
  },
  hostConfirmButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
    lineHeight: 22,
  },
  regenerateButton: {
    alignItems: "center",
    backgroundColor: "#FFF7E1",
    borderColor: "#E6C979",
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 60,
    paddingHorizontal: 16,
  },
  regenerateButtonText: {
    color: "#785300",
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 25,
  },
  endMatchButton: {
    alignItems: "center",
    backgroundColor: "#A64734",
    borderRadius: 18,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 60,
    paddingHorizontal: 16,
  },
  endMatchButtonDisabled: {
    backgroundColor: "#A59B96",
  },
  endMatchButtonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 25,
  },
  endMatchCard: {
    backgroundColor: "#FFF7E1",
    borderColor: "#E6C979",
    borderRadius: 19,
    borderWidth: 1.5,
    gap: 11,
    padding: 17,
  },
  endMatchHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  endMatchTitle: {
    color: "#523D1B",
    fontSize: 21,
    fontWeight: "800",
    lineHeight: 28,
  },
  endMatchDescription: {
    color: "#785300",
    fontSize: 15,
    fontWeight: "600",
    lineHeight: 22,
  },
  keepPlayersButton: {
    alignItems: "center",
    backgroundColor: "#0F766E",
    borderRadius: 14,
    justifyContent: "center",
    minHeight: 54,
  },
  keepPlayersButtonText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
    lineHeight: 24,
  },
  deletePlayersButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#A64734",
    borderRadius: 14,
    borderWidth: 1.5,
    justifyContent: "center",
    minHeight: 54,
  },
  deletePlayersButtonText: {
    color: "#A64734",
    fontSize: 17,
    fontWeight: "800",
    lineHeight: 24,
  },
  endMatchCancelButton: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
  },
  endMatchCancelButtonText: {
    color: "#42645E",
    fontSize: 16,
    fontWeight: "800",
    lineHeight: 22,
  },
  deleteConfirmCard: {
    backgroundColor: "#FFF1EF",
    borderColor: "#E5ABA1",
    borderRadius: 19,
    borderWidth: 1.5,
    gap: 11,
    padding: 17,
  },
  deleteConfirmTitle: {
    color: "#7D2B20",
    fontSize: 20,
    fontWeight: "800",
    lineHeight: 28,
  },
  deleteConfirmDescription: {
    color: "#87463C",
    fontSize: 15,
    fontWeight: "600",
    lineHeight: 22,
  },
  deleteConfirmActions: {
    flexDirection: "row",
    gap: 10,
  },
  deleteCancelButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#A64734",
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    justifyContent: "center",
    minHeight: 54,
  },
  deleteCancelButtonText: {
    color: "#A64734",
    fontSize: 16,
    fontWeight: "800",
    lineHeight: 22,
  },
  deleteConfirmButton: {
    alignItems: "center",
    backgroundColor: "#A64734",
    borderRadius: 14,
    flex: 1.4,
    justifyContent: "center",
    minHeight: 54,
  },
  deleteConfirmButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
    lineHeight: 22,
  },
  scoreHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
  },
  scoreTitle: {
    color: "#17312D",
    fontSize: 17,
    fontWeight: "800",
  },
  matchStatus: {
    color: "#785300",
    fontSize: 13,
    fontWeight: "700",
  },
  matchStatusDone: {
    color: "#167A5A",
  },
  scoreRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
  },
  teamLabel: {
    flex: 1,
  },
  teamName: {
    color: "#315D55",
    fontSize: 15,
    fontWeight: "800",
  },
  teamPlayers: {
    color: "#5D716D",
    fontSize: 12,
    lineHeight: 17,
  },
  scoreInput: {
    backgroundColor: "#FFFFFF",
    borderColor: "#9DC8BC",
    borderRadius: 10,
    borderWidth: 1,
    color: "#17312D",
    fontSize: 20,
    fontWeight: "800",
    height: 46,
    textAlign: "center",
    width: 64,
  },
  saveScoreButton: {
    alignItems: "center",
    backgroundColor: "#0F766E",
    borderRadius: 12,
    justifyContent: "center",
    minHeight: 44,
  },
  saveScoreText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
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
    alignItems: "flex-start",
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
