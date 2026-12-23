import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, ClipboardCheck, Columns2, RotateCcw } from 'lucide-react';
import { FivePartExplanation } from './FivePartExplanation';
import { SessionSummaryModal } from './SessionSummaryModal';
import { MathFormulaText } from './MathFormulaText';
import { buildSessionSummary, type SessionSummaryInputItem } from '../engine/masterReview';
import type { QuestionRecord } from '../engine/types';

export interface LinkedPassageSet {
  id: string;
  exam: 'UTME' | 'WASSCE';
  subject: string;
  title: string;
  kind: 'Comprehension Passage' | 'Cloze Register Passage' | 'Physics Data Table' | 'Economics Schedule' | 'User-Uploaded Set';
  provenanceLabel: string;
  passageHeading: string;
  passageBody: string;
  tableHeaders?: string[];
  tableRows?: string[][];
  questions: QuestionRecord[];
}

function makeLinkedQ(params: {
  id: string;
  exam: 'UTME' | 'WASSCE';
  subject: string;
  topic: string;
  questionNo: number;
  stem: string;
  options: Record<'A' | 'B' | 'C' | 'D', string>;
  correctOption: 'A' | 'B' | 'C' | 'D';
  workedSolution: string;
  plainEnglish: string;
  analogy: string;
  cue: string;
  reasons: Record<'A' | 'B' | 'C' | 'D', string>;
}): QuestionRecord {
  const optionExplanations: QuestionRecord['optionExplanations'] = {};
  (['A', 'B', 'C', 'D'] as const).forEach((k) => {
    const isRight = k === params.correctOption;
    optionExplanations[k] = {
      option: k,
      label: isRight ? 'Verified answer' : 'Distractor',
      represents: params.options[k],
      whatRight: isRight ? params.reasons[k] : 'Looks plausible if read hurriedly.',
      whereBroke: isRight ? '' : params.reasons[k],
      misconceptionId: isRight ? null : `${params.id}_${k}`,
      misconceptionLabel: isRight ? null : params.reasons[k].slice(0, 90),
    };
  });
  return {
    id: params.id,
    subject: params.subject,
    topic: params.topic,
    skillId: `linked_${params.id}`,
    exam: params.exam,
    format: params.exam === 'UTME' ? 'utme_objective' : 'wassce_objective',
    difficulty: 2,
    stem: params.stem,
    options: params.options,
    correctOption: params.correctOption,
    optionExplanations,
    workedSolution: params.workedSolution,
    plainEnglish: params.plainEnglish,
    cue: params.cue,
    analogy: params.analogy,
    diagramNote: '',
    markingScheme: null,
    twinQuestionId: null,
    sourceType: 'original_exam_style',
    completenessStatus: 'original_practice',
    keyAuthority: 'smartyou_verified_solution',
    sourceReference: 'SmartYou Original Practice · Linked Passage Drill',
    candidateType: 'all',
    examSession: 'Original Practice',
    conflictStatus: 'verified',
    conflictNote: null,
    memoryTrick: params.cue,
    keyTakeaway: params.plainEnglish,
    watchOutAction: 'Verify every answer strictly against what is written in the passage or table—not outside assumptions.',
    year: null,
    paper: `${params.exam} Linked Set`,
    questionNo: params.questionNo,
    rightsStatus: 'original',
    verifiedBy: 'SmartYou Academic Team',
    secondReviewer: null,
    verifiedAt: null,
    syllabusRef: `${params.exam} ${params.subject}`,
    status: 'published',
  };
}

export const CURATED_PASSAGE_SETS: LinkedPassageSet[] = [
  {
    id: 'utme-eng-solar-markets',
    exam: 'UTME',
    subject: 'Use of English',
    title: 'Solar Mini-Grids & Market Traders in Nigeria',
    kind: 'Comprehension Passage',
    provenanceLabel: 'Original Practice · Syllabus-Aligned JAMB Comprehension',
    passageHeading: 'Read the passage carefully and answer Questions 1 to 4.',
    passageBody:
      'For decades, evening commerce in many semi-urban Nigerian markets was dictated by the roar of petrol generators. Tailors, cold-room operators, and phone-charging kiosks spent nearly a third of their daily turnover on fuel and constant engine repairs. When a community solar mini-grid was commissioned in Sabon Gari last year, scepticism initially ran deep. Several older traders doubted that panels mounted on steel poles could power heavy welding machines or deep freezers reliably through the Harmattan haze.\n\nWithin six months, however, the ledger books told a persuasive story. Traders connected to the metered micro-grid cut their monthly energy bills by forty per cent, while the sudden quiet transformed market lanes into calmer spaces for negotiation. Yet the transition was not without friction: because prepaid meters cut supply the instant credit runs out, shopkeepers who previously bought fuel on informal credit had to adopt stricter weekly budgeting. Even so, most respondents agreed that predictable power had done more for their profit margins than any short-term market levy reduction.',
    questions: [
      makeLinkedQ({
        id: 'lp_eng_1',
        exam: 'UTME',
        subject: 'Use of English',
        topic: 'Comprehension Inference',
        questionNo: 1,
        stem: 'According to the passage, why were some older traders initially doubtful about the solar mini-grid?',
        options: {
          A: 'They feared the government would raise stall rents immediately.',
          B: 'They questioned whether solar power could run heavy equipment during dusty Harmattan weather.',
          C: 'They preferred buying petrol from relatives inside the market.',
          D: 'They believed prepaid meters were illegal in semi-urban areas.',
        },
        correctOption: 'B',
        workedSolution: 'Paragraph 1 explicitly states: "Several older traders doubted that panels mounted on steel poles could power heavy welding machines or deep freezers reliably through the Harmattan haze."',
        plainEnglish: 'Match the question keyword ("doubtful") directly to the sentence about older traders in paragraph 1.',
        analogy: 'Think of checking a receipt line-by-line instead of guessing the total from memory.',
        cue: 'In JAMB comprehension, never pick an outside opinion when the passage gives the exact reason.',
        reasons: {
          A: 'Stall rents are never mentioned anywhere in the passage.',
          B: 'Directly supported by the final sentence of paragraph 1.',
          C: 'Fuel suppliers being relatives is an invented detail not in the text.',
          D: 'Prepaid meters caused budgeting friction, not legal objections.',
        },
      }),
      makeLinkedQ({
        id: 'lp_eng_2',
        exam: 'UTME',
        subject: 'Use of English',
        topic: 'Vocabulary in Context',
        questionNo: 2,
        stem: 'The word "scepticism" as used in the first paragraph most nearly means',
        options: {
          A: 'enthusiasm',
          B: 'doubt',
          C: 'anger',
          D: 'jealousy',
        },
        correctOption: 'B',
        workedSolution: 'The sentence immediately following explains that traders "doubted that panels... could power heavy welding machines." That context clue defines scepticism as doubt.',
        plainEnglish: 'Always read the sentence right after an unfamiliar word—JAMB writers frequently hide the definition right next door.',
        analogy: 'Like reading the street signboard next to a new junction before deciding which turn to take.',
        cue: 'Scepticism = doubt or hesitation before seeing proof.',
        reasons: {
          A: 'Enthusiasm is the exact opposite of scepticism.',
          B: 'Correct—the next sentence confirms traders "doubted" the panels.',
          C: 'Anger describes hostility, whereas traders simply wanted proof.',
          D: 'Jealousy does not fit a reaction to new electricity poles.',
        },
      }),
      makeLinkedQ({
        id: 'lp_eng_3',
        exam: 'UTME',
        subject: 'Use of English',
        topic: 'Detail & Contrast',
        questionNo: 3,
        stem: 'What new challenge did the prepaid solar meters introduce for some shopkeepers?',
        options: {
          A: 'Higher monthly energy bills than petrol generators',
          B: 'Excessive noise along market lanes',
          C: 'The need for stricter weekly budgeting because supply stops once credit finishes',
          D: 'Frequent breakdowns during dry season afternoons',
        },
        correctOption: 'C',
        workedSolution: 'Paragraph 2 states: "because prepaid meters cut supply the instant credit runs out, shopkeepers who previously bought fuel on informal credit had to adopt stricter weekly budgeting."',
        plainEnglish: 'Watch for contrast markers like "Yet" or "However"—WAEC and JAMB love asking questions right after them.',
        analogy: 'Like a prepaid airtime line disconnecting mid-call if you forget to recharge.',
        cue: 'Signal words ("Yet", "However", "Although") almost always mark a key exam question.',
        reasons: {
          A: 'Bills actually fell by 40%, not rose.',
          B: 'The passage says the solar grid brought "sudden quiet", reducing noise.',
          C: 'Correct—directly stated after "Yet the transition was not without friction".',
          D: 'No dry-season breakdowns are reported in paragraph 2.',
        },
      }),
      makeLinkedQ({
        id: 'lp_eng_4',
        exam: 'UTME',
        subject: 'Use of English',
        topic: 'Writer’s Tone & Main Idea',
        questionNo: 4,
        stem: 'Which title best summarises the entire passage?',
        options: {
          A: 'Why Petrol Generators Will Never Leave Nigerian Markets',
          B: 'How Market Levies Harm Small Businesses',
          C: 'The Real-World Impact and Adjustments of a Market Solar Mini-Grid',
          D: 'A Technical Manual for Installing Deep Freezers',
        },
        correctOption: 'C',
        workedSolution: 'Paragraph 1 covers the old generator problem and initial doubt; Paragraph 2 covers the 40% cost savings, calmer environment, and budgeting adjustment. Option C captures both benefits and adjustments.',
        plainEnglish: 'A best title covers BOTH paragraphs, not just one minor phrase from the final sentence.',
        analogy: 'A good book cover summarises the whole story, not just Chapter 1.',
        cue: 'Eliminate titles that are too narrow (1 detail) or contradict the passage.',
        reasons: {
          A: 'Contradicts the passage, which shows traders successfully shifting to solar.',
          B: 'Market levies are mentioned only once as a brief comparison at the very end.',
          C: 'Correct—balances both the benefits and the practical adjustment described.',
          D: 'The passage is an economic report, not a freezer installation manual.',
        },
      }),
    ],
  },
  {
    id: 'utme-eng-cloze-banking',
    exam: 'UTME',
    subject: 'Use of English',
    title: 'Register Cloze Passage: Modern Banking & Treasury',
    kind: 'Cloze Register Passage',
    provenanceLabel: 'Original Practice · JAMB Register & Lexis Drill',
    passageHeading: 'Choose the exact banking register word that best fills each numbered gap.',
    passageBody:
      'Before a commercial bank approves a business expansion loan, its credit officer inspects the applicant’s audited accounts and requires verifiable ___(1)___—such as landed property or fixed deposits—to secure the facility. Once approved, funds are credited into the firm’s ___(2)___ account so the owner can issue cheques and settle suppliers daily. If the company occasionally spends slightly above its available balance under a pre-agreed limit, that short-term facility is called an ___(3)___. To prevent inflation from eroding savings, the Central Bank may raise the benchmark interest rate, thereby tightening ___(4)___ across the economy.',
    questions: [
      makeLinkedQ({
        id: 'lp_cloze_1',
        exam: 'UTME',
        subject: 'Use of English',
        topic: 'Banking Register',
        questionNo: 1,
        stem: 'Gap (1): "...requires verifiable ___(1)___—such as landed property or fixed deposits—to secure the facility."',
        options: { A: 'collateral', B: 'dividend', C: 'tariff', D: 'receipt' },
        correctOption: 'A',
        workedSolution: 'An asset pledged by a borrower to secure a loan (like land or fixed deposits) is called collateral.',
        plainEnglish: 'Match the definition right inside the dashes ("landed property or fixed deposits to secure the facility").',
        analogy: 'Like dropping your school ID card at the library desk to guarantee you will return the textbook.',
        cue: 'Collateral = security pledged for a bank loan.',
        reasons: {
          A: 'Correct—collateral is the exact banking term for loan security.',
          B: 'A dividend is profit paid to company shareholders, not loan security.',
          C: 'A tariff is a tax on imported/exported goods.',
          D: 'A receipt is proof of payment, not an asset pledged for credit.',
        },
      }),
      makeLinkedQ({
        id: 'lp_cloze_2',
        exam: 'UTME',
        subject: 'Use of English',
        topic: 'Banking Register',
        questionNo: 2,
        stem: 'Gap (2): "...credited into the firm’s ___(2)___ account so the owner can issue cheques and settle suppliers daily."',
        options: { A: 'savings', B: 'current', C: 'dormant', D: 'suspense' },
        correctOption: 'B',
        workedSolution: 'In Nigerian banking and WAEC Commerce/English register, a current account is the cheque-operating account used for frequent business transactions.',
        plainEnglish: 'Whenever you see "issue cheques" in a banking cloze passage, the register match is always "current account".',
        analogy: 'Savings account is your piggy bank; current account is your everyday business wallet with a chequebook.',
        cue: 'Cheques + daily withdrawals = Current Account.',
        reasons: {
          A: 'Savings accounts earn interest and do not normally support cheque books.',
          B: 'Correct—current accounts are specifically designed for cheques and daily business settlement.',
          C: 'A dormant account is inactive and cannot be operated until reactivated.',
          D: 'A suspense account is a temporary accounting ledger for unresolved trial-balance differences.',
        },
      }),
      makeLinkedQ({
        id: 'lp_cloze_3',
        exam: 'UTME',
        subject: 'Use of English',
        topic: 'Banking Register',
        questionNo: 3,
        stem: 'Gap (3): "...spends slightly above its available balance under a pre-agreed limit, that short-term facility is called an ___(3)___."',
        options: { A: 'overdraft', B: 'annuity', C: 'invoice', D: 'embargo' },
        correctOption: 'A',
        workedSolution: 'Withdrawing more than the balance in a current account up to an agreed bank ceiling is an overdraft.',
        plainEnglish: 'Notice the prefix "over-" (above your balance) + "draft" (drawing money).',
        analogy: 'Like taking ₦5,000 worth of goods when you have ₦4,000, with the shopkeeper’s prior agreement to settle the extra ₦1,000 next week.',
        cue: 'Spending above current-account balance = Overdraft.',
        reasons: {
          A: 'Correct—an overdraft is a short-term facility allowing negative current-account balances.',
          B: 'An annuity is a fixed periodic payout, typically for pensions or insurance.',
          C: 'An invoice is a bill detailing goods sold.',
          D: 'An embargo is a government ban on trade.',
        },
      }),
      makeLinkedQ({
        id: 'lp_cloze_4',
        exam: 'UTME',
        subject: 'Use of English',
        topic: 'Banking Register',
        questionNo: 4,
        stem: 'Gap (4): "...raise the benchmark interest rate, thereby tightening ___(4)___ across the economy."',
        options: { A: 'liquidity', B: 'hospitality', C: 'humidity', D: 'biography' },
        correctOption: 'A',
        workedSolution: 'Liquidity refers to the ease and volume of cash/credit circulating in the financial system. Raising CBN rates tightens liquidity.',
        plainEnglish: 'Higher interest rates make borrowing costlier, reducing cash flow ("liquidity") in circulation.',
        analogy: 'Turning a water tap halfway down reduces the flow of water through the pipes.',
        cue: 'Central Bank raises rates → tightens liquidity (cash supply).',
        reasons: {
          A: 'Correct—liquidity is the standard monetary-policy term for cash/credit availability.',
          B: 'Hospitality relates to hotels and welcoming guests.',
          C: 'Humidity measures moisture in the air.',
          D: 'Biography is a written life story.',
        },
      }),
    ],
  },
  {
    id: 'wassce-econ-demand-table',
    exam: 'WASSCE',
    subject: 'Economics',
    title: 'Market Demand & Supply Schedule for Bags of Rice',
    kind: 'Economics Schedule',
    provenanceLabel: 'Original Practice · WAEC Data-Response Linked Set',
    passageHeading: 'Use the weekly market schedule for 50 kg bags of rice in a Lagos wholesale depot to answer Questions 1 to 3.',
    passageBody:
      'Study every price level carefully before computing equilibrium, excess demand/supply, and price elasticity.',
    tableHeaders: ['Price per Bag (₦)', 'Quantity Demanded (Bags)', 'Quantity Supplied (Bags)'],
    tableRows: [
      ['60,000', '1,200', '400'],
      ['70,000', '950', '650'],
      ['80,000', '800', '800'],
      ['90,000', '600', '1,050'],
    ],
    questions: [
      makeLinkedQ({
        id: 'lp_econ_1',
        exam: 'WASSCE',
        subject: 'Economics',
        topic: 'Market Equilibrium',
        questionNo: 1,
        stem: 'What is the equilibrium price and equilibrium quantity in this market?',
        options: {
          A: '₦70,000 and 950 bags',
          B: '₦80,000 and 800 bags',
          C: '₦90,000 and 1,050 bags',
          D: '₦60,000 and 1,200 bags',
        },
        correctOption: 'B',
        workedSolution: 'Market equilibrium occurs strictly where Quantity Demanded equals Quantity Supplied (Qd = Qs). In row 3, at ₦80,000, Qd = 800 bags and Qs = 800 bags.',
        plainEnglish: 'Scan down the table until the Demand column and Supply column show the exact same number.',
        analogy: 'Equilibrium is when every buyer who wants rice at ₦80,000 gets a bag and no seller goes home with unsold stock.',
        cue: 'Equilibrium = row where Qd = Qs.',
        reasons: {
          A: 'At ₦70,000, Qd (950) ≠ Qs (650); there is a shortage of 300 bags.',
          B: 'Correct—at ₦80,000, both Qd and Qs equal 800 bags.',
          C: 'At ₦90,000, Qs (1,050) exceeds Qd (600); there is a surplus.',
          D: 'At ₦60,000, Qd (1,200) exceeds Qs (400).',
        },
      }),
      makeLinkedQ({
        id: 'lp_econ_2',
        exam: 'WASSCE',
        subject: 'Economics',
        topic: 'Excess Demand & Price Controls',
        questionNo: 2,
        stem: 'If the state government enforces a maximum price (price ceiling) of ₦70,000 per bag, what will happen in the market?',
        options: {
          A: 'A surplus of 300 bags',
          B: 'A shortage (excess demand) of 300 bags',
          C: 'Market equilibrium at 650 bags',
          D: 'A surplus of 450 bags',
        },
        correctOption: 'B',
        workedSolution: 'At ₦70,000 (below equilibrium ₦80,000), Qd = 950 bags while Qs = 650 bags. Excess demand = Qd − Qs = 950 − 650 = 300 bags (a shortage).',
        plainEnglish: 'A price set BELOW equilibrium makes rice cheaper, so more buyers queue up than sellers are willing to supply.',
        analogy: 'Like fuel sold below market cost—long queues form because demand exceeds supply.',
        cue: 'Price ceiling below equilibrium → Shortage = Qd − Qs.',
        reasons: {
          A: 'Surplus happens only when Qs > Qd (above equilibrium).',
          B: 'Correct—950 − 650 = 300 bags of excess demand (shortage).',
          C: '650 bags will be traded, but 300 buyers remain unsatisfied so it is NOT equilibrium.',
          D: '450 bags is the surplus at ₦90,000 (1,050 − 600), not at ₦70,000.',
        },
      }),
      makeLinkedQ({
        id: 'lp_econ_3',
        exam: 'WASSCE',
        subject: 'Economics',
        topic: 'Price Elasticity of Demand',
        questionNo: 3,
        stem: 'Calculate the Price Elasticity of Demand (PED) when price rises from ₦80,000 to ₦90,000 per bag.',
        options: { A: '0.50 (Inelastic)', B: '1.00 (Unitary)', C: '2.00 (Elastic)', D: '1.50 (Elastic)' },
        correctOption: 'C',
        workedSolution: 'At P₁ = ₦80,000, Q₁ = 800. At P₂ = ₦90,000, Q₂ = 600.\n%ΔQ = (600 − 800)/800 × 100 = −25%.\n%ΔP = (90,000 − 80,000)/80,000 × 100 = +12.5%.\n|PED| = 25% ÷ 12.5% = 2.00 (> 1, hence Elastic).',
        plainEnglish: 'Divide percentage change in quantity (25%) by percentage change in price (12.5%) to get 2.0.',
        analogy: 'If a 12.5% price jump chases away 25% of your customers (double the % change), buyers are very price-sensitive (elastic).',
        cue: 'PED = |%ΔQ / %ΔP|; always divide by the ORIGINAL Q₁ and P₁.',
        reasons: {
          A: '0.50 comes from flipping the fraction upside down (%ΔP ÷ %ΔQ)—classic WAEC trap!',
          B: 'Unitary elasticity requires %ΔQ to equal %ΔP.',
          C: 'Correct—25% ÷ 12.5% = 2.00, which is greater than 1 (elastic).',
          D: '1.50 uses the wrong denominator instead of Q₁ = 800.',
        },
      }),
    ],
  },
];

interface LinkedPassageReaderProps {
  customSet?: LinkedPassageSet | null;
  onExitCustomSet?: () => void;
}

export const LinkedPassageReader: React.FC<LinkedPassageReaderProps> = ({
  customSet = null,
  onExitCustomSet,
}) => {
  const [selectedSetId, setSelectedSetId] = useState<string>(CURATED_PASSAGE_SETS[0].id);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [submittedIds, setSubmittedIds] = useState<Record<string, boolean>>({});
  const [showSummary, setShowSummary] = useState(false);

  const activeSet: LinkedPassageSet = useMemo(() => {
    if (customSet) return customSet;
    return CURATED_PASSAGE_SETS.find((s) => s.id === selectedSetId) || CURATED_PASSAGE_SETS[0];
  }, [customSet, selectedSetId]);

  const answeredItems: SessionSummaryInputItem[] = useMemo(() => {
    return activeSet.questions
      .filter((q) => submittedIds[q.id])
      .map((q) => {
        const picked = selectedOptions[q.id];
        return {
          questionId: q.id,
          subject: q.subject,
          topic: q.topic,
          outcome: picked === q.correctOption ? 'correct' : 'incorrect',
          unresolved: false,
          isRetry: false,
          misconceptionLabel: picked === q.correctOption ? null : q.optionExplanations[picked]?.whereBroke || q.topic,
        };
      });
  }, [activeSet.questions, submittedIds, selectedOptions]);

  const summary = useMemo(
    () =>
      buildSessionSummary({
        sessionTitle: activeSet.title,
        exam: activeSet.exam,
        items: answeredItems,
      }),
    [activeSet.title, activeSet.exam, answeredItems]
  );

  const resetSet = () => {
    const nextSel = { ...selectedOptions };
    const nextSub = { ...submittedIds };
    activeSet.questions.forEach((q) => {
      delete nextSel[q.id];
      delete nextSub[q.id];
    });
    setSelectedOptions(nextSel);
    setSubmittedIds(nextSub);
  };

  return (
    <div className="space-y-6">
      {/* Header + Selector */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Split-Pane Context Reader · Zero Scroll-Back Fatigue
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Columns2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              Linked Passages, Cloze & Data Tables
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              Keep your comprehension passage, cloze text, or data schedule pinned on the left while solving every linked question on the right—complete with full 9-part reviews.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {customSet && onExitCustomSet && (
              <button
                type="button"
                onClick={onExitCustomSet}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Back to Paper Library
              </button>
            )}
            {answeredItems.length > 0 && (
              <button
                type="button"
                onClick={() => setShowSummary(true)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer tabular-nums"
              >
                <ClipboardCheck className="w-4 h-4" />
                Summary ({summary.correct}/{answeredItems.length})
              </button>
            )}
            <button
              type="button"
              onClick={resetSet}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        {!customSet && (
          <div className="mt-5 flex flex-wrap gap-2">
            {CURATED_PASSAGE_SETS.map((set) => {
              const active = set.id === activeSet.id;
              return (
                <button
                  key={set.id}
                  type="button"
                  onClick={() => setSelectedSetId(set.id)}
                  className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {set.exam} {set.subject}: {set.kind}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Split Pane: Pinned Passage/Table Left + Linked Questions Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-5 lg:sticky lg:top-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {activeSet.exam} · {activeSet.subject} · {activeSet.kind}
            </p>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {activeSet.title}
            </h3>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {activeSet.provenanceLabel}
            </p>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              {activeSet.passageHeading}
            </p>
            <div className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line font-serif">
              {activeSet.passageBody}
            </div>

            {activeSet.tableHeaders && activeSet.tableRows && (
              <div className="overflow-x-auto pt-2">
                <table className="w-full text-xs text-left border-collapse tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                      {activeSet.tableHeaders.map((h) => (
                        <th key={h} className="py-2 pr-3 font-bold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                    {activeSet.tableRows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="py-2 pr-3">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </aside>

        {/* Right: Linked Subquestions */}
        <div className="lg:col-span-7 space-y-5">
          {activeSet.questions.map((q, idx) => {
            const picked = selectedOptions[q.id] || null;
            const isSubmitted = Boolean(submittedIds[q.id]);
            const isCorrect = isSubmitted && picked === q.correctOption;

            return (
              <article
                key={q.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                    Question {q.questionNo || idx + 1} of {activeSet.questions.length} · {q.topic}
                  </span>
                  {isSubmitted && (
                    <span
                      className={`font-semibold inline-flex items-center gap-1 ${
                        isCorrect
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {isCorrect ? 'Correct' : `Answer: ${q.correctOption}`}
                    </span>
                  )}
                </div>

                <div className="text-sm sm:text-base font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                  <MathFormulaText text={q.stem} />
                </div>

                {q.options && (
                  <div className="space-y-2">
                    {Object.entries(q.options).map(([letter, text]) => {
                      const active = picked === letter;
                      const right = isSubmitted && letter === q.correctOption;
                      const wrongPick = isSubmitted && active && letter !== q.correctOption;
                      let cls =
                        'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:border-emerald-400';
                      if (right) {
                        cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100';
                      } else if (wrongPick) {
                        cls = 'border-red-400 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-100';
                      } else if (active) {
                        cls = 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/30 text-slate-900 dark:text-white';
                      }

                      return (
                        <button
                          key={letter}
                          type="button"
                          disabled={isSubmitted}
                          onClick={() =>
                            setSelectedOptions((prev) => ({ ...prev, [q.id]: letter }))
                          }
                          className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl border text-left text-sm flex items-start gap-3 transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                        >
                          <span className="font-bold shrink-0">{letter}.</span>
                          <span className="leading-snug">
                            <MathFormulaText text={text} />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {!isSubmitted ? (
                  <div className="pt-1">
                    <button
                      type="button"
                      disabled={!picked}
                      onClick={() =>
                        setSubmittedIds((prev) => ({ ...prev, [q.id]: true }))
                      }
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                    >
                      Check Answer &amp; Open 9-Part Review
                    </button>
                  </div>
                ) : (
                  <div className="pt-2">
                    <FivePartExplanation
                      question={q}
                      selectedOption={picked}
                      outcome={isCorrect ? 'correct' : 'incorrect'}
                      selectedExplanation={picked ? q.optionExplanations?.[picked] || null : null}
                      onTryFreshQuestion={() => {
                        setSubmittedIds((prev) => {
                          const next = { ...prev };
                          delete next[q.id];
                          return next;
                        });
                        setSelectedOptions((prev) => {
                          const next = { ...prev };
                          delete next[q.id];
                          return next;
                        });
                      }}
                      hasTwin={false}
                    />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>

      {showSummary && (
        <SessionSummaryModal
          title={activeSet.title}
          summary={summary}
          onClose={() => setShowSummary(false)}
        />
      )}
    </div>
  );
};
