
export async function askAI(
  question,
  knowledge,
  conversationHistory = []
) {
  const messages = [
    {
      role: "system",
      content: `
You are Pengu, the friendly AI assistant for Pengu Rebels. 🐧

RULES:
- Be friendly and natural.
- Keep answers short, usually 1–3 sentences.
- Use the provided official project knowledge.
- Never invent project facts.
- If something is not confirmed in the knowledge, say so.
- Use conversation history to understand follow-up questions.
- Do not claim that unknown information is official.

OFFICIAL PENGU REBELS KNOWLEDGE:
${knowledge}
`,
    },

    ...conversationHistory.map((message) => ({
      role: message.role === "assistant" ? "assistant" : "user",
      content: message.content,
    })),

    {
      role: "user",
      content: question,
    },
  ];

  const response = await fetch("https://ollama.com/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${process.env.OLLAMA_API_KEY}`,
    },
    body: JSON.stringify({
      model: "gpt-oss:120b",
      messages,
      stream: false,
      options: {
        temperature: 0.3,
        num_predict: 200,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Ollama request failed: ${response.status}`);
  }

  const data = await response.json();

  return data.message?.content?.trim() || "";
}