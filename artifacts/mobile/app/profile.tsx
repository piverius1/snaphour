import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AvatarCircle } from "@/components/AvatarCircle";
import { Colors } from "@/constants/colors";
import { useApp } from "@/context/AppContext";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { currentUser, groups, snaps } = useApp();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const totalSnaps = snaps.filter((s) => s.userId === currentUser?.id).length;

  function handleSignOut() {
    Alert.alert("Sign Out", "This will clear all your local data.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          await AsyncStorage.clear();
          router.replace("/onboarding");
        },
      },
    ]);
  }

  if (!currentUser) return null;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingBottom: insets.bottom + 34 + 40 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={20} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <View style={{ width: 38 }} />
      </View>

      <View style={styles.profileCard}>
        <LinearGradient
          colors={["rgba(255,107,53,0.1)", "rgba(124,58,237,0.05)"]}
          style={styles.profileCardGrad}
        >
          <AvatarCircle name={currentUser.name} size={80} fontSize={32} />
          <Text style={styles.profileName}>{currentUser.name}</Text>
          <Text style={styles.profileUsername}>@{currentUser.username}</Text>

          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statNum}>{groups.length}</Text>
              <Text style={styles.statLabel}>Groups</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statNum}>{totalSnaps}</Text>
              <Text style={styles.statLabel}>Snaps</Text>
            </View>
          </View>
        </LinearGradient>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notifications</Text>
        <View style={styles.settingCard}>
          <View style={styles.settingRow}>
            <Feather name="bell" size={18} color={Colors.primary} />
            <View style={styles.settingText}>
              <Text style={styles.settingLabel}>Hourly Reminders</Text>
              <Text style={styles.settingDesc}>Get reminded to snap each hour</Text>
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>iOS</Text>
            </View>
          </View>
          <View style={styles.separator} />
          <View style={styles.settingRow}>
            <Feather name="users" size={18} color={Colors.secondary} />
            <View style={styles.settingText}>
              <Text style={styles.settingLabel}>Friend Activity</Text>
              <Text style={styles.settingDesc}>When friends post a new snap</Text>
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>iOS</Text>
            </View>
          </View>
        </View>
        <Text style={styles.notifNote}>
          Full push notifications are available when you install the app on your device via Expo Go or the App Store.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>
        <View style={styles.settingCard}>
          <View style={styles.settingRow}>
            <Feather name="info" size={18} color={Colors.textSecondary} />
            <View style={styles.settingText}>
              <Text style={styles.settingLabel}>Version</Text>
            </View>
            <Text style={styles.settingValue}>1.0.0</Text>
          </View>
        </View>
      </View>

      <View style={[styles.section, { marginTop: 8 }]}>
        <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut} activeOpacity={0.8}>
          <Feather name="log-out" size={18} color={Colors.error} />
          <Text style={styles.signOutText}>Sign Out & Clear Data</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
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
  profileCard: {
    marginHorizontal: 16,
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginBottom: 20,
  },
  profileCardGrad: {
    padding: 24,
    alignItems: "center",
    gap: 6,
  },
  profileName: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: "700" as const,
    marginTop: 8,
  },
  profileUsername: {
    color: Colors.textSecondary,
    fontSize: 15,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
    gap: 0,
  },
  stat: { alignItems: "center", width: 90 },
  statNum: {
    color: Colors.text,
    fontSize: 26,
    fontWeight: "700" as const,
  },
  statLabel: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: Colors.surfaceBorder,
  },
  section: { marginHorizontal: 16, marginBottom: 16 },
  sectionTitle: {
    color: Colors.textMuted,
    fontSize: 12,
    fontWeight: "600" as const,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    marginBottom: 8,
  },
  settingCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    overflow: "hidden",
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
  },
  settingText: { flex: 1 },
  settingLabel: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: "500" as const,
  },
  settingDesc: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: 1,
  },
  settingValue: {
    color: Colors.textMuted,
    fontSize: 14,
  },
  separator: {
    height: 1,
    backgroundColor: Colors.surfaceBorder,
    marginLeft: 44,
  },
  badge: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  badgeText: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: "600" as const,
  },
  notifNote: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: 8,
    lineHeight: 18,
  },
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
