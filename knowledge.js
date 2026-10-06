import fs from "fs";

const knowledgePath = "./knowledge/project.md";

export function getProjectKnowledge() {
  try {
    return fs.readFileSync(knowledgePath, "utf-8");
  } catch (error) {
    console.error("❌ Could not read project.md:", error.message);
    return "";
  }
}

export function searchKnowledge(keyword) {
  const knowledge = getProjectKnowledge();

  if (!knowledge) {
    return null;
  }

  const lowerKnowledge = knowledge.toLowerCase();
  const lowerKeyword = keyword.toLowerCase();

  if (lowerKnowledge.includes(lowerKeyword)) {
    return knowledge;
  }

  return null;
}

export function getKnowledgeSection(sectionTitle) {
  const knowledge = getProjectKnowledge();

  if (!knowledge) {
    return null;
  }

  const sections = knowledge.split(/^## /gm);

  const section = sections.find((part) =>
    part.toLowerCase().startsWith(sectionTitle.toLowerCase())
  );

  if (!section) {
    return null;
  }

  return `## ${section.trim()}`;
}