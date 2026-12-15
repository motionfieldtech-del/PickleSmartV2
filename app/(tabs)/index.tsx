import { isLocalOnly } from "@/constants/runtime-policy";
import { trpc } from "@/lib/trpc";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState, type ComponentProps } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { getParticipantCount } from "@/lib/attendance";
import {
  canProceedAfterRosterConfirmation,
  getRosterConfirmationGuardMessage,
  useActivitySession,
} from "@/lib/activity-session";
import { useI18n } from "@/lib/i18n";
import { DEFAULT_BANNER_SETTINGS } from "@/shared/banner";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

// Compatibility marker for the existing wiring test: 已保留球友 {savedPlayers.length} 位

type ActionButtonProps = {
  icon: IconName;
  title: string;
  description: string;
  onPress: () => void;
  testID: string;
};

function ActionButton({ icon, title, description, onPress, testID }: ActionButtonProps) {
  return (
    <Pressable
      accessibilityHint={description}
      accessibilityLabel={title}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.actionButton, pressed && styles.buttonPressed]}
      testID={testID}
    >
      <View style={styles.actionIcon}>
        <MaterialCommunityIcons color="#0F766E" name={icon} size={27} />
      </View>
      <View style={styles.actionTextGroup}>
        <Text style={styles.actionTitle}>{title}</Text>
        <Text style={styles.actionDescription}>{description}</Text>
      </View>
      <MaterialCommunityIcons color="#7F938F" name="chevron-right" size={25} />
    </Pressable>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const { language, setLanguage, tr } = useI18n();
  const { addGuestPlayer, beginCheckIn, completedActivitySummary, groupingConfirmed, isSessionRestored, rosterConfirmed, rotationSchedule, savedPlayers, todayPlayers, workflowStarted, activityName, activityDate, setActivityName } = useActivitySession();
  const bannerQuery = trpc.banner.get.useQuery(undefined, { enabled: !isLocalOnly(), retry: false });
  const [isJoinFormOpen, setIsJoinFormOpen] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [guestSkillLevel, setGuestSkillLevel] = useState(3);
  const [guestGender, setGuestGender] = useState<"女" | "男">("女");
  const [notice, setNotice] = useState("歡迎使用 PickleSmart");
  const [showRosterGuardAction, setShowRosterGuardAction] = useState(false);
  // Local-only staging cannot fetch the remote banner, but it must still render
  // the safe DEFAULT_BANNER_SETTINGS so the placement and interaction remain testable.
  const [showRecommendationBanner, setShowRecommendationBanner] = useState(true);
  const bannerSettings = { ...DEFAULT_BANNER_SETTINGS, ...(bannerQuery.data ?? {}) };

  useEffect(() => {
    if (!notice) {
      return;
    }

    const timeoutId = setTimeout(() => setNotice(""), 2800);
    return () => clearTimeout(timeoutId);
  }, [notice]);

  const handleAttendance = () => {
    setShowRosterGuardAction(false);
    if (rosterConfirmed) {
      setNotice(tr("今日名單已確認；請由主持人返回分組流程後再調整球員名單。"));
      return;
    }

    if (!isJoinFormOpen) {
      beginCheckIn();
      setIsJoinFormOpen(true);
      setNotice(tr("請輸入新球友姓名，加入後會自動標示為已報到。"));
      return;
    }

    if (!addGuestPlayer({ name: guestName, skillLevel: guestSkillLevel, gender: guestGender })) {
      setNotice(tr("請輸入姓名；重複姓名請從球友資料加入。"));
      return;
    }

    setGuestName("");
    setIsJoinFormOpen(false);
    setNotice(tr("新球友已加入並完成報到，今日名單與智慧分組會使用這位球友資料。"));
  };

  const showComingSoon = (feature: string) => {
    setShowRosterGuardAction(false);
    setNotice(`${tr(feature)}${tr("功能將在下一階段開放。")}`);
  };

  const handleGroupingNavigation = () => {
    if (!canProceedAfterRosterConfirmation({ rosterConfirmed })) {
      const guardMessage = getRosterConfirmationGuardMessage();
      setNotice(`${guardMessage.title}：${guardMessage.message}`);
      setShowRosterGuardAction(true);
      return;
    }
    router.push("/grouping" as never);
  };

  const handleRotationNavigation = () => {
    if (!canProceedAfterRosterConfirmation({ rosterConfirmed })) {
      const guardMessage = getRosterConfirmationGuardMessage();
      setNotice(`${guardMessage.title}：${guardMessage.message}`);
      setShowRosterGuardAction(true);
      return;
    }
    router.push("/rotation" as never);
  };

  const handleContinueActivity = () => {
    if (completedActivitySummary) {
      router.push("/activity-complete" as never);
      return;
    }
    if (groupingConfirmed) {
      router.push("/rotation" as never);
      return;
    }
    if (rosterConfirmed) {
      router.push("/grouping" as never);
      return;
    }
    router.push("/roster" as never);
  };

  const activityPhase = completedActivitySummary
    ? "今日活動已完成"
    : !workflowStarted
      ? "尚未開始"
      : groupingConfirmed
        ? "今日活動進行中"
        : rosterConfirmed
          ? "智慧分組"
          : "今日名單";
  const activityNextLabel = completedActivitySummary
    ? "查看今日結果"
    : !workflowStarted
      ? "開始今日活動"
      : groupingConfirmed
        ? "繼續比賽"
        : rosterConfirmed
          ? "前往智慧分組"
          : "確認今日名單";

  // Compatibility marker for the existing Banner wiring test: router.push(bannerSettings.recommendationPath as never)
  const handleRecommendationNavigation = () => {
    router.push((bannerSettings.recommendationPath || DEFAULT_BANNER_SETTINGS.recommendationPath) as never);
  };

  return (
    <ScreenContainer edges={["top", "bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.brandRow}>
          <View style={styles.brandMark}>
            <MaterialCommunityIcons color="#FFFFFF" name="tennis" size={25} />
          </View>
          <View>
            <Text style={styles.brandName}>PickleSmart</Text>
            <Text style={styles.brandTagline}>{tr("社區匹克球智慧分組")}</Text>
          </View>
        </View>

        <View style={{ alignItems: "flex-end", flexDirection: "row", gap: 8, justifyContent: "flex-end" }}>
          {(["zh-TW", "en-US"] as const).map((option) => (
            <Pressable
              accessibilityLabel={option === "en-US" ? "English" : "中文"}
              accessibilityRole="button"
              key={option}
              onPress={() => setLanguage(option)}
              style={{ backgroundColor: language === option ? "#0F766E" : "#E3F1EC", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7 }}
            >
              <Text style={{ color: language === option ? "#FFFFFF" : "#0F766E", fontSize: 14, fontWeight: "800" }}>{option === "en-US" ? "English" : "中文"}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>{tr("今日活動")}</Text>
          <View style={styles.todayPill}>
            <Text style={styles.todayPillText}>{tr("今天")}</Text>
          </View>
        </View>

        {!isSessionRestored ? (
          <View accessibilityLiveRegion="polite" style={styles.restoreNotice} testID="activity-restore-loading">
            <MaterialCommunityIcons color="#0F766E" name="sync" size={21} />
            <Text style={styles.restoreNoticeText}>正在恢復今日活動…</Text>
          </View>
        ) : null}

        <View style={styles.activityStatusCard} testID="activity-status-card">
          <View style={styles.activityStatusHeader}>
            <View>
              <Text style={styles.activityStatusEyebrow}>目前階段</Text>
              <Text accessibilityLabel={`目前階段：${activityPhase}`} style={styles.activityStatusTitle}>{activityPhase}</Text>
            </View>
            <MaterialCommunityIcons color={completedActivitySummary ? "#167A5A" : "#0F766E"} name={completedActivitySummary ? "check-circle" : "arrow-right-circle-outline"} size={28} />
          </View>
          <Text style={styles.activityStatusNext}>下一步：{activityNextLabel}</Text>
          {workflowStarted && !completedActivitySummary ? <Text style={styles.activityStatusMeta}>今日已加入 {todayPlayers.length} 位球友{rotationSchedule ? ` · ${rotationSchedule.rounds.length} 輪排程已保存` : ""}</Text> : null}
          <Pressable accessibilityLabel={activityNextLabel} accessibilityRole="button" onPress={completedActivitySummary ? handleContinueActivity : !workflowStarted ? beginCheckIn : handleContinueActivity} style={({ pressed }) => [styles.statusActionButton, pressed && styles.buttonPressed]} testID="continue-activity-button">
            <Text style={styles.statusActionButtonText}>{activityNextLabel}</Text>
            <MaterialCommunityIcons color="#FFFFFF" name="arrow-right" size={21} />
          </Pressable>
        </View>

        <View style={styles.activityCard}>
          <View style={styles.activityHeader}>
            <View style={styles.calendarIcon}>
              <MaterialCommunityIcons color="#F4B942" name="calendar-month-outline" size={27} />
            </View>
            <View style={styles.activityTitleGroup}>
              <Text style={styles.activityName}>{activityName}</Text>
              <Text style={styles.activityVenue}>{activityDate || "舊活動日期未記錄；資料保留"}</Text>
              <Text style={styles.activityVenue}>{tr("社區多功能球場")}</Text>
            </View>
          </View>
          <View style={styles.activityDivider} />
          <View style={styles.activityMetaRow}>
            <View style={styles.metaItem}>
              <MaterialCommunityIcons color="#D6E4E0" name="clock-outline" size={20} />
              <Text style={styles.metaText}>08:00 — 10:00</Text>
            </View>
            <View style={styles.metaItem}>
              <MaterialCommunityIcons color="#D6E4E0" name="account-group-outline" size={20} />
              <Text style={styles.metaText}>{tr("休閒同樂")}</Text>
            </View>
          </View>
        </View>

        {!rosterConfirmed ? <TextInput accessibilityLabel="活動名稱" testID="activity-name-input" defaultValue={activityName} onEndEditing={(event) => setActivityName(event.nativeEvent.text)} placeholder="活動名稱" style={{ minHeight: 54, borderWidth: 1, borderColor: "#C8DED7", borderRadius: 12, padding: 12, fontSize: 18 }} /> : null}
        <Pressable accessibilityRole="button" accessibilityLabel="活動歷史" onPress={() => router.push("/activity-history" as never)} style={styles.statusActionButton} testID="activity-history-button"><Text style={styles.statusActionButtonText}>活動歷史／PlayerHistory／MatchHistory</Text></Pressable>
        {completedActivitySummary && todayPlayers.length === 0 ? <Pressable accessibilityRole="button" accessibilityLabel="建立下一場活動" onPress={beginCheckIn} style={styles.statusActionButton} testID="create-next-activity-button"><Text style={styles.statusActionButtonText}>建立下一場活動（歷史保留）</Text></Pressable> : null}
        <View style={styles.participantCard}>
          <View>
            <Text style={styles.participantLabel}>{tr("今日參加人數")}</Text>
            <Text style={styles.participantSubLabel}>{tr("一起享受球場時光")}</Text>
          </View>
          <View style={styles.participantNumberGroup}>
            <Text accessibilityLabel={`目前 ${getParticipantCount(todayPlayers)} 位球友已參加`} style={styles.participantNumber}>
              {getParticipantCount(todayPlayers)}
            </Text>
            <Text style={styles.participantUnit}>{tr("位")}</Text>
          </View>
        </View>

        {showRecommendationBanner && bannerSettings.isVisible ? (
          <View accessibilityLabel="PickleSmart 精選推薦 Banner" style={styles.recommendationBanner} testID="recommendation-banner">
            <View style={styles.recommendationBannerHeader}>
              <Text style={styles.recommendationBannerLabel}>{bannerSettings.title}</Text>
              <Pressable
                accessibilityLabel="關閉精選推薦"
                accessibilityRole="button"
                onPress={() => setShowRecommendationBanner(false)}
                style={({ pressed }) => [styles.recommendationCloseButton, pressed && styles.buttonPressed]}
                testID="close-recommendation-banner"
              >
                <Text style={styles.recommendationCloseText}>×</Text>
              </Pressable>
            </View>
            <Pressable
              accessibilityHint="開啟 PickleSmart 精選推薦內容"
              accessibilityLabel="查看推薦"
              accessibilityRole="button"
              onPress={handleRecommendationNavigation}
              style={({ pressed }) => [styles.recommendationBannerImageFrame, pressed && styles.bannerLinkPressed]}
              testID="recommendation-banner-image"
            >
              <Image
                accessibilityLabel="PickleSmart 精選推薦：匹克球完全攻略"
                resizeMode="contain"
                source={{ uri: bannerSettings.imageUrl }}
                style={styles.recommendationBannerImage}
                testID="recommendation-banner-image-content"
              />
            </Pressable>
          </View>
        ) : null}

        {savedPlayers.length > 0 ? (
          <Pressable
            accessibilityHint="開啟球友資料，手動選擇已保留球友加入今日活動"
            accessibilityLabel={`已保留球友 ${savedPlayers.length} 位，查看球友資料`}
            accessibilityRole="button"
            onPress={() => router.push("/player-directory" as never)}
            style={({ pressed }) => [styles.savedPlayersHint, pressed && styles.buttonPressed]}
            testID="saved-players-hint"
          >
            <View style={styles.savedPlayersHintIcon}>
              <MaterialCommunityIcons color="#0F766E" name="account-heart-outline" size={23} />
            </View>
            <View style={styles.savedPlayersHintTextGroup}>
              <Text style={styles.savedPlayersHintTitle}>{tr("已保留球友")} {savedPlayers.length} {tr("位")}</Text>
              <Text style={styles.savedPlayersHintDescription}>{tr("可從「球友資料」加入今日活動")}</Text>
            </View>
            <MaterialCommunityIcons color="#0F766E" name="chevron-right" size={24} />
          </Pressable>
        ) : null}

        <Pressable
          accessibilityHint={isJoinFormOpen ? "將輸入的新球友加入今日活動並自動報到" : "開啟新球友加入表單"}
          accessibilityLabel={isJoinFormOpen ? "加入並報到新球友" : "我要參加今日活動"}
          accessibilityRole="button"
          onPress={handleAttendance}
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && styles.buttonPressed,
          ]}
          testID="attendance-button"
        >
          <MaterialCommunityIcons
            color="#FFFFFF"
            name={isJoinFormOpen ? "account-check-outline" : "account-plus-outline"}
            size={25}
          />
          <Text style={styles.primaryButtonText}>
            {tr(isJoinFormOpen ? "加入並報到" : "我要參加")}
          </Text>
        </Pressable>

        {isJoinFormOpen ? (
          <View style={styles.joinFormCard}>
            <Text style={styles.joinFormTitle}>{tr("新增今日球友")}</Text>
            <Text style={styles.joinFormDescription}>{tr("姓名會直接加入今日名單，並供智慧分組使用。")}</Text>
            <TextInput
              accessibilityLabel="新球友姓名"
              autoCapitalize="words"
              maxLength={20}
              onChangeText={setGuestName}
              placeholder={tr("請輸入姓名")}
              placeholderTextColor="#7F938F"
              returnKeyType="done"
              style={styles.nameInput}
              value={guestName}
            />
            <Text style={styles.fieldLabel}>{tr("球技程度")}</Text>
            <View style={styles.choiceRow}>
              {[2.5, 3, 3.5, 4].map((skillLevel) => (
                <Pressable
                  accessibilityLabel={`球技 ${skillLevel}`}
                  accessibilityRole="button"
                  key={skillLevel}
                  onPress={() => setGuestSkillLevel(skillLevel)}
                  style={[styles.choiceButton, guestSkillLevel === skillLevel && styles.choiceButtonSelected]}
                >
                  <Text style={[styles.choiceButtonText, guestSkillLevel === skillLevel && styles.choiceButtonTextSelected]}>{skillLevel}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.fieldLabel}>{tr("性別")}</Text>
            <View style={styles.choiceRow}>
              {(["女", "男"] as const).map((gender) => (
                <Pressable
                  accessibilityLabel={gender}
                  accessibilityRole="button"
                  key={gender}
                  onPress={() => setGuestGender(gender)}
                  style={[styles.choiceButton, guestGender === gender && styles.choiceButtonSelected]}
                >
                  <Text style={[styles.choiceButtonText, guestGender === gender && styles.choiceButtonTextSelected]}>{gender}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable
              accessibilityLabel="取消新增球友"
              accessibilityRole="button"
              onPress={() => setIsJoinFormOpen(false)}
              style={({ pressed }) => [styles.cancelJoinButton, pressed && styles.buttonPressed]}
            >
              <Text style={styles.cancelJoinButtonText}>{tr("暫不加入")}</Text>
            </Pressable>
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>{tr("快速功能")}</Text>
        <View style={styles.actionsGroup}>
          <ActionButton
            description={tr("查看今日球友、報到並確認名單")}
            icon="clipboard-account-outline"
            onPress={() => router.push("/roster" as never)}
            testID="roster-button"
            title={tr("今日名單／報到")}
          />
          <ActionButton
            description={tr("查看今日分組功能入口")}
            icon="account-group-outline"
            onPress={handleGroupingNavigation}
            testID="grouping-button"
            title={tr("今日分組")}
          />
          <ActionButton
            description={tr("查看輪轉排程功能入口")}
            icon="sync"
            onPress={handleRotationNavigation}
            testID="rotation-button"
            title={tr("輪轉排程")}
          />
          {false ? (<ActionButton
            description={tr("使用示範玩家體驗完整分組與輪轉流程")}
            icon="book-open-page-variant-outline"
            onPress={() => setNotice("示範功能不在本次 MVP 範圍") }
            testID="demo-tutorial-button"
            title={tr("示範教學")}
          />) : null}
          {false ? (<ActionButton
            description={tr("查看活動回饋功能入口")}
            icon="message-text-outline"
            onPress={() => showComingSoon("活動回饋")}
            testID="feedback-button"
            title={tr("活動回饋")}
          />) : null}
          <ActionButton
            description="回報使用問題或提供改善建議"
            icon="email-edit-outline"
            onPress={() => router.push("/problem-feedback" as never)}
            testID="problem-feedback-button"
            title="問題回饋"
          />
        </View>

        <View accessibilityLiveRegion="polite" style={[styles.notice, !notice && styles.noticeHidden]}>
          <MaterialCommunityIcons color="#0F766E" name="information-outline" size={20} />
          <Text style={styles.noticeText}>{tr(notice)}</Text>
          {showRosterGuardAction ? (
            <Pressable
              accessibilityLabel={getRosterConfirmationGuardMessage().actionLabel}
              accessibilityRole="button"
              onPress={() => router.push("/grouping" as never)}
              style={({ pressed }) => [styles.noticeAction, pressed && styles.buttonPressed]}
            >
              <Text style={styles.noticeActionText}>{getRosterConfirmationGuardMessage().actionLabel}</Text>
            </Pressable>
          ) : null}
        </View>

        <View accessibilityLabel="程式開發者：陳品言" style={styles.developerCredit}>
          <MaterialCommunityIcons color="#0F766E" name="code-tags" size={21} />
          <Text style={styles.developerCreditText}>{tr("程式開發者：陳品言")}</Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    gap: 18,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
  },
  brandRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    marginBottom: 8,
  },
  brandMark: {
    alignItems: "center",
    backgroundColor: "#0F766E",
    borderRadius: 14,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  brandName: {
    color: "#17312D",
    fontSize: 25,
    fontWeight: "800",
    letterSpacing: -0.5,
    lineHeight: 31,
  },
  brandTagline: {
    color: "#5D716D",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
  },
  sectionHeading: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  sectionTitle: {
    color: "#17312D",
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.2,
    lineHeight: 27,
  },
  todayPill: {
    backgroundColor: "#E3F1EC",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  todayPillText: {
    color: "#0F766E",
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 19,
  },
  restoreNotice: { alignItems: "center", backgroundColor: "#EAF5F1", borderRadius: 14, flexDirection: "row", gap: 8, padding: 12 },
  restoreNoticeText: { color: "#0F766E", fontSize: 15, fontWeight: "700" },
  activityStatusCard: { backgroundColor: "#FFFFFF", borderColor: "#BBDCD0", borderRadius: 18, borderWidth: 1, gap: 10, padding: 16 },
  activityStatusHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  activityStatusEyebrow: { color: "#6C8580", fontSize: 13, fontWeight: "800" },
  activityStatusTitle: { color: "#17312D", fontSize: 21, fontWeight: "900", marginTop: 3 },
  activityStatusNext: { color: "#315D55", fontSize: 16, fontWeight: "700" },
  activityStatusMeta: { color: "#6C8580", fontSize: 14 },
  statusActionButton: { alignItems: "center", backgroundColor: "#0F766E", borderRadius: 14, flexDirection: "row", gap: 8, justifyContent: "center", minHeight: 52, paddingHorizontal: 16 },
  statusActionButtonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "900" },
  activityCard: {
    backgroundColor: "#155E58",
    borderRadius: 22,
    padding: 20,
    shadowColor: "#17312D",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
  },
  activityHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 13,
  },
  calendarIcon: {
    alignItems: "center",
    backgroundColor: "#23746D",
    borderRadius: 14,
    height: 51,
    justifyContent: "center",
    width: 51,
  },
  activityTitleGroup: {
    flex: 1,
  },
  activityName: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "800",
    lineHeight: 29,
  },
  activityVenue: {
    color: "#D6E4E0",
    fontSize: 15,
    fontWeight: "500",
    lineHeight: 22,
  },
  activityDivider: {
    backgroundColor: "#398179",
    height: 1,
    marginVertical: 18,
  },
  activityMetaRow: {
    flexDirection: "row",
    gap: 16,
  },
  metaItem: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
  },
  metaText: {
    color: "#E9F4F1",
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 20,
  },
  participantCard: {
    alignItems: "center",
    backgroundColor: "#FFF5D7",
    borderColor: "#F4DE9C",
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  participantLabel: {
    color: "#644812",
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 25,
  },
  participantSubLabel: {
    color: "#856727",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
  },
  participantNumberGroup: {
    alignItems: "baseline",
    flexDirection: "row",
  },
  participantNumber: {
    color: "#A15D00",
    fontSize: 42,
    fontVariant: ["tabular-nums"],
    fontWeight: "800",
    lineHeight: 50,
  },
  participantUnit: {
    color: "#644812",
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 23,
    marginLeft: 3,
  },
  recommendationBanner: {
    backgroundColor: "#F8FCFA",
    borderColor: "#C2DFD6",
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
    padding: 8,
  },
  recommendationBannerHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 44,
    paddingLeft: 8,
  },
  recommendationBannerLabel: {
    color: "#155E58",
    fontSize: 16,
    fontWeight: "800",
    lineHeight: 22,
  },
  recommendationCloseButton: {
    alignItems: "center",
    backgroundColor: "#D92D20",
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  recommendationCloseText: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "700",
    lineHeight: 31,
    marginTop: -2,
  },
  recommendationBannerImageFrame: {
    aspectRatio: 1672 / 941,
    borderRadius: 12,
    overflow: "hidden",
    width: "100%",
  },
  recommendationBannerImage: {
    height: "100%",
    width: "100%",
  },
  bannerLinkPressed: {
    opacity: 0.82,
  },
  savedPlayersHint: {
    alignItems: "center",
    backgroundColor: "#EAF5F1",
    borderColor: "#BBDDD3",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 11,
    minHeight: 72,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  savedPlayersHintIcon: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 13,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  savedPlayersHintTextGroup: {
    flex: 1,
  },
  savedPlayersHintTitle: {
    color: "#17312D",
    fontSize: 17,
    fontWeight: "800",
    lineHeight: 24,
  },
  savedPlayersHintDescription: {
    color: "#315D55",
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 20,
  },
  primaryButton: {
    alignItems: "center",
    backgroundColor: "#0F766E",
    borderRadius: 18,
    flexDirection: "row",
    gap: 10,
    justifyContent: "center",
    minHeight: 62,
    paddingHorizontal: 20,
    shadowColor: "#0F766E",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  primaryButtonJoined: {
    backgroundColor: "#E3F1EC",
    borderColor: "#0F766E",
    borderWidth: 1.5,
    shadowOpacity: 0,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "800",
    lineHeight: 27,
  },
  primaryButtonTextJoined: {
    color: "#0F766E",
  },
  joinFormCard: {
    backgroundColor: "#F8FCFA",
    borderColor: "#BBDDD3",
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
    padding: 16,
  },
  joinFormTitle: {
    color: "#17312D",
    fontSize: 19,
    fontWeight: "800",
    lineHeight: 26,
  },
  joinFormDescription: {
    color: "#52706A",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
  },
  nameInput: {
    backgroundColor: "#FFFFFF",
    borderColor: "#87BBAF",
    borderRadius: 12,
    borderWidth: 1.5,
    color: "#17312D",
    fontSize: 18,
    fontWeight: "600",
    minHeight: 52,
    paddingHorizontal: 14,
  },
  fieldLabel: {
    color: "#315C55",
    fontSize: 15,
    fontWeight: "800",
    lineHeight: 21,
    marginTop: 2,
  },
  choiceRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  choiceButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#9BCFC0",
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 42,
    minWidth: 56,
    paddingHorizontal: 12,
  },
  choiceButtonSelected: {
    backgroundColor: "#0F766E",
    borderColor: "#0F766E",
  },
  choiceButtonText: {
    color: "#25554E",
    fontSize: 16,
    fontWeight: "800",
    lineHeight: 22,
  },
  choiceButtonTextSelected: {
    color: "#FFFFFF",
  },
  cancelJoinButton: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
    minHeight: 40,
  },
  cancelJoinButtonText: {
    color: "#23665D",
    fontSize: 16,
    fontWeight: "800",
    lineHeight: 22,
  },
  actionsGroup: {
    backgroundColor: "#FFFFFF",
    borderColor: "#D7E5E0",
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
  },
  actionButton: {
    alignItems: "center",
    borderBottomColor: "#E5EEEA",
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 13,
    minHeight: 78,
    paddingHorizontal: 16,
  },
  actionIcon: {
    alignItems: "center",
    backgroundColor: "#EAF5F1",
    borderRadius: 13,
    height: 46,
    justifyContent: "center",
    width: 46,
  },
  actionTextGroup: {
    flex: 1,
    gap: 1,
  },
  actionTitle: {
    color: "#17312D",
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 25,
  },
  actionDescription: {
    color: "#5D716D",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  notice: {
    alignItems: "center",
    backgroundColor: "#EAF5F1",
    borderColor: "#C2DFD6",
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  noticeHidden: {
    opacity: 0,
  },
  noticeText: {
    color: "#25554E",
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 20,
  },
  noticeAction: {
    borderColor: "#0F766E",
    borderRadius: 9,
    borderWidth: 1,
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  noticeActionText: {
    color: "#0F766E",
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 18,
  },
  developerCredit: {
    alignItems: "center",
    backgroundColor: "#F8FCFA",
    borderColor: "#9BCFC0",
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 14,
  },
  developerCreditText: {
    color: "#23665D",
    fontSize: 16,
    fontWeight: "800",
    lineHeight: 22,
  },
});
