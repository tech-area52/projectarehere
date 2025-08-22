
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

export async function GET() {
  const notes = readNotes();
  return NextResponse.json(notes);
}

export async function POST(request: Request) {
  const newNote: Omit<Note, 'id'> = await request.json();
  const notes = readNotes();
  const noteWithId = { ...newNote, id: Date.now() };
  notes.unshift(noteWithId);
  writeNotes(notes);
  return NextResponse.json(noteWithId, { status: 201 });
}
