import React, { createContext, useContext, useState, useEffect } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  createUserWithEmailAndPassword,
  updateProfile,
  User,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import {
  getUserProfile,
  createUserProfile,
  consumeMentionNotifications,
  getReferralCodeOwner,
  updateDeviceFingerprint,
  processPendingReferral,
} from "@/lib/firestore";
import { initMessaging } from "@/lib/messaging";
import { toast } from "sonner";

export interface NocheCeroUser {
  uid: string;
  id: string;
  email: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  zone: string;
  verificationLevel: "anonymous" | "verified_citizen" | "verified_journalist" | "official_source";
  reputationScore: number;
  points: number;
  rank: string;
  totalReports: number;
  verifiedReports: number;
  language: string;
  createdAt: string;
  referralCode?: string;
  suspiciousDevice?: boolean;
}

interface AuthContextType {
  user: NocheCeroUser | null;
  firebaseUser: User | null;
  loading: boolean;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  registerWithEmail: (email: string, password: string, displayName: string, referralCode?: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const googleProvider = new GoogleAuthProvider();

function computeDeviceFingerprint(): string {
  const raw = [
    navigator.userAgent,
    String(screen.width),
    String(screen.height),
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  ].join("|");
  let hash = 0x811c9dc5;
  for (let i = 0; i < raw.length; i++) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16);
}

function firebaseUserToNocheCero(fbUser: User, profile?: Record<string, unknown> | null): NocheCeroUser {
  return {
    uid: fbUser.uid,
    id: fbUser.uid,
    email: fbUser.email,
    displayName: (profile?.displayName as string) ?? fbUser.displayName ?? "Ciudadano",
    avatarUrl: (profile?.avatarUrl as string) ?? fbUser.photoURL ?? null,
    zone: (profile?.zone as string) ?? "Colombia",
    verificationLevel: (profile?.verificationLevel as NocheCeroUser["verificationLevel"]) ?? "anonymous",
    reputationScore: (profile?.reputationScore as number) ?? 0,
    points: (profile?.points as number) ?? 0,
    rank: (profile?.rank as string) ?? "Observador",
    totalReports: (profile?.totalReports as number) ?? 0,
    verifiedReports: (profile?.verifiedReports as number) ?? 0,
    language: (profile?.language as string) ?? "es",
    createdAt: (profile?.createdAt as string) ?? new Date().toISOString(),
    referralCode: (profile?.referralCode as string) ?? undefined,
    suspiciousDevice: (profile?.suspiciousDevice as boolean) ?? false,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<NocheCeroUser | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        setFirebaseUser(fbUser);
        try {
          const profile = await getUserProfile(fbUser.uid);
          setUser(firebaseUserToNocheCero(fbUser, profile));

          consumeMentionNotifications(fbUser.uid).then((notifs) => {
            notifs.forEach((n) => {
              toast(`📢 ${n.fromName} te mencionó`, {
                description: n.textSnippet ? `"${n.textSnippet.slice(0, 60)}..."` : undefined,
                action: n.reportId ? { label: "Ver", onClick: () => { window.location.href = `/report/${n.reportId}`; } } : undefined,
              });
            });
          }).catch(() => {});

          const fingerprint = computeDeviceFingerprint();
          await updateDeviceFingerprint(fbUser.uid, fingerprint).catch(() => {});
          processPendingReferral(fbUser.uid).catch(() => {});
        } catch {
          setUser(firebaseUserToNocheCero(fbUser, null));
        }
        initMessaging(fbUser.uid);
      } else {
        setFirebaseUser(null);
        setUser(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const loginWithEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const profile = await getUserProfile(cred.user.uid);
    setUser(firebaseUserToNocheCero(cred.user, profile));
  };

  const loginWithGoogle = async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    let profile = await getUserProfile(cred.user.uid);
    if (!profile) {
      await createUserProfile(cred.user.uid, {
        displayName: cred.user.displayName ?? "Usuario",
        email: cred.user.email ?? "",
        avatarUrl: cred.user.photoURL ?? null,
        zone: "Colombia",
        language: "es",
      });
      profile = await getUserProfile(cred.user.uid);
    }
    setUser(firebaseUserToNocheCero(cred.user, profile));
  };

  const registerWithEmail = async (
    email: string,
    password: string,
    displayName: string,
    referralCode?: string
  ) => {
    let referrerUid: string | null = null;
    if (referralCode && referralCode.trim()) {
      referrerUid = await getReferralCodeOwner(referralCode.trim());
      if (!referrerUid) {
        throw Object.assign(new Error("Referral code not found"), { code: "auth/invalid-referral-code" });
      }
    }

    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName });
    await createUserProfile(cred.user.uid, {
      displayName,
      email,
      avatarUrl: null,
      zone: "Colombia",
      language: "es",
      ...(referrerUid ? { referredBy: referrerUid } : {}),
    });

    const profile = await getUserProfile(cred.user.uid);
    setUser(firebaseUserToNocheCero(cred.user, profile));
  };

  const logout = async () => {
    await signOut(auth);
    setUser(null);
    setFirebaseUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, firebaseUser, loading, loginWithEmail, loginWithGoogle, registerWithEmail, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
