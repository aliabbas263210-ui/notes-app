import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Note from '@/models/Note';

// GET /api/notes — list all active notes
export async function GET(request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const includeDeleted = searchParams.get('includeDeleted') === 'true';
    const query = includeDeleted ? {} : { deleted: false };
    const notes = await Note.find(query).select('title content color tags pinned favorite deleted deletedAt createdAt updatedAt').lean().sort({
      pinned: -1,
      updatedAt: -1,
    });
    return NextResponse.json(notes);
  } catch (error) {
    console.error('Failed to load notes:', error);
    return NextResponse.json({ error: 'Failed to load notes' }, { status: 500 });
  }
}

// POST /api/notes — create a new note
export async function POST(request) {
  try {
    await dbConnect();
    const body = await request.json();
    if (
      (typeof body.title !== 'undefined' && typeof body.title !== 'string') ||
      (typeof body.content !== 'undefined' && typeof body.content !== 'string')
    ) {
      return NextResponse.json({ error: 'Title and content must be strings' }, { status: 400 });
    }
    const note = await Note.create({
      title: body.title || '',
      content: body.content || '',
    });
    return NextResponse.json(note, { status: 201 });
  } catch (error) {
    console.error('Failed to create note:', error);
    return NextResponse.json({ error: 'Failed to create note' }, { status: 500 });
  }
}