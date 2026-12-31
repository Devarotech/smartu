import type { OralRubricPoint } from '../engine/smartboard';

export type ChalkDiagramId =
  | 'lungs_respiration'
  | 'glass_refraction'
  | 'electrolysis_cell'
  | 'circle_theorem'
  | 'demand_supply'
  | 'concord_map';

export interface ChalkboardStep {
  stepNumber: number;
  heading: string;
  teacherSpeech: string;
  simplerSpeech: string;
  chalkNotes: string[];
  examAlert?: string;
}

export interface SmartBoardLesson {
  id: string;
  teacherName: string;
  teacherTitle: string;
  subject: string;
  topic: string;
  diagramId: ChalkDiagramId;
  keyConcept: string;
  suggestedHandQuestions: string[];
  steps: ChalkboardStep[];
  inlineQuiz: {
    prompt: string;
    options: [string, string, string, string];
    correctIndex: number;
    explanation: string;
  };
  oralPrompt: {
    question: string;
    syllabusRef: string;
    modelAnswer: string;
    points: OralRubricPoint[];
  };
}

export const SMARTBOARD_LESSONS: SmartBoardLesson[] = [
  {
    id: 'bio-respiration',
    teacherName: 'Mrs Amaka',
    teacherTitle: 'Biology · Senior Examiner',
    subject: 'Biology',
    topic: 'Human Respiratory System & Alveoli Gas Exchange',
    diagramId: 'lungs_respiration',
    keyConcept:
      'Air travels Trachea → Bronchi → Bronchioles → Alveoli. Gas exchange happens by diffusion across moist, one-cell-thick alveolar walls surrounded by rich blood capillaries.',
    suggestedHandQuestions: [
      'Why must alveoli walls stay moist?',
      'What happens to the diaphragm when we inhale?',
      'Is cellular respiration the same as breathing?',
    ],
    steps: [
      {
        stepNumber: 1,
        heading: 'Airway Pathway: Trachea to Bronchi',
        teacherSpeech:
          'Welcome class. First, notice the trachea — our windpipe. It is held open by C-shaped rings of cartilage so it never collapses when pressure drops during inhalation.',
        simplerSpeech:
          'Think of the trachea like a reinforced water hose with plastic rings around it so it can never squeeze shut when you breathe in.',
        chalkNotes: [
          'Trachea (windpipe) → reinforced with C-shaped cartilage rings',
          'Splits into Left & Right Bronchi → smaller Bronchioles',
        ],
      },
      {
        stepNumber: 2,
        heading: 'The Lungs & Ribcage Pump',
        teacherSpeech:
          'During inhalation, external intercostal muscles contract, ribs move upward and outward, and the diaphragm contracts and flattens. Chest volume increases, air pressure falls, and air rushes in.',
        simplerSpeech:
          'When you breathe in, your chest opens wider and your diaphragm drops flat like pulling down a syringe plunger — so outside air rushes straight into the lungs.',
        chalkNotes: [
          'Inhalation: Diaphragm FLATTENS · Volume ↑ · Pressure ↓',
          'Exhalation: Diaphragm DOMES up · Volume ↓ · Pressure ↑',
        ],
        examAlert: 'JAMB trap: The diaphragm FLATTENS on inhalation and DOMES UP on exhalation.',
      },
      {
        stepNumber: 3,
        heading: 'Alveoli: Diffusion of O₂ and CO₂',
        teacherSpeech:
          'At the tiny air sacs called alveoli, oxygen diffuses from high concentration in the air into deoxygenated blood capillaries, while carbon dioxide diffuses out to be exhaled.',
        simplerSpeech:
          'Alveoli are like millions of tiny damp sponges wrapped in blood pipes. Oxygen hops into the blood to travel around the body, while waste carbon dioxide hops out.',
        chalkNotes: [
          'Adaptations: Huge surface area · Moist film · 1-cell thick wall',
          'Rich capillary network maintains steep diffusion gradient',
        ],
      },
    ],
    inlineQuiz: {
      prompt: 'During inhalation in humans, which pair of changes occurs inside the thoracic cavity?',
      options: [
        'Diaphragm flattens and thoracic pressure decreases',
        'Diaphragm domes upward and thoracic volume increases',
        'Diaphragm flattens and thoracic pressure increases',
        'Intercostal muscles relax and ribs move outward',
      ],
      correctIndex: 0,
      explanation:
        'Contracting the diaphragm flattens it downward, enlarging thoracic volume so internal air pressure falls below atmospheric pressure and air rushes in.',
    },
    oralPrompt: {
      question:
        'Explain four structural adaptations that make mammalian alveoli efficient for gaseous exchange (10 marks).',
      syllabusRef: 'WAEC & JAMB Biology · Respiratory System',
      modelAnswer:
        'Mammalian alveoli are numerous to provide a very large surface area for diffusion; their walls are one-cell thick (very thin) to shorten the diffusion distance; their inner surfaces are covered by a thin moist film so gases dissolve before diffusing; and they are surrounded by a dense network of blood capillaries to carry oxygen away and maintain a steep concentration gradient.',
      points: [
        {
          id: 'area',
          label: 'Large surface area (numerous tiny sacs)',
          keywords: ['large surface', 'surface area', 'numerous', 'millions'],
          weight: 2.5,
        },
        {
          id: 'thin',
          label: 'Thin / one-cell-thick walls for short diffusion distance',
          keywords: ['thin', 'one cell', '1 cell', 'short distance'],
          weight: 2.5,
        },
        {
          id: 'moist',
          label: 'Moist surface film so gases dissolve before diffusing',
          keywords: ['moist', 'wet', 'film', 'dissolve'],
          weight: 2.5,
        },
        {
          id: 'capillary',
          label: 'Rich capillary network maintaining diffusion gradient',
          keywords: ['capillar', 'blood', 'gradient', 'vascular'],
          weight: 2.5,
        },
      ],
    },
  },
  {
    id: 'phy-refraction',
    teacherName: 'Mr Tunde',
    teacherTitle: 'Physics · Optics & Mechanics',
    subject: 'Physics',
    topic: 'Refraction of Light Through a Glass Block',
    diagramId: 'glass_refraction',
    keyConcept:
      'Light slows down when entering a denser medium (air → glass), bending TOWARD the normal. Leaving glass back into air, it speeds up and bends AWAY from the normal, emerging parallel to the incident ray.',
    suggestedHandQuestions: [
      'Why does light bend toward the normal in glass?',
      'Does the frequency of light change during refraction?',
      'Why is the emergent ray parallel to the incident ray?',
    ],
    steps: [
      {
        stepNumber: 1,
        heading: 'Incident Ray & The Normal Line',
        teacherSpeech:
          'Good day class. Always draw the normal first — a dotted line at exactly 90 degrees to the glass boundary. Both angle of incidence i and angle of refraction r are measured from this normal, never from the glass edge.',
        simplerSpeech:
          'Before measuring any angle, draw a straight vertical dotted line (the normal) like a pole sticking straight out of the glass. Every angle touches that pole.',
        chalkNotes: [
          'Normal = 90° perpendicular line at the point of incidence',
          'Angle i = angle between Incident Ray and Normal',
        ],
      },
      {
        stepNumber: 2,
        heading: 'Bending Toward the Normal (Air → Glass)',
        teacherSpeech:
          'Glass is optically denser than air, so light slows down from 3×10⁸ m/s to about 2×10⁸ m/s. Because it slows down, the ray bends toward the normal, so angle r is smaller than angle i.',
        simplerSpeech:
          'Imagine pushing a trolley from smooth asphalt onto thick sand at an angle: the first wheel slows down in the sand and turns the trolley inward. Light does the exact same thing in glass.',
        chalkNotes: [
          'Optically rarer → denser: Speed ↓ · Wavelength ↓ · Frequency CONSTANT',
          "Snell's Law: n = sin i / sin r ≈ 1.5 for crown glass",
        ],
        examAlert: 'JAMB favourite: Frequency NEVER changes during refraction — only speed and wavelength change!',
      },
      {
        stepNumber: 3,
        heading: 'Emergent Ray & Lateral Displacement',
        teacherSpeech:
          'When the ray exits the opposite parallel face back into air, it speeds up and bends away from the normal by the exact same amount. Thus emergent angle e equals i, leaving the ray parallel but laterally shifted.',
        simplerSpeech:
          'Leaving the glass undoes the bend: the beam exits pointing in the exact same direction it started, just shifted slightly sideways.',
        chalkNotes: [
          'Angle of emergence e = angle of incidence i',
          'Emergent ray is PARALLEL to incident ray (lateral displacement d)',
        ],
      },
    ],
    inlineQuiz: {
      prompt: 'When a ray of monochromatic light passes from air into a rectangular glass block, which quantity remains unchanged?',
      options: ['Frequency', 'Speed', 'Wavelength', 'Direction of propagation'],
      correctIndex: 0,
      explanation:
        'Frequency depends only on the light source. In glass, speed and wavelength both decrease by factor n, keeping f = v/λ strictly constant.',
    },
    oralPrompt: {
      question:
        "State Snell's law of refraction and explain what happens to the speed, wavelength, and frequency of light entering glass from air (10 marks).",
      syllabusRef: 'WAEC & JAMB Physics · Geometrical Optics',
      modelAnswer:
        "Snell's law states that for a given pair of media, the ratio of the sine of the angle of incidence to the sine of the angle of refraction is constant (n = sin i / sin r). When light passes from air into optically denser glass, its speed decreases, its wavelength decreases proportionally, it bends toward the normal, and its frequency remains constant.",
      points: [
        {
          id: 'snell',
          label: 'Ratio sin i / sin r is constant (refractive index n)',
          keywords: ['sin i', 'sin r', 'ratio', 'constant', 'refractive index'],
          weight: 3,
        },
        {
          id: 'speed',
          label: 'Speed of light decreases in denser glass',
          keywords: ['speed', 'slow', 'decreas', 'velocity'],
          weight: 2.5,
        },
        {
          id: 'wavelength',
          label: 'Wavelength decreases and ray bends toward normal',
          keywords: ['wavelength', 'toward', 'normal', 'bends'],
          weight: 2,
        },
        {
          id: 'freq',
          label: 'Frequency remains constant / unchanged',
          keywords: ['frequency', 'constant', 'unchanged', 'same'],
          weight: 2.5,
        },
      ],
    },
  },
  {
    id: 'chem-electrolysis',
    teacherName: 'Mrs Adebayo',
    teacherTitle: 'Chemistry · Practical & Redox',
    subject: 'Chemistry',
    topic: 'Electrolysis Cell & Preferential Discharge',
    diagramId: 'electrolysis_cell',
    keyConcept:
      'OIL RIG & AN OX / RED CAT: Oxidation happens at the Anode (+), Reduction happens at the Cathode (−). Preferential discharge depends on position in the electrochemical series, ion concentration, and electrode nature.',
    suggestedHandQuestions: [
      'How do I never confuse anode and cathode?',
      'Why does copper deposit instead of hydrogen in CuSO₄?',
      'What changes if we use copper electrodes instead of platinum?',
    ],
    steps: [
      {
        stepNumber: 1,
        heading: 'Setting Up Electrodes & Electrolyte',
        teacherSpeech:
          'In an electrolytic cell, the battery drives a non-spontaneous redox reaction. The positive electrode is the Anode (attracts anions), and the negative electrode is the Cathode (attracts cations).',
        simplerSpeech:
          'Remember: Opposite charges attract! Positive Anode pulls in negative Anions; Negative Cathode pulls in positive Cations.',
        chalkNotes: [
          'Anode (+) → attracts Anions (OH⁻, Cl⁻, SO₄²⁻)',
          'Cathode (−) → attracts Cations (Cu²⁺, H⁺, Na⁺)',
        ],
      },
      {
        stepNumber: 2,
        heading: 'AN OX & RED CAT Half-Equations',
        teacherSpeech:
          'Never guess electrode reactions: Oxidation is Loss of electrons at the Anode (AN OX), and Reduction is Gain of electrons at the Cathode (RED CAT).',
        simplerSpeech:
          'Use two short codes: OIL RIG (Oxidation Is Loss, Reduction Is Gain) and AN OX / RED CAT (Anode Oxidation, Reduction Cathode).',
        chalkNotes: [
          'Cathode (−): Cu²⁺(aq) + 2e⁻ → Cu(s)  [brown copper deposit]',
          'Anode (+) inert: 4OH⁻ → 2H₂O + O₂(g) + 4e⁻  [oxygen bubbles]',
        ],
        examAlert: 'With inert graphite electrodes in CuSO₄(aq), the blue colour FADES as Cu²⁺ ions are depleted.',
      },
      {
        stepNumber: 3,
        heading: 'Three Factors Governing Preferential Discharge',
        teacherSpeech:
          'When two ions compete at an electrode, three rules decide the winner: lower position in the electrochemical series, high concentration (like Cl⁻ in concentrated brine), and nature of the electrode (e.g. copper anode dissolves itself).',
        simplerSpeech:
          'Three tie-breakers decide which ion gets discharged: (1) who sits lower on the series, (2) who is super concentrated, or (3) whether the electrode itself prefers to react.',
        chalkNotes: [
          '1. Position in Electrochemical Series (lower = discharged first)',
          '2. Concentration (e.g., concentrated NaCl discharges Cl₂, not O₂)',
          '3. Nature of electrode (Cu anode dissolves: Cu → Cu²⁺ + 2e⁻)',
        ],
      },
    ],
    inlineQuiz: {
      prompt: 'During the electrolysis of aqueous CuSO₄ using inert carbon electrodes, what is observed at the cathode?',
      options: [
        'A reddish-brown deposit of copper metal forms',
        'Colourless oxygen gas is liberated',
        'The carbon cathode gradually dissolves into solution',
        'Hydrogen gas pops with a lighted splint',
      ],
      correctIndex: 0,
      explanation:
        'Cu²⁺ is lower than H⁺ in the electrochemical series, so Cu²⁺ is preferentially reduced at the cathode: Cu²⁺ + 2e⁻ → Cu(s), forming a reddish-brown deposit.',
    },
    oralPrompt: {
      question:
        'State the three factors affecting preferential discharge of ions during electrolysis and name the reactions at anode and cathode (10 marks).',
      syllabusRef: 'WAEC & JAMB Chemistry · Electrolysis',
      modelAnswer:
        'The three factors affecting preferential discharge are: (1) position of ions in the electrochemical series (ions lower down are discharged preferentially), (2) relative concentration of the ions in the electrolyte, and (3) nature of the electrodes used. Oxidation (loss of electrons) always occurs at the anode while reduction (gain of electrons) occurs at the cathode.',
      points: [
        {
          id: 'series',
          label: 'Position of ions in the electrochemical series',
          keywords: ['electrochemical', 'series', 'position', 'lower'],
          weight: 3,
        },
        {
          id: 'conc',
          label: 'Concentration of ions in the electrolyte',
          keywords: ['concentrat', 'brine', 'amount'],
          weight: 2.5,
        },
        {
          id: 'electrode',
          label: 'Nature of the electrodes (inert vs active)',
          keywords: ['nature', 'electrode', 'inert', 'active'],
          weight: 2.5,
        },
        {
          id: 'redox',
          label: 'Oxidation at anode and reduction at cathode',
          keywords: ['oxidation', 'anode', 'reduction', 'cathode'],
          weight: 2,
        },
      ],
    },
  },
  {
    id: 'math-circle',
    teacherName: 'Mr Ibrahim',
    teacherTitle: 'Mathematics · Geometry & Algebra',
    subject: 'Mathematics',
    topic: 'Circle Theorems: Centre Angle & Cyclic Quadrilaterals',
    diagramId: 'circle_theorem',
    keyConcept:
      'Angle at the centre is TWICE the angle at the circumference subtended by the same arc; opposite angles of a cyclic quadrilateral add up to 180°.',
    suggestedHandQuestions: [
      'How do I spot when two angles stand on the same arc?',
      'What if the angle at the centre is a reflex angle (> 180°)?',
      'Why does the radius meet a tangent at 90°?',
    ],
    steps: [
      {
        stepNumber: 1,
        heading: 'Theorem 1: Angle at Centre = 2 × Angle at Circumference',
        teacherSpeech:
          'Trace both legs of the angle at centre O down to arc AB. Now trace the angle at point P on the major arc down to the exact same points A and B. Angle AOB is always exactly twice angle APB.',
        simplerSpeech:
          'Put your two fingers on the two endpoints of the arc. If the arrow head sits at the middle O, it is always DOUBLE the arrow head sitting on the rim P.',
        chalkNotes: [
          '∠AOB = 2 × ∠APB  (same arc AB)',
          'Special case: Angle in a semicircle (diameter = 180°) is ALWAYS 90°!',
        ],
      },
      {
        stepNumber: 2,
        heading: 'Theorem 2: Opposite Angles of a Cyclic Quadrilateral',
        teacherSpeech:
          'When all four vertices A, B, C, D touch the circumference, opposite angles are supplementary — they sum to 180 degrees. Notice how an exterior angle equals the interior opposite angle.',
        simplerSpeech:
          'Check that ALL FOUR corners touch the circle rim first! If one corner sits at the centre O, it is NOT a cyclic quadrilateral.',
        chalkNotes: [
          '∠A + ∠C = 180°  and  ∠B + ∠D = 180°',
          'Trap check: A shape with one corner at centre O is NOT cyclic!',
        ],
        examAlert: 'WAEC Paper 2 awards method marks for stating the theorem reason in brackets next to each equation.',
      },
      {
        stepNumber: 3,
        heading: 'Theorem 3: Alternate Segment & Tangent-Radius',
        teacherSpeech:
          'A tangent meets a radius at 90 degrees. And the angle between a tangent and a chord equals any angle subtended by that chord in the alternate segment.',
        simplerSpeech:
          'Tangent + Radius = right angle (90°). And the tight angle tucked between a tangent and chord matches the triangle angle sitting opposite that chord.',
        chalkNotes: [
          'Radius ⊥ Tangent at point of contact (90°)',
          'Alternate Segment Theorem: ∠tangent-chord = ∠opposite interior',
        ],
      },
    ],
    inlineQuiz: {
      prompt: 'Points A, B, and P lie on a circle with centre O. If ∠APB = 54°, what is ∠AOB?',
      options: ['108°', '27°', '126°', '54°'],
      correctIndex: 0,
      explanation:
        'Angle subtended by arc AB at the centre O is twice the angle at the circumference P: ∠AOB = 2 × 54° = 108°.',
    },
    oralPrompt: {
      question:
        'State three circle theorems used to find missing angles in WAEC geometry questions (10 marks).',
      syllabusRef: 'WAEC & JAMB Mathematics · Circle Geometry',
      modelAnswer:
        '(1) The angle subtended by an arc at the centre of a circle is twice the angle it subtends at any point on the remaining circumference. (2) The angle in a semicircle is a right angle (90°). (3) Opposite angles of a cyclic quadrilateral are supplementary (sum to 180°), and a radius is perpendicular (90°) to a tangent at the point of contact.',
      points: [
        {
          id: 'centre',
          label: 'Angle at centre is twice angle at circumference',
          keywords: ['centre', 'center', 'twice', 'double', 'circumference'],
          weight: 3,
        },
        {
          id: 'semi',
          label: 'Angle in a semicircle is 90 degrees',
          keywords: ['semicircle', '90', 'right angle', 'diameter'],
          weight: 2.5,
        },
        {
          id: 'cyclic',
          label: 'Opposite angles of cyclic quadrilateral sum to 180°',
          keywords: ['cyclic', '180', 'opposite', 'supplementary'],
          weight: 2.5,
        },
        {
          id: 'tangent',
          label: 'Tangent perpendicular to radius or alternate segment',
          keywords: ['tangent', 'radius', 'alternate segment', 'perpendicular'],
          weight: 2,
        },
      ],
    },
  },
  {
    id: 'econ-equilibrium',
    teacherName: 'Mr Adeyemi',
    teacherTitle: 'Economics · Market Analysis',
    subject: 'Economics',
    topic: 'Market Equilibrium, Shifts in Demand & Price Controls',
    diagramId: 'demand_supply',
    keyConcept:
      'Price changes cause MOVEMENT ALONG a demand curve; non-price factors (income, taste, population, price of substitutes) cause a SHIFT of the entire curve, establishing a new equilibrium price and quantity.',
    suggestedHandQuestions: [
      'What is the difference between change in quantity demanded and change in demand?',
      'Does a price ceiling create a shortage or a surplus?',
      'How does a rise in consumer income affect equilibrium price?',
    ],
    steps: [
      {
        stepNumber: 1,
        heading: 'Equilibrium Point E₁ (Qd = Qs)',
        teacherSpeech:
          'Plot Price on the vertical Y-axis and Quantity on the horizontal X-axis. Downward-sloping Demand D₁ meets upward-sloping Supply S₁ at Equilibrium E₁ — the market-clearing price where there is zero shortage and zero surplus.',
        simplerSpeech:
          'Equilibrium is the exact market price at Mile 12 where the number of bags buyers want equals the exact number of bags sellers brought.',
        chalkNotes: [
          'Y-axis: Price (₦) · X-axis: Quantity',
          'At E₁: Quantity Demanded = Quantity Supplied (Market clears)',
        ],
      },
      {
        stepNumber: 2,
        heading: 'Rightward Shift of Demand (D₁ → D₂)',
        teacherSpeech:
          'If consumer income or festive demand rises, the entire demand curve shifts rightward from D₁ to D₂. Both equilibrium price and equilibrium quantity rise to E₂.',
        simplerSpeech:
          'When December salaries land and more people want rice at every price, the whole demand line shifts right — pulling both price and quantity sold upward.',
        chalkNotes: [
          'Non-price determinant → SHIFT (D₁ → D₂)',
          'New equilibrium E₂: Higher Price (P₂ > P₁) & Higher Quantity (Q₂ > Q₁)',
        ],
        examAlert: 'JAMB classic trap: A change in the good’s OWN price NEVER shifts the curve — it only moves along it.',
      },
      {
        stepNumber: 3,
        heading: 'Price Ceiling (Maximum Price) vs Price Floor',
        teacherSpeech:
          'When government sets a legal maximum price BELOW equilibrium to help buyers, quantity demanded exceeds quantity supplied — causing a persistent shortage and black-market queues.',
        simplerSpeech:
          'Forcing prices below equilibrium makes more buyers rush in while sellers bring less — creating long queues and black markets.',
        chalkNotes: [
          'Price Ceiling (below E₁) → Excess Demand (Shortage)',
          'Price Floor / Min. Wage (above E₁) → Excess Supply (Surplus)',
        ],
      },
    ],
    inlineQuiz: {
      prompt: 'If government imposes an effective maximum price (price ceiling) below market equilibrium, the immediate result is:',
      options: [
        'Excess demand (shortage) and possible rationing or black market',
        'Excess supply (surplus) piling up in warehouses',
        'A rightward shift of the supply curve',
        'Zero change in quantity demanded or supplied',
      ],
      correctIndex: 0,
      explanation:
        'A price ceiling below equilibrium lowers price, encouraging more buyers (Qd ↑) while discouraging producers (Qs ↓), creating a shortage (Qd > Qs).',
    },
    oralPrompt: {
      question:
        'Distinguish between a movement along a demand curve and a shift of a demand curve, giving two causes of a shift (10 marks).',
      syllabusRef: 'WAEC & JAMB Economics · Theory of Demand',
      modelAnswer:
        'A movement along a demand curve (change in quantity demanded) is caused solely by a change in the commodity’s own price, ceteris paribus. A shift of the entire demand curve (change in demand) is caused by non-price factors such as changes in consumer income, tastes and preferences, population size, or prices of related goods (substitutes and complements).',
      points: [
        {
          id: 'movement',
          label: 'Movement along curve is caused only by own price change',
          keywords: ['own price', 'price of the', 'movement', 'quantity demanded'],
          weight: 3,
        },
        {
          id: 'shift',
          label: 'Shift of entire curve is caused by non-price factors',
          keywords: ['non price', 'non-price', 'shift', 'other factors', 'entire curve'],
          weight: 3,
        },
        {
          id: 'cause1',
          label: 'Gives valid non-price cause #1 (income, taste, population)',
          keywords: ['income', 'taste', 'fashion', 'population'],
          weight: 2,
        },
        {
          id: 'cause2',
          label: 'Gives valid non-price cause #2 (substitutes, complements, expectations)',
          keywords: ['substitute', 'complement', 'related', 'expectation', 'weather'],
          weight: 2,
        },
      ],
    },
  },
  {
    id: 'eng-concord',
    teacherName: 'Mrs Chidinma',
    teacherTitle: 'Use of English · Grammar & Lexis',
    subject: 'Use of English',
    topic: 'Subject-Verb Concord: Proximity & Parenthetical Traps',
    diagramId: 'concord_map',
    keyConcept:
      'Ignore phrases introduced by "as well as / together with / along with" (agree with the FIRST subject); for "neither...nor / either...or", agree with the NEARER subject (Rule of Proximity).',
    suggestedHandQuestions: [
      'Why does "The principal, along with his teachers, IS here" use singular IS?',
      'How do I handle "Neither the students nor the teacher..."?',
      'Is "One of the boys who..." singular or plural?',
    ],
    steps: [
      {
        stepNumber: 1,
        heading: 'Rule 1: Accompaniment / Parenthetical Trap',
        teacherSpeech:
          'When two nouns are joined by "as well as", "together with", "along with", or "including", mentally cover that middle phrase with your hand. The verb agrees ONLY with the first subject!',
        simplerSpeech:
          'Treat "as well as / together with" like extra passengers in brackets — only the driver (the first subject) decides whether the verb is singular or plural.',
        chalkNotes: [
          'The principal, [along with his teachers], IS attending.',
          'The players, [as well as the coach], ARE ready.',
        ],
      },
      {
        stepNumber: 2,
        heading: 'Rule 2: Proximity Rule (Neither...nor / Either...or)',
        teacherSpeech:
          'With correlative pairs "neither...nor" and "either...or", the verb agrees with whichever subject sits CLOSEST to the verb.',
        simplerSpeech:
          'Look at the subject standing right beside the blank space — if that closest subject is singular, pick the singular verb!',
        chalkNotes: [
          'Neither the teachers nor the PRINCIPAL WAS informed.',
          'Neither the principal nor the TEACHERS WERE informed.',
        ],
        examAlert: 'JAMB tests Proximity vs Accompaniment in almost every single Use of English sitting!',
      },
      {
        stepNumber: 3,
        heading: 'Rule 3: "One of the + Plural Noun" vs "One of the + Plural + Who"',
        teacherSpeech:
          '"One of the girls IS brilliant" takes a singular verb because "One" is the subject. Watch carefully when "who" follows: "She is one of the girls who ARE brilliant" — here "who" refers to the plural "girls".',
        simplerSpeech:
          'No "who" → verb matches "One" (singular). With "who" → verb matches the plural group right before "who" (unless it says "the ONLY one of the...").',
        chalkNotes: [
          'One of the candidates HAS arrived. (Subject = One)',
          'She is one of the girls who HAVE arrived. (who = girls)',
        ],
      },
    ],
    inlineQuiz: {
      prompt: 'Choose the correct verb: "Neither the class prefects nor the form teacher _____ aware of the change in timetable."',
      options: ['was', 'were', 'are', 'have been'],
      correctIndex: 0,
      explanation:
        'By the Rule of Proximity for "neither...nor", the verb agrees with the nearer subject "the form teacher" (singular) → "was".',
    },
    oralPrompt: {
      question:
        'Explain the difference between the Accompaniment Rule ("as well as") and the Proximity Rule ("neither...nor") in Subject-Verb Concord with one example each (10 marks).',
      syllabusRef: 'WAEC & JAMB Use of English · Concord',
      modelAnswer:
        'Under the Accompaniment Rule, when phrases like "as well as", "along with", or "together with" link two nouns, the verb agrees strictly with the first subject (e.g., "The captain, as well as the players, is here"). Under the Proximity Rule for "neither...nor" or "either...or", the verb agrees with the subject closest to the verb (e.g., "Neither the boys nor the girl was late").',
      points: [
        {
          id: 'accomp-rule',
          label: 'Accompaniment ("as well as/with") agrees with the FIRST subject',
          keywords: ['first', 'as well as', 'together with', 'along with'],
          weight: 3,
        },
        {
          id: 'prox-rule',
          label: 'Proximity ("neither...nor/either...or") agrees with NEARER subject',
          keywords: ['nearer', 'closest', 'closer', 'neither', 'nor', 'either'],
          weight: 3,
        },
        {
          id: 'ex1',
          label: 'Provides a valid singular/plural example sentence',
          keywords: ['is', 'was', 'has', 'are', 'were'],
          weight: 2,
        },
        {
          id: 'clarity',
          label: 'Distinguishes singular vs plural verb matching clearly',
          keywords: ['singular', 'plural', 'subject', 'verb'],
          weight: 2,
        },
      ],
    },
  },
];
