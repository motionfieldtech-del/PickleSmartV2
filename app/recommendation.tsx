import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { DEFAULT_BANNER_SETTINGS } from "@/shared/banner";
import { trpc } from "@/lib/trpc";

export default function RecommendationScreen() {
  const router = useRouter();
  const bannerQuery = trpc.banner.get.useQuery();
  const meQuery = trpc.auth.me.useQuery();
  const banner = bannerQuery.data ?? DEFAULT_BANNER_SETTINGS;

  return (
    <ScreenContainer edges={["top", "bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Pressable
          accessibilityLabel="返回首頁"
          accessibilityRole="button"
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
        >
          <MaterialCommunityIcons color="#0F766E" name="arrow-left" size={22} />
          <Text style={styles.backButtonText}>返回首頁</Text>
        </Pressable>

        <Text style={styles.eyebrow}>PickleSmart 精選推薦</Text>
        <Text style={styles.title}>{banner.title}</Text>
        <Text style={styles.subtitle}>從技術、訓練到實戰策略，探索更多匹克球玩法。</Text>

        <View style={styles.imageFrame}>
          <Image accessibilityLabel={banner.title} resizeMode="contain" source={{ uri: banner.imageUrl }} style={styles.image} />
        </View>

        <View style={styles.infoCard}>
          <View style={styles.infoIcon}>
            <MaterialCommunityIcons color="#F4B942" name="book-open-page-variant" size={28} />
          </View>
          <View style={styles.infoText}>
            <Text style={styles.infoTitle}>匹克球完全攻略</Text>
            <Text style={styles.infoDescription}>適合想從基礎技術、訓練方法一路進步到實戰策略的球友。</Text>
          </View>
        </View>

        <Text style={styles.note}>此推薦內容由 PickleSmart 管理者維護，圖片與活動功能彼此獨立。</Text>
        {meQuery.data?.role === "admin" ? (
          <Pressable accessibilityRole="button" onPress={() => router.push("/admin-banner" as never)} style={({ pressed }) => [styles.adminButton, pressed && styles.pressed]}>
            <Text style={styles.adminButtonText}>管理 Banner 內容</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { gap: 18, padding: 20, paddingBottom: 36 },
  backButton: { alignItems: "center", alignSelf: "flex-start", flexDirection: "row", gap: 8, minHeight: 44, paddingHorizontal: 4 },
  backButtonText: { color: "#0F766E", fontSize: 16, fontWeight: "800" },
  eyebrow: { color: "#0F766E", fontSize: 15, fontWeight: "800", lineHeight: 21 },
  title: { color: "#17312D", fontSize: 30, fontWeight: "800", lineHeight: 39 },
  subtitle: { color: "#52706A", fontSize: 17, fontWeight: "600", lineHeight: 25 },
  imageFrame: { aspectRatio: 1672 / 941, backgroundColor: "#F8FCFA", borderColor: "#C2DFD6", borderRadius: 18, borderWidth: 1, overflow: "hidden", width: "100%" },
  image: { height: "100%", width: "100%" },
  infoCard: { alignItems: "center", backgroundColor: "#FFF5D7", borderColor: "#F4DE9C", borderRadius: 18, borderWidth: 1, flexDirection: "row", gap: 13, padding: 16 },
  infoIcon: { alignItems: "center", backgroundColor: "#FFFFFF", borderRadius: 14, height: 52, justifyContent: "center", width: 52 },
  infoText: { flex: 1, gap: 3 },
  infoTitle: { color: "#644812", fontSize: 19, fontWeight: "800", lineHeight: 26 },
  infoDescription: { color: "#856727", fontSize: 15, fontWeight: "600", lineHeight: 22 },
  note: { color: "#6A7D78", fontSize: 13, lineHeight: 19, textAlign: "center" },
  pressed: { opacity: 0.7 },
  adminButton: { alignItems: "center", borderColor: "#9BCFC0", borderRadius: 14, borderWidth: 1, justifyContent: "center", minHeight: 48 },
  adminButtonText: { color: "#0F766E", fontSize: 15, fontWeight: "800" },
});
