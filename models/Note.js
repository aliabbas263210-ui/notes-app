import mongoose from 'mongoose';

const NoteSchema = new mongoose.Schema(
  {
    title: { type: String, default: '' },
    content: { type: String, default: '' },
    color: { type: String, default: null },
    tags: [{ type: String }],
    pinned: { type: Boolean, default: false },
    favorite: { type: Boolean, default: false },
    deleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.models.Note || mongoose.model('Note', NoteSchema);