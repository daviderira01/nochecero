import { getToken, onMessage } from "firebase/messaging";
import { doc, updateDoc, arrayUnion } from "firebase/firestore";
import { getFirebaseMessaging } from "./firebase";
import { db } from "./firebase";
import { toast } from "sonner";

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY as string;
const SW_PATH = `${import.meta.env.BASE_URL}firebase-messaging-sw.js`;

export async function initMessaging(uid: string): Promise<string | null> {
  try {
    const messaging = await getFirebaseMessaging();
    if (!messaging) return null;

    if (!("Notification" in window)) return null;

    let permission = Notification.permission;
    if (permission === "default") {
      permission = await Notification.requestPermission();
    }
    if (permission !== "granted") return null;

    const registration = await navigator.serviceWorker.register(SW_PATH, {
      scope: import.meta.env.BASE_URL,
    });

    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: registration,
    });

    if (token && uid) {
      await saveFcmToken(uid, token);
    }

    onMessage(messaging, (payload) => {
      const title = payload.notification?.title ?? "NocheCero";
      const body = payload.notification?.body ?? "";
      toast(title, {
        description: body,
        duration: 6000,
      });
    });

    return token;
  } catch (err) {
    console.warn("[FCM] initMessaging error:", err);
    return null;
  }
}

async function saveFcmToken(uid: string, token: string) {
  try {
    await updateDoc(doc(db, "users", uid), {
      fcmTokens: arrayUnion(token),
    });
  } catch (err) {
    console.warn("[FCM] saveFcmToken error:", err);
  }
}
