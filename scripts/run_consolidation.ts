async function trigger() {
  try {
    console.log("Triggering CRM Consolidation via local backend server...");
    const response = await fetch("http://localhost:3000/api/admin/consolidate-crm", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      }
    });
    
    if (!response.ok) {
      const txt = await response.text();
      console.error(`HTTP error! status: ${response.status}`, txt);
      return;
    }
    
    const data = await response.json();
    console.log("CONSOLIDATION SUCCESSFUL!");
    console.log(JSON.stringify(data, null, 2));
  } catch (error) {
    console.error("Error triggering consolidation:", error);
  }
}

trigger();
