"use client";

import StudyGeniusApp from "@/components/study-genius";
import { pdfjs } from "react-pdf";
import { useEffect } from "react";

// Configure PDF.js worker from CDN
pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

export default function Home() {
  useEffect(() => {
    console.log("Study Genius App Loaded ✅");
  }, []);

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-[#6a11cb] to-[#2575fc] dark:from-gray-900 dark:to-black p-4 sm:p-5 md:p-8">
      <div className="container mx-auto">
        <StudyGeniusApp />
      </div>
    </div>
  );
}
