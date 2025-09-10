"use client";

import ExamPrepApp from "@/components/exam-prep";
import { useEffect } from "react";

export default function Home() {
  useEffect(() => {
    console.log("ExamPrep App Loaded ✅");
  }, []);

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-[#6a11cb] to-[#2575fc] dark:from-gray-900 dark:to-black p-4 sm:p-5 md:p-8">
      <div className="container mx-auto">
        <ExamPrepApp />
      </div>
    </div>
  );
}
