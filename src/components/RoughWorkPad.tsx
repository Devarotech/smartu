import React, { useEffect, useRef, useState } from 'react';
import { Eraser, PenLine, RotateCcw, StickyNote, X } from 'lucide-react';
import { useUiPreferences } from '../lib/uiPreferences';

interface RoughWorkPadProps {
  onClose: () => void;
  title?: string;
}

interface Stroke {
  color: string;
  points: Array<{ x: number; y: number }>;
}

export const RoughWorkPad: React.FC<RoughWorkPadProps> = ({
  onClose,
  title = 'Rough-Work Sheet',
}) => {
  const { theme } = useUiPreferences();
  const [mode, setMode] = useState<'draw' | 'notes'>('draw');
  const [penColor, setPenColor] = useState<'ink' | 'emerald' | 'rose'>('ink');
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [notes, setNotes] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const currentStrokeRef = useRef<Stroke | null>(null);

  const resolveColor = (c: 'ink' | 'emerald' | 'rose') => {
    if (c === 'emerald') return theme === 'dark' ? '#34d399' : '#0B6E4F';
    if (c === 'rose') return theme === 'dark' ? '#fb7185' : '#e11d48';
    return theme === 'dark' ? '#f8fafc' : '#0f172a';
  };

  const redrawCanvas = (allStrokes: Stroke[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Subtle ruled paper grid lines
    ctx.strokeStyle = theme === 'dark' ? 'rgba(148,163,184,0.12)' : 'rgba(148,163,184,0.22)';
    ctx.lineWidth = 1;
    for (let y = 28; y < canvas.height; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.2;

    for (const s of allStrokes) {
      if (s.points.length < 2) continue;
      ctx.strokeStyle = s.color;
      ctx.beginPath();
      ctx.moveTo(s.points[0].x, s.points[0].y);
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i].x, s.points[i].y);
      }
      ctx.stroke();
    }
  };

  useEffect(() => {
    if (mode === 'draw') {
      redrawCanvas(strokes);
    }
  }, [strokes, theme, mode]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getPoint(e);
    const nextStroke: Stroke = { color: resolveColor(penColor), points: [pt, { x: pt.x + 0.5, y: pt.y + 0.5 }] };
    currentStrokeRef.current = nextStroke;
    redrawCanvas([...strokes, nextStroke]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !currentStrokeRef.current) return;
    const pt = getPoint(e);
    currentStrokeRef.current.points.push(pt);
    redrawCanvas([...strokes, currentStrokeRef.current]);
  };

  const handlePointerUp = () => {
    if (!drawingRef.current || !currentStrokeRef.current) return;
    drawingRef.current = false;
    const completed = currentStrokeRef.current;
    currentStrokeRef.current = null;
    setStrokes((prev) => [...prev, completed]);
  };

  return (
    <div className="sy-enter rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-900 dark:text-slate-100">{title}</span>
          <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5">
            <button
              type="button"
              onClick={() => setMode('draw')}
              className={`inline-flex min-h-[28px] items-center gap-1 rounded-md px-2.5 text-[11px] font-semibold transition-colors ${
                mode === 'draw'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <PenLine className="h-3 w-3" />
              Sketch
            </button>
            <button
              type="button"
              onClick={() => setMode('notes')}
              className={`inline-flex min-h-[28px] items-center gap-1 rounded-md px-2.5 text-[11px] font-semibold transition-colors ${
                mode === 'notes'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <StickyNote className="h-3 w-3" />
              Notes
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {mode === 'draw' && (
            <>
              <div className="inline-flex items-center gap-1 pr-1">
                {(['ink', 'emerald', 'rose'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Select ${c} pen`}
                    onClick={() => setPenColor(c)}
                    className={`h-6 w-6 rounded-full border-2 transition-transform ${
                      penColor === c ? 'scale-110 border-slate-900 dark:border-white' : 'border-transparent'
                    } ${
                      c === 'ink'
                        ? 'bg-slate-900 dark:bg-slate-100'
                        : c === 'emerald'
                          ? 'bg-[#0B6E4F]'
                          : 'bg-rose-600'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setStrokes((prev) => prev.slice(0, -1))}
                disabled={strokes.length === 0}
                title="Undo last stroke"
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Undo
              </button>
              <button
                type="button"
                onClick={() => setStrokes([])}
                disabled={strokes.length === 0}
                title="Clear sheet"
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
              >
                <Eraser className="h-3.5 w-3.5" />
                Clear
              </button>
            </>
          )}
          {mode === 'notes' && notes && (
            <button
              type="button"
              onClick={() => setNotes('')}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            aria-label="Close rough-work sheet"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {mode === 'draw' ? (
        <canvas
          ref={canvasRef}
          width={640}
          height={220}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="w-full h-[200px] touch-none rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 cursor-crosshair"
        />
      ) : (
        <textarea
          rows={6}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Jot down formulas, conversions, or rough calculations here (private — never graded)..."
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 p-3 font-mono text-xs text-slate-900 dark:text-slate-100 focus:border-[#0B6E4F] focus:outline-none"
        />
      )}
    </div>
  );
};
