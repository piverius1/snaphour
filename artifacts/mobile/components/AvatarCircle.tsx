import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { getAvatarColor } from "@/context/AppContext";

interface AvatarCircleProps {
  name: string;
  size?: number;
  fontSize?: number;
}

export function AvatarCircle({ name, size = 40, fontSize = 16 }: AvatarCircleProps) {
  const color = getAvatarColor(name);
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <View
      style={[
        styles.container,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: color },
      ]}
    >
      <Text style={[styles.text, { fontSize }]}>{initials}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    color: "#fff",
    fontWeight: "700" as const,
  },
});
