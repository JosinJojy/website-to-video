
const { GoogleGenerativeAI } = require("@google/generative-ai");
const fs = require("fs");
const path = require("path");

async function main() {
  // Try to read .env.local manually since we are running with node directly
  let apiKey = process.env.GEMINI_API_KEY;
  
  if (!apiKey) {
      try {
        const envPath = path.join(__dirname, "..", ".env.local");
        if (fs.existsSync(envPath)) {
            const content = fs.readFileSync(envPath, "utf8");
            const match = content.match(/GEMINI_API_KEY=(.*)/);
            if (match) {
                apiKey = match[1].trim();
            }
        }
      } catch (e) {
          console.error("Could not read .env.local", e);
      }
  }

  if (!apiKey || apiKey === "YOUR_GEMINI_API_KEY_HERE") {
    console.error("Please ensure GEMINI_API_KEY is set in .env.local with a valid key.");
    return;
  }

  console.log("Using API Key ending in:", apiKey.slice(-4));

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-pro" }); // Dummy model to get client
  
  // There isn't a direct "listModels" on the instance in some versions, 
  // but looking at source/docs, it is usually on the class or via HTTP.
  // The SDK might not expose listModels easily in the simplified client.
  // Let's try a raw REST call if SDK fails, but SDK usually has `getGenerativeModel`.
  // Actually, newer SDKs expose it on the GoogleGenerativeAI instance or we iterate?
  // Wait, the SDK doesn't seem to have `listModels`.
  
  // Let's try a standard model that should exist: gemini-pro
  console.log("Testing gemini-pro...");
  try {
      const m = genAI.getGenerativeModel({ model: "gemini-pro" });
      await m.generateContent("Hello");
      console.log("SUCCESS: gemini-pro works.");
  } catch (e) {
      console.log("FAILED: gemini-pro", e.message);
  }

   console.log("Testing gemini-1.5-flash...");
  try {
      const m = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
      await m.generateContent("Hello");
      console.log("SUCCESS: gemini-1.5-flash works.");
  } catch (e) {
      console.log("FAILED: gemini-1.5-flash", e.message);
  }
}

main();
