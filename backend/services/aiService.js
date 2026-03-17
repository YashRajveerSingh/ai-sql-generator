const axios = require("axios");

async function generateSQL(question) {
  const prompt = `
You are a strict MySQL query generator.
Table: users (id, name, email, gender, date_of_birth)
Only output valid SELECT query.
Question: ${question}
SQL:
`;

  const response = await axios.post(process.env.AI_API_URL, {
    model: "tinyllama",
    prompt,
    stream: false
  });

  const content = response.data.response;

  const match = content.match(/select[\s\S]*?;/i);

  if (!match) {
    throw new Error("Invalid SQL generated");
  }

  return match[0].trim().replace(/`/g, "");
}

module.exports = { generateSQL };