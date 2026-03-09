import { GoogleGenAI } from "@google/genai";

let genAI: GoogleGenAI | null = null;

export function getGemini() {
  if (!genAI) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("GEMINI_API_KEY is missing. AI Assistant will be disabled.");
      return null;
    }
    genAI = new GoogleGenAI({ apiKey });
  }
  return genAI;
}

export async function getSafetyAdvice(context: {
  location: { lat: number; lng: number } | null;
  unsafeZones: any[];
  recentIncidents: any[];
  time: string;
}) {
  const ai = getGemini();
  if (!ai) return "AI Assistant is currently unavailable. Please check your configuration.";

  const prompt = `
    You are a Smart Tourist Safety Assistant. Your goal is to provide concise, actionable, and context-aware safety advice to a tourist.
    
    Current Context:
    - Current Location: ${context.location ? `${context.location.lat}, ${context.location.lng}` : "Unknown"}
    - Current Time: ${context.time}
    - Nearby Unsafe Zones: ${JSON.stringify(context.unsafeZones)}
    - Recent Incidents in the Area: ${JSON.stringify(context.recentIncidents)}
    
    Instructions:
    1. Analyze the proximity of the tourist to unsafe zones.
    2. Consider the time of day (e.g., night vs. day).
    3. Look for patterns in recent incidents.
    4. Provide a short (max 3 sentences) safety recommendation.
    5. If everything looks safe, give a reassuring tip.
    6. Be professional, calm, and helpful.
    
    Response format: Just the text of the advice.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ parts: [{ text: prompt }] }],
    });
    return response.text || "I'm unable to provide advice at the moment. Stay alert!";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Error connecting to safety assistant. Please stay aware of your surroundings.";
  }
}
