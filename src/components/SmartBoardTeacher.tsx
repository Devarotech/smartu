import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Hand,
  HelpCircle,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Send,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { SMARTBOARD_LESSONS, type ChalkDiagramId, type SmartBoardLesson } from '../data/smartboardData';
import {
  buildLocalRaiseHandReply,
  gradeOralAnswer,
  type OralMarkingResult,
} from '../engine/smartboard';
import { apiFetch } from '../lib/api';

interface ChalkDiagramProps {
  diagramId: ChalkDiagramId;
  step: number; // 1..3
}

const ChalkDiagramCanvas: React.FC<ChalkDiagramProps> = ({ diagramId, step }) => {
  switch (diagramId) {
    case 'lungs_respiration':
      return (
        <svg viewBox="0 0 560 280" className="w-full h-auto max-h-[270px]" role="img" aria-label="Chalkboard drawing of human lungs and alveoli gas exchange">
          {/* Step 1: Trachea + C-shaped cartilage rings + Bronchi */}
          <g stroke="#f8fafc" strokeWidth="2.5" fill="none" strokeLinecap="round">
            <path d="M270 28 L270 96 M290 28 L290 96" />
            {[42, 54, 66, 78, 90].map((y) => (
              <path key={y} d={`M268 ${y} Q280 ${y + 4} 292 ${y}`} stroke="#fde68a" strokeWidth="2" />
            ))}
            <path d="M270 96 L220 135 M290 96 L340 135" strokeWidth="2.5" />
          </g>
          <text x="310" y="50" fill="#fde68a" fontSize="13" fontFamily="monospace">Trachea (cartilage rings)</text>
          <text x="150" y="108" fill="#e2e8f0" fontSize="12" fontFamily="monospace">Bronchi</text>

          {/* Step 2: Lungs + Diaphragm */}
          <g opacity={step >= 2 ? 1 : 0.18} className="transition-opacity duration-300">
            <path
              d="M250 105 C180 95 145 155 155 210 C162 238 232 236 250 212 Z"
              fill="rgba(244, 114, 182, 0.22)"
              stroke="#f9a8d4"
              strokeWidth="2.5"
            />
            <path
              d="M310 105 C380 95 415 155 405 210 C398 238 328 236 310 212 Z"
              fill="rgba(244, 114, 182, 0.22)"
              stroke="#f9a8d4"
              strokeWidth="2.5"
            />
            {/* Flattened diaphragm indicator */}
            <path d="M145 248 Q280 236 415 248" stroke="#6ee7b7" strokeWidth="3" fill="none" strokeDasharray="6 4" />
            <text x="210" y="268" fill="#6ee7b7" fontSize="12" fontFamily="monospace">
              Diaphragm (flattens on inhalation)
            </text>
          </g>

          {/* Step 3: Zoomed Alveolus & Gas Exchange */}
          <g opacity={step >= 3 ? 1 : 0.12} className="transition-opacity duration-300">
            <circle cx="478" cy="148" r="44" fill="rgba(56, 189, 248, 0.14)" stroke="#7dd3fc" strokeWidth="2.2" />
            <path d="M434 195 Q478 215 524 195" stroke="#fca5a5" strokeWidth="5" fill="none" strokeLinecap="round" />
            <text x="446" y="138" fill="#7dd3fc" fontSize="12" fontFamily="monospace">Alveolus</text>
            <text x="446" y="156" fill="#6ee7b7" fontSize="11" fontFamily="monospace">O₂ → blood</text>
            <text x="444" y="172" fill="#fca5a5" fontSize="11" fontFamily="monospace">CO₂ ← out</text>
            <text x="440" y="224" fill="#fca5a5" fontSize="11" fontFamily="monospace">Capillary</text>
          </g>
        </svg>
      );

    case 'glass_refraction':
      return (
        <svg viewBox="0 0 560 280" className="w-full h-auto max-h-[270px]" role="img" aria-label="Chalkboard drawing of light refracting through a rectangular glass block">
          {/* Glass block */}
          <rect x="130" y="100" width="300" height="90" fill="rgba(125, 211, 252, 0.16)" stroke="#7dd3fc" strokeWidth="2.5" rx="4" />
          <text x="342" y="122" fill="#bae6fd" fontSize="12" fontFamily="monospace">Glass (n ≈ 1.5)</text>
          <text x="136" y="88" fill="#e2e8f0" fontSize="12" fontFamily="monospace">Air (rarer)</text>

          {/* Step 1: Normal & Incident Ray */}
          <line x1="230" y1="32" x2="230" y2="232" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="5 5" />
          <text x="236" y="46" fill="#cbd5e1" fontSize="11" fontFamily="monospace">Normal (90°)</text>
          <line x1="145" y1="36" x2="230" y2="100" stroke="#fde047" strokeWidth="3" />
          <text x="148" y="64" fill="#fde047" fontSize="12" fontFamily="monospace">Incident ray (i)</text>

          {/* Step 2: Refracted Ray bending toward normal */}
          <g opacity={step >= 2 ? 1 : 0.15} className="transition-opacity duration-300">
            <line x1="230" y1="100" x2="275" y2="190" stroke="#6ee7b7" strokeWidth="3" />
            <text x="236" y="152" fill="#6ee7b7" fontSize="12" fontFamily="monospace">r &lt; i</text>
            <text x="140" y="176" fill="#fef08a" fontSize="12" fontFamily="monospace">n = sin i / sin r</text>
          </g>

          {/* Step 3: Emergent Ray parallel to incident */}
          <g opacity={step >= 3 ? 1 : 0.12} className="transition-opacity duration-300">
            <line x1="275" y1="150" x2="275" y2="255" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="5 5" />
            <line x1="275" y1="190" x2="360" y2="254" stroke="#fde047" strokeWidth="3" />
            <line x1="230" y1="100" x2="415" y2="238" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 4" />
            <text x="348" y="226" fill="#fde047" fontSize="12" fontFamily="monospace">Emergent ray (e = i)</text>
          </g>
        </svg>
      );

    case 'electrolysis_cell':
      return (
        <svg viewBox="0 0 560 280" className="w-full h-auto max-h-[270px]" role="img" aria-label="Chalkboard drawing of an electrolysis cell with anode and cathode">
          {/* Beaker + electrolyte */}
          <path d="M140 105 L140 245 L420 245 L420 105" stroke="#e2e8f0" strokeWidth="2.5" fill="none" />
          <rect x="143" y="138" width="274" height="104" fill="rgba(56, 189, 248, 0.18)" />
          <text x="230" y="232" fill="#bae6fd" fontSize="12" fontFamily="monospace">CuSO₄(aq) Electrolyte</text>

          {/* Step 1: Battery + Electrodes */}
          <line x1="210" y1="44" x2="210" y2="115" stroke="#fca5a5" strokeWidth="2.5" />
          <line x1="350" y1="44" x2="350" y2="115" stroke="#6ee7b7" strokeWidth="2.5" />
          <line x1="210" y1="44" x2="265" y2="44" stroke="#e2e8f0" strokeWidth="2" />
          <line x1="295" y1="44" x2="350" y2="44" stroke="#e2e8f0" strokeWidth="2" />
          <line x1="270" y1="30" x2="270" y2="58" stroke="#fca5a5" strokeWidth="3.5" />
          <line x1="286" y1="37" x2="286" y2="51" stroke="#6ee7b7" strokeWidth="3.5" />
          <text x="255" y="22" fill="#fde68a" fontSize="11" fontFamily="monospace">+  DC  −</text>

          <rect x="196" y="115" width="28" height="92" fill="#475569" stroke="#fca5a5" strokeWidth="2" />
          <rect x="336" y="115" width="28" height="92" fill="#475569" stroke="#6ee7b7" strokeWidth="2" />
          <text x="165" y="102" fill="#fca5a5" fontSize="12" fontFamily="monospace">Anode (+)</text>
          <text x="325" y="102" fill="#6ee7b7" fontSize="12" fontFamily="monospace">Cathode (−)</text>

          {/* Step 2: Ion migration */}
          <g opacity={step >= 2 ? 1 : 0.15} className="transition-opacity duration-300">
            <text x="242" y="166" fill="#6ee7b7" fontSize="12" fontFamily="monospace">Cu²⁺ ──→</text>
            <text x="236" y="192" fill="#fca5a5" fontSize="12" fontFamily="monospace">←── OH⁻</text>
          </g>

          {/* Step 3: Products */}
          <g opacity={step >= 3 ? 1 : 0.12} className="transition-opacity duration-300">
            <text x="28" y="165" fill="#fca5a5" fontSize="11" fontFamily="monospace">AN OX:</text>
            <text x="28" y="182" fill="#f8fafc" fontSize="11" fontFamily="monospace">O₂ gas ↑</text>
            <text x="432" y="165" fill="#6ee7b7" fontSize="11" fontFamily="monospace">RED CAT:</text>
            <text x="432" y="182" fill="#fdba74" fontSize="11" fontFamily="monospace">Cu(s) deposit</text>
          </g>
        </svg>
      );

    case 'circle_theorem':
      return (
        <svg viewBox="0 0 560 280" className="w-full h-auto max-h-[270px]" role="img" aria-label="Chalkboard drawing of circle theorems">
          <circle cx="235" cy="145" r="98" fill="none" stroke="#f8fafc" strokeWidth="2.5" />
          <circle cx="235" cy="145" r="4" fill="#fde047" />
          <text x="244" y="148" fill="#fde047" fontSize="12" fontFamily="monospace">O</text>

          {/* Step 1: Centre angle 2x vs Circumference angle x */}
          <polygon points="154,200 235,145 316,200" fill="rgba(253,224,71,0.14)" stroke="#fde047" strokeWidth="2.2" />
          <polyline points="154,200 235,47 316,200" fill="none" stroke="#6ee7b7" strokeWidth="2.2" />
          <text x="223" y="176" fill="#fde047" fontSize="13" fontFamily="monospace">2x</text>
          <text x="228" y="76" fill="#6ee7b7" fontSize="13" fontFamily="monospace">x</text>
          <text x="136" y="212" fill="#f8fafc" fontSize="12" fontFamily="monospace">A</text>
          <text x="322" y="212" fill="#f8fafc" fontSize="12" fontFamily="monospace">B</text>
          <text x="232" y="38" fill="#6ee7b7" fontSize="12" fontFamily="monospace">P</text>

          {/* Step 2 & 3 Notes on right side of board */}
          <g opacity={step >= 2 ? 1 : 0.15} className="transition-opacity duration-300">
            <text x="368" y="96" fill="#fde047" fontSize="13" fontFamily="monospace">∠AOB = 2 × ∠APB</text>
            <text x="368" y="130" fill="#bae6fd" fontSize="12" fontFamily="monospace">Cyclic Quad:</text>
            <text x="368" y="148" fill="#f8fafc" fontSize="12" fontFamily="monospace">∠A + ∠C = 180°</text>
          </g>
          <g opacity={step >= 3 ? 1 : 0.12} className="transition-opacity duration-300">
            <line x1="150" y1="243" x2="320" y2="243" stroke="#f9a8d4" strokeWidth="2" />
            <text x="368" y="192" fill="#f9a8d4" fontSize="12" fontFamily="monospace">Radius ⊥ Tangent</text>
            <text x="368" y="210" fill="#f8fafc" fontSize="12" fontFamily="monospace">= 90° at contact</text>
          </g>
        </svg>
      );

    case 'demand_supply':
      return (
        <svg viewBox="0 0 560 280" className="w-full h-auto max-h-[270px]" role="img" aria-label="Chalkboard drawing of demand and supply equilibrium shift">
          {/* Axes */}
          <line x1="95" y1="30" x2="95" y2="242" stroke="#f8fafc" strokeWidth="2.5" />
          <line x1="95" y1="242" x2="460" y2="242" stroke="#f8fafc" strokeWidth="2.5" />
          <text x="40" y="45" fill="#fde68a" fontSize="12" fontFamily="monospace">Price</text>
          <text x="405" y="264" fill="#fde68a" fontSize="12" fontFamily="monospace">Quantity</text>

          {/* Step 1: S1 & D1 -> E1 */}
          <line x1="130" y1="215" x2="370" y2="55" stroke="#7dd3fc" strokeWidth="2.8" />
          <text x="376" y="56" fill="#7dd3fc" fontSize="12" fontFamily="monospace">S₁</text>
          <line x1="130" y1="65" x2="340" y2="218" stroke="#f9a8d4" strokeWidth="2.8" />
          <text x="344" y="224" fill="#f9a8d4" fontSize="12" fontFamily="monospace">D₁</text>
          <circle cx="242" cy="142" r="5" fill="#fde047" />
          <text x="206" y="138" fill="#fde047" fontSize="12" fontFamily="monospace">E₁</text>

          {/* Step 2: Shift D1 -> D2 */}
          <g opacity={step >= 2 ? 1 : 0.14} className="transition-opacity duration-300">
            <line x1="190" y1="50" x2="410" y2="210" stroke="#6ee7b7" strokeWidth="2.8" />
            <text x="416" y="216" fill="#6ee7b7" fontSize="12" fontFamily="monospace">D₂ (shift →)</text>
            <circle cx="282" cy="114" r="5" fill="#6ee7b7" />
            <text x="288" y="108" fill="#6ee7b7" fontSize="12" fontFamily="monospace">E₂ (P₂↑, Q₂↑)</text>
          </g>

          {/* Step 3: Price ceiling */}
          <g opacity={step >= 3 ? 1 : 0.12} className="transition-opacity duration-300">
            <line x1="95" y1="184" x2="390" y2="184" stroke="#fca5a5" strokeWidth="2" strokeDasharray="6 4" />
            <text x="396" y="188" fill="#fca5a5" fontSize="11" fontFamily="monospace">Price ceiling (Shortage)</text>
          </g>
        </svg>
      );

    case 'concord_map':
    default:
      return (
        <svg viewBox="0 0 560 280" className="w-full h-auto max-h-[270px]" role="img" aria-label="Chalkboard diagram of subject-verb concord rules">
          <rect x="34" y="34" width="492" height="62" rx="8" fill="rgba(110, 231, 183, 0.12)" stroke="#6ee7b7" strokeWidth="1.8" />
          <text x="52" y="58" fill="#6ee7b7" fontSize="12" fontFamily="monospace">1. Accompaniment (Ignore middle phrase)</text>
          <text x="52" y="80" fill="#f8fafc" fontSize="13" fontFamily="monospace">The principal, [along with his teachers], IS here.</text>

          <g opacity={step >= 2 ? 1 : 0.16} className="transition-opacity duration-300">
            <rect x="34" y="110" width="492" height="62" rx="8" fill="rgba(253, 224, 71, 0.12)" stroke="#fde047" strokeWidth="1.8" />
            <text x="52" y="134" fill="#fde047" fontSize="12" fontFamily="monospace">2. Proximity (Agree with NEARER subject)</text>
            <text x="52" y="156" fill="#f8fafc" fontSize="13" fontFamily="monospace">Neither the boys nor the GIRL WAS late.</text>
          </g>

          <g opacity={step >= 3 ? 1 : 0.14} className="transition-opacity duration-300">
            <rect x="34" y="186" width="492" height="62" rx="8" fill="rgba(125, 211, 252, 0.12)" stroke="#7dd3fc" strokeWidth="1.8" />
            <text x="52" y="210" fill="#7dd3fc" fontSize="12" fontFamily="monospace">3. "One of the..." vs "...who"</text>
            <text x="52" y="232" fill="#f8fafc" fontSize="13" fontFamily="monospace">One of the girls IS here · ...the girls who ARE here.</text>
          </g>
        </svg>
      );
  }
};

export const SmartBoardTeacher: React.FC = () => {
  const [selectedLessonId, setSelectedLessonId] = useState<string>(SMARTBOARD_LESSONS[0].id);
  const [mode, setMode] = useState<'chalkboard' | 'oral_partner'>('chalkboard');

  // Chalkboard state
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [simplerMode, setSimplerMode] = useState(false);
  const [slowerAudio, setSlowerAudio] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  // Raise Hand Q&A state
  const [handRaised, setHandRaised] = useState(false);
  const [handQuestion, setHandQuestion] = useState('');
  const [handLoading, setHandLoading] = useState(false);
  const [handHistory, setHandHistory] = useState<Array<{ q: string; a: string }>>([]);

  // Inline Class Check Quiz
  const [quizChoice, setQuizChoice] = useState<number | null>(null);

  // Oral Study Partner (/10 rubric marking)
  const [oralInput, setOralInput] = useState('');
  const [oralResult, setOralResult] = useState<OralMarkingResult | null>(null);
  const [oralAttemptCount, setOralAttemptCount] = useState(0);
  const [showModelAnswer, setShowModelAnswer] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  const lesson: SmartBoardLesson =
    SMARTBOARD_LESSONS.find((l) => l.id === selectedLessonId) || SMARTBOARD_LESSONS[0];
  const currentStep = lesson.steps[stepIdx] || lesson.steps[0];
  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const micSupported =
    typeof window !== 'undefined' &&
    Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

  const stopSpeech = () => {
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  };

  const speakText = (text: string, slowOverride?: boolean) => {
    if (!speechSupported) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-NG';
    utter.rate = (slowOverride ?? slowerAudio) ? 0.78 : 1.0;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  // Reset per-lesson state when switching teachers
  useEffect(() => {
    stopSpeech();
    setStepIdx(0);
    setIsPlaying(false);
    setHandRaised(false);
    setHandQuestion('');
    setHandHistory([]);
    setQuizChoice(null);
    setOralInput('');
    setOralResult(null);
    setOralAttemptCount(0);
    setShowModelAnswer(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLessonId]);

  // Auto-step timer when Playing
  useEffect(() => {
    if (!isPlaying || handRaised || mode !== 'chalkboard') return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= lesson.steps.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 6500);
    return () => window.clearInterval(timer);
  }, [isPlaying, handRaised, mode, lesson.steps.length]);

  // Cleanup speech on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const handleAskTeacher = async (promptOverride?: string) => {
    const q = (promptOverride ?? handQuestion).trim();
    if (!q) return;
    setIsPlaying(false);
    setHandLoading(true);
    try {
      const res = await apiFetch<any>('/api/hub/ask', {
        method: 'POST',
        body: JSON.stringify({
          subject: lesson.subject,
          exam: 'JAMB UTME',
          questionText: `${lesson.topic}: ${q}`,
        }),
      });
      const answer =
        res?.solution?.plainEnglish ||
        res?.solution?.directAnswer ||
        buildLocalRaiseHandReply(q, lesson.topic, simplerMode, lesson.teacherName, lesson.keyConcept);
      setHandHistory((prev) => [{ q, a: `${lesson.teacherName}: ${answer}` }, ...prev]);
      setHandQuestion('');
    } catch {
      const fallback = buildLocalRaiseHandReply(
        q,
        lesson.topic,
        simplerMode,
        lesson.teacherName,
        lesson.keyConcept
      );
      setHandHistory((prev) => [{ q, a: fallback }, ...prev]);
      setHandQuestion('');
    } finally {
      setHandLoading(false);
    }
  };

  const toggleVoiceAnswer = () => {
    if (!micSupported) return;
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const rec = new SpeechRec();
    rec.lang = 'en-NG';
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (event: any) => {
      const transcript = event?.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setOralInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
      setIsListening(false);
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  const handleMarkOral = (e: React.FormEvent) => {
    e.preventDefault();
    const res = gradeOralAnswer(oralInput, lesson.oralPrompt.points);
    setOralResult(res);
    setOralAttemptCount((c) => c + 1);
  };

  const activeSpeech = simplerMode ? currentStep.simplerSpeech : currentStep.teacherSpeech;

  return (
    <div className="space-y-6 sy-enter">
      {/* Header & Mode Switcher */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
              SmartBoard AI Classroom · Chalkboard + Oral Study Partner
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-slate-950 dark:text-slate-50">
              Watch your teacher draw it, raise your hand, then answer for marks
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="SmartBoard modes"
            className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-1 self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'chalkboard'}
              onClick={() => setMode('chalkboard')}
              className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                mode === 'chalkboard'
                  ? 'bg-[#0B6E4F] text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              Chalkboard Class
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'oral_partner'}
              onClick={() => {
                stopSpeech();
                setMode('oral_partner');
              }}
              className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                mode === 'oral_partner'
                  ? 'bg-[#0B6E4F] text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              Oral Study Partner (/10)
            </button>
          </div>
        </div>

        {/* Teacher & Subject Selector */}
        <div className="flex flex-wrap gap-2">
          {SMARTBOARD_LESSONS.map((item) => {
            const active = item.id === lesson.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedLessonId(item.id)}
                className={`min-h-[42px] rounded-xl border px-3 py-1.5 text-left text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#0B6E4F] dark:border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/50 text-[#0B6E4F] dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span className="block">{item.teacherName} · {item.subject}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* MODE 1: CHALKBOARD CLASS */}
      {mode === 'chalkboard' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left 7 cols: Chalkboard Canvas + Live Caption + Controls */}
          <div className="xl:col-span-7 space-y-4">
            <div className="rounded-2xl border border-slate-800 bg-[#142c24] text-slate-50 p-5 space-y-4 shadow-sm">
              {/* Classroom Top Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-900/70 pb-3">
                <div>
                  <p className="text-xs font-semibold text-emerald-300">
                    {lesson.teacherName} · {lesson.teacherTitle}
                  </p>
                  <h3 className="text-base sm:text-lg font-semibold text-white">
                    {lesson.topic}
                  </h3>
                </div>
                <span className="text-xs font-mono tabular-nums text-emerald-200">
                  Step {stepIdx + 1} / {lesson.steps.length}
                </span>
              </div>

              {/* Animated Chalkboard SVG Stage */}
              <div className="rounded-xl bg-[#0f221b] border border-emerald-900/60 p-3">
                <ChalkDiagramCanvas diagramId={lesson.diagramId} step={currentStep.stepNumber} />
              </div>

              {/* Chalk Notes for Current Step */}
              <div className="space-y-2">
                <p className="text-sm font-semibold text-amber-200">
                  {currentStep.stepNumber}. {currentStep.heading}
                </p>
                <ul className="space-y-1.5 text-xs sm:text-sm font-mono text-slate-100">
                  {currentStep.chalkNotes.map((line) => (
                    <li key={line}>• {line}</li>
                  ))}
                </ul>
                {currentStep.examAlert && (
                  <p className="rounded-lg bg-amber-950/70 border border-amber-700/60 px-3 py-2 text-xs text-amber-100">
                    {currentStep.examAlert}
                  </p>
                )}
              </div>

              {/* Live Spoken Captions */}
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 text-sm leading-relaxed text-slate-100">
                <span className="text-xs font-semibold text-emerald-300 block mb-1">
                  {lesson.teacherName} ({simplerMode ? 'Simpler words' : 'Classroom explanation'})
                </span>
                {activeSpeech}
              </div>

              {/* Playback & Skolra-inspired Repeat / Slower / Simpler / Raise Hand Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                    disabled={stepIdx === 0}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-emerald-700/70 bg-emerald-950/50 px-3 py-1.5 text-xs font-semibold text-emerald-100 disabled:opacity-40 hover:bg-emerald-900/60"
                  >
                    <ChevronLeft className="h-4 w-4" /> Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-white"
                  >
                    {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    {isPlaying ? 'Pause' : 'Auto-step'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStepIdx((i) => Math.min(lesson.steps.length - 1, i + 1))}
                    disabled={stepIdx === lesson.steps.length - 1}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-emerald-700/70 bg-emerald-950/50 px-3 py-1.5 text-xs font-semibold text-emerald-100 disabled:opacity-40 hover:bg-emerald-900/60"
                  >
                    Next <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {speechSupported && (
                    <button
                      type="button"
                      onClick={() => (speaking ? stopSpeech() : speakText(activeSpeech))}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:bg-slate-800"
                    >
                      {speaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                      {speaking ? 'Stop' : 'Repeat'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const nextSlow = !slowerAudio;
                      setSlowerAudio(nextSlow);
                      if (speechSupported) speakText(activeSpeech, nextSlow);
                    }}
                    className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      slowerAudio
                        ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                        : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    Slower
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimplerMode((s) => !s)}
                    className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      simplerMode
                        ? 'border-emerald-400 bg-emerald-500/25 text-emerald-100'
                        : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    Simpler
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setHandRaised((h) => !h);
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-slate-950"
                  >
                    <Hand className="h-4 w-4" />
                    Raise hand
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right 5 cols: Raise Hand Q&A + Quick Class Check */}
          <div className="xl:col-span-5 space-y-5">
            {/* Raise Hand Interactive Panel */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-950 dark:text-slate-50 flex items-center gap-2">
                  <Hand className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  Ask {lesson.teacherName} a question
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {handRaised ? 'Class paused' : 'Tap to interrupt'}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {lesson.suggestedHandQuestions.map((sq) => (
                  <button
                    key={sq}
                    type="button"
                    onClick={() => {
                      setHandRaised(true);
                      handleAskTeacher(sq);
                    }}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-2.5 py-1.5 text-left text-xs text-slate-700 dark:text-slate-200 hover:border-[#0B6E4F] dark:hover:border-emerald-500"
                  >
                    {sq}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setHandRaised(true);
                  handleAskTeacher();
                }}
                className="flex gap-2"
              >
                <label htmlFor="smartboard-hand-input" className="sr-only">
                  Ask the teacher a question
                </label>
                <input
                  id="smartboard-hand-input"
                  type="text"
                  value={handQuestion}
                  onChange={(e) => setHandQuestion(e.target.value)}
                  placeholder={`Ask ${lesson.teacherName} a question...`}
                  className="min-w-0 flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100"
                />
                <button
                  type="submit"
                  disabled={handLoading || !handQuestion.trim()}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#0B6E4F] hover:bg-[#08533b] px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {handLoading ? 'Thinking...' : 'Ask'}
                </button>
              </form>

              {handHistory.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 max-h-56 overflow-y-auto">
                  {handHistory.map((item, idx) => (
                    <div key={idx} className="space-y-1 text-xs leading-relaxed">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        You: {item.q}
                      </p>
                      <p className="text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 rounded-lg p-2.5">
                        {item.a}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Inline Class Check Question */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-950 dark:text-slate-50 flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
                  In-class check question
                </h3>
                {quizChoice !== null && (
                  <button
                    type="button"
                    onClick={() => setQuizChoice(null)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reset
                  </button>
                )}
              </div>

              <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                {lesson.inlineQuiz.prompt}
              </p>

              <div className="space-y-2">
                {lesson.inlineQuiz.options.map((opt, idx) => {
                  const chosen = quizChoice === idx;
                  const isCorrect = idx === lesson.inlineQuiz.correctIndex;
                  const revealed = quizChoice !== null;
                  let style =
                    'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:border-[#0B6E4F]';
                  if (revealed && isCorrect) {
                    style =
                      'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-200';
                  } else if (revealed && chosen && !isCorrect) {
                    style =
                      'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-950 dark:text-rose-200';
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setQuizChoice(idx)}
                      className={`flex w-full min-h-[42px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs sm:text-sm font-medium transition-colors ${style}`}
                    >
                      <span>
                        <strong className="mr-2 font-mono">{String.fromCharCode(65 + idx)}.</strong>
                        {opt}
                      </span>
                      {revealed && isCorrect && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      )}
                      {revealed && chosen && !isCorrect && (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                      )}
                    </button>
                  );
                })}
              </div>

              {quizChoice !== null && (
                <p className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  <strong>{quizChoice === lesson.inlineQuiz.correctIndex ? 'Correct.' : 'Not quite.'}</strong>{' '}
                  {lesson.inlineQuiz.explanation}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODE 2: ORAL STUDY PARTNER (MARKS OUT OF 10 WITH ✓ / ½ / NOT GIVEN) */}
      {mode === 'oral_partner' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
                {lesson.oralPrompt.syllabusRef} · Attempt #{oralAttemptCount + 1}
              </p>
              {speechSupported && (
                <button
                  type="button"
                  onClick={() => speakText(lesson.oralPrompt.question)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Volume2 className="h-3.5 w-3.5" /> Read question aloud
                </button>
              )}
            </div>

            <h3 className="text-base sm:text-lg font-semibold text-slate-950 dark:text-slate-50 leading-snug">
              {lesson.oralPrompt.question}
            </h3>

            <form onSubmit={handleMarkOral} className="space-y-3">
              <label htmlFor="oral-partner-textarea" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Speak using the microphone or type your explanation in your own words:
              </label>
              <textarea
                id="oral-partner-textarea"
                rows={5}
                value={oralInput}
                onChange={(e) => setOralInput(e.target.value)}
                placeholder="Write or dictate the key exam points here..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3.5 text-sm text-slate-900 dark:text-slate-100 leading-relaxed"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {micSupported && (
                    <button
                      type="button"
                      onClick={toggleVoiceAnswer}
                      className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                        isListening
                          ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-50'
                      }`}
                    >
                      {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                      {isListening ? 'Stop listening' : 'Speak answer'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowModelAnswer((s) => !s)}
                    className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    {showModelAnswer ? 'Hide model answer' : 'Show model answer'}
                  </button>
                </div>

                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-[#0B6E4F] hover:bg-[#08533b] px-5 py-2 text-sm font-semibold text-white"
                >
                  Mark my answer (/10)
                </button>
              </div>
            </form>

            {showModelAnswer && (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/30 p-4 text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                <p className="text-xs font-bold text-[#0B6E4F] dark:text-emerald-400 mb-1">
                  Full-mark WAEC / JAMB model answer
                </p>
                {lesson.oralPrompt.modelAnswer}
              </div>
            )}
          </div>

          {/* Right 5 cols: Point-by-Point Marking Board */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#142c24] text-slate-100 p-6 space-y-4">
            <div className="flex items-baseline justify-between border-b border-emerald-900/70 pb-3">
              <div>
                <p className="text-xs font-semibold text-emerald-300">Study Partner Marking Sheet</p>
                <h3 className="text-lg font-semibold text-white">
                  {oralResult ? oralResult.verdict : 'Waiting for your answer'}
                </h3>
              </div>
              <p className="font-mono text-2xl font-bold tabular-nums text-amber-300">
                {oralResult ? `${oralResult.score} / 10` : '— / 10'}
              </p>
            </div>

            {oralResult ? (
              <div className="space-y-3">
                <ul className="space-y-2">
                  {oralResult.breakdown.map((pt) => (
                    <li
                      key={pt.id}
                      className="flex items-start justify-between gap-3 rounded-xl bg-[#0f221b] border border-emerald-900/60 p-3 text-xs"
                    >
                      <span className="leading-snug text-slate-100">{pt.label}</span>
                      <span
                        className={`shrink-0 font-mono font-bold tabular-nums ${
                          pt.status === 'given'
                            ? 'text-emerald-300'
                            : pt.status === 'partial'
                              ? 'text-amber-300'
                              : 'text-rose-300'
                        }`}
                      >
                        {pt.status === 'given'
                          ? `✓ ${pt.earned}/${pt.max}`
                          : pt.status === 'partial'
                            ? `½ ${pt.earned}/${pt.max}`
                            : `NOT GIVEN`}
                      </span>
                    </li>
                  ))}
                </ul>

                <p className="rounded-xl bg-slate-950/60 p-3 text-xs leading-relaxed text-emerald-100">
                  {oralResult.missingAdvice}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setOralResult(null);
                  }}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Improve &amp; Try Again (2nd Attempt)
                </button>
              </div>
            ) : (
              <p className="text-sm text-emerald-100/80 leading-relaxed">
                Every response is marked point-by-point against the syllabus marking scheme using{' '}
                <strong className="text-emerald-300">✓ Given</strong>,{' '}
                <strong className="text-amber-300">½ Partial</strong>, and{' '}
                <strong className="text-rose-300">NOT GIVEN</strong> so you see exactly what to add on your second try.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
