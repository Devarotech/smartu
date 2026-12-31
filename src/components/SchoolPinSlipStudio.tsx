import React, { useMemo, useState } from 'react';
import { Download, Printer, School, Upload, Users } from 'lucide-react';
import {
  exportPinSlipsToCsv,
  generateStudentPinSlips,
  parseSchoolRosterCsv,
  SAMPLE_SCHOOL_ROSTER_CSV,
} from '../engine/schoolRoster';

interface SchoolPinSlipStudioProps {
  defaultJoinCode?: string;
}

const ACCENT_PRESETS = [
  { id: 'emerald', label: 'SmartYou Emerald', hex: '#0B6E4F' },
  { id: 'navy', label: 'Royal Navy', hex: '#1E3A8A' },
  { id: 'burgundy', label: 'College Burgundy', hex: '#881337' },
  { id: 'amber', label: 'Gold Crest', hex: '#B45309' },
];

export const SchoolPinSlipStudio: React.FC<SchoolPinSlipStudioProps> = ({
  defaultJoinCode = 'SY-2027',
}) => {
  const [schoolName, setSchoolName] = useState('Kingsgate Model College, Ibadan');
  const [schoolMotto, setSchoolMotto] = useState('Excellence in Science & Character');
  const [joinCode, setJoinCode] = useState(defaultJoinCode);
  const [accentHex, setAccentHex] = useState(ACCENT_PRESETS[0].hex);
  const [rawCsv, setRawCsv] = useState(SAMPLE_SCHOOL_ROSTER_CSV);

  const parsed = useMemo(() => parseSchoolRosterCsv(rawCsv), [rawCsv]);
  const slips = useMemo(
    () =>
      generateStudentPinSlips({
        schoolName,
        classroomJoinCode: joinCode,
        entries: parsed.entries,
      }),
    [schoolName, joinCode, parsed.entries]
  );

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawCsv(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleDownloadCsv = () => {
    const csv = exportPinSlipsToCsv(slips);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smartyou-student-pin-slips-${joinCode.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
            SmartYou for Schools &amp; Lesson Centres · Email-less Lab Login
          </p>
          <h3 className="mt-0.5 font-display text-xl font-semibold text-slate-950 dark:text-slate-50 flex items-center gap-2">
            <School className="h-5 w-5 text-[#0B6E4F] dark:text-emerald-400" />
            Bulk Roster Import &amp; Printable Student PIN Slips
          </h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 max-w-2xl">
            Paste or upload up to 500 SS1–SS3 students from Excel/CSV to generate branded Login Code + 6-digit PIN slips — students can start CBT practice in your school computer lab without needing personal email addresses.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={slips.length === 0}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV ({slips.length})
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={slips.length === 0}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0B6E4F] hover:bg-[#08533b] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            <Printer className="h-3.5 w-3.5" /> Print A4 Slips
          </button>
        </div>
      </div>

      {/* School Branding & Roster Input */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-3">
          <div>
            <label htmlFor="school-brand-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              School / Lesson Centre Name
            </label>
            <input
              id="school-brand-name"
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="school-brand-motto" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Motto / Term
              </label>
              <input
                id="school-brand-motto"
                type="text"
                value={schoolMotto}
                onChange={(e) => setSchoolMotto(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="school-join-code" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Classroom Join Code
              </label>
              <input
                id="school-join-code"
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              School Crest Colour
            </p>
            <div className="flex flex-wrap gap-2">
              {ACCENT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setAccentHex(preset.hex)}
                  className={`min-h-[36px] rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    accentHex === preset.hex
                      ? 'border-slate-950 dark:border-white text-slate-950 dark:text-white bg-slate-100 dark:bg-slate-800'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="school-roster-csv" className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" /> Student Roster CSV (Full Name, Class, Exam Track)
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRawCsv(SAMPLE_SCHOOL_ROSTER_CSV)}
                className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400 hover:underline"
              >
                Load sample SS3 class
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800">
                <Upload className="h-3 w-3" /> Upload .csv
                <input type="file" accept=".csv,.txt" onChange={handleCsvUpload} className="sr-only" />
              </label>
            </div>
          </div>
          <textarea
            id="school-roster-csv"
            rows={6}
            value={rawCsv}
            onChange={(e) => setRawCsv(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 font-mono text-xs text-slate-900 dark:text-slate-100"
          />
          {parsed.errors.length > 0 && (
            <p className="text-xs text-rose-600 dark:text-rose-400">
              {parsed.errors.join(' ')}
            </p>
          )}
        </div>
      </div>

      {/* Printable Student Login Code + PIN Slips Grid */}
      <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
        <div className="no-print flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>
            Ready to cut &amp; distribute: <strong>{slips.length} student exam slips</strong>
          </span>
          <span>No student email required</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {slips.map((slip) => (
            <div
              key={slip.loginCode}
              className="print-card rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 overflow-hidden"
            >
              <div
                className="px-3 py-2 text-white"
                style={{ backgroundColor: accentHex }}
              >
                <p className="text-[11px] font-bold truncate">{slip.schoolName}</p>
                <p className="text-[10px] opacity-85 truncate">{schoolMotto}</p>
              </div>
              <div className="p-3 space-y-1.5 text-xs">
                <p className="font-bold text-slate-950 dark:text-slate-50 truncate">{slip.fullName}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {slip.className} · {slip.examTrack}
                </p>
                <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800 font-mono text-[11px] space-y-0.5 tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Login ID:</span>
                    <strong className="text-slate-950 dark:text-slate-50">{slip.loginCode}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">6-Digit PIN:</span>
                    <strong className="text-[#0B6E4F] dark:text-emerald-400">{slip.pin}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Class Code:</span>
                    <strong className="text-slate-950 dark:text-slate-50">{slip.classroomJoinCode}</strong>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
