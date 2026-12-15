import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { buildFeedbackEmail, validateFeedbackForm } from "@/lib/feedback-email";

export default function FeedbackScreen() {
  const router = useRouter();
  const [venue, setVenue] = useState("");
  const [problem, setProblem] = useState("");
  const [suggestion, setSuggestion] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeIsError, setNoticeIsError] = useState(false);

  const handleSendFeedback = async () => {
    const validation = validateFeedbackForm({ venue, problem, suggestion });
    if (!validation.valid) {
      setNoticeIsError(true);
      setNotice(validation.message);
      return;
    }

    try {
      const email = buildFeedbackEmail({ venue, problem, suggestion });
      await Linking.openURL(email.url);
      setNoticeIsError(false);
      setNotice("已開啟郵件 App，請確認內容後寄出。");
    } catch {
      setNoticeIsError(true);
      setNotice("目前裝置沒有可使用的郵件 App，請直接寄信至 motionfieldtech@gmail.com。");
    }
  };

  return (
    <ScreenContainer edges={["top", "bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Pressable
          accessibilityLabel="返回首頁"
          accessibilityRole="button"
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          testID="feedback-back-button"
        >
          <MaterialCommunityIcons color="#0F766E" name="arrow-left" size={22} />
          <Text style={styles.backButtonText}>返回首頁</Text>
        </Pressable>

        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <MaterialCommunityIcons color="#FFFFFF" name="message-text-outline" size={28} />
          </View>
          <Text style={styles.title}>問題回饋</Text>
          <Text style={styles.subtitle}>如果您在使用 PickleSmart 時遇到問題，或有功能建議，歡迎告訴我們。</Text>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.label}>場館</Text>
          <TextInput
            accessibilityLabel="場館"
            autoCapitalize="sentences"
            onChangeText={setVenue}
            placeholder="請填寫您使用的球館"
            placeholderTextColor="#8AA09A"
            style={styles.input}
            testID="feedback-venue-input"
            value={venue}
          />

          <Text style={styles.label}>問題</Text>
          <TextInput
            accessibilityLabel="問題"
            multiline
            onChangeText={setProblem}
            placeholder="請描述您遇到的問題"
            placeholderTextColor="#8AA09A"
            style={[styles.input, styles.multilineInput]}
            testID="feedback-problem-input"
            textAlignVertical="top"
            value={problem}
          />

          <Text style={styles.label}>建議</Text>
          <TextInput
            accessibilityLabel="建議"
            multiline
            onChangeText={setSuggestion}
            placeholder="歡迎提供改善建議"
            placeholderTextColor="#8AA09A"
            style={[styles.input, styles.multilineInput]}
            testID="feedback-suggestion-input"
            textAlignVertical="top"
            value={suggestion}
          />
        </View>

        <View style={styles.contactCard}>
          <Text style={styles.contactLabel}>聯絡我們</Text>
          <Text accessibilityLabel="客服信箱">motionfieldtech@gmail.com</Text>
          <Text style={styles.contactHint}>使用您自己的 Email App 寄送；App 不會保存回饋內容或您的 Email。</Text>
        </View>

        {notice ? (
          <View accessibilityLiveRegion="polite" style={[styles.notice, noticeIsError && styles.errorNotice]} testID="feedback-notice">
            <MaterialCommunityIcons color={noticeIsError ? "#B42318" : "#167A5A"} name={noticeIsError ? "alert-circle-outline" : "check-circle-outline"} size={21} />
            <Text style={[styles.noticeText, noticeIsError && styles.errorNoticeText]}>{notice}</Text>
          </View>
        ) : null}

        <Pressable
          accessibilityLabel="寄送問題回饋"
          accessibilityRole="button"
          onPress={handleSendFeedback}
          style={({ pressed }) => [styles.sendButton, pressed && styles.pressed]}
          testID="send-feedback-button"
        >
          <MaterialCommunityIcons color="#FFFFFF" name="email-edit-outline" size={22} />
          <Text style={styles.sendButtonText}>寄送問題回饋</Text>
        </Pressable>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { gap: 18, padding: 20, paddingBottom: 40 },
  backButton: { alignItems: "center", alignSelf: "flex-start", flexDirection: "row", gap: 8, minHeight: 44, paddingHorizontal: 4 },
  backButtonText: { color: "#0F766E", fontSize: 16, fontWeight: "800" },
  header: { alignItems: "center", gap: 10, paddingVertical: 6 },
  iconCircle: { alignItems: "center", backgroundColor: "#0F766E", borderRadius: 30, height: 58, justifyContent: "center", width: 58 },
  title: { color: "#17312D", fontSize: 30, fontWeight: "800", lineHeight: 39 },
  subtitle: { color: "#52706A", fontSize: 16, lineHeight: 24, textAlign: "center" },
  formCard: { backgroundColor: "#FFFFFF", borderColor: "#D7E8E2", borderRadius: 18, borderWidth: 1, gap: 9, padding: 18 },
  label: { color: "#17312D", fontSize: 16, fontWeight: "800", marginTop: 6 },
  input: { backgroundColor: "#F7FBF9", borderColor: "#C4DED5", borderRadius: 12, borderWidth: 1, color: "#17312D", fontSize: 16, minHeight: 50, paddingHorizontal: 14, paddingVertical: 12 },
  multilineInput: { minHeight: 112, paddingTop: 14 },
  contactCard: { backgroundColor: "#EEF8F6", borderColor: "#CDE8E1", borderRadius: 16, borderWidth: 1, gap: 4, padding: 16 },
  contactLabel: { color: "#0F766E", fontSize: 15, fontWeight: "800" },
  contactHint: { color: "#52706A", fontSize: 13, lineHeight: 19, marginTop: 4 },
  notice: { alignItems: "flex-start", backgroundColor: "#ECFDF3", borderRadius: 12, flexDirection: "row", gap: 8, padding: 13 },
  noticeText: { color: "#166534", flex: 1, fontSize: 14, lineHeight: 21 },
  errorNotice: { backgroundColor: "#FFF1F0" },
  errorNoticeText: { color: "#B42318" },
  sendButton: { alignItems: "center", backgroundColor: "#0F766E", borderRadius: 14, flexDirection: "row", gap: 9, justifyContent: "center", minHeight: 54, paddingHorizontal: 18 },
  sendButtonText: { color: "#FFFFFF", fontSize: 17, fontWeight: "800" },
  pressed: { opacity: 0.72 },
});
