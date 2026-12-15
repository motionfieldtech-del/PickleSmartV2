import QRCode from "qrcode";
import { StyleSheet, Text, View } from "react-native";
import { useMemo } from "react";

type Matrix = { size: number; data: Uint8Array };

export function ResearchQrCode({ value, size = 280 }: { value: string; size?: number }) {
  const matrix = useMemo(() => QRCode.create(value, { errorCorrectionLevel: "M" }).modules as unknown as Matrix, [value]);
  const cellSize = size / matrix.size;

  return (
    <View accessibilityLabel="活動後回饋 QR Code" style={[styles.frame, { width: size + 24, height: size + 24 }]} testID="research-feedback-qr">
      <View style={[styles.matrix, { width: size, height: size }]}>
        {Array.from(matrix.data).map((dark, index) => (
          <View
            key={index}
            style={{
              backgroundColor: dark ? "#111827" : "#FFFFFF",
              height: cellSize,
              left: (index % matrix.size) * cellSize,
              position: "absolute",
              top: Math.floor(index / matrix.size) * cellSize,
              width: cellSize,
            }}
          />
        ))}
      </View>
      <Text style={styles.hiddenText}>請使用手機相機掃描活動後回饋問卷</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { alignItems: "center", backgroundColor: "#FFFFFF", borderColor: "#D7E5E0", borderRadius: 16, borderWidth: 1, justifyContent: "center", padding: 12 },
  matrix: { overflow: "hidden", position: "relative" },
  hiddenText: { height: 1, opacity: 0, position: "absolute", width: 1 },
});
