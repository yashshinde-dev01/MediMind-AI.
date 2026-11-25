# MediMind AI — Frontend

React + Vite frontend integrated with the existing Express backend.

## Setup

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env`.
3. Set `VITE_API_BASE_URL` to your backend API base URL (default: `http://localhost:5000/api`).
4. Start the backend on port 5000, then run `npm run dev`.

The backend CORS configuration currently allows `http://localhost:5173` with credentials. Keep the frontend on that origin during local development, or update the backend CORS origin when changing it.

## Integrated backend features

- Authentication: register, login, current user, logout
- Prescriptions: upload, analyze, list, details, delete
- Medicines embedded in prescriptions: edit, confirm, delete
- Reminders: create, list, update, activate/pause, delete
- AI assistant: send messages, load history, clear history

The interface intentionally does not show adherence percentages or taken/missed dose actions because the current backend does not expose dose-log APIs. Medicines cannot be created independently; they are extracted from prescriptions by the backend.
