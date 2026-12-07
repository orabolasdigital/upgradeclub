import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc } from 'firebase/firestore';

async function run() {
  try {
    const firebaseConfig = {
      apiKey: process.env.FIREBASE_API_KEY || '',
      authDomain: "rgbarclub.firebaseapp.com",
      projectId: "rgbarclub",
      storageBucket: "rgbarclub.firebasestorage.app",
      messagingSenderId: "714023951034",
      appId: "1:714023951034:web:90fd7f32d3fc148f0dc083",
      measurementId: "G-5MN6Q706MV"
    };

    const app = initializeApp(firebaseConfig);
    const db = getFirestore(app, "rgbarclub");
    console.log("Initialized Firebase Client SDK with rgbarclub credentials.");

    const settingsRef = doc(db, "crm_config", "settings");
    const settingsSnap = await getDoc(settingsRef);
    if (!settingsSnap.exists()) {
      console.log("crm_config/settings document does not exist in rgbarclub database!");
      return;
    }
    
    const settings = settingsSnap.data();
    console.log("--- crm_config/settings values in rgbarclub database ---");
    console.log("emailSenderName:", settings.emailSenderName);
    console.log("emailSenderAddress:", settings.emailSenderAddress);
    console.log("gmail_authenticated_email:", settings.gmail_authenticated_email);
    console.log("gmail_access_token (exists?):", !!settings.gmail_access_token);
    if (settings.gmail_access_token) {
      console.log("gmail_access_token length:", settings.gmail_access_token.length);
      console.log("gmail_access_token preview:", settings.gmail_access_token.substring(0, 15) + "...");
    }
    console.log("gmail_refresh_token (exists?):", !!settings.gmail_refresh_token);
    if (settings.gmail_refresh_token) {
      console.log("gmail_refresh_token preview:", settings.gmail_refresh_token.substring(0, 15) + "...");
    }
    console.log("gmail_token_expiry:", settings.gmail_token_expiry);
    
    // Validate current access token
    if (settings.gmail_access_token) {
      console.log("Testing access token validity against Google OAuth API...");
      const res = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: {
          'Authorization': `Bearer ${settings.gmail_access_token}`
        }
      });
      console.log("Google OAuth userinfo status:", res.status);
      if (res.ok) {
        const info = await res.json();
        console.log("Token is VALID. Authenticated user:", info.email);
      } else {
        const body = await res.text();
        console.log("Token is INVALID or EXPIRED. Response:", body);
      }
    }
  } catch (err: any) {
    console.error("Diagnostic error:", err);
  }
}

run();
