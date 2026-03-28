import { Feather } from "@expo/vector-icons";
import React from "react";
import {
  Dimensions,
  Image,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Colors } from "@/constants/colors";
import { HourSnap, User } from "@/context/AppContext";
import { AvatarCircle } from "./AvatarCircle";

const { width } = Dimensions.get("window");
const CARD_WIDTH = width - 32;

interface SnapCardProps {
  snap: HourSnap;
  user?: User;
}

function formatTime(timestamp: string): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatHour(hour: number): string {
  if (hour === 0) return "12 AM";
  if (hour === 12) return "12 PM";
  if (hour < 12) return `${hour} AM`;
  return `${hour - 12} PM`;
}

function timeAgo(timestamp: string): string {
  const now = Date.now();
  const then = new Date(timestamp).getTime();
  const diff = Math.floor((now - then) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return formatTime(timestamp);
}

export function SnapCard({ snap, user }: SnapCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.userInfo}>
          {user ? (
            <AvatarCircle name={user.name} size={36} fontSize={14} />
          ) : (
            <View style={[styles.avatarPlaceholder]} />
          )}
          <View style={styles.nameCol}>
            <Text style={styles.userName}>{user?.name ?? "Unknown"}</Text>
            <Text style={styles.timeText}>{timeAgo(snap.timestamp)}</Text>
          </View>
        </View>
        <View style={styles.hourBadge}>
          <Feather name="clock" size={11} color={Colors.primary} />
          <Text style={styles.hourText}>{formatHour(snap.hour)}</Text>
        </View>
      </View>

      <Image
        source={{ uri: snap.imageUri }}
        style={styles.image}
        resizeMode="cover"
      />

      {snap.caption ? (
        <View style={styles.captionRow}>
          <Text style={styles.caption}>{snap.caption}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    backgroundColor: Colors.surface,
    borderRadius: 20,
    overflow: "hidden",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  userInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  avatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surfaceBorder,
  },
  nameCol: {
    gap: 2,
  },
  userName: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: "600" as const,
  },
  timeText: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  hourBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  hourText: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: "600" as const,
  },
  image: {
    width: CARD_WIDTH,
    height: CARD_WIDTH * 1.1,
    backgroundColor: Colors.surfaceBorder,
  },
  captionRow: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  caption: {
    color: Colors.text,
    fontSize: 14,
    lineHeight: 20,
  },
});
