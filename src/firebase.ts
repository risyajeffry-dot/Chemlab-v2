import { initializeApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  hydrateProgress,
  type PlayerProgress,
  sanitizeProgressForCloud,
} from './utils/gameStore';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

const REDIRECT_PENDING_KEY = 'chemlab_auth_redirect_pending';

export function isEmbeddedInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function hasPendingGoogleRedirect(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.sessionStorage.getItem(REDIRECT_PENDING_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    return Number.isFinite(ts) && Date.now() - ts < 5 * 60 * 1000;
  } catch {
    return false;
  }
}

function clearPendingGoogleRedirect(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(REDIRECT_PENDING_KEY);
  } catch {
    // Ignore storage access errors
  }
}

function markPendingGoogleRedirect(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(REDIRECT_PENDING_KEY, String(Date.now()));
  } catch {
    // Ignore storage access errors
  }
}

export function formatGoogleAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const msg = err instanceof Error ? err.message : String(err || '');
  const combined = `${code} ${msg}`.toLowerCase();

  if (combined.includes('popup-closed-by-user') || combined.includes('redirect-cancelled-by-user')) {
    return 'Login dibatalkan. Silakan tekan Masuk dengan Google untuk menyimpan progres di cloud.';
  }
  if (combined.includes('cancelled-popup-request')) {
    return 'Permintaan login sebelumnya masih berjalan. Tunggu sebentar lalu coba lagi.';
  }
  if (combined.includes('popup-blocked')) {
    return 'Browser memblokir jendela pop-up. Buka tautan aplikasi langsung di tab browser penuh agar login bisa berjalan di satu tab tanpa pop-up.';
  }
  if (combined.includes('unauthorized-domain')) {
    const host = typeof window !== 'undefined' ? window.location.hostname : '';
    return `Domain "${host || 'ini'}" belum diizinkan di Authentication → Settings → Authorized domains pada project Firebase "${firebaseConfig.projectId}" (${code || 'auth/unauthorized-domain'}). Pastikan memasukkan nama domain saja tanpa "https://".`;
  }
  if (combined.includes('network-request-failed')) {
    return 'Koneksi internet bermasalah saat menghubungi Google. Periksa jaringan HP lalu coba lagi.';
  }
  if (combined.includes('web-storage-unsupported') || combined.includes('operation-not-supported')) {
    return 'Browser atau mode privat ini membatasi penyimpanan sesi login. Coba buka lewat Chrome/Safari biasa.';
  }
  return code
    ? `Gagal masuk dengan Google (${code}). Coba lagi atau buka di tab browser utama.`
    : 'Gagal masuk dengan Google. Coba lagi atau buka di tab browser utama.';
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export async function consumeGoogleRedirectResult(): Promise<{
  user: User | null;
  error: string | null;
}> {
  const wasPending = hasPendingGoogleRedirect();
  try {
    const res = await getRedirectResult(auth);
    if (res?.user) {
      clearPendingGoogleRedirect();
      return { user: res.user, error: null };
    }
    if (typeof auth.authStateReady === 'function') {
      await auth.authStateReady();
    }
    if (auth.currentUser) {
      clearPendingGoogleRedirect();
      return { user: auth.currentUser, error: null };
    }
    if (wasPending) {
      clearPendingGoogleRedirect();
      return {
        user: null,
        error:
          'Browser HP membatasi sesi redirect lintas situs (third-party storage). Coba tekan "Mode Pop-up Alternatif" di bawah atau buka lewat Chrome/Safari biasa.',
      };
    }
    return { user: null, error: null };
  } catch (err) {
    clearPendingGoogleRedirect();
    return { user: null, error: formatGoogleAuthError(err) };
  }
}

export async function signInWithGoogleForMabar(options?: {
  forcePopup?: boolean;
  preferRedirect?: boolean;
}): Promise<User | null> {
  if (options?.preferRedirect && !options?.forcePopup && !isEmbeddedInIframe()) {
    markPendingGoogleRedirect();
    await signInWithRedirect(auth, googleProvider);
    return null;
  }
  clearPendingGoogleRedirect();
  const res = await signInWithPopup(auth, googleProvider);
  return res.user;
}

export async function signOutMabar(): Promise<void> {
  clearPendingGoogleRedirect();
  await signOut(auth);
}

export async function loadUserProgressFromCloud(uid: string): Promise<{
  exists: boolean;
  progress: PlayerProgress | null;
}> {
  const userPath = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) {
      return { exists: false, progress: null };
    }
    const raw = snap.data() as Partial<PlayerProgress>;
    return { exists: true, progress: hydrateProgress(raw) };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }
}

export async function saveUserProgressToCloud(
  uid: string,
  progress: PlayerProgress,
  isNewDoc: boolean
): Promise<void> {
  const userPath = `users/${uid}`;
  const clean = sanitizeProgressForCloud(progress);
  const userRef = doc(db, 'users', uid);
  try {
    if (isNewDoc) {
      await setDoc(userRef, {
        uid,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isNewDoc ? OperationType.CREATE : OperationType.UPDATE, userPath);
  }
}
