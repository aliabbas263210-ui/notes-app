# Notes App

A responsive Next.js notes application with MongoDB persistence, search, pinning, favorites, dark mode, and browser voice dictation.

## Local development

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and set `MONGODB_URI` to a MongoDB Atlas or local MongoDB connection string.

3. Start the app:

   ```bash
   npm run dev
   ```

Open `http://localhost:3000`.

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import the repository in Vercel.
3. Add `MONGODB_URI` in **Project Settings > Environment Variables**.
4. Deploy.

Voice dictation requires Chrome or Edge and a secure context (HTTPS or localhost).
