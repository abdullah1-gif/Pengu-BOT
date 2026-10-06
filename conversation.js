const conversations = new Map();

const MAX_MESSAGES = 10;

export function getConversation(userId) {
  if (!conversations.has(userId)) {
    conversations.set(userId, []);
  }

  return conversations.get(userId);
}

export function addMessage(userId, role, content) {
  const history = getConversation(userId);

  history.push({
    role,
    content,
  });

  if (history.length > MAX_MESSAGES) {
    history.splice(0, history.length - MAX_MESSAGES);
  }
}

export function clearConversation(userId) {
  conversations.delete(userId);
}