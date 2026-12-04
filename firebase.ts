import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyBOd_4r6FZq2OCmRbNogGsFg7vqRUk5aoc',
  authDomain: 'my-study-planner-a410d.firebaseapp.com',
  projectId: 'my-study-planner-a410d',
  storageBucket: 'my-study-planner-a410d.firebasestorage.app',
  messagingSenderId: '592889685150',
  appId: '1:592889685150:web:073b1e265c261a2abdc78f',
  measurementId: 'G-B3BTYL2GV5',
};

const app = getApps().length === 0
  ? initializeApp(firebaseConfig)
  : getApp();

export const db = getFirestore(app);