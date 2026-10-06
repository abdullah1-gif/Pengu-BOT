const conversations = new Map();

const MAX_MESSAGES = 10;

function getConversationKey(guildId, userId) {
  return `${guildId}:${userId}`;
}

export function getConversation(guildId, userId) {
  const key = getConversationKey(guildId, userId);

  if (!conversations.has(key)) {
    conversations.set(key, []);
  }

  return conversations.get(key);
}

export function addMessage(guildId, userId, role, content) {
  const history = getConversation(guildId, userId);

  history.push({
    role,
    content,
  });

  if (history.length > MAX_MESSAGES) {
    history.splice(0, history.length - MAX_MESSAGES);
  }
}

export function clearConversation(guildId, userId) {
  const key = getConversationKey(guildId, userId);

  conversations.delete(key);
}