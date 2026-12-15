import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { useI18n } from "@/lib/i18n";
import { researchFeedbackRepository } from "@/lib/research-feedback-repository";
import type { PostActivityFeedback, ResearchActivity } from "@/lib/research-types";
import { isValidRpe, PROTOTYPE_QUESTIONNAIRE } from "@/lib/research-types";
import { classifyActivityLoad } from "@/lib/activity-load";

export default function FeedbackScreen() {
  const router = useRouter();
  const { token } = useLocalSearchParams<{ token?: string }>();
  const { language } = useI18n();
  const [activity, setActivity] = useState<ResearchActivity | null>(null);
  const [participantCode, setParticipantCode] = useState("");
  const [rpe, setRpe] = useState("");
  const [other, setOther] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!token) return;
    researchFeedbackRepository.getFeedbackActivityByToken(token).then(setActivity);
  }, [token]);

  const labels = useMemo(() => language === "en-US" ? {
    title: "Post-Activity Research Feedback",
    explanation: "Please complete this short questionnaire after today's activity.",
    participant: "Anonymous Participant Code",
    rpe: "Activity RPE (6–20)",
    questionnaire: "Questionnaire structure (prototype; formal items pending)",
    other: "Other feedback",
    submit: "Submit Feedback",
    done: "Feedback submitted",
    invalid: "Please enter a valid participant code and RPE from 6 to 20.",
    missing: "This feedback link is unavailable or expired.",
    back: "Back to Home",
  } : {
    title: "活動後研究回饋",
    explanation: "請完成本次活動後的簡短研究問卷。",
    participant: "匿名研究 Participant Code",
    rpe: "活動後 RPE（6–20）",
    questionnaire: "研究問卷架構（Prototype；正式題目待接入）",
    other: "其他回饋",
    submit: "送出回饋",
    done: "回饋已送出",
    invalid: "請輸入有效的 Participant Code，以及 6–20 的 RPE。",
    missing: "此回饋連結不存在或已失效。",
    back: "返回首頁",
  }, [language]);

  const handleSubmit = async () => {
    const parsedRpe = Number(rpe);
    if (!activity || !participantCode.trim() || !isValidRpe(parsedRpe)) {
      setNotice(labels.invalid);
      return;
    }
    const validation = await researchFeedbackRepository.validateParticipant(activity.activityId, participantCode);
    if (!validation.valid) {
      setNotice(labels.invalid);
      return;
    }
    const feedback: PostActivityFeedback = {
      participantId: validation.participant!.participantCode,
      activityId: activity.activityId,
      sessionNumber: activity.sessionNumber,
      siteCode: activity.siteCode,
      condition: activity.condition,
      rpe: parsedRpe,
      activityLoadLevel: classifyActivityLoad(parsedRpe).loadLevel,
      feedbackAnswers: {
        fatigue: "",
        groupingSatisfaction: "",
        waitingTimeSatisfaction: "",
        fairnessPerception: "",
        rotationSatisfaction: "",
        reParticipationIntent: "",
        other: other.trim(),
      },
      submittedAt: new Date().toISOString(),
      questionnaireVersion: PROTOTYPE_QUESTIONNAIRE.version,
      questionnaireStatus: PROTOTYPE_QUESTIONNAIRE.status,
    };
    const result = await researchFeedbackRepository.submitFeedback(feedback);
    if (result.duplicate) {
      setNotice(language === "en-US" ? "This participant has already submitted feedback for this activity." : "此 Participant Code 已提交過本次活動回饋。");
      return;
    }
    setSubmitted(true);
    setNotice(labels.done);
  };

  if (!activity) {
    return (
      <ScreenContainer edges={["top", "bottom", "left", "right"]}>
        <View style={styles.center}><Text style={styles.title}>{labels.missing}</Text><Pressable onPress={() => router.replace("/")} style={styles.primary}><Text style={styles.primaryText}>{labels.back}</Text></Pressable></View>
      </ScreenContainer>
    );
  }

  if (submitted) {
    return (
      <ScreenContainer edges={["top", "bottom", "left", "right"]}>
        <View style={styles.center}><Text style={styles.successTitle}>{labels.done}</Text><Text style={styles.body}>{language === "en-US" ? "Thank you for participating in this study." : "感謝您參與本研究。"}</Text><Pressable onPress={() => Share.share({ message: labels.done })} style={styles.secondary}><Text style={styles.secondaryText}>{language === "en-US" ? "Share confirmation" : "分享完成訊息"}</Text></Pressable></View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={["top", "bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{labels.title}</Text>
        <Text style={styles.body}>{labels.explanation}</Text>
        <Text style={styles.notice}>{labels.questionnaire}</Text>
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>{language === "en-US" ? "Activity Information" : "本次活動資訊"}</Text>
          <Text style={styles.infoText}>{language === "en-US" ? "Activity" : "活動編號"}：{activity.activityId}</Text>
          <Text style={styles.infoText}>{language === "en-US" ? "Date" : "活動日期"}：{activity.activityDate}</Text>
          <Text style={styles.infoText}>{language === "en-US" ? "Site" : "研究場域"}：{activity.siteCode}</Text>
          <Text style={styles.infoText}>{language === "en-US" ? "Session" : "活動次序"}：{activity.sessionNumber}</Text>
          <Text style={styles.infoText}>{language === "en-US" ? "Condition" : "排程方式"}：{activity.condition}</Text>
        </View>
        <Text style={styles.label}>{labels.participant}</Text>
        <TextInput autoCapitalize="characters" onChangeText={setParticipantCode} placeholder="P001" style={styles.input} value={participantCode} />
        <Text style={styles.label}>{labels.rpe}</Text>
        <TextInput keyboardType="number-pad" maxLength={2} onChangeText={setRpe} placeholder="6–20" style={styles.input} value={rpe} />
        <Text style={styles.label}>{labels.other}</Text>
        <TextInput multiline onChangeText={setOther} placeholder={language === "en-US" ? "Optional" : "可選填"} style={[styles.input, styles.textArea]} value={other} />
        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        <Pressable onPress={handleSubmit} style={({ pressed }) => [styles.primary, pressed && styles.pressed]}><Text style={styles.primaryText}>{labels.submit}</Text></Pressable>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14, padding: 20 },
  center: { alignItems: "center", flex: 1, gap: 16, justifyContent: "center", padding: 24 },
  title: { color: "#17312D", fontSize: 26, fontWeight: "800", lineHeight: 34, textAlign: "center" },
  successTitle: { color: "#0F766E", fontSize: 28, fontWeight: "800", textAlign: "center" },
  body: { color: "#42645E", fontSize: 16, lineHeight: 24, textAlign: "center" },
  infoCard: { backgroundColor: "#EAF5F1", borderColor: "#BBDCD0", borderRadius: 16, borderWidth: 1, gap: 6, padding: 16 },
  infoTitle: { color: "#17312D", fontSize: 19, fontWeight: "800" },
  infoText: { color: "#315D55", fontSize: 14, lineHeight: 20 },
  label: { color: "#17312D", fontSize: 17, fontWeight: "800", marginTop: 4 },
  input: { backgroundColor: "#FFFFFF", borderColor: "#AACFC3", borderRadius: 12, borderWidth: 1, color: "#17312D", fontSize: 17, minHeight: 52, paddingHorizontal: 14 },
  textArea: { minHeight: 100, paddingTop: 12, textAlignVertical: "top" },
  notice: { color: "#9B6200", fontSize: 15, fontWeight: "700", lineHeight: 22 },
  primary: { alignItems: "center", backgroundColor: "#0F766E", borderRadius: 16, justifyContent: "center", minHeight: 58, paddingHorizontal: 18 },
  primaryText: { color: "#FFFFFF", fontSize: 18, fontWeight: "800" },
  secondary: { alignItems: "center", borderColor: "#0F766E", borderRadius: 16, borderWidth: 1.5, justifyContent: "center", minHeight: 54, paddingHorizontal: 18 },
  secondaryText: { color: "#0F766E", fontSize: 17, fontWeight: "800" },
  pressed: { opacity: 0.85 },
});
