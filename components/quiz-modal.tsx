"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronRight, Check } from "lucide-react";
import Link from "next/link";

interface QuizOption {
  label: string;
  value: string;
  score: { hydration: number; sports: number };
}

interface Question {
  id: number;
  question: string;
  options: QuizOption[];
  multiSelect?: boolean;
}

const questions: Question[] = [
  {
    id: 1,
    question: "How active are you on most days?",
    options: [
      { label: "I mostly walk, do yoga, or light workouts.", value: "light", score: { hydration: 2, sports: 1 } },
      { label: "I train moderately 3–5 times a week.", value: "moderate", score: { hydration: 1, sports: 1 } },
      { label: "I do intense workouts or sports daily.", value: "intense", score: { hydration: 0, sports: 2 } },
      { label: "I work outdoors or sweat a lot even without workouts.", value: "sweat", score: { hydration: 0, sports: 2 } },
      { label: "Desk Jockey", value: "None", score: { hydration: 2, sports: 0 } },
    ],
  },
  {
    id: 2,
    question: "What do you usually want from your drink?",
    multiSelect: true,
    options: [
      { label: "More energy during workouts", value: "energy", score: { hydration: 0, sports: 2 } },
      { label: "Better daily hydration", value: "daily", score: { hydration: 2, sports: 0 } },
      { label: "Faster recovery and less cramps", value: "recovery", score: { hydration: 1, sports: 1 } },
      { label: "Clearer focus and mood", value: "focus", score: { hydration: 2, sports: 0 } },
      { label: "Something to replace sugary drinks", value: "replace", score: { hydration: 2, sports: 0 } },
    ],
  },
  {
    id: 3,
    question: "When do you usually take your electrolytes?",
    options: [
      { label: "Morning / throughout the day", value: "morning", score: { hydration: 2, sports: 0 } },
      { label: "Before or during workouts", value: "workout", score: { hydration: 0, sports: 2 } },
      { label: "After training / before bed", value: "night", score: { hydration: 1, sports: 1 } },
      { label: "No Preference", value: "none", score: { hydration: 0, sports: 0 } },
    ],
  },
  {
    id: 4,
    question: "How much do you sweat or train in the heat?",
    options: [
      { label: "Not much — I’m mostly indoors.", value: "low", score: { hydration: 2, sports: 0 } },
      { label: "Moderate — I sweat but not heavily.", value: "medium", score: { hydration: 1, sports: 0 } },
      { label: "A lot — I train in heat or outdoors often.", value: "high", score: { hydration: 0, sports: 2 } },
    ],
  },
  {
    id: 5,
    question: "Do you prefer your drink to have a slight energy boost (natural sugar)?",
    options: [
      { label: "Yes — I don’t mind a little glucose for better performance.", value: "yes", score: { hydration: 0, sports: 2 } },
      { label: "No — I prefer completely sugar-free.", value: "no", score: { hydration: 2, sports: 0 } },
    ],
  },
  {
    id: 6,
    question: "What best describes your goal right now?",
    options: [
      { label: "Peak athletic performance", value: "performance", score: { hydration: 0, sports: 2 } },
      { label: "Balanced hydration & wellness", value: "wellness", score: { hydration: 2, sports: 0 } },
      { label: "Stay hydrated in hot weather", value: "heat", score: { hydration: 2, sports: 0 } },
      { label: "Improve recovery and endurance", value: "endurance", score: { hydration: 0, sports: 2 } },
    ],
  },
];

export default function QuizModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string[]>>({});
  const [result, setResult] = useState<"hydration" | "sports" | null>(null);

  const handleNext = () => {
    if (currentStep < questions.length - 1) {
      setCurrentStep((c) => c + 1);
    } else {
      calculateResult();
    }
  };

  const calculateResult = () => {
    let hydrationScore = 0;
    let sportsScore = 0;

    questions.forEach((q) => {
      const selectedValues = answers[q.id] || [];
      selectedValues.forEach((val) => {
        const option = q.options.find((o) => o.value === val);
        if (option) {
          hydrationScore += option.score.hydration;
          sportsScore += option.score.sports;
        }
      });
    });

    setResult(sportsScore > hydrationScore ? "sports" : "hydration");
  };

  const handleOptionSelect = (qId: number, val: string, multi: boolean) => {
      let newAnswers = {...answers};
      if (multi) {
          const current = newAnswers[qId] || [];
          if (current.includes(val)) {
              newAnswers[qId] = current.filter(v => v !== val);
          } else {
              newAnswers[qId] = [...current, val];
          }
          setAnswers(newAnswers);
      } else {
          newAnswers = { ...newAnswers, [qId]: [val] };
          setAnswers(newAnswers);

          setTimeout(() => {
             if (currentStep < questions.length - 1) {
                 setCurrentStep(c => c + 1);
             } else {
                 // For last step, we need to calculate result using the NEW answers.
                 // We can pass the new answers to calculateResult
                 calculateResultWithAnswers(newAnswers);
             }
          }, 250);
      }
  };

  const calculateResultWithAnswers = (currentAnswers: Record<number, string[]>) => {
    let hydrationScore = 0;
    let sportsScore = 0;

    questions.forEach((q) => {
      const selectedValues = currentAnswers[q.id] || [];
      selectedValues.forEach((val) => {
        const option = q.options.find((o) => o.value === val);
        if (option) {
          hydrationScore += option.score.hydration;
          sportsScore += option.score.sports;
        }
      });
    });

    setResult(sportsScore > hydrationScore ? "sports" : "hydration");
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep((c) => c - 1);
    }
  };

  // Reset quiz when modal opens/closes
  React.useEffect(() => {
    if (!isOpen) {
      setTimeout(() => {
        setCurrentStep(0);
        setAnswers({});
        setResult(null);
      }, 300);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center px-4">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-ink/80 backdrop-blur-md"
      />

      {/* Modal Content */}
      <motion.div
        initial={{ scale: 0.96, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.96, opacity: 0, y: 20 }}
        className="relative w-full max-w-2xl bg-ink-2 border border-line rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="p-6 border-b border-line flex justify-between items-center">
           {!result && (
              <div className="flex items-center gap-4">
                {currentStep > 0 && (
                  <button onClick={handleBack} className="p-1 hover:bg-bone/5 rounded-full transition-colors" title="Back">
                    <ChevronRight className="w-4 h-4 rotate-180 text-bone-dim" />
                  </button>
                )}
                <div className="kicker">
                  Question {currentStep + 1}/{questions.length}
                </div>
              </div>
           )}
           {result && (
               <div className="kicker text-salt">Match found</div>
           )}
          <button onClick={onClose} className="p-2 hover:bg-bone/10 rounded-full transition-colors">
            <X className="w-5 h-5 text-bone-dim" />
          </button>
        </div>

        {/* Body */}
        <div className="p-8 overflow-y-auto custom-scrollbar flex-1">
          <AnimatePresence mode="wait">
            {!result ? (
              <motion.div
                key={currentStep}
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -20, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <h2 className="font-display text-2xl md:text-3xl text-bone">{questions[currentStep].question}</h2>
                <div className="grid gap-3">
                  {questions[currentStep].options.map((opt) => {
                    const isSelected = (answers[questions[currentStep].id] || []).includes(opt.value);
                    return (
                      <button
                        key={opt.value}
                        onClick={() => handleOptionSelect(questions[currentStep].id, opt.value, !!questions[currentStep].multiSelect)}
                        className={`p-4 rounded-xl text-left border transition-all duration-200 flex items-center justify-between group ${
                          isSelected
                            ? "bg-bone text-ink border-bone"
                            : "bg-ink border-line text-bone-dim hover:border-bone/30 hover:text-bone"
                        }`}
                      >
                        <span className="font-medium text-lg">{opt.label}</span>
                        {isSelected && <Check className="w-5 h-5 text-ink" />}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            ) : (
              <ResultView result={result} onClose={onClose} />
            )}
          </AnimatePresence>
        </div>

        {/* Footer (Navigation) */}
        {!result && (
          <div className="p-6 border-t border-line flex justify-between">
                {/* <div className="flex items-center gap-2 text-black px-6 py-3 rounded-full font-light  disabled:opacity-50 disabled:cursor-not-allowed transition-all italic">
                Choose one or more options
                </div> */}
            {questions[currentStep].multiSelect && (
                <button
                onClick={() => handleNext()}
                disabled={!(answers[questions[currentStep].id] && answers[questions[currentStep].id].length > 0)}
                className="flex items-center gap-2 bg-bone text-ink px-6 py-3 rounded-full font-medium hover:bg-salt disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                {currentStep === questions.length - 1 ? "Get Results" : "Next"}
                <ChevronRight className="w-5 h-5" />
                </button>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}

function ResultView({ result, onClose }: { result: "hydration" | "sports"; onClose: () => void }) {
  const isSports = result === "sports";

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="text-center space-y-6 py-4"
    >
      <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-tr from-bone/15 to-transparent border border-line flex items-center justify-center text-5xl">
        {isSports ? "⚡" : "💧"}
      </div>

      <div>
        <h2 className="font-display text-3xl text-bone mb-2">
          {isSports ? "You train hard — your hydration should too." : "You’re all about balance."}
        </h2>
        <p className="text-xl text-bone-dim">
          We recommend the <span className="font-medium" style={{ color: isSports ? "var(--color-sports)" : "var(--color-hydration)" }}>
            {isSports ? "Sports Blend" : "Hydration Blend"}
          </span>
        </p>
      </div>

      <div className="p-6 bg-ink rounded-2xl border border-line text-left space-y-4">
        <p className="text-bone-dim">
          {isSports
            ? "The Namakh Sports Blend fuels your toughest sessions with electrolytes and clean energy. Designed for endurance, athletes, and anyone who sweats a lot."
            : "The Namakh Hydration Blend keeps you energized and clear-headed every day — without sugar or heaviness. Perfect for light training, travel, or just better hydration in hot climates."
          }
        </p>
        <ul className="space-y-2">
           {isSports ? (
             <>
                <li className="flex gap-2 text-sm text-bone-dim"><Check className="w-4 h-4 text-salt"/> 1000 mg Sodium</li>
                <li className="flex gap-2 text-sm text-bone-dim"><Check className="w-4 h-4 text-salt"/> 3g Dextrose for Energy</li>
             </>
           ) : (
             <>
                <li className="flex gap-2 text-sm text-bone-dim"><Check className="w-4 h-4 text-salt"/> 600 mg Sodium</li>
                <li className="flex gap-2 text-sm text-bone-dim"><Check className="w-4 h-4 text-salt"/> Zero Sugar</li>
             </>
           )}
        </ul>
      </div>

      <div className="pt-4 flex flex-col gap-3">
        <Link
            href={isSports ? "/shop/sports-blend" : "/shop/hydration-blend"}
            className="w-full bg-bone text-ink py-4 rounded-full font-medium text-lg hover:bg-salt transition-colors"
            onClick={onClose}
        >
          Shop {isSports ? "Sports Blend" : "Hydration Blend"}
        </Link>
        <button
            onClick={onClose}
            className="text-bone-faint text-sm hover:text-bone transition-colors"
        >
            Maybe later
        </button>
      </div>
    </motion.div>
  );
}
