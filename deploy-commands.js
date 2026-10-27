
import "dotenv/config";
import { REST, Routes } from "discord.js";
import giveawayCommand from "./src/commands/giveaway.js";

const commands = [
  giveawayCommand.data.toJSON(),
];

const rest = new REST({ version: "10" }).setToken(
  process.env.DISCORD_TOKEN
);

async function deployCommands() {
  try {
    console.log("🔄 Registering Pengu Rebels slash commands...");

    await rest.put(
      Routes.applicationGuildCommands(
        process.env.DISCORD_CLIENT_ID,
        process.env.DISCORD_GUILD_ID
      ),
      { body: commands }
    );

    console.log("✅ Slash commands registered successfully!");
  } catch (error) {
    console.error("❌ Failed to register slash commands:", error);
  }
}

deployCommands();