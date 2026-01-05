
const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config({ path: '.env.local' });

async function listModels() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
      console.error("No API key found in .env.local");
      return;
  }
  
  console.log("Using API Key:", apiKey.substring(0, 5) + "...");
  
  // Custom fetch to hit the REST API directly if SDK fails, but let's try SDK first 
  // actually SDK doesn't expose listModels nicely in valid node env without some setup sometimes?
  // Let's us standard fetch for raw listing to be sure.
  
  try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
      const response = await fetch(url);
      const data = await response.json();
      
      console.log("--- AVAILABLE RESPONSES ---");
      if (data.error) {
          console.error("Error listing models:", data.error);
      } else if (data.models) {
          data.models.forEach(m => {
              console.log(`- ${m.name} (Supported: ${m.supportedGenerationMethods})`);
          });
      } else {
          console.log("No models found or unexpected format:", data);
      }
      
  } catch (err) {
      console.error("Fetch error:", err);
  }
}

listModels();
