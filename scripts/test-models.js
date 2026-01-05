
const https = require('https');
const fs = require('fs');
const path = require('path');

async function main() {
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
    console.error("No valid API key found.");
    return;
  }

  console.log("Using API Key ending in:", apiKey.slice(-4));

  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;

  https.get(url, (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      try {
        const json = JSON.parse(data);
        if (json.error) {
            console.error("API Error:", json.error);
        } else if (json.models) {
            console.log("Available Models:");
            json.models.forEach(m => {
                if (m.supportedGenerationMethods && m.supportedGenerationMethods.includes("generateContent")) {
                     console.log(`- ${m.name}`);
                }
            });
        } else {
            console.log("Unexpected response:", json);
        }
      } catch (e) {
        console.error("Error parsing JSON:", e);
        console.log("Raw response:", data);
      }
    });
  }).on('error', (e) => {
    console.error("Request error:", e);
  });
}

main();
