import * as Crypto from "expo-crypto";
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

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { setCurrentUser } = useApp();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleContinue() {
    if (!name.trim()) {
      setError("Please enter your name");
      return;
    }
    if (!username.trim()) {
      setError("Please enter a username");
      return;
    }
    if (username.length < 3) {
      setError("Username must be at least 3 characters");
      return;
    }
    setLoading(true);
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    const user = {
      id: Crypto.randomUUID(),
      name: name.trim(),
      username: username.trim().toLowerCase().replace(/\s+/g, "_"),
      avatar: "",
    };
    await setCurrentUser(user);
    setLoading(false);
    router.replace("/(tabs)/");
  }

  return (
    <LinearGradient
      colors={["#0A0A0F", "#12071A"]}
      style={styles.gradient}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View
          style={[
            styles.container,
            {
              paddingTop: insets.top + 60,
              paddingBottom: insets.bottom + 24,
            },
          ]}
        >
          <View style={styles.hero}>
            <View style={styles.iconWrap}>
              <LinearGradient
                colors={[Colors.gradientStart, Colors.gradientEnd]}
                style={styles.iconBg}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Text style={styles.iconText}>📸</Text>
              </LinearGradient>
            </View>
            <Text style={styles.appName}>HourSnap</Text>
            <Text style={styles.tagline}>
              Share your day, one hour at a time
            </Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.label}>Your Name</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={(v) => {
                setName(v);
                setError("");
              }}
              placeholder="e.g. Alex Johnson"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="words"
              returnKeyType="next"
            />

            <Text style={[styles.label, { marginTop: 16 }]}>Username</Text>
            <TextInput
              style={styles.input}
              value={username}
              onChangeText={(v) => {
                setUsername(v.toLowerCase().replace(/[^a-z0-9_.]/g, ""));
                setError("");
              }}
              placeholder="e.g. alex_j"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="none"
              returnKeyType="done"
              onSubmitEditing={handleContinue}
            />

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <GradientButton
              title="Get Started"
              onPress={handleContinue}
              loading={loading}
              disabled={!name.trim() || !username.trim()}
              style={{ marginTop: 24 }}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gradient: { flex: 1 },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: "space-between",
  },
  hero: {
    alignItems: "center",
    gap: 12,
  },
  iconWrap: {
    shadowColor: Colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  iconBg: {
    width: 88,
    height: 88,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  iconText: { fontSize: 40 },
  appName: {
    color: Colors.text,
    fontSize: 36,
    fontWeight: "800" as const,
    letterSpacing: -0.5,
  },
  tagline: {
    color: Colors.textSecondary,
    fontSize: 16,
    textAlign: "center",
    lineHeight: 22,
  },
  form: {
    gap: 4,
  },
  label: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: "600" as const,
    marginBottom: 6,
    letterSpacing: 0.5,
    textTransform: "uppercase",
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
  },
  error: {
    color: Colors.error,
    fontSize: 13,
    marginTop: 8,
  },
});
