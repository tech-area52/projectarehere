
import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

type Note = {
  id: number;
  title: string;
  subject: string;
  content: string;
};

const notesFilePath = path.join(process.cwd(), 'src', 'data', 'notes.json');

const readNotes = (): Note[] => {
  try {
    const data = fs.readFileSync(notesFilePath, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
};

const writeNotes = (notes: Note[]) => {
  fs.writeFileSync(notesFilePath, JSON.stringify(notes, null, 2));
};

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const id = Number(params.id);
  let notes = readNotes();
  const noteIndex = notes.findIndex((note) => note.id === id);

  if (noteIndex === -1) {
    return NextResponse.json({ message: 'Note not found' }, { status: 404 });
  }

  notes.splice(noteIndex, 1);
  writeNotes(notes);

  return NextResponse.json({ message: 'Note deleted' }, { status: 200 });
}
