import "dotenv/config";
import { Client, GatewayIntentBits, Events } from "discord.js";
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

import {
  loadGiveaways,
  saveGiveaways,
  endGiveaway,
} from "./services/giveawayManager.js";


const AI_COOLDOWN = 10 * 1000;

const aiCooldowns = new Map();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMessageReactions,
  ],
});


const SERVER_STATS_CHANNELS = {
  all: "1539195497376522311",
  members: "1539195501147197491",
  bots: "1539195505165340693",
};

async function updateServerStats(guild) {
  try {
    await guild.members.fetch();

    const totalMembers = guild.memberCount;
    const botCount = guild.members.cache.filter(
      (member) => member.user.bot
    ).size;
    const humanCount = totalMembers - botCount;

    const stats = [
      [SERVER_STATS_CHANNELS.all, `👥 All Pengus: ${totalMembers}`],
      [SERVER_STATS_CHANNELS.members, `👤 Real Rebels: ${humanCount}`],
      [SERVER_STATS_CHANNELS.bots, `🤖 Bots: ${botCount}`],
    ];

    for (const [channelId, name] of stats) {
      const channel = await guild.channels.fetch(channelId);

      if (!channel || !channel.manageable) {
        console.log(`⚠️ Cannot update stats channel: ${channelId}`);
        continue;
      }

      if (channel.name !== name) {
        await channel.setName(name, "Updating server member statistics");
      }
    }

    console.log(
      `📊 Server stats updated: ${totalMembers} total, ${humanCount} humans, ${botCount} bots`
    );
  } catch (error) {
    console.error("❌ Server stats update failed:", error.message);
  }
}


client.on("guildMemberAdd", async (member) => {
  await updateServerStats(member.guild);
});

client.on("guildMemberRemove", async (member) => {
  await updateServerStats(member.guild);
});



client.on("guildMemberAdd", async (member) => {
  await updateServerStats(member.guild);

  try {
    await member.send(
      `🐧 Welcome to Pengu Rebels, ${member.user.username}!\n\n` +
      `To get access to the server, please visit <#${VERIFY_CHANNEL_ID}> ` +
      `and react with ${VERIFY_EMOJI} to receive the **Rebel Access** role.`
    );
  } catch (error) {
    console.log(`⚠️ Could not DM ${member.user.tag}. Their DMs may be closed.`);
  }
});

client.on("shardDisconnect", (event, shardId) => {
  console.log("🔌 Gateway disconnected:", shardId, event.code);
});

client.on("shardReconnecting", (shardId) => {
  console.log("🔄 Gateway reconnecting:", shardId);
});

client.on("shardResume", (shardId, replayedEvents) => {
  console.log(
    "♻️ Gateway resumed:",
    shardId,
    "Replayed events:",
    replayedEvents
  );
});

// ================================
// BOT READY
// ================================

client.once("clientReady", async () => {
  console.log(`🐧 Pengu is online as ${client.user.tag}`);

  const knowledge = getProjectKnowledge();

  console.log("🧠 Pengu Rebels knowledge loaded!");

  
const verifyChannel = await client.channels
  .fetch(VERIFY_CHANNEL_ID)
  .catch(() => null);

if (verifyChannel?.guild) {
  try {
    await setupVerificationMessage(verifyChannel.guild);
  } catch (error) {
    console.error("❌ Verification setup failed:", error.message);
  }
} else {
  console.error("❌ Verification channel not found. Check its ID and bot permissions.");
}

  if (!knowledge) {
    console.log("❌ Knowledge file is empty or could not be loaded.");
  }
  updateServerStats(client.guilds.cache.first());

const giveaways = await loadGiveaways();
  let activeGiveawayCount = 0;

  for (const giveaway of giveaways) {
    if (giveaway.status !== "active") continue;

    activeGiveawayCount++;

    const finishIfActive = async () => {
      try {
        const latestGiveaways = await loadGiveaways();
        const latestGiveaway = latestGiveaways.find(
          item => item.messageId === giveaway.messageId
        );

        if (latestGiveaway?.status === "active") {
          await endGiveaway(client, latestGiveaway);
        }
      } catch (error) {
        console.error(
          `❌ Giveaway ${giveaway.messageId} could not end:`,
          error
        );
      }
    };

    const delay = giveaway.endAt - Date.now();

    if (delay <= 0) {
      await finishIfActive();
    } else {
      setTimeout(finishIfActive, delay);
    }
  }

  console.log(
    `🎁 Active giveaways restored: ${activeGiveawayCount}`
  );

const giveawaysToCheck = await loadGiveaways();
for (const giveaway of giveawaysToCheck) {
  if (giveaway.status !== "active") continue;

  try {
    const channel = await client.channels.fetch(giveaway.channelId);
    const message = await channel.messages.fetch(giveaway.messageId);

    console.log("🔎 OLD GIVEAWAY CHECK:", {
      messageId: message.id,
      channelId: channel.id,
      hasGiveawayReaction: message.reactions.cache.has("🎁"),
    });
  } catch (error) {
    console.log("❌ OLD GIVEAWAY FETCH FAILED:", giveaway.messageId, error.message);
  }
}
});

// ================================
// Verification MESSAGE
// ================================

const VERIFY_CHANNEL_ID = "1539192252016889866";
const REBEL_ACCESS_ROLE_ID = "1538870003426660482";
const VERIFY_EMOJI = "✅";
const VERIFY_MESSAGE_MARKER = "PENGU_REBELS_VERIFY_MESSAGE";


async function setupVerificationMessage(guild) {
  const channel = await guild.channels.fetch(VERIFY_CHANNEL_ID);

  if (!channel || !channel.isTextBased()) {
    throw new Error("Verification channel not found or is not a text channel.");
  }

  const messages = await channel.messages.fetch({ limit: 50 });

  let verifyMessage = messages.find((message) =>
    message.author.id === client.user.id &&
    message.content.includes(VERIFY_MESSAGE_MARKER)
  );

  if (!verifyMessage) {
    verifyMessage = await channel.send({
      content: [
        "🐧 **Welcome to Pengu Rebels!**",
        "",
        "React with ✅ below to verify yourself and receive the **Rebel Access** role.",
        "",
        `||${VERIFY_MESSAGE_MARKER}||`,
      ].join("\n"),
    });
  }

  const reaction = verifyMessage.reactions.cache.find(
    (item) => item.emoji.name === VERIFY_EMOJI
  );

  if (!reaction) {
    await verifyMessage.react(VERIFY_EMOJI);
  }

  console.log("✅ Verification message is ready.");
}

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

// ROLE & FREE MINT CRITERIA ANNOUNCEMENT
if (
  message.mentions.has(client.user) &&
  /\b(criteria|requirements|free mint|og rebel|pengu-list|\bwl\b)\b/i.test(message.content) &&
  /\b(what|which|exact|tell|explain|how)\b/i.test(message.content)
) {
  await message.channel.send(
    `🐧 **PENGU REBELS — ROLE & FREE MINT CRITERIA**\n\n` +

    `🚨 **IMPORTANT: VERIFY YOURSELF FIRST!**\n` +
    `Before earning XP, go to <#1565673329312931840> and complete verification by using !verify command. XP eligibility starts after successful verification.\n\n` +

    `🎁 **1. FREE MINT**\n` +
    `• Level: **10**\n` +
    `• Active Days: **21 days**\n` +
    `• Completed Quests: **20**\n\n` +

    `🏆 **2. OG REBEL**\n` +
    `• Level: **8**\n` +
    `• Active Days: **14 days**\n` +
    `• Completed Quests: **12**\n\n` +

    `🐧 **3. PENGU-LIST (WL)**\n` +
    `• Level: **3**\n` +
    `• Active Days: **5 days**\n` +
    `• Completed Quests: **7**\n\n` +

    `📌 **IMPORTANT RULES**\n` +
    `• An active day only counts when an eligible message successfully earns XP.\n` +
    `• Free Mint winners are selected by an admin.\n` +
    `• Free Mint is subject to a maximum cap of **300 awards**.\n` +
    `• Meeting the requirements does not automatically guarantee a Free Mint award. Final selection is made by the admin.\n\n` +

    `🔥 Stay active, earn XP, complete quests, and keep building the rebellion!\n` +
    `**Good luck, Rebels! 🐧**`
  );

  return;
}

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

const giveawayQuestion =
  /\b(how many|number of|count of|how much)\b/i.test(message.content) &&
  /\b(giveaways?|running|active|currently)\b/i.test(message.content);

if (giveawayQuestion && message.guild) {
  try {
    const giveaways = await loadGiveaways();

    const activeCount = giveaways.filter(
      giveaway =>
        giveaway.status === "active" &&
        giveaway.guildId === message.guild.id &&
        giveaway.channelId === message.channel.id
    ).length;

    await message.reply(
      `🎁 There ${activeCount === 1 ? "is" : "are"} **${activeCount} active giveaway${activeCount === 1 ? "" : "s"}** in this channel.`
    );

    return;
  } catch (error) {
    console.error("❌ Could not count active giveaways:", error);
  }
}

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


client.on(Events.MessageReactionAdd, async (reaction, user) => {
  try {
    if (user.bot) return;

    if (reaction.message.partial) {
      await reaction.message.fetch();
    }

    if (reaction.message.channelId !== VERIFY_CHANNEL_ID) return;
    if (reaction.message.author?.id !== client.user.id) return;
    if (!reaction.message.content.includes(VERIFY_MESSAGE_MARKER)) return;
    if (reaction.emoji.name !== VERIFY_EMOJI) return;

    const guild = reaction.message.guild;
    if (!guild) return;

    const member = await guild.members.fetch(user.id);
    const role = await guild.roles.fetch(REBEL_ACCESS_ROLE_ID);

    if (!role) {
      console.error("❌ Rebel Access role not found.");
      return;
    }

    if (!member.roles.cache.has(role.id)) {
      await member.roles.add(role, "Completed Pengu Rebels verification");
    }

    // Remove only the member's reaction; keep Pengu's ✅ reaction.
    await reaction.users.remove(user.id);

    console.log(`✅ ${user.tag} verified and received Rebel Access.`);
  } catch (error) {
    console.error("❌ Verification reaction failed:", error.message);
  }
});

console.log("🧪 Giveaway reaction listener is being registered.");

client.on(Events.MessageReactionAdd, async (reaction, user) => {
  console.log("🧪 REACTION HANDLER ENTERED");
  try {

console.log(
  "🧪 REACTION EVENT FIRED:",
  reaction.emoji.name,
  "Message:",
  reaction.message.id,
  "User:",
  user.tag
);

    if (user.bot) return;

    if (reaction.message.partial) {
      await reaction.message.fetch();
    }

console.log(
  "🔎 Reaction message fetched:",
  reaction.message.id,
  "Guild:",
  reaction.message.guildId
);

    const giveaways = await loadGiveaways();

    const giveaway = giveaways.find(
      item =>
        item.messageId === reaction.message.id &&
        item.status === "active"
    );

    if (reaction.emoji.name !== "🎁") return;

if (!giveaway) {
  console.log("⚠️ Reaction received, but no active giveaway matched:", reaction.message.id);
  return;
}

    console.log(`🎁 Giveaway entry reaction received from ${user.tag}.`);
  } catch (error) {
    console.error("❌ Giveaway reaction handler failed:", error.message);
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === "giveaway") {
    try {
      const giveawayCommand = (await import("./commands/giveaway.js")).default;
      await giveawayCommand.execute(interaction);
    } catch (error) {
      console.error("❌ Slash command failed:", error);

      const reply = {
        content: "❌ Pengu couldn't run this command. Check the hosting logs.",
        ephemeral: true,
      };

      if (interaction.deferred || interaction.replied) {
        await interaction.followUp(reply).catch(() => {});
      } else {
        await interaction.reply(reply).catch(() => {});
      }
    }
  }
});

// ================================
// LOGIN
// ================================

client.login(process.env.DISCORD_TOKEN);