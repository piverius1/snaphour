import { Feather } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as FileSystem from "expo-file-system";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GradientButton } from "@/components/GradientButton";
import { Colors } from "@/constants/colors";
import { useApp } from "@/context/AppContext";

export default function CameraScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const insets = useSafeAreaInsets();
  const { postSnap } = useApp();
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<"front" | "back">("back");
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const cameraRef = useRef<CameraView>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = insets.bottom + 16;

  async function takePicture() {
    if (!cameraRef.current) return;
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }
    const photo = await cameraRef.current.takePictureAsync({ quality: 0.5 });
    if (photo?.uri) setPhotoUri(photo.uri);
  }

  async function handleShare() {
    if (!photoUri) return;
    Keyboard.dismiss();
    setSubmitting(true);
    setError("");
    try {
      const base64 = await FileSystem.readAsStringAsync(photoUri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      await postSnap(groupId, base64, caption.trim() || undefined);
      router.back();
    } catch (e: any) {
      setError(e?.message ?? "Failed to share. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  // ── Web fallback ────────────────────────────────────────────────────────────
  if (Platform.OS === "web") {
    return (
      <View style={[styles.screen, { paddingTop: topPad }]}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
            <Feather name="x" size={22} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>Camera</Text>
          <View style={{ width: 38 }} />
        </View>
        <View style={styles.centered}>
          <Feather name="camera-off" size={48} color={Colors.textMuted} />
          <Text style={styles.noCameraTitle}>Camera not available on web</Text>
          <Text style={styles.noCameraText}>
            Open HourSnap in Expo Go on your phone to take and share snaps.
          </Text>
          <GradientButton
            title="Go Back"
            onPress={() => router.back()}
            style={{ marginTop: 24, width: "100%" }}
          />
        </View>
      </View>
    );
  }

  // ── Permission loading ──────────────────────────────────────────────────────
  if (!permission) {
    return (
      <View style={styles.screen}>
        <ActivityIndicator color={Colors.primary} />
      </View>
    );
  }

  // ── Permission denied ───────────────────────────────────────────────────────
  if (!permission.granted) {
    return (
      <View style={[styles.screen, styles.centered, { paddingTop: topPad, paddingHorizontal: 32 }]}>
        <Feather name="camera" size={56} color={Colors.primary} />
        <Text style={styles.permissionTitle}>Camera Access</Text>
        <Text style={styles.permissionText}>
          HourSnap needs camera access to take and share hourly photos.
        </Text>
        <GradientButton
          title="Allow Camera"
          onPress={requestPermission}
          style={{ marginTop: 24, width: "100%" }}
        />
        <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 12 }}>
          <Text style={styles.cancelLink}>Not now</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── Preview + caption + share ───────────────────────────────────────────────
  if (photoUri) {
    return (
      <View style={styles.screen}>
        {/* Full-screen photo behind everything */}
        <Image source={{ uri: photoUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />

        {/* Gradient only covers the bottom portion */}
        <LinearGradient
          colors={["transparent", "rgba(0,0,0,0.5)", "rgba(0,0,0,0.92)"]}
          locations={[0, 0.4, 1]}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />

        {/*
          KeyboardAvoidingView sits in normal flow (not absolute).
          It pushes the bottom panel up when the keyboard appears.
        */}
        <KeyboardAvoidingView
          style={styles.previewKav}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={0}
        >
          {/* Tapping the spacer above the panel dismisses the keyboard */}
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.previewSpacer} />
          </TouchableWithoutFeedback>

          {/* Bottom panel — always above keyboard */}
          <View style={[styles.previewPanel, { paddingBottom: bottomPad }]}>
            {/* Caption row */}
            <View style={styles.captionRow}>
              <TextInput
                style={styles.captionInput}
                value={caption}
                onChangeText={setCaption}
                placeholder="Add a caption…"
                placeholderTextColor="rgba(255,255,255,0.4)"
                maxLength={200}
                returnKeyType="done"
                onSubmitEditing={Keyboard.dismiss}
                blurOnSubmit
              />
              {caption.length > 0 && (
                <TouchableOpacity
                  onPress={() => { setCaption(""); Keyboard.dismiss(); }}
                  style={styles.clearCaptionBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Feather name="x-circle" size={16} color="rgba(255,255,255,0.5)" />
                </TouchableOpacity>
              )}
            </View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            {/* Action buttons */}
            <View style={styles.actionRow}>
              <TouchableOpacity
                onPress={() => { setPhotoUri(null); setCaption(""); setError(""); }}
                style={styles.retakeBtn}
                activeOpacity={0.8}
              >
                <Feather name="rotate-ccw" size={17} color={Colors.white} />
                <Text style={styles.retakeBtnText}>Retake</Text>
              </TouchableOpacity>

              <GradientButton
                title={submitting ? "Sharing…" : "Share Snap"}
                onPress={handleShare}
                loading={submitting}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    );
  }

  // ── Live camera ─────────────────────────────────────────────────────────────
  return (
    <View style={styles.screen}>
      <CameraView ref={cameraRef} style={styles.camera} facing={facing}>
        <View style={[styles.cameraHeader, { paddingTop: topPad + 8 }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.camIconBtn}>
            <Feather name="x" size={22} color={Colors.white} />
          </TouchableOpacity>
          <Text style={styles.cameraTitle}>Snap Your Hour</Text>
          <TouchableOpacity
            onPress={() => setFacing(facing === "back" ? "front" : "back")}
            style={styles.camIconBtn}
          >
            <Feather name="refresh-cw" size={20} color={Colors.white} />
          </TouchableOpacity>
        </View>

        <View style={[styles.shutterRow, { paddingBottom: bottomPad + 8 }]}>
          <TouchableOpacity onPress={takePicture} activeOpacity={0.85}>
            <View style={styles.shutterRing}>
              <LinearGradient
                colors={[Colors.gradientStart, Colors.gradientEnd]}
                style={styles.shutterInner}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              />
            </View>
          </TouchableOpacity>
        </View>
      </CameraView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  camera: { flex: 1 },

  // Generic helpers
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  topBarTitle: {
    flex: 1,
    textAlign: "center",
    color: Colors.text,
    fontSize: 17,
    fontWeight: "600" as const,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },

  // Camera live view
  cameraHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  cameraTitle: {
    flex: 1,
    textAlign: "center",
    color: Colors.white,
    fontSize: 17,
    fontWeight: "600" as const,
  },
  camIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  shutterRow: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  shutterRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  shutterInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },

  // Preview screen
  previewKav: {
    flex: 1,
    justifyContent: "flex-end",
  },
  previewSpacer: { flex: 1 },
  previewPanel: {
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 10,
  },
  captionRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 14,
    paddingVertical: 2,
  },
  captionInput: {
    flex: 1,
    color: Colors.white,
    fontSize: 15,
    paddingVertical: 12,
    minHeight: 46,
  },
  clearCaptionBtn: { paddingLeft: 8 },
  errorText: { color: Colors.error, fontSize: 13 },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
  },
  retakeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 52,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  retakeBtnText: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: "600" as const,
  },

  // Permission / no-camera states
  noCameraTitle: {
    color: Colors.text,
    fontSize: 20,
    fontWeight: "700" as const,
    textAlign: "center",
    marginTop: 8,
  },
  noCameraText: {
    color: Colors.textSecondary,
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
  },
  permissionTitle: {
    color: Colors.text,
    fontSize: 24,
    fontWeight: "700" as const,
    marginTop: 16,
    textAlign: "center",
  },
  permissionText: {
    color: Colors.textSecondary,
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
  },
  cancelLink: { color: Colors.textMuted, fontSize: 15 },
});
