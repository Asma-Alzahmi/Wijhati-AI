# Wijhati AI

AI-powered career and education path advisor for UAE students.

## What Changed

This project now runs without PostgreSQL.

- Backend data is stored in `app_backend/data/db.json`
- The JSON data was seeded from the provided `Final Database.sql` dump
- Roadmap generation uses a local Ollama-hosted Llama model
- If Ollama is unavailable or the model call fails, the backend falls back to deterministic roadmap generation so the app still works

## Main Stack

- Frontend: React + Vite
- Backend: Node.js + Express
- Storage: local JSON file
- LLM: Ollama local model, default `llama3.1:8b`

![Demo](./demo.png)

## Technologies

- React 19 and Vite
- Node.js and Express
- JSON local storage
- Ollama for local LLM inference
- JWT, bcrypt, CORS, and dotenv

## Setup

### 1. Install dependencies

Frontend:

```bash
npm install
```

Backend:

```bash
cd app_backend
npm install
```

### 2. Optional: re-import the SQL dump into JSON

If you want to rebuild the local JSON database from the SQL dump:

```bash
cd app_backend
npm run import-data -- "C:\Users\asmaa\Downloads\Final Database.sql"
```

### 3. Configure backend environment

Copy `app_backend/.env.example` to `app_backend/.env`, then replace the placeholder JWT secret locally. Never commit `.env`.

```env
JWT_SECRET=replace-this-with-a-secret
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=llama3.1:8b
PORT=4000
```

### 4. Run the Ollama model

Pull and run the model locally:

```bash
ollama pull llama3.1:8b
ollama run llama3.1:8b
```

### 5. Run backend

```bash
cd app_backend
npm run dev
```

### 6. Run frontend

```bash
npm run dev
```

### 7. Open the app

`http://localhost:5173`
