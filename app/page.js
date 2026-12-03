'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export default function NotesPage() {
  const [notes, setNotes] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [theme, setTheme] = useState('light');
  const [saving, setSaving] = useState(false);
  const [recording, setRecording] = useState(false);
  const [creating, setCreating] = useState(false);
  const [toast, setToast] = useState('');
  const [sort, setSort] = useState('updated');
  const saveTimer = useRef(null);
  const recognitionRef = useRef(null);
  const importInputRef = useRef(null);

  const showToast = (message) => {
    setToast(message);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    fetch('/api/notes?includeDeleted=true')
      .then((response) => {
        if (!response.ok) throw new Error('Could not load notes');
        return response.json();
      })
      .then((data) => {
        setNotes(data);
        const firstActive = data.find((note) => !note.deleted);
        if (firstActive) {
          setSelectedId(firstActive._id);
          setTitle(firstActive.title || '');
          setContent(firstActive.content || '');
        }
      })
      .catch(() => showToast('Could not load your notes'))
  }, []);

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

  const saveNote = useCallback((id, updates) => {
    setSaving(true);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        const response = await fetch(`/api/notes/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updates),
        });
        if (!response.ok) throw new Error('Could not save note');
        setNotes((items) =>
          items.map((item) =>
            item._id === id ? { ...item, ...updates, updatedAt: new Date().toISOString() } : item
          )
        );
      } catch (error) {
        console.error(error);
        showToast('Could not save changes');
      } finally {
        setSaving(false);
      }
    }, 400);
  }, []);

  const selectNote = (note) => {
    setSelectedId(note._id);
    setTitle(note.title || '');
    setContent(note.content || '');
  };

  const handleTitleChange = (event) => {
    const value = event.target.value;
    setTitle(value);
    setNotes((items) => items.map((item) => item._id === selectedId ? { ...item, title: value } : item));
    if (selectedId) saveNote(selectedId, { title: value });
  };

  const handleContentChange = (event) => {
    const value = event.target.value;
    setContent(value);
    setNotes((items) => items.map((item) => item._id === selectedId ? { ...item, content: value } : item));
    if (selectedId) saveNote(selectedId, { content: value });
  };

  const createNote = async () => {
    if (creating) return;
    setCreating(true);
    try {
      const response = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: '', content: '' }),
      });
      if (!response.ok) throw new Error('Could not create note');
      const note = await response.json();
      setNotes((items) => [note, ...items]);
      selectNote(note);
      setFilter('all');
      showToast('Note created');
    } catch (error) {
      console.error(error);
      showToast('Could not create note');
    } finally {
      setCreating(false);
    }
  };

  const updateFlag = async (field) => {
    if (!selectedId) return;
    const note = notes.find((item) => item._id === selectedId);
    if (!note) return;
    const value = !note[field];
    setNotes((items) => items.map((item) => item._id === selectedId ? { ...item, [field]: value } : item));
    try {
      const response = await fetch(`/api/notes/${selectedId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: value }),
      });
      if (!response.ok) throw new Error(`Could not update ${field}`);
    } catch (error) {
      console.error(error);
      setNotes((items) => items.map((item) => item._id === selectedId ? { ...item, [field]: !value } : item));
      showToast(`Could not update ${field}`);
    }
  };

  const updateColor = async (color) => {
    if (!selectedId) return;
    setNotes((items) => items.map((item) => item._id === selectedId ? { ...item, color } : item));
    try {
      const response = await fetch(`/api/notes/${selectedId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ color }),
      });
      if (!response.ok) throw new Error('Could not update color');
    } catch (error) {
      console.error(error);
      showToast('Could not update color');
    }
  };

  const moveToTrash = async () => {
    if (!selectedId || !confirm('Move this note to Trash?')) return;
    try {
      const response = await fetch(`/api/notes/${selectedId}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Could not move note to trash');
      setNotes((items) => items.map((item) => item._id === selectedId ? { ...item, deleted: true } : item));
      setSelectedId(null);
      setTitle('');
      setContent('');
      showToast('Moved to trash');
    } catch (error) {
      console.error(error);
      showToast('Could not move note to trash');
    }
  };

  const restoreNote = async () => {
    if (!selectedId) return;
    try {
      const response = await fetch(`/api/notes/${selectedId}`, { method: 'PATCH' });
      if (!response.ok) throw new Error('Could not restore note');
      setNotes((items) => items.map((item) => item._id === selectedId ? { ...item, deleted: false } : item));
      setFilter('all');
      showToast('Note restored');
    } catch (error) {
      console.error(error);
      showToast('Could not restore note');
    }
  };

  const deleteForever = async () => {
    if (!selectedId || !confirm('Permanently delete this note? This cannot be undone.')) return;
    try {
      const response = await fetch(`/api/notes/${selectedId}?permanent=true`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Could not delete note');
      setNotes((items) => items.filter((item) => item._id !== selectedId));
      setSelectedId(null);
      setTitle('');
      setContent('');
      showToast('Note permanently deleted');
    } catch (error) {
      console.error(error);
      showToast('Could not delete note');
    }
  };

  const toggleVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showToast('Voice input requires Chrome or Edge');
      return;
    }
    if (recording) {
      recognitionRef.current?.stop();
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.onstart = () => setRecording(true);
    recognition.onend = () => setRecording(false);
    recognition.onerror = () => setRecording(false);
    recognition.onresult = (event) => {
      let finalText = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        if (event.results[index].isFinal) finalText += event.results[index][0].transcript;
      }
      if (finalText && selectedId) {
        setContent((previous) => {
          const updated = `${previous}${previous ? ' ' : ''}${finalText.trim()}`;
          setNotes((items) => items.map((item) => item._id === selectedId ? { ...item, content: updated } : item));
          saveNote(selectedId, { content: updated });
          return updated;
        });
      }
    };
    recognitionRef.current = recognition;
    recognition.start();
  };

  const copyNote = async () => {
    if (!selectedId) return;
    try {
      await navigator.clipboard.writeText(`# ${title || 'Untitled note'}\n\n${content}`);
      showToast('Note copied');
    } catch {
      showToast('Could not copy note');
    }
  };

  const downloadNote = () => {
    if (!selectedId) return;
    const safeTitle = (title || 'untitled-note').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
    const blob = new Blob([`# ${title || 'Untitled note'}\n\n${content}`], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${safeTitle || 'note'}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
    showToast('Markdown downloaded');
  };

  const exportNotes = () => {
    const activeNotes = notes.filter((note) => !note.deleted);
    const blob = new Blob([JSON.stringify(activeNotes, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `notes-export-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    showToast('Notes exported');
  };

  const importNotes = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const imported = JSON.parse(await file.text());
      if (!Array.isArray(imported)) throw new Error('Invalid notes file');
      let count = 0;
      for (const item of imported) {
        if (typeof item.title !== 'string' && typeof item.content !== 'string') continue;
        const response = await fetch('/api/notes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: item.title || '', content: item.content || '' }),
        });
        if (response.ok) count += 1;
      }
      if (count) {
        const response = await fetch('/api/notes?includeDeleted=true');
        if (response.ok) setNotes(await response.json());
      }
      showToast(count ? `${count} note${count === 1 ? '' : 's'} imported` : 'No notes found to import');
    } catch (error) {
      console.error(error);
      showToast('Import failed: invalid JSON');
    } finally {
      event.target.value = '';
    }
  };

  useEffect(() => {
    const handleShortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'n') {
        event.preventDefault();
        createNote();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f') {
        event.preventDefault();
        document.getElementById('searchInput')?.focus();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  });

  const activeNotes = notes.filter((note) => !note.deleted);
  const visibleNotes = activeNotes
    .filter((note) => {
      if (filter === 'pinned' && !note.pinned) return false;
      if (filter === 'favorites' && !note.favorite) return false;
      if (filter === 'trash') return false;
      if (search) {
        const query = search.toLowerCase();
        return `${note.title || ''} ${note.content || ''}`.toLowerCase().includes(query);
      }
      return true;
    })
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (sort === 'title') return (a.title || '').localeCompare(b.title || '');
      if (sort === 'created') return new Date(b.createdAt) - new Date(a.createdAt);
      return new Date(b.updatedAt) - new Date(a.updatedAt);
    });

  const trashNotes = notes
    .filter((note) => note.deleted)
    .filter((note) => `${note.title || ''} ${note.content || ''}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => new Date(b.deletedAt || b.updatedAt) - new Date(a.deletedAt || a.updatedAt));

  const displayedNotes = filter === 'trash' ? trashNotes : visibleNotes;
  const selected = notes.find((note) => note._id === selectedId);
  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  return (
    <div className="app-container">
      {toast && <div className="toast" role="status">{toast}</div>}
      <header className="app-header">
        <div className="logo-area"><span className="logo-icon">📝</span><h1>Notes</h1></div>
        <div className="header-right">
          <div className="note-count">{activeNotes.length} note{activeNotes.length === 1 ? '' : 's'}{filter === 'trash' ? ` · ${trashNotes.length} trash` : ''}</div>
          <button className="icon-btn" onClick={toggleTheme} title="Toggle theme" aria-label="Toggle theme">{theme === 'dark' ? '☀️' : '🌙'}</button>
        </div>
      </header>

      <div className="main-panel">
        <aside className="sidebar">
          <div className="sidebar-top">
            <button className="new-note-btn" onClick={createNote} disabled={creating}>{creating ? 'Creating…' : '+ New note'}<kbd>Ctrl N</kbd></button>
            <div className="search-wrap">
              <input id="searchInput" placeholder="Search notes…" value={search} onChange={(event) => setSearch(event.target.value)} />
              {search && <button type="button" className="clear-search" onClick={() => setSearch('')} aria-label="Clear search">×</button>}
            </div>
          </div>

          <div className="filter-tabs">
            {['all', 'pinned', 'favorites', 'trash'].map((item) => (
              <button key={item} className={`filter-tab ${filter === item ? 'active' : ''}`} onClick={() => {
                setFilter(item);
                setSelectedId(null);
                setTitle('');
                setContent('');
              }}>
                {item === 'all' && 'All'}
                {item === 'pinned' && 'Pinned'}
                {item === 'favorites' && 'Favorites'}
                {item === 'trash' && 'Trash'}
              </button>
            ))}
            <select className="sort-select" value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort notes">
              <option value="updated">Recently updated</option>
              <option value="created">Newest created</option>
              <option value="title">Title A-Z</option>
            </select>
          </div>

          <ul className="notes-list">
            {displayedNotes.length === 0 && <li className="empty-list-msg">{filter === 'trash' ? 'Trash is empty' : 'No notes found'}</li>}
            {displayedNotes.map((note) => (
              <li key={note._id} className={note._id === selectedId ? 'active' : ''} onClick={() => selectNote(note)}>
                <div className="note-title-preview">{note.pinned && '📌 '}{note.favorite && '⭐ '}{note.title?.trim() || 'Untitled note'}</div>
                <div className="note-preview-snippet">{note.content?.slice(0, 90) || 'No content'}</div>
                <div className="note-date-preview">{new Date(filter === 'trash' ? note.deletedAt || note.updatedAt : note.updatedAt).toLocaleString()}</div>
              </li>
            ))}
          </ul>

          <div className="sidebar-footer">
            <button onClick={exportNotes}>Export</button>
            <button onClick={() => importInputRef.current?.click()}>Import</button>
            <input ref={importInputRef} type="file" accept=".json,application/json" onChange={importNotes} hidden />
          </div>
        </aside>

        <section className="editor-panel">
          {!selected ? (
            <div className="placeholder-message"><span>🗒️</span><strong>{filter === 'trash' ? 'Select a trashed note' : 'Select or create a note'}</strong></div>
          ) : (
            <div className="editor-wrapper">
              <div className="editor-header">
                <div className="editor-badge">{selected.deleted ? 'Trash' : 'Editing'}</div>
                <div className="editor-actions">
                  {selected.deleted ? (
                    <>
                      <button onClick={restoreNote}>Restore</button>
                      <button className="delete-btn" onClick={deleteForever}>Delete forever</button>
                    </>
                  ) : (
                    <>
                      <button onClick={() => updateFlag('pinned')}>{selected.pinned ? 'Unpin' : 'Pin'}</button>
                      <button onClick={() => updateFlag('favorite')}>{selected.favorite ? 'Unfavorite' : 'Favorite'}</button>
                      <button className={`voice-btn ${recording ? 'recording' : ''}`} onClick={toggleVoice}>{recording ? 'Stop' : 'Dictate'}</button>
                      <button onClick={copyNote}>Copy</button>
                      <button onClick={downloadNote}>Download</button>
                      <button className="delete-btn" onClick={moveToTrash}>Delete</button>
                    </>
                  )}
                </div>
              </div>

              {!selected.deleted && (
                <div className="color-picker" aria-label="Note color">
                  {[null, '#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7'].map((color) => (
                    <button
                      key={color || 'none'}
                      type="button"
                      className={selected.color === color ? 'selected' : ''}
                      style={{ background: color || 'transparent' }}
                      onClick={() => updateColor(color)}
                      aria-label={color ? `Set note color ${color}` : 'Remove note color'}
                    />
                  ))}
                </div>
              )}

              {selected.deleted ? (
                <div className="trash-editor">
                  <h2>{title || 'Untitled note'}</h2>
                  <p>{content || 'No content'}</p>
                </div>
              ) : (
                <div className="editor-fields">
                  <input id="noteTitle" value={title} onChange={handleTitleChange} placeholder="Untitled note" />
                  <textarea id="noteContent" value={content} onChange={handleContentChange} placeholder="Write your note here…" />
                </div>
              )}

              <div className="editor-status">
                <span>{wordCount} words · {content.length} characters</span>
                <span>{saving ? 'Saving…' : 'Saved'}</span>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
