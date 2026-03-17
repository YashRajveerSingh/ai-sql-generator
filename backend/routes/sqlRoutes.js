const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { generateSQL } = require("../services/aiService");

/* -------------------- GENERATE SQL -------------------- */

router.post("/generate-sql", async (req, res, next) => {
  try {
    const { question } = req.body;

    if (!question) {
      return res.status(400).json({ error: "Question is required" });
    }

    const sql = await generateSQL(question);

    res.json({ sql });

  } catch (error) {
    next(error);
  }
});

/* -------------------- EXECUTE SQL -------------------- */

router.post("/execute-sql", (req, res, next) => {
  try {
    const { sql } = req.body;

    if (!sql.toLowerCase().startsWith("select")) {
      return res.status(400).json({ error: "Only SELECT queries allowed" });
    }

    db.query(sql, (err, results) => {
      if (err) {
        return next(err);
      }

      res.json({ results });
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;