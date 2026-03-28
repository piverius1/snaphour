import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export interface User {
  id: string;
  name: string;
  avatar: string;
  username: string;
}

export interface Group {
  id: string;
  name: string;
  code: string;
  members: User[];
  createdBy: string;
  createdAt: string;
}

export interface HourSnap {
  id: string;
  userId: string;
  groupId: string;
  imageUri: string;
  caption?: string;
  timestamp: string;
  hour: number;
}

interface AppContextType {
  currentUser: User | null;
  groups: Group[];
  snaps: HourSnap[];
  setCurrentUser: (user: User) => void;
  createGroup: (name: string) => Group;
  joinGroup: (code: string) => Group | null;
  leaveGroup: (groupId: string) => void;
  addSnap: (
    groupId: string,
    imageUri: string,
    caption?: string
  ) => void;
  getGroupSnaps: (groupId: string) => HourSnap[];
  getHourlySnaps: (groupId: string) => HourSnap[];
  hasSnappedThisHour: (groupId: string) => boolean;
  isLoading: boolean;
}

const AppContext = createContext<AppContextType | null>(null);

const AVATAR_COLORS = [
  "#FF6B35",
  "#7C3AED",
  "#22C55E",
  "#F59E0B",
  "#EF4444",
  "#06B6D4",
  "#EC4899",
  "#84CC16",
];

function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function generateGroupCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUserState] = useState<User | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [snaps, setSnaps] = useState<HourSnap[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [userStr, groupsStr, snapsStr] = await Promise.all([
        AsyncStorage.getItem("currentUser"),
        AsyncStorage.getItem("groups"),
        AsyncStorage.getItem("snaps"),
      ]);
      if (userStr) setCurrentUserState(JSON.parse(userStr));
      if (groupsStr) setGroups(JSON.parse(groupsStr));
      if (snapsStr) setSnaps(JSON.parse(snapsStr));
    } catch (e) {
    } finally {
      setIsLoading(false);
    }
  }

  async function saveGroups(updated: Group[]) {
    setGroups(updated);
    await AsyncStorage.setItem("groups", JSON.stringify(updated));
  }

  async function saveSnaps(updated: HourSnap[]) {
    setSnaps(updated);
    await AsyncStorage.setItem("snaps", JSON.stringify(updated));
  }

  const setCurrentUser = useCallback(async (user: User) => {
    setCurrentUserState(user);
    await AsyncStorage.setItem("currentUser", JSON.stringify(user));
  }, []);

  const createGroup = useCallback(
    (name: string): Group => {
      const group: Group = {
        id: Crypto.randomUUID(),
        name,
        code: generateGroupCode(),
        members: currentUser ? [currentUser] : [],
        createdBy: currentUser?.id ?? "",
        createdAt: new Date().toISOString(),
      };
      const updated = [...groups, group];
      saveGroups(updated);
      return group;
    },
    [groups, currentUser]
  );

  const joinGroup = useCallback(
    (code: string): Group | null => {
      const group = groups.find(
        (g) => g.code.toUpperCase() === code.toUpperCase()
      );
      if (!group || !currentUser) return null;
      if (group.members.some((m) => m.id === currentUser.id)) return group;
      const updated = groups.map((g) =>
        g.id === group.id
          ? { ...g, members: [...g.members, currentUser] }
          : g
      );
      saveGroups(updated);
      return { ...group, members: [...group.members, currentUser] };
    },
    [groups, currentUser]
  );

  const leaveGroup = useCallback(
    (groupId: string) => {
      const updated = groups.filter((g) => g.id !== groupId);
      saveGroups(updated);
    },
    [groups]
  );

  const addSnap = useCallback(
    (groupId: string, imageUri: string, caption?: string) => {
      if (!currentUser) return;
      const now = new Date();
      const snap: HourSnap = {
        id: Crypto.randomUUID(),
        userId: currentUser.id,
        groupId,
        imageUri,
        caption,
        timestamp: now.toISOString(),
        hour: now.getHours(),
      };
      const updated = [...snaps, snap];
      saveSnaps(updated);
    },
    [snaps, currentUser]
  );

  const getGroupSnaps = useCallback(
    (groupId: string): HourSnap[] => {
      return snaps
        .filter((s) => s.groupId === groupId)
        .sort(
          (a, b) =>
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
    },
    [snaps]
  );

  const getHourlySnaps = useCallback(
    (groupId: string): HourSnap[] => {
      const now = new Date();
      const today = now.toDateString();
      return snaps.filter(
        (s) =>
          s.groupId === groupId &&
          new Date(s.timestamp).toDateString() === today
      );
    },
    [snaps]
  );

  const hasSnappedThisHour = useCallback(
    (groupId: string): boolean => {
      if (!currentUser) return false;
      const now = new Date();
      const currentHour = now.getHours();
      const today = now.toDateString();
      return snaps.some(
        (s) =>
          s.groupId === groupId &&
          s.userId === currentUser.id &&
          s.hour === currentHour &&
          new Date(s.timestamp).toDateString() === today
      );
    },
    [snaps, currentUser]
  );

  return (
    <AppContext.Provider
      value={{
        currentUser,
        groups,
        snaps,
        setCurrentUser,
        createGroup,
        joinGroup,
        leaveGroup,
        addSnap,
        getGroupSnaps,
        getHourlySnaps,
        hasSnappedThisHour,
        isLoading,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}

export { getAvatarColor };
