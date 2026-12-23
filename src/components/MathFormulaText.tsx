import React, { useEffect, useMemo, useState } from 'react';

interface MathFormulaTextProps {
  text: string | null | undefined;
  className?: string;
}

type KatexModule = typeof import('katex');

let cachedKatex: KatexModule['default'] | null = null;
let katexLoadPromise: Promise<KatexModule['default'] | null> | null = null;

/**
 * Loads KaTeX JS + stylesheet on demand the first time a real math or chemistry
 * formula appears on screen. Non-STEM screens and the landing page pay 0 KB.
 */
function loadKatexAsync(): Promise<KatexModule['default'] | null> {
  if (cachedKatex) return Promise.resolve(cachedKatex);
  if (!katexLoadPromise) {
    katexLoadPromise = Promise.all([
      import('katex'),
      import('katex/dist/katex.min.css'),
    ])
      .then(([mod]) => {
        cachedKatex = mod.default;
        return cachedKatex;
      })
      .catch(() => null);
  }
  return katexLoadPromise;
}

const CHEM_FORMULA_RE =
  /\b(?:H2SO4|H2O|CO2|CO3|CaCO3|Na2CO3|NaHCO3|NH3|NH4|CH4|C2H4|C2H2|C2H5OH|C6H12O6|H2CO3|HNO3|H3PO4|SO2|SO3|NO2|N2O|Fe2O3|Fe3O4|Al2O3|CuSO4|ZnSO4|AgNO3|KMnO4|K2Cr2O7|CaCl2|MgCl2|BaSO4|Na2SO4|Ca\(OH\)2|Mg\(OH\)2|Al\(OH\)3|O2|N2|H2|Cl2|Br2|I2)\b/;

// Matches explicit $$...$$, $...$, log_10 / log10, sqrt(...), powers like x^2 / 10^-3 / m/s^2, or chemical formulas
const COMBINED_MATH_RE = new RegExp(
  [
    '\\$\\$([^$]+?)\\$\\$',
    '\\$([^$\\n]+?)\\$',
    '\\b(log_?10)(?=\\s*\\(|\\s+\\d|\\s+[a-zA-Z])',
    '\\b(sqrt\\([^()]{1,40}\\))',
    '((?:\\b[A-Za-z0-9\\)]+\\s*\\/\\s*)?\\b[A-Za-z0-9]+\\^(?:-?\\d+|\\{[^}]{1,16}\\}))',
    `(${CHEM_FORMULA_RE.source})`,
  ].join('|'),
  'g'
);

function toLatex(raw: string, kind: 'latex' | 'log' | 'sqrt' | 'power' | 'chem'): string {
  if (kind === 'latex') return raw;
  if (kind === 'log') return '\\log_{10}';
  if (kind === 'sqrt') {
    const inner = raw.slice(5, -1);
    return `\\sqrt{${inner}}`;
  }
  if (kind === 'chem') {
    return raw
      .replace(/([A-Za-z)])(\d+)/g, (_, sym, num) => `${sym}_{${num}}`)
      .replace(/([A-Za-z]+)/g, '\\mathrm{$1}');
  }
  const normalized = raw.replace(/\^(-?\d+)/g, '^{$1}');
  if (normalized.includes('/')) {
    const [num, den] = normalized.split('/');
    return `\\mathrm{${num.trim()}}/\\mathrm{${den.trim()}}`.replace(
      /\\mathrm\{([^}]*)\^\{([^}]+)\}\}/g,
      '\\mathrm{$1}^{$2}'
    );
  }
  if (/^\d+\^/.test(normalized)) {
    return normalized;
  }
  return normalized.replace(/^([A-Za-z]{2,})\^/, '\\mathrm{$1}^');
}

function renderSafeKatex(
  katexLib: KatexModule['default'] | null,
  latex: string,
  displayMode = false
): string {
  if (!katexLib) return '';
  try {
    return katexLib.renderToString(latex, {
      displayMode,
      throwOnError: false,
      trust: false,
      strict: false,
      output: 'html',
    });
  } catch {
    return '';
  }
}

interface Segment {
  type: 'text' | 'math';
  value: string;
  raw?: string;
  displayMode?: boolean;
}

function tokenizeMath(input: string): Segment[] {
  const segments: Segment[] = [];
  let lastIndex = 0;
  COMBINED_MATH_RE.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = COMBINED_MATH_RE.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'text', value: input.slice(lastIndex, match.index) });
    }

    const [full, blockLatex, inlineLatex, logToken, sqrtToken, powerToken, chemToken] = match;
    if (blockLatex !== undefined) {
      segments.push({ type: 'math', value: toLatex(blockLatex, 'latex'), raw: blockLatex, displayMode: true });
    } else if (inlineLatex !== undefined) {
      segments.push({ type: 'math', value: toLatex(inlineLatex, 'latex'), raw: inlineLatex, displayMode: false });
    } else if (logToken !== undefined) {
      segments.push({ type: 'math', value: toLatex(logToken, 'log'), raw: full, displayMode: false });
    } else if (sqrtToken !== undefined) {
      segments.push({ type: 'math', value: toLatex(sqrtToken, 'sqrt'), raw: full, displayMode: false });
    } else if (powerToken !== undefined) {
      segments.push({ type: 'math', value: toLatex(powerToken, 'power'), raw: full, displayMode: false });
    } else if (chemToken !== undefined) {
      segments.push({ type: 'math', value: toLatex(chemToken, 'chem'), raw: full, displayMode: false });
    } else {
      segments.push({ type: 'text', value: full });
    }

    lastIndex = match.index + full.length;
  }

  if (lastIndex < input.length) {
    segments.push({ type: 'text', value: input.slice(lastIndex) });
  }

  return segments;
}

/**
 * Renders exam text cleanly while lazily loading KaTeX only when inline LaTeX ($...$),
 * scientific exponents (m/s^2, 10^-3, x^2), log_10, sqrt(...), or chemical formulas appear.
 */
export const MathFormulaText: React.FC<MathFormulaTextProps> = ({ text, className }) => {
  const content = text ?? '';
  const [katexLib, setKatexLib] = useState<KatexModule['default'] | null>(() => cachedKatex);

  const segments = useMemo(() => {
    if (!content) return [];
    return tokenizeMath(content);
  }, [content]);

  const hasMath = useMemo(() => segments.some((s) => s.type === 'math'), [segments]);

  useEffect(() => {
    if (!hasMath || katexLib) return;
    let active = true;
    loadKatexAsync().then((loaded) => {
      if (active && loaded) {
        setKatexLib(() => loaded);
      }
    });
    return () => {
      active = false;
    };
  }, [hasMath, katexLib]);

  if (!content) return null;

  return (
    <span className={className}>
      {segments.map((seg, idx) => {
        if (seg.type === 'text') {
          return <React.Fragment key={idx}>{seg.value}</React.Fragment>;
        }
        const html = renderSafeKatex(katexLib, seg.value, Boolean(seg.displayMode));
        if (!html) {
          return (
            <span key={idx} className="font-mono text-[0.95em]">
              {seg.raw || seg.value}
            </span>
          );
        }
        return (
          <span
            key={idx}
            className={seg.displayMode ? 'my-2 block overflow-x-auto' : 'inline-block align-baseline'}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </span>
  );
};
