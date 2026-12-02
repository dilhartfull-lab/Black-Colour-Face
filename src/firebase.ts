import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { ContentIdea, NicheSearchResult, SavedIdeaRecord, SearchHistoryRecord } from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function makeSafeIdeaId(niche: string, title: string): string {
  const input = `${niche.toLowerCase().trim()}::${title.toLowerCase().trim()}`;
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16);
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return `idea_${hex}_${slug || 'item'}`.slice(0, 120);
}

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  return Date.now();
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  await syncUserProfile(result.user);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function syncUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const displayName = (user.displayName || user.email?.split('@')[0] || 'Creator').slice(0, 120);
  const email = (user.email || '').slice(0, 254);
  const photoURL = user.photoURL ? user.photoURL.slice(0, 500) : undefined;

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        uid: user.uid,
        displayName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) payload.photoURL = photoURL;
      await setDoc(userRef, payload);
    } else {
      const existingData = snap.data();
      const payload: Record<string, unknown> = {
        uid: user.uid,
        displayName,
        email,
        createdAt: existingData.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) payload.photoURL = photoURL;
      await setDoc(userRef, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveIdeaToFirestore(
  userId: string,
  niche: string,
  idea: ContentIdea
): Promise<string> {
  const ideaId = makeSafeIdeaId(niche, idea.title);
  const path = `users/${userId}/savedIdeas/${ideaId}`;
  try {
    await setDoc(doc(db, 'users', userId, 'savedIdeas', ideaId), {
      uid: userId,
      niche: niche.slice(0, 120),
      title: idea.title.slice(0, 200),
      format: idea.format,
      angle: idea.angle.slice(0, 500),
      targetKeyword: idea.targetKeyword.slice(0, 120),
      createdAt: serverTimestamp(),
    });
    return ideaId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeSavedIdeaFromFirestore(
  userId: string,
  ideaId: string
): Promise<void> {
  const path = `users/${userId}/savedIdeas/${ideaId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'savedIdeas', ideaId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToSavedIdeas(
  userId: string,
  onData: (ideas: SavedIdeaRecord[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = `users/${userId}/savedIdeas`;
  const q = query(
    collection(db, 'users', userId, 'savedIdeas'),
    where('uid', '==', userId),
    limit(200)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: SavedIdeaRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          uid: String(data.uid || userId),
          niche: String(data.niche || ''),
          title: String(data.title || ''),
          format: data.format === 'blog' || data.format === 'short' ? data.format : 'video',
          angle: String(data.angle || ''),
          targetKeyword: String(data.targetKeyword || ''),
          createdAtMs: toMillis(data.createdAt),
        };
      });
      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function addSearchHistoryToFirestore(
  userId: string,
  result: NicheSearchResult
): Promise<void> {
  const historyId = `hist_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `users/${userId}/searchHistory/${historyId}`;
  try {
    await setDoc(doc(db, 'users', userId, 'searchHistory', historyId), {
      uid: userId,
      query: result.query.slice(0, 120),
      competitionLevel: result.overview.competitionLevel,
      audienceSize: result.overview.audienceSize.slice(0, 120),
      overviewSummary: result.overview.summary.slice(0, 600),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteSearchHistoryFromFirestore(
  userId: string,
  historyId: string
): Promise<void> {
  const path = `users/${userId}/searchHistory/${historyId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'searchHistory', historyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearAllSearchHistoryFromFirestore(
  userId: string,
  historyIds: string[]
): Promise<void> {
  const path = `users/${userId}/searchHistory`;
  try {
    const batch = writeBatch(db);
    for (const id of historyIds.slice(0, 100)) {
      batch.delete(doc(db, 'users', userId, 'searchHistory', id));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAllUserDataFromFirestore(userId: string): Promise<{
  deletedSaved: number;
  deletedHistory: number;
}> {
  const savedRef = collection(db, 'users', userId, 'savedIdeas');
  const historyRef = collection(db, 'users', userId, 'searchHistory');
  const savedQuery = query(savedRef, where('uid', '==', userId));
  const historyQuery = query(historyRef, where('uid', '==', userId));

  try {
    const [savedSnap, historySnap] = await Promise.all([
      getDocs(savedQuery),
      getDocs(historyQuery),
    ]);

    const refs = [
      ...savedSnap.docs.map((d) => d.ref),
      ...historySnap.docs.map((d) => d.ref),
    ];

    const CHUNK_SIZE = 400;
    for (let i = 0; i < refs.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      for (const ref of refs.slice(i, i + CHUNK_SIZE)) {
        batch.delete(ref);
      }
      await batch.commit();
    }

    return {
      deletedSaved: savedSnap.size,
      deletedHistory: historySnap.size,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${userId}`);
  }
}

export function subscribeToSearchHistory(
  userId: string,
  onData: (items: SearchHistoryRecord[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = `users/${userId}/searchHistory`;
  const q = query(
    collection(db, 'users', userId, 'searchHistory'),
    where('uid', '==', userId),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: SearchHistoryRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        const comp =
          data.competitionLevel === 'Low' || data.competitionLevel === 'High'
            ? data.competitionLevel
            : 'Medium';
        return {
          id: d.id,
          uid: String(data.uid || userId),
          query: String(data.query || ''),
          competitionLevel: comp,
          audienceSize: String(data.audienceSize || ''),
          overviewSummary: String(data.overviewSummary || ''),
          createdAtMs: toMillis(data.createdAt),
        };
      });
      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}
