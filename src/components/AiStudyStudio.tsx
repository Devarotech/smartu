import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Cloud,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Globe,
  Image as ImageIcon,
  Loader2,
  Mic,
  Scale,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import {
  useFirebaseCloud,
  type CloudStudyNoteItem,
  type DecisionCheckLogItem,
} from '../lib/FirebaseContext';
import { SEED_SKILLS } from '../data/seedSkills';

type StudioTab = 'docs' | 'semantic' | 'decide' | 'research_cloud';

interface AiStudyStudioProps {
  profile: any;
  onPracticeSkill: (skillId: string) => void;
}

interface AnalyzedDocResult {
  model: string;
  documentTitle: string;
  fileTypeLabel: string;
  summary: string;
  keyPoints: string[];
  extractedData: Array<{ field: string; value: string }>;
  directAnswer: string;
  examConnections: string[];
  practiceChecks: Array<{ question: string; answer: string }>;
}

interface SemanticMatch {
  id: string;
  kind: 'skill' | 'note' | 'question';
  skillId: string;
  subject: string;
  title: string;
  snippet: string;
  similarity: number;
  matchPercent: number;
}

interface DecisionApiResponse {
  mode: 'rubric_score' | 'subject_route' | 'readiness_gate';
  model: string;
  totalOutputTokens: number;
  summaryVerdict: string;
  primaryConfidence: number;
  primaryScore: number;
  noulChecks: Array<{
    key: string;
    label: string;
    probabilityYes: number;
    confidence: number;
    verdict: 'Yes' | 'No';
  }>;
  choiceResults: Array<{
    key: string;
    label: string;
    choice: string;
    confidence: number;
    probabilities: Array<{ option: string; probability: number }>;
  }>;
  scoreResult?: {
    label: string;
    score: number;
    maxIndex: number;
    normalized: number;
    confidence: number;
    topLevelIndex: string;
    topLevelLabel: string;
    levels: Array<{ index: string; label: string; probability: number }>;
  };
}

interface GroundedResearchRes {
  model: string;
  reportMarkdown: string;
  sources: Array<{ title: string; url: string }>;
}

const COVERED_SUBJECTS = Array.from(new Set(SEED_SKILLS.map((s) => s.subject)));

const DOC_EXTENSION_MIME_MAP: Record<string, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

export const AiStudyStudio: React.FC<AiStudyStudioProps> = ({ profile, onPracticeSkill }) => {
  const {
    firebaseUser,
    cloudSyncReady,
    signingIn,
    signInWithGoogleCloud,
    listCloudStudyNotes,
    saveCloudStudyNote,
    deleteCloudStudyNote,
    listDecisionLogs,
    saveDecisionLog,
    deleteDecisionLog,
  } = useFirebaseCloud();

  const [tab, setTab] = useState<StudioTab>('docs');
  const defaultSubject =
    (Array.isArray(profile?.subjects) && profile.subjects.find((s: string) => COVERED_SUBJECTS.includes(s))) ||
    COVERED_SUBJECTS[0] ||
    'Physics';

  // ---- Tab 1: Document Analyst state ----
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docMime, setDocMime] = useState<string>('');
  const [docQuestion, setDocQuestion] = useState(
    'Summarize the key exam concepts, extract important formulas or data, and highlight likely WAEC/JAMB traps.'
  );
  const [docSubject, setDocSubject] = useState(defaultSubject);
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [docResult, setDocResult] = useState<AnalyzedDocResult | null>(null);
  const [docSavedToast, setDocSavedToast] = useState<string | null>(null);

  // ---- Tab 2: Multimodal Semantic Search state ----
  const [semQuery, setSemQuery] = useState('');
  const [semSubject, setSemSubject] = useState('All');
  const [semMediaFile, setSemMediaFile] = useState<File | null>(null);
  const [semLoading, setSemLoading] = useState(false);
  const [semError, setSemError] = useState<string | null>(null);
  const [semMatches, setSemMatches] = useState<SemanticMatch[]>([]);
  const [semCorpusSize, setSemCorpusSize] = useState<number>(0);

  // ---- Tab 3: Calibrated Decisions API state ----
  const [decMode, setDecMode] = useState<'rubric_score' | 'subject_route' | 'readiness_gate'>('rubric_score');
  const [decSubject, setDecSubject] = useState(defaultSubject);
  const [decPrompt, setDecPrompt] = useState('');
  const [decText, setDecText] = useState('');
  const [decLoading, setDecLoading] = useState(false);
  const [decError, setDecError] = useState<string | null>(null);
  const [decResult, setDecResult] = useState<DecisionApiResponse | null>(null);
  const [decSavedToast, setDecSavedToast] = useState<string | null>(null);

  // ---- Tab 4: Grounded Web Research + Firestore Cloud Library state ----
  const [resTopic, setResTopic] = useState('');
  const [resExam, setResExam] = useState('JAMB UTME & WAEC WASSCE');
  const [resLoading, setResLoading] = useState(false);
  const [resError, setResError] = useState<string | null>(null);
  const [resResult, setResResult] = useState<GroundedResearchRes | null>(null);
  const [resSavedToast, setResSavedToast] = useState<string | null>(null);

  const [cloudNotes, setCloudNotes] = useState<CloudStudyNoteItem[]>([]);
  const [cloudLogs, setCloudLogs] = useState<DecisionCheckLogItem[]>([]);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);

  const loadCloudLibrary = useCallback(async () => {
    if (!cloudSyncReady) {
      setCloudNotes([]);
      setCloudLogs([]);
      return;
    }
    setCloudLoading(true);
    setCloudError(null);
    try {
      const [notes, logs] = await Promise.all([listCloudStudyNotes(), listDecisionLogs()]);
      setCloudNotes(notes);
      setCloudLogs(logs);
    } catch (err: any) {
      setCloudError(err?.message || 'Could not load cloud study notes.');
    } finally {
      setCloudLoading(false);
    }
  }, [cloudSyncReady, listCloudStudyNotes, listDecisionLogs]);

  useEffect(() => {
    if (cloudSyncReady && tab === 'research_cloud') {
      void loadCloudLibrary();
    }
  }, [cloudSyncReady, tab, loadCloudLibrary]);

  const handleConnectGoogleCloud = async () => {
    setCloudError(null);
    try {
      await signInWithGoogleCloud();
    } catch (err: any) {
      setCloudError(
        err?.code === 'auth/popup-closed-by-user'
          ? 'Google sign-in popup was closed before completing.'
          : err?.message || 'Could not connect Google Cloud Sync.'
      );
    }
  };

  // ---- Handlers: Tab 1 (Docs) ----
  const handleSelectDocFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDocError(null);
    setDocSavedToast(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const resolvedMime = file.type || DOC_EXTENSION_MIME_MAP[ext] || '';
    if (!Object.values(DOC_EXTENSION_MIME_MAP).includes(resolvedMime)) {
      setDocError('Please select a PDF (.pdf), Word (.docx), Excel (.xlsx), or PowerPoint (.pptx) file.');
      return;
    }
    if (file.size > 11 * 1024 * 1024) {
      setDocError('Please choose a file under 11 MB.');
      return;
    }
    setDocFile(file);
    setDocMime(resolvedMime);
  };

  const handleAnalyzeDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docFile || !docMime) {
      setDocError('Upload a PDF, Word, Excel, or PowerPoint file first.');
      return;
    }
    setDocLoading(true);
    setDocError(null);
    setDocSavedToast(null);
    try {
      const base64 = await readFileAsBase64(docFile);
      const result = await apiFetch<AnalyzedDocResult>('/api/ai/analyze-doc', {
        method: 'POST',
        body: JSON.stringify({
          fileName: docFile.name,
          mimeType: docMime,
          fileBase64: base64,
          question: docQuestion,
          subjectHint: docSubject,
        }),
      });
      setDocResult(result);
    } catch (err: any) {
      setDocError(err?.message || 'Document analysis failed. Please retry.');
    } finally {
      setDocLoading(false);
    }
  };

  const handleSaveDocToCloud = async () => {
    if (!docResult) return;
    setDocSavedToast(null);
    try {
      if (!cloudSyncReady) {
        await signInWithGoogleCloud();
      }
      const saved = await saveCloudStudyNote({
        title: docResult.documentTitle,
        subject: docSubject,
        kind: 'doc_analysis',
        summary: `${docResult.summary}\n\nGrounded Answer: ${docResult.directAnswer}`,
        keyPoints: docResult.keyPoints,
        sourceLabel: docFile?.name || docResult.fileTypeLabel,
      });
      setCloudNotes((prev) => [saved, ...prev]);
      setDocSavedToast('Saved to your Firestore Cloud Notes.');
    } catch (err: any) {
      setDocError(err?.message || 'Could not save to Cloud Notes.');
    }
  };

  // ---- Handlers: Tab 2 (Semantic Match) ----
  const handleSelectSemMedia = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSemError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setSemError('Attach an image or audio clip under 5 MB.');
      return;
    }
    setSemMediaFile(file);
  };

  const handleRunSemanticSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!semQuery.trim() && !semMediaFile) {
      setSemError('Type a concept/problem or attach an image or audio clip to match.');
      return;
    }
    setSemLoading(true);
    setSemError(null);
    try {
      let mediaBase64: string | undefined;
      let mediaMimeType: string | undefined;
      if (semMediaFile) {
        mediaBase64 = await readFileAsBase64(semMediaFile);
        mediaMimeType = semMediaFile.type || 'image/png';
      }
      const res = await apiFetch<{ matches: SemanticMatch[]; corpusSize: number }>(
        '/api/ai/semantic-search',
        {
          method: 'POST',
          body: JSON.stringify({
            queryText: semQuery.trim(),
            subject: semSubject,
            mediaBase64,
            mediaMimeType,
          }),
        }
      );
      setSemMatches(res.matches || []);
      setSemCorpusSize(res.corpusSize || 0);
    } catch (err: any) {
      setSemError(err?.message || 'Smart search failed. Please retry.');
    } finally {
      setSemLoading(false);
    }
  };

  // ---- Handlers: Tab 3 (Decisions API) ----
  const handleRunDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (decText.trim().length < 12) {
      setDecError('Enter at least 12 characters of working, essay text, or a question.');
      return;
    }
    setDecLoading(true);
    setDecError(null);
    setDecSavedToast(null);
    try {
      const res = await apiFetch<DecisionApiResponse>('/api/ai/decide', {
        method: 'POST',
        body: JSON.stringify({
          mode: decMode,
          text: decText.trim(),
          contextPrompt: decPrompt.trim() || undefined,
          subjectHint: decSubject,
        }),
      });
      setDecResult(res);
    } catch (err: any) {
      setDecError(err?.message || 'Calibrated decision check failed.');
    } finally {
      setDecLoading(false);
    }
  };

  const handleSaveDecisionToCloud = async () => {
    if (!decResult) return;
    setDecSavedToast(null);
    try {
      if (!cloudSyncReady) {
        await signInWithGoogleCloud();
      }
      const detectedSubject =
        decResult.choiceResults.find((c) => c.key.includes('subject'))?.choice || decSubject;
      const saved = await saveDecisionLog({
        mode: decResult.mode,
        subject: detectedSubject,
        promptExcerpt: decText.trim().slice(0, 280),
        verdictLabel: decResult.summaryVerdict,
        confidence: decResult.primaryConfidence,
        score: decResult.primaryScore,
      });
      setCloudLogs((prev) => [saved, ...prev]);
      setDecSavedToast('Saved calibrated check to your Firestore history.');
    } catch (err: any) {
      setDecError(err?.message || 'Could not save check to Cloud.');
    }
  };

  // ---- Handlers: Tab 4 (Grounded Research) ----
  const handleRunResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resTopic.trim().length < 8) {
      setResError('Enter a clear topic or syllabus question (at least 8 characters).');
      return;
    }
    setResLoading(true);
    setResError(null);
    setResSavedToast(null);
    try {
      const res = await apiFetch<GroundedResearchRes>('/api/ai/research-grounded', {
        method: 'POST',
        body: JSON.stringify({
          topic: resTopic.trim(),
          examFocus: resExam,
        }),
      });
      setResResult(res);
    } catch (err: any) {
      setResError(err?.message || 'Could not run grounded research right now.');
    } finally {
      setResLoading(false);
    }
  };

  const handleSaveResearchToCloud = async () => {
    if (!resResult) return;
    setResSavedToast(null);
    try {
      if (!cloudSyncReady) {
        await signInWithGoogleCloud();
      }
      const saved = await saveCloudStudyNote({
        title: resTopic.trim().slice(0, 150) || 'Grounded Syllabus Brief',
        subject: resExam.slice(0, 60),
        kind: 'research_brief',
        summary: resResult.reportMarkdown.slice(0, 3950),
        keyPoints: resResult.sources.slice(0, 8).map((s) => `${s.title} — ${s.url}`),
        sourceLabel: `${resResult.sources.length} web citations`,
      });
      setCloudNotes((prev) => [saved, ...prev]);
      setResSavedToast('Saved research brief to your Firestore Cloud Notes.');
    } catch (err: any) {
      setResError(err?.message || 'Could not save research brief.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Cloud Sync Status Strip */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0B6E4F] dark:text-emerald-400">
              AI Study Studio &amp; Cloud Sync
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-stone-950 dark:text-stone-50">
              Analyze Docs, Smart Match, Rubric Decisions &amp; Grounded Research
            </h2>
            <p className="mt-1 text-sm text-stone-600 dark:text-slate-400 max-w-2xl">
              Upload PDF or Office study notes, match concepts by text/image/audio embeddings, run
              calibrated zero-token rubric scoring, and sync saved briefs across devices with Firebase.
            </p>
          </div>

          <div className="shrink-0">
            {cloudSyncReady ? (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs font-semibold text-[#084C37] dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                <Cloud className="h-4 w-4 shrink-0" />
                <span className="truncate max-w-[180px]">
                  Cloud synced · {firebaseUser?.email}
                </span>
              </div>
            ) : (
              <button
                type="button"
                disabled={signingIn}
                onClick={handleConnectGoogleCloud}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-stone-300 bg-[#FAF9F6] px-4 py-2 text-xs font-semibold text-stone-800 hover:border-[#0B6E4F] hover:text-[#0B6E4F] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                <Cloud className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
                {signingIn ? 'Connecting Google…' : 'Connect Google Cloud Sync'}
              </button>
            )}
          </div>
        </div>

        {/* 4 Clean Sub-Tabs */}
        <div
          role="tablist"
          aria-label="AI Study Studio tools"
          className="mt-5 grid grid-cols-2 gap-2 border-t border-stone-200 pt-4 sm:grid-cols-4 dark:border-slate-800"
        >
          {(
            [
              { id: 'docs', label: 'Analyze Docs', sub: 'PDF · Word · Excel · PPT', icon: <FileSpreadsheet className="h-4 w-4" /> },
              { id: 'semantic', label: 'Smart Match', sub: 'Text, image & audio search', icon: <Search className="h-4 w-4" /> },
              { id: 'decide', label: 'Score & Decide', sub: 'Calibrated rubric & router', icon: <Scale className="h-4 w-4" /> },
              { id: 'research_cloud', label: 'Research & Cloud', sub: 'Web citations + saved notes', icon: <Globe className="h-4 w-4" /> },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`flex flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                  active
                    ? 'border-[#0B6E4F] bg-emerald-50/70 text-[#084C37] dark:border-emerald-500 dark:bg-emerald-950/45 dark:text-emerald-300'
                    : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                  {item.icon}
                  {item.label}
                </span>
                <span className="mt-0.5 text-[11px] text-stone-500 dark:text-slate-400">
                  {item.sub}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ===================== TAB 1: ANALYZE DOCS & FILES ===================== */}
      {tab === 'docs' && (
        <div className="space-y-5">
          <form
            onSubmit={handleAnalyzeDoc}
            className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-stone-900 dark:text-white">
                  Upload a Study Document or Past-Paper Pack
                </h3>
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  Supports PDF (.pdf), Word (.docx), Excel (.xlsx), and PowerPoint (.pptx) up to 11 MB.
                </p>
              </div>
              <select
                aria-label="Document subject hint"
                value={docSubject}
                onChange={(e) => setDocSubject(e.target.value)}
                className="min-h-[38px] rounded-lg border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {COVERED_SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 bg-[#FAF9F6] px-4 py-6 text-center transition-colors hover:border-[#0B6E4F] dark:border-slate-700 dark:bg-slate-950/60">
              <Upload className="h-5 w-5 text-[#0B6E4F] dark:text-emerald-400" />
              <span className="mt-2 text-xs font-semibold text-stone-800 dark:text-slate-200">
                {docFile ? `${docFile.name} (${Math.max(1, Math.round(docFile.size / 1024))} KB)` : 'Choose PDF, Word (.docx), Excel (.xlsx), or PowerPoint (.pptx)'}
              </span>
              <span className="mt-1 text-[11px] text-stone-500 dark:text-slate-400">
                Summarizes key points, extracts structured data, and answers grounded questions
              </span>
              <input
                type="file"
                accept=".pdf,.docx,.xlsx,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                onChange={handleSelectDocFile}
                className="sr-only"
              />
            </label>

            <div>
              <label
                htmlFor="doc-question"
                className="mb-1.5 block text-xs font-semibold text-stone-700 dark:text-slate-300"
              >
                What should SmartYou extract or answer from this file?
              </label>
              <textarea
                id="doc-question"
                rows={2}
                value={docQuestion}
                onChange={(e) => setDocQuestion(e.target.value)}
                placeholder="e.g. Summarize Chapter 3, extract all equations and units into a table, and explain the worked example."
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            {docError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
                {docError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={docLoading || !docFile}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#084C37] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#063A2A] disabled:opacity-50"
              >
                {docLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {docLoading ? 'Analyzing document…' : 'Analyze Document'}
              </button>
              {docFile && (
                <button
                  type="button"
                  onClick={() => {
                    setDocFile(null);
                    setDocMime('');
                    setDocResult(null);
                    setDocError(null);
                  }}
                  className="text-xs font-semibold text-stone-500 hover:text-stone-800 dark:text-slate-400"
                >
                  Clear file
                </button>
              )}
            </div>
          </form>

          {docResult && (
            <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-200 pb-4 dark:border-slate-800">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0B6E4F] dark:text-emerald-400">
                    {docResult.fileTypeLabel}
                  </p>
                  <h3 className="mt-0.5 font-display text-xl font-semibold text-stone-950 dark:text-white">
                    {docResult.documentTitle}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={handleSaveDocToCloud}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#0B6E4F] bg-emerald-50/70 px-3.5 text-xs font-semibold text-[#084C37] hover:bg-emerald-100/70 dark:border-emerald-500/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                >
                  <BookmarkCheck className="h-3.5 w-3.5" />
                  Save to Cloud Notes
                </button>
              </div>

              {docSavedToast && (
                <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
                  {docSavedToast}
                </p>
              )}

              <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
                    Executive Summary
                  </p>
                  <p className="text-sm leading-relaxed text-stone-800 dark:text-slate-200">
                    {docResult.summary}
                  </p>
                </div>
                <div className="space-y-2 rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/20">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#084C37] dark:text-emerald-400">
                    Grounded Answer to Your Question
                  </p>
                  <p className="text-sm leading-relaxed text-stone-800 dark:text-slate-200">
                    {docResult.directAnswer}
                  </p>
                </div>
              </div>

              {docResult.keyPoints.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
                    Key Exam Points
                  </p>
                  <ul className="space-y-1.5 text-sm text-stone-700 dark:text-slate-300">
                    {docResult.keyPoints.map((kp, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0B6E4F] dark:text-emerald-400" />
                        <span>{kp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {docResult.extractedData.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
                    Extracted Structured Data &amp; Formulas
                  </p>
                  <div className="overflow-x-auto rounded-xl border border-stone-200 dark:border-slate-800">
                    <table className="w-full text-left text-xs">
                      <tbody className="divide-y divide-stone-200 dark:divide-slate-800">
                        {docResult.extractedData.map((row, idx) => (
                          <tr key={idx}>
                            <td className="bg-stone-50 px-3.5 py-2.5 font-semibold text-stone-800 dark:bg-slate-950 dark:text-slate-200 w-1/3">
                              {row.field}
                            </td>
                            <td className="px-3.5 py-2.5 text-stone-700 dark:text-slate-300">
                              {row.value}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {docResult.practiceChecks.length > 0 && (
                <div className="space-y-2 border-t border-stone-200 pt-4 dark:border-slate-800">
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
                    Quick Self-Check From This Document
                  </p>
                  <div className="grid gap-3 md:grid-cols-2">
                    {docResult.practiceChecks.map((chk, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950"
                      >
                        <p className="font-semibold text-stone-900 dark:text-white">
                          Q{idx + 1}. {chk.question}
                        </p>
                        <p className="mt-1.5 text-stone-600 dark:text-slate-300">
                          <strong>Answer:</strong> {chk.answer}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ===================== TAB 2: SMART SEMANTIC SEARCH & MATCH ===================== */}
      {tab === 'semantic' && (
        <div className="space-y-5">
          <form
            onSubmit={handleRunSemanticSearch}
            className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-stone-900 dark:text-white">
                  Multimodal Semantic Syllabus Matcher
                </h3>
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  Describe a concept in plain words, or attach a diagram image or spoken audio clip to rank matching WAEC/JAMB skills by cosine similarity.
                </p>
              </div>
              <select
                aria-label="Filter semantic search by subject"
                value={semSubject}
                onChange={(e) => setSemSubject(e.target.value)}
                className="min-h-[38px] rounded-lg border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="All">All 17 Subjects</option>
                {COVERED_SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <textarea
              rows={2}
              value={semQuery}
              onChange={(e) => setSemQuery(e.target.value)}
              placeholder="e.g. How to find mass deposited at the cathode when current flows through copper sulphate solution, or why 'neither the boys nor the girl' takes a singular verb"
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-stone-300 bg-[#FAF9F6] px-3.5 py-2 text-xs font-semibold text-stone-700 hover:border-[#0B6E4F] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200">
                <ImageIcon className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
                <Mic className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-emerald-400" />
                <span>{semMediaFile ? semMediaFile.name : 'Attach image or audio (optional)'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,audio/mpeg,audio/wav,audio/webm,audio/ogg,audio/mp4"
                  onChange={handleSelectSemMedia}
                  className="sr-only"
                />
              </label>

              {semMediaFile && (
                <button
                  type="button"
                  onClick={() => setSemMediaFile(null)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500 hover:text-stone-800"
                >
                  <X className="h-3.5 w-3.5" /> Remove attachment
                </button>
              )}

              <button
                type="submit"
                disabled={semLoading}
                className="ml-auto inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#084C37] px-5 text-xs font-semibold text-white hover:bg-[#063A2A] disabled:opacity-50"
              >
                {semLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                {semLoading ? 'Matching syllabus…' : 'Find Best Matches'}
              </button>
            </div>

            {semError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
                {semError}
              </div>
            )}
          </form>

          {semMatches.length > 0 && (
            <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-stone-200 pb-3 dark:border-slate-800">
                <h4 className="text-sm font-bold text-stone-900 dark:text-white">
                  Top Semantic Syllabus Matches
                </h4>
                <span className="font-mono text-[11px] text-stone-500 dark:text-slate-400">
                  Ranked across {semCorpusSize} verified skills &amp; notes
                </span>
              </div>

              <div className="divide-y divide-stone-200/80 dark:divide-slate-800">
                {semMatches.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#084C37] dark:text-emerald-400">
                          {Math.round(m.similarity * 100)}% similarity
                        </span>
                        <span className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                          · {m.subject}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-stone-950 dark:text-white">
                        {m.title}
                      </p>
                      <p className="text-xs leading-relaxed text-stone-600 dark:text-slate-400">
                        {m.snippet}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onPracticeSkill(m.skillId)}
                      className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 text-xs font-semibold text-stone-800 hover:border-[#0B6E4F] hover:text-[#0B6E4F] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                    >
                      Practise skill
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================== TAB 3: SORT, SCORE & DECIDE (DECISIONS API) ===================== */}
      {tab === 'decide' && (
        <div className="space-y-5">
          <form
            onSubmit={handleRunDecision}
            className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <h3 className="text-base font-bold text-stone-900 dark:text-white">
                Calibrated Rubric Scorer, Subject Router &amp; Mastery Gate
              </h3>
              <p className="text-xs text-stone-500 dark:text-slate-400">
                Returns calibrated probabilities and confidence scores with zero generated text tokens.
              </p>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              {(
                [
                  { id: 'rubric_score', label: 'WAEC Rubric Score (0–4)', desc: 'Ordered quality rating + gates' },
                  { id: 'subject_route', label: 'Subject & Cognitive Router', desc: 'Classify subject & Bloom depth' },
                  { id: 'readiness_gate', label: '4-Point Mastery Gate', desc: 'Calibrated yes/no exam checks' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setDecMode(m.id)}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    decMode === m.id
                      ? 'border-[#0B6E4F] bg-emerald-50/70 text-[#084C37] dark:border-emerald-500 dark:bg-emerald-950/45 dark:text-emerald-300'
                      : 'border-stone-200 bg-[#FAF9F6] text-stone-700 hover:bg-stone-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
                  }`}
                >
                  <p className="text-xs font-bold">{m.label}</p>
                  <p className="mt-0.5 text-[11px] text-stone-500 dark:text-slate-400">{m.desc}</p>
                </button>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="dec-subject"
                  className="mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
                >
                  Subject context
                </label>
                <select
                  id="dec-subject"
                  value={decSubject}
                  onChange={(e) => setDecSubject(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  {COVERED_SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="dec-prompt"
                  className="mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
                >
                  Question prompt (optional)
                </label>
                <input
                  id="dec-prompt"
                  type="text"
                  value={decPrompt}
                  onChange={(e) => setDecPrompt(e.target.value)}
                  placeholder="e.g. State Faraday's First Law of Electrolysis and calculate mass..."
                  className="min-h-[40px] w-full rounded-xl border border-stone-300 bg-white px-3 text-xs text-stone-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="dec-text"
                className="mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
              >
                Student answer, working, or question text to evaluate
              </label>
              <textarea
                id="dec-text"
                rows={4}
                value={decText}
                onChange={(e) => setDecText(e.target.value)}
                placeholder="Paste your written theory solution, essay paragraph, or exam question here..."
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            {decError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
                {decError}
              </div>
            )}

            <button
              type="submit"
              disabled={decLoading}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#084C37] px-5 text-xs font-semibold text-white hover:bg-[#063A2A] disabled:opacity-50"
            >
              {decLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Scale className="h-4 w-4" />}
              {decLoading ? 'Scoring probabilities…' : 'Run Calibrated Evaluation'}
            </button>
          </form>

          {decResult && (
            <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-200 pb-4 dark:border-slate-800">
                <div>
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0B6E4F] dark:text-emerald-400">
                    {decResult.model} · {decResult.totalOutputTokens} output tokens
                  </p>
                  <h4 className="mt-1 font-display text-xl font-semibold text-stone-950 dark:text-white">
                    {decResult.summaryVerdict}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={handleSaveDecisionToCloud}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#0B6E4F] bg-emerald-50/70 px-3.5 text-xs font-semibold text-[#084C37] hover:bg-emerald-100/70 dark:border-emerald-500/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                >
                  <BookmarkCheck className="h-3.5 w-3.5" />
                  Save Check to Cloud
                </button>
              </div>

              {decSavedToast && (
                <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
                  {decSavedToast}
                </p>
              )}

              {decResult.scoreResult && (
                <div className="space-y-3 rounded-xl border border-stone-200 bg-[#FAF9F6] p-4 dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-xs font-bold text-stone-900 dark:text-white">
                      {decResult.scoreResult.label}
                    </p>
                    <p className="font-mono text-sm font-bold text-[#084C37] dark:text-emerald-400">
                      Expected: {decResult.scoreResult.score.toFixed(2)} / {decResult.scoreResult.maxIndex} (Confidence{' '}
                      {Math.round(decResult.scoreResult.confidence * 100)}%)
                    </p>
                  </div>
                  <div className="space-y-2">
                    {decResult.scoreResult.levels.map((lvl) => (
                      <div key={lvl.index} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-stone-700 dark:text-slate-300">{lvl.label}</span>
                          <span className="font-mono font-semibold text-stone-900 dark:text-white shrink-0">
                            {Math.round(lvl.probability * 100)}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-[#084C37] dark:bg-emerald-500"
                            style={{ width: `${Math.round(lvl.probability * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {decResult.choiceResults.length > 0 && (
                <div className="grid gap-4 md:grid-cols-2">
                  {decResult.choiceResults.map((ch) => (
                    <div
                      key={ch.key}
                      className="rounded-xl border border-stone-200 p-4 space-y-2.5 dark:border-slate-800"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-stone-600 dark:text-slate-400">
                          {ch.label}
                        </span>
                        <span className="font-mono text-xs font-bold text-[#084C37] dark:text-emerald-400">
                          {ch.choice} ({Math.round(ch.confidence * 100)}%)
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {ch.probabilities.slice(0, 4).map((opt) => (
                          <div key={opt.option} className="flex items-center gap-2 text-xs">
                            <span className="w-32 truncate text-stone-700 dark:text-slate-300">
                              {opt.option}
                            </span>
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
                              <div
                                className="h-full rounded-full bg-[#0B6E4F] dark:bg-emerald-500"
                                style={{ width: `${Math.round(opt.probability * 100)}%` }}
                              />
                            </div>
                            <span className="w-10 text-right font-mono text-[11px] text-stone-600 dark:text-slate-400">
                              {Math.round(opt.probability * 100)}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {decResult.noulChecks.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {decResult.noulChecks.map((chk) => (
                    <div
                      key={chk.key}
                      className="flex items-center justify-between rounded-xl border border-stone-200 px-4 py-3 dark:border-slate-800"
                    >
                      <div className="min-w-0 pr-3">
                        <p className="text-xs font-semibold text-stone-900 dark:text-white">
                          {chk.label}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-stone-500 dark:text-slate-400">
                          P(Yes) {Math.round(chk.probabilityYes * 100)}% · Conf{' '}
                          {Math.round(chk.confidence * 100)}%
                        </p>
                      </div>
                      <span
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                          chk.verdict === 'Yes'
                            ? 'bg-emerald-100 text-[#084C37] dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300'
                        }`}
                      >
                        {chk.verdict}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ===================== TAB 4: GROUNDED RESEARCH & CLOUD LIBRARY ===================== */}
      {tab === 'research_cloud' && (
        <div className="space-y-6">
          <form
            onSubmit={handleRunResearch}
            className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-stone-900 dark:text-white">
                  Web-Grounded Syllabus &amp; Admission Research
                </h3>
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  Searches live web sources via Google Search grounding and attaches clickable citations.
                </p>
              </div>
              <input
                type="text"
                aria-label="Exam focus"
                value={resExam}
                onChange={(e) => setResExam(e.target.value)}
                className="min-h-[36px] rounded-lg border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <textarea
              rows={2}
              value={resTopic}
              onChange={(e) => setResTopic(e.target.value)}
              placeholder="e.g. Compare WAEC 2026–2030 Literature set texts with JAMB Use of English novel requirements, or explain industrial Haber process conditions."
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />

            {resError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
                {resError}
              </div>
            )}

            <button
              type="submit"
              disabled={resLoading}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#084C37] px-5 text-xs font-semibold text-white hover:bg-[#063A2A] disabled:opacity-50"
            >
              {resLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Globe className="h-4 w-4" />}
              {resLoading ? 'Researching with live web sources…' : 'Run Grounded Research'}
            </button>
          </form>

          {resResult && (
            <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3 dark:border-slate-800">
                <h4 className="font-display text-lg font-semibold text-stone-950 dark:text-white">
                  Cited Research Brief
                </h4>
                <button
                  type="button"
                  onClick={handleSaveResearchToCloud}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#0B6E4F] bg-emerald-50/70 px-3 text-xs font-semibold text-[#084C37] dark:border-emerald-500/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                >
                  <BookmarkCheck className="h-3.5 w-3.5" />
                  Save Brief to Cloud
                </button>
              </div>
              {resSavedToast && (
                <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
                  {resSavedToast}
                </p>
              )}
              <div className="whitespace-pre-wrap text-sm leading-relaxed text-stone-800 dark:text-slate-200">
                {resResult.reportMarkdown}
              </div>

              {resResult.sources.length > 0 && (
                <div className="border-t border-stone-200 pt-4 dark:border-slate-800">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
                    Grounded Web Sources ({resResult.sources.length})
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {resResult.sources.map((src) => (
                      <a
                        key={src.url}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-2 rounded-lg border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-xs font-medium text-[#084C37] hover:border-[#0B6E4F] dark:border-slate-800 dark:bg-slate-950 dark:text-emerald-300"
                      >
                        <span className="truncate">{src.title}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Firestore Cloud Synced Study Notes & Decision History */}
          <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-stone-900 dark:text-white">
                  Your Cloud Study Library (Firestore)
                </h3>
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  Owner-scoped document analyses, research briefs, and calibrated rubric logs synced to your Google account.
                </p>
              </div>
              {cloudSyncReady && (
                <button
                  type="button"
                  onClick={() => void loadCloudLibrary()}
                  className="text-xs font-semibold text-[#0B6E4F] hover:underline dark:text-emerald-400"
                >
                  Refresh
                </button>
              )}
            </div>

            {cloudError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
                {cloudError}
              </div>
            )}

            {!cloudSyncReady ? (
              <div className="rounded-xl border border-dashed border-stone-300 bg-[#FAF9F6] p-5 text-center space-y-3 dark:border-slate-700 dark:bg-slate-950">
                <p className="text-xs text-stone-600 dark:text-slate-400">
                  Connect Google Sign-In to save document summaries, research briefs, and decision checks across your phone and laptop.
                </p>
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={handleConnectGoogleCloud}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#084C37] px-4 text-xs font-semibold text-white hover:bg-[#063A2A] disabled:opacity-50"
                >
                  <Cloud className="h-4 w-4" />
                  {signingIn ? 'Connecting…' : 'Sign in with Google for Cloud Sync'}
                </button>
              </div>
            ) : cloudLoading ? (
              <p className="text-xs text-stone-500">Loading your synced cloud records…</p>
            ) : (
              <div className="grid gap-5 lg:grid-cols-2">
                {/* Saved Notes */}
                <div className="space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
                    Saved Analyses &amp; Briefs ({cloudNotes.length})
                  </p>
                  {cloudNotes.length === 0 ? (
                    <p className="rounded-xl border border-stone-200 p-4 text-xs text-stone-500 dark:border-slate-800">
                      No cloud notes yet. Analyze a PDF/Office file or run research above and click Save.
                    </p>
                  ) : (
                    cloudNotes.map((note) => (
                      <div
                        key={note.id}
                        className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-3.5 space-y-1.5 dark:border-slate-800 dark:bg-slate-950"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-stone-900 dark:text-white truncate">
                              {note.title}
                            </p>
                            <p className="text-[11px] text-stone-500 dark:text-slate-400">
                              {note.subject} · {note.sourceLabel}
                            </p>
                          </div>
                          <button
                            type="button"
                            aria-label={`Delete ${note.title}`}
                            onClick={async () => {
                              await deleteCloudStudyNote(note.id);
                              setCloudNotes((prev) => prev.filter((n) => n.id !== note.id));
                            }}
                            className="text-stone-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="line-clamp-3 text-xs leading-relaxed text-stone-600 dark:text-slate-300">
                          {note.summary}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                {/* Saved Decision Checks */}
                <div className="space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
                    Saved Rubric &amp; Routing Checks ({cloudLogs.length})
                  </p>
                  {cloudLogs.length === 0 ? (
                    <p className="rounded-xl border border-stone-200 p-4 text-xs text-stone-500 dark:border-slate-800">
                      No saved rubric checks yet. Run an evaluation in Score &amp; Decide to log it here.
                    </p>
                  ) : (
                    cloudLogs.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-3.5 space-y-1 dark:border-slate-800 dark:bg-slate-950"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-bold text-[#084C37] dark:text-emerald-400">
                            {log.verdictLabel}
                          </p>
                          <button
                            type="button"
                            aria-label="Delete decision check"
                            onClick={async () => {
                              await deleteDecisionLog(log.id);
                              setCloudLogs((prev) => prev.filter((l) => l.id !== log.id));
                            }}
                            className="text-stone-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="text-[11px] font-mono text-stone-500 dark:text-slate-400">
                          {log.subject} · Conf {Math.round(log.confidence * 100)}%
                        </p>
                        <p className="line-clamp-2 text-xs text-stone-600 dark:text-slate-300">
                          {log.promptExcerpt}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
