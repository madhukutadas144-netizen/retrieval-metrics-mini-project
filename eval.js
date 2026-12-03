const fs = require("fs");
const path = require("path");

const testSet = fs.readFileSync(
  path.join(__dirname, "test-set.csv"), "utf8"
);

const searchResults = JSON.parse(
  fs.readFileSync(path.join(__dirname, "search-results.json"), "utf8")
);

function parseCSV(content) {
  const lines = content.trim().split(/\r?\n/);
  const headers = lines[0].split(",");
  const queryIndex = headers.indexOf("query");
  const idsIndex = headers.indexOf("correct_post_ids");

  return lines.slice(1).map(line => {
    const values = line.split(",");
    return {
      query: values[queryIndex].trim(),
      correct_post_ids: values[idsIndex].split(";").map(id => id.trim())
    };
  });
}

function reciprocalRank(results, correctIds) {
  for (let i = 0; i < results.length; i++) {
    const id = String(
      typeof results[i] === "object"
        ? results[i].post_id
        : results[i]
    );

    if (correctIds.includes(id)) {
      return 1 / (i + 1);
    }
  }
  return 0;
}

function getRank(results, correctIds) {
  for (let i = 0; i < results.length; i++) {
    const id = String(
      typeof results[i] === "object"
        ? results[i].post_id
        : results[i]
    );

    if (correctIds.includes(id)) return i + 1;
  }
  return "miss";
}

const queries = parseCSV(testSet);
const keywordRR = [];
const semanticRR = [];
let keywordHits = 0;
let semanticHits = 0;

console.log("| Query | Keyword rank | Semantic rank |");
console.log("|---|---:|---:|");

for (const item of queries) {
  const results = searchResults[item.query];

  if (!results) {
    throw new Error("Missing search results for: " + item.query);
  }

  const keyword = results.keyword || [];
  const semantic = results.semantic || [];

  const kRR = reciprocalRank(keyword, item.correct_post_ids);
  const sRR = reciprocalRank(semantic, item.correct_post_ids);

  keywordRR.push(kRR);
  semanticRR.push(sRR);

  if (kRR > 0) keywordHits++;
  if (sRR > 0) semanticHits++;

  console.log(
    `| ${item.query} | ${getRank(keyword, item.correct_post_ids)} | ${getRank(semantic, item.correct_post_ids)} |`
  );
}

const average = values =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

console.log(
  `| **Summary** | **MRR ${average(keywordRR).toFixed(2)} · Recall@10 ${(keywordHits / queries.length).toFixed(2)}** | **MRR ${average(semanticRR).toFixed(2)} · Recall@10 ${(semanticHits / queries.length).toFixed(2)}** |`
);
