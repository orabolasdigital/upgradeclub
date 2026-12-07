import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import * as fs from 'fs';

async function run() {
  try {
    const configPath = './firebase-applet-config.json';
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    const apps = getApps();
    const app = apps.length ? apps[0] : initializeApp(config);
    const db = getFirestore(app);
    console.log(`Initialized Firebase Client SDK. ProjectId: ${config.projectId}`);

    const settingsRef = doc(db, "crm_config", "settings");
    const settingsSnap = await getDoc(settingsRef);
    if (!settingsSnap.exists()) {
      console.log("crm_config/settings document does not exist in this database!");
      return;
    }
    
    const settings = settingsSnap.data();
    console.log("--- crm_config/settings values ---");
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
      console.log("Testing access token validity...");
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
  } catch (err) {
    console.error("Diagnostic error:", err);
  }
}

run();
