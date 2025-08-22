import { config } from 'dotenv';
config();

import '@/ai/flows/generate-quiz-from-note.ts';
import '@/ai/flows/extract-text-from-pdf.ts';
import '@/ai/flows/simplify-note.ts';
import '@/ai/flows/research-topic.ts';
