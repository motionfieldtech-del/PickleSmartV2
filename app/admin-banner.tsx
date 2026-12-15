import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { DEFAULT_BANNER_SETTINGS } from "@/shared/banner";
import { trpc } from "@/lib/trpc";

export default function AdminBannerScreen() {
  const router = useRouter();
  const meQuery = trpc.auth.me.useQuery();
  const bannerQuery = trpc.banner.get.useQuery();
  const updateBanner = trpc.banner.update.useMutation({
    onSuccess: async () => {
      await bannerQuery.refetch();
      setNotice("Banner 設定已更新");
    },
    onError: (error) => setNotice(error.message || "更新失敗，請稍後再試。"),
  });
  const banner = bannerQuery.data ?? DEFAULT_BANNER_SETTINGS;
  const [imageUrl, setImageUrl] = useState("");
  const [title, setTitle] = useState("");
  const [recommendationPath, setRecommendationPath] = useState("");
  const [isVisible, setIsVisible] = useState(true);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setImageUrl(banner.imageUrl);
    setTitle(banner.title);
    setRecommendationPath(banner.recommendationPath);
    setIsVisible(banner.isVisible);
  }, [banner.imageUrl, banner.title, banner.recommendationPath, banner.isVisible]);

  if (meQuery.isLoading || bannerQuery.isLoading) {
    return (
      <ScreenContainer edges={["top", "bottom", "left", "right"]}>
        <View style={styles.centered}><ActivityIndicator color="#0F766E" size="large" /></View>
      </ScreenContainer>
    );
  }

  if (!meQuery.data) {
    return <AccessMessage message="請先登入管理者帳號，才能管理首頁 Banner。" onBack={() => router.back()} />;
  }

  if (meQuery.data.role !== "admin") {
    return <AccessMessage message="此頁僅限管理者使用。" onBack={() => router.back()} />;
  }

  const save = () => {
    updateBanner.mutate({
      imageUrl: imageUrl.trim(),
      title: title.trim(),
      recommendationPath: recommendationPath.trim(),
      isVisible,
    });
  };

  return (
    <ScreenContainer edges={["top", "bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>管理者工具</Text>
        <Text style={styles.title}>首頁 Banner 管理</Text>
        <Text style={styles.description}>更新後，所有使用者首頁會讀取最新的公開 Banner 設定。</Text>

        <View style={styles.formCard}>
          <Text style={styles.label}>圖片公開 URL</Text>
          <TextInput autoCapitalize="none" autoCorrect={false} onChangeText={setImageUrl} placeholder="https://..." placeholderTextColor="#7F938F" style={styles.input} value={imageUrl} />
          <Text style={styles.hint}>請使用 File Storage 產生的公開圖片 URL。</Text>

          <Text style={styles.label}>Banner 標題</Text>
          <TextInput maxLength={160} onChangeText={setTitle} placeholder="PickleSmart 精選推薦" placeholderTextColor="#7F938F" style={styles.input} value={title} />

          <Text style={styles.label}>推薦頁路徑</Text>
          <TextInput autoCapitalize="none" autoCorrect={false} onChangeText={setRecommendationPath} placeholder="/recommendation" placeholderTextColor="#7F938F" style={styles.input} value={recommendationPath} />
          <Text style={styles.hint}>目前採用 App 內頁路徑，必須以「/」開頭。</Text>

          <View style={styles.switchRow}>
            <View style={styles.switchTextGroup}>
              <Text style={styles.label}>首頁顯示</Text>
              <Text style={styles.hint}>關閉後一般使用者不會看到 Banner。</Text>
            </View>
            <Switch accessibilityLabel="首頁顯示 Banner" onValueChange={setIsVisible} value={isVisible} trackColor={{ false: "#CBD9D5", true: "#89CFC0" }} thumbColor={isVisible ? "#0F766E" : "#F8FCFA"} />
          </View>
        </View>

        {notice ? <Text accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Text> : null}
        <Pressable accessibilityRole="button" disabled={updateBanner.isPending} onPress={save} style={({ pressed }) => [styles.saveButton, (pressed || updateBanner.isPending) && styles.pressed]} testID="save-banner-settings-button">
          <Text style={styles.saveButtonText}>{updateBanner.isPending ? "儲存中…" : "儲存 Banner 設定"}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <Text style={styles.backButtonText}>返回</Text>
        </Pressable>
      </ScrollView>
    </ScreenContainer>
  );
}

function AccessMessage({ message, onBack }: { message: string; onBack: () => void }) {
  return (
    <ScreenContainer edges={["top", "bottom", "left", "right"]}>
      <View style={styles.centered}>
        <Text style={styles.accessTitle}>無法開啟管理工具</Text>
        <Text style={styles.accessMessage}>{message}</Text>
        <Pressable accessibilityRole="button" onPress={onBack} style={styles.saveButton}>
          <Text style={styles.saveButtonText}>返回</Text>
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16, padding: 20, paddingBottom: 36 },
  centered: { alignItems: "center", flex: 1, gap: 16, justifyContent: "center", padding: 28 },
  eyebrow: { color: "#0F766E", fontSize: 15, fontWeight: "800", lineHeight: 21 },
  title: { color: "#17312D", fontSize: 30, fontWeight: "800", lineHeight: 39 },
  description: { color: "#52706A", fontSize: 16, lineHeight: 23 },
  formCard: { backgroundColor: "#F8FCFA", borderColor: "#C2DFD6", borderRadius: 18, borderWidth: 1, gap: 10, padding: 16 },
  label: { color: "#17312D", fontSize: 16, fontWeight: "800", lineHeight: 22 },
  input: { backgroundColor: "#FFFFFF", borderColor: "#9BCFC0", borderRadius: 12, borderWidth: 1, color: "#17312D", fontSize: 15, minHeight: 50, paddingHorizontal: 13 },
  hint: { color: "#6A7D78", fontSize: 13, lineHeight: 19 },
  switchRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginTop: 8 },
  switchTextGroup: { flex: 1, gap: 3 },
  notice: { backgroundColor: "#EAF5F1", borderRadius: 12, color: "#155E58", fontSize: 15, fontWeight: "700", padding: 12 },
  saveButton: { alignItems: "center", backgroundColor: "#0F766E", borderRadius: 16, justifyContent: "center", minHeight: 56, paddingHorizontal: 18 },
  saveButtonText: { color: "#FFFFFF", fontSize: 17, fontWeight: "800" },
  backButton: { alignItems: "center", justifyContent: "center", minHeight: 44 },
  backButtonText: { color: "#0F766E", fontSize: 16, fontWeight: "800" },
  accessTitle: { color: "#17312D", fontSize: 24, fontWeight: "800", textAlign: "center" },
  accessMessage: { color: "#52706A", fontSize: 16, lineHeight: 24, textAlign: "center" },
  pressed: { opacity: 0.72 },
});
