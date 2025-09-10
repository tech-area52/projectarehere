
"use client";

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import type { GenerateQuizFromNoteOutput } from '@/ai/flows/generate-quiz-from-note';
import { generateQuizFromNote } from '@/ai/flows/generate-quiz-from-note';
import { extractTextFromPdf } from '@/ai/flows/extract-text-from-pdf';
import { researchTopic } from '@/ai/flows/research-topic';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { BrainCircuit, PlusCircle, FileText, Trash2, CircleHelp, ClipboardList, Upload, Folder, Bot, Timer, LineChart, Trophy, LoaderCircle, Share2, Plus, Sparkles, User, Search, BookOpen, Save, Calendar } from "lucide-react";
import { Badge } from '@/components/ui/badge';
import { ThemeToggle } from './theme-toggle';
import { Progress } from "@/components/ui/progress";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

type Note = {
  id: number;
  title: string;
  subject: string;
  content: string;
  faculty: string;
  createdAt: string;
};

type QuizQuestion = GenerateQuizFromNoteOutput["quizQuestions"][0];

const featureList = [
    { icon: Upload, title: "Upload Notes", description: "Save notes in various formats" },
    { icon: Folder, title: "Organize by Subject", description: "Categorize your study materials" },
    { icon: Bot, title: "AI Quiz Generator", description: "Generate quizzes from your notes" },
    { icon: Timer, title: "Timer-Based Quizzes", description: "Simulate exam conditions" },
    { icon: LineChart, title: "Track Progress", description: "Monitor your learning journey" },
    { icon: Trophy, title: "Earn Rewards", description: "Get points for completed quizzes" },
];

const defaultNotes: Note[] = [
    {
        id: 1,
        title: "Calculus Derivatives",
        subject: "Mathematics",
        content: "The derivative of a function of a real variable measures the sensitivity to change of the function value (output value) with respect to a change in its argument (input value). The derivative of a function f(x) with respect to x is denoted by f'(x). For example, the derivative of f(x) = x^2 is f'(x) = 2x.",
        faculty: "Dr. Smith",
        createdAt: new Date().toISOString()
    },
    {
        id: 2,
        title: "World War II Timeline",
        subject: "History",
        content: "Key events of World War II include: Germany invading Poland in 1939, which triggered the war. The attack on Pearl Harbor by Japan in 1941, which brought the US into the war. D-Day in 1944, the Allied invasion of Normandy. The war ended in 1945.",
        faculty: "Prof. Jones",
        createdAt: new Date().toISOString()
    }
];

const motivationalQuotes = [
    { quote: "The beautiful thing about learning is that no one can take it away from you.", author: "B.B. King" },
    { quote: "The expert in anything was once a beginner.", author: "Helen Hayes" },
    { quote: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
    { quote: "Success is not final, failure is not fatal: it is the courage to continue that counts.", author: "Winston Churchill" },
    { quote: "Believe you can and you're halfway there.", author: "Theodore Roosevelt" }
];

const TIME_PER_QUESTION = 30; // 30 seconds per question


export default function ExamPrepApp() {
  const [activeTab, setActiveTab] = useState("notes");
  const [notes, setNotes] = useState<Note[]>([]);
  const [newNoteTitle, setNewNoteTitle] = useState("");
  const [newNoteSubject, setNewNoteSubject] = useState("Mathematics");
  const [newNoteContent, setNewNoteContent] = useState("");
  const [newNoteFaculty, setNewNoteFaculty] = useState("");
  const [isLoadingQuiz, setIsLoadingQuiz] = useState(false);
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  const [quizResult, setQuizResult] = useState<{ score: number; total: number } | null>(null);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isLoadingNotes, setIsLoadingNotes] = useState(true);
  const [subjects, setSubjects] = useState<string[]>(["Mathematics", "Science", "History", "English", "Programming", "Other"]);
  const [newSubject, setNewSubject] = useState("");
  const [simplifyingNoteId, setSimplifyingNoteId] = useState<number | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [quizTotalTime, setQuizTotalTime] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const router = useRouter();
  const [motivationalQuote, setMotivationalQuote] = useState({ quote: "", author: "" });
  const [searchQuery, setSearchQuery] = useState("");
  const [researchQuery, setResearchQuery] = useState("");
  const [researchResult, setResearchResult] = useState("");
  const [isResearching, setIsResearching] = useState(false);


  useEffect(() => {
    // This check is to prevent hydration errors with `Math.random`
    if (typeof window !== 'undefined') {
        const randomIndex = Math.floor(Math.random() * motivationalQuotes.length);
        setMotivationalQuote(motivationalQuotes[randomIndex]);
    }
  }, []);

  const clearTimer = () => {
    if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
    }
  };

  useEffect(() => {
    if (timeRemaining > 0 && !quizResult) {
      timerRef.current = setInterval(() => {
        setTimeRemaining(prevTime => prevTime - 1);
      }, 1000);
    } else if (timeRemaining === 0 && quizQuestions.length > 0 && !quizResult) {
      clearTimer();
      finishQuiz();
      toast({
        variant: "destructive",
        title: "Time's Up!",
        description: "The quiz has been submitted automatically.",
      });
    }
    return () => clearTimer();
  }, [timeRemaining, quizQuestions, quizResult]);

  const fetchNotes = () => {
    setIsLoadingNotes(true);
    try {
        const storedNotes = localStorage.getItem('examPrepNotes');
        if (storedNotes) {
            setNotes(JSON.parse(storedNotes));
        } else {
            setNotes(defaultNotes);
            localStorage.setItem('examPrepNotes', JSON.stringify(defaultNotes));
        }
        const storedSubjects = localStorage.getItem('examPrepSubjects');
        if (storedSubjects) {
            setSubjects(JSON.parse(storedSubjects));
        } else {
            localStorage.setItem('examPrepSubjects', JSON.stringify(subjects));
        }
    } catch (error) {
      console.error("Failed to fetch notes from localStorage:", error);
      toast({ variant: "destructive", title: "Error", description: "Could not load your notes." });
    } finally {
      setIsLoadingNotes(false);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  const handleAddNote = () => {
    if (!newNoteTitle.trim() || !newNoteContent.trim() || !newNoteFaculty.trim()) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please fill in all fields for the note.",
      });
      return;
    }
    const newNote: Note = {
      id: Date.now(),
      title: newNoteTitle,
      subject: newNoteSubject,
      content: newNoteContent,
      faculty: newNoteFaculty,
      createdAt: new Date().toISOString(),
    };
    
    try {
        const updatedNotes = [newNote, ...notes];
        setNotes(updatedNotes);
        localStorage.setItem('examPrepNotes', JSON.stringify(updatedNotes));
        
        setNewNoteTitle("");
        setNewNoteContent("");
        setNewNoteFaculty("");
        toast({ title: "Success", description: "Note added successfully!" });
    } catch (error) {
        console.error("Failed to add note:", error);
        toast({ variant: "destructive", title: "Error", description: "Failed to save note." });
    }
  };

  const handleDeleteNote = (id: number) => {
    try {
        const updatedNotes = notes.filter(note => note.id !== id);
        setNotes(updatedNotes);
        localStorage.setItem('examPrepNotes', JSON.stringify(updatedNotes));
        toast({ title: "Success", description: "Note deleted." });
    } catch (error) {
        console.error("Failed to delete note:", error);
        toast({ variant: "destructive", title: "Error", description: "Failed to delete note." });
    }
  };

  const handleGenerateQuizFromNote = async (note: Note) => {
    setActiveTab("quiz");
    setIsLoadingQuiz(true);
    resetQuiz();

    try {
      const result = await generateQuizFromNote({
        noteContent: note.content,
        questionCount: 5,
      });
      if (result.quizQuestions.length > 0) {
        setQuizQuestions(result.quizQuestions);
        const totalTime = result.quizQuestions.length * TIME_PER_QUESTION;
        setTimeRemaining(totalTime);
        setQuizTotalTime(totalTime);
      } else {
        toast({ variant: "destructive", title: "Error", description: "Could not generate a quiz from this note. Please try a different one." });
      }
    } catch (error) {
      console.error("Quiz generation failed:", error);
      toast({ variant: "destructive", title: "AI Error", description: "An error occurred while generating the quiz." });
    } finally {
      setIsLoadingQuiz(false);
    }
  };
  
  const handleShareNote = async (note: Note) => {
    const shareText = `Title: ${note.title}\nFaculty: ${note.faculty}\n\nSubject: ${note.subject}\n\nContent:\n${note.content}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: note.title,
          text: `Check out this note from ExamPrep:\n\n${note.content}`,
          url: window.location.href,
        });
        toast({ title: "Shared successfully!", description: "Your note has been shared." });
      } catch (error) {
        if ((error as Error).name !== 'AbortError') {
          console.error("Failed to share note:", error);
          toast({ variant: "destructive", title: "Error", description: "Could not share note." });
        }
      }
    } else {
      navigator.clipboard.writeText(shareText)
        .then(() => {
          toast({ title: "Copied to Clipboard", description: "Note content has been copied." });
        })
        .catch(err => {
          console.error("Failed to copy note:", err);
          toast({ variant: "destructive", title: "Error", description: "Could not copy note." });
        });
    }
  };

  const handleSimplifyNote = (noteToSimplify: Note) => {
    router.push(`/notes/${noteToSimplify.id}/simplify`);
  };

  const finishQuiz = () => {
    let score = 0;
    quizQuestions.forEach((q, index) => {
        if (userAnswers[index] === q.correctAnswer) {
            score++;
        }
    });
    setQuizResult({ score, total: quizQuestions.length });
    clearTimer();
  };


  const handleSelectOption = (option: string) => {
    setUserAnswers(prev => ({ ...prev, [currentQuestionIndex]: option }));
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < quizQuestions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      finishQuiz();
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };
  
  const resetQuiz = () => {
    setQuizQuestions([]);
    setQuizResult(null);
    setUserAnswers({});
    setCurrentQuestionIndex(0);
    clearTimer();
    setTimeRemaining(0);
    setQuizTotalTime(0);
  }

  const handlePdfUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      toast({
        variant: "destructive",
        title: "Invalid File Type",
        description: "Please upload a PDF file.",
      });
      return;
    }

    if (file.size > 10 * 1024 * 1024) { // 10 MB in bytes
        toast({
            variant: "destructive",
            title: "File Too Large",
            description: "Please upload a PDF file smaller than 10 MB.",
        });
        return;
    }
    
    setIsUploadingPdf(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfData = new Uint8Array(arrayBuffer);
      const {text} = await extractTextFromPdf({pdfData});

      if(text) {
        setNewNoteTitle(file.name.replace('.pdf', ''));
        setNewNoteContent(text);
        toast({ title: "PDF Processed", description: "Extracted text from PDF. Review and save the note." });
      } else {
        toast({ variant: "destructive", title: "Extraction Failed", description: "Could not extract text from the PDF." });
      }
    } catch (error) {
      console.error("PDF processing failed:", error);
      toast({ variant: "destructive", title: "Error", description: "Failed to process PDF file." });
    } finally {
      setIsUploadingPdf(false);
      // Reset file input
      if(fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleAddSubject = () => {
    if (newSubject.trim() && !subjects.find(s => s.toLowerCase() === newSubject.trim().toLowerCase())) {
        const updatedSubjects = [...subjects, newSubject.trim()];
        setSubjects(updatedSubjects);
        localStorage.setItem('examPrepSubjects', JSON.stringify(updatedSubjects));
        setNewNoteSubject(newSubject.trim());
        setNewSubject("");
        toast({ title: "Subject Added", description: `"${newSubject.trim()}" has been added to the list.` });
    } else if (newSubject.trim() === "") {
        toast({ variant: "destructive", title: "Error", description: "Subject name cannot be empty." });
    } else {
        toast({ variant: "destructive", title: "Error", "description": "This subject already exists." });
    }
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const filteredNotes = notes.filter(note => 
    note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    note.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
    note.subject.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  const handleResearch = async () => {
    if (!researchQuery.trim()) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Please enter a topic to research.',
      });
      return;
    }
    setIsResearching(true);
    setResearchResult('');
    try {
      const result = await researchTopic({topic: researchQuery});
      setResearchResult(result.summary);
    } catch (error) {
      console.error('Research failed:', error);
      toast({
        variant: 'destructive',
        title: 'AI Error',
        description: 'An error occurred while researching the topic.',
      });
    } finally {
      setIsResearching(false);
    }
  };

  const handleSaveResearchAsNote = () => {
    if (!researchResult || !researchQuery) return;
  
    const newNote: Note = {
      id: Date.now(),
      title: `Research: ${researchQuery}`,
      subject: "Research",
      content: researchResult,
      faculty: "AI Assistant",
      createdAt: new Date().toISOString(),
    };
  
    try {
      const updatedNotes = [newNote, ...notes];
      setNotes(updatedNotes);
      localStorage.setItem('examPrepNotes', JSON.stringify(updatedNotes));
      toast({ title: "Success", description: "Research saved as a note!" });
      setActiveTab("notes");
    } catch (error) {
      console.error("Failed to save research as note:", error);
      toast({ variant: "destructive", title: "Error", description: "Failed to save research." });
    }
  };

  return (
    <>
      <header className="text-center py-5 text-white mb-6 relative">
        <h1 className="text-4xl md:text-5xl font-bold flex items-center justify-center gap-3 text-shadow-lg">
          <BrainCircuit size={48} /> ExamPrep
        </h1>
        <p className="text-lg md:text-xl opacity-90 mt-2">
          AI-Powered Study Assistant - Simplify Your Learning Process
        </p>
        <div className="absolute top-4 right-4">
            <ThemeToggle />
        </div>
      </header>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4 bg-white/20 backdrop-blur-sm h-auto p-1.5 rounded-lg">
            <TabsTrigger value="notes" className="text-white data-[state=active]:bg-card data-[state=active]:text-card-foreground data-[state=active]:shadow-lg rounded-md">My Notes</TabsTrigger>
            <TabsTrigger value="quiz" className="text-white data-[state=active]:bg-card data-[state=active]:text-card-foreground data-[state=active]:shadow-lg rounded-md">Quiz Generator</TabsTrigger>
            <TabsTrigger value="research" className="text-white data-[state=active]:bg-card data-[state=active]:text-card-foreground data-[state=active]:shadow-lg rounded-md">Research</TabsTrigger>
            <TabsTrigger value="features" className="text-white data-[state=active]:bg-card data-[state=active]:text-card-foreground data-[state=active]:shadow-lg rounded-md">Features</TabsTrigger>
        </TabsList>
        
        <div className="mt-6">
          <TabsContent value="notes">
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="shadow-xl hover:shadow-2xl transition-shadow duration-300">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <PlusCircle /> Add New Note
                    </div>
                    <input type="file" ref={fileInputRef} onChange={handlePdfUpload} accept="application/pdf" className="hidden" />
                    <Button onClick={() => fileInputRef.current?.click()} variant="outline" size="sm" disabled={isUploadingPdf}>
                      {isUploadingPdf ? <LoaderCircle className="animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                      Upload PDF
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="note-title">Title</Label>
                    <Input id="note-title" placeholder="Enter note title" value={newNoteTitle} onChange={e => setNewNoteTitle(e.target.value)} />
                  </div>
                  <div>
                    <Label htmlFor="note-faculty">Faculty Name</Label>
                    <Input id="note-faculty" placeholder="e.g. Dr. Smith" value={newNoteFaculty} onChange={e => setNewNoteFaculty(e.target.value)} />
                  </div>
                  <div>
                    <Label htmlFor="note-subject">Subject</Label>
                    <Select value={newNoteSubject} onValueChange={setNewNoteSubject}>
                      <SelectTrigger id="note-subject">
                        <SelectValue placeholder="Select a subject" />
                      </SelectTrigger>
                      <SelectContent>
                        {subjects.map(subject => (
                          <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                   <div className="space-y-2">
                      <Label htmlFor="new-subject">Add New Subject</Label>
                      <div className="flex gap-2">
                          <Input id="new-subject" placeholder="e.g. Biology" value={newSubject} onChange={e => setNewSubject(e.target.value)} />
                          <Button onClick={handleAddSubject} variant="outline" size="icon">
                              <Plus className="h-4 w-4" />
                          </Button>
                      </div>
                  </div>
                  <div>
                    <Label htmlFor="note-content">Content</Label>
                    <Textarea id="note-content" rows={5} placeholder="Enter your note content or upload a PDF" value={newNoteContent} onChange={e => setNewNoteContent(e.target.value)} />
                  </div>
                  <Button onClick={handleAddNote} className="w-full bg-primary hover:bg-primary/90">Save Note</Button>
                </CardContent>
              </Card>
              <Card className="shadow-xl hover:shadow-2xl transition-shadow duration-300 h-full">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><FileText /> My Notes</CardTitle>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                      placeholder="Search notes..." 
                      className="pl-10"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 max-h-[70vh] overflow-y-auto">
                    {isLoadingNotes ? (
                      <div className="flex items-center justify-center h-full">
                        <LoaderCircle className="h-8 w-8 animate-spin text-primary" />
                      </div>
                    ) : filteredNotes.length > 0 ? filteredNotes.map(note => (
                        <div key={note.id} className="bg-muted/50 p-4 rounded-lg border-l-4 border-primary space-y-3 hover:bg-muted/80 transition-colors">
                            <div onClick={() => router.push(`/notes/${note.id}`)} className="cursor-pointer">
                                <h3 className="font-semibold text-lg text-primary">{note.title}</h3>
                                <p className="text-muted-foreground text-sm line-clamp-2">{note.content}</p>
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground mt-3">
                                    <Badge className="border-transparent bg-primary/10 text-primary hover:bg-primary/20">{note.subject}</Badge>
                                    <div className="flex items-center gap-1.5">
                                        <User className="h-4 w-4" />
                                        <span>{note.faculty}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <Calendar className="h-4 w-4" />
                                        <span>{new Date(note.createdAt).toLocaleDateString()}</span>
                                    </div>
                                </div>
                            </div>
                            <div className="flex gap-2 pt-2">
                                <Button onClick={(e) => { e.stopPropagation(); handleGenerateQuizFromNote(note);}} variant="outline" size="sm" className="flex-1">Generate Quiz</Button>
                                <Button onClick={(e) => { e.stopPropagation(); handleSimplifyNote(note);}} variant="outline" size="icon" disabled={simplifyingNoteId === note.id}>
                                  {simplifyingNoteId === note.id ? <LoaderCircle className="animate-spin" /> : <Sparkles className="h-4 w-4" />}
                                </Button>
                                <Button onClick={(e) => { e.stopPropagation(); handleShareNote(note);}} variant="outline" size="icon"><Share2 className="h-4 w-4" /></Button>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="destructive" size="icon" onClick={(e) => e.stopPropagation()}><Trash2 className="h-4 w-4" /></Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                                        <AlertDialogHeader>
                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            This action cannot be undone. This will permanently delete your note.
                                        </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleDeleteNote(note.id)}>Delete</AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        </div>
                    )) : (
                      <p className="text-center text-muted-foreground py-8">
                        {searchQuery ? `No notes found for "${searchQuery}".` : "No notes yet. Add one!"}
                      </p>
                    )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="quiz">
            <Card className="shadow-xl hover:shadow-2xl transition-shadow duration-300">
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><CircleHelp /> Quiz Session</CardTitle>
              </CardHeader>
              <CardContent className="min-h-[50vh] flex items-center justify-center">
                {isLoadingQuiz ? (
                  <div className="flex flex-col items-center gap-4 text-primary">
                    <LoaderCircle className="h-12 w-12 animate-spin" />
                    <p className="text-lg font-semibold">Generating your quiz...</p>
                  </div>
                ) : quizResult ? (
                    <div className="w-full text-center">
                        <h2 className="text-2xl font-bold mb-4">Quiz Complete!</h2>
                        <p className="text-xl text-primary font-semibold">You scored: {quizResult.score} / {quizResult.total}</p>
                        <div className="flex items-center justify-center gap-2 text-2xl font-bold text-yellow-500 my-6">
                            <Trophy className="h-8 w-8" />
                            <span>{quizResult.score * 10} Points Earned!</span>
                        </div>
                        <div className="space-y-4 max-h-[40vh] overflow-y-auto pr-2 text-left">
                            {quizQuestions.map((q, index) => (
                                <div key={index} className="p-4 rounded-lg bg-muted/50">
                                    <p className="font-semibold">{index + 1}. {q.question}</p>
                                    <p className={`text-sm mt-1 ${userAnswers[index] === q.correctAnswer ? 'text-green-600' : 'text-destructive'}`}>Your answer: {userAnswers[index] || "Not answered"}</p>
                                    {userAnswers[index] !== q.correctAnswer && <p className="text-sm mt-1 text-green-600">Correct answer: {q.correctAnswer}</p>}
                                </div>
                            ))}
                        </div>
                        <div className="flex justify-center mt-6 gap-4">
                          <Button onClick={resetQuiz}>Create New Quiz</Button>
                        </div>
                    </div>
                ) : quizQuestions.length > 0 ? (
                  <div className="w-full">
                    <div className="flex justify-between items-center mb-4">
                        <p className="text-sm text-muted-foreground">Question {currentQuestionIndex + 1} of {quizQuestions.length}</p>
                        <div className="flex items-center gap-2 font-semibold text-primary">
                            <Timer className="h-5 w-5" />
                            <span>{formatTime(timeRemaining)}</span>
                        </div>
                    </div>
                    <Progress value={(timeRemaining / quizTotalTime) * 100} className="mb-6 h-2" />
                    <div className="text-xl font-semibold mb-6 text-center">{quizQuestions[currentQuestionIndex].question}</div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                        {quizQuestions[currentQuestionIndex].options.map(option => (
                            <Button key={option} variant={userAnswers[currentQuestionIndex] === option ? "default" : "outline"} className="h-auto py-3 text-base justify-start text-left whitespace-normal" onClick={() => handleSelectOption(option)}>{option}</Button>
                        ))}
                    </div>
                    <div className="flex justify-between items-center">
                        <Button variant="outline" onClick={handlePreviousQuestion} disabled={currentQuestionIndex === 0}>Previous</Button>
                        <Button onClick={handleNextQuestion} disabled={!userAnswers[currentQuestionIndex]}>
                            {currentQuestionIndex === quizQuestions.length - 1 ? "Finish Quiz" : "Next Question"}
                        </Button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground">
                    <ClipboardList className="mx-auto h-12 w-12 mb-4" />
                    <p>Generate a quiz from one of your notes to start a session.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="research">
            <Card className="shadow-xl hover:shadow-2xl transition-shadow duration-300">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen /> AI Research Assistant
                </CardTitle>
                <CardDescription>
                  Enter a topic, and the AI will search the web to give you a summary.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2 mb-4">
                  <Input 
                    placeholder="e.g., Quantum Computing"
                    value={researchQuery}
                    onChange={(e) => setResearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleResearch()}
                  />
                  <Button onClick={handleResearch} disabled={isResearching}>
                    {isResearching ? <LoaderCircle className="animate-spin" /> : "Research"}
                  </Button>
                </div>
                {isResearching ? (
                  <div className="flex flex-col items-center justify-center min-h-[200px] text-primary">
                    <LoaderCircle className="h-10 w-10 animate-spin mb-4" />
                    <p className="font-semibold">Researching... this may take a moment.</p>
                  </div>
                ) : researchResult && (
                  <div>
                    <div className="prose dark:prose-invert max-w-none text-base bg-muted/50 p-6 rounded-lg whitespace-pre-wrap">
                      {researchResult}
                    </div>
                    <div className="mt-4 flex justify-end">
                      <Button onClick={handleSaveResearchAsNote}>
                        <Save className="mr-2 h-4 w-4" />
                        Save as Note
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="features">
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="shadow-xl hover:shadow-2xl transition-shadow duration-300">
                    <CardHeader>
                        <CardTitle>ExamPrep Features</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-2 sm:grid-cols-3 gap-6 text-center">
                        {featureList.map(feature => (
                            <div key={feature.title} className="flex flex-col items-center gap-2 p-4 bg-muted/30 rounded-lg">
                                <feature.icon className="h-10 w-10 text-primary" />
                                <h3 className="font-semibold">{feature.title}</h3>
                                <p className="text-xs text-muted-foreground">{feature.description}</p>
                            </div>
                        ))}
                    </CardContent>
                </Card>
                <Card className="shadow-xl hover:shadow-2xl transition-shadow duration-300 flex items-center justify-center bg-white/90 backdrop-blur-sm dark:bg-zinc-900/90">
                    <CardContent className="p-6">
                        {motivationalQuote.quote ? (
                          <>
                            <p className="text-2xl italic text-center text-foreground">
                            "{motivationalQuote.quote}"
                            </p>
                            <p className="text-right mt-4 font-semibold text-primary">- {motivationalQuote.author}</p>
                          </>
                        ) : (
                          <p className="text-2xl italic text-center text-foreground">Loading quote...</p>
                        )}
                    </CardContent>
                </Card>
             </div>
          </TabsContent>
        </div>
      </Tabs>
    </>
  );
}

    
    