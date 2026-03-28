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
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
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

  async function takePicture() {
    if (!cameraRef.current) return;
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }
    const photo = await cameraRef.current.takePictureAsync({ quality: 0.6 });
    if (photo?.uri) setPhotoUri(photo.uri);
  }

  async function handleShare() {
    if (!photoUri) return;
    setSubmitting(true);
    setError("");
    try {
      // Convert local file URI to base64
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

  if (Platform.OS === "web") {
    return (
      <View style={[styles.screen, { paddingTop: topPad }]}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.closeBtn}
          >
            <Feather name="x" size={22} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Camera</Text>
          <View style={{ width: 38 }} />
        </View>
        <View style={styles.noCameraContainer}>
          <Feather name="camera-off" size={48} color={Colors.textMuted} />
          <Text style={styles.noCameraTitle}>Camera not available</Text>
          <Text style={styles.noCameraText}>
            Open this app in Expo Go on your phone to use the camera and share
            snaps with your group.
          </Text>
          <GradientButton
            title="Go Back"
            onPress={() => router.back()}
            style={{ marginTop: 24 }}
          />
        </View>
      </View>
    );
  }

  if (!permission) {
    return (
      <View style={styles.screen}>
        <ActivityIndicator color={Colors.primary} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View
        style={[
          styles.screen,
          styles.permissionScreen,
          { paddingTop: topPad },
        ]}
      >
        <Feather name="camera" size={56} color={Colors.primary} />
        <Text style={styles.permissionTitle}>Camera Access</Text>
        <Text style={styles.permissionText}>
          HourSnap needs camera access to take and share hourly photos with your
          group.
        </Text>
        <GradientButton
          title="Allow Camera"
          onPress={requestPermission}
          style={{ marginTop: 24 }}
        />
        <TouchableOpacity
          onPress={() => router.back()}
          style={{ marginTop: 12 }}
        >
          <Text style={styles.cancelLink}>Not now</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (photoUri) {
    return (
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <Image
          source={{ uri: photoUri }}
          style={styles.previewImage}
          resizeMode="cover"
        />
        <LinearGradient
          colors={["transparent", "rgba(0,0,0,0.88)"]}
          style={styles.previewOverlay}
        >
          <View style={[styles.previewActions, { paddingBottom: insets.bottom + 20 }]}>
            <TextInput
              style={styles.captionInput}
              value={caption}
              onChangeText={setCaption}
              placeholder="Add a caption..."
              placeholderTextColor={Colors.textMuted}
              maxLength={200}
              multiline
            />
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            <View style={styles.previewButtons}>
              <TouchableOpacity
                onPress={() => {
                  setPhotoUri(null);
                  setError("");
                }}
                style={styles.retakeBtn}
              >
                <Feather name="rotate-ccw" size={18} color={Colors.text} />
                <Text style={styles.retakeBtnText}>Retake</Text>
              </TouchableOpacity>
              <GradientButton
                title="Share Snap"
                onPress={handleShare}
                loading={submitting}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </LinearGradient>
      </KeyboardAvoidingView>
    );
  }

  return (
    <View style={styles.screen}>
      <CameraView ref={cameraRef} style={styles.camera} facing={facing}>
        <View style={[styles.cameraHeader, { paddingTop: topPad + 8 }]}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.camCloseBtn}
          >
            <Feather name="x" size={22} color={Colors.white} />
          </TouchableOpacity>
          <Text style={styles.cameraHeaderTitle}>Snap Your Hour</Text>
          <TouchableOpacity
            onPress={() => setFacing(facing === "back" ? "front" : "back")}
            style={styles.flipBtn}
          >
            <Feather name="refresh-cw" size={20} color={Colors.white} />
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.cameraFooter,
            { paddingBottom: insets.bottom + 24 },
          ]}
        >
          <TouchableOpacity
            onPress={takePicture}
            style={styles.shutterBtn}
            activeOpacity={0.85}
          >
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    color: Colors.text,
    fontSize: 17,
    fontWeight: "600" as const,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  camera: { flex: 1 },
  cameraHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  cameraHeaderTitle: {
    flex: 1,
    textAlign: "center",
    color: Colors.white,
    fontSize: 17,
    fontWeight: "600" as const,
  },
  camCloseBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  flipBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  cameraFooter: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  shutterBtn: {},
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
  previewImage: { ...StyleSheet.absoluteFillObject },
  previewOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "flex-end",
  },
  previewActions: { padding: 20, gap: 12 },
  captionInput: {
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 12,
    padding: 14,
    color: Colors.white,
    fontSize: 15,
    minHeight: 50,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  errorText: { color: Colors.error, fontSize: 13 },
  previewButtons: { flexDirection: "row", gap: 12, alignItems: "center" },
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
  retakeBtnText: { color: Colors.text, fontSize: 15, fontWeight: "600" as const },
  noCameraContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 12,
  },
  noCameraTitle: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: "700" as const,
    marginTop: 8,
  },
  noCameraText: {
    color: Colors.textSecondary,
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
  },
  permissionScreen: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 12,
  },
  permissionTitle: {
    color: Colors.text,
    fontSize: 24,
    fontWeight: "700" as const,
    marginTop: 16,
  },
  permissionText: {
    color: Colors.textSecondary,
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
  },
  cancelLink: { color: Colors.textMuted, fontSize: 15 },
});
