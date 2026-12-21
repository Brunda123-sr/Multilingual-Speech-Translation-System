import { initializeApp, getApp, getApps } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

/* Firebase configuration */

const firebaseConfig = {
  apiKey: "AIzaSyBR4Y-soz1uXPeNDAW_8QWhLSBxy4sOk9Q",
  authDomain: "multilingual-speech-translator.firebaseapp.com",
  projectId: "multilingual-speech-translator",
  storageBucket: "multilingual-speech-translator.firebasestorage.app",
  messagingSenderId: "389852906644",
  appId: "1:389852906644:web:f7e91eca8b536bd4c02081",
};

/* Initialize Firebase */

const app = getApps().length > 0
  ? getApp()
  : initializeApp(firebaseConfig);

/* Initialize Authentication */

export const auth = getAuth(app);

/* Google Authentication Provider */

export const googleProvider = new GoogleAuthProvider();

googleProvider.setCustomParameters({
  prompt: "select_account",
});

export default app;