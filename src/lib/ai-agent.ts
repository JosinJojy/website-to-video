
import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  console.warn("GEMINI_API_KEY is not defined");
}

const genAI = new GoogleGenerativeAI(apiKey || "");

export interface BrowserAction {
  action: "click" | "type" | "scroll" | "wait" | "navigate" | "done";
  selector?: string;
  value?: string;
  description?: string;
  timestamp?: number;
  duration?: number;
  coordinates?: { x: number; y: number };
}


export async function generateBrowserActions(
  instructions: string,
  currentUrl: string,
  pageState: string
): Promise<BrowserAction[]> {
  // Use a capable model for reasoning - trying multiple just in case
  // Prioritize the known working Lite model to avoid wait times
  const modelsToTry = [
    "gemini-2.5-flash-lite",
    "gemini-flash-latest",
    "gemini-2.0-flash-lite"
  ];

  const prompt = `
    You are an expert browser automation agent. 
    You need to generate a sequence of actions to fulfill the user's instructions.
    
    USER INSTRUCTIONS: "${instructions}"
    TARGET URL: ${currentUrl}
    
    INITIAL PAGE STATE (Simplified HTML):
    ${pageState}
    
    Task:
    1. Analyze the User Instructions and the Initial Page State.
    2. Generate a COMPLETE sequence of valid Playwright actions to achieve the goal.
    3. If the goal requires interacting with elements NOT yet visible (e.g. on a subsequent page after clicking), infer the likely actions or generic selectors.
    
    Available Actions:
    - click(selector): Click an element.
    - type(selector, value): Type text into an input.
    - scroll(value): "down", "up", "bottom", "top".
    - wait(value): milliseconds (e.g. "2000").
    - navigate(url): Go to a URL.
    
    Rules:
    - Use specific selectors from the HTML (id, class, aria-label) when available.
    - If you don't see an element but expect it (like a login form after clicking login), make a best guess or use a robust text-based selector (e.g. 'input[placeholder="Email"]').
    - Return ONLY a JSON Array of action objects.
    
    Example JSON:
    [
      { "action": "navigate", "value": "https://example.com" },
      { "action": "click", "selector": "button.login", "description": "Click login" },
      { "action": "type", "selector": "#username", "value": "demo", "description": "Enter username" }
    ]
  `;

  let lastError;

  for (const modelName of modelsToTry) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: { responseMimeType: "application/json" }
      });

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        // Try single object fallback
        const objMatch = text.match(/\{[\s\S]*\}/);
        if (objMatch) return [JSON.parse(objMatch[0])];

        throw new Error("No JSON array returned");
      }

      return JSON.parse(jsonMatch[0]);

    } catch (error: any) {
      lastError = error;

      // Rate Limit Handling
      if (error.message.includes("429") || error.message.includes("Too Many Requests")) {
        console.log(`[AI Agent] Rate limit hit for ${modelName}. Waiting 60s before trying next model...`);
        await new Promise(res => setTimeout(res, 61000)); // Wait 61s to be safe
      }
    }
  }

  console.error(`AI Planning Failed: ${lastError?.message}`);
  return [];
}
