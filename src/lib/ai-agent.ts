
import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  console.warn("GEMINI_API_KEY is not defined");
}

const genAI = new GoogleGenerativeAI(apiKey || "");

export interface BrowserAction {
  action: "click" | "type" | "scroll" | "wait" | "navigate";
  selector?: string;
  value?: string;
  description?: string;
}

export async function interpretInstructions(
  instructions: string,
  url: string
): Promise<BrowserAction[]> {
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const prompt = `
    You are an expert browser automation agent.
    Your goal is to convert natural language instructions into a sequence of structured browser actions that can be executed by Playwright.

    Target Website: ${url}
    User Instructions: ${instructions}

    Available Actions:
    - click(selector): Click an element.
    - type(selector, value): Type text into an input.
    - scroll(value): Scroll "down", "up", "top", "bottom".
    - wait(value): Wait for specific milliseconds (e.g., "2000").
    - navigate(url): Navigate to a URL (usually the starting URL).

    Return ONLY a JSON array of objects with the following schema:
    {
      "action": "click" | "type" | "scroll" | "wait" | "navigate",
      "selector": "css selector (if needed)",
      "value": "text to type or scroll direction or wait time",
      "description": "short explanation of what this step does"
    }

    Example Output:
    [
      { "action": "navigate", "value": "https://example.com", "description": "Go to the site" },
      { "action": "type", "selector": "input[name='q']", "value": "search term", "description": "Type search term" },
      { "action": "click", "selector": "button[type='submit']", "description": "Click search button" }
    ]
  `;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Clean up markdown code blocks if present
    const jsonStr = text.replace(/```json/g, "").replace(/```/g, "").trim();

    return JSON.parse(jsonStr);
  } catch (error) {
    console.error("Error interpreting instructions:", error);
    return [];
  }
}
