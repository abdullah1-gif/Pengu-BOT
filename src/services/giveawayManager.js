
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_FILE = path.join(__dirname, "../../data/giveaways.json");

export async function loadGiveaways() {
  try {
    return JSON.parse(await fs.readFile(DATA_FILE, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

export async function saveGiveaways(giveaways) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(giveaways, null, 2));
}

export function pickRandomWinners(eligibleUsers, winnerCount) {
  const shuffled = [...new Set(eligibleUsers)].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(winnerCount, shuffled.length));
}

export async function endGiveaway(client, giveaway) {
  if (giveaway.status !== "active") return;

  const guild = await client.guilds.fetch(giveaway.guildId);
  const channel = await guild.channels.fetch(giveaway.channelId);

  if (!channel?.isTextBased()) {
    throw new Error("Giveaway channel not found.");
  }

  const message = await channel.messages.fetch(giveaway.messageId);
  const reaction = message.reactions.cache.find(
    item => item.emoji.name === "🎁"
  );

  let eligibleUsers = [];

  if (reaction) {
    const users = await reaction.users.fetch();

    for (const [userId, user] of users) {
      if (user.bot) continue;

      try {
        const member = await guild.members.fetch(userId);

        if (
          giveaway.requiredRoleId &&
          !member.roles.cache.has(giveaway.requiredRoleId)
        ) {
          continue;
        }

        if (giveaway.requiredLevel !== null) {
          // Level verification will be connected to Pengu's XP system next.
          continue;
        }

        eligibleUsers.push(userId);
      } catch {
        // Skip users who have left the server.
      }
    }
  }

  const winners = pickRandomWinners(
    eligibleUsers,
    giveaway.winnerCount
  );

  giveaway.status = "ended";
  giveaway.winnerIds = winners;
  giveaway.endedAt = Date.now();

  const giveaways = await loadGiveaways();
  const index = giveaways.findIndex(
    item => item.messageId === giveaway.messageId
  );

  if (index !== -1) {
    giveaways[index] = giveaway;
    await saveGiveaways(giveaways);
  }

  if (winners.length) {
    await channel.send(
      `🎉 **Giveaway ended!** Prize: **${giveaway.prize}**\n` +
      `🏆 Winner${winners.length === 1 ? "" : "s"}: ` +
      winners.map(id => `<@${id}>`).join(", ")
    );
  } else {
    await channel.send(
      `🎁 **Giveaway ended!** No eligible entrants for **${giveaway.prize}**.`
    );
  }
}