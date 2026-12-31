import type { UniversityFormulaId } from '../engine/postUtme';

export interface PostUtmeQuestion {
  id: string;
  examTag: 'Post-UTME' | 'NECO SSCE';
  university?: string;
  subject: string;
  stem: string;
  options: { A: string; B: string; C: string; D: string };
  correctOption: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  optionReasons: Record<'A' | 'B' | 'C' | 'D', string>;
}

export interface UniversityScreeningProfile {
  id: string;
  shortName: string;
  fullName: string;
  location: string;
  minUtme: number;
  screeningFormat: string;
  hasWrittenTest: boolean;
  formulaId: UniversityFormulaId;
  formulaSummary: string;
  popularCourses: Array<{
    name: string;
    meritCutoff: number;
    catchmentCutoff: number;
  }>;
  screeningTip: string;
}

export interface ExamMilestone {
  id: string;
  exam: 'JAMB UTME' | 'WAEC WASSCE' | 'NECO SSCE' | 'Post-UTME';
  windowLabel: string;
  title: string;
  actionTip: string;
}

export interface JambRegistrationStep {
  step: number;
  title: string;
  detail: string;
}

export const UNIVERSITY_SCREENING_PROFILES: UniversityScreeningProfile[] = [
  {
    id: 'unilag',
    shortName: 'UNILAG',
    fullName: 'University of Lagos',
    location: 'Akoka, Lagos',
    minUtme: 200,
    screeningFormat: 'Online CBT · 40 questions in 30 mins (English, Maths & General Paper)',
    hasWrittenTest: true,
    formulaId: 'unilag_50_20_30',
    formulaSummary: 'UTME ÷ 8 (50%) + 5 O’Level Grades (20%) + Post-UTME CBT (30%)',
    popularCourses: [
      { name: 'Medicine & Surgery', meritCutoff: 84.5, catchmentCutoff: 80.2 },
      { name: 'Computer Science', meritCutoff: 77.5, catchmentCutoff: 73.1 },
      { name: 'Law', meritCutoff: 79.0, catchmentCutoff: 75.4 },
      { name: 'Accounting', meritCutoff: 73.8, catchmentCutoff: 69.5 },
    ],
    screeningTip: 'UNILAG awards 4.0 for A1 down to 2.0 for C6 across 5 relevant O’Level subjects (one sitting only!).',
  },
  {
    id: 'ui',
    shortName: 'UI',
    fullName: 'University of Ibadan',
    location: 'Ibadan, Oyo State',
    minUtme: 200,
    screeningFormat: 'CBT · 100 questions in 90 mins (4 UTME subjects)',
    hasWrittenTest: true,
    formulaId: 'ui_50_50',
    formulaSummary: 'UTME ÷ 8 (50%) + Post-UTME ÷ 2 (50%)',
    popularCourses: [
      { name: 'Medicine & Surgery', meritCutoff: 78.5, catchmentCutoff: 74.5 },
      { name: 'Law', meritCutoff: 73.0, catchmentCutoff: 69.5 },
      { name: 'Computer Science', meritCutoff: 69.5, catchmentCutoff: 65.0 },
      { name: 'Economics', meritCutoff: 65.5, catchmentCutoff: 61.5 },
    ],
    screeningTip: 'UI places a full 50% weight on Post-UTME performance — scoring 75%+ in UI Post-UTME can rescue a 255 UTME score.',
  },
  {
    id: 'oau',
    shortName: 'OAU',
    fullName: 'Obafemi Awolowo University',
    location: 'Ile-Ife, Osun State',
    minUtme: 200,
    screeningFormat: 'Online CBT · 40 questions in 30 mins (3 UTME subjects + Aptitude)',
    hasWrittenTest: true,
    formulaId: 'oau_50_10_40',
    formulaSummary: 'UTME ÷ 8 (50%) + 5 O’Level Grades (10%) + Post-UTME CBT (40%)',
    popularCourses: [
      { name: 'Medicine & Surgery', meritCutoff: 81.0, catchmentCutoff: 77.0 },
      { name: 'Computer Engineering', meritCutoff: 74.0, catchmentCutoff: 70.0 },
      { name: 'Law', meritCutoff: 75.5, catchmentCutoff: 71.5 },
      { name: 'Pharmacy', meritCutoff: 76.0, catchmentCutoff: 72.0 },
    ],
    screeningTip: 'OAU uses strict speed-based CBT (under 45s per question). Practise rapid mental elimination.',
  },
  {
    id: 'unilorin',
    shortName: 'UNILORIN',
    fullName: 'University of Ilorin',
    location: 'Ilorin, Kwara State',
    minUtme: 180,
    screeningFormat: 'Online CBT · 50 questions in 30 mins (General Aptitude, English & Maths)',
    hasWrittenTest: true,
    formulaId: 'unilorin_50_30_20',
    formulaSummary: 'UTME ÷ 8 (50%) + O’Level Grades (20%) + Post-UTME CBT (30%)',
    popularCourses: [
      { name: 'Medicine & Surgery', meritCutoff: 80.5, catchmentCutoff: 76.0 },
      { name: 'Computer Science', meritCutoff: 72.0, catchmentCutoff: 67.5 },
      { name: 'Nursing Science', meritCutoff: 74.5, catchmentCutoff: 70.0 },
      { name: 'Mass Communication', meritCutoff: 67.0, catchmentCutoff: 63.0 },
    ],
    screeningTip: 'UNILORIN Post-UTME tests fast quantitative reasoning, English comprehension, and current affairs.',
  },
  {
    id: 'uniben',
    shortName: 'UNIBEN',
    fullName: 'University of Benin',
    location: 'Benin City, Edo State',
    minUtme: 200,
    screeningFormat: 'CBT · 50–60 questions in 60 mins (UTME subject combination)',
    hasWrittenTest: true,
    formulaId: 'uniben_50_50',
    formulaSummary: 'UTME ÷ 8 (50%) + Post-UTME ÷ 2 (50%)',
    popularCourses: [
      { name: 'Medicine & Surgery', meritCutoff: 77.0, catchmentCutoff: 73.0 },
      { name: 'Pharmacy', meritCutoff: 72.0, catchmentCutoff: 68.0 },
      { name: 'Law', meritCutoff: 72.5, catchmentCutoff: 68.5 },
      { name: 'Mechanical Engineering', meritCutoff: 68.0, catchmentCutoff: 64.0 },
    ],
    screeningTip: 'UNIBEN questions frequently test WAEC/JAMB core principles twisted into crisp applied word problems.',
  },
  {
    id: 'lasu',
    shortName: 'LASU',
    fullName: 'Lagos State University',
    location: 'Ojo, Lagos',
    minUtme: 195,
    screeningFormat: 'No written exam — Automated UTME + O’Level Point Screening',
    hasWrittenTest: false,
    formulaId: 'lasu_50_50_olevel',
    formulaSummary: 'UTME ÷ 8 (50%) + 5 Relevant O’Level Grades (50%: A1=10, B2=9, B3=8...)',
    popularCourses: [
      { name: 'Medicine & Surgery', meritCutoff: 81.5, catchmentCutoff: 77.0 },
      { name: 'Law', meritCutoff: 76.0, catchmentCutoff: 71.5 },
      { name: 'Computer Science', meritCutoff: 72.5, catchmentCutoff: 68.0 },
      { name: 'Economics', meritCutoff: 67.5, catchmentCutoff: 63.0 },
    ],
    screeningTip: 'Because LASU gives 50% to O’Level grades, securing A1/B2 in WASSCE or NECO dramatically boosts your aggregate.',
  },
  {
    id: 'unn',
    shortName: 'UNN',
    fullName: 'University of Nigeria, Nsukka',
    location: 'Nsukka, Enugu State',
    minUtme: 160,
    screeningFormat: 'CBT · 60 questions in 60 mins (4 UTME subjects)',
    hasWrittenTest: true,
    formulaId: 'unn_60_40',
    formulaSummary: 'UTME (60%) + Post-UTME CBT (40%)',
    popularCourses: [
      { name: 'Medicine & Surgery', meritCutoff: 78.0, catchmentCutoff: 74.0 },
      { name: 'Pharmacy', meritCutoff: 73.5, catchmentCutoff: 69.5 },
      { name: 'Law', meritCutoff: 74.0, catchmentCutoff: 70.0 },
      { name: 'Electrical Engineering', meritCutoff: 68.5, catchmentCutoff: 64.5 },
    ],
    screeningTip: 'UNN weights UTME heavily (60%), so crossing 280+ in JAMB puts you firmly in command.',
  },
  {
    id: 'futa',
    shortName: 'FUTA',
    fullName: 'Federal University of Technology, Akure',
    location: 'Akure, Ondo State',
    minUtme: 180,
    screeningFormat: 'CBT · 50 questions (English, Maths & Science subjects)',
    hasWrittenTest: true,
    formulaId: 'futa_50_50',
    formulaSummary: 'UTME ÷ 8 (50%) + Post-UTME ÷ 2 (50%)',
    popularCourses: [
      { name: 'Software Engineering', meritCutoff: 72.0, catchmentCutoff: 68.0 },
      { name: 'Computer Science', meritCutoff: 71.0, catchmentCutoff: 67.0 },
      { name: 'Architecture', meritCutoff: 68.5, catchmentCutoff: 64.5 },
      { name: 'Civil Engineering', meritCutoff: 67.0, catchmentCutoff: 63.0 },
    ],
    screeningTip: 'FUTA screening strongly favours speed in Physics, Mathematics, and Use of English.',
  },
  {
    id: 'abu',
    shortName: 'ABU Zaria',
    fullName: 'Ahmadu Bello University, Zaria',
    location: 'Zaria, Kaduna State',
    minUtme: 180,
    screeningFormat: 'CBT · 40–50 questions based on UTME subjects',
    hasWrittenTest: true,
    formulaId: 'abu_50_50',
    formulaSummary: 'UTME ÷ 8 (50%) + Post-UTME ÷ 2 (50%)',
    popularCourses: [
      { name: 'Medicine & Surgery', meritCutoff: 77.5, catchmentCutoff: 72.5 },
      { name: 'Law', meritCutoff: 71.5, catchmentCutoff: 67.0 },
      { name: 'Computer Engineering', meritCutoff: 69.0, catchmentCutoff: 64.5 },
      { name: 'Accounting', meritCutoff: 65.5, catchmentCutoff: 61.0 },
    ],
    screeningTip: 'Confirm exact O’Level subject combinations (including Maths & English) before purchasing the ABU form.',
  },
  {
    id: 'futo',
    shortName: 'FUTO',
    fullName: 'Federal University of Technology, Owerri',
    location: 'Owerri, Imo State',
    minUtme: 150,
    screeningFormat: 'No written exam — UTME + 4 Relevant O’Level Subjects Screening',
    hasWrittenTest: false,
    formulaId: 'futo_60_40_olevel',
    formulaSummary: 'UTME (60%) + O’Level Grades (40%)',
    popularCourses: [
      { name: 'Medicine & Surgery', meritCutoff: 76.0, catchmentCutoff: 72.0 },
      { name: 'Computer Science', meritCutoff: 67.5, catchmentCutoff: 63.5 },
      { name: 'Petroleum Engineering', meritCutoff: 68.0, catchmentCutoff: 64.0 },
      { name: 'Cyber Security', meritCutoff: 67.0, catchmentCutoff: 63.0 },
    ],
    screeningTip: 'Ensure your WAEC/NECO result is uploaded to JAMB CAPS immediately after release.',
  },
  {
    id: 'oou',
    shortName: 'OOU',
    fullName: 'Olabisi Onabanjo University',
    location: 'Ago-Iwoye, Ogun State',
    minUtme: 160,
    screeningFormat: 'CBT Screening (UTME subjects + General Knowledge)',
    hasWrittenTest: true,
    formulaId: 'oou_50_50',
    formulaSummary: 'UTME ÷ 8 (50%) + Post-UTME ÷ 2 (50%)',
    popularCourses: [
      { name: 'Medicine & Surgery', meritCutoff: 74.0, catchmentCutoff: 70.0 },
      { name: 'Law', meritCutoff: 69.5, catchmentCutoff: 65.5 },
      { name: 'Nursing Science', meritCutoff: 70.0, catchmentCutoff: 66.0 },
      { name: 'Computer Science', meritCutoff: 63.5, catchmentCutoff: 59.5 },
    ],
    screeningTip: 'OOU releases Post-UTME scores promptly; keep your UTME slip and O’Level scratch card ready.',
  },
  {
    id: 'unical',
    shortName: 'UNICAL',
    fullName: 'University of Calabar',
    location: 'Calabar, Cross River State',
    minUtme: 150,
    screeningFormat: 'CBT · 40–50 questions in UTME subject areas',
    hasWrittenTest: true,
    formulaId: 'unical_50_50',
    formulaSummary: 'UTME ÷ 8 (50%) + Post-UTME ÷ 2 (50%)',
    popularCourses: [
      { name: 'Medicine & Surgery', meritCutoff: 74.5, catchmentCutoff: 70.0 },
      { name: 'Law', meritCutoff: 69.0, catchmentCutoff: 65.0 },
      { name: 'Nursing Science', meritCutoff: 68.5, catchmentCutoff: 64.5 },
      { name: 'Computer Science', meritCutoff: 62.5, catchmentCutoff: 58.5 },
    ],
    screeningTip: 'Double-check your chosen faculty requirements on JAMB IBASS before registering.',
  },
];

export const POST_UTME_AND_NECO_DRILL_BANK: PostUtmeQuestion[] = [
  // Post-UTME Screening Questions
  {
    id: 'putme-1',
    examTag: 'Post-UTME',
    university: 'UNILAG',
    subject: 'Use of English & Verbal Aptitude',
    stem: 'Choose the option that best completes the sentence: "Had the candidates arrived ten minutes earlier, they _____ the screening hall."',
    options: {
      A: 'would not have missed',
      B: 'will not have missed',
      C: 'would not miss',
      D: 'should not miss',
    },
    correctOption: 'A',
    explanation:
      'Inverted third conditional ("Had + subject + past participle") requires "would have + past participle" in the main clause.',
    optionReasons: {
      A: 'Correct — matches past counterfactual third-conditional structure.',
      B: 'Wrong tense — "will" is used for first conditional (future), not past unreal events.',
      C: 'Wrong — "would not miss" is second conditional (present/future unreal).',
      D: 'Wrong modal and tense for a completed past event.',
    },
  },
  {
    id: 'putme-2',
    examTag: 'Post-UTME',
    university: 'UNILAG',
    subject: 'Quantitative & General Paper',
    stem: 'A trader buys 20 tubers of yam for ₦24,000 and sells each tuber at ₦1,500. What is his percentage profit?',
    options: { A: '20%', B: '25%', C: '30%', D: '15%' },
    correctOption: 'B',
    explanation:
      'Cost per tuber = ₦24,000 ÷ 20 = ₦1,200. Profit per tuber = ₦1,500 − ₦1,200 = ₦300. % Profit = (300 / 1200) × 100 = 25%.',
    optionReasons: {
      A: 'Trap — this calculates 300 / 1500 (profit over selling price instead of cost price!).',
      B: 'Correct — (300 / 1200) × 100 = 25%.',
      C: 'Arithmetic error.',
      D: 'Underestimated percentage.',
    },
  },
  {
    id: 'putme-3',
    examTag: 'Post-UTME',
    university: 'UI',
    subject: 'Physics Screening',
    stem: 'Two resistors of 6 Ω and 3 Ω are connected in parallel across a 6 V battery of negligible internal resistance. What total current leaves the battery?',
    options: { A: '0.67 A', B: '1.5 A', C: '3.0 A', D: '9.0 A' },
    correctOption: 'C',
    explanation:
      'Parallel equivalent resistance R = (6 × 3) / (6 + 3) = 18 / 9 = 2 Ω. Total current I = V / R = 6 / 2 = 3.0 A.',
    optionReasons: {
      A: 'Series trap — treated 6 + 3 = 9 Ω (6/9 = 0.67 A) instead of parallel!',
      B: 'Forgot to add current through the 3 Ω branch.',
      C: 'Correct — R_eq = 2 Ω, so I = 6 V / 2 Ω = 3.0 A.',
      D: 'Multiplied instead of dividing.',
    },
  },
  {
    id: 'putme-4',
    examTag: 'Post-UTME',
    university: 'OAU',
    subject: 'Chemistry Screening',
    stem: 'Which gas turns damp red litmus paper blue and forms dense white fumes with concentrated HCl?',
    options: { A: 'Hydrogen chloride', B: 'Ammonia', C: 'Chlorine', D: 'Sulfur(IV) oxide' },
    correctOption: 'B',
    explanation:
      'Ammonia (NH₃) is the only common alkaline gas (turns damp red litmus blue) and reacts with HCl vapour to form dense white NH₄Cl fumes.',
    optionReasons: {
      A: 'Acidic gas — turns blue litmus red.',
      B: 'Correct — alkaline NH₃ + HCl → NH₄Cl(s) dense white fumes.',
      C: 'Bleaches damp litmus paper rather than turning red to blue.',
      D: 'Acidic gas that decolourises acidified KMnO₄.',
    },
  },
  {
    id: 'putme-5',
    examTag: 'Post-UTME',
    university: 'UNILORIN',
    subject: 'Current Affairs & Aptitude',
    stem: 'Which body is constitutionally responsible for coordinating university admissions via the Central Admissions Processing System (CAPS) in Nigeria?',
    options: { A: 'WAEC', B: 'NUC', C: 'JAMB', D: 'NECO' },
    correctOption: 'C',
    explanation:
      'The Joint Admissions and Matriculation Board (JAMB) operates CAPS to automate and transparentise admissions into Nigerian tertiary institutions.',
    optionReasons: {
      A: 'Conducts West African Senior School Certificate Examinations.',
      B: 'Regulates university accreditation and academic standards, not CAPS admissions.',
      C: 'Correct — JAMB operates CAPS and IBASS.',
      D: 'Conducts Nigerian national senior/junior school certificate exams.',
    },
  },

  // NECO SSCE / GCE Practice Questions
  {
    id: 'neco-1',
    examTag: 'NECO SSCE',
    subject: 'Biology (NECO)',
    stem: 'In a mammalian heart, which chamber has the thickest muscular wall and why?',
    options: {
      A: 'Right atrium, because it receives deoxygenated blood from the body',
      B: 'Right ventricle, because it pumps blood to the nearby lungs',
      C: 'Left ventricle, because it pumps oxygenated blood at high pressure to the entire body',
      D: 'Left atrium, because it receives blood directly from the aorta',
    },
    correctOption: 'C',
    explanation:
      'The left ventricle generates the highest pressure to pump oxygenated blood through the aorta to every part of the body, requiring the thickest myocardium.',
    optionReasons: {
      A: 'Atria only push blood a short distance into the ventricles, so their walls are thin.',
      B: 'Right ventricle only pumps to the lungs right beside the heart.',
      C: 'Correct — systemic circulation requires high pressure from a thick muscular left ventricle.',
      D: 'Left atrium receives blood from the pulmonary vein, not the aorta.',
    },
  },
  {
    id: 'neco-2',
    examTag: 'NECO SSCE',
    subject: 'Mathematics (NECO)',
    stem: 'If 2^(x + 1) = 32, find the value of x.',
    options: { A: '3', B: '4', C: '5', D: '6' },
    correctOption: 'B',
    explanation: 'Express 32 as a power of 2: 32 = 2⁵. Equating exponents: x + 1 = 5 ⇒ x = 4.',
    optionReasons: {
      A: '2^(3+1) = 16, not 32.',
      B: 'Correct — 2^(4+1) = 2⁵ = 32.',
      C: 'Trap — gave the exponent 5 directly instead of subtracting 1!',
      D: '2⁷ = 128.',
    },
  },
  {
    id: 'neco-3',
    examTag: 'NECO SSCE',
    subject: 'Economics (NECO)',
    stem: 'Which of the following is an instrument of Monetary Policy used by the Central Bank of Nigeria (CBN) to curb inflation?',
    options: {
      A: 'Increasing personal income tax rates',
      B: 'Raising the Monetary Policy Rate (MPR) and Cash Reserve Ratio',
      C: 'Reducing government spending on roads',
      D: 'Increasing import tariffs on luxury cars',
    },
    correctOption: 'B',
    explanation:
      'Monetary policy is controlled by the Central Bank (MPR, CRR, Open Market Operations). Taxes and government spending are Fiscal Policy tools.',
    optionReasons: {
      A: 'Fiscal policy tool (Ministry of Finance), not monetary policy.',
      B: 'Correct — raising MPR and CRR reduces commercial bank lending and money supply.',
      C: 'Fiscal policy tool.',
      D: 'Trade / fiscal policy tool.',
    },
  },
  {
    id: 'neco-4',
    examTag: 'NECO SSCE',
    subject: 'Chemistry (NECO)',
    stem: 'Which of the following separation techniques is most suitable for obtaining pure water from a mixture of ethanol (b.p. 78°C) and water (b.p. 100°C)?',
    options: {
      A: 'Simple filtration',
      B: 'Separating funnel',
      C: 'Fractional distillation',
      D: 'Sublimation',
    },
    correctOption: 'C',
    explanation:
      'Ethanol and water are miscible liquids with close boiling points (78°C vs 100°C), so fractional distillation with a fractionating column separates them cleanly.',
    optionReasons: {
      A: 'Only separates an insoluble solid from a liquid.',
      B: 'Only separates immiscible liquids (like oil and water).',
      C: 'Correct — fractional distillation separates miscible liquids with different boiling points.',
      D: 'Used for solids that change directly to vapour (iodine, ammonium chloride).',
    },
  },
  {
    id: 'neco-5',
    examTag: 'NECO SSCE',
    subject: 'Government (NECO)',
    stem: 'In a federal system of government like Nigeria, powers listed under the Exclusive Legislative List are exercised solely by the:',
    options: {
      A: 'Local Government Councils',
      B: 'State Houses of Assembly',
      C: 'Federal Government (National Assembly)',
      D: 'Traditional Rulers Council',
    },
    correctOption: 'C',
    explanation:
      'Defence, currency, foreign affairs, and aviation sit on the Exclusive Legislative List and belong exclusively to the Federal Government.',
    optionReasons: {
      A: 'Handle residual/local duties like markets and sanitation.',
      B: 'Share Concurrent List matters and handle Residual matters.',
      C: 'Correct — Exclusive List items belong solely to the Federal tier.',
      D: 'Advisory customary role, not legislative.',
    },
  },
];

export const EXAM_CALENDAR_MILESTONES: ExamMilestone[] = [
  {
    id: 'ms-jamb-reg',
    exam: 'JAMB UTME',
    windowLabel: 'Jan – Feb',
    title: 'NIN Profile Code Generation & CBT Centre Registration',
    actionTip: 'Text "NIN <11-digit number>" to 55019 or 66019 from your personal SIM before visiting an accredited CBT centre.',
  },
  {
    id: 'ms-jamb-mock',
    exam: 'JAMB UTME',
    windowLabel: 'March',
    title: 'Optional JAMB Mock Exam & Notification Slip Reprint',
    actionTip: 'Complete at least 3 full 180-question SmartYou CBT mocks using keyboard keys (A–D, N, P, S) beforehand.',
  },
  {
    id: 'ms-jamb-main',
    exam: 'JAMB UTME',
    windowLabel: 'April',
    title: 'Main UTME CBT Examination Window',
    actionTip: 'Verify your exam venue 48 hours early; bring printed slip only (no calculators, phones, or wristwatches).',
  },
  {
    id: 'ms-waec',
    exam: 'WAEC WASSCE',
    windowLabel: 'May – June',
    title: 'WASSCE School Candidates (Paper 1 Essay, Objective & Paper 3 Practicals)',
    actionTip: 'Practise WAEC COEMA essays and Paper 3 titration/optics labs 4 weeks before practical dates.',
  },
  {
    id: 'ms-neco',
    exam: 'NECO SSCE',
    windowLabel: 'June – July',
    title: 'NECO Senior School Certificate Examination (Internal)',
    actionTip: 'Use NECO as a strong second O’Level backup — review NECO objective + theory marking points.',
  },
  {
    id: 'ms-putme',
    exam: 'Post-UTME',
    windowLabel: 'July – Sept',
    title: 'University Post-UTME Forms, O’Level Upload on CAPS & Screening',
    actionTip: 'Upload your WAEC/NECO grades to JAMB CAPS immediately — universities cannot offer admission without uploaded O’Level results.',
  },
];

export const JAMB_REGISTRATION_STEPS: JambRegistrationStep[] = [
  {
    step: 1,
    title: 'Confirm your NIN details match your birth certificate',
    detail: 'Ensure your surname, first name, date of birth, and state of origin on NIMC match your school records before generating a profile code.',
  },
  {
    step: 2,
    title: 'Generate your 10-character JAMB Profile Code',
    detail: 'Send "NIN" followed by a space and your 11-digit NIN to 55019 or 66019 from a personal phone number that has never been used by another candidate.',
  },
  {
    step: 3,
    title: 'Buy your e-PIN via bank, USSD, or approved vendor',
    detail: 'Present your profile code to purchase the UTME e-PIN (with or without Mock) and collect your official receipt.',
  },
  {
    step: 4,
    title: 'Verify your 4 UTME subjects in SmartYou Course Checker',
    detail: 'Wrong subject combinations disqualify candidates even with 300+ scores. Verify your exact course requirements before biometric capture.',
  },
  {
    step: 5,
    title: 'Complete biometric capture at an accredited CBT centre only',
    detail: 'Never register at a cybercafé. Capture all 10 fingerprints personally, review every spelling on screen before clicking Submit, and collect your registration slip + JAMB novel.',
  },
];
