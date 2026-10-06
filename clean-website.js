import fs from "fs";
import * as cheerio from "cheerio";

const inputPath = "./knowledge/website-raw.html";
const outputPath = "./knowledge/website-clean.md";

try {
  console.log("🧹 Cleaning website HTML...");

  const html = fs.readFileSync(inputPath, "utf-8");
  const $ = cheerio.load(html);

  // Remove unnecessary website elements
  $("script, style, noscript, svg").remove();

  // Get readable text
  const text = $("body")
    .text()
    .replace(/\s+/g, " ")
    .trim();

  fs.writeFileSync(
    outputPath,
    `# Pengu Rebels — Website Content\n\n${text}\n`,
    "utf-8"
  );

  console.log("✅ Website cleaned successfully!");
  console.log(`📄 Saved ${text.length} characters.`);
} catch (error) {
  console.error("❌ Cleaning failed:", error.message);
}