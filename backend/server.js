const express = require("express");
const cors = require("cors");
require("dotenv").config();
const axios = require("axios");
const mysql = require("mysql2");

/*  Create express app ---------------------------------  
express()- create server
cors()- allow cross-origin
express.json() - parse JSON body
 */
const app = express();
app.use(cors());
app.use(express.json());

/* -------------------- DATABASE CONNECTION -------------------- */
// Create MySQL connection using environment variables for security

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
});

// Connect to MySQL and log success or error
db.connect((err) => {
  if (err) {
    console.error("MySQL connection failed:", err);
  } else {
    console.log("MySQL Connected");
  }
});

/* -------------------- GENERATE SQL ROUTE -------------------- */
// This route receives a question, generates a SQL query using the AI model,
//  and returns the SQL after strict validation and extraction.

app.post("/generate-sql", async (req, res) => {
  try {
    const { question } = req.body;

    if (!question) {
      return res.status(400).json({ error: "Question is required" });
    }

    /* -------------------- STRICT PROMPT -------------------- */

    //I use prompt engineering to constrain the LLM and reduce unsafe SQL generation.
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

//This sends request to  Ollama running locally.


    const response = await axios.post("http://localhost:11434/api/generate", {
      model: "tinyllama",
      prompt,
      stream: false
    });

    let content = response.data.response;
    console.log("RAW AI RESPONSE:", content);

    /* -------------------- STRICT SQL EXTRACTION -------------------- */

    // I use regex to extract only the first valid SELECT statement from the AI response.
    const selectMatch = content.match(/select[\s\S]*?;/i);

    if (!selectMatch) {
      return res.status(400).json({
        error: "No valid SELECT query generated."
      });
    }

    // Clean and prepare the SQL for final validation.
    let sql = selectMatch[0].trim().replace(/`/g, "");
    let lowerSQL = sql.toLowerCase();
    const lowerQuestion = question.toLowerCase();

    /* -------------------- BASIC SECURITY CHECK -------------------- */

    // Ensure it starts with SELECT and does not contain dangerous keywords outside 
    // 
    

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

    //This overrides AI completely. Because AI sometimes misbehaves. So you enforce 
    // strict rule manually .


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








/* 
        I built an AI-powered backend system that converts natural language
         questions into secure MySQL SELECT queries.

         * AI-Assisted Query Generation with Secure Validation Layer
        
 The system uses:-------------------------------

1. Express.js for REST API

2. MySQL for database

3. TinyLlama (via Ollama) as local LLM

4. Prompt engineering to restrict SQL generation

------------Regex-based sanitization for security----------------

==>> I implemented validation layers to ensure:

* Only SELECT queries are allowed

* No destructive SQL commands are executed

* AI output is sanitized before use

*/


/*
--------------------   🏗️ Architecture Flow    ---------------------------------


Frontend
   ↓                          
POST /generate-sql
   ↓
Backend (Express)
   ↓
Prompt sent to LLM
   ↓
LLM generates SQL
   ↓
Regex validation layer
   ↓
Return safe SQL


*/