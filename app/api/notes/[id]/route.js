import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import dbConnect from '@/lib/mongodb';
import Note from '@/models/Note';

// PUT /api/notes/:id — update a note
export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: 'Invalid note ID' }, { status: 400 });
    }
    await dbConnect();
    const body = await request.json();
    const allowed = ['title', 'content', 'color', 'tags', 'pinned', 'favorite'];
    const updates = Object.fromEntries(
      Object.entries(body).filter(([key]) => allowed.includes(key))
    );
    if (typeof updates.title !== 'undefined' && typeof updates.title !== 'string') {
      return NextResponse.json({ error: 'Title must be a string' }, { status: 400 });
    }
    if (typeof updates.content !== 'undefined' && typeof updates.content !== 'string') {
      return NextResponse.json({ error: 'Content must be a string' }, { status: 400 });
    }
    const note = await Note.findByIdAndUpdate(id, updates, { new: true, runValidators: true }).lean();
    if (!note) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    return NextResponse.json(note);
  } catch (error) {
    console.error('Failed to update note:', error);
    return NextResponse.json({ error: 'Failed to update note' }, { status: 500 });
  }
}

// DELETE /api/notes/:id — soft delete (move to trash)
export async function DELETE(_request, { params }) {
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: 'Invalid note ID' }, { status: 400 });
    }
    await dbConnect();
    const permanent = new URL(_request.url).searchParams.get('permanent') === 'true';
    if (permanent) {
      const deleted = await Note.findByIdAndDelete(id);
      if (!deleted) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      return NextResponse.json({ success: true });
    }
    const note = await Note.findByIdAndUpdate(
      id,
      { deleted: true, deletedAt: new Date() },
      { new: true }
    ).lean();
    if (!note) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete note:', error);
    return NextResponse.json({ error: 'Failed to delete note' }, { status: 500 });
  }
}

// PATCH /api/notes/:id — restore a trashed note
export async function PATCH(_request, { params }) {
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: 'Invalid note ID' }, { status: 400 });
    }
    await dbConnect();
    const note = await Note.findByIdAndUpdate(
      id,
      { deleted: false, deletedAt: null },
      { new: true }
    ).lean();
    if (!note) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json(note);
  } catch (error) {
    console.error('Failed to restore note:', error);
    return NextResponse.json({ error: 'Failed to restore note' }, { status: 500 });
  }
}