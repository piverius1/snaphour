import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { signOut } from "firebase/auth";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AvatarCircle } from "@/components/AvatarCircle";
import { GradientButton } from "@/components/GradientButton";
import { Colors } from "@/constants/colors";
import { useApp } from "@/context/AppContext";
import { auth } from "@/lib/firebase";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { currentUser, groups, updateProfile } = useApp();

  const [editName, setEditName] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saved, setSaved] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const isDirty = editName.trim() !== (currentUser?.name ?? "");

  // Sync input when currentUser loads or changes
  useEffect(() => {
    if (currentUser) setEditName(currentUser.name);
  }, [currentUser?.name]);

  async function handleSave() {
    if (!isDirty) return;
    Keyboard.dismiss();
    setSaving(true);
    setSaveError("");
    setSaved(false);
    try {
      await updateProfile(editName.trim());
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e: any) {
      setSaveError(e?.message ?? "Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  function handleSignOut() {
    Alert.alert(
      "Sign Out",
      "This will sign you out and clear your local data.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign Out",
          style: "destructive",
          onPress: async () => {
            await AsyncStorage.clear();
            await signOut(auth);
            router.replace("/onboarding");
          },
        },
      ]
    );
  }

  if (!currentUser) return null;

  return (
    <KeyboardAvoidingView
      style={styles.kav}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <ScrollView
          style={styles.screen}
          contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── Header ────────────────────────────────────────────── */}
          <View style={[styles.header, { paddingTop: topPad + 8 }]}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <Feather name="arrow-left" size={20} color={Colors.text} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Profile</Text>
            <View style={{ width: 38 }} />
          </View>

          {/* ── Avatar card ────────────────────────────────────────── */}
          <View style={styles.avatarCard}>
            <LinearGradient
              colors={["rgba(255,107,53,0.1)", "rgba(124,58,237,0.05)"]}
              style={styles.avatarCardGrad}
            >
              <AvatarCircle name={currentUser.name} size={80} fontSize={32} />
              <Text style={styles.profileName}>{currentUser.name}</Text>
              <Text style={styles.profileUsername}>@{currentUser.username}</Text>

              <View style={styles.statsRow}>
                <View style={styles.stat}>
                  <Text style={styles.statNum}>{groups.length}</Text>
                  <Text style={styles.statLabel}>
                    {groups.length === 1 ? "Group" : "Groups"}
                  </Text>
                </View>
              </View>
            </LinearGradient>
          </View>

          {/* ── Edit name ──────────────────────────────────────────── */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Display Name</Text>
            <View style={styles.fieldCard}>
              <View style={styles.fieldRow}>
                <Feather name="user" size={16} color={Colors.textSecondary} />
                <TextInput
                  style={styles.fieldInput}
                  value={editName}
                  onChangeText={(t) => {
                    setEditName(t);
                    setSaveError("");
                    setSaved(false);
                  }}
                  placeholder="Your display name"
                  placeholderTextColor={Colors.textMuted}
                  maxLength={32}
                  returnKeyType="done"
                  onSubmitEditing={handleSave}
                  autoCapitalize="words"
                />
                {editName.trim() !== currentUser.name && editName.trim().length > 0 && (
                  <TouchableOpacity
                    onPress={() => setEditName(currentUser.name)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather name="rotate-ccw" size={14} color={Colors.textMuted} />
                  </TouchableOpacity>
                )}
              </View>

              {saveError ? (
                <View style={styles.feedbackRow}>
                  <Feather name="alert-circle" size={13} color={Colors.error} />
                  <Text style={styles.errorText}>{saveError}</Text>
                </View>
              ) : saved ? (
                <View style={styles.feedbackRow}>
                  <Feather name="check-circle" size={13} color="#22C55E" />
                  <Text style={styles.successText}>Name updated!</Text>
                </View>
              ) : null}
            </View>

            <GradientButton
              title={saving ? "Saving…" : "Save Changes"}
              onPress={handleSave}
              loading={saving}
              style={[
                styles.saveBtn,
                (!isDirty || saving) && styles.saveBtnDim,
              ]}
            />
          </View>

          {/* ── Username (read-only) ─────────────────────────────── */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Username</Text>
            <View style={styles.fieldCard}>
              <View style={styles.fieldRow}>
                <Feather name="at-sign" size={16} color={Colors.textSecondary} />
                <Text style={styles.readonlyField}>@{currentUser.username}</Text>
                <View style={styles.lockedBadge}>
                  <Feather name="lock" size={11} color={Colors.textMuted} />
                  <Text style={styles.lockedText}>Fixed</Text>
                </View>
              </View>
            </View>
            <Text style={styles.helpText}>
              Usernames are set during onboarding and cannot be changed.
            </Text>
          </View>

          {/* ── About ───────────────────────────────────────────────── */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About</Text>
            <View style={styles.fieldCard}>
              <View style={styles.fieldRow}>
                <Feather name="info" size={16} color={Colors.textSecondary} />
                <Text style={styles.fieldLabel}>Version</Text>
                <Text style={styles.fieldValue}>1.0.0</Text>
              </View>
              <View style={styles.separator} />
              <View style={styles.fieldRow}>
                <Feather name="shield" size={16} color={Colors.textSecondary} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Authentication</Text>
                  <Text style={styles.fieldDesc}>Anonymous via Firebase</Text>
                </View>
              </View>
            </View>
          </View>

          {/* ── Sign out ────────────────────────────────────────────── */}
          <View style={[styles.section, { marginTop: 4 }]}>
            <TouchableOpacity
              style={styles.signOutBtn}
              onPress={handleSignOut}
              activeOpacity={0.8}
            >
              <Feather name="log-out" size={18} color={Colors.error} />
              <Text style={styles.signOutText}>Sign Out & Clear Data</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  kav: { flex: 1, backgroundColor: Colors.background },
  screen: { flex: 1, backgroundColor: Colors.background },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    color: Colors.text,
    fontSize: 17,
    fontWeight: "600" as const,
  },

  // Avatar card
  avatarCard: {
    marginHorizontal: 16,
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginBottom: 20,
  },
  avatarCardGrad: { padding: 24, alignItems: "center", gap: 6 },
  profileName: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: "700" as const,
    marginTop: 8,
  },
  profileUsername: { color: Colors.textSecondary, fontSize: 15 },
  statsRow: { flexDirection: "row", alignItems: "center", marginTop: 16 },
  stat: { alignItems: "center", width: 90 },
  statNum: { color: Colors.text, fontSize: 26, fontWeight: "700" as const },
  statLabel: { color: Colors.textMuted, fontSize: 12, marginTop: 2 },

  // Sections
  section: { marginHorizontal: 16, marginBottom: 16 },
  sectionTitle: {
    color: Colors.textMuted,
    fontSize: 12,
    fontWeight: "600" as const,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    marginBottom: 8,
  },

  // Field card
  fieldCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    overflow: "hidden",
  },
  fieldRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  fieldInput: {
    flex: 1,
    color: Colors.text,
    fontSize: 15,
    fontWeight: "500" as const,
    paddingVertical: 0,
  },
  fieldLabel: {
    flex: 1,
    color: Colors.text,
    fontSize: 15,
    fontWeight: "500" as const,
  },
  fieldValue: { color: Colors.textMuted, fontSize: 14 },
  fieldDesc: { color: Colors.textMuted, fontSize: 12, marginTop: 2 },
  readonlyField: {
    flex: 1,
    color: Colors.textMuted,
    fontSize: 15,
  },
  lockedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  lockedText: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: "600" as const,
  },
  separator: {
    height: 1,
    backgroundColor: Colors.surfaceBorder,
    marginLeft: 40,
  },

  // Feedback
  feedbackRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingBottom: 10,
  },
  errorText: { color: Colors.error, fontSize: 13 },
  successText: { color: "#22C55E", fontSize: 13 },

  helpText: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: 6,
    paddingHorizontal: 4,
    lineHeight: 17,
  },

  // Save button
  saveBtn: { marginTop: 10 },
  saveBtnDim: { opacity: 0.45 },

  // Sign out
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(239,68,68,0.08)",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.2)",
  },
  signOutText: {
    color: Colors.error,
    fontSize: 15,
    fontWeight: "600" as const,
  },
});
