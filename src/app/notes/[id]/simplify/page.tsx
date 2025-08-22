
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { simplifyNote } from '@/ai/flows/simplify-note';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, BrainCircuit, Calendar, LoaderCircle, User, Wand2 } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';
import { useToast } from '@/hooks/use-toast';

type Note = {
  id: number;
  title: string;
  subject: string;
  content: string;
  faculty: string;
  createdAt: string;
};

export default function SimplifyNotePage() {
  const [note, setNote] = useState<Note | null>(null);
  const [simplifiedContent, setSimplifiedContent] = useState('');
  const [loading, setLoading] = useState(true);
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const id = params.id;

  useEffect(() => {
    if (typeof window !== 'undefined' && id) {
      try {
        const storedNotes = localStorage.getItem('examPrepNotes');
        if (storedNotes) {
          const notes: Note[] = JSON.parse(storedNotes);
          const currentNote = notes.find(n => n.id.toString() === id);
          if (currentNote) {
            setNote(currentNote);
            handleSimplify(currentNote.content);
          } else {
             setLoading(false);
          }
        } else {
            setLoading(false);
        }
      } catch (error) {
        console.error("Failed to load note from localStorage", error);
        setLoading(false);
      }
    }
  }, [id]);

  const handleSimplify = async (content: string) => {
    setLoading(true);
    try {
      const { simplifiedContent } = await simplifyNote({ noteContent: content });
      setSimplifiedContent(simplifiedContent);
    } catch (error) {
      console.error("Simplification failed:", error);
      toast({ variant: "destructive", title: "AI Error", description: "Could not simplify the note." });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSimplifiedNote = () => {
    if (!note || !simplifiedContent) return;
    
    try {
        const storedNotes = localStorage.getItem('examPrepNotes');
        const notes: Note[] = storedNotes ? JSON.parse(storedNotes) : [];
        
        const newSimplifiedNote: Note = {
            id: Date.now(),
            title: `${note.title} (Simplified)`,
            subject: note.subject,
            faculty: note.faculty,
            content: simplifiedContent,
            createdAt: new Date().toISOString(),
        };

        const updatedNotes = [newSimplifiedNote, ...notes];
        localStorage.setItem('examPrepNotes', JSON.stringify(updatedNotes));
        toast({ title: "Simplified Note Saved", description: "A new simplified note has been added to your collection." });
        router.push('/');
    } catch (error) {
        console.error("Failed to save simplified note", error);
        toast({ variant: "destructive", title: "Error", description: "Could not save the simplified note." });
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-[#6a11cb] to-[#2575fc] dark:from-gray-900 dark:to-black p-4 sm:p-5 md:p-8">
      <div className="container mx-auto">
         <header className="text-center py-5 text-white mb-6 relative">
            <div className="absolute top-4 left-4">
                <Button variant="outline" size="icon" className="bg-transparent text-white hover:bg-white/20 hover:text-white border-white/50" onClick={() => router.back()}>
                    <ArrowLeft />
                </Button>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold flex items-center justify-center gap-3 text-shadow-lg">
            <BrainCircuit size={48} /> ExamPrep
            </h1>
            <div className="absolute top-4 right-4">
                <ThemeToggle />
            </div>
        </header>

        <main>
          {note ? (
            <Card className="shadow-xl w-full max-w-4xl mx-auto">
              <CardHeader>
                <CardTitle className="text-3xl font-bold flex items-center gap-2">
                    <Wand2 /> Simplified Note
                </CardTitle>
                <CardDescription>
                    AI has simplified the note titled: "{note.title}"
                </CardDescription>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 text-muted-foreground">
                    <Badge className="w-fit border-transparent bg-primary/10 text-primary hover:bg-primary/20">{note.subject}</Badge>
                    <div className="flex items-center gap-1.5">
                        <User className="h-4 w-4" />
                        <span>{note.faculty}</span>
                    </div>
                     <div className="flex items-center gap-1.5">
                        <Calendar className="h-4 w-4" />
                        <span>{new Date(note.createdAt).toLocaleString()}</span>
                    </div>
                </div>
              </CardHeader>
              <CardContent className="mt-4">
                {loading ? (
                    <div className="flex flex-col items-center justify-center min-h-[200px] text-primary">
                        <LoaderCircle className="h-10 w-10 animate-spin mb-4" />
                        <p className="font-semibold">Simplifying your note...</p>
                    </div>
                ) : (
                    <>
                        <div className="prose dark:prose-invert max-w-none text-lg bg-muted/50 p-6 rounded-lg">
                            <p className="whitespace-pre-wrap">{simplifiedContent}</p>
                        </div>
                        <div className="mt-6 flex justify-end">
                            <Button onClick={handleSaveSimplifiedNote}>Save as New Note</Button>
                        </div>
                    </>
                )}
              </CardContent>
            </Card>
          ) : (
             <Card className="shadow-xl w-full max-w-4xl mx-auto">
              <CardContent className="p-10 text-center">
                <h2 className="text-2xl font-bold">Note not found</h2>
                <p className="text-muted-foreground mt-2">Could not find the note you were looking for.</p>
                <Button onClick={() => router.push('/')} className="mt-6">Go back to all notes</Button>
              </CardContent>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
}
