import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  FlaskConical,
  Gauge,
  LineChart,
  Microscope,
  RotateCcw,
  Sparkles,
  TestTube2,
  XCircle,
} from 'lucide-react';

type LabTab = 'vernier' | 'titration' | 'qualitative' | 'ohms_graph' | 'optics' | 'biology_specimen';

/* ======================== LAB 1: VERNIER & MICROMETER ======================== */

const VernierLab: React.FC = () => {
  const [instrument, setInstrument] = useState<'vernier' | 'micrometer'>('vernier');
  // Vernier: reading in hundredths of cm (e.g., 236 = 2.36 cm)
  const [rawCmHundredths, setRawCmHundredths] = useState<number>(236);
  const [zeroErrorHundredths, setZeroErrorHundredths] = useState<number>(2); // +0.02 cm
  // Micrometer: reading in hundredths of mm (e.g., 674 = 6.74 mm)
  const [rawMmHundredths, setRawMmHundredths] = useState<number>(674);
  const [microZeroErr, setMicroZeroErr] = useState<number>(-2); // -0.02 mm

  const [challengeMode, setChallengeMode] = useState(false);
  const [studentInput, setStudentInput] = useState('');
  const [checkResult, setCheckResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const vernierMsr = Math.floor(rawCmHundredths / 10) / 10; // e.g., 2.3 cm
  const vernierVsr = rawCmHundredths % 10; // e.g., 6
  const vernierObserved = rawCmHundredths / 100;
  const vernierZero = zeroErrorHundredths / 100;
  const vernierCorrected = Number((vernierObserved - vernierZero).toFixed(2));

  const microSleeveHalf = Math.floor(rawMmHundredths / 50) * 0.5; // 6.5 mm
  const microThimble = rawMmHundredths % 50; // 24 -> 0.24 mm
  const microObserved = rawMmHundredths / 100;
  const microZero = microZeroErr / 100;
  const microCorrected = Number((microObserved - microZero).toFixed(2));

  const startRandomChallenge = () => {
    setChallengeMode(true);
    setStudentInput('');
    setCheckResult(null);
    if (instrument === 'vernier') {
      const nextRaw = 115 + Math.floor(Math.random() * 240); // 1.15 to 3.55 cm
      const errs = [0, 2, -3, 3, -2];
      setRawCmHundredths(nextRaw);
      setZeroErrorHundredths(errs[Math.floor(Math.random() * errs.length)]);
    } else {
      const nextRaw = 215 + Math.floor(Math.random() * 650); // 2.15 to 8.65 mm
      const errs = [0, 2, -2, 3, -3];
      setRawMmHundredths(nextRaw);
      setMicroZeroErr(errs[Math.floor(Math.random() * errs.length)]);
    }
  };

  const verifyReading = () => {
    const num = Number(studentInput.trim());
    if (!Number.isFinite(num)) {
      setCheckResult({ ok: false, msg: 'Enter a valid number (for example 2.34).' });
      return;
    }
    const target = instrument === 'vernier' ? vernierCorrected : microCorrected;
    const unit = instrument === 'vernier' ? 'cm' : 'mm';
    if (Math.abs(num - target) <= 0.011) {
      setCheckResult({
        ok: true,
        msg: `Spot on! Corrected reading = ${target.toFixed(2)} ${unit}.`,
      });
    } else {
      setCheckResult({
        ok: false,
        msg: `Not quite. Observed reading is ${(instrument === 'vernier' ? vernierObserved : microObserved).toFixed(2)} ${unit}, minus zero error (${(instrument === 'vernier' ? vernierZero : microZero) >= 0 ? '+' : ''}${(instrument === 'vernier' ? vernierZero : microZero).toFixed(2)} ${unit}) = ${target.toFixed(2)} ${unit}.`,
      });
    }
  };

  // Vernier SVG scale math: 1 cm = 120px, 0.1 cm = 12px. Show window around vernier 0 mark
  const windowStartCm = Math.max(0, Math.floor(vernierObserved) - 1);
  const pxPerMm = 14;
  const vernierOriginX = 40 + (vernierObserved * 10 - windowStartCm * 10) * pxPerMm;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setInstrument('vernier');
              setCheckResult(null);
            }}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              instrument === 'vernier'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            Vernier Caliper (0.01 cm)
          </button>
          <button
            type="button"
            onClick={() => {
              setInstrument('micrometer');
              setCheckResult(null);
            }}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              instrument === 'micrometer'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            Micrometer Screw Gauge (0.01 mm)
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={startRandomChallenge}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            New WAEC Exam Reading
          </button>
          {challengeMode && (
            <button
              type="button"
              onClick={() => setChallengeMode(false)}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Show Live Answer
            </button>
          )}
        </div>
      </div>

      {/* SVG Visualization */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 overflow-x-auto">
        {instrument === 'vernier' ? (
          <svg viewBox="0 0 640 175" className="w-full min-w-[520px] h-auto select-none">
            {/* Main Scale Body */}
            <rect x="20" y="20" width="600" height="58" rx="6" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.5" />
            <text x="32" y="36" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-semibold">
              MAIN SCALE (cm)
            </text>
            {/* Main scale ticks: 40 mm span */}
            {Array.from({ length: 41 }).map((_, mmIdx) => {
              const x = 40 + mmIdx * pxPerMm;
              const isCm = mmIdx % 10 === 0;
              const isHalf = mmIdx % 5 === 0 && !isCm;
              const cmLabel = windowStartCm + mmIdx / 10;
              return (
                <g key={mmIdx}>
                  <line
                    x1={x}
                    y1={78}
                    x2={x}
                    y2={isCm ? 50 : isHalf ? 58 : 64}
                    className="stroke-slate-800 dark:stroke-slate-200"
                    strokeWidth={isCm ? 1.8 : 1.1}
                  />
                  {isCm && (
                    <text
                      x={x}
                      y={46}
                      textAnchor="middle"
                      className="fill-slate-900 dark:fill-white text-[11px] font-bold"
                    >
                      {cmLabel}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Vernier Sliding Scale: 10 divisions = 9 mm */}
            <rect
              x={vernierOriginX - 10}
              y="80"
              width={10 * 0.9 * pxPerMm + 28}
              height="68"
              rx="6"
              className="fill-emerald-50 dark:fill-emerald-950/60 stroke-emerald-600 dark:stroke-emerald-500"
              strokeWidth="1.6"
            />
            {Array.from({ length: 11 }).map((_, vIdx) => {
              const x = vernierOriginX + vIdx * 0.9 * pxPerMm;
              const isCoinciding = vIdx === vernierVsr;
              return (
                <g key={vIdx}>
                  <line
                    x1={x}
                    y1={80}
                    x2={x}
                    y2={vIdx % 5 === 0 ? 108 : 100}
                    className={
                      isCoinciding
                        ? 'stroke-amber-600 dark:stroke-amber-400'
                        : 'stroke-emerald-800 dark:stroke-emerald-300'
                    }
                    strokeWidth={isCoinciding ? 2.4 : 1.2}
                  />
                  {(vIdx === 0 || vIdx === 5 || vIdx === 10 || isCoinciding) && (
                    <text
                      x={x}
                      y={122}
                      textAnchor="middle"
                      className={
                        isCoinciding
                          ? 'fill-amber-700 dark:fill-amber-300 text-[11px] font-extrabold'
                          : 'fill-emerald-900 dark:fill-emerald-200 text-[10px] font-semibold'
                      }
                    >
                      {vIdx}
                    </text>
                  )}
                </g>
              );
            })}
            <text
              x={vernierOriginX + 55}
              y={140}
              textAnchor="middle"
              className="fill-emerald-700 dark:fill-emerald-300 text-[10px] font-semibold"
            >
              VERNIER SCALE (1 div = 0.01 cm)
            </text>
            <text x="32" y="166" className="fill-amber-700 dark:fill-amber-400 text-[11px] font-semibold">
              Highlighted orange mark shows the exact Vernier division coinciding with a Main Scale line.
            </text>
          </svg>
        ) : (
          <svg viewBox="0 0 640 185" className="w-full min-w-[520px] h-auto select-none">
            {/* Sleeve */}
            <rect x="40" y="45" width="320" height="90" rx="6" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.5" />
            {/* Datum line */}
            <line x1="40" y1="90" x2="360" y2="90" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="1.6" />
            {/* Upper 1mm marks & lower 0.5mm marks */}
            {Array.from({ length: 11 }).map((_, mm) => {
              const x = 60 + mm * 28;
              const visible = mm <= Math.floor(microSleeveHalf);
              const halfVisible = mm + 0.5 <= microSleeveHalf;
              return (
                <g key={mm}>
                  {visible && (
                    <>
                      <line x1={x} y1={90} x2={x} y2={66} className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="1.5" />
                      {mm % 5 === 0 && (
                        <text x={x} y={60} textAnchor="middle" className="fill-slate-900 dark:fill-white text-[11px] font-bold">
                          {mm}
                        </text>
                      )}
                    </>
                  )}
                  {halfVisible && mm < 10 && (
                    <line x1={x + 14} y1={90} x2={x + 14} y2={110} className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="1.3" />
                  )}
                </g>
              );
            })}

            {/* Thimble */}
            <rect x="358" y="25" width="130" height="130" rx="8" className="fill-emerald-50 dark:fill-emerald-950/60 stroke-emerald-600 dark:stroke-emerald-500" strokeWidth="1.8" />
            {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((offset) => {
              const div = (microThimble + offset + 50) % 50;
              const y = 90 - offset * 13;
              const isDatum = offset === 0;
              return (
                <g key={offset}>
                  <line
                    x1={358}
                    y1={y}
                    x2={div % 5 === 0 ? 392 : 380}
                    y2={y}
                    className={isDatum ? 'stroke-amber-600 dark:stroke-amber-400' : 'stroke-emerald-800 dark:stroke-emerald-300'}
                    strokeWidth={isDatum ? 2.4 : 1.2}
                  />
                  {(div % 5 === 0 || isDatum) && (
                    <text
                      x={404}
                      y={y + 4}
                      className={isDatum ? 'fill-amber-700 dark:fill-amber-300 text-[12px] font-extrabold' : 'fill-emerald-900 dark:fill-emerald-200 text-[10px] font-semibold'}
                    >
                      {div}
                    </text>
                  )}
                </g>
              );
            })}
            <text x="60" y="170" className="fill-slate-600 dark:fill-slate-400 text-[11px] font-semibold">
              Sleeve reading (mm) = upper 1 mm + lower 0.5 mm ticks · Thimble division aligned with datum = highlighted orange line.
            </text>
          </svg>
        )}
      </div>

      {/* Controls + Zero Error */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
            <span>Adjust {instrument === 'vernier' ? 'Vernier Jaw Position' : 'Thimble Spindle'}</span>
            {!challengeMode && (
              <span className="tabular-nums text-emerald-700 dark:text-emerald-400">
                Observed: {instrument === 'vernier' ? `${vernierObserved.toFixed(2)} cm` : `${microObserved.toFixed(2)} mm`}
              </span>
            )}
          </div>
          {instrument === 'vernier' ? (
            <input
              type="range"
              min={105}
              max={385}
              value={rawCmHundredths}
              onChange={(e) => {
                setRawCmHundredths(Number(e.target.value));
                setCheckResult(null);
              }}
              className="w-full accent-emerald-600 cursor-pointer"
            />
          ) : (
            <input
              type="range"
              min={150}
              max={950}
              value={rawMmHundredths}
              onChange={(e) => {
                setRawMmHundredths(Number(e.target.value));
                setCheckResult(null);
              }}
              className="w-full accent-emerald-600 cursor-pointer"
            />
          )}

          <div className="pt-1">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
              Instrument Zero Error (WAEC Trap Check)
            </p>
            <div className="flex flex-wrap gap-2">
              {(instrument === 'vernier' ? [-3, 0, 2] : [-2, 0, 3]).map((errVal) => {
                const active = instrument === 'vernier' ? zeroErrorHundredths === errVal : microZeroErr === errVal;
                const unit = instrument === 'vernier' ? 'cm' : 'mm';
                const label = errVal === 0 ? `No zero error (0.00 ${unit})` : `${errVal > 0 ? '+' : ''}${(errVal / 100).toFixed(2)} ${unit}`;
                return (
                  <button
                    key={errVal}
                    type="button"
                    onClick={() => {
                      if (instrument === 'vernier') setZeroErrorHundredths(errVal);
                      else setMicroZeroErr(errVal);
                      setCheckResult(null);
                    }}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer tabular-nums ${
                      active
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Reading Verification / Breakdown */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          {challengeMode ? (
            <>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Enter Corrected Reading ({instrument === 'vernier' ? 'cm' : 'mm'})
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Remember: <strong>Corrected Reading = Observed Reading − (Zero Error)</strong>. Watch the sign!
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="decimal"
                  value={studentInput}
                  onChange={(e) => setStudentInput(e.target.value)}
                  placeholder={instrument === 'vernier' ? 'e.g. 2.34' : 'e.g. 6.76'}
                  className="flex-1 min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm tabular-nums text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={verifyReading}
                  className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Check
                </button>
              </div>
              {checkResult && (
                <div
                  className={`rounded-xl p-3 text-xs flex items-start gap-2 ${
                    checkResult.ok
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-900/50'
                      : 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-900/50'
                  }`}
                >
                  {checkResult.ok ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                  <span>{checkResult.msg}</span>
                </div>
              )}
            </>
          ) : (
            <>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Live Step-by-Step Formula Breakdown
              </p>
              {instrument === 'vernier' ? (
                <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200 tabular-nums">
                  <p>1. Main Scale Reading (MSR before 0 mark) = <strong>{vernierMsr.toFixed(1)} cm</strong></p>
                  <p>2. Coinciding Vernier Division (VSR) = <strong>{vernierVsr} × 0.01 cm = {(vernierVsr * 0.01).toFixed(2)} cm</strong></p>
                  <p>3. Observed Reading = {vernierMsr.toFixed(1)} + {(vernierVsr * 0.01).toFixed(2)} = <strong>{vernierObserved.toFixed(2)} cm</strong></p>
                  <p>4. Zero Error Correction = {vernierObserved.toFixed(2)} − ({vernierZero >= 0 ? '+' : ''}{vernierZero.toFixed(2)}) = <strong className="text-emerald-700 dark:text-emerald-400 text-sm">{vernierCorrected.toFixed(2)} cm</strong></p>
                </div>
              ) : (
                <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200 tabular-nums">
                  <p>1. Sleeve Reading (check lower 0.5 mm tick!) = <strong>{microSleeveHalf.toFixed(1)} mm</strong></p>
                  <p>2. Thimble Reading = <strong>{microThimble} × 0.01 mm = {(microThimble * 0.01).toFixed(2)} mm</strong></p>
                  <p>3. Observed Reading = {microSleeveHalf.toFixed(1)} + {(microThimble * 0.01).toFixed(2)} = <strong>{microObserved.toFixed(2)} mm</strong></p>
                  <p>4. Zero Error Correction = {microObserved.toFixed(2)} − ({microZero >= 0 ? '+' : ''}{microZero.toFixed(2)}) = <strong className="text-emerald-700 dark:text-emerald-400 text-sm">{microCorrected.toFixed(2)} mm</strong></p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

/* ======================== LAB 2: CHEMISTRY TITRATION ======================== */

const TitrationLab: React.FC = () => {
  const [indicator, setIndicator] = useState<'methyl_orange' | 'phenolphthalein'>('methyl_orange');
  const [volumeAdded, setVolumeAdded] = useState<number>(0); // cm3 from 0.00 to 30.00
  const [titres, setTitres] = useState<number[]>([23.10]); // Rough titre pre-seeded
  const [molarityInput, setMolarityInput] = useState('');
  const [molarityFeedback, setMolarityFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // True endpoint for 25.0 cm3 of 0.100 mol/dm3 Na2CO3 + HCl (2:1) with slight realistic experimental jitter per run
  const endpoint = useMemo(() => {
    const offsets = [22.40, 22.50, 22.40];
    return offsets[(titres.length - 1) % offsets.length] ?? 22.40;
  }, [titres.length]);

  const isPastEndpoint = volumeAdded >= endpoint;
  const isNearEndpoint = volumeAdded >= endpoint - 0.5 && volumeAdded < endpoint;

  const flaskColor =
    indicator === 'methyl_orange'
      ? isPastEndpoint
        ? '#f97316' // Orange-pink endpoint
        : isNearEndpoint
        ? '#f59e0b'
        : '#facc15' // Yellow in base
      : isPastEndpoint
      ? '#e2e8f0' // Colourless in acid
      : isNearEndpoint
      ? '#f9a8d4'
      : '#ec4899'; // Pink in base

  const recordTitre = () => {
    if (volumeAdded < 5) return;
    setTitres((prev) => (prev.length >= 4 ? [prev[0], Number(volumeAdded.toFixed(2))] : [...prev, Number(volumeAdded.toFixed(2))]));
    setVolumeAdded(0);
  };

  // Concordant titres (exclude rough index 0, take values within ±0.20 cm3)
  const accurateTitres = titres.slice(1);
  const concordantAvg = useMemo(() => {
    if (accurateTitres.length < 2) return null;
    const sum = accurateTitres.reduce((a, b) => a + b, 0);
    return Number((sum / accurateTitres.length).toFixed(2));
  }, [accurateTitres]);

  // Reaction: Na2CO3 + 2HCl -> 2NaCl + H2O + CO2  => nA = 2, nB = 1; CB = 0.100 mol/dm3, VB = 25.0 cm3
  // CA = (2 * 0.100 * 25.0) / VA = 5.0 / VA
  const expectedCA = concordantAvg ? Number((5.0 / concordantAvg).toFixed(3)) : null;

  const checkMolarity = () => {
    if (!expectedCA) {
      setMolarityFeedback({ ok: false, msg: 'Record at least 2 concordant accurate titres (1st & 2nd) first.' });
      return;
    }
    const val = Number(molarityInput.trim());
    if (!Number.isFinite(val)) {
      setMolarityFeedback({ ok: false, msg: 'Enter your calculated concentration in mol/dm³ (e.g. 0.223).' });
      return;
    }
    if (Math.abs(val - expectedCA) <= 0.005) {
      setMolarityFeedback({
        ok: true,
        msg: `Excellent WAEC volumetric work! C_A = (2 × 0.100 × 25.0) / ${concordantAvg?.toFixed(2)} = ${expectedCA.toFixed(3)} mol/dm³.`,
      });
    } else {
      setMolarityFeedback({
        ok: false,
        msg: `Check mole ratio: Na₂CO₃ + 2HCl → 2NaCl + H₂O + CO₂ gives n_A/n_B = 2/1. So C_A = (2 × 0.100 × 25.0) / ${concordantAvg?.toFixed(2)} = ${expectedCA.toFixed(3)} mol/dm³.`,
      });
    }
  };

  const liquidHeightPx = Math.max(12, 175 - (volumeAdded / 30) * 165);
  const meniscusY = 205 - liquidHeightPx;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left: Interactive Burette & Conical Flask SVG */}
      <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Indicator Choice
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setIndicator('methyl_orange')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                indicator === 'methyl_orange'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
              }`}
            >
              Methyl Orange
            </button>
            <button
              type="button"
              onClick={() => setIndicator('phenolphthalein')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                indicator === 'phenolphthalein'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
              }`}
            >
              Phenolphthalein
            </button>
          </div>
        </div>

        <svg viewBox="0 0 280 340" className="w-full max-w-[270px] mx-auto h-auto select-none">
          {/* Retort stand */}
          <rect x="26" y="18" width="8" height="305" rx="3" className="fill-slate-400 dark:fill-slate-600" />
          <rect x="14" y="318" width="120" height="10" rx="4" className="fill-slate-500 dark:fill-slate-600" />
          <rect x="34" y="96" width="86" height="8" rx="3" className="fill-slate-400 dark:fill-slate-600" />

          {/* Burette glass */}
          <rect x="120" y="25" width="32" height="182" rx="4" className="fill-white dark:fill-slate-900 stroke-slate-400 dark:stroke-slate-600" strokeWidth="1.8" />
          {/* Acid liquid inside burette */}
          <rect x="122" y={meniscusY} width="28" height={205 - meniscusY} className="fill-sky-200/80 dark:fill-sky-500/30" />
          {/* Concave meniscus arc */}
          <path d={`M 122 ${meniscusY} Q 136 ${meniscusY + 5} 150 ${meniscusY}`} fill="none" className="stroke-sky-600 dark:stroke-sky-400" strokeWidth="1.8" />
          {/* Burette graduations */}
          {[0, 5, 10, 15, 20, 25, 30].map((v) => {
            const y = 30 + (v / 30) * 165;
            return (
              <g key={v}>
                <line x1="120" y1={y} x2="131" y2={y} className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="1.2" />
                <text x="158" y={y + 3} className="fill-slate-600 dark:fill-slate-400 text-[10px] font-semibold">
                  {v}
                </text>
              </g>
            );
          })}
          {/* Burette tap & nozzle */}
          <path d="M 132 207 L 140 207 L 138 232 L 134 232 Z" className="fill-slate-300 dark:fill-slate-600" />
          <rect x="118" y="213" width="36" height="6" rx="2" className="fill-emerald-600" />

          {/* White tile + Conical Flask */}
          <rect x="86" y="310" width="104" height="7" rx="2" className="fill-slate-200 dark:fill-slate-700" />
          <path
            d="M 124 242 L 148 242 L 148 258 L 176 306 Q 178 310 172 310 L 100 310 Q 94 310 96 306 L 124 258 Z"
            className="fill-white dark:fill-slate-900 stroke-slate-400 dark:stroke-slate-600"
            strokeWidth="1.8"
          />
          {/* Solution in conical flask */}
          <path
            d="M 111 284 L 161 284 L 174 306 Q 176 309 171 309 L 101 309 Q 96 309 98 306 Z"
            fill={flaskColor}
            className="transition-colors duration-300"
          />
          <text x="136" y="335" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[10px] font-semibold">
            25.0 cm³ of 0.100 mol/dm³ Na₂CO₃
          </text>
        </svg>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
            <span className="text-slate-600 dark:text-slate-300">Burette Reading (Lower Meniscus)</span>
            <span className="text-base font-bold text-slate-900 dark:text-white">
              {volumeAdded.toFixed(2)} cm³
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setVolumeAdded((v) => Math.min(30, Number((v + 2.0).toFixed(2))))}
              className="min-h-[40px] px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              +2.00 cm³
            </button>
            <button
              type="button"
              onClick={() => setVolumeAdded((v) => Math.min(30, Number((v + 0.5).toFixed(2))))}
              className="min-h-[40px] px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              +0.50 cm³
            </button>
            <button
              type="button"
              onClick={() => setVolumeAdded((v) => Math.min(30, Number((v + 0.1).toFixed(2))))}
              className="min-h-[40px] px-2 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-xs font-semibold text-emerald-800 dark:text-emerald-300 cursor-pointer"
            >
              +0.10 drop
            </button>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={recordTitre}
              disabled={volumeAdded < 5}
              className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
            >
              Record Endpoint ({volumeAdded.toFixed(2)} cm³)
            </button>
            <button
              type="button"
              onClick={() => setVolumeAdded(0)}
              className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
              title="Refill burette to 0.00 cm³"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {isPastEndpoint
              ? indicator === 'methyl_orange'
                ? 'Endpoint reached! Methyl orange turned from yellow to permanent orange-pink.'
                : 'Endpoint reached! Phenolphthalein turned from pink to colourless (Note: Methyl orange is the standard WAEC choice for strong acid vs Na₂CO₃).'
              : 'Slow down to +0.10 cm³ drops near 22.00 cm³ so you do not overshoot the endpoint.'}
          </p>
        </div>
      </div>

      {/* Right: WAEC Burette Table & Concentration Calculation */}
      <div className="lg:col-span-7 space-y-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              WAEC Chemistry Paper 3 · Volumetric Analysis Table
            </p>
            <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
              HCl (Solution A) vs 0.100 mol/dm³ Na₂CO₃ (Solution B, 25.0 cm³)
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Equation: <strong>Na₂CO₃(aq) + 2HCl(aq) → 2NaCl(aq) + H₂O(l) + CO₂(g)</strong>. Record all burette readings strictly to <strong>2 decimal places</strong>.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse tabular-nums">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3 font-semibold">Burette Reading (cm³)</th>
                  <th className="py-2 px-3 font-semibold">Rough</th>
                  <th className="py-2 px-3 font-semibold">1st</th>
                  <th className="py-2 px-3 font-semibold">2nd</th>
                  <th className="py-2 px-3 font-semibold">3rd</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                <tr>
                  <td className="py-2.5 pr-3 font-medium">Final Reading</td>
                  {[0, 1, 2, 3].map((idx) => (
                    <td key={idx} className="py-2.5 px-3">
                      {titres[idx] !== undefined ? titres[idx].toFixed(2) : '—'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium">Initial Reading</td>
                  {[0, 1, 2, 3].map((idx) => (
                    <td key={idx} className="py-2.5 px-3">
                      {titres[idx] !== undefined ? '0.00' : '—'}
                    </td>
                  ))}
                </tr>
                <tr className="font-bold text-emerald-700 dark:text-emerald-400">
                  <td className="py-2.5 pr-3">Volume of Acid Used (V_A)</td>
                  {[0, 1, 2, 3].map((idx) => (
                    <td key={idx} className="py-2.5 px-3">
                      {titres[idx] !== undefined ? titres[idx].toFixed(2) : '—'}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3.5 text-xs text-slate-700 dark:text-slate-200 space-y-1">
            <p className="font-semibold">
              Concordant Average Titre (excluding Rough):{' '}
              <span className="text-emerald-700 dark:text-emerald-400 tabular-nums">
                {concordantAvg !== null ? `${concordantAvg.toFixed(2)} cm³` : 'Record 1st & 2nd accurate titres to compute'}
              </span>
            </p>
            <p className="text-slate-500 dark:text-slate-400">
              WAEC Rule: Only average titres within ±0.20 cm³ of each other, and never include the Rough titre in the average.
            </p>
          </div>

          <div className="space-y-2.5 pt-1">
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
              Calculate the Concentration of HCl (C_A in mol/dm³) using C_A V_A / C_B V_B = n_A / n_B
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                inputMode="decimal"
                value={molarityInput}
                onChange={(e) => setMolarityInput(e.target.value)}
                placeholder="e.g. 0.223"
                className="flex-1 min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm tabular-nums text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={checkMolarity}
                className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                Verify C_A
              </button>
            </div>
            {molarityFeedback && (
              <div
                className={`rounded-xl p-3 text-xs flex items-start gap-2 ${
                  molarityFeedback.ok
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-900/50'
                    : 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-900/50'
                }`}
              >
                {molarityFeedback.ok ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                <span>{molarityFeedback.msg}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ======================== LAB 3: OHM'S LAW V-I GRAPH SLOPE ======================== */

const OhmsGraphLab: React.FC = () => {
  const [wireResistance, setWireResistance] = useState<number>(4.5); // Ohms
  const [showSlopeTriangle, setShowSlopeTriangle] = useState(true);
  const [studentR, setStudentR] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const dataPoints = useMemo(() => {
    const currents = [0.2, 0.4, 0.6, 0.8, 1.0];
    return currents.map((i) => ({
      i,
      v: Number((i * wireResistance).toFixed(2)),
    }));
  }, [wireResistance]);

  // SVG plot area: x in [60..460] for I in [0..1.2 A], y in [280..30] for V in [0..6.0 V]
  const mapX = (i: number) => 60 + (i / 1.2) * 400;
  const mapY = (v: number) => 280 - (v / 6.0) * 250;

  const p1 = { i: 0.2, v: Number((0.2 * wireResistance).toFixed(2)) };
  const p2 = { i: 1.0, v: Number((1.0 * wireResistance).toFixed(2)) };

  const verifySlope = () => {
    const val = Number(studentR.trim());
    if (!Number.isFinite(val)) {
      setFeedback({ ok: false, msg: 'Enter a numeric resistance in Ohms (Ω).' });
      return;
    }
    if (Math.abs(val - wireResistance) <= 0.15) {
      setFeedback({
        ok: true,
        msg: `Correct! Slope = ΔV / ΔI = (${p2.v.toFixed(2)} − ${p1.v.toFixed(2)}) / (${p2.i.toFixed(1)} − ${p1.i.toFixed(1)}) = ${wireResistance.toFixed(2)} Ω.`,
      });
    } else {
      setFeedback({
        ok: false,
        msg: `Re-check ΔV / ΔI using the large slope triangle: (${p2.v.toFixed(2)} − ${p1.v.toFixed(2)}) ÷ (1.0 − 0.2) = ${(p2.v - p1.v).toFixed(2)} ÷ 0.8 = ${wireResistance.toFixed(2)} Ω.`,
      });
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Graph of Voltage V (V) against Current I (A)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSlopeTriangle((v) => !v)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {showSlopeTriangle ? 'Hide Slope Triangle' : 'Show Large WAEC Triangle'}
            </button>
            <button
              type="button"
              onClick={() => {
                const choices = [2.5, 3.2, 4.0, 4.5, 5.2];
                const next = choices[Math.floor(Math.random() * choices.length)];
                setWireResistance(next);
                setStudentR('');
                setFeedback(null);
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
            >
              New Wire Sample
            </button>
          </div>
        </div>

        <svg viewBox="0 0 510 325" className="w-full min-w-[440px] h-auto select-none">
          {/* Grid lines */}
          {[0.2, 0.4, 0.6, 0.8, 1.0, 1.2].map((i) => (
            <g key={`gx-${i}`}>
              <line x1={mapX(i)} y1={30} x2={mapX(i)} y2={280} className="stroke-slate-200 dark:stroke-slate-800" strokeWidth="1" />
              <text x={mapX(i)} y={297} textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[10px]">
                {i.toFixed(1)}
              </text>
            </g>
          ))}
          {[1, 2, 3, 4, 5, 6].map((v) => (
            <g key={`gy-${v}`}>
              <line x1={60} y1={mapY(v)} x2={460} y2={mapY(v)} className="stroke-slate-200 dark:stroke-slate-800" strokeWidth="1" />
              <text x={48} y={mapY(v) + 4} textAnchor="end" className="fill-slate-600 dark:fill-slate-400 text-[10px]">
                {v.toFixed(1)}
              </text>
            </g>
          ))}
          {/* Axes */}
          <line x1={60} y1={280} x2={470} y2={280} className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="1.8" />
          <line x1={60} y1={280} x2={60} y2={20} className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="1.8" />
          <text x={265} y={316} textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-bold">
            Current, I (A)
          </text>
          <text x={18} y={155} textAnchor="middle" transform="rotate(-90 18 155)" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-bold">
            Potential Difference, V (V)
          </text>

          {/* Line of best fit */}
          <line
            x1={mapX(0)}
            y1={mapY(0)}
            x2={mapX(1.1)}
            y2={mapY(Math.min(6.0, 1.1 * wireResistance))}
            className="stroke-emerald-600 dark:stroke-emerald-400"
            strokeWidth="2.2"
          />

          {/* Large Right-Angled Slope Triangle */}
          {showSlopeTriangle && (
            <g>
              <line
                x1={mapX(p1.i)}
                y1={mapY(p1.v)}
                x2={mapX(p2.i)}
                y2={mapY(p1.v)}
                strokeDasharray="5 4"
                className="stroke-amber-600 dark:stroke-amber-400"
                strokeWidth="1.8"
              />
              <line
                x1={mapX(p2.i)}
                y1={mapY(p1.v)}
                x2={mapX(p2.i)}
                y2={mapY(p2.v)}
                strokeDasharray="5 4"
                className="stroke-amber-600 dark:stroke-amber-400"
                strokeWidth="1.8"
              />
              <text
                x={(mapX(p1.i) + mapX(p2.i)) / 2}
                y={mapY(p1.v) + 15}
                textAnchor="middle"
                className="fill-amber-700 dark:fill-amber-300 text-[10px] font-bold"
              >
                ΔI = {(p2.i - p1.i).toFixed(1)} A
              </text>
              <text
                x={mapX(p2.i) + 8}
                y={(mapY(p1.v) + mapY(p2.v)) / 2 + 4}
                className="fill-amber-700 dark:fill-amber-300 text-[10px] font-bold"
              >
                ΔV = {(p2.v - p1.v).toFixed(2)} V
              </text>
            </g>
          )}

          {/* Plotted points */}
          {dataPoints.map((pt) => (
            <circle
              key={pt.i}
              cx={mapX(pt.i)}
              cy={mapY(pt.v)}
              r="4.5"
              className="fill-emerald-600 dark:fill-emerald-400 stroke-white dark:stroke-slate-900"
              strokeWidth="1.5"
            />
          ))}
        </svg>
      </div>

      <div className="lg:col-span-5 space-y-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              WAEC Physics Paper 3 · Table & Slope Evaluation
            </p>
            <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
              Experimental Readings
            </h3>
          </div>
          <table className="w-full text-xs text-left border-collapse tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2">S/N</th>
                <th className="py-2">Current I (A)</th>
                <th className="py-2">Voltage V (V)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
              {dataPoints.map((pt, idx) => (
                <tr key={pt.i}>
                  <td className="py-1.5">{idx + 1}</td>
                  <td className="py-1.5">{pt.i.toFixed(2)}</td>
                  <td className="py-1.5">{pt.v.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
              Calculate Resistance R = Slope (ΔV / ΔI) in Ohms (Ω)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                inputMode="decimal"
                value={studentR}
                onChange={(e) => setStudentR(e.target.value)}
                placeholder="e.g. 4.5"
                className="flex-1 min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm tabular-nums text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={verifySlope}
                className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                Check R
              </button>
            </div>
            {feedback && (
              <div
                className={`rounded-xl p-3 text-xs flex items-start gap-2 ${
                  feedback.ok
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-900/50'
                    : 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-900/50'
                }`}
              >
                {feedback.ok ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                <span>{feedback.msg}</span>
              </div>
            )}
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3.5 text-xs text-slate-600 dark:text-slate-300 space-y-1">
            <p className="font-bold text-slate-800 dark:text-white">5 WAEC Graph Full-Marks Rules</p>
            <p>• Always label both axes with symbols AND units (e.g. V / V, I / A).</p>
            <p>• Choose a clean scale (1, 2, or 5 units per 2 cm—never 3 or 7).</p>
            <p>• Draw a large right-angled triangle covering at least half the plotted line.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ======================== LAB 4: BIOLOGY SPECIMEN LABELLING ======================== */

interface SpecimenPart {
  id: number;
  x: number;
  y: number;
  name: string;
  options: string[];
  functionNote: string;
}

const HEART_PARTS: SpecimenPart[] = [
  {
    id: 1,
    x: 158,
    y: 52,
    name: 'Aorta',
    options: ['Aorta', 'Pulmonary Vein', 'Superior Vena Cava', 'Bicuspid Valve'],
    functionNote: 'Largest artery in the body; carries oxygenated blood at high pressure from the left ventricle to all body organs.',
  },
  {
    id: 2,
    x: 94,
    y: 118,
    name: 'Right Atrium',
    options: ['Left Atrium', 'Right Atrium', 'Right Ventricle', 'Septum'],
    functionNote: 'Receives deoxygenated blood returning from the body via the superior and inferior vena cavae.',
  },
  {
    id: 3,
    x: 184,
    y: 196,
    name: 'Left Ventricle',
    options: ['Right Ventricle', 'Left Ventricle', 'Pulmonary Artery', 'Left Atrium'],
    functionNote: 'Possesses the thickest muscular wall because it pumps oxygenated blood over the longest distance around the entire body.',
  },
  {
    id: 4,
    x: 138,
    y: 192,
    name: 'Muscular Septum',
    options: ['Tricuspid Valve', 'Muscular Septum', 'Pericardium', 'Chordae Tendineae'],
    functionNote: 'Separates the right and left sides of the heart so deoxygenated and oxygenated blood never mix.',
  },
];

const FLOWER_PARTS: SpecimenPart[] = [
  {
    id: 1,
    x: 150,
    y: 58,
    name: 'Stigma',
    options: ['Anther', 'Stigma', 'Sepal', 'Ovule'],
    functionNote: 'Sticky receptive tip of the carpel where pollen grains land and germinate during pollination.',
  },
  {
    id: 2,
    x: 92,
    y: 94,
    name: 'Anther',
    options: ['Filament', 'Anther', 'Petal', 'Receptacle'],
    functionNote: 'Male reproductive sac containing pollen grains (male gametes) released for insect or wind pollination.',
  },
  {
    id: 3,
    x: 222,
    y: 110,
    name: 'Petal (Corolla)',
    options: ['Sepal (Calyx)', 'Petal (Corolla)', 'Style', 'Pedicel'],
    functionNote: 'Brightly coloured and scented in insect-pollinated flowers (e.g. Hibiscus) to attract pollinating insects.',
  },
  {
    id: 4,
    x: 150,
    y: 186,
    name: 'Ovary with Ovules',
    options: ['Receptacle', 'Ovary with Ovules', 'Anther', 'Nectary'],
    functionNote: 'After fertilisation, the ovary develops into the fruit while the ovules develop into seeds.',
  },
];

const BiologySpecimenLab: React.FC = () => {
  const [specimen, setSpecimen] = useState<'heart' | 'flower'>('heart');
  const [activePartId, setActivePartId] = useState<number>(1);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const parts = specimen === 'heart' ? HEART_PARTS : FLOWER_PARTS;
  const activePart = parts.find((p) => p.id === activePartId) || parts[0];
  const answerKey = `${specimen}-${activePart.id}`;
  const chosen = answers[answerKey];

  const correctCount = parts.filter((p) => answers[`${specimen}-${p.id}`] === p.name).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setSpecimen('heart');
              setActivePartId(1);
            }}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              specimen === 'heart'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            Mammalian Heart (LS)
          </button>
          <button
            type="button"
            onClick={() => {
              setSpecimen('flower');
              setActivePartId(1);
            }}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              specimen === 'flower'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            Dicotyledonous Flower (LS)
          </button>
        </div>
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
          Identified: {correctCount} / {parts.length} parts
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
          <svg viewBox="0 0 300 270" className="w-full max-w-[300px] mx-auto h-auto select-none">
            {specimen === 'heart' ? (
              <g>
                {/* Aorta arch */}
                <path d="M 146 95 C 142 35, 196 35, 196 86" fill="none" className="stroke-rose-500" strokeWidth="16" strokeLinecap="round" />
                {/* Vena cava */}
                <rect x="82" y="42" width="18" height="58" rx="6" className="fill-sky-500/80" />
                {/* Main heart silhouette */}
                <path
                  d="M 150 242 C 85 215, 58 158, 72 108 C 82 76, 126 74, 146 98 C 166 74, 214 76, 224 110 C 238 160, 212 216, 150 242 Z"
                  className="fill-rose-100 dark:fill-rose-950/50 stroke-rose-600 dark:stroke-rose-400"
                  strokeWidth="3"
                />
                {/* Thick left ventricular wall */}
                <path d="M 150 232 C 194 210, 214 166, 206 130" fill="none" className="stroke-rose-700 dark:stroke-rose-500" strokeWidth="10" strokeLinecap="round" />
                {/* Septum */}
                <line x1="142" y1="120" x2="146" y2="230" className="stroke-rose-600 dark:stroke-rose-400" strokeWidth="7" strokeLinecap="round" />
                {/* Chamber divider */}
                <line x1="80" y1="145" x2="212" y2="145" strokeDasharray="4 4" className="stroke-rose-500/70" strokeWidth="2" />
              </g>
            ) : (
              <g>
                {/* Pedicel & Receptacle */}
                <rect x="145" y="218" width="10" height="42" rx="3" className="fill-emerald-600" />
                <ellipse cx="150" cy="212" rx="34" ry="14" className="fill-emerald-500/80" />
                {/* Sepals */}
                <path d="M 118 212 Q 86 206 72 184 Q 100 186 126 202 Z" className="fill-emerald-600" />
                <path d="M 182 212 Q 214 206 228 184 Q 200 186 174 202 Z" className="fill-emerald-600" />
                {/* Petals */}
                <path d="M 122 198 C 60 170, 56 80, 118 76 C 134 94, 134 150, 134 196 Z" className="fill-rose-200 dark:fill-rose-900/50 stroke-rose-500" strokeWidth="2" />
                <path d="M 178 198 C 240 170, 244 80, 182 76 C 166 94, 166 150, 166 196 Z" className="fill-rose-200 dark:fill-rose-900/50 stroke-rose-500" strokeWidth="2" />
                {/* Stamens */}
                <path d="M 132 192 Q 108 140 94 98" fill="none" className="stroke-amber-600" strokeWidth="2.5" />
                <ellipse cx="92" cy="94" rx="11" ry="6" className="fill-amber-400 stroke-amber-700" strokeWidth="1.5" />
                <path d="M 168 192 Q 192 140 206 98" fill="none" className="stroke-amber-600" strokeWidth="2.5" />
                <ellipse cx="208" cy="94" rx="11" ry="6" className="fill-amber-400 stroke-amber-700" strokeWidth="1.5" />
                {/* Carpel: Ovary, Style, Stigma */}
                <ellipse cx="150" cy="186" rx="22" ry="24" className="fill-emerald-100 dark:fill-emerald-950 stroke-emerald-700" strokeWidth="2.5" />
                <circle cx="144" cy="182" r="4" className="fill-emerald-600" />
                <circle cx="156" cy="182" r="4" className="fill-emerald-600" />
                <circle cx="150" cy="194" r="4" className="fill-emerald-600" />
                <rect x="145" y="64" width="10" height="100" className="fill-emerald-200 dark:fill-emerald-900 stroke-emerald-700" strokeWidth="2" />
                <ellipse cx="150" cy="58" rx="16" ry="8" className="fill-emerald-500 stroke-emerald-800" strokeWidth="2" />
              </g>
            )}

            {/* Interactive Numbered Hotspots */}
            {parts.map((part) => {
              const isSelected = part.id === activePart.id;
              const isSolved = answers[`${specimen}-${part.id}`] === part.name;
              return (
                <g
                  key={part.id}
                  onClick={() => setActivePartId(part.id)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={part.x}
                    cy={part.y}
                    r={isSelected ? 15 : 13}
                    className={
                      isSolved
                        ? 'fill-emerald-600 stroke-white'
                        : isSelected
                        ? 'fill-slate-900 dark:fill-white stroke-emerald-500'
                        : 'fill-white dark:fill-slate-800 stroke-slate-700 dark:stroke-slate-300'
                    }
                    strokeWidth="2.5"
                  />
                  <text
                    x={part.x}
                    y={part.y + 4}
                    textAnchor="middle"
                    className={`text-[12px] font-extrabold ${
                      isSolved
                        ? 'fill-white'
                        : isSelected
                        ? 'fill-white dark:fill-slate-900'
                        : 'fill-slate-900 dark:fill-white'
                    }`}
                  >
                    {part.id}
                  </text>
                </g>
              );
            })}
          </svg>
          <p className="mt-2 text-center text-xs text-slate-500 dark:text-slate-400">
            Click any numbered hotspot (1–4) on the specimen to identify it.
          </p>
        </div>

        <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Label Point #{activePart.id}
            </p>
            <div className="flex gap-1.5">
              {parts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActivePartId(p.id)}
                  className={`w-8 h-8 rounded-lg text-xs font-bold cursor-pointer ${
                    p.id === activePart.id
                      ? 'bg-emerald-600 text-white'
                      : answers[`${specimen}-${p.id}`] === p.name
                      ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {p.id}
                </button>
              ))}
            </div>
          </div>

          <h4 className="text-base font-bold text-slate-900 dark:text-white">
            Which anatomical structure is marked #{activePart.id}?
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {activePart.options.map((opt) => {
              const isPicked = chosen === opt;
              const isCorrect = opt === activePart.name;
              let style = 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:border-emerald-400';
              if (chosen) {
                if (isCorrect) style = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200';
                else if (isPicked) style = 'border-red-400 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setAnswers((prev) => ({ ...prev, [answerKey]: opt }))}
                  className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left text-xs font-semibold transition-colors cursor-pointer ${style}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {chosen && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-1.5 text-xs">
              <p className="font-bold text-slate-900 dark:text-white">
                {chosen === activePart.name ? `Correct — ${activePart.name}` : `Correct Label: ${activePart.name}`}
              </p>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                <strong>WAEC Function:</strong> {activePart.functionNote}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ======================== LAB 5: QUALITATIVE ANALYSIS (CHEM PAPER 3 Q2) ======================== */

type ReagentId =
  | 'naoh_drops'
  | 'naoh_excess'
  | 'nh3_drops'
  | 'nh3_excess'
  | 'warm_litmus'
  | 'hcl_limewater'
  | 'bacl2_hcl'
  | 'agno3_hno3';

interface QualitativeReaction {
  observation: string;
  inference: string;
  liquidColor: string;
  precipitateColor: string | null;
  precipitateStyle?: 'gelatinous' | 'curdy' | 'chalky' | 'none';
  gasBubbles?: boolean;
  litmusTurnBlue?: boolean;
  limewaterMilky?: boolean;
}

interface UnknownSaltSample {
  id: string;
  code: string;
  formula: string;
  appearance: string;
  initialColor: string;
  cation: string;
  anion: string;
  waecExamTip: string;
  reactions: Record<ReagentId, QualitativeReaction>;
}

const QUALITATIVE_REAGENTS: Array<{ id: ReagentId; label: string; group: 'Cation' | 'Anion' }> = [
  { id: 'naoh_drops', label: 'NaOH(aq) in drops', group: 'Cation' },
  { id: 'naoh_excess', label: 'NaOH(aq) in excess', group: 'Cation' },
  { id: 'nh3_drops', label: 'NH₃(aq) in drops', group: 'Cation' },
  { id: 'nh3_excess', label: 'NH₃(aq) in excess', group: 'Cation' },
  { id: 'warm_litmus', label: 'Warm + NaOH (Red Litmus)', group: 'Cation' },
  { id: 'hcl_limewater', label: 'Dil. HCl + Limewater', group: 'Anion' },
  { id: 'bacl2_hcl', label: 'BaCl₂(aq) + Dil. HCl', group: 'Anion' },
  { id: 'agno3_hno3', label: 'AgNO₃(aq) + Dil. HNO₃', group: 'Anion' },
];

const CATION_OPTIONS = ['Zn²⁺', 'Cu²⁺', 'Fe³⁺', 'Ca²⁺', 'Pb²⁺', 'NH₄⁺'];
const ANION_OPTIONS = ['SO₄²⁻', 'Cl⁻', 'CO₃²⁻', 'NO₃⁻'];

const UNKNOWN_SALTS: UnknownSaltSample[] = [
  {
    id: 'sample_a',
    code: 'Sample A',
    formula: 'ZnSO₄',
    appearance: 'Colourless aqueous solution (crystalline white solid dissolved in distilled water)',
    initialColor: '#E0F2FE',
    cation: 'Zn²⁺',
    anion: 'SO₄²⁻',
    waecExamTip:
      'Zn²⁺ is the ONLY common WAEC cation whose white gelatinous precipitate dissolves in BOTH excess NaOH(aq) AND excess NH₃(aq).',
    reactions: {
      naoh_drops: {
        observation: 'White gelatinous precipitate formed.',
        inference: 'Zn²⁺, Al³⁺, or Pb²⁺ suspected.',
        liquidColor: '#E2E8F0',
        precipitateColor: '#F8FAFC',
        precipitateStyle: 'gelatinous',
      },
      naoh_excess: {
        observation: 'White gelatinous precipitate dissolves completely to give a clear colourless solution.',
        inference: 'Zn²⁺, Al³⁺, or Pb²⁺ present (amphoteric hydroxide).',
        liquidColor: '#E0F2FE',
        precipitateColor: null,
      },
      nh3_drops: {
        observation: 'White gelatinous precipitate formed.',
        inference: 'Zn²⁺, Al³⁺, or Pb²⁺ suspected.',
        liquidColor: '#E2E8F0',
        precipitateColor: '#F8FAFC',
        precipitateStyle: 'gelatinous',
      },
      nh3_excess: {
        observation: 'White precipitate dissolves in excess NH₃(aq) to form a colourless complex solution.',
        inference: 'Zn²⁺ confirmed (Al³⁺ and Pb²⁺ stay insoluble in excess NH₃).',
        liquidColor: '#E0F2FE',
        precipitateColor: null,
      },
      warm_litmus: {
        observation: 'No pungent gas evolved; moist red litmus remains red.',
        inference: 'NH₄⁺ absent.',
        liquidColor: '#E0F2FE',
        precipitateColor: null,
      },
      hcl_limewater: {
        observation: 'No effervescence; limewater remains clear.',
        inference: 'CO₃²⁻ and HCO₃⁻ absent.',
        liquidColor: '#E0F2FE',
        precipitateColor: null,
      },
      bacl2_hcl: {
        observation: 'Thick white precipitate formed; remains insoluble on adding excess dilute HCl.',
        inference: 'SO₄²⁻ confirmed (BaSO₄ is acid-insoluble, unlike BaSO₃ or BaCO₃).',
        liquidColor: '#F1F5F9',
        precipitateColor: '#FFFFFF',
        precipitateStyle: 'chalky',
      },
      agno3_hno3: {
        observation: 'No visible precipitate formed.',
        inference: 'Cl⁻, Br⁻, and I⁻ absent.',
        liquidColor: '#E0F2FE',
        precipitateColor: null,
      },
    },
  },
  {
    id: 'sample_b',
    code: 'Sample B',
    formula: 'CuSO₄',
    appearance: 'Clear pale sky-blue aqueous solution',
    initialColor: '#BAE6FD',
    cation: 'Cu²⁺',
    anion: 'SO₄²⁻',
    waecExamTip:
      'Pale blue precipitate turning into a deep royal-blue tetraamminecopper(II) solution in excess NH₃(aq) is WAEC’s signature confirmation for Cu²⁺.',
    reactions: {
      naoh_drops: {
        observation: 'Pale blue gelatinous precipitate formed.',
        inference: 'Cu²⁺ suspected.',
        liquidColor: '#BAE6FD',
        precipitateColor: '#38BDF8',
        precipitateStyle: 'gelatinous',
      },
      naoh_excess: {
        observation: 'Pale blue gelatinous precipitate remains INSOLUBLE in excess NaOH(aq).',
        inference: 'Cu²⁺ present.',
        liquidColor: '#BAE6FD',
        precipitateColor: '#38BDF8',
        precipitateStyle: 'gelatinous',
      },
      nh3_drops: {
        observation: 'Pale blue gelatinous precipitate formed.',
        inference: 'Cu²⁺ suspected.',
        liquidColor: '#BAE6FD',
        precipitateColor: '#38BDF8',
        precipitateStyle: 'gelatinous',
      },
      nh3_excess: {
        observation: 'Precipitate dissolves completely to form a DEEP ROYAL-BLUE solution.',
        inference: 'Cu²⁺ confirmed ([Cu(NH₃)₄]²⁺ complex formed).',
        liquidColor: '#1D4ED8',
        precipitateColor: null,
      },
      warm_litmus: {
        observation: 'No alkaline gas; red litmus stays red.',
        inference: 'NH₄⁺ absent.',
        liquidColor: '#BAE6FD',
        precipitateColor: null,
      },
      hcl_limewater: {
        observation: 'No effervescence observed.',
        inference: 'CO₃²⁻ absent.',
        liquidColor: '#BAE6FD',
        precipitateColor: null,
      },
      bacl2_hcl: {
        observation: 'White precipitate formed; remains insoluble in dilute HCl.',
        inference: 'SO₄²⁻ confirmed.',
        liquidColor: '#DBEAFE',
        precipitateColor: '#FFFFFF',
        precipitateStyle: 'chalky',
      },
      agno3_hno3: {
        observation: 'No white curdy precipitate formed.',
        inference: 'Cl⁻ absent.',
        liquidColor: '#BAE6FD',
        precipitateColor: null,
      },
    },
  },
  {
    id: 'sample_c',
    code: 'Sample C',
    formula: 'FeCl₃',
    appearance: 'Yellowish-brown aqueous solution',
    initialColor: '#FDE68A',
    cation: 'Fe³⁺',
    anion: 'Cl⁻',
    waecExamTip:
      'Distinguish Fe²⁺ (dirty green ppt) from Fe³⁺ (reddish-brown gelatinous ppt insoluble in excess NaOH and excess NH₃).',
    reactions: {
      naoh_drops: {
        observation: 'Reddish-brown gelatinous precipitate formed.',
        inference: 'Fe³⁺ suspected.',
        liquidColor: '#FEF3C7',
        precipitateColor: '#9A3412',
        precipitateStyle: 'gelatinous',
      },
      naoh_excess: {
        observation: 'Reddish-brown precipitate remains INSOLUBLE in excess NaOH(aq).',
        inference: 'Fe³⁺ confirmed.',
        liquidColor: '#FEF3C7',
        precipitateColor: '#9A3412',
        precipitateStyle: 'gelatinous',
      },
      nh3_drops: {
        observation: 'Reddish-brown gelatinous precipitate formed.',
        inference: 'Fe³⁺ suspected.',
        liquidColor: '#FEF3C7',
        precipitateColor: '#9A3412',
        precipitateStyle: 'gelatinous',
      },
      nh3_excess: {
        observation: 'Reddish-brown precipitate remains INSOLUBLE in excess NH₃(aq).',
        inference: 'Fe³⁺ confirmed.',
        liquidColor: '#FEF3C7',
        precipitateColor: '#9A3412',
        precipitateStyle: 'gelatinous',
      },
      warm_litmus: {
        observation: 'No ammonia odour; red litmus unchanged.',
        inference: 'NH₄⁺ absent.',
        liquidColor: '#FDE68A',
        precipitateColor: null,
      },
      hcl_limewater: {
        observation: 'No effervescence observed.',
        inference: 'CO₃²⁻ absent.',
        liquidColor: '#FDE68A',
        precipitateColor: null,
      },
      bacl2_hcl: {
        observation: 'No precipitate formed.',
        inference: 'SO₄²⁻ absent.',
        liquidColor: '#FDE68A',
        precipitateColor: null,
      },
      agno3_hno3: {
        observation: 'White curdy precipitate formed; insoluble in dilute HNO₃ (soluble in aqueous NH₃).',
        inference: 'Cl⁻ confirmed (AgCl precipitate).',
        liquidColor: '#FEF9C3',
        precipitateColor: '#FFFFFF',
        precipitateStyle: 'curdy',
      },
    },
  },
  {
    id: 'sample_d',
    code: 'Sample D',
    formula: 'CaCO₃',
    appearance: 'White chalky suspension / salt tested in dil. acid & solution',
    initialColor: '#F1F5F9',
    cation: 'Ca²⁺',
    anion: 'CO₃²⁻',
    waecExamTip:
      'Ca²⁺ forms a white powdery precipitate insoluble in excess NaOH(aq) and gives NO visible precipitate with NH₃(aq).',
    reactions: {
      naoh_drops: {
        observation: 'White powdery (chalky) precipitate formed.',
        inference: 'Ca²⁺ suspected.',
        liquidColor: '#F1F5F9',
        precipitateColor: '#FFFFFF',
        precipitateStyle: 'chalky',
      },
      naoh_excess: {
        observation: 'White powdery precipitate remains INSOLUBLE in excess NaOH(aq).',
        inference: 'Ca²⁺ present.',
        liquidColor: '#F1F5F9',
        precipitateColor: '#FFFFFF',
        precipitateStyle: 'chalky',
      },
      nh3_drops: {
        observation: 'No visible precipitate formed (or very slight turbidity).',
        inference: 'Ca²⁺ confirmed (NH₃ is too weak a base to precipitate Ca(OH)₂).',
        liquidColor: '#F1F5F9',
        precipitateColor: null,
      },
      nh3_excess: {
        observation: 'Solution remains clear with no precipitate.',
        inference: 'Ca²⁺ confirmed.',
        liquidColor: '#F1F5F9',
        precipitateColor: null,
      },
      warm_litmus: {
        observation: 'No pungent gas; red litmus remains red.',
        inference: 'NH₄⁺ absent.',
        liquidColor: '#F1F5F9',
        precipitateColor: null,
      },
      hcl_limewater: {
        observation: 'Brisk effervescence; colourless, odourless gas turns limewater MILKY.',
        inference: 'CO₂ gas evolved → CO₃²⁻ confirmed.',
        liquidColor: '#E2E8F0',
        precipitateColor: null,
        gasBubbles: true,
        limewaterMilky: true,
      },
      bacl2_hcl: {
        observation: 'White precipitate dissolves with effervescence on adding dilute HCl.',
        inference: 'SO₄²⁻ absent; confirms CO₃²⁻.',
        liquidColor: '#E0F2FE',
        precipitateColor: null,
        gasBubbles: true,
      },
      agno3_hno3: {
        observation: 'No curdy precipitate remains after acidifying with dilute HNO₃.',
        inference: 'Cl⁻ absent.',
        liquidColor: '#F1F5F9',
        precipitateColor: null,
      },
    },
  },
  {
    id: 'sample_e',
    code: 'Sample E',
    formula: 'Pb(NO₃)₂',
    appearance: 'Clear colourless aqueous solution',
    initialColor: '#E0F2FE',
    cation: 'Pb²⁺',
    anion: 'NO₃⁻',
    waecExamTip:
      'Both Zn²⁺ and Pb²⁺ dissolve in excess NaOH(aq), so ALWAYS add excess NH₃(aq): Zn²⁺ dissolves, while Pb²⁺ stays INSOLUBLE!',
    reactions: {
      naoh_drops: {
        observation: 'White chalky precipitate formed.',
        inference: 'Pb²⁺, Zn²⁺, or Al³⁺ suspected.',
        liquidColor: '#E2E8F0',
        precipitateColor: '#FFFFFF',
        precipitateStyle: 'chalky',
      },
      naoh_excess: {
        observation: 'White precipitate dissolves in excess NaOH(aq) to form a colourless solution.',
        inference: 'Pb²⁺, Zn²⁺, or Al³⁺ present.',
        liquidColor: '#E0F2FE',
        precipitateColor: null,
      },
      nh3_drops: {
        observation: 'White chalky precipitate formed.',
        inference: 'Pb²⁺ or Al³⁺ suspected.',
        liquidColor: '#E2E8F0',
        precipitateColor: '#FFFFFF',
        precipitateStyle: 'chalky',
      },
      nh3_excess: {
        observation: 'White precipitate remains INSOLUBLE in excess NH₃(aq).',
        inference: 'Pb²⁺ (or Al³⁺) confirmed — rules out Zn²⁺.',
        liquidColor: '#E2E8F0',
        precipitateColor: '#FFFFFF',
        precipitateStyle: 'chalky',
      },
      warm_litmus: {
        observation: 'No ammonia evolved; red litmus unchanged.',
        inference: 'NH₄⁺ absent.',
        liquidColor: '#E0F2FE',
        precipitateColor: null,
      },
      hcl_limewater: {
        observation: 'White precipitate of PbCl₂ forms in cold HCl (no CO₂ effervescence; limewater stays clear).',
        inference: 'CO₃²⁻ absent; Pb²⁺ further indicated.',
        liquidColor: '#E2E8F0',
        precipitateColor: '#FFFFFF',
        precipitateStyle: 'chalky',
      },
      bacl2_hcl: {
        observation: 'No BaSO₄ precipitate from SO₄²⁻ (any PbCl₂ dissolves on boiling).',
        inference: 'SO₄²⁻ absent.',
        liquidColor: '#E0F2FE',
        precipitateColor: null,
      },
      agno3_hno3: {
        observation: 'No precipitate formed (solution stays clear; brown-ring test with FeSO₄ + conc. H₂SO₄ is positive).',
        inference: 'Cl⁻ absent; NO₃⁻ indicated.',
        liquidColor: '#E0F2FE',
        precipitateColor: null,
      },
    },
  },
  {
    id: 'sample_f',
    code: 'Sample F',
    formula: 'NH₄Cl',
    appearance: 'Clear colourless aqueous solution',
    initialColor: '#E0F2FE',
    cation: 'NH₄⁺',
    anion: 'Cl⁻',
    waecExamTip:
      'Whenever NaOH(aq) gives NO precipitate in the cold, ALWAYS warm gently and hold moist red litmus at the mouth of the test tube to check for NH₄⁺.',
    reactions: {
      naoh_drops: {
        observation: 'No visible precipitate formed in the cold.',
        inference: 'NH₄⁺, Na⁺, or K⁺ suspected.',
        liquidColor: '#E0F2FE',
        precipitateColor: null,
      },
      naoh_excess: {
        observation: 'No precipitate formed even in excess NaOH(aq).',
        inference: 'Warm solution to test for NH₄⁺.',
        liquidColor: '#E0F2FE',
        precipitateColor: null,
      },
      nh3_drops: {
        observation: 'No visible precipitate formed.',
        inference: 'Heavy metal cations absent.',
        liquidColor: '#E0F2FE',
        precipitateColor: null,
      },
      nh3_excess: {
        observation: 'No visible precipitate formed.',
        inference: 'No insoluble metal hydroxide.',
        liquidColor: '#E0F2FE',
        precipitateColor: null,
      },
      warm_litmus: {
        observation: 'Colourless gas with choking/pungent smell turns MOIST RED LITMUS BLUE and gives white fumes with conc. HCl.',
        inference: 'NH₃ gas evolved → NH₄⁺ confirmed!',
        liquidColor: '#E0F2FE',
        precipitateColor: null,
        gasBubbles: true,
        litmusTurnBlue: true,
      },
      hcl_limewater: {
        observation: 'No effervescence; limewater stays clear.',
        inference: 'CO₃²⁻ absent.',
        liquidColor: '#E0F2FE',
        precipitateColor: null,
      },
      bacl2_hcl: {
        observation: 'No white precipitate formed.',
        inference: 'SO₄²⁻ absent.',
        liquidColor: '#E0F2FE',
        precipitateColor: null,
      },
      agno3_hno3: {
        observation: 'White curdy precipitate formed; insoluble in dilute HNO₃.',
        inference: 'Cl⁻ confirmed (AgCl).',
        liquidColor: '#F1F5F9',
        precipitateColor: '#FFFFFF',
        precipitateStyle: 'curdy',
      },
    },
  },
];

const QualitativeAnalysisLab: React.FC = () => {
  const [sampleIdx, setSampleIdx] = useState(0);
  const [activeReagent, setActiveReagent] = useState<ReagentId | null>(null);
  const [log, setLog] = useState<Array<{ reagentLabel: string; observation: string; inference: string }>>([]);
  const [pickedCation, setPickedCation] = useState('');
  const [pickedAnion, setPickedAnion] = useState('');
  const [verdict, setVerdict] = useState<{ ok: boolean; msg: string } | null>(null);

  const sample = UNKNOWN_SALTS[sampleIdx];
  const currentReaction = activeReagent ? sample.reactions[activeReagent] : null;

  const selectSample = (idx: number) => {
    setSampleIdx(idx);
    setActiveReagent(null);
    setLog([]);
    setPickedCation('');
    setPickedAnion('');
    setVerdict(null);
  };

  const applyReagent = (reagent: { id: ReagentId; label: string }) => {
    setActiveReagent(reagent.id);
    const rxn = sample.reactions[reagent.id];
    setLog((prev) => {
      if (prev.some((entry) => entry.reagentLabel === reagent.label)) return prev;
      return [...prev, { reagentLabel: reagent.label, observation: rxn.observation, inference: rxn.inference }];
    });
  };

  const handleVerifySalt = () => {
    if (!pickedCation || !pickedAnion) {
      setVerdict({ ok: false, msg: 'Select BOTH the cation and the anion before submitting your WAEC conclusion.' });
      return;
    }
    const cationOk = pickedCation === sample.cation;
    const anionOk = pickedAnion === sample.anion;
    if (cationOk && anionOk) {
      setVerdict({
        ok: true,
        msg: `Full marks! ${sample.code} is ${sample.formula} (${sample.cation} and ${sample.anion}). ${sample.waecExamTip}`,
      });
    } else {
      setVerdict({
        ok: false,
        msg: `${cationOk ? `Cation (${sample.cation}) is correct` : `Cation is ${sample.cation}, not ${pickedCation}`}; ${anionOk ? `anion (${sample.anion}) is correct` : `anion is ${sample.anion}, not ${pickedAnion}`}. ${sample.waecExamTip}`,
      });
    }
  };

  const liquidFill = currentReaction?.liquidColor || sample.initialColor;

  return (
    <div className="space-y-5">
      {/* Sample Selector Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {UNKNOWN_SALTS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => selectSample(idx)}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                idx === sampleIdx
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {s.code}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => selectSample(sampleIdx)}
          className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Wash Test Tube
        </button>
      </div>

      {/* Two-Zone Educational Simulation Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Zone: Live SVG Test Tube Bench */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-5 space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-900 dark:text-white">{sample.code} · Live Test Tube</span>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {log.length}/8 tests run
            </span>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            <strong>Initial appearance:</strong> {sample.appearance}
          </p>

          <div className="flex justify-center py-2">
            <svg viewBox="0 0 240 230" className="w-full max-w-[240px] h-auto" role="img" aria-label={`Qualitative analysis test tube for ${sample.code}`}>
              {/* Wooden test-tube rack */}
              <rect x="20" y="196" width="200" height="12" rx="4" fill="#92400E" opacity="0.8" />
              <rect x="34" y="140" width="8" height="58" fill="#78350F" opacity="0.7" />
              <rect x="198" y="140" width="8" height="58" fill="#78350F" opacity="0.7" />
              <rect x="28" y="140" width="184" height="7" rx="3" fill="#B45309" opacity="0.75" />

              {/* Moist red litmus strip at mouth when warming */}
              {activeReagent === 'warm_litmus' && (
                <g>
                  <rect
                    x="132"
                    y="16"
                    width="14"
                    height="46"
                    rx="2"
                    fill={currentReaction?.litmusTurnBlue ? '#2563EB' : '#EF4444'}
                    stroke="#1E293B"
                    strokeWidth="1"
                  />
                  <text x="152" y="34" fontSize="9" fontWeight="700" fill={currentReaction?.litmusTurnBlue ? '#2563EB' : '#DC2626'}>
                    {currentReaction?.litmusTurnBlue ? 'Litmus → BLUE' : 'Stays RED'}
                  </text>
                </g>
              )}

              {/* Limewater side indicator when HCl test run */}
              {activeReagent === 'hcl_limewater' && (
                <g>
                  <rect
                    x="166"
                    y="72"
                    width="32"
                    height="56"
                    rx="8"
                    fill={currentReaction?.limewaterMilky ? '#F8FAFC' : '#E0F2FE'}
                    stroke="#64748B"
                    strokeWidth="1.5"
                  />
                  <text x="182" y="64" textAnchor="middle" fontSize="8" fontWeight="700" fill="#475569">
                    Limewater
                  </text>
                  <text x="182" y="104" textAnchor="middle" fontSize="8" fontWeight="700" fill={currentReaction?.limewaterMilky ? '#0F172A' : '#0369A1'}>
                    {currentReaction?.limewaterMilky ? 'MILKY' : 'Clear'}
                  </text>
                </g>
              )}

              {/* Glass test tube */}
              <path
                d="M90 36 L90 166 A30 30 0 0 0 150 166 L150 36"
                fill="#FFFFFF"
                fillOpacity="0.18"
                stroke="#64748B"
                strokeWidth="3"
              />
              <ellipse cx="120" cy="36" rx="31" ry="5" fill="none" stroke="#64748B" strokeWidth="2.5" />

              {/* Liquid body */}
              <path
                d="M92 106 L92 166 A28 28 0 0 0 148 166 L148 106 Z"
                fill={liquidFill}
                opacity="0.92"
              />
              <ellipse cx="120" cy="106" rx="28" ry="4" fill={liquidFill} stroke="#94A3B8" strokeWidth="0.7" />

              {/* Precipitate layer */}
              {currentReaction?.precipitateColor && (
                <g>
                  <path
                    d="M94 156 L94 166 A26 26 0 0 0 146 166 L146 156 Q120 150 94 156 Z"
                    fill={currentReaction.precipitateColor}
                    stroke="#94A3B8"
                    strokeWidth="0.8"
                  />
                  {currentReaction.precipitateStyle === 'gelatinous' && (
                    <>
                      <circle cx="110" cy="144" r="5" fill={currentReaction.precipitateColor} opacity="0.85" />
                      <circle cx="128" cy="147" r="6" fill={currentReaction.precipitateColor} opacity="0.85" />
                      <circle cx="119" cy="136" r="4" fill={currentReaction.precipitateColor} opacity="0.7" />
                    </>
                  )}
                  {currentReaction.precipitateStyle === 'curdy' && (
                    <>
                      <rect x="103" y="142" width="8" height="6" rx="2" fill={currentReaction.precipitateColor} />
                      <rect x="122" y="145" width="9" height="6" rx="2" fill={currentReaction.precipitateColor} />
                      <rect x="114" y="135" width="7" height="5" rx="2" fill={currentReaction.precipitateColor} />
                    </>
                  )}
                </g>
              )}

              {/* Effervescence / gas bubbles */}
              {currentReaction?.gasBubbles && (
                <g fill="#FFFFFF" stroke="#0284C7" strokeWidth="1" opacity="0.9">
                  <circle cx="108" cy="140" r="3" />
                  <circle cx="124" cy="126" r="3.5" />
                  <circle cx="115" cy="112" r="2.5" />
                  <circle cx="128" cy="92" r="3" />
                  <circle cx="114" cy="76" r="2.5" />
                </g>
              )}

              {/* Bunsen gentle flame under tube for warm test */}
              {activeReagent === 'warm_litmus' && (
                <path
                  d="M120 202 Q108 218 120 225 Q132 218 120 202 Z"
                  fill="#F59E0B"
                  opacity="0.9"
                />
              )}
            </svg>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-xs space-y-1">
            <p className="font-bold text-slate-900 dark:text-white">
              {currentReaction ? 'Live Observation' : 'Select a reagent on the right to begin testing'}
            </p>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              {currentReaction
                ? currentReaction.observation
                : 'Add NaOH(aq) or NH₃(aq) in drops then excess to narrow down the cation, then run anion tests (BaCl₂, AgNO₃, Dil. HCl).'}
            </p>
            {currentReaction && (
              <p className="pt-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                WAEC Inference: {currentReaction.inference}
              </p>
            )}
          </div>
        </div>

        {/* Right Zone: Reagents + Observation Log + Conclusion Quiz */}
        <div className="lg:col-span-7 space-y-4">
          <div className="space-y-2.5">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
              1. Add WAEC Laboratory Reagents
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {QUALITATIVE_REAGENTS.map((reagent) => {
                const isActive = activeReagent === reagent.id;
                return (
                  <button
                    key={reagent.id}
                    type="button"
                    onClick={() => applyReagent(reagent)}
                    className={`min-h-[42px] px-3 py-2 rounded-xl border text-left text-xs font-semibold transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      isActive
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:border-emerald-400'
                    }`}
                  >
                    <span className="truncate">{reagent.label}</span>
                    <span className={`text-[10px] shrink-0 ${isActive ? 'text-emerald-100' : 'text-slate-400'}`}>
                      {reagent.group}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* WAEC Paper 3 Test / Observation / Inference Table */}
          {log.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                2. Your WAEC Paper 3 Practical Log
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                      <th className="py-2 px-3 font-semibold">Test</th>
                      <th className="py-2 px-3 font-semibold">Observation</th>
                      <th className="py-2 px-3 font-semibold">Inference</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                    {log.map((row) => (
                      <tr key={row.reagentLabel}>
                        <td className="py-2 px-3 font-semibold whitespace-nowrap">{row.reagentLabel}</td>
                        <td className="py-2 px-3">{row.observation}</td>
                        <td className="py-2 px-3 text-emerald-700 dark:text-emerald-400 font-medium">{row.inference}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Final Identification Check */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-4 space-y-3">
            <p className="text-xs font-bold text-slate-900 dark:text-white">
              3. Identify {sample.code} (Cation + Anion)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Cation present</span>
                <select
                  value={pickedCation}
                  onChange={(e) => {
                    setPickedCation(e.target.value);
                    setVerdict(null);
                  }}
                  className="mt-1 w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value="">Choose cation…</option>
                  {CATION_OPTIONS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>

              <label className="block text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Anion present</span>
                <select
                  value={pickedAnion}
                  onChange={(e) => {
                    setPickedAnion(e.target.value);
                    setVerdict(null);
                  }}
                  className="mt-1 w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value="">Choose anion…</option>
                  {ANION_OPTIONS.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleVerifySalt}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
              >
                Check Identification
              </button>
              <button
                type="button"
                onClick={() => selectSample((sampleIdx + 1) % UNKNOWN_SALTS.length)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500 cursor-pointer"
              >
                Next Unknown Salt
              </button>
            </div>

            {verdict && (
              <div
                className={`rounded-xl border p-3 text-xs leading-relaxed flex items-start gap-2 ${
                  verdict.ok
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200'
                    : 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200'
                }`}
              >
                {verdict.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                )}
                <span>{verdict.msg}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ======================== LAB 6: PHYSICS CONVEX LENS RAY OPTICS ======================== */

const OPTICS_PRESETS = [
  { label: 'Beyond 2F (Camera / Eye)', u: 45, f: 15 },
  { label: 'At 2F (Photocopier)', u: 30, f: 15 },
  { label: 'Between F & 2F (Projector)', u: 22, f: 15 },
  { label: 'At F (Searchlight)', u: 15, f: 15 },
  { label: 'Inside F (Magnifying Glass)', u: 10, f: 15 },
];

const ConvexLensOpticsLab: React.FC = () => {
  const [fCm, setFCm] = useState<number>(15);
  const [uCm, setUCm] = useState<number>(30);
  const [challengeMode, setChallengeMode] = useState(false);
  const [vGuess, setVGuess] = useState('');
  const [challengeFeedback, setChallengeFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Real-is-positive convention: 1/u + 1/v = 1/f  =>  v = (u * f) / (u - f)
  const atFocus = Math.abs(uCm - fCm) < 0.01;
  const vCm = atFocus ? null : Number(((uCm * fCm) / (uCm - fCm)).toFixed(1));
  const magnification = vCm !== null ? Number(Math.abs(vCm / uCm).toFixed(2)) : null;

  const imageNature = useMemo(() => {
    if (atFocus || vCm === null || magnification === null) {
      return {
        summary: 'Image formed at Infinity (parallel emerging rays)',
        application: 'Searchlight / Spotlight beam',
        kind: 'infinity' as const,
      };
    }
    if (vCm < 0) {
      return {
        summary: 'Virtual · Erect (Upright) · Magnified · Same side as object',
        application: 'Simple Magnifying Glass / Reading Lens',
        kind: 'virtual' as const,
      };
    }
    const sizeWord =
      Math.abs(magnification - 1) < 0.05
        ? 'Same Size as Object'
        : magnification > 1
        ? 'Magnified'
        : 'Diminished';
    return {
      summary: `Real · Inverted · ${sizeWord} · Opposite side of lens`,
      application:
        magnification > 1.05
          ? 'Slide / Cinema Projector'
          : Math.abs(magnification - 1) <= 0.05
          ? 'Photocopier (1:1 inversion)'
          : 'Camera / Human Eye',
      kind: 'real' as const,
    };
  }, [atFocus, vCm, magnification]);

  // SVG Optical Bench Geometry
  const lensX = 320;
  const axisY = 125;
  const pxPerCm = 4.5; // 60 cm = 270 px
  const objHeightPx = 38;
  const objX = lensX - uCm * pxPerCm;
  const objTopY = axisY - objHeightPx;
  const fLeftX = lensX - fCm * pxPerCm;
  const fRightX = lensX + fCm * pxPerCm;
  const twoFLeftX = lensX - 2 * fCm * pxPerCm;
  const twoFRightX = lensX + 2 * fCm * pxPerCm;

  // Image coordinates clamped safely inside SVG viewBox (0..640, 12..238)
  const rawImgX = vCm !== null ? lensX + vCm * pxPerCm : null;
  const imgInBounds = rawImgX !== null && rawImgX >= 18 && rawImgX <= 622;
  const imgHeightPx =
    vCm !== null && magnification !== null
      ? Math.min(92, objHeightPx * magnification) * (vCm > 0 ? 1 : -1) // +down (inverted), -up (erect)
      : 0;
  const imgTipY = axisY + imgHeightPx;

  const startOpticsChallenge = () => {
    const pairs = [
      { f: 10, u: 15 }, // v = 30
      { f: 12, u: 24 }, // v = 24
      { f: 15, u: 45 }, // v = 22.5
      { f: 20, u: 30 }, // v = 60
      { f: 15, u: 10 }, // v = -30
      { f: 20, u: 12 }, // v = -30
    ];
    const pick = pairs[Math.floor(Math.random() * pairs.length)];
    setFCm(pick.f);
    setUCm(pick.u);
    setChallengeMode(true);
    setVGuess('');
    setChallengeFeedback(null);
  };

  const checkOpticsAnswer = () => {
    if (vCm === null) return;
    const parsed = Number(vGuess.trim());
    if (!Number.isFinite(parsed)) {
      setChallengeFeedback({ ok: false, msg: 'Enter a valid number in cm (use a minus sign for a virtual image, e.g. -30).' });
      return;
    }
    if (Math.abs(parsed - vCm) <= 0.5 || (vCm < 0 && Math.abs(parsed - Math.abs(vCm)) <= 0.5 && vGuess.toLowerCase().includes('v'))) {
      setChallengeFeedback({
        ok: true,
        msg: `Spot on! Using 1/v = 1/${fCm} − 1/${uCm}, v = ${vCm} cm (${vCm < 0 ? 'virtual image on same side' : 'real image on opposite side'}), magnification m = ${magnification}×.`,
      });
    } else {
      setChallengeFeedback({
        ok: false,
        msg: `Not quite. 1/v = 1/f − 1/u = 1/${fCm} − 1/${uCm} = ${(1 / fCm - 1 / uCm).toFixed(4)} ⇒ v = ${vCm} cm (${vCm < 0 ? 'negative sign shows a virtual image' : 'positive sign shows a real image'}).`,
      });
    }
  };

  return (
    <div className="space-y-5">
      {/* Presets & Challenge Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {OPTICS_PRESETS.map((p) => {
            const active = uCm === p.u && fCm === p.f && !challengeMode;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setChallengeMode(false);
                  setChallengeFeedback(null);
                  setFCm(p.f);
                  setUCm(p.u);
                }}
                className={`min-h-[36px] px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={startOpticsChallenge}
          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 cursor-pointer whitespace-nowrap"
        >
          <Sparkles className="w-3.5 h-3.5" />
          WAEC Calculation Challenge
        </button>
      </div>

      {/* Interactive SVG Optical Bench */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-4 overflow-x-auto">
        <svg viewBox="0 0 640 250" className="w-full min-w-[540px] h-auto select-none" role="img" aria-label="Convex lens principal ray diagram">
          {/* Optical Axis */}
          <line x1="16" y1={axisY} x2="624" y2={axisY} className="stroke-slate-400 dark:stroke-slate-600" strokeWidth="1.4" strokeDasharray="4 3" />

          {/* Convex Lens */}
          <path
            d={`M ${lensX} 26 Q ${lensX + 16} ${axisY} ${lensX} 224 Q ${lensX - 16} ${axisY} ${lensX} 26 Z`}
            fill="#0EA5E9"
            fillOpacity="0.18"
            stroke="#0284C7"
            strokeWidth="2"
          />
          <line x1={lensX} y1="22" x2={lensX} y2="228" stroke="#0284C7" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
          <text x={lensX} y="16" textAnchor="middle" className="fill-sky-700 dark:fill-sky-400 text-[10px] font-bold">
            Convex Lens (f = {fCm} cm)
          </text>

          {/* Focal markers F, 2F on both sides */}
          {[
            { x: twoFLeftX, lbl: '2F' },
            { x: fLeftX, lbl: 'F' },
            { x: fRightX, lbl: 'F′' },
            { x: twoFRightX, lbl: '2F′' },
          ]
            .filter((pt) => pt.x > 22 && pt.x < 618)
            .map((pt) => (
              <g key={pt.lbl}>
                <circle cx={pt.x} cy={axisY} r="3" className="fill-slate-600 dark:fill-slate-300" />
                <text x={pt.x} y={axisY + 15} textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[10px] font-mono font-bold">
                  {pt.lbl}
                </text>
              </g>
            ))}

          {/* Object Arrow (Emerald) */}
          <line x1={objX} y1={axisY} x2={objX} y2={objTopY} stroke="#059669" strokeWidth="3.2" />
          <polygon points={`${objX},${objTopY - 6} ${objX - 5},${objTopY + 4} ${objX + 5},${objTopY + 4}`} fill="#059669" />
          <text x={objX} y={objTopY - 10} textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 text-[10px] font-bold">
            Object (u={uCm}cm)
          </text>

          {/* Principal Ray 1: Parallel to axis from object tip to lens, then through F′ */}
          <line x1={objX} y1={objTopY} x2={lensX} y2={objTopY} stroke="#D97706" strokeWidth="1.6" />
          {!challengeMode && !atFocus && vCm !== null && vCm > 0 && imgInBounds && rawImgX !== null ? (
            <>
              <line x1={lensX} y1={objTopY} x2={rawImgX} y2={imgTipY} stroke="#D97706" strokeWidth="1.6" />
              {/* Principal Ray 2: Straight through optical centre O */}
              <line x1={objX} y1={objTopY} x2={rawImgX} y2={imgTipY} stroke="#2563EB" strokeWidth="1.6" />
              {/* Real Inverted Image Arrow */}
              <line x1={rawImgX} y1={axisY} x2={rawImgX} y2={imgTipY} stroke="#DC2626" strokeWidth="3.2" />
              <polygon
                points={`${rawImgX},${imgTipY + 6} ${rawImgX - 5},${imgTipY - 4} ${rawImgX + 5},${imgTipY - 4}`}
                fill="#DC2626"
              />
              <text x={rawImgX} y={Math.min(242, imgTipY + 18)} textAnchor="middle" className="fill-red-700 dark:fill-red-400 text-[10px] font-bold">
                Real Image (v={vCm}cm)
              </text>
            </>
          ) : !challengeMode && !atFocus && vCm !== null && vCm < 0 && imgInBounds && rawImgX !== null ? (
            <>
              {/* Emerging diverging rays to the right */}
              <line
                x1={lensX}
                y1={objTopY}
                x2={620}
                y2={objTopY + ((axisY - objTopY) / (fRightX - lensX)) * (620 - lensX)}
                stroke="#D97706"
                strokeWidth="1.5"
              />
              <line
                x1={objX}
                y1={objTopY}
                x2={620}
                y2={objTopY + ((axisY - objTopY) / (lensX - objX)) * (620 - objX)}
                stroke="#2563EB"
                strokeWidth="1.5"
              />
              {/* Backward virtual dashed extensions */}
              <line x1={lensX} y1={objTopY} x2={rawImgX} y2={imgTipY} stroke="#D97706" strokeWidth="1.3" strokeDasharray="4 4" />
              <line x1={objX} y1={objTopY} x2={rawImgX} y2={imgTipY} stroke="#2563EB" strokeWidth="1.3" strokeDasharray="4 4" />
              {/* Virtual Erect Image Arrow */}
              <line x1={rawImgX} y1={axisY} x2={rawImgX} y2={imgTipY} stroke="#0284C7" strokeWidth="3.2" strokeDasharray="4 2" />
              <polygon
                points={`${rawImgX},${imgTipY - 6} ${rawImgX - 5},${imgTipY + 4} ${rawImgX + 5},${imgTipY + 4}`}
                fill="#0284C7"
              />
              <text x={rawImgX} y={Math.max(18, imgTipY - 10)} textAnchor="middle" className="fill-sky-700 dark:fill-sky-400 text-[10px] font-bold">
                Virtual Image (v={vCm}cm)
              </text>
            </>
          ) : !challengeMode ? (
            <>
              {/* Parallel rays (at F) or off-bench large image */}
              <line
                x1={lensX}
                y1={objTopY}
                x2={620}
                y2={objTopY + ((axisY - objTopY) / Math.max(10, fRightX - lensX)) * (620 - lensX)}
                stroke="#D97706"
                strokeWidth="1.5"
              />
              <line
                x1={objX}
                y1={objTopY}
                x2={620}
                y2={objTopY + ((axisY - objTopY) / Math.max(10, lensX - objX)) * (620 - objX)}
                stroke="#2563EB"
                strokeWidth="1.5"
              />
              <text x="470" y="42" textAnchor="middle" className="fill-amber-700 dark:fill-amber-400 text-[11px] font-bold">
                {atFocus ? 'Rays emerge parallel → Image at ∞' : `Image formed off-bench at v = ${vCm} cm`}
              </text>
            </>
          ) : (
            <text x="470" y="105" textAnchor="middle" className="fill-amber-700 dark:fill-amber-400 text-[12px] font-bold">
              Challenge Mode: Calculate v from 1/u + 1/v = 1/f
            </text>
          )}
        </svg>
      </div>

      {/* Controls & Live Readout Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 space-y-4 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-slate-700 dark:text-slate-200">Object Distance (u)</span>
              <span className="font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">{uCm} cm</span>
            </div>
            <input
              type="range"
              min={8}
              max={60}
              step={1}
              disabled={challengeMode}
              value={uCm}
              onChange={(e) => setUCm(Number(e.target.value))}
              className="w-full accent-emerald-600 cursor-pointer disabled:opacity-50"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-slate-700 dark:text-slate-200">Focal Length (f)</span>
              <span className="font-mono text-sky-700 dark:text-sky-400 tabular-nums">{fCm} cm</span>
            </div>
            <input
              type="range"
              min={10}
              max={25}
              step={1}
              disabled={challengeMode}
              value={fCm}
              onChange={(e) => setFCm(Number(e.target.value))}
              className="w-full accent-sky-600 cursor-pointer disabled:opacity-50"
            />
          </div>

          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            WAEC Lens Formula: 1/u + 1/v = 1/f  ·  Magnification m = |v / u|  ·  Power P = 100 / f(cm) = {(100 / fCm).toFixed(2)} D
          </p>
        </div>

        <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-4 space-y-3">
          {challengeMode ? (
            <div className="space-y-3">
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                WAEC Optics Calculation: Given u = {uCm} cm and f = {fCm} cm, find image distance v (in cm):
              </p>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={vGuess}
                  onChange={(e) => setVGuess(e.target.value)}
                  placeholder="e.g. 30 or -30"
                  className="flex-1 min-w-[140px] min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-mono text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={checkOpticsAnswer}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                >
                  Check v
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setChallengeMode(false);
                    setChallengeFeedback(null);
                  }}
                  className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Exit Challenge
                </button>
              </div>
              {challengeFeedback && (
                <div
                  className={`rounded-xl border p-3 text-xs leading-relaxed flex items-start gap-2 ${
                    challengeFeedback.ok
                      ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200'
                      : 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200'
                  }`}
                >
                  {challengeFeedback.ok ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                  )}
                  <span>{challengeFeedback.msg}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-3 tabular-nums">
                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Image Distance (v)</span>
                  <p className="mt-0.5 font-mono text-lg font-extrabold text-slate-900 dark:text-white">
                    {vCm !== null ? `${vCm} cm` : '∞ (Infinity)'}
                  </p>
                </div>
                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Magnification (m = |v/u|)</span>
                  <p className="mt-0.5 font-mono text-lg font-extrabold text-emerald-700 dark:text-emerald-400">
                    {magnification !== null ? `${magnification}×` : '∞'}
                  </p>
                </div>
              </div>
              <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                <strong>Image Properties:</strong> {imageNature.summary}
              </p>
              <p className="text-slate-600 dark:text-slate-400">
                <strong>Real-world instrument:</strong> {imageNature.application}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ======================== MAIN PRACTICAL LABS SHELL ======================== */

export const WaecPracticalLabs: React.FC = () => {
  const [activeTab, setActiveTab] = useState<LabTab>('vernier');

  const tabs: Array<{ id: LabTab; label: string; sub: string; icon: React.ReactNode }> = [
    { id: 'vernier', label: 'Vernier & Micrometer', sub: 'Physics Paper 3 Q1', icon: <Gauge className="w-4 h-4" /> },
    { id: 'optics', label: 'Convex Lens Optics', sub: 'Physics Paper 3 Q2', icon: <Eye className="w-4 h-4" /> },
    { id: 'ohms_graph', label: 'Ohm’s Law V–I Slope', sub: 'Physics Paper 3 Q3', icon: <LineChart className="w-4 h-4" /> },
    { id: 'titration', label: 'Volumetric Titration', sub: 'Chemistry Paper 3 Q1', icon: <FlaskConical className="w-4 h-4" /> },
    { id: 'qualitative', label: 'Qualitative Analysis', sub: 'Chemistry Paper 3 Q2', icon: <TestTube2 className="w-4 h-4" /> },
    { id: 'biology_specimen', label: 'Specimen Labelling', sub: 'Biology Paper 3', icon: <Microscope className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
          WASSCE Paper 3 Practical & Alternative-to-Practical · 6 Interactive Labs
        </p>
        <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
          Interactive WAEC Science Practical Labs
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
          Master high-mark practical skills hands-on—vernier & micrometer zero errors, convex lens ray optics, concordant burette titres, cation & anion salt tests, WAEC V–I graph slopes, and anatomical specimen labelling.
        </p>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {tabs.map((tab) => {
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[54px] px-3.5 py-3 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-2.5 ${
                  active
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-slate-800 dark:text-slate-200 hover:border-emerald-400'
                }`}
              >
                <span className="shrink-0">{tab.icon}</span>
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{tab.label}</p>
                  <p className={`text-[11px] truncate ${active ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'}`}>
                    {tab.sub}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
        {activeTab === 'vernier' && <VernierLab />}
        {activeTab === 'optics' && <ConvexLensOpticsLab />}
        {activeTab === 'ohms_graph' && <OhmsGraphLab />}
        {activeTab === 'titration' && <TitrationLab />}
        {activeTab === 'qualitative' && <QualitativeAnalysisLab />}
        {activeTab === 'biology_specimen' && <BiologySpecimenLab />}
      </div>
    </div>
  );
};
