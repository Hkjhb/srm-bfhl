# BFHL Node Hierarchy API

A simple REST API + frontend built for the SRM Full Stack challenge.

## What it does

Takes an array of directed edges like `A->B`, builds tree hierarchies from them, detects cycles, and returns structured JSON.

## Running locally

```bash
npm install
npm start
```

Server starts at `http://localhost:3000`

API endpoint: `POST /bfhl`

```json
{
  "data": ["A->B", "A->C", "B->D"]
}
```

The frontend is at `/` (same server).

## Stack

- Node.js + Express
- Vanilla HTML/CSS/JS frontend
