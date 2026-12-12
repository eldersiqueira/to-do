import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyAXhQgPQZSeTY3YVlH0wWVzGNgtbGZYrtM',
  authDomain: 'to-do-4e2de.firebaseapp.com',
  projectId: 'to-do-4e2de',
  storageBucket: 'to-do-4e2de.firebasestorage.app',
  messagingSenderId: '178973254790',
  appId: '1:178973254790:web:be70753cf312dafc539d07'
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
