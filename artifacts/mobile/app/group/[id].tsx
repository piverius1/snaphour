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
import { HourSnap, useApp } from "@/context/AppContext";
import { db } from "@/lib/firebase";

function normalizeTimestamp(val: any): string {
  if (!val) return new Date().toISOString();
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === "string") return val;
  return new Date().toISOString();
}

export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { groups, leaveGroup, refreshGroups, hasSnappedThisHour } = useApp();

  const [snaps, setSnaps] = useState<HourSnap[]>([]);
  const [loadingSnaps, setLoadingSnaps] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedHour, setSelectedHour] = useState<number | null>(null);

  const group = groups.find((g) => g.id === id);
  const currentHour = new Date().getHours();

  // Real-time snaps listener
  useEffect(() => {
    if (!id) return;
    const snapsRef = collection(db, "groups", id, "snaps");
    const q = query(snapsRef, orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snapshot) => {
      const docs: HourSnap[] = snapshot.docs.map((d) => ({
        id: d.id,
        groupId: id,
        userId: d.data().userId,
        userName: d.data().userName,
        imageData: d.data().imageData,
        caption: d.data().caption ?? undefined,
        hour: d.data().hour,
        createdAt: normalizeTimestamp(d.data().createdAt),
      }));
      setSnaps(docs);
      setLoadingSnaps(false);
    });
    return unsub;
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

  function renderSnap({ item }: { item: HourSnap }) {
    return <SnapCard snap={item} />;
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.groupName} numberOfLines={1}>{group.name}</Text>
          <Text style={styles.memberCount}>
            {group.members.length} member{group.members.length !== 1 ? "s" : ""}
          </Text>
        </View>
        <TouchableOpacity onPress={handleLeave} style={styles.leaveBtn}>
          <Feather name="log-out" size={18} color={Colors.textMuted} />
        </TouchableOpacity>
      </View>

      <View style={styles.codeRow}>
        <Text style={styles.codeLabel}>Invite code:</Text>
        <View style={styles.codeBadge}>
          <Text style={styles.codeText}>{group.code}</Text>
        </View>
        <View style={styles.membersRow}>
          {group.members.slice(0, 5).map((m, idx) => (
            <View
              key={m.id}
              style={[styles.memberAvatar, { marginLeft: idx > 0 ? -8 : 0 }]}
            >
              <AvatarCircle name={m.name} size={28} fontSize={11} />
            </View>
          ))}
          {group.members.length > 5 && (
            <View style={[styles.memberAvatar, styles.moreMembers, { marginLeft: -8 }]}>
              <Text style={styles.moreMembersText}>+{group.members.length - 5}</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.timelineWrap}>
        <Text style={styles.sectionTitle}>Today's Hours</Text>
        <HourTimeline
          snaps={todaySnaps}
          members={group.members}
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
              {selectedHour === 0 ? "12 AM" : selectedHour < 12 ? `${selectedHour} AM` : selectedHour === 12 ? "12 PM" : `${selectedHour - 12} PM`} — tap to clear
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={displayedSnaps}
        keyExtractor={(item) => item.id}
        renderItem={renderSnap}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 100 }]}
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

      <View style={[styles.fab, { bottom: insets.bottom + 24 }]}>
        <TouchableOpacity onPress={handleSnap} activeOpacity={0.85} style={styles.fabTouchable}>
          <LinearGradient
            colors={snapped ? [Colors.surfaceElevated, Colors.surfaceElevated] : [Colors.gradientStart, Colors.gradientEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.fabInner}
          >
            <Feather name="camera" size={22} color={snapped ? Colors.textMuted : Colors.white} />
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
  notFound: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: Colors.background },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 8 },
  backBtn: { width: 38, height: 38, borderRadius: 12, backgroundColor: Colors.surface, alignItems: "center", justifyContent: "center" },
  headerCenter: { flex: 1, alignItems: "center", paddingHorizontal: 8 },
  groupName: { color: Colors.text, fontSize: 18, fontWeight: "700" as const },
  memberCount: { color: Colors.textMuted, fontSize: 12 },
  leaveBtn: { width: 38, height: 38, borderRadius: 12, backgroundColor: Colors.surface, alignItems: "center", justifyContent: "center" },
  codeRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  codeLabel: { color: Colors.textMuted, fontSize: 13 },
  codeBadge: { backgroundColor: Colors.surfaceElevated, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: Colors.surfaceBorder },
  codeText: { color: Colors.primary, fontSize: 13, fontWeight: "700" as const, letterSpacing: 2 },
  membersRow: { flexDirection: "row", marginLeft: "auto" },
  memberAvatar: {},
  moreMembers: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.surfaceBorder, alignItems: "center", justifyContent: "center" },
  moreMembersText: { color: Colors.textMuted, fontSize: 9, fontWeight: "700" as const },
  timelineWrap: { backgroundColor: Colors.surface, marginHorizontal: 16, borderRadius: 16, marginBottom: 16, paddingVertical: 12, borderWidth: 1, borderColor: Colors.surfaceBorder },
  sectionTitle: { color: Colors.textSecondary, fontSize: 12, fontWeight: "600" as const, letterSpacing: 0.5, textTransform: "uppercase", paddingHorizontal: 16, marginBottom: 8 },
  clearFilter: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 16, marginTop: 4 },
  clearFilterText: { color: Colors.textMuted, fontSize: 11 },
  list: { paddingHorizontal: 16, paddingTop: 4 },
  empty: { alignItems: "center", paddingVertical: 60, gap: 10 },
  emptyTitle: { color: Colors.text, fontSize: 18, fontWeight: "600" as const },
  emptyText: { color: Colors.textMuted, fontSize: 14, textAlign: "center", paddingHorizontal: 32 },
  fab: { position: "absolute", left: 16, right: 16 },
  fabTouchable: {},
  fabInner: { flexDirection: "row", alignItems: "center", justifyContent: "center", height: 56, borderRadius: 16, gap: 10 },
  fabText: { color: Colors.white, fontSize: 16, fontWeight: "700" as const },
  fabTextDim: { color: Colors.textMuted },
});
