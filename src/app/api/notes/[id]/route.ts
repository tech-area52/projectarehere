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

function readNotesFromFile(): Note[] {
  if (!fs.existsSync(notesFilePath)) {
    // If the file doesn't exist, create it with an empty array
    fs.writeFileSync(notesFilePath, JSON.stringify([]));
    return [];
  }
  const fileContent = fs.readFileSync(notesFilePath, 'utf-8');
  // If the file is empty, return an empty array
  if (!fileContent) {
    return [];
  }
  return JSON.parse(fileContent);
}

function writeNotesToFile(notes: Note[]): void {
  const directoryPath = path.dirname(notesFilePath);
  if (!fs.existsSync(directoryPath)) {
    fs.mkdirSync(directoryPath, { recursive: true });
  }
  fs.writeFileSync(notesFilePath, JSON.stringify(notes, null, 2));
}

// GET /api/notes
export async function GET() {
  const notes = readNotesFromFile();
  return NextResponse.json(notes);
}

// POST /api/notes
export async function POST(request: Request) {
  const newNote: Omit<Note, 'id'> = await request.json();
  const notes = readNotesFromFile();
  const noteWithId = { ...newNote, id: Date.now() };
  notes.unshift(noteWithId);
  writeNotesToFile(notes);
  return NextResponse.json(noteWithId, { status: 201 });
}

// GET /api/notes/[id]
async function getNoteById(id: string): Promise<Note | undefined> {
    const notes = readNotesFromFile();
    return notes.find(note => note.id.toString() === id);
}

export async function GET_SINGLE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const note = await getNoteById(params.id);
  if (!note) {
    return new NextResponse('Note not found', { status: 404 });
  }
  return NextResponse.json(note);
}


// DELETE /api/notes/[id]
export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const notes = readNotesFromFile();
  const index = notes.findIndex(note => note.id.toString() === params.id);
  if (index === -1) {
    return new NextResponse('Note not found', { status: 404 });
  }
  const [deletedNote] = notes.splice(index, 1);
  writeNotesToFile(notes);
  return NextResponse.json(deletedNote);
}
