async function run() {
  const projectId = "rgbarclub";
  const databaseId = "rgbarclub";
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${databaseId}/documents/crm_config/settings`;

  console.log("Fetching crm_config/settings via Firestore REST API...");
  console.log("URL:", url);

  try {
    const res = await fetch(url);
    console.log("Response status:", res.status);
    const data = await res.json();
    
    if (!res.ok) {
      console.error("Failed to fetch settings from REST API:", data);
      return;
    }

    // Firestore REST API returns fields in a specific format
    const fields = data.fields || {};
    console.log("--- crm_config/settings REST Response ---");
    console.log("emailSenderName:", fields.emailSenderName?.stringValue);
    console.log("emailSenderAddress:", fields.emailSenderAddress?.stringValue);
    console.log("gmail_authenticated_email:", fields.gmail_authenticated_email?.stringValue);
    
    const gmail_access_token = fields.gmail_access_token?.stringValue;
    console.log("gmail_access_token (exists?):", !!gmail_access_token);
    if (gmail_access_token) {
      console.log("gmail_access_token length:", gmail_access_token.length);
      console.log("gmail_access_token preview:", gmail_access_token.substring(0, 15) + "...");
    }

    const gmail_refresh_token = fields.gmail_refresh_token?.stringValue;
    console.log("gmail_refresh_token (exists?):", !!gmail_refresh_token);
    if (gmail_refresh_token) {
      console.log("gmail_refresh_token length:", gmail_refresh_token.length);
      console.log("gmail_refresh_token preview:", gmail_refresh_token.substring(0, 15) + "...");
    }

    const gmail_token_expiry = fields.gmail_token_expiry?.integerValue || fields.gmail_token_expiry?.stringValue;
    console.log("gmail_token_expiry:", gmail_token_expiry);

    // Validate the current access token against Google API
    if (gmail_access_token) {
      console.log("Testing access token validity against Google OAuth API...");
      const googleRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: {
          'Authorization': `Bearer ${gmail_access_token}`
        }
      });
      console.log("Google OAuth userinfo status:", googleRes.status);
      if (googleRes.ok) {
        const info = await googleRes.json();
        console.log("Token is VALID. Authenticated user:", info.email);
      } else {
        const body = await googleRes.text();
        console.log("Token is INVALID or EXPIRED. Response:", body);
      }
    }
  } catch (err: any) {
    console.error("Error during REST call:", err);
  }
}

run();
