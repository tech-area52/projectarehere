'use server';
/**
 * @fileOverview AI agent that extracts text from a PDF.
 *
 * - extractTextFromPdf - A function that extracts text from a PDF file.
 * - ExtractTextFromPdfInput - The input type for the extractTextFromPdf function.
 * - ExtractTextFromPdfOutput - The return type for the extractTextFromPdf function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';

if (typeof window === 'undefined') {
    // Dynamically import 'node:fs/promises' and 'node:path' only on the server
    (async () => {
        const fs = await import('node:fs/promises');
        const path = await import('node:path');
        // Set workerSrc for server-side rendering
        pdfjs.GlobalWorkerOptions.workerSrc = path.resolve(
            process.cwd(),
            '.next/static/chunks/pdf.worker.mjs'
        );
    })();
} else {
    // Set workerSrc for client-side rendering
    pdfjs.GlobalWorkerOptions.workerSrc = `/_next/static/chunks/pdf.worker.mjs`;
}


const ExtractTextFromPdfInputSchema = z.object({
  pdfData: z.instanceof(Uint8Array).describe("The PDF file data as a Uint8Array."),
});
export type ExtractTextFromPdfInput = z.infer<typeof ExtractTextFromPdfInputSchema>;

const ExtractTextFromPdfOutputSchema = z.object({
  text: z.string().describe('The extracted text from the PDF.'),
});
export type ExtractTextFromPdfOutput = z.infer<typeof ExtractTextFromPdfOutputSchema>;

export async function extractTextFromPdf(input: ExtractTextFromPdfInput): Promise<ExtractTextFromPdfOutput> {
    return extractTextFromPdfFlow(input);
}

const extractTextFromPdfFlow = ai.defineFlow(
  {
    name: 'extractTextFromPdfFlow',
    inputSchema: ExtractTextFromPdfInputSchema,
    outputSchema: ExtractTextFromPdfOutputSchema,
  },
  async ({ pdfData }) => {
    const loadingTask = pdfjs.getDocument(pdfData);
    const pdf = await loadingTask.promise;
    let text = '';
    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const strings = content.items.map(item => ('str' in item ? item.str : ''));
        text += strings.join(' ') + '\n';
    }
    return { text };
  }
);
