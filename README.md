QueryGenAI Secure 🔐

QueryGenAI Secure is an AI-powered SQL query generator that converts natural language into optimized SQL queries using a locally hosted TinyLlama model (via Ollama). The system ensures secure query generation through strict validation and sanitization mechanisms.

The application features a modern responsive UI, real-time query generation, and built-in security layers to prevent execution of harmful SQL commands.

🚀 Features

🔍 Convert natural language → SQL queries
🧠 Uses TinyLlama (Ollama) for local AI processing
📊 Generates optimized SQL queries instantly
📖 Provides query explanation and difficulty level
🔐 Allows only SELECT queries (no destructive operations)
🛡 Regex-based query validation and sanitization
⚡ Real-time input handling and response display
🎨 Clean and responsive UI

🛠 Tech Stack

React.js

Node.js

Express.js

MySQL

Ollama (TinyLlama)

Axios

🌐 AI Model Used

TinyLlama (via Ollama)

https://ollama.com

🔐 Security Implementation

Only SELECT queries are allowed

Blocks INSERT, UPDATE, DELETE, DROP

Regex-based validation layer

AI output sanitized before execution

⚙️ How It Works

User enters a natural language query

Backend sends request to TinyLlama (Ollama)

AI generates SQL query

Validation layer checks query safety

Safe query is returned with explanation

📌 About

QueryGenAI Secure – An AI-powered SQL generator built with React, Node.js, MySQL, and TinyLlama (Ollama). Features include natural language to SQL conversion, query explanation, security validation, and a responsive UI.
