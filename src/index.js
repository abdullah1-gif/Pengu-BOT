import "dotenv/config";
import { Client, GatewayIntentBits } from "discord.js";
import {
  getProjectKnowledge,
  searchKnowledge,
  getKnowledgeSection,
} from "../knowledge.js";
import { askAI } from "../ai.js";
import {
  getConversation,
  addMessage,
  clearConversation,
} from "../conversation.js";
import fs from "fs";

const AI_COOLDOWN = 10 * 1000;

const aiCooldowns = new Map();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

// ================================
// BOT READY
// ================================

client.once("clientReady", () => {
  console.log(`🐧 Pengu is online as ${client.user.tag}`);

  const knowledge = getProjectKnowledge();

  console.log("🧠 Pengu Rebels knowledge loaded!");

  if (!knowledge) {
    console.log("❌ Knowledge file is empty or could not be loaded.");
  }
});

// ================================
// WELCOME MESSAGE
// ================================

client.on("guildMemberAdd", async (member) => {
  const channel = member.guild.channels.cache.get(
    "1538866129143861248"
  );

  if (!channel) {
    console.log("❌ Welcome channel not found.");
    return;
  }

  await channel.send(
    `🎉 Welcome to Pengu Rebels, ${member}! 🐧🔥\n\n` +
    `We're happy to have you here! 💙\n` +
    `Make yourself comfortable and enjoy the community.\n\n` +
    `Welcome to the Rebels! 🐧🚀`
  );

  console.log(`👋 Welcomed ${member.user.tag}`);
});

// ================================
// MESSAGE SYSTEM
// ================================

client.on("messageCreate", async (message) => {
  if (message.author.bot) return;

  const content = message.content
    .toLowerCase()
    .replace(/[!,.?]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  console.log(`${message.author.tag}: ${message.content}`);

    // PENGU REBELS KNOWLEDGE
  if (
    content.includes("what is pengu rebels") ||
    content.includes("what are pengu rebels") ||
    content.includes("tell me about pengu rebels") ||
    content.includes("what is pengu")
  ) {
    await message.channel.send(
      "🐧 **Pengu Rebels** is a community-driven NFT collection built on the **Hedera blockchain**.\n\n" +
      "The project is centered around **individuality, creativity, community, and the freedom to build something different in Web3.** 🔥\n\n" +
      "Each Pengu has its own identity through different traits, styles, and personalities."
    );

    return;
  }

  // BLOCKCHAIN
  if (
    content.includes("what blockchain") ||
    content.includes("which blockchain") ||
    content.includes("what chain")
  ) {
    await message.channel.send(
      "⛓️ **Pengu Rebels is built on the Hedera blockchain.** 🐧🔥"
    );

    return;
  }

  // COLLECTION
  if (
    content.includes("what is the collection") ||
    content.includes("tell me about the collection") ||
    content.includes("pengu collection")
  ) {
    await message.channel.send(
      "🐧 **The Pengu Rebels collection** features different Rebels with unique looks, traits, styles, and personalities.\n\n" +
      "Traits can include outfits, accessories, expressions, and different visual identities."
    );

    return;
  }

  // TRAITS
  if (
    content.includes("what are the traits") ||
    content.includes("what traits") ||
    content.includes("pengu traits")
  ) {
    await message.channel.send(
      "🎨 Pengu Rebels can have different **traits, outfits, accessories, expressions, and personalities**, giving each Rebel its own identity."
    );

    return;
  }

  // PROJECT PHILOSOPHY
  if (
    content.includes("project philosophy") ||
    content.includes("what does pengu rebels stand for") ||
    content.includes("what does pengu rebels believe")
  ) {
    await message.channel.send(
      "🔥 **Pengu Rebels is about being different, being creative, being weird, building something different, exploring Web3, and being part of the community.** 🐧"
    );

    return;
  }

  // OFFICIAL WEBSITE
  if (
    content.includes("official website") ||
    content.includes("pengu rebels website") ||
    content.includes("website")
  ) {
    await message.channel.send(
      "🌐 **Official Pengu Rebels Website:**\nhttps://pengurebels.fun/"
    );

    return;
  }

    // GREETINGS
  const gmMessages = [
  "Good morning, Rebel! ☀️🐧 Hope you're ready to cause some trouble today!",
  "Morning, Rebel! ☀️🐧 Let's make today a good one!",
  "Good morning! 🐧☀️ The rebellion is awake!",
];

const gnMessages = [
  "Good night, Rebel! 🌙🐧 Rest up and recharge!",
  "Night, Rebel! 🌙🐧 See you in the rebellion tomorrow!",
  "Good night! 🐧🌙 Time to power down and recharge.",
];

const dayMessages = {
  monday: "Happy Monday, Rebels! 🐧🔥 New week, new rebellion!",
  tuesday: "Happy Tuesday, Rebel! 🐧🔥 Keep the energy going!",
  wednesday: "Happy Wednesday! 🐧💙 Halfway through the week!",
  thursday: "Happy Thursday, Rebels! 🐧🔥 Almost there!",
  friday: "Happy Friday, Rebel! 🐧🎉 Weekend energy is here!",
  saturday: "Happy Saturday! 🐧🔥 Time to enjoy the rebellion!",
  sunday: "Happy Sunday, Rebels! 🐧💙 Recharge and get ready for another week!",
};

const randomMessage = (messages) =>
  messages[Math.floor(Math.random() * messages.length)];

// GM
if (
  content.startsWith("good morning") ||
  content === "gm" ||
  content.startsWith("gm ")
) {
  await message.channel.send({
    content: randomMessage(gmMessages),
    files: ["./assets/greetings/gm.png"],
  });
  return;
}

// GN
if (
  content.startsWith("good night") ||
  content === "gn" ||
  content.startsWith("gn ")
) {
  await message.channel.send({
    content: randomMessage(gnMessages),
    files: ["./assets/greetings/gn.png"],
  });
  return;
}

// Morning
if (content === "morning" || content.startsWith("morning ")) {
  await message.channel.send({
    content: randomMessage(gmMessages),
    files: ["./assets/greetings/gm.png"],
  });
  return;
}

// Days
for (const [day, response] of Object.entries(dayMessages)) {
  if (
    content.startsWith(`happy ${day}`) ||
    content.startsWith(`good ${day}`)
  ) {
    await message.channel.send(response);
    return;
  }
}

// Weekend
if (
  content.startsWith("happy weekend") ||
  content.startsWith("good weekend")
) {
  await message.channel.send(
    "Happy weekend, Rebels! 🐧🔥 Enjoy it and keep the rebellion going!"
  );
  return;
}

  // GOOD MORNING
    // GOOD MORNING
  if (
    content === "gm" ||
    content === "good morning" ||
    content === "morning" ||
    content === "gm pengu" ||
    content === "good morning pengu"
  ) {
    await message.channel.send({
      content: randomMessage(gmMessages),
      files: ["./assets/greetings/gm.png"],
    });

    return;
  }

  // GOOD NIGHT
  if (
    content === "gn" ||
    content === "good night" ||
    content === "night" ||
    content === "gn pengu" ||
    content === "good night pengu"
  ) {
    await message.channel.send({
      content: randomMessage(gnMessages),
      files: ["./assets/greetings/gn.png"],
    });

    return;
  }

  // DAY GREETINGS
  for (const [day, response] of Object.entries(dayMessages)) {
    if (
      content === `happy ${day}` ||
      content === `good ${day}` ||
      content === `${day}` ||
      content === `happy ${day} pengu`
    ) {
      await message.channel.send(response);
      return;
    }
  }

  // OWNER STATUS COMMAND
  if (content === "status") {
    if (message.author.id !== process.env.OWNER_ID) {
      await message.reply(
        "🐧 Sorry Rebel, this command is only available to the bot owner."
      );
      return;
    }

    const uptime = Math.floor(process.uptime());

    const days = Math.floor(uptime / 86400);
    const hours = Math.floor((uptime % 86400) / 3600);
    const minutes = Math.floor((uptime % 3600) / 60);

    await message.reply(
      `🐧 **Pengu Status**\n\n` +
      `🟢 Bot: Online\n` +
      `🤖 User: ${client.user.tag}\n` +
      `🏠 Servers: ${client.guilds.cache.size}\n` +
      `⏱️ Uptime: ${days}d ${hours}h ${minutes}m`
    );

    return;
  }

  // OWNER RELOAD COMMAND
  if (content === "reload") {
    if (message.author.id !== process.env.OWNER_ID) {
      await message.reply(
        "🐧 Sorry Rebel, this command is only available to the bot owner."
      );
      return;
    }

    try {
      const knowledge = getProjectKnowledge();

      if (!knowledge) {
        await message.reply(
          "❌ Knowledge reload failed. The knowledge file is empty or unavailable."
        );
        return;
      }

      await message.reply(
        "🧠 Pengu Rebels knowledge reloaded successfully! 🐧🔥"
      );

      console.log("🧠 Knowledge manually reloaded by owner.");
    } catch (error) {
      console.error("❌ RELOAD ERROR:", error.message);

      await message.reply(
        "❌ Knowledge reload failed. Check the console for details."
      );
    }

    return;
  }

  // OWNER HELP COMMAND
if (content === "help") {
  if (message.author.id !== process.env.OWNER_ID) {
    await message.reply(
      "🐧 Sorry Rebel, this command is only available to the bot owner."
    );
    return;
  }

  await message.reply(
  `🐧 **Pengu Owner Controls**\n\n` +
  `\`!status\` — Check bot status and uptime\n` +
  `\`!reload\` — Reload project knowledge\n` +
  `\`!knowledge\` — Check knowledge status\n` +
  `\`!clear\` — Clear your AI conversation memory\n` +
  `\`!help\` — Show owner controls`
);

  return;
}

// OWNER CLEAR CONVERSATION COMMAND
if (content === "clear") {
  if (message.author.id !== process.env.OWNER_ID) {
    await message.reply(
      "🐧 Sorry Rebel, this command is only available to the bot owner."
    );
    return;
  }

  clearConversation(
  message.guild.id,
  message.author.id
);

  await message.reply(
    "🧠 Conversation memory cleared successfully! 🐧🔥"
  );

  return;
}

// OWNER KNOWLEDGE STATUS COMMAND
if (content === "knowledge") {
  if (message.author.id !== process.env.OWNER_ID) {
    await message.reply(
      "🐧 Sorry Rebel, this command is only available to the bot owner."
    );
    return;
  }

  try {
    const projectKnowledge = getProjectKnowledge();

    const websiteKnowledge = fs.readFileSync(
      "./knowledge/website-clean.md",
      "utf-8"
    );

    const projectStatus = projectKnowledge.trim()
      ? "🟢 Loaded"
      : "🔴 Empty";

    const websiteStatus = websiteKnowledge.trim()
      ? "🟢 Loaded"
      : "🔴 Empty";

    await message.reply(
      `🧠 **Pengu Knowledge Status**\n\n` +
      `📚 Project knowledge: ${projectStatus}\n` +
      `🌐 Website knowledge: ${websiteStatus}`
    );
  } catch (error) {
    console.error("❌ KNOWLEDGE STATUS ERROR:", error.message);

    await message.reply(
      "❌ Could not check knowledge status."
    );
  }

  return;
}

// DISCORD CHANNEL CONTEXT
async function getMentionedChannelContext(message) {
  const mentionedChannel = message.mentions.channels.first();

  if (!mentionedChannel) {
    return null;
  }

  try {
    const userText = message.content.toLowerCase();

    let messageLimit = 10;

    if (
      userText.includes("latest announcement") ||
      userText.includes("latest message") ||
      userText.includes("newest announcement") ||
      userText.includes("newest message")
    ) {
      messageLimit = 1;
    } else if (
      userText.includes("latest announcements") ||
      userText.includes("recent announcements") ||
      userText.includes("recent messages")
    ) {
      messageLimit = 3;
    }

    const messages = await mentionedChannel.messages.fetch({
      limit: messageLimit,
    });

    const sortedMessages = [...messages.values()]
      .sort((a, b) => b.createdTimestamp - a.createdTimestamp);

    if (sortedMessages.length === 0) {
      return `The channel #${mentionedChannel.name} has no recent messages available.`;
    }

    const channelMessages = sortedMessages
  .map((msg) => {
    const author = msg.author?.username || "Unknown User";

    const messageDate = new Date(
      msg.createdTimestamp
    ).toLocaleString("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Karachi",
    });

    const content = msg.content?.trim();

    if (!content) {
      return `[${messageDate}] [${author}] [No text content]`;
    }

    return `[${messageDate}] [${author}] ${content}`;
  })
  .join("\n\n");

    return `
DISCORD CHANNEL CONTEXT

Channel: #${mentionedChannel.name}

The user asked about the latest/recent activity in this channel.

Only use the following ${sortedMessages.length} most recent message(s):

${channelMessages}
`;
  } catch (error) {
    console.error(
      `❌ Could not read channel #${mentionedChannel.name}:`,
      error.message
    );

    return `I could not access the recent messages from #${mentionedChannel.name}.`;
  }
}

    // AI CHAT
let isReplyToPengu = false;

if (message.reference?.messageId) {
  try {
    const referencedMessage = await message.fetchReference();

    if (referencedMessage.author.id === client.user.id) {
      isReplyToPengu = true;
    }
  } catch (error) {
    console.log("⚠️ Could not fetch referenced message.");
  }
}

const isQuestion =
  isReplyToPengu ||
  message.mentions.has(client.user) ||
  message.content.trim().endsWith("?") ||
  message.mentions.channels.size > 0 ||
  content.startsWith("tell me") ||
  content.startsWith("explain") ||
  content.startsWith("what is") ||
  content.startsWith("what are") ||
  content.startsWith("who is") ||
  content.startsWith("how does") ||
  content.startsWith("how do") ||
  content.startsWith("why") ||
  content.startsWith("can you") ||
  content.startsWith("could you") ||
  content.startsWith("do you") ||
  content.startsWith("does") ||
  content.startsWith("is") ||
  content.startsWith("are") ||
  content.includes("pengu rebels") ||
  content.includes("pengu collection") ||
  content.includes("pengu") ||
  content.includes("penguin") ||
  content.includes("hedera") ||
  content.includes("nft") ||
  content.includes("collection") ||
  content.includes("project") ||
  content.includes("rebel") ||
  content.includes("traits") ||
  content.includes("outfits") ||
  content.includes("accessories") ||
  content.includes("community") ||
  content.includes("web3") ||
  content.includes("blockchain") ||
  content.includes("mint") ||
  content.includes("supply") ||
  content.includes("roadmap") ||
  content.includes("utility");

const userId = message.author.id;
const now = Date.now();

const lastAIRequest = aiCooldowns.get(userId);

if (lastAIRequest && now - lastAIRequest < AI_COOLDOWN) {
  const remainingSeconds = Math.ceil(
    (AI_COOLDOWN - (now - lastAIRequest)) / 1000
  );

  await message.channel.send(
    `🐧 Easy Rebel! Give me ${remainingSeconds}s before asking me another question.`
  );

  return;
}

aiCooldowns.set(userId, now);

  if (isQuestion) {
    try {
      const knowledge = getProjectKnowledge();

await message.channel.sendTyping();

const history = getConversation(
  message.guild.id,
  message.author.id
);

const channelContext = await getMentionedChannelContext(message);

const aiQuestion = channelContext
  ? `${message.content}\n\n${channelContext}`
  : message.content;

const answer = await askAI(
  aiQuestion,
  knowledge,
  history
);

      if (answer) {
  addMessage(
  message.guild.id,
  message.author.id,
  "user",
  message.content
);

  addMessage(
  message.guild.id,
  message.author.id,
  "assistant",
  answer
);

  await message.channel.send(answer);
}
    } catch (error) {
      console.error("❌ AI ERROR:", error.message);

      await message.channel.send(
        "🐧 Sorry Rebel, I couldn't process that right now."
      );
    }

    return;
  }

});

// ================================
// LOGIN
// ================================

client.login(process.env.DISCORD_TOKEN);