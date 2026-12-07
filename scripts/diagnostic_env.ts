const keys = Object.keys(process.env);
console.log("--- Scanning environment variables for Google/OAuth keys ---");
for (const key of keys) {
  if (key.includes("GOOGLE") || key.includes("OAUTH") || key.includes("CLIENT") || key.includes("SECRET")) {
    console.log(`${key}:`, process.env[key] ? "exists (length: " + process.env[key]!.length + ")" : "empty");
  }
}
