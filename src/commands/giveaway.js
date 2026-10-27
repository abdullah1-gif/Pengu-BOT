import {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  MessageFlags,
} from "discord.js";

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { endGiveaway } from "../services/giveawayManager.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_FILE = path.join(__dirname, "../../data/giveaways.json");

const ENTRY_EMOJI = "🎁";
const DEFAULT_DURATION = 24;

async function loadGiveaways() {
  try {
    return JSON.parse(await fs.readFile(DATA_FILE, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

async function saveGiveaways(giveaways) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(giveaways, null, 2));
}

export default {
  data: new SlashCommandBuilder()
    .setName("giveaway")
    .setDescription("Create a Pengu Rebels giveaway")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption(option =>
      option
        .setName("prize")
        .setDescription("What is the prize?")
        .setRequired(true)
    )
    .addIntegerOption(option =>
      option
        .setName("winners")
        .setDescription("Number of winners")
        .setMinValue(1)
        .setMaxValue(20)
        .setRequired(true)
    )
    .addIntegerOption(option =>
      option
        .setName("duration")
        .setDescription("Duration in hours (default: 24)")
        .setMinValue(1)
        .setMaxValue(720)
        .setRequired(false)
    )
    .addStringOption(option =>
      option
        .setName("image")
        .setDescription("Optional image URL")
        .setRequired(false)
    )
    .addRoleOption(option =>
      option
        .setName("required-role")
        .setDescription("Role required to enter")
        .setRequired(false)
    )
    .addIntegerOption(option =>
      option
        .setName("required-level")
        .setDescription("Minimum Pengu level required")
        .setMinValue(0)
        .setMaxValue(1000)
        .setRequired(false)
    ),

  async execute(interaction) {
    console.log("🎁 GIVEAWAY COMMAND RECEIVED");

    if (
      !interaction.inGuild() ||
      !interaction.memberPermissions?.has(
        PermissionFlagsBits.ManageGuild
      )
    ) {
      return interaction.reply({
        content: "❌ You need the Manage Server permission to create giveaways.",
        flags: MessageFlags.Ephemeral,
      });
    }

    const prize = interaction.options.getString("prize", true);
    const winnerCount = interaction.options.getInteger("winners", true);
    const durationHours =
      interaction.options.getInteger("duration") ?? DEFAULT_DURATION;
    const image = interaction.options.getString("image");
    const requiredRole = interaction.options.getRole("required-role");
    const requiredLevel = interaction.options.getInteger("required-level");

    if (image && !/^https?:\/\/\S+$/i.test(image)) {
      return interaction.reply({
        content: "❌ Please provide a valid HTTP or HTTPS image URL.",
        flags: MessageFlags.Ephemeral,
      });
    }

    await interaction.deferReply({
      flags: MessageFlags.Ephemeral,
    });

    const endAt = Date.now() + durationHours * 60 * 60 * 1000;

    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle("🎁 PENGU REBELS GIVEAWAY")
      .setDescription(
        `**Prize:** ${prize}\n\n` +
        `**Winners:** ${winnerCount}\n` +
        `**Ends:** <t:${Math.floor(endAt / 1000)}:F> ` +
        `(<t:${Math.floor(endAt / 1000)}:R>)\n` +
        `**Hosted by:** ${interaction.user}\n` +
        `**Required role:** ${
          requiredRole ? `<@&${requiredRole.id}>` : "None"
        }\n` +
        `**Required level:** ${requiredLevel ?? "None"}\n\n` +
        `React with ${ENTRY_EMOJI} to enter!`
      )
      .setTimestamp(new Date(endAt))
      .setFooter({ text: "Pengu Rebels • Giveaway" });

    if (image) embed.setImage(image);

    try {
      const giveawayMessage = await interaction.channel.send({
        embeds: [embed],
        allowedMentions: { parse: [] },
      });

      await giveawayMessage.react(ENTRY_EMOJI);

      const giveaways = await loadGiveaways();

      const giveaway = {
        guildId: interaction.guildId,
        channelId: interaction.channelId,
        messageId: giveawayMessage.id,
        hostId: interaction.user.id,
        prize,
        winnerCount,
        endAt,
        requiredRoleId: requiredRole?.id ?? null,
        requiredLevel,
        status: "active",
      };

      giveaways.push(giveaway);
      await saveGiveaways(giveaways);

      // Schedule the giveaway to end automatically.
      setTimeout(async () => {
        try {
          const currentGiveaways = await loadGiveaways();
          const currentGiveaway = currentGiveaways.find(
            item => item.messageId === giveaway.messageId
          );

          if (currentGiveaway?.status === "active") {
            await endGiveaway(interaction.client, currentGiveaway);
          }
        } catch (error) {
          console.error("❌ Giveaway timer failed:", error);
        }
      }, Math.max(0, endAt - Date.now()));

      await interaction.editReply(
        `✅ Giveaway created in <#${interaction.channelId}>! ` +
        `It ends in ${durationHours} hour(s).`
      );

      console.log(`✅ Giveaway created: ${giveaway.messageId}`);
    } catch (error) {
      console.error("❌ Giveaway creation failed:", error);

      await interaction.editReply({
        content:
          "❌ I couldn't create the giveaway. Check the hosting logs and Pengu's channel permissions.",
      }).catch(() => {});
    }
  },
};