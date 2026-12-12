import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  writeBatch,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';
import { db } from './firebase-config.js';

const USERS_COLLECTION = 'users';
const TASKS_SUBCOLLECTION = 'tasks';

function userDocRef(uid) {
  return doc(db, USERS_COLLECTION, uid);
}

function userTasksCollectionRef(uid) {
  return collection(db, USERS_COLLECTION, uid, TASKS_SUBCOLLECTION);
}

function userTaskDocRef(uid, taskId) {
  return doc(db, USERS_COLLECTION, uid, TASKS_SUBCOLLECTION, taskId);
}

// User Profile & Consent
export async function getUserProfile(uid) {
  const snap = await getDoc(userDocRef(uid));
  return snap.exists() ? snap.data() : null;
}

export async function createUserProfile(uid, { name, email, photoURL = null, provider = 'password', theme = 'light' }) {
  await setDoc(userDocRef(uid), {
    uid,
    name: name || '',
    email: email || '',
    photoURL: photoURL || null,
    provider,
    consentAccepted: true,
    consentVersion: '1.0',
    privacyPolicyVersion: '1.0',
    consentDate: serverTimestamp(),
    theme,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
}

export async function updateUserProfile(uid, updates) {
  const allowed = {};
  if (typeof updates.name === 'string') allowed.name = updates.name;
  if (typeof updates.email === 'string') allowed.email = updates.email;
  if (updates.photoURL !== undefined) allowed.photoURL = updates.photoURL;
  if (updates.theme === 'light' || updates.theme === 'dark') allowed.theme = updates.theme;
  allowed.updatedAt = serverTimestamp();

  await updateDoc(userDocRef(uid), allowed);
}

// Tasks (isolated per UID under users/{uid}/tasks)
export async function fetchTasks(uid) {
  const q = query(userTasksCollectionRef(uid), orderBy('createdAtTimestamp', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ...docSnap.data()
  }));
}

export async function createTask(uid, task) {
  await setDoc(userTaskDocRef(uid, task.id), {
    id: task.id,
    title: task.title,
    completed: Boolean(task.completed),
    createdAt: task.createdAt,
    createdAtTimestamp: task.createdAtTimestamp ?? Date.now()
  });
}

export async function updateTask(uid, taskId, updates) {
  await updateDoc(userTaskDocRef(uid, taskId), updates);
}

export async function removeTask(uid, taskId) {
  await deleteDoc(userTaskDocRef(uid, taskId));
}

export async function removeCompletedTasks(uid, ids) {
  if (!Array.isArray(ids) || ids.length === 0) return;
  const batch = writeBatch(db);
  ids.forEach((id) => {
    batch.delete(userTaskDocRef(uid, id));
  });
  await batch.commit();
}
