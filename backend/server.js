const express = require("express");
const cors = require("cors");
require("dotenv").config();
const axios = require("axios");
const mysql = require("mysql2");

const app = express();
app.use(cors());
app.use(express.json());

/* -------------------- DATABASE CONNECTION -------------------- */

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
});

db.connect((err) => {
  if (err) {
    console.error("MySQL connection failed:", err);
  } else {
    console.log("MySQL Connected");
  }
});

/* -------------------- GENERATE SQL ROUTE -------------------- */

app.post("/generate-sql", async (req, res) => {
  try {
    const { question } = req.body;

    if (!question) {
      return res.status(400).json({ error: "Question is required" });
    }

    /* -------------------- STRICT PROMPT -------------------- */

    const prompt = `
You are a strict MySQL query generator.

Database Table: users
Columns: id, name, email, gender, date_of_birth

STRICT RULES:
- Only generate a valid MySQL SELECT query.
- Do NOT use GROUP BY unless explicitly asked.
- Do NOT use COUNT unless explicitly asked.
- Do NOT use LIMIT unless explicitly asked.
- Do NOT add extra conditions.
- If question says "show all data", use SELECT *.
- If question mentions male, use:
  WHERE gender = 'male'
- End query with semicolon.
- Output ONLY SQL.

Question: ${question}

SQL:
`;

    const response = await axios.post("http://localhost:11434/api/generate", {
      model: "tinyllama",
      prompt,
      stream: false
    });

    let content = response.data.response;
    console.log("RAW AI RESPONSE:", content);

    /* -------------------- STRICT SQL EXTRACTION -------------------- */

    const selectMatch = content.match(/select[\s\S]*?;/i);

    if (!selectMatch) {
      return res.status(400).json({
        error: "No valid SELECT query generated."
      });
    }

    let sql = selectMatch[0].trim().replace(/`/g, "");
    let lowerSQL = sql.toLowerCase();
    const lowerQuestion = question.toLowerCase();

    /* -------------------- BASIC SECURITY CHECK -------------------- */

    if (!lowerSQL.startsWith("select")) {
      return res.status(400).json({ error: "Only SELECT queries allowed." });
    }

    if (
      /drop|delete|insert|update|alter|truncate|--|;/i.test(lowerSQL.replace(/select[\s\S]*?;/i, ""))
    ) {
      return res.status(400).json({ error: "Dangerous query detected." });
    }

    /* -------------------- REMOVE UNWANTED CLAUSES -------------------- */

    // Remove GROUP BY if not asked
    if (!lowerQuestion.includes("group")) {
      sql = sql.replace(/group by[\s\S]*?(?=limit|;)/i, "");
    }

    // Remove COUNT if not asked
    if (!lowerQuestion.includes("count")) {
      sql = sql.replace(/count\(\*\)\s*(as\s+\w+)?/i, "*");
    }

    // Remove LIMIT if not asked
    if (!lowerQuestion.includes("limit")) {
      sql = sql.replace(/limit\s+\d+/i, "");
    }

    /* -------------------- ENFORCE MALE RULE PROPERLY -------------------- */

    if (lowerQuestion.includes("male")) {
      sql = "SELECT * FROM users WHERE gender = 'male';";
    }

    console.log("FINAL SQL:", sql);

    res.json({ sql });

  } catch (error) {
    console.error("SERVER ERROR:", error.message);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

/* -------------------- START SERVER -------------------- */

app.listen(5000, () => {
  console.log("Server running on port 5000");
});
