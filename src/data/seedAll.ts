import { CORE_QUESTIONS } from './seedQuestionsCore';
import { SCIENCE_QUESTIONS } from './seedQuestionsScience';
import { ARTS_COMM_QUESTIONS } from './seedQuestionsArtsComm';
import { THEORY_AND_PRACTICAL_QUESTIONS } from './seedTheoryPractical';
import { HIGH_YIELD_SYLLABUS_QUESTIONS } from './highYieldSyllabusBank';
import { generateStemExpandedBank } from './expandedBankStem';
import { generateHumanitiesExpandedBank } from './expandedBankHumanities';
import { generateAdditionalAndDeeperBank } from './expandedBankAdditional';
import { generateNewSubjectsBank } from './expandedBankNewSubjects';
import { CURATED_FLASHCARDS, PILOT_STUDY_DATA, SEED_SKILLS, UNCOVERED_SUBJECTS } from './seedSkills';
import type { QuestionRecord } from '../engine/types';

export const FLAGSHIP_QUESTIONS: QuestionRecord[] = [
  ...CORE_QUESTIONS,
  ...SCIENCE_QUESTIONS,
  ...ARTS_COMM_QUESTIONS,
  ...THEORY_AND_PRACTICAL_QUESTIONS,
  ...HIGH_YIELD_SYLLABUS_QUESTIONS,
];

export const ALL_SEED_QUESTIONS: QuestionRecord[] = [
  ...FLAGSHIP_QUESTIONS,
  ...generateStemExpandedBank(),
  ...generateHumanitiesExpandedBank(),
  ...generateAdditionalAndDeeperBank(),
  ...generateNewSubjectsBank(),
];

export { CURATED_FLASHCARDS, PILOT_STUDY_DATA, SEED_SKILLS, UNCOVERED_SUBJECTS };
