import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  User as FirebaseUser,
  onAuthStateChanged,
  signInAnonymously,
} from "firebase/auth";
import {
  Timestamp,
  addDoc,
  collection,
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { auth, db } from "@/lib/firebase";

// ─── Avatar color helper (exported for AvatarCircle) ──────────────────────────
const AVATAR_COLORS = [
  "#FF6B35", "#7C3AED", "#22C55E", "#F59E0B",
  "#EF4444", "#06B6D4", "#EC4899", "#84CC16",
];

export function getAvatarColor(name: string): string {
  if (!name) return AVATAR_COLORS[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

// ─── Types ─────────────────────────────────────────────────────────────────────
export interface User {
  id: string;
  name: string;
  username: string;
  avatar: string;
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
  hasProfile: boolean;
  setCurrentUser: (name: string, username: string) => Promise<void>;
  updateProfile: (name: string) => Promise<void>;
  createGroup: (name: string) => Promise<Group>;
  joinGroup: (code: string) => Promise<Group>;
  leaveGroup: (groupId: string) => void;
  refreshGroups: () => Promise<void>;
  postSnap: (groupId: string, imageData: string, caption?: string) => Promise<void>;
  hasSnappedThisHour: (groupId: string, snaps: HourSnap[]) => boolean;
  isLoading: boolean;
}

const AppContext = createContext<AppContextType | null>(null);

// ─── Helpers ───────────────────────────────────────────────────────────────────
function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function normalizeTimestamp(val: any): string {
  if (!val) return new Date().toISOString();
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === "string") return val;
  return new Date().toISOString();
}

async function fetchGroupWithMembers(groupId: string): Promise<Group | null> {
  try {
    const groupSnap = await getDoc(doc(db, "groups", groupId));
    if (!groupSnap.exists()) return null;

    const membersSnap = await getDocs(
      collection(db, "groups", groupId, "members")
    );
    const members: Member[] = membersSnap.docs.map((d) => ({
      id: d.id,
      name: d.data().name,
      username: d.data().username,
    }));

    const data = groupSnap.data();
    return {
      id: groupId,
      name: data.name,
      code: data.code,
      createdBy: data.createdBy,
      createdAt: normalizeTimestamp(data.createdAt),
      members,
    };
  } catch {
    return null;
  }
}

// ─── Provider ──────────────────────────────────────────────────────────────────
export function AppProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUserState] = useState<User | null>(null);
  const [hasProfile, setHasProfile] = useState(false);
  const [groups, setGroups] = useState<Group[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Firebase anonymous auth — runs once on mount
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        await loadUserProfile(fbUser.uid);
      } else {
        try {
          await signInAnonymously(auth);
        } catch (e) {
          console.error("Anonymous sign-in failed:", e);
          setIsLoading(false);
        }
      }
    });
    return unsubscribe;
  }, []);

  async function loadUserProfile(uid: string) {
    try {
      // Fast path: use cached profile if UID matches
      const cached = await AsyncStorage.getItem("userProfile");
      if (cached) {
        const profile = JSON.parse(cached) as User;
        if (profile.id === uid) {
          setCurrentUserState(profile);
          setHasProfile(true);
          setIsLoading(false);
          fetchUserGroups(uid);
          return;
        }
      }
      // Slow path: load from Firestore
      const userSnap = await getDoc(doc(db, "users", uid));
      if (userSnap.exists()) {
        const data = userSnap.data();
        const profile: User = { id: uid, name: data.name, username: data.username, avatar: "" };
        setCurrentUserState(profile);
        setHasProfile(true);
        await AsyncStorage.setItem("userProfile", JSON.stringify(profile));
        fetchUserGroups(uid);
      } else {
        setHasProfile(false);
      }
    } catch (e) {
      console.error("Error loading user profile:", e);
      setHasProfile(false);
    } finally {
      setIsLoading(false);
    }
  }

  async function fetchUserGroups(uid: string) {
    try {
      // Query the members collection group to find all groups this user belongs to
      const q = query(
        collectionGroup(db, "members"),
        where("userId", "==", uid)
      );
      const snap = await getDocs(q);
      const groupIds = [
        ...new Set(snap.docs.map((d) => d.ref.parent.parent!.id)),
      ];
      const results = await Promise.all(
        groupIds.map((gid) => fetchGroupWithMembers(gid))
      );
      setGroups(results.filter(Boolean) as Group[]);
    } catch (e: any) {
      // If the collectionGroup index isn't deployed yet, Firestore returns a link
      // to create it. Log a helpful message so the developer can act on it.
      if (e?.message?.includes("index") || e?.code === "failed-precondition") {
        console.warn(
          "[HourSnap] Firestore collectionGroup index missing.\n" +
            "Create it at: Firebase Console → Firestore → Indexes → Add composite index:\n" +
            "  Collection ID: members | Field: userId (Ascending) | Scope: Collection group"
        );
      } else {
        console.error("Error fetching user groups:", e);
      }
    }
  }

  const setCurrentUser = useCallback(async (name: string, username: string) => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error("Not authenticated — please try again.");
    const profile: User = { id: uid, name, username, avatar: "" };
    // Persist to Firestore
    await setDoc(doc(db, "users", uid), {
      name,
      username,
      createdAt: serverTimestamp(),
    });
    // Cache locally for fast startup
    await AsyncStorage.setItem("userProfile", JSON.stringify(profile));
    setCurrentUserState(profile);
    setHasProfile(true);
    await fetchUserGroups(uid);
  }, []);

  const updateProfile = useCallback(async (name: string) => {
    const uid = auth.currentUser?.uid;
    if (!uid || !currentUser) throw new Error("Not authenticated");
    const trimmed = name.trim();
    if (!trimmed) throw new Error("Name cannot be empty.");
    // Update Firestore user document
    await setDoc(doc(db, "users", uid), { name: trimmed, username: currentUser.username }, { merge: true });
    // Update local cache
    const updated: User = { ...currentUser, name: trimmed };
    await AsyncStorage.setItem("userProfile", JSON.stringify(updated));
    setCurrentUserState(updated);
  }, [currentUser]);

  const refreshGroups = useCallback(async () => {
    const uid = auth.currentUser?.uid;
    if (uid) await fetchUserGroups(uid);
  }, []);

  const createGroup = useCallback(
    async (name: string): Promise<Group> => {
      const uid = auth.currentUser?.uid;
      if (!uid || !currentUser) throw new Error("Not authenticated");

      // Generate a unique 6-char code
      let code = generateCode();
      let codeCheck = await getDocs(
        query(collection(db, "groups"), where("code", "==", code))
      );
      while (!codeCheck.empty) {
        code = generateCode();
        codeCheck = await getDocs(
          query(collection(db, "groups"), where("code", "==", code))
        );
      }

      // Create the group document
      const groupRef = doc(collection(db, "groups"));
      await setDoc(groupRef, {
        name,
        code,
        createdBy: uid,
        createdAt: serverTimestamp(),
      });

      // Add creator as a member
      await setDoc(doc(db, "groups", groupRef.id, "members", uid), {
        userId: uid,
        name: currentUser.name,
        username: currentUser.username,
        joinedAt: serverTimestamp(),
      });

      const group: Group = {
        id: groupRef.id,
        name,
        code,
        createdBy: uid,
        createdAt: new Date().toISOString(),
        members: [{ id: uid, name: currentUser.name, username: currentUser.username }],
      };

      setGroups((prev) => [...prev, group]);
      return group;
    },
    [currentUser]
  );

  const joinGroup = useCallback(
    async (code: string): Promise<Group> => {
      const uid = auth.currentUser?.uid;
      if (!uid || !currentUser) throw new Error("Not authenticated");

      const q = query(
        collection(db, "groups"),
        where("code", "==", code.toUpperCase().trim())
      );
      const snap = await getDocs(q);
      if (snap.empty) {
        throw new Error("Group not found. Check the code and try again.");
      }

      const groupId = snap.docs[0].id;

      // Upsert membership (safe to call multiple times)
      await setDoc(doc(db, "groups", groupId, "members", uid), {
        userId: uid,
        name: currentUser.name,
        username: currentUser.username,
        joinedAt: serverTimestamp(),
      });

      const group = await fetchGroupWithMembers(groupId);
      if (!group) throw new Error("Failed to load group after joining.");

      setGroups((prev) => {
        const exists = prev.find((g) => g.id === groupId);
        return exists
          ? prev.map((g) => (g.id === groupId ? group : g))
          : [...prev, group];
      });
      return group;
    },
    [currentUser]
  );

  const leaveGroup = useCallback((groupId: string) => {
    setGroups((prev) => prev.filter((g) => g.id !== groupId));
  }, []);

  const postSnap = useCallback(
    async (groupId: string, imageData: string, caption?: string) => {
      const uid = auth.currentUser?.uid;
      if (!uid || !currentUser) throw new Error("Not authenticated");
      await addDoc(collection(db, "groups", groupId, "snaps"), {
        userId: uid,
        userName: currentUser.name,
        imageData,
        caption: caption ?? null,
        hour: new Date().getHours(),
        createdAt: serverTimestamp(),
      });
    },
    [currentUser]
  );

  const hasSnappedThisHour = useCallback(
    (groupId: string, snaps: HourSnap[]): boolean => {
      const uid = auth.currentUser?.uid;
      if (!uid) return false;
      const now = new Date();
      const currentHour = now.getHours();
      const today = now.toDateString();
      return snaps.some(
        (s) =>
          s.groupId === groupId &&
          s.userId === uid &&
          s.hour === currentHour &&
          new Date(s.createdAt).toDateString() === today
      );
    },
    []
  );

  return (
    <AppContext.Provider
      value={{
        currentUser,
        groups,
        hasProfile,
        setCurrentUser,
        updateProfile,
        createGroup,
        joinGroup,
        leaveGroup,
        refreshGroups,
        postSnap,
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
