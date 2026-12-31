import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  KeyRound,
  Lock,
  Moon,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  User,
} from 'lucide-react';
import { apiFetch, resolveApiUrl } from '../lib/api';
import { APP_RELEASE } from '../lib/release';
import { useUiPreferences, type ReadingScale } from '../lib/uiPreferences';

const ALL_SUBJECTS = [
  'Use of English',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Economics',
  'Government',
  'Literature-in-English',
  'Agricultural Science',
  'Financial Accounting',
  'Commerce',
  'Civic Education',
  'Further Mathematics',
  'Christian Religious Studies',
  'Geography',
  'Islamic Religious Studies',
  'Computer Studies',
];

const WASSCE_GRADES = ['A1', 'B2', 'B3', 'C4', 'C5', 'C6'];

interface SettingsViewProps {
  user: { id: number; email: string; firstName: string; role: string };
  profile: any;
  onUpdated: (payload: {
    user: { id: number; email: string; firstName: string; role: string };
    profile: any;
  }) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ user, profile, onUpdated }) => {
  const { theme, setTheme, readingScale, setReadingScale, pushToast } = useUiPreferences();

  const [firstName, setFirstName] = useState(user.firstName || '');
  const [exams, setExams] = useState<string[]>(
    Array.isArray(profile?.exams) && profile.exams.length > 0 ? profile.exams : ['UTME']
  );
  const [subjects, setSubjects] = useState<string[]>(
    Array.isArray(profile?.subjects) && profile.subjects.length > 0
      ? profile.subjects
      : ['Use of English', 'Mathematics']
  );
  const [utmeTarget, setUtmeTarget] = useState<number>(profile?.utmeTarget || 300);
  const [utmeDate, setUtmeDate] = useState<string>(profile?.examDates?.utme || '2027-04-24');
  const [wassceDate, setWassceDate] = useState<string>(profile?.examDates?.wassce || '2027-05-18');
  const [dailyMinutes, setDailyMinutes] = useState<number>(profile?.dailyMinutes || 20);
  const [wassceTargets, setWassceTargets] = useState<Record<string, string>>(
    profile?.wassceTargets || {}
  );
  const [leaderboardOptIn, setLeaderboardOptIn] = useState<boolean>(
    profile?.leaderboardOptIn ?? true
  );
  const [savingProfile, setSavingProfile] = useState(false);

  // Password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Personal Recovery Code (single-use offline password recovery)
  const [recoveryConfigured, setRecoveryConfigured] = useState(false);
  const [generatedRecoveryCode, setGeneratedRecoveryCode] = useState<string | null>(null);
  const [generatingRecovery, setGeneratingRecovery] = useState(false);
  const [copiedRecovery, setCopiedRecovery] = useState(false);

  const [serverVersion, setServerVersion] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<{ configured: boolean }>('/api/auth/recovery-code/status')
      .then((res) => {
        if (active) setRecoveryConfigured(Boolean(res.configured));
      })
      .catch(() => {
        // non-blocking
      });
    fetch(resolveApiUrl('/api/health'))
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && typeof data?.release?.version === 'string') {
          setServerVersion(data.release.version);
        }
      })
      .catch(() => {
        // non-blocking
      });
    return () => {
      active = false;
    };
  }, []);

  const handleGenerateRecoveryCode = async () => {
    setGeneratingRecovery(true);
    try {
      const res = await apiFetch<{ recoveryCode: string }>('/api/auth/recovery-code/generate', {
        method: 'POST',
      });
      setGeneratedRecoveryCode(res.recoveryCode);
      setRecoveryConfigured(true);
      setCopiedRecovery(false);
      pushToast('Personal recovery code generated. Save it somewhere safe.', 'success');
    } catch (err: any) {
      pushToast(err?.message || 'Could not generate recovery code.', 'error');
    } finally {
      setGeneratingRecovery(false);
    }
  };

  const handleCopyRecoveryCode = async () => {
    if (!generatedRecoveryCode) return;
    try {
      await navigator.clipboard.writeText(generatedRecoveryCode);
      setCopiedRecovery(true);
      pushToast('Recovery code copied to clipboard.', 'success');
    } catch {
      pushToast('Copy failed — write down the code shown on screen.', 'warning');
    }
  };

  const toggleExam = (exam: string) => {
    setExams((prev) => {
      const next = prev.includes(exam) ? prev.filter((e) => e !== exam) : [...prev, exam];
      if (next.length === 0) return prev;
      if (next.includes('UTME') && !subjects.includes('Use of English')) {
        setSubjects((s) => ['Use of English', ...s]);
      }
      return next;
    });
  };

  const toggleSubject = (subject: string) => {
    if (subject === 'Use of English' && exams.includes('UTME')) return;
    setSubjects((prev) =>
      prev.includes(subject) ? prev.filter((s) => s !== subject) : [...prev, subject]
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (subjects.length === 0) {
      pushToast('Select at least one subject.', 'warning');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await apiFetch<{ user: typeof user; profile: any }>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          firstName: firstName.trim(),
          exams,
          subjects,
          utmeTarget,
          wassceTargets,
          examDates: {
            utme: exams.includes('UTME') ? utmeDate : undefined,
            wassce: exams.includes('WASSCE') ? wassceDate : undefined,
          },
          dailyMinutes,
          leaderboardOptIn,
        }),
      });
      onUpdated(res);
      pushToast('Study profile & exam targets saved.', 'success');
    } catch (err: any) {
      pushToast(err.message || 'Could not save settings.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      pushToast('Password updated securely.', 'success');
    } catch (err: any) {
      setPasswordError(err.message || 'Could not update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const scaleChoices: Array<{ id: ReadingScale; label: string; sample: string }> = [
    { id: 'sm', label: 'Compact (A−)', sample: 'Fits more text per screen' },
    { id: 'md', label: 'Standard (A)', sample: 'Balanced everyday reading' },
    { id: 'lg', label: 'Large (A+)', sample: 'Easier night & long-session focus' },
  ];

  return (
    <div className="sy-enter space-y-6">
      <header className="space-y-1">
        <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
          Account &amp; Study Preferences
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
          Settings
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Manage your exam tracks, subjects, reading comfort, and password in one place.
        </p>
      </header>

      {/* Display & Reading Comfort */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <SlidersHorizontal className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
          <h2 className="text-base font-bold text-slate-950 dark:text-white">
            Display &amp; Reading Comfort
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Appearance theme
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors ${
                  theme === 'light'
                    ? 'border-[#0B6E4F] bg-emerald-50 text-[#0B6E4F]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                <Sun className="h-4 w-4" />
                Light
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors ${
                  theme === 'dark'
                    ? 'border-emerald-500 bg-emerald-950/60 text-emerald-300'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                <Moon className="h-4 w-4" />
                Night study
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Question &amp; explanation reading size
            </span>
            <div className="grid grid-cols-3 gap-2">
              {scaleChoices.map((choice) => {
                const active = readingScale === choice.id;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => setReadingScale(choice.id)}
                    title={choice.sample}
                    className={`min-h-[44px] rounded-xl border px-2 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[#0B6E4F] bg-emerald-50 text-[#0B6E4F] dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {choice.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Study Profile, Subjects & Exam Dates */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl border border-slate-200 bg-white p-6 space-y-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center gap-2.5">
          <User className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
          <h2 className="text-base font-bold text-slate-950 dark:text-white">
            Profile, Subjects &amp; Exam Targets
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="settings-name"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              First name
            </label>
            <input
              id="settings-name"
              type="text"
              required
              minLength={2}
              maxLength={60}
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
          <div>
            <label
              htmlFor="settings-email"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Account email
            </label>
            <input
              id="settings-email"
              type="email"
              disabled
              value={user.email}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400"
            />
          </div>
        </div>

        {/* Exam tracks */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Active exam tracks
          </span>
          <div className="grid grid-cols-2 gap-3 max-w-md">
            {(['UTME', 'WASSCE'] as const).map((ex) => {
              const active = exams.includes(ex);
              return (
                <button
                  key={ex}
                  type="button"
                  onClick={() => toggleExam(ex)}
                  className={`min-h-[44px] flex items-center justify-between rounded-xl border px-4 text-sm font-semibold transition-colors ${
                    active
                      ? 'border-[#0B6E4F] bg-emerald-50 text-[#0B6E4F] dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  <span>{ex === 'UTME' ? 'JAMB UTME' : 'WAEC WASSCE'}</span>
                  {active && <Check className="h-4 w-4" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* All 17 subjects */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Your subjects ({subjects.length} selected)
            </span>
            {exams.includes('UTME') && (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Use of English is compulsory for UTME
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {ALL_SUBJECTS.map((subj) => {
              const locked = subj === 'Use of English' && exams.includes('UTME');
              const selected = subjects.includes(subj);
              return (
                <button
                  key={subj}
                  type="button"
                  disabled={locked}
                  onClick={() => toggleSubject(subj)}
                  className={`min-h-[44px] flex items-center justify-between rounded-xl border px-3.5 text-sm font-medium transition-colors ${
                    selected
                      ? 'border-[#0B6E4F] bg-emerald-50 text-slate-900 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-100'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <span className="truncate">{subj}</span>
                  {locked ? (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-[#0B6E4F] dark:text-emerald-400" />
                  ) : selected ? (
                    <Check className="h-4 w-4 shrink-0 text-[#0B6E4F] dark:text-emerald-400" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Targets & Dates */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {exams.includes('UTME') && (
            <div>
              <label
                htmlFor="settings-utme-target"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                UTME target (out of 400)
              </label>
              <input
                id="settings-utme-target"
                type="number"
                min={160}
                max={400}
                step={5}
                value={utmeTarget}
                onChange={(e) => setUtmeTarget(Number(e.target.value))}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          )}
          {exams.includes('UTME') && (
            <div>
              <label
                htmlFor="settings-utme-date"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                UTME exam date
              </label>
              <input
                id="settings-utme-date"
                type="date"
                value={utmeDate}
                onChange={(e) => setUtmeDate(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          )}
          {exams.includes('WASSCE') && (
            <div>
              <label
                htmlFor="settings-wassce-date"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                WASSCE exam date
              </label>
              <input
                id="settings-wassce-date"
                type="date"
                value={wassceDate}
                onChange={(e) => setWassceDate(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          )}
          <div>
            <label
              htmlFor="settings-daily-mins"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Daily study goal
            </label>
            <select
              id="settings-daily-mins"
              value={dailyMinutes}
              onChange={(e) => setDailyMinutes(Number(e.target.value))}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value={15}>15 minutes / day</option>
              <option value={20}>20 minutes / day</option>
              <option value={30}>30 minutes / day</option>
              <option value={45}>45 minutes / day</option>
              <option value={60}>60 minutes / day</option>
              <option value={90}>90 minutes / day</option>
            </select>
          </div>
        </div>

        {exams.includes('WASSCE') && subjects.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
            <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
              WASSCE target grades
            </span>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
              {subjects.map((subj) => (
                <div key={subj} className="flex items-center justify-between gap-2 text-xs">
                  <label htmlFor={`set-grade-${subj}`} className="truncate text-slate-700 dark:text-slate-300">
                    {subj}
                  </label>
                  <select
                    id={`set-grade-${subj}`}
                    value={wassceTargets[subj] || 'C6'}
                    onChange={(e) =>
                      setWassceTargets((prev) => ({ ...prev, [subj]: e.target.value }))
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-xs font-semibold dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    {WASSCE_GRADES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={leaderboardOptIn}
            onChange={(e) => setLeaderboardOptIn(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 accent-[#0B6E4F]"
          />
          <span className="text-sm text-slate-700 dark:text-slate-300">
            Show my weekly study consistency on my Classroom Leaderboard
          </span>
        </label>

        <div className="pt-1">
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0B6E4F] px-5 text-sm font-semibold text-white hover:bg-[#09593F] disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {savingProfile ? 'Saving changes...' : 'Save study settings'}
          </button>
        </div>
      </form>

      {/* Account Security: Change Password */}
      <form
        onSubmit={handleChangePassword}
        className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center gap-2.5">
          <KeyRound className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
          <h2 className="text-base font-bold text-slate-950 dark:text-white">
            Change Password
          </h2>
        </div>

        {passwordError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
          >
            {passwordError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="cur-pw"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Current password
            </label>
            <input
              id="cur-pw"
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
          <div>
            <label
              htmlFor="new-pw"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              New password (min 8 chars)
            </label>
            <input
              id="new-pw"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
          <div>
            <label
              htmlFor="confirm-pw"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Confirm new password
            </label>
            <input
              id="confirm-pw"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={savingPassword}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
        >
          {savingPassword ? 'Updating password...' : 'Update password'}
        </button>
      </form>

      {/* Account Recovery: Personal Single-Use Recovery Code */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
              <h2 className="text-base font-bold text-slate-950 dark:text-white">
                Password Recovery Code
              </h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-xl">
              Generate a one-time personal recovery code and keep it in your study notebook so you can reset a forgotten password even without email access.
            </p>
          </div>
          <span
            className={`text-xs font-semibold ${
              recoveryConfigured
                ? 'text-[#0B6E4F] dark:text-emerald-400'
                : 'text-amber-700 dark:text-amber-400'
            }`}
          >
            {recoveryConfigured ? 'Active recovery code saved' : 'Not set up yet'}
          </span>
        </div>

        {generatedRecoveryCode && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2 dark:border-emerald-800/70 dark:bg-emerald-950/35">
            <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-300">
              Write this code down now — for your safety it will not be shown again:
            </p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <code className="font-mono text-lg font-bold tracking-wider text-slate-950 dark:text-white">
                {generatedRecoveryCode}
              </code>
              <button
                type="button"
                onClick={handleCopyRecoveryCode}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-700 dark:bg-slate-900 dark:text-emerald-200 dark:hover:bg-slate-800"
              >
                {copiedRecovery ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedRecovery ? 'Copied' : 'Copy code'}
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={generatingRecovery}
          onClick={handleGenerateRecoveryCode}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
        >
          <KeyRound className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
          {generatingRecovery
            ? 'Generating…'
            : recoveryConfigured
            ? 'Generate new recovery code'
            : 'Generate recovery code'}
        </button>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-500 dark:text-slate-400">
        <span className="inline-flex flex-wrap items-center gap-2">
          <span>
            SmartYou v{APP_RELEASE.version} · Build {APP_RELEASE.buildDate}
          </span>
          {serverVersion && serverVersion !== APP_RELEASE.version && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-md bg-amber-100 px-2 py-0.5 font-semibold text-amber-900 hover:bg-amber-200 dark:bg-amber-900/50 dark:text-amber-200"
            >
              Server v{serverVersion} ready — Refresh
            </button>
          )}
        </span>
        <span>WAEC WASSCE &amp; JAMB UTME Adaptive Study Engine</span>
      </div>
    </div>
  );
};
