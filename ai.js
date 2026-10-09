
import { askAI as askOllama } from "./ai-ollama.js";
import { askAI as askGroq } from "./ai-groqbackup.js";

export async function askAI(
  question,
  knowledge,
  conversationHistory = []
) {
  try {
    console.log("🐧 Trying Ollama Cloud...");

    const answer = await askOllama(
      question,
      knowledge,
      conversationHistory
    );

    if (answer && answer.trim()) {
      console.log("✅ Ollama Cloud replied.");
      return answer;
    }

    throw new Error("Ollama Cloud returned an empty answer.");
  } catch (error) {
    console.error(
      "⚠️ Ollama Cloud failed; switching to Groq:",
      error.message
    );

    const answer = await askGroq(
      question,
      knowledge,
      conversationHistory
    );

    console.log("✅ Groq fallback replied.");
    return answer;
  }
}
