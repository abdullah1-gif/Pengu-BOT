
import { askAI } from "./ai-ollama.js";
import { getProjectKnowledge } from "./knowledge.js";

try {
  console.log("🐧 Testing Pengu with Ollama Cloud...\n");

  const knowledge = getProjectKnowledge();

  const answer = await askAI(
    "What is Pengu Rebels? Answer in 2 short sentences.",
    knowledge
  );

  console.log("Pengu:", answer);
} catch (error) {
  console.error("❌ Test failed:", error.message);
}
