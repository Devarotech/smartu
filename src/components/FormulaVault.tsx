import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  RefreshCw,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { FORMULA_VAULT_ITEMS, type FormulaItem } from '../data/formulaVaultData';
import { generateFormulaExample, listFormulaSubjects } from '../engine/formulaVault';
import { MathFormulaText } from './MathFormulaText';

const MASTERED_STORAGE_KEY = 'smartyou_formula_mastered_v1';

export const FormulaVault: React.FC = () => {
  const subjects = useMemo(() => ['All', ...listFormulaSubjects()], []);
  const [selectedSubject, setSelectedSubject] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(FORMULA_VAULT_ITEMS[0].id);
  const [exampleSeed, setExampleSeed] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [masteredIds, setMasteredIds] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(MASTERED_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(MASTERED_STORAGE_KEY, JSON.stringify(masteredIds));
    } catch {
      // ignore storage quota error
    }
  }, [masteredIds]);

  const filteredFormulas = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FORMULA_VAULT_ITEMS.filter((f) => {
      if (selectedSubject !== 'All' && f.subject !== selectedSubject) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.topic.toLowerCase().includes(q) ||
        f.subject.toLowerCase().includes(q) ||
        f.symbols.some((s) => s.meaning.toLowerCase().includes(q) || s.symbol.toLowerCase().includes(q))
      );
    });
  }, [selectedSubject, query]);

  const activeFormula: FormulaItem =
    filteredFormulas.find((f) => f.id === selectedId) ||
    filteredFormulas[0] ||
    FORMULA_VAULT_ITEMS[0];

  const example = useMemo(
    () => generateFormulaExample(activeFormula.id, exampleSeed),
    [activeFormula.id, exampleSeed]
  );

  const masteredCount = Object.values(masteredIds).filter(Boolean).length;

  const handleSelectFormula = (id: string) => {
    setSelectedId(id);
    setExampleSeed(0);
    setSelectedOption(null);
  };

  const handleAnotherExample = () => {
    setExampleSeed((s) => s + 1);
    setSelectedOption(null);
  };

  const handleCheckOption = (idx: number) => {
    setSelectedOption(idx);
    if (idx === example.checkQuestion.correctIndex) {
      setMasteredIds((prev) => ({ ...prev, [activeFormula.id]: true }));
    }
  };

  return (
    <div className="space-y-6 sy-enter">
      {/* Top Banner */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
              Interactive Formula Vault · Know what every letter means
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-slate-950 dark:text-slate-50">
              Symbol meanings, SI units, infinite worked examples &amp; instant checks
            </h2>
          </div>
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
            {masteredCount} / {FORMULA_VAULT_ITEMS.length} formulas mastered
          </p>
        </div>

        {/* Search + Subject Filter */}
        <div className="flex flex-col gap-3">
          <div className="relative w-full max-w-xl">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <label htmlFor="formula-vault-search" className="sr-only">
              Search formulas by name, topic, or symbol
            </label>
            <input
              id="formula-vault-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search formula, topic, or symbol (e.g. Ohm, titration, PED)..."
              className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {subjects.map((subj) => {
              const active = selectedSubject === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSelectedSubject(subj)}
                  className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'border-[#0B6E4F] bg-[#0B6E4F] text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {subj}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Split: Left List + Right Deep Formula Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Formula Selector List */}
        <div className="xl:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-1.5 max-h-[680px] overflow-y-auto">
          {filteredFormulas.length === 0 ? (
            <p className="p-4 text-sm text-slate-500 dark:text-slate-400">
              No formulas match &ldquo;{query}&rdquo;. Try clearing your search filter.
            </p>
          ) : (
            filteredFormulas.map((item) => {
              const active = item.id === activeFormula.id;
              const mastered = Boolean(masteredIds[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectFormula(item.id)}
                  className={`flex w-full items-start justify-between gap-2 rounded-xl border p-3 text-left transition-colors ${
                    active
                      ? 'border-[#0B6E4F] dark:border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/45'
                      : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {item.subject} · {item.topic}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-950 dark:text-slate-50 truncate">
                      {item.name}
                    </p>
                  </div>
                  {mastered && (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-[#0B6E4F] dark:text-emerald-400 mt-1"
                      aria-label="Mastered"
                    />
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Active Formula Detail + Worked Example + Self-Check */}
        <div className="xl:col-span-8 space-y-5">
          {/* Formula Display & Symbol Dictionary */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {activeFormula.subject} · {activeFormula.topic}
                </p>
                <h3 className="mt-0.5 font-display text-xl font-semibold text-slate-950 dark:text-slate-50">
                  {activeFormula.name}
                </h3>
              </div>
              {masteredIds[activeFormula.id] && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" /> Formula mastered
                </span>
              )}
            </div>

            {/* Rendered KaTeX Formula Card */}
            <div className="rounded-xl bg-slate-950 text-white px-6 py-5 text-center text-xl sm:text-2xl overflow-x-auto">
              <MathFormulaText text={`$$${activeFormula.latex}$$`} />
            </div>

            {/* Every Letter Explained */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                What every letter means
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeFormula.symbols.map((sym) => (
                  <div
                    key={sym.symbol}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3.5"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-base font-bold text-[#0B6E4F] dark:text-emerald-400">
                        <MathFormulaText text={`$${sym.symbol}$`} />
                      </span>
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {sym.unit}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate-800 dark:text-slate-200">
                      {sym.meaning}
                    </p>
                    {sym.examTip && (
                      <p className="mt-1 text-[11px] text-amber-800 dark:text-amber-300">
                        Tip: {sym.examTip}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* When to Use & Common Exam Trap */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs leading-relaxed">
              <div>
                <p className="font-bold text-slate-900 dark:text-slate-100 mb-1">When to use it</p>
                <p className="text-slate-600 dark:text-slate-300">{activeFormula.whenToUse}</p>
              </div>
              <div>
                <p className="font-bold text-amber-800 dark:text-amber-300 mb-1">Common JAMB / WAEC trap</p>
                <p className="text-slate-600 dark:text-slate-300">{activeFormula.commonTrap}</p>
              </div>
            </div>
          </div>

          {/* Parametric Worked Example + "Another Example" */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-slate-950 dark:text-slate-50 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
                  Worked Example #{exampleSeed + 1}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Fresh numbers generated offline — tap Another example to drill until automatic.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAnotherExample}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Another example
              </button>
            </div>

            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
              {example.problem}
            </p>

            <div className="text-xs text-slate-600 dark:text-slate-400 font-mono">
              Given: {example.given.join(' · ')}
            </div>

            <ol className="space-y-1.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-4 text-xs sm:text-sm font-mono text-slate-800 dark:text-slate-200">
              {example.steps.map((st, idx) => (
                <li key={idx}>
                  {idx + 1}. {st}
                </li>
              ))}
              <li className="pt-2 font-bold text-[#0B6E4F] dark:text-emerald-400">
                Answer: {example.finalAnswer}
              </li>
            </ol>

            {/* Instant Self-Check on This Formula */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Check yourself on this formula
              </p>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {example.checkQuestion.prompt}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {example.checkQuestion.options.map((opt, idx) => {
                  const chosen = selectedOption === idx;
                  const isCorrect = idx === example.checkQuestion.correctIndex;
                  const revealed = selectedOption !== null;
                  let btnStyle =
                    'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:border-[#0B6E4F]';
                  if (revealed && isCorrect) {
                    btnStyle =
                      'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-200';
                  } else if (revealed && chosen && !isCorrect) {
                    btnStyle =
                      'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-950 dark:text-rose-200';
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleCheckOption(idx)}
                      className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-xs sm:text-sm font-mono font-semibold transition-colors ${btnStyle}`}
                    >
                      <span>
                        {String.fromCharCode(65 + idx)}. {opt}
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

              {selectedOption !== null && (
                <p className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  <strong>
                    {selectedOption === example.checkQuestion.correctIndex
                      ? 'Spot on — marked as mastered.'
                      : 'Review the step above:'}
                  </strong>{' '}
                  {example.checkQuestion.explanation}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
