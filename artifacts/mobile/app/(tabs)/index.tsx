import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useCallback } from "react";
import {
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "@/constants/colors";
import { Group, useApp } from "@/context/AppContext";
import { AvatarCircle } from "@/components/AvatarCircle";

function GroupCard({ group }: { group: Group }) {
  return (
    <TouchableOpacity
      style={styles.groupCard}
      onPress={() => router.push(`/group/${group.id}`)}
      activeOpacity={0.75}
    >
      <View style={styles.groupCardTop}>
        <View style={styles.groupIcon}>
          <LinearGradient
            colors={[Colors.gradientStart, Colors.gradientEnd]}
            style={styles.groupIconGrad}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.groupIconText}>
              {group.name.charAt(0).toUpperCase()}
            </Text>
          </LinearGradient>
        </View>
        <View style={styles.groupInfo}>
          <Text style={styles.groupName}>{group.name}</Text>
          <Text style={styles.groupMeta}>
            {group.members.length} member{group.members.length !== 1 ? "s" : ""}
          </Text>
        </View>
        <View style={styles.groupRight}>
          <View style={styles.codeChip}>
            <Text style={styles.codeChipText}>{group.code}</Text>
          </View>
          <Feather name="chevron-right" size={16} color={Colors.textMuted} />
        </View>
      </View>

      <View style={styles.membersRow}>
        {group.members.slice(0, 6).map((m, idx) => (
          <View key={m.id} style={{ marginLeft: idx > 0 ? -6 : 0 }}>
            <AvatarCircle name={m.name} size={26} fontSize={10} />
          </View>
        ))}
        {group.members.length > 6 && (
          <View style={[styles.moreMembers, { marginLeft: -6 }]}>
            <Text style={styles.moreMembersText}>+{group.members.length - 6}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

export default function HomeTab() {
  const insets = useSafeAreaInsets();
  const { currentUser, groups, refreshGroups, isLoading } = useApp();
  const [refreshing, setRefreshing] = React.useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshGroups();
    setRefreshing(false);
  }, [refreshGroups]);

  function handleNewGroup() {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    router.push("/new-group");
  }

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: topPad + 8 }]}>
        <View>
          <Text style={styles.greeting}>
            Hey, {currentUser?.name?.split(" ")[0] ?? "there"} 👋
          </Text>
          <Text style={styles.subgreeting}>What are your friends up to?</Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push("/profile")}
          activeOpacity={0.8}
        >
          {currentUser && (
            <AvatarCircle name={currentUser.name} size={42} fontSize={17} />
          )}
        </TouchableOpacity>
      </View>

      <FlatList
        data={groups}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <GroupCard group={item} />}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + 34 + 80 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.primary}
          />
        }
        ListHeaderComponent={
          groups.length > 0 ? (
            <Text style={styles.sectionTitle}>Your Groups</Text>
          ) : null
        }
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.empty}>
              <View style={styles.emptyIconWrap}>
                <LinearGradient
                  colors={[Colors.gradientStart, Colors.gradientEnd]}
                  style={styles.emptyIconGrad}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Feather name="users" size={32} color={Colors.white} />
                </LinearGradient>
              </View>
              <Text style={styles.emptyTitle}>No groups yet</Text>
              <Text style={styles.emptyText}>
                Create a private group or enter a friend's invite code to start
                sharing hourly snaps.
              </Text>
              <TouchableOpacity
                onPress={handleNewGroup}
                style={styles.emptyButton}
              >
                <LinearGradient
                  colors={[Colors.gradientStart, Colors.gradientEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.emptyButtonGrad}
                >
                  <Text style={styles.emptyButtonText}>
                    Create or Join a Group
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          ) : null
        }
      />

      <View style={[styles.addBtn, { bottom: insets.bottom + 34 }]}>
        <TouchableOpacity onPress={handleNewGroup} activeOpacity={0.85}>
          <LinearGradient
            colors={[Colors.gradientStart, Colors.gradientEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.addBtnInner}
          >
            <Feather name="plus" size={22} color={Colors.white} />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  greeting: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: "700" as const,
  },
  subgreeting: { color: Colors.textSecondary, fontSize: 13, marginTop: 2 },
  list: { paddingHorizontal: 16, paddingTop: 4 },
  sectionTitle: {
    color: Colors.textMuted,
    fontSize: 12,
    fontWeight: "600" as const,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    marginBottom: 8,
  },
  groupCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    gap: 12,
  },
  groupCardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  groupIcon: {
    shadowColor: Colors.primary,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  groupIconGrad: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  groupIconText: {
    color: Colors.white,
    fontSize: 20,
    fontWeight: "700" as const,
  },
  groupInfo: { flex: 1 },
  groupName: { color: Colors.text, fontSize: 16, fontWeight: "600" as const },
  groupMeta: { color: Colors.textMuted, fontSize: 12, marginTop: 2 },
  groupRight: { alignItems: "flex-end", gap: 6 },
  codeChip: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  codeChipText: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: "700" as const,
    letterSpacing: 1.5,
  },
  membersRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceBorder,
  },
  moreMembers: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.surfaceBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  moreMembersText: {
    color: Colors.textMuted,
    fontSize: 9,
    fontWeight: "700" as const,
  },
  empty: {
    alignItems: "center",
    paddingTop: 60,
    gap: 12,
    paddingHorizontal: 16,
  },
  emptyIconWrap: {
    shadowColor: Colors.primary,
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
    marginBottom: 4,
  },
  emptyIconGrad: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: "700" as const,
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: 14,
    textAlign: "center",
    lineHeight: 21,
  },
  emptyButton: { marginTop: 8, width: "100%" },
  emptyButtonGrad: {
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyButtonText: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: "700" as const,
  },
  addBtn: { position: "absolute", right: 20 },
  addBtnInner: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
});
