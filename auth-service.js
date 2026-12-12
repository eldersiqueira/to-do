import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  updateProfile,
  sendEmailVerification,
  sendPasswordResetEmail,
  verifyBeforeUpdateEmail,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  reload
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import { auth, googleProvider } from './firebase-config.js';

export function subscribeAuthState(callback) {
  return onAuthStateChanged(auth, callback);
}

export function getCurrentUser() {
  return auth.currentUser;
}

export function getUserProviderId(user) {
  if (!user || !Array.isArray(user.providerData) || user.providerData.length === 0) {
    return 'password';
  }
  return user.providerData[0].providerId || 'password';
}

export async function registerWithEmail({ name, email, password }) {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const usuario = userCredential.user;

  await updateProfile(usuario, { displayName: name });

  let verificationEmailSent = false;
  try {
    await sendEmailVerification(usuario);
    verificationEmailSent = true;
  } catch (err) {
    console.error('Falha interna ao enviar e-mail de verificação.');
  }

  return { user: usuario, verificationEmailSent };
}

export async function loginWithEmail(email, password) {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  return credential.user;
}

export async function loginWithGoogle() {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function resendVerificationEmail() {
  const user = auth.currentUser;
  if (!user) throw new Error('no-user');
  await sendEmailVerification(user);
}

export async function reloadCurrentUser() {
  const user = auth.currentUser;
  if (!user) return null;
  await reload(user);
  return auth.currentUser;
}

export async function sendPasswordReset(email) {
  await sendPasswordResetEmail(auth, email);
}

export async function reauthenticateUser(currentPassword) {
  const user = auth.currentUser;
  if (!user) throw new Error('no-user');

  const providerId = getUserProviderId(user);
  if (providerId === 'google.com') {
    await reauthenticateWithPopup(user, googleProvider);
  } else {
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
  }
}

export async function requestEmailChange({ currentPassword, newEmail }) {
  const user = auth.currentUser;
  if (!user) throw new Error('no-user');

  await reauthenticateUser(currentPassword);
  await verifyBeforeUpdateEmail(user, newEmail);
}

export async function changeUserPassword({ currentPassword, newPassword }) {
  const user = auth.currentUser;
  if (!user) throw new Error('no-user');

  await reauthenticateUser(currentPassword);
  await updatePassword(user, newPassword);
}

export async function updateDisplayName(name) {
  const user = auth.currentUser;
  if (!user) throw new Error('no-user');
  await updateProfile(user, { displayName: name });
}

export async function logout() {
  await signOut(auth);
}
