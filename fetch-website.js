import fs from "fs";

const WEBSITE_URL = "https://pengurebels.fun/";

async function fetchWebsite() {
  try {
    console.log("🌐 Fetching Pengu Rebels website...");

    const response = await fetch(WEBSITE_URL);

    if (!response.ok) {
      throw new Error(`Website returned status ${response.status}`);
    }

    const html = await response.text();

    fs.writeFileSync(
      "./knowledge/website-raw.html",
      html,
      "utf-8"
    );

    console.log("✅ Website fetched successfully!");
    console.log(`📄 Saved ${html.length} characters.`);
  } catch (error) {
    console.error("❌ Website fetch failed:", error.message);
  }
}

fetchWebsite();