'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

export default function NotesPage() {
  const [notes, setNotes] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [theme, setTheme] = useState('light');
  const [saving, setSaving] = useState(false);
  const [recording, setRecording] = useState(false);

  const saveTimer = useRef(null);
  const recognitionRef = useRef(null);

  // ---------- LOAD NOTES ----------
  useEffect(() => {
    fetch('/api/notes')
      .then((r) => {
        if (!r.ok) throw new Error('Could not load notes');
        return r.json();
      })
      .then((data) => {
        setNotes(data);
        if (data.length > 0) {
          setSelectedId(data[0]._id);
          setTitle(data[0].title || '');
          setContent(data[0].content || '');
        }
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
        alert('Could not load your notes. Please refresh and try again.');
      });
  }, []);

  // ---------- THEME ----------
  useEffect(() => {
    const saved = localStorage.getItem('theme') || 'light';
    const frame = requestAnimationFrame(() => setTheme(saved));
    document.documentElement.setAttribute('data-theme', saved);
    return () => cancelAnimationFrame(frame);
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
  };

  // ---------- SAVE (debounced) ----------
  const saveNote = useCallback((id, updates) => {
    setSaving(true);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/notes/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updates),
        });
        if (!res.ok) throw new Error('Could not save note');
      } catch (error) {
        console.error(error);
      } finally {
        setSaving(false);
      }
    }, 400);
  }, []);

  const handleTitleChange = (e) => {
    const v = e.target.value;
    setTitle(v);
    if (selectedId) {
      setNotes((prev) =>
        prev.map((n) => (n._id === selectedId ? { ...n, title: v } : n))
      );
      saveNote(selectedId, { title: v });
    }
  };

  const handleContentChange = (e) => {
    const v = e.target.value;
    setContent(v);
    if (selectedId) {
      setNotes((prev) =>
        prev.map((n) => (n._id === selectedId ? { ...n, content: v } : n))
      );
      saveNote(selectedId, { content: v });
    }
  };

  // ---------- CREATE ----------
  const createNote = async () => {
    try {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: '', content: '' }),
      });
      if (!res.ok) throw new Error('Could not create note');
      const newNote = await res.json();
      setNotes((prev) => [newNote, ...prev]);
      setSelectedId(newNote._id);
      setTitle('');
      setContent('');
      setFilter('all');
    } catch (error) {
      console.error(error);
      alert('Could not create a note. Please try again.');
    }
  };

  // ---------- DELETE ----------
  const deleteNote = async (id) => {
    if (!confirm('Move this note to Trash?')) return;
    try {
      const res = await fetch(`/api/notes/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Could not delete note');
      setNotes((prev) => prev.filter((n) => n._id !== id));
      if (selectedId === id) {
        setSelectedId(null);
        setTitle('');
        setContent('');
      }
    } catch (error) {
      console.error(error);
      alert('Could not delete the note. Please try again.');
    }
  };

  // ---------- PIN / FAVORITE ----------
  const togglePin = async () => {
    if (!selectedId) return;
    const n = notes.find((x) => x._id === selectedId);
    const pinned = !n.pinned;
    setNotes((prev) =>
      prev.map((x) => (x._id === selectedId ? { ...x, pinned } : x))
    );
    try {
      const res = await fetch(`/api/notes/${selectedId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pinned }),
      });
      if (!res.ok) throw new Error('Could not update pin');
    } catch (error) {
      console.error(error);
      setNotes((prev) =>
        prev.map((x) => (x._id === selectedId ? { ...x, pinned: !pinned } : x))
      );
    }
  };

  const toggleFavorite = async () => {
    if (!selectedId) return;
    const n = notes.find((x) => x._id === selectedId);
    const favorite = !n.favorite;
    setNotes((prev) =>
      prev.map((x) => (x._id === selectedId ? { ...x, favorite } : x))
    );
    try {
      const res = await fetch(`/api/notes/${selectedId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ favorite }),
      });
      if (!res.ok) throw new Error('Could not update favorite');
    } catch (error) {
      console.error(error);
      setNotes((prev) =>
        prev.map((x) => (x._id === selectedId ? { ...x, favorite: !favorite } : x))
      );
    }
  };

  // ---------- VOICE ----------
  const toggleVoice = () => {
    const SR =
      typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);

    if (!SR) {
      alert('Speech recognition not supported in this browser. Try Chrome or Edge.');
      return;
    }
    if (recording) {
      recognitionRef.current?.stop();
      return;
    }

    const r = new SR();
    r.continuous = true;
    r.interimResults = true;
    r.lang = 'en-US';

    r.onstart = () => setRecording(true);
    r.onend = () => setRecording(false);
    r.onerror = () => setRecording(false);

    r.onresult = (event) => {
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalText += event.results[i][0].transcript;
        }
      }
      if (finalText && selectedId) {
        setContent((prev) => {
          const updated = prev + (prev ? ' ' : '') + finalText.trim();
          setNotes((items) =>
            items.map((item) =>
              item._id === selectedId ? { ...item, content: updated } : item
            )
          );
          saveNote(selectedId, { content: updated });
          return updated;
        });
      }
    };

    recognitionRef.current = r;
    r.start();
  };

  // ---------- FILTERED LIST ----------
  const visibleNotes = notes
    .filter((n) => {
      if (filter === 'pinned' && !n.pinned) return false;
      if (filter === 'favorites' && !n.favorite) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.updatedAt) - new Date(a.updatedAt);
    });

  const selected = notes.find((n) => n._id === selectedId);

  if (loading) {
    return <div className="loading-screen">Loading notes…</div>;
  }

  return (
    <div className="app-container">
      {/* HEADER */}
      <header className="app-header">
        <div className="logo-area">
          <span className="logo-icon">📝</span>
          <h1>notes</h1>
        </div>
        <div className="header-right">
          <div className="note-count">
            {notes.length} note{notes.length !== 1 ? 's' : ''}
          </div>
          <button className="icon-btn" onClick={toggleTheme}>
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
        </div>
      </header>

      {/* MAIN */}
      <div className="main-panel">
        {/* SIDEBAR */}
        <aside className="sidebar">
          <div className="sidebar-top">
            <button className="new-note-btn" onClick={createNote}>
              + New note
            </button>
            <input
              id="searchInput"
              placeholder="🔍 Search notes…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-tabs">
            {['all', 'pinned', 'favorites'].map((f) => (
              <button
                key={f}
                className={`filter-tab ${filter === f ? 'active' : ''}`}
                onClick={() => setFilter(f)}
              >
                {f === 'all' && '📋 All'}
                {f === 'pinned' && '📌 Pinned'}
                {f === 'favorites' && '⭐ Favorites'}
              </button>
            ))}
          </div>

          <ul className="notes-list">
            {visibleNotes.length === 0 && (
              <li className="empty-list-msg">No notes found</li>
            )}
            {visibleNotes.map((n) => (
              <li
                key={n._id}
                className={n._id === selectedId ? 'active' : ''}
                onClick={() => {
                  setSelectedId(n._id);
                  setTitle(n.title || '');
                  setContent(n.content || '');
                }}
              >
                <div className="note-title-preview">
                  {n.pinned && '📌 '}
                  {n.favorite && '⭐ '}
                  {n.title.trim() || 'Untitled note'}
                </div>
                <div className="note-preview-snippet">
                  {n.content.slice(0, 60) || 'No content'}
                </div>
                <div className="note-date-preview">
                  {new Date(n.updatedAt).toLocaleString()}
                </div>
              </li>
            ))}
          </ul>
        </aside>

        {/* EDITOR */}
        <section className="editor-panel">
          {!selected ? (
            <div className="placeholder-message">
              <span>🗒️</span>
              Select a note or create a new one
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
              <div className="editor-header">
                <div className="editor-badge">✏️ Editing</div>
                <div className="editor-actions">
                  <button onClick={togglePin}>
                    {selected.pinned ? '📌 Unpin' : '📌 Pin'}
                  </button>
                  <button onClick={toggleFavorite}>
                    {selected.favorite ? '⭐ Unfav' : '⭐ Fav'}
                  </button>
                  <button
                    className={`voice-btn ${recording ? 'recording' : ''}`}
                    onClick={toggleVoice}
                  >
                    {recording ? '⏹ Stop' : '🎤 Voice'}
                  </button>
                  <button
                    className="delete-btn"
                    onClick={() => deleteNote(selected._id)}
                  >
                    🗑️ Delete
                  </button>
                </div>
              </div>

              <div className="editor-fields">
                <input
                  id="noteTitle"
                  value={title}
                  onChange={handleTitleChange}
                  placeholder="Title"
                />
                <textarea
                  id="noteContent"
                  value={content}
                  onChange={handleContentChange}
                  placeholder="Write your note here…"
                />
              </div>

              <div className="editor-status">
                <span>
                  {content.trim().split(/\s+/).filter(Boolean).length} words
                </span>
                <span>{saving ? '⏳ Saving…' : '💾 Saved'}</span>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}