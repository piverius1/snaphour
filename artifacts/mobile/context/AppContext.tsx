import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  User as FirebaseUser,
  onAuthStateChanged,
  signInAnonymously,
} from "firebase/auth";
import {
  Timestamp,
  collection,
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
  addDoc,
} from "firebase/firestore";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { auth, db } from "@/lib/firebase";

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
  createGroup: (name: string) => Promise<Group>;
  joinGroup: (code: string) => Promise<Group>;
  leaveGroup: (groupId: string) => void;
  refreshGroups: () => Promise<void>;
  postSnap: (groupId: string, imageData: string, caption?: string) => Promise<void>;
  hasSnappedThisHour: (groupId: string, snaps: HourSnap[]) => boolean;
  isLoading: boolean;
}

const AppContext = createContext<AppContextType | null>(null);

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
  const groupRef = doc(db, "groups", groupId);
  const groupSnap = await getDoc(groupRef);
  if (!groupSnap.exists()) return null;

  const membersSnap = await getDocs(collection(db, "groups", groupId, "members"));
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
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [currentUser, setCurrentUserState] = useState<User | null>(null);
  const [hasProfile, setHasProfile] = useState(false);
  const [groups, setGroups] = useState<Group[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        setFirebaseUser(fbUser);
        await loadUserProfile(fbUser.uid);
      } else {
        // Sign in anonymously
        try {
          await signInAnonymously(auth);
        } catch (e) {
          console.error("Anonymous auth failed:", e);
          setIsLoading(false);
        }
      }
    });
    return unsubscribe;
  }, []);

  async function loadUserProfile(uid: string) {
    try {
      // Try cache first for fast startup
      const cached = await AsyncStorage.getItem("userProfile");
      if (cached) {
        const profile = JSON.parse(cached);
        if (profile.id === uid) {
          setCurrentUserState(profile);
          setHasProfile(true);
          setIsLoading(false);
          await fetchUserGroups(uid);
          return;
        }
      }
      // Fetch from Firestore
      const userDoc = await getDoc(doc(db, "users", uid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        const profile: User = {
          id: uid,
          name: data.name,
          username: data.username,
          avatar: "",
        };
        setCurrentUserState(profile);
        setHasProfile(true);
        await AsyncStorage.setItem("userProfile", JSON.stringify(profile));
        await fetchUserGroups(uid);
      } else {
        setHasProfile(false);
      }
    } catch (e) {
      console.error("Error loading profile:", e);
    } finally {
      setIsLoading(false);
    }
  }

  async function fetchUserGroups(uid: string) {
    try {
      const q = query(collectionGroup(db, "members"), where("userId", "==", uid));
      const snap = await getDocs(q);
      const groupIds = [...new Set(snap.docs.map((d) => d.ref.parent.parent!.id))];
      const groupPromises = groupIds.map((gid) => fetchGroupWithMembers(gid));
      const results = await Promise.all(groupPromises);
      setGroups(results.filter(Boolean) as Group[]);
    } catch (e: any) {
      // If collectionGroup index isn't ready yet, log a helpful message
      if (e?.message?.includes("index")) {
        console.warn(
          "Firestore collectionGroup index not ready. Please create it in the Firebase console.\n" +
          "Go to: Firestore → Indexes → Add index: Collection=members, Field=userId (Ascending), Scope=Collection group"
        );
      } else {
        console.error("Error fetching groups:", e);
      }
    }
  }

  const setCurrentUser = useCallback(async (name: string, username: string) => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error("Not authenticated");
    const profile: User = { id: uid, name, username, avatar: "" };
    await setDoc(doc(db, "users", uid), {
      name,
      username,
      createdAt: serverTimestamp(),
    });
    await AsyncStorage.setItem("userProfile", JSON.stringify(profile));
    setCurrentUserState(profile);
    setHasProfile(true);
  }, []);

  const refreshGroups = useCallback(async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    await fetchUserGroups(uid);
  }, []);

  const createGroup = useCallback(async (name: string): Promise<Group> => {
    const uid = auth.currentUser?.uid;
    if (!uid || !currentUser) throw new Error("Not authenticated");

    let code = generateCode();
    // Ensure unique code
    let codeSnap = await getDocs(query(collection(db, "groups"), where("code", "==", code)));
    while (!codeSnap.empty) {
      code = generateCode();
      codeSnap = await getDocs(query(collection(db, "groups"), where("code", "==", code)));
    }

    const groupRef = doc(collection(db, "groups"));
    await setDoc(groupRef, {
      name,
      code,
      createdBy: uid,
      createdAt: serverTimestamp(),
    });

    // Add creator as member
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
  }, [currentUser]);

  const joinGroup = useCallback(async (code: string): Promise<Group> => {
    const uid = auth.currentUser?.uid;
    if (!uid || !currentUser) throw new Error("Not authenticated");

    const q = query(collection(db, "groups"), where("code", "==", code.toUpperCase()));
    const snap = await getDocs(q);
    if (snap.empty) throw new Error("Group not found. Check the code and try again.");

    const groupDoc = snap.docs[0];
    const groupId = groupDoc.id;

    // Add user as member (idempotent)
    await setDoc(doc(db, "groups", groupId, "members", uid), {
      userId: uid,
      name: currentUser.name,
      username: currentUser.username,
      joinedAt: serverTimestamp(),
    });

    const group = await fetchGroupWithMembers(groupId);
    if (!group) throw new Error("Failed to load group");

    setGroups((prev) => {
      const exists = prev.find((g) => g.id === groupId);
      if (exists) return prev.map((g) => (g.id === groupId ? group : g));
      return [...prev, group];
    });
    return group;
  }, [currentUser]);

  const leaveGroup = useCallback((groupId: string) => {
    setGroups((prev) => prev.filter((g) => g.id !== groupId));
  }, []);

  const postSnap = useCallback(
    async (groupId: string, imageData: string, caption?: string) => {
      const uid = auth.currentUser?.uid;
      if (!uid || !currentUser) throw new Error("Not authenticated");
      const now = new Date();
      await addDoc(collection(db, "groups", groupId, "snaps"), {
        userId: uid,
        userName: currentUser.name,
        imageData,
        caption: caption ?? null,
        hour: now.getHours(),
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
