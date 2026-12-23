import React, { useEffect, useState } from 'react';
import { Volume2, Square } from 'lucide-react';

interface ReadAloudButtonProps {
  text: string;
  label?: string;
}

function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/\$\$/g, ' ')
    .replace(/\$/g, '')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1 over $2')
    .replace(/\\sqrt\{([^}]+)\}/g, 'square root of $1')
    .replace(/\\times/g, ' times ')
    .replace(/\\div/g, ' divided by ')
    .replace(/\\pm/g, ' plus or minus ')
    .replace(/\\leq/g, ' less than or equal to ')
    .replace(/\\geq/g, ' greater than or equal to ')
    .replace(/\\neq/g, ' not equal to ')
    .replace(/\\pi/g, ' pi ')
    .replace(/\\theta/g, ' theta ')
    .replace(/\\Delta/g, ' delta ')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export const ReadAloudButton: React.FC<ReadAloudButtonProps> = ({
  text,
  label = 'Read aloud',
}) => {
  const [speaking, setSpeaking] = useState(false);
  const supported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined';

  useEffect(() => {
    setSpeaking(false);
    if (supported) {
      window.speechSynthesis.cancel();
    }
    return () => {
      if (supported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [text, supported]);

  if (!supported || !text.trim()) {
    return null;
  }

  const handleToggle = () => {
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    const spokenText = cleanTextForSpeech(text);
    if (!spokenText) return;

    window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(spokenText);
    utterance.lang = 'en-NG';
    utterance.rate = 0.96;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={speaking}
      aria-label={speaking ? 'Stop reading question aloud' : label}
      className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
        speaking
          ? 'border-[#0B6E4F] bg-emerald-50 text-[#0B6E4F] dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-white'
      }`}
    >
      {speaking ? <Square className="h-3.5 w-3.5 fill-current" /> : <Volume2 className="h-3.5 w-3.5" />}
      <span>{speaking ? 'Stop' : 'Listen'}</span>
    </button>
  );
};
