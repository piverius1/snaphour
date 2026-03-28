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

export interface Member {
  id: string;
  name: string;
  username: string;
}

export interface Group {
  id: string;
  name: string;
  code: string;
  members: Member[];
  createdBy: string;
  createdAt: string;
}

export interface HourSnap {
  id: string;
  groupId: string;
  userId: string;
  userName: string;
  imageData: string;
  caption?: string;
  hour: number;
  createdAt: string;
}

interface AppContextType {
  currentUser: User | null;
  groups: Group[];
  setCurrentUser: (user: User) => Promise<void>;
  createGroup: (name: string) => Promise<Group>;
  joinGroup: (code: string) => Promise<Group>;
  leaveGroup: (groupId: string) => void;
  refreshGroups: () => Promise<void>;
  getGroupSnaps: (groupId: string) => Promise<HourSnap[]>;
  postSnap: (groupId: string, imageData: string, caption?: string) => Promise<void>;
  hasSnappedThisHour: (groupId: string, snaps: HourSnap[]) => boolean;
  isLoading: boolean;
  apiBase: string;
}

const AppContext = createContext<AppContextType | null>(null);

const AVATAR_COLORS = [
  "#FF6B35", "#7C3AED", "#22C55E", "#F59E0B",
  "#EF4444", "#06B6D4", "#EC4899", "#84CC16",
];

export function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getApiBase(): string {
  const domain = process.env.EXPO_PUBLIC_DOMAIN;
  if (domain) return `https://${domain}/api`;
  return "/api";
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUserState] = useState<User | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const apiBase = getApiBase();

  useEffect(() => {
    loadUser();
  }, []);

  async function loadUser() {
    try {
      const userStr = await AsyncStorage.getItem("currentUser");
      if (userStr) {
        const user = JSON.parse(userStr);
        setCurrentUserState(user);
        await fetchGroups(user.id);
      }
    } catch (e) {
    } finally {
      setIsLoading(false);
    }
  }

  async function fetchGroups(userId: string) {
    try {
      const res = await fetch(`${apiBase}/groups/user/${userId}`);
      if (res.ok) {
        const data = await res.json();
        setGroups(data);
      }
    } catch (e) {}
  }

  const setCurrentUser = useCallback(async (user: User) => {
    setCurrentUserState(user);
    await AsyncStorage.setItem("currentUser", JSON.stringify(user));
    await fetchGroups(user.id);
  }, [apiBase]);

  const refreshGroups = useCallback(async () => {
    if (!currentUser) return;
    await fetchGroups(currentUser.id);
  }, [currentUser, apiBase]);

  const createGroup = useCallback(async (name: string): Promise<Group> => {
    if (!currentUser) throw new Error("Not logged in");
    const res = await fetch(`${apiBase}/groups`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        userId: currentUser.id,
        userName: currentUser.name,
        username: currentUser.username,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error ?? "Failed to create group");
    }
    const group: Group = await res.json();
    setGroups((prev) => [...prev, group]);
    return group;
  }, [currentUser, apiBase]);

  const joinGroup = useCallback(async (code: string): Promise<Group> => {
    if (!currentUser) throw new Error("Not logged in");
    const res = await fetch(`${apiBase}/groups/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: code.toUpperCase(),
        userId: currentUser.id,
        userName: currentUser.name,
        username: currentUser.username,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error ?? "Group not found. Check the code and try again.");
    }
    const group: Group = await res.json();
    setGroups((prev) => {
      const exists = prev.find((g) => g.id === group.id);
      if (exists) return prev.map((g) => (g.id === group.id ? group : g));
      return [...prev, group];
    });
    return group;
  }, [currentUser, apiBase]);

  const leaveGroup = useCallback((groupId: string) => {
    setGroups((prev) => prev.filter((g) => g.id !== groupId));
  }, []);

  const getGroupSnaps = useCallback(async (groupId: string): Promise<HourSnap[]> => {
    const res = await fetch(`${apiBase}/groups/${groupId}/snaps`);
    if (!res.ok) return [];
    return res.json();
  }, [apiBase]);

  const postSnap = useCallback(
    async (groupId: string, imageData: string, caption?: string) => {
      if (!currentUser) throw new Error("Not logged in");
      const now = new Date();
      const res = await fetch(`${apiBase}/groups/${groupId}/snaps`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: currentUser.id,
          userName: currentUser.name,
          imageData,
          caption: caption ?? null,
          hour: now.getHours(),
        }),
      });
      if (!res.ok) throw new Error("Failed to post snap");
    },
    [currentUser, apiBase]
  );

  const hasSnappedThisHour = useCallback(
    (groupId: string, snaps: HourSnap[]): boolean => {
      if (!currentUser) return false;
      const now = new Date();
      const currentHour = now.getHours();
      const today = now.toDateString();
      return snaps.some(
        (s) =>
          s.groupId === groupId &&
          s.userId === currentUser.id &&
          s.hour === currentHour &&
          new Date(s.createdAt).toDateString() === today
      );
    },
    [currentUser]
  );

  return (
    <AppContext.Provider
      value={{
        currentUser,
        groups,
        setCurrentUser,
        createGroup,
        joinGroup,
        leaveGroup,
        refreshGroups,
        getGroupSnaps,
        postSnap,
        hasSnappedThisHour,
        isLoading,
        apiBase,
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
