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
  writeBatch
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';
import { db } from './firebase-config.js';

const TASKS_COLLECTION = 'tasks';
const SETTINGS_COLLECTION = 'settings';
const PREFERENCES_DOC = 'preferences';

const LEGACY_STORAGE_KEYS = {
  TASKS: 'elder_todo_tasks',
  THEME: 'elder_todo_theme'
};

export async function fetchTasks() {
  const tasksRef = collection(db, TASKS_COLLECTION);
  const q = query(tasksRef, orderBy('createdAtTimestamp', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ...docSnap.data()
  }));
}

export async function createTask(task) {
  const taskRef = doc(db, TASKS_COLLECTION, task.id);
  await setDoc(taskRef, {
    id: task.id,
    title: task.title,
    completed: Boolean(task.completed),
    createdAt: task.createdAt,
    createdAtTimestamp: task.createdAtTimestamp ?? Date.now()
  });
}

export async function updateTask(id, updates) {
  const taskRef = doc(db, TASKS_COLLECTION, id);
  await updateDoc(taskRef, updates);
}

export async function removeTask(id) {
  const taskRef = doc(db, TASKS_COLLECTION, id);
  await deleteDoc(taskRef);
}

export async function removeCompletedTasks(ids) {
  if (!Array.isArray(ids) || ids.length === 0) return;
  const batch = writeBatch(db);
  ids.forEach((id) => {
    batch.delete(doc(db, TASKS_COLLECTION, id));
  });
  await batch.commit();
}

export async function fetchTheme() {
  const prefRef = doc(db, SETTINGS_COLLECTION, PREFERENCES_DOC);
  const snap = await getDoc(prefRef);
  if (snap.exists()) {
    const data = snap.data();
    if (data.theme === 'dark' || data.theme === 'light') {
      return data.theme;
    }
  }
  return null;
}

export async function saveThemePreference(theme) {
  const prefRef = doc(db, SETTINGS_COLLECTION, PREFERENCES_DOC);
  await setDoc(prefRef, { theme }, { merge: true });
}

/**
 * Migra dados existentes do localStorage para o Cloud Firestore de forma idempotente.
 * Não remove os dados do localStorage após a transferência.
 */
export async function migrateLocalStorageData() {
  let rawTasks = null;
  let savedTheme = null;

  try {
    rawTasks = localStorage.getItem(LEGACY_STORAGE_KEYS.TASKS);
    savedTheme = localStorage.getItem(LEGACY_STORAGE_KEYS.THEME);
  } catch (err) {
    console.warn('Não foi possível acessar o localStorage para migração:', err);
    return { migratedTasks: 0, migratedTheme: false };
  }

  let parsedTasks = [];
  if (rawTasks) {
    try {
      const parsed = JSON.parse(rawTasks);
      if (Array.isArray(parsed)) {
        parsedTasks = parsed.filter(
          (item) => item && typeof item.id === 'string' && typeof item.title === 'string'
        );
      }
    } catch (err) {
      console.warn('Dados inválidos de tarefas no localStorage:', err);
    }
  }

  const hasValidTheme = savedTheme === 'dark' || savedTheme === 'light';
  if (parsedTasks.length === 0 && !hasValidTheme) {
    return { migratedTasks: 0, migratedTheme: false };
  }

  let migratedTasks = 0;
  for (let i = 0; i < parsedTasks.length; i += 1) {
    const task = parsedTasks[i];
    const taskRef = doc(db, TASKS_COLLECTION, task.id);
    const existing = await getDoc(taskRef);
    if (!existing.exists()) {
      await setDoc(taskRef, {
        id: task.id,
        title: task.title,
        completed: Boolean(task.completed),
        createdAt: task.createdAt || '',
        createdAtTimestamp: task.createdAtTimestamp ?? Date.now() - i
      });
      migratedTasks += 1;
    }
  }

  let migratedTheme = false;
  if (hasValidTheme) {
    const prefRef = doc(db, SETTINGS_COLLECTION, PREFERENCES_DOC);
    const existingPref = await getDoc(prefRef);
    if (!existingPref.exists()) {
      await setDoc(prefRef, { theme: savedTheme }, { merge: true });
      migratedTheme = true;
    }
  }

  return { migratedTasks, migratedTheme };
}
