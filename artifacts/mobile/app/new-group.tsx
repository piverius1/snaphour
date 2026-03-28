import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useState } from "react";
import {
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

type Mode = "choose" | "create" | "join";

export default function NewGroupScreen() {
  const insets = useSafeAreaInsets();
  const { createGroup, joinGroup } = useApp();
  const [mode, setMode] = useState<Mode>("choose");
  const [groupName, setGroupName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  async function handleCreate() {
    if (!groupName.trim()) {
      setError("Please enter a group name");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const group = await createGroup(groupName.trim());
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      router.replace(`/group/${group.id}`);
    } catch (e: any) {
      setError(e?.message ?? "Failed to create group. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleJoin() {
    if (!joinCode.trim() || joinCode.length < 5) {
      setError("Please enter a valid 6-character code");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const group = await joinGroup(joinCode.trim());
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      router.replace(`/group/${group.id}`);
    } catch (e: any) {
      setError(e?.message ?? "Group not found. Check the code and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={[styles.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity
          onPress={() =>
            mode === "choose" ? router.back() : setMode("choose")
          }
          style={styles.backBtn}
        >
          <Feather name="arrow-left" size={20} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {mode === "choose"
            ? "New Group"
            : mode === "create"
            ? "Create Group"
            : "Join Group"}
        </Text>
        <View style={{ width: 38 }} />
      </View>

      <View style={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        {mode === "choose" && (
          <View style={styles.chooseContainer}>
            <Text style={styles.chooseTitle}>
              How do you want to get started?
            </Text>
            <Text style={styles.chooseSubtitle}>
              Create a new group or join one with a friend's invite code.
              Groups are shared — anyone with the code can join.
            </Text>

            <TouchableOpacity
              style={styles.optionCard}
              onPress={() => setMode("create")}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={[Colors.gradientStart, Colors.gradientEnd]}
                style={styles.optionIcon}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Feather name="plus-circle" size={26} color={Colors.white} />
              </LinearGradient>
              <View style={styles.optionText}>
                <Text style={styles.optionTitle}>Create a Group</Text>
                <Text style={styles.optionDesc}>
                  Start a private group and share the code with friends
                </Text>
              </View>
              <Feather
                name="chevron-right"
                size={18}
                color={Colors.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.optionCard}
              onPress={() => setMode("join")}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={[Colors.secondary, Colors.secondaryLight]}
                style={styles.optionIcon}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Feather name="link" size={26} color={Colors.white} />
              </LinearGradient>
              <View style={styles.optionText}>
                <Text style={styles.optionTitle}>Join a Group</Text>
                <Text style={styles.optionDesc}>
                  Enter a 6-character invite code from a friend
                </Text>
              </View>
              <Feather
                name="chevron-right"
                size={18}
                color={Colors.textMuted}
              />
            </TouchableOpacity>
          </View>
        )}

        {mode === "create" && (
          <View style={styles.formContainer}>
            <View style={styles.formIconWrap}>
              <LinearGradient
                colors={[Colors.gradientStart, Colors.gradientEnd]}
                style={styles.formIcon}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Feather name="users" size={32} color={Colors.white} />
              </LinearGradient>
            </View>
            <Text style={styles.formTitle}>Name Your Group</Text>
            <Text style={styles.formSubtitle}>
              Give your group a name. A unique invite code will be generated
              automatically.
            </Text>

            <Text style={styles.inputLabel}>Group Name</Text>
            <TextInput
              style={styles.input}
              value={groupName}
              onChangeText={(v) => {
                setGroupName(v);
                setError("");
              }}
              placeholder="e.g. Weekend Squad"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="words"
              returnKeyType="done"
              onSubmitEditing={handleCreate}
              autoFocus
            />

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <GradientButton
              title="Create Group"
              onPress={handleCreate}
              loading={loading}
              disabled={!groupName.trim()}
              style={{ marginTop: 24 }}
            />
          </View>
        )}

        {mode === "join" && (
          <View style={styles.formContainer}>
            <View style={styles.formIconWrap}>
              <LinearGradient
                colors={[Colors.secondary, Colors.secondaryLight]}
                style={styles.formIcon}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Feather name="link" size={32} color={Colors.white} />
              </LinearGradient>
            </View>
            <Text style={styles.formTitle}>Enter Invite Code</Text>
            <Text style={styles.formSubtitle}>
              Ask a friend to share their group's 6-character code. You'll be
              added to their group instantly.
            </Text>

            <Text style={styles.inputLabel}>Invite Code</Text>
            <TextInput
              style={[styles.input, styles.codeInput]}
              value={joinCode}
              onChangeText={(v) => {
                setJoinCode(
                  v.toUpperCase().replace(/[^A-Z0-9]/g, "")
                );
                setError("");
              }}
              placeholder="ABC123"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="characters"
              maxLength={6}
              returnKeyType="done"
              onSubmitEditing={handleJoin}
              autoFocus
            />

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <GradientButton
              title="Join Group"
              onPress={handleJoin}
              loading={loading}
              disabled={joinCode.length < 5}
              style={{ marginTop: 24 }}
            />
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    color: Colors.text,
    fontSize: 17,
    fontWeight: "600" as const,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  content: { flex: 1, paddingHorizontal: 20, paddingTop: 16 },
  chooseContainer: { gap: 16 },
  chooseTitle: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: "700" as const,
    marginBottom: 4,
  },
  chooseSubtitle: {
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 8,
  },
  optionCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  optionIcon: {
    width: 54,
    height: 54,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  optionText: { flex: 1 },
  optionTitle: { color: Colors.text, fontSize: 16, fontWeight: "600" as const },
  optionDesc: {
    color: Colors.textMuted,
    fontSize: 13,
    marginTop: 2,
    lineHeight: 18,
  },
  formContainer: { alignItems: "center", paddingTop: 20, gap: 4 },
  formIconWrap: {
    shadowColor: Colors.primary,
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
    marginBottom: 12,
  },
  formIcon: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  formTitle: {
    color: Colors.text,
    fontSize: 24,
    fontWeight: "700" as const,
    marginBottom: 4,
  },
  formSubtitle: {
    color: Colors.textSecondary,
    fontSize: 14,
    textAlign: "center",
    lineHeight: 21,
    marginBottom: 20,
  },
  inputLabel: {
    alignSelf: "flex-start",
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: "600" as const,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    marginBottom: 6,
    width: "100%",
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    height: 52,
    paddingHorizontal: 16,
    color: Colors.text,
    fontSize: 16,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    width: "100%",
  },
  codeInput: {
    letterSpacing: 6,
    fontWeight: "700" as const,
    textAlign: "center",
    fontSize: 22,
  },
  error: {
    color: Colors.error,
    fontSize: 13,
    alignSelf: "flex-start",
    marginTop: 4,
  },
});
