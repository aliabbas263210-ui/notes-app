# Notes App

A responsive Next.js notes application with MongoDB persistence, search, pinning, favorites, dark mode, and browser voice dictation.

## Features

- Auto-saving title and content
- Search, pin, and favorite notes
- Trash with restore and permanent delete
- Markdown download and JSON import/export
- Clipboard copy
- Browser voice dictation
- Light and dark themes
- Responsive mobile layout
- Keyboard shortcuts: `Ctrl/Cmd + N` for a new note and `Ctrl/Cmd + F` to search
- Note color labels and sorting by update time, creation time, or title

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
