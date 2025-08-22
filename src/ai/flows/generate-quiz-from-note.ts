'use server';
/**
 * @fileOverview AI agent that generates a quiz from a note.
 *
 * - generateQuizFromNote - A function that generates a quiz from a note's content.
 * - GenerateQuizFromNoteInput - The input type for the generateQuizFromNote function.
 * - GenerateQuizFromNoteOutput - The return type for the generateQuizFromNote function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateQuizFromNoteInputSchema = z.object({
  noteContent: z
    .string()
    .describe('The content of the note to generate a quiz from.'),
  questionCount: z.number().default(10).describe('The number of questions to generate for the quiz.'),
});
export type GenerateQuizFromNoteInput = z.infer<typeof GenerateQuizFromNoteInputSchema>;

const GenerateQuizFromNoteOutputSchema = z.object({
  quizQuestions: z.array(
    z.object({
      question: z.string().describe('The quiz question.'),
      options: z.array(z.string()).describe('The possible answers to the question.'),
      correctAnswer: z.string().describe('The correct answer to the question.'),
    })
  ).describe('The generated quiz questions.'),
});
export type GenerateQuizFromNoteOutput = z.infer<typeof GenerateQuizFromNoteOutputSchema>;

export async function generateQuizFromNote(input: GenerateQuizFromNoteInput): Promise<GenerateQuizFromNoteOutput> {
  return generateQuizFromNoteFlow(input);
}

const generateQuizQuestionTool = ai.defineTool({
    name: 'generateQuizQuestion',
    description: 'Generates a single quiz question with multiple choice options and the correct answer based on the provided content.',
    inputSchema: z.object({
        content: z.string().describe('The content to generate a question from.'),
    }),
    outputSchema: z.object({
        question: z.string().describe('The generated quiz question.'),
        options: z.array(z.string()).describe('The possible answers to the question.'),
        correctAnswer: z.string().describe('The correct answer to the question.'),
    }),
}, async (input) => {
    const { output } = await generateQuizQuestionPrompt(input);
    if (!output) {
        throw new Error("Failed to generate quiz question");
    }
    const { question, options, correctAnswer } = output;
    return {question, options, correctAnswer};
});


const generateQuizQuestionPrompt = ai.definePrompt({
    name: 'generateQuizQuestionPrompt',
    input: { schema: z.object({ content: z.string() }) },
    output: { schema: z.object({
        question: z.string().describe('The generated quiz question.'),
        options: z.array(z.string()).describe('The possible answers to the question.'),
        correctAnswer: z.string().describe('The correct answer to the question.'),
    }) },
    prompt: `Generate a quiz question with multiple choice options and the correct answer based on the following content:\n\nContent: {{{content}}}`,
});

const generateQuizFromNoteFlow = ai.defineFlow(
  {
    name: 'generateQuizFromNoteFlow',
    inputSchema: GenerateQuizFromNoteInputSchema,
    outputSchema: GenerateQuizFromNoteOutputSchema,
  },
  async input => {
    const quizQuestions = [];
    for (let i = 0; i < input.questionCount; i++) {
        const {question, options, correctAnswer} = await generateQuizQuestionTool({
            content: input.noteContent,
        });
        quizQuestions.push({ question, options, correctAnswer });
    }

    return { quizQuestions };
  }
);
