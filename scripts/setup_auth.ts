import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously } from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || '',
  authDomain: "rgbarclub.firebaseapp.com",
  projectId: "rgbarclub",
  storageBucket: "rgbarclub.firebasestorage.app",
  messagingSenderId: "714023951034",
  appId: "1:714023951034:web:90fd7f32d3fc148f0dc083"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

async function setup() {
  try {
    const userCred = await signInAnonymously(auth);
    console.log("Signed in anonymously:", userCred.user.uid);
  } catch (e: any) {
    console.error(e);
  }
}
setup();
