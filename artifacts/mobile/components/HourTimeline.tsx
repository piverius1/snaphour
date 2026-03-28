import { Feather } from "@expo/vector-icons";
import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Colors } from "@/constants/colors";
import { HourSnap, User } from "@/context/AppContext";
import { AvatarCircle } from "./AvatarCircle";

interface HourTimelineProps {
  snaps: HourSnap[];
  members: User[];
  currentHour: number;
  onHourPress?: (hour: number) => void;
}

function formatHourLabel(hour: number): string {
  if (hour === 0) return "12a";
  if (hour === 12) return "12p";
  if (hour < 12) return `${hour}a`;
  return `${hour - 12}p`;
}

export function HourTimeline({
  snaps,
  members,
  currentHour,
  onHourPress,
}: HourTimelineProps) {
  const hours = Array.from({ length: 24 }, (_, i) => i);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {hours.map((hour) => {
        const hourSnaps = snaps.filter((s) => s.hour === hour);
        const isCurrent = hour === currentHour;
        const isPast = hour < currentHour;
        const isFuture = hour > currentHour;

        return (
          <TouchableOpacity
            key={hour}
            style={styles.hourItem}
            onPress={() => onHourPress?.(hour)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.hourLabel,
                isCurrent && styles.hourLabelCurrent,
                isFuture && styles.hourLabelFuture,
              ]}
            >
              {formatHourLabel(hour)}
            </Text>
            <View
              style={[
                styles.dot,
                isCurrent && styles.dotCurrent,
                hourSnaps.length > 0 && styles.dotActive,
                isFuture && styles.dotFuture,
              ]}
            >
              {hourSnaps.length > 0 ? (
                <Feather
                  name="image"
                  size={10}
                  color={isCurrent ? "#fff" : Colors.primary}
                />
              ) : isCurrent ? (
                <View style={styles.dotInner} />
              ) : null}
            </View>
            <View style={styles.avatarsRow}>
              {hourSnaps.slice(0, 3).map((snap) => {
                const user = members.find((m) => m.id === snap.userId);
                if (!user) return null;
                return (
                  <View key={snap.id} style={styles.miniAvatar}>
                    <AvatarCircle name={user.name} size={18} fontSize={7} />
                  </View>
                );
              })}
              {hourSnaps.length > 3 && (
                <View style={styles.moreCount}>
                  <Text style={styles.moreText}>+{hourSnaps.length - 3}</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: "flex-start",
    gap: 0,
  },
  hourItem: {
    alignItems: "center",
    width: 44,
    gap: 4,
  },
  hourLabel: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: "500" as const,
  },
  hourLabelCurrent: {
    color: Colors.primary,
    fontWeight: "700" as const,
  },
  hourLabelFuture: {
    color: Colors.surfaceBorder,
  },
  dot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1.5,
    borderColor: Colors.surfaceBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  dotCurrent: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  dotActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.surface,
  },
  dotFuture: {
    opacity: 0.3,
  },
  dotInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#fff",
  },
  avatarsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 1,
    minHeight: 20,
  },
  miniAvatar: {},
  moreCount: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.surfaceBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  moreText: {
    color: Colors.textMuted,
    fontSize: 7,
    fontWeight: "700" as const,
  },
});
