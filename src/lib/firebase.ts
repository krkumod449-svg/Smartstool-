import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { SavedResumeRecord } from '../types/app';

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

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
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
testConnection();

export async function signInWithGooglePopup(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export async function syncFirestoreUserProfile(user: User, preferredLanguage = 'en'): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    const displayName = (user.displayName || user.email?.split('@')[0] || 'User').slice(0, 120);
    const email = (user.email || 'user@example.com').slice(0, 200);
    const photoURL = (user.photoURL || '').slice(0, 500);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        email,
        photoURL,
        preferredLanguage,
        savedToolIds: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName,
        photoURL,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listUserResumes(uid: string): Promise<SavedResumeRecord[]> {
  const path = `users/${uid}/resumes`;
  try {
    const q = query(collection(db, 'users', uid, 'resumes'), where('ownerId', '==', uid), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId || uid),
        title: String(data.title || 'Untitled Resume'),
        template: (data.template || 'ats') as SavedResumeRecord['template'],
        fullName: String(data.fullName || ''),
        email: String(data.email || ''),
        phone: String(data.phone || ''),
        location: String(data.location || ''),
        summary: String(data.summary || ''),
        skills: String(data.skills || ''),
        experienceText: String(data.experienceText || ''),
        educationText: String(data.educationText || ''),
        projectsText: String(data.projectsText || ''),
        certificatesText: String(data.certificatesText || ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserResumeToFirestore(
  uid: string,
  resume: Omit<SavedResumeRecord, 'id' | 'ownerId'> & { id?: string }
): Promise<string> {
  const cleanId = (resume.id || `res_${Date.now().toString(36)}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 100);
  const path = `users/${uid}/resumes/${cleanId}`;
  const ref = doc(db, 'users', uid, 'resumes', cleanId);
  try {
    const existing = await getDoc(ref);
    const payload = {
      title: resume.title.trim().slice(0, 140) || 'My Resume',
      template: resume.template,
      fullName: resume.fullName.trim().slice(0, 120) || 'Candidate',
      email: resume.email.trim().slice(0, 200),
      phone: resume.phone.trim().slice(0, 40),
      location: resume.location.trim().slice(0, 120),
      summary: resume.summary.slice(0, 2500),
      skills: resume.skills.slice(0, 1500),
      experienceText: resume.experienceText.slice(0, 5000),
      educationText: resume.educationText.slice(0, 3000),
      projectsText: resume.projectsText.slice(0, 3000),
      certificatesText: resume.certificatesText.slice(0, 2000),
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        ownerId: uid,
        createdAt: serverTimestamp(),
      });
    }
    return cleanId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteUserResumeFromFirestore(uid: string, resumeId: string): Promise<void> {
  const path = `users/${uid}/resumes/${resumeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'resumes', resumeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
