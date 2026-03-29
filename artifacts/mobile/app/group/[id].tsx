import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import {
  Timestamp,
  collection,
  onSnapshot,
  orderBy,
  query,
} from "firebase/firestore";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AvatarCircle } from "@/components/AvatarCircle";
import { HourTimeline } from "@/components/HourTimeline";
import { SnapCard } from "@/components/SnapCard";
import { Colors } from "@/constants/colors";
import { HourSnap, Member, useApp } from "@/context/AppContext";
import { auth, db } from "@/lib/firebase";

function normalizeTimestamp(val: any): string {
  if (!val) return new Date().toISOString();
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === "string") return val;
  return new Date().toISOString();
}

function formatHourLabel(hour: number): string {
  if (hour === 0) return "12 AM";
  if (hour === 12) return "12 PM";
  if (hour < 12) return `${hour} AM`;
  return `${hour - 12} PM`;
}

export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { groups, leaveGroup, refreshGroups, hasSnappedThisHour } = useApp();

  const [snaps, setSnaps] = useState<HourSnap[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loadingSnaps, setLoadingSnaps] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedHour, setSelectedHour] = useState<number | null>(null);

  const group = groups.find((g) => g.id === id);
  const currentHour = new Date().getHours();
  const currentUid = auth.currentUser?.uid;

  // ── Real-time snaps listener ─────────────────────────────────────────────
  useEffect(() => {
    if (!id) return;
    const q = query(
      collection(db, "groups", id, "snaps"),
      orderBy("createdAt", "desc")
    );
    return onSnapshot(q, (snap) => {
      setSnaps(
        snap.docs.map((d) => ({
          id: d.id,
          groupId: id,
          userId: d.data().userId,
          userName: d.data().userName,
          imageData: d.data().imageData,
          caption: d.data().caption ?? undefined,
          hour: d.data().hour,
          createdAt: normalizeTimestamp(d.data().createdAt),
        }))
      );
      setLoadingSnaps(false);
    });
  }, [id]);

  // ── Real-time members listener ───────────────────────────────────────────
  useEffect(() => {
    if (!id) return;
    return onSnapshot(collection(db, "groups", id, "members"), (snap) => {
      setMembers(
        snap.docs.map((d) => ({
          id: d.id,
          name: d.data().name ?? "Unknown",
          username: d.data().username ?? "",
        }))
      );
    });
  }, [id]);

  useEffect(() => {
    refreshGroups();
  }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshGroups();
    setRefreshing(false);
  }, [refreshGroups]);

  if (!group) {
    return (
      <View style={styles.notFound}>
        <ActivityIndicator color={Colors.primary} />
      </View>
    );
  }

  const snapped = hasSnappedThisHour(id, snaps);
  const todaySnaps = snaps.filter(
    (s) => new Date(s.createdAt).toDateString() === new Date().toDateString()
  );
  const displayedSnaps =
    selectedHour !== null
      ? snaps.filter((s) => s.hour === selectedHour)
      : [...snaps].sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );

  // Use live members from Firestore; fall back to context while loading
  const liveMembers = members.length > 0 ? members : group.members;

  function handleLeave() {
    Alert.alert("Leave Group", `Leave "${group!.name}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Leave",
        style: "destructive",
        onPress: () => {
          leaveGroup(id);
          router.replace("/(tabs)/");
        },
      },
    ]);
  }

  function handleSnap() {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    router.push(`/camera?groupId=${id}`);
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const ListHeader = (
    <View>
      {/* ── Header ────────────────────────────────────────────────────── */}
      <View style={[styles.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.groupName} numberOfLines={1}>
            {group.name}
          </Text>
          <Text style={styles.memberCount}>
            {liveMembers.length} member{liveMembers.length !== 1 ? "s" : ""}
          </Text>
        </View>
        <TouchableOpacity onPress={handleLeave} style={styles.leaveBtn}>
          <Feather name="log-out" size={18} color={Colors.textMuted} />
        </TouchableOpacity>
      </View>

      {/* ── Invite code ───────────────────────────────────────────────── */}
      <View style={styles.codeRow}>
        <Feather name="link" size={13} color={Colors.textMuted} />
        <Text style={styles.codeLabel}>Invite code</Text>
        <View style={styles.codeBadge}>
          <Text style={styles.codeText}>{group.code}</Text>
        </View>
      </View>

      {/* ── Members section ───────────────────────────────────────────── */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Feather name="users" size={13} color={Colors.textSecondary} />
          <Text style={styles.cardTitle}>Members</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>{liveMembers.length}</Text>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.memberScroll}
        >
          {liveMembers.map((m) => {
            const isMe = m.id === currentUid;
            return (
              <View key={m.id} style={styles.memberCard}>
                <View style={styles.memberAvatarWrap}>
                  <AvatarCircle name={m.name} size={48} fontSize={18} />
                  {isMe && (
                    <View style={styles.meBadge}>
                      <Text style={styles.meBadgeText}>You</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.memberName} numberOfLines={1}>
                  {m.name}
                </Text>
                <Text style={styles.memberUsername} numberOfLines={1}>
                  @{m.username}
                </Text>
              </View>
            );
          })}
        </ScrollView>
      </View>

      {/* ── Hour timeline ─────────────────────────────────────────────── */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Feather name="clock" size={13} color={Colors.textSecondary} />
          <Text style={styles.cardTitle}>Today's Hours</Text>
        </View>
        <HourTimeline
          snaps={todaySnaps}
          members={liveMembers}
          currentHour={currentHour}
          onHourPress={(h) => setSelectedHour(selectedHour === h ? null : h)}
        />
        {selectedHour !== null && (
          <TouchableOpacity
            onPress={() => setSelectedHour(null)}
            style={styles.clearFilter}
          >
            <Feather name="x" size={12} color={Colors.textMuted} />
            <Text style={styles.clearFilterText}>
              {formatHourLabel(selectedHour)} — tap to clear
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ── Snaps heading ─────────────────────────────────────────────── */}
      <View style={styles.snapsHeader}>
        <Feather name="image" size={13} color={Colors.textSecondary} />
        <Text style={styles.cardTitle}>
          {selectedHour !== null
            ? `Snaps at ${formatHourLabel(selectedHour)}`
            : "All Snaps"}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.screen}>
      <FlatList
        data={displayedSnaps}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <SnapCard snap={item} />}
        ListHeaderComponent={ListHeader}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + 100 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.primary}
          />
        }
        ListEmptyComponent={
          loadingSnaps ? (
            <View style={styles.empty}>
              <ActivityIndicator color={Colors.primary} />
            </View>
          ) : (
            <View style={styles.empty}>
              <Feather name="image" size={40} color={Colors.textMuted} />
              <Text style={styles.emptyTitle}>No snaps yet</Text>
              <Text style={styles.emptyText}>
                {selectedHour !== null
                  ? "No snaps for this hour"
                  : "Be the first to share what you're up to!"}
              </Text>
            </View>
          )
        }
      />

      {/* ── Snap FAB ──────────────────────────────────────────────────── */}
      <View style={[styles.fab, { bottom: insets.bottom + 24 }]}>
        <TouchableOpacity
          onPress={handleSnap}
          activeOpacity={0.85}
          style={styles.fabTouchable}
        >
          <LinearGradient
            colors={
              snapped
                ? [Colors.surfaceElevated, Colors.surfaceElevated]
                : [Colors.gradientStart, Colors.gradientEnd]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.fabInner}
          >
            <Feather
              name="camera"
              size={22}
              color={snapped ? Colors.textMuted : Colors.white}
            />
            <Text style={[styles.fabText, snapped && styles.fabTextDim]}>
              {snapped ? "Snapped this hour" : "Snap Now"}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  notFound: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.background,
  },

  // Header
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
  headerCenter: { flex: 1, alignItems: "center", paddingHorizontal: 8 },
  groupName: { color: Colors.text, fontSize: 18, fontWeight: "700" as const },
  memberCount: { color: Colors.textMuted, fontSize: 12 },
  leaveBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },

  // Invite code row
  codeRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 6,
  },
  codeLabel: { color: Colors.textMuted, fontSize: 13 },
  codeBadge: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  codeText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: "700" as const,
    letterSpacing: 2,
  },

  // Generic card
  card: {
    backgroundColor: Colors.surface,
    marginHorizontal: 16,
    borderRadius: 16,
    marginBottom: 12,
    paddingTop: 12,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    overflow: "hidden",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  cardTitle: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: "600" as const,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    flex: 1,
  },
  countBadge: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  countBadgeText: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: "600" as const,
  },

  // Members scroll
  memberScroll: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    gap: 10,
  },
  memberCard: {
    alignItems: "center",
    width: 70,
    gap: 4,
  },
  memberAvatarWrap: { position: "relative" },
  meBadge: {
    position: "absolute",
    bottom: -3,
    right: -4,
    backgroundColor: Colors.primary,
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  meBadgeText: {
    color: Colors.white,
    fontSize: 8,
    fontWeight: "700" as const,
  },
  memberName: {
    color: Colors.text,
    fontSize: 11,
    fontWeight: "600" as const,
    textAlign: "center",
    marginTop: 2,
  },
  memberUsername: {
    color: Colors.textMuted,
    fontSize: 10,
    textAlign: "center",
  },

  // Timeline card
  clearFilter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 14,
    paddingBottom: 10,
  },
  clearFilterText: { color: Colors.textMuted, fontSize: 11 },

  // Snaps section
  snapsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    marginBottom: 8,
    marginTop: 4,
  },

  // Feed list
  list: { paddingHorizontal: 16, paddingTop: 4 },
  empty: { alignItems: "center", paddingVertical: 60, gap: 10 },
  emptyTitle: { color: Colors.text, fontSize: 18, fontWeight: "600" as const },
  emptyText: {
    color: Colors.textMuted,
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 32,
  },

  // FAB
  fab: { position: "absolute", left: 16, right: 16 },
  fabTouchable: {},
  fabInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 56,
    borderRadius: 16,
    gap: 10,
  },
  fabText: { color: Colors.white, fontSize: 16, fontWeight: "700" as const },
  fabTextDim: { color: Colors.textMuted },
});
