export interface SchoolRosterEntry {
  fullName: string;
  className: string;
  examTrack: string;
}

export interface StudentPinSlip {
  index: number;
  fullName: string;
  className: string;
  examTrack: string;
  loginCode: string;
  pin: string;
  schoolName: string;
  classroomJoinCode: string;
}

export interface RosterParseResult {
  entries: SchoolRosterEntry[];
  errors: string[];
}

export const SAMPLE_SCHOOL_ROSTER_CSV = `Full Name,Class,Exam Track
Amina Yusuf,SS3 Science A,UTME + WASSCE
Chidi Okonkwo,SS3 Science A,UTME + WASSCE
Toluwani Adeyemi,SS3 Science B,UTME + WASSCE + NECO
Zainab Bello,SS3 Commercial A,WASSCE + NECO
Emeka Nwosu,SS3 Science A,UTME + Post-UTME
Hauwa Ibrahim,SS3 Arts A,UTME + WASSCE
Femi Ogunleye,SS3 Science B,UTME + WASSCE
Chioma Eze,SS3 Commercial A,UTME + WASSCE`;

export function parseSchoolRosterCsv(rawCsv: string): RosterParseResult {
  const lines = rawCsv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const entries: SchoolRosterEntry[] = [];
  const errors: string[] = [];

  lines.forEach((line, idx) => {
    const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    if (idx === 0 && /name/i.test(cols[0] || '') && /class/i.test(cols[1] || '')) {
      return; // skip header row
    }
    const fullName = cols[0] || '';
    const className = cols[1] || 'SS3 General';
    const examTrack = cols[2] || 'UTME + WASSCE';

    if (fullName.length < 2) {
      errors.push(`Row ${idx + 1}: Student full name is missing or too short.`);
      return;
    }
    entries.push({ fullName, className, examTrack });
  });

  return { entries, errors };
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function buildSchoolPrefix(schoolName: string): string {
  const words = schoolName
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'SCH';
  if (words.length === 1) return words[0].slice(0, 3).padEnd(3, 'X');
  return words
    .slice(0, 3)
    .map((w) => w[0])
    .join('')
    .padEnd(3, 'S');
}

/**
 * Generates deterministic, email-less Student Login Code + 6-digit PIN slips
 * for school computer labs & lesson centres (mirrors & improves on Skolra for Schools).
 */
export function generateStudentPinSlips(params: {
  schoolName: string;
  classroomJoinCode: string;
  entries: SchoolRosterEntry[];
  batchSalt?: string;
}): StudentPinSlip[] {
  const prefix = buildSchoolPrefix(params.schoolName);
  const joinCode = (params.classroomJoinCode || 'SY-CLASS').trim().toUpperCase();
  const salt = params.batchSalt || '2027-T1';

  return params.entries.map((entry, idx) => {
    const classTag = entry.className
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4) || 'SS3';
    const seq = String(idx + 1).padStart(3, '0');
    const loginCode = `${prefix}-${classTag}-${seq}`;
    const pinNum = 100000 + (hashSeed(`${loginCode}:${entry.fullName}:${joinCode}:${salt}`) % 900000);

    return {
      index: idx + 1,
      fullName: entry.fullName,
      className: entry.className,
      examTrack: entry.examTrack,
      loginCode,
      pin: String(pinNum),
      schoolName: params.schoolName.trim() || 'SmartYou Partner School',
      classroomJoinCode: joinCode,
    };
  });
}

export function exportPinSlipsToCsv(slips: StudentPinSlip[]): string {
  const header = 'No,Student Name,Class,Exam Track,School,Classroom Code,Login Code,PIN';
  const rows = slips.map((s) =>
    [
      s.index,
      `"${s.fullName.replace(/"/g, '""')}"`,
      `"${s.className.replace(/"/g, '""')}"`,
      `"${s.examTrack.replace(/"/g, '""')}"`,
      `"${s.schoolName.replace(/"/g, '""')}"`,
      s.classroomJoinCode,
      s.loginCode,
      s.pin,
    ].join(',')
  );
  return [header, ...rows].join('\n');
}
