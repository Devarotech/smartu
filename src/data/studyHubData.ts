export interface StudyNoteEntry {
  skillId: string;
  examWeightPct: number; // Official WAEC/JAMB frequency weight (out of 100)
  examFrequencyLabel: string;
  coreRule: string;
  formulaOrPattern: string;
  commonTraps: string[];
  workedExample: string;
}

export const SYLLABUS_STUDY_NOTES: Record<string, StudyNoteEntry> = {
  eng_concord_proximity: {
    skillId: 'eng_concord_proximity',
    examWeightPct: 95,
    examFrequencyLabel: 'Tested almost every sitting',
    coreRule:
      'With "neither…nor", "either…or", and "not only…but also", match the verb to the noun closest to the verb (Rule of Proximity).',
    formulaOrPattern: 'Neither [Subject 1] nor [Subject 2 (controls verb)] + Verb',
    commonTraps: [
      'Matching the verb to the first noun instead of the nearest noun.',
      'Assuming "neither…nor" is always singular even when the second noun is plural.',
    ],
    workedExample:
      '"Neither the principal nor the teachers WERE present." → "teachers" is nearest and plural, so use WERE.',
  },
  eng_subject_identification: {
    skillId: 'eng_subject_identification',
    examWeightPct: 90,
    examFrequencyLabel: 'High-yield JAMB Lexis & Structure',
    coreRule:
      'Parenthetical connectors ("as well as", "along with", "together with", "accompanied by") do NOT make a singular subject plural.',
    formulaOrPattern: '[True Subject] + (as well as / along with + X) → Verb matches True Subject',
    commonTraps: [
      'Treating "The captain, as well as his players" as plural like "and".',
    ],
    workedExample:
      '"The manager, along with his assistants, IS arriving today." → True subject is "manager" (singular).',
  },
  eng_oral_stress: {
    skillId: 'eng_oral_stress',
    examWeightPct: 92,
    examFrequencyLabel: 'Guaranteed JAMB Oral English',
    coreRule:
      'Words ending in -tion, -sion, -ic, and -ity take primary stress on the syllable immediately BEFORE the suffix (penultimate or antepenultimate rule).',
    formulaOrPattern: '-tion / -ic → stress syllable before suffix; -ity / -cy / -gy → 3rd syllable from end',
    commonTraps: [
      'Relying on casual Nigerian English pronunciation instead of Standard Received Pronunciation stress rules.',
    ],
    workedExample: 'eco-NOM-ics · edu-CA-tion · de-MOC-ra-cy · pho-to-GRAPH-ic.',
  },
  eng_clauses_tense: {
    skillId: 'eng_clauses_tense',
    examWeightPct: 84,
    examFrequencyLabel: 'Frequent WAEC & JAMB structure',
    coreRule:
      '"It is high time / It is about time + subject" ALWAYS takes the simple past tense, even though it refers to the present.',
    formulaOrPattern: 'It is high time + Subject + Past Simple Verb (e.g. left, went, started)',
    commonTraps: ['Writing "It is high time we leave" instead of "It is high time we left".'],
    workedExample: '"It is high time the students WENT home." (Past form expresses overdue action).',
  },
  eng_reading_inference: {
    skillId: 'eng_reading_inference',
    examWeightPct: 88,
    examFrequencyLabel: 'Core JAMB comprehension trap',
    coreRule:
      'Underline trigger words in the stem — EXCEPT, NOT, NEAREST, OPPOSITE, INFERRED — before reading option A.',
    formulaOrPattern: 'Read stem polarity first → eliminate 2 distractors → verify evidence in passage',
    commonTraps: ['Picking a synonym when the stem explicitly asked for OPPOSITE or EXCEPT.'],
    workedExample: 'If a stem asks "All are true EXCEPT", find the 3 true options and pick the 1 contradiction.',
  },
  eng_lexis_idioms: {
    skillId: 'eng_lexis_idioms',
    examWeightPct: 94,
    examFrequencyLabel: '#1 JAMB Use of English High-Volume Section',
    coreRule:
      'Circle NEAREST vs OPPOSITE IN MEANING first; for idioms, reject literal body-part or object distractors and match the figurative sentence context.',
    formulaOrPattern: 'Identify contrast pivots ("whereas", "instead of", "although") → test meaning in the sentence',
    commonTraps: [
      'Picking the closest synonym when JAMB explicitly asked for OPPOSITE IN MEANING.',
      'Choosing an option that repeats a literal word from the idiom (e.g., "arm" for "at arm’s length").',
    ],
    workedExample:
      '"Instead of MITIGATING the dispute, his speech..." → contrast pivot signals the opposite: AGGRAVATING.',
  },
  eng_cloze_register: {
    skillId: 'eng_cloze_register',
    examWeightPct: 91,
    examFrequencyLabel: 'Guaranteed 10–15 marks in UTME & WASSCE Paper 1',
    coreRule:
      'Every option in a Cloze / Register passage belongs to the same profession (banking, law, medicine, agriculture)—choose the word that fits BOTH the timeline and exact collocation.',
    formulaOrPattern: 'Read 1 sentence before & after the blank → check subject/verb collocation → match field precision',
    commonTraps: [
      'Confusing near-field terms like "collateral" vs "overdraft", or "arraign" vs "acquit".',
      'Ignoring prepositions immediately after the blank (e.g., "charged WITH", "arraigned BEFORE").',
    ],
    workedExample:
      '"The suspect was ___ before the Magistrate to enter his plea." → ARRAIGNED (opening step of a court trial).',
  },
  math_indices_basics: {
    skillId: 'math_indices_basics',
    examWeightPct: 82,
    examFrequencyLabel: 'Foundation for Logs & Surds',
    coreRule:
      'Break large integers into prime factors multiplied by powers of 10 before applying index or log laws.',
    formulaOrPattern: 'aᵐ × aⁿ = aᵐ⁺ⁿ · (aᵐ)ⁿ = aᵐⁿ · a⁻ⁿ = 1/aⁿ',
    commonTraps: ['Adding indices when bases are added (2³ + 2² ≠ 2⁵).'],
    workedExample: '8000 = 8 × 1000 = 2³ × 10³.',
  },
  math_log_product_law: {
    skillId: 'math_log_product_law',
    examWeightPct: 90,
    examFrequencyLabel: 'Top WAEC & JAMB Algebra topic',
    coreRule:
      'Split products into sums of logarithms and pull powers to the front; remember log₁₀(10ᵏ) = k.',
    formulaOrPattern: 'log₁₀(aⁿ × 10ᵏ) = n·log₁₀(a) + k',
    commonTraps: [
      'Dropping the power of 10 (e.g. writing 3(0.3010) = 0.9030 instead of adding +3).',
      'Multiplying log values instead of adding them.',
    ],
    workedExample: 'log₁₀8000 = log₁₀(2³ × 10³) = 3(0.3010) + 3 = 3.9030.',
  },
  math_quadratic_roots: {
    skillId: 'math_quadratic_roots',
    examWeightPct: 94,
    examFrequencyLabel: 'Almost every WASSCE Theory Paper 2',
    coreRule:
      'In ax² + bx + c = 0, always state BOTH roots with exact signs. Factorisation, completing the square, and the quadratic formula all earn full M1 marks.',
    formulaOrPattern: 'x = [−b ± √(b² − 4ac)] ÷ (2a)',
    commonTraps: [
      'Reporting only the positive root and losing the second A1 mark.',
      'Forgetting to flip the sign when setting (2x + 1) = 0 → x = −½.',
    ],
    workedExample: '2x² − 5x − 3 = 0 → (2x + 1)(x − 3) = 0 → x = −½ or x = 3.',
  },
  math_surds_rationalise: {
    skillId: 'math_surds_rationalise',
    examWeightPct: 80,
    examFrequencyLabel: 'Regular UTME Number & Numeration',
    coreRule:
      'To rationalise a/(b + √c), multiply numerator AND denominator by the conjugate (b − √c) so the denominator becomes b² − c.',
    formulaOrPattern: '(b + √c)(b − √c) = b² − c',
    commonTraps: ['Multiplying only the denominator by the conjugate and forgetting the numerator.'],
    workedExample: '6 / (3 − √3) = 6(3 + √3) / (9 − 3) = 3 + √3.',
  },
  math_trig_bearings: {
    skillId: 'math_trig_bearings',
    examWeightPct: 86,
    examFrequencyLabel: 'Classic WASSCE Paper 2 question',
    coreRule:
      'Three-figure bearings ALWAYS start from North (000°) and rotate CLOCKWISE. Back-bearing differs by 180°.',
    formulaOrPattern: 'If θ < 180°, back-bearing = θ + 180°; if θ ≥ 180°, back-bearing = θ − 180°',
    commonTraps: ['Measuring from East or anti-clockwise from North.'],
    workedExample: 'Bearing of B from A is 065° → Bearing of A from B = 065° + 180° = 245°.',
  },
  math_circle_geometry: {
    skillId: 'math_circle_geometry',
    examWeightPct: 93,
    examFrequencyLabel: 'Recurring WAEC Paper 2 Chief Examiner Mark-Loser',
    coreRule:
      'Always state the exact circle theorem reason beside each step: angle at centre = 2 × angle at circumference; opposite angles of a cyclic quad sum to 180°; tangent–chord angle = angle in the alternate segment.',
    formulaOrPattern: '∠centre = 2∠circumference · Cyclic quad: ∠A + ∠C = 180° · Radius ⊥ Tangent = 90°',
    commonTraps: [
      'Halving the acute central angle when the vertex lies on the MINOR arc (use reflex angle = 360° − θ first!).',
      'Assuming a quadrilateral with one vertex at the circle centre O is a cyclic quadrilateral.',
    ],
    workedExample:
      'If minor ∠POR = 136° at centre O, reflex ∠POR = 224°, so obtuse ∠PQR on minor arc = ½(224°) = 112°.',
  },
  math_mensuration: {
    skillId: 'math_mensuration',
    examWeightPct: 90,
    examFrequencyLabel: 'Guaranteed WASSCE & UTME Geometry/Mensuration',
    coreRule:
      'Distinguish clearly between vertical height (h) and slant height (l = √(r² + h²)) in cones/pyramids, and check whether the question asks for CURVED surface area or TOTAL surface area.',
    formulaOrPattern: 'Sector A = (θ/360)πr² · Cone CSA = πrl, V = ⅓πr²h · Cylinder TSA = 2πr(r + h)',
    commonTraps: [
      'Substituting vertical height h instead of slant height l into πrl for a cone.',
      'Forgetting to add the circular base area πr² when asked for TOTAL surface area of a solid cone.',
    ],
    workedExample:
      'Cone with r = 6 cm, h = 8 cm → slant height l = √(6² + 8²) = 10 cm → Curved Surface Area = π(6)(10) = 60π cm².',
  },
  phy_accel_definition: {
    skillId: 'phy_accel_definition',
    examWeightPct: 86,
    examFrequencyLabel: 'High-frequency Mechanics base',
    coreRule:
      'Acceleration is rate of change of velocity, a = (v − u)/t. Always list u, v, a, t, s before picking a formula.',
    formulaOrPattern: 'v = u + at  ⇒  a = (v − u) / t',
    commonTraps: ['Confusing acceleration (m/s²) with velocity (m/s) or distance (m).'],
    workedExample: 'From u = 0 to v = 20 m/s in t = 5 s: a = (20 − 0)/5 = 4 m/s².',
  },
  phy_kinematics_distance: {
    skillId: 'phy_kinematics_distance',
    examWeightPct: 93,
    examFrequencyLabel: '#2 Most Examined JAMB Physics Topic',
    coreRule:
      'Under uniform acceleration, speed is NOT constant — use AVERAGE velocity ½(u + v) × t, or s = ut + ½at² (always square t!).',
    formulaOrPattern: 's = ½(u + v)t = ut + ½at²  (Area of triangle under v–t graph)',
    commonTraps: [
      'Using s = v × t as if the body moved at top speed from the very start (gives 2× the true distance).',
      'Forgetting to square t in ½at².',
    ],
    workedExample: 'Rest to 20 m/s in 5 s: s = ½(0 + 20)(5) = 50 m (NOT 100 m).',
  },
  phy_circuits_ohm: {
    skillId: 'phy_circuits_ohm',
    examWeightPct: 91,
    examFrequencyLabel: '#3 Most Examined JAMB Physics Topic',
    coreRule:
      'Series resistors ADD (R = R₁ + R₂). Parallel resistors combine by reciprocals (1/R = 1/R₁ + 1/R₂), so total parallel resistance is ALWAYS smaller than the smallest resistor.',
    formulaOrPattern: 'V = IR · R_series = R₁ + R₂ · R_parallel = (R₁R₂)/(R₁ + R₂)',
    commonTraps: ['Adding parallel resistors directly instead of using product-over-sum.'],
    workedExample: '6 Ω and 3 Ω in parallel across 12 V: R = (6×3)/(6+3) = 2 Ω → I = 12/2 = 6 A.',
  },
  phy_waves_optics: {
    skillId: 'phy_waves_optics',
    examWeightPct: 87,
    examFrequencyLabel: 'Top-5 JAMB Physics Topic',
    coreRule: 'Wave speed links frequency and wavelength via v = fλ. Convert cm to metres before calculating.',
    formulaOrPattern: 'v = fλ  (v in m/s, f in Hz, λ in m)',
    commonTraps: ['Dividing f by λ instead of multiplying, or forgetting to convert cm to m.'],
    workedExample: 'f = 500 Hz, λ = 0.68 m → v = 500 × 0.68 = 340 m/s.',
  },
  chem_molar_mass: {
    skillId: 'chem_molar_mass',
    examWeightPct: 85,
    examFrequencyLabel: 'Essential Chemistry calculation',
    coreRule: 'Multiply EVERY element’s relative atomic mass by its subscript in the chemical formula, then sum.',
    formulaOrPattern: 'M(AₓBᵧ) = x·Ar(A) + y·Ar(B)',
    commonTraps: ['Forgetting the subscript 2 in Na₂CO₃ (writing 23 + 12 + 48 = 83 instead of 106).'],
    workedExample: 'Na₂CO₃ = 2(23) + 12 + 3(16) = 46 + 12 + 48 = 106 g/mol.',
  },
  chem_mole_concept: {
    skillId: 'chem_mole_concept',
    examWeightPct: 92,
    examFrequencyLabel: '#1 Quantitative JAMB Chemistry Topic',
    coreRule: 'Moles equals given mass divided by molar mass: n = m ÷ M. Check magnitude sanity before clicking.',
    formulaOrPattern: 'n = m / M  (mol = g ÷ g/mol)',
    commonTraps: ['Inverting the fraction to M ÷ m when m is smaller than M.'],
    workedExample: '5.3 g of Na₂CO₃ (M = 106): n = 5.3 ÷ 106 = 0.05 mol.',
  },
  chem_acids_ph: {
    skillId: 'chem_acids_ph',
    examWeightPct: 86,
    examFrequencyLabel: 'Frequent WAEC & JAMB topic',
    coreRule: 'pH = −log₁₀[H⁺]. Strong acid + weak base forms an ACIDIC salt (pH < 7); weak acid + strong base forms a BASIC salt (pH > 7).',
    formulaOrPattern: '[H⁺] = 10⁻ᵖᴴ · pH + pOH = 14 (at 25 °C)',
    commonTraps: ['Assuming every salt is neutral (pH 7). NH₄Cl is acidic; Na₂CO₃ is basic.'],
    workedExample: '0.001 M HCl = 10⁻³ M [H⁺] → pH = 3.',
  },
  chem_bonding_periodic: {
    skillId: 'chem_bonding_periodic',
    examWeightPct: 84,
    examFrequencyLabel: 'High-yield Inorganic Chemistry',
    coreRule: 'Across a period (left → right): atomic radius decreases, while ionisation energy and electronegativity INCREASE.',
    formulaOrPattern: 'Metal + Non-metal → Ionic (electron transfer); Non-metal + Non-metal → Covalent (sharing)',
    commonTraps: ['Thinking atomic radius increases across a period because atomic number increases.'],
    workedExample: 'Fluorine has higher electronegativity and smaller atomic radius than Lithium.',
  },
  bio_osmosis_transport: {
    skillId: 'bio_osmosis_transport',
    examWeightPct: 90,
    examFrequencyLabel: 'Top JAMB & WAEC Biology Topic',
    coreRule: 'Osmosis is strictly the net movement of WATER molecules across a selectively permeable membrane from dilute (hypotonic) to concentrated (hypertonic) solution.',
    formulaOrPattern: 'Dilute (high water potential) ──H₂O──▶ Concentrated (low water potential)',
    commonTraps: ['Saying salt/sugar moves instead of water during osmosis.'],
    workedExample: 'A plant cell in strong salt solution loses water and becomes plasmolysed (flaccid).',
  },
  bio_genetics_ecology: {
    skillId: 'bio_genetics_ecology',
    examWeightPct: 89,
    examFrequencyLabel: 'Core WASSCE Paper 2 & UTME Biology',
    coreRule: 'Heterozygous monohybrid cross (Tt × Tt) gives 3:1 phenotype ratio and 1:2:1 genotype ratio. Only ~10% of energy passes to the next trophic level.',
    formulaOrPattern: 'Tt × Tt → TT : 2Tt : tt (3 tall : 1 short)',
    commonTraps: ['Mixing up genotype ratio (1:2:1) with phenotype ratio (3:1).'],
    workedExample: 'Crossing two sickle-cell carriers (AS × AS) gives 25% AA, 50% AS, 25% SS.',
  },
  econ_demand_elasticity: {
    skillId: 'econ_demand_elasticity',
    examWeightPct: 91,
    examFrequencyLabel: '#1 JAMB Economics Calculation',
    coreRule: 'Price Elasticity of Demand puts percentage change in QUANTITY on top and PRICE on the bottom. Elastic means |PED| > 1 (flat curve); Inelastic means |PED| < 1 (steep curve).',
    formulaOrPattern: 'PED = |%ΔQd| ÷ |%ΔP|',
    commonTraps: ['Inverting the formula to %ΔP ÷ %ΔQd.'],
    workedExample: 'Price rises 20%, quantity falls 40% → PED = 40/20 = 2.0 (Elastic).',
  },
  econ_national_income: {
    skillId: 'econ_national_income',
    examWeightPct: 86,
    examFrequencyLabel: 'Core Macroeconomics',
    coreRule: 'GDP counts output INSIDE Nigeria’s borders; GNP = GDP + Net Factor Income from Abroad (NFIA). To fight inflation, CBN uses contractionary tools (raise MPR/CRR, sell OMO bills).',
    formulaOrPattern: 'GNP = GDP + NFIA',
    commonTraps: ['Confusing CBN selling securities (drains cash → curbs inflation) with buying securities.'],
    workedExample: 'GDP = ₦80T, NFIA = −₦3T → GNP = ₦77T.',
  },
  govt_federalism_organs: {
    skillId: 'govt_federalism_organs',
    examWeightPct: 90,
    examFrequencyLabel: 'Top WAEC & JAMB Government Topic',
    coreRule: 'Exclusive list = Federal only (Defence, Currency, Foreign Affairs); Concurrent = Federal & State (Federal prevails on conflict); Residual = State only.',
    formulaOrPattern: 'Exclusive (Federal) · Concurrent (Both, Federal supreme) · Residual (State)',
    commonTraps: ['Putting Currency or Defence on the Concurrent list.'],
    workedExample: 'Higher education is Concurrent; printing Naira notes is strictly Exclusive.',
  },
  govt_nigerian_constitutions: {
    skillId: 'govt_nigerian_constitutions',
    examWeightPct: 94,
    examFrequencyLabel: 'Tested Every Single Year',
    coreRule: 'Memorise the four signature milestones: Clifford 1922 (Elective principle), Richards 1946 (3 Regions), Macpherson 1951 (Regional legislatures/consultation), Lyttleton 1954 (True Federalism).',
    formulaOrPattern: '1922 Elective → 1946 Regionalism → 1951 Semi-responsible → 1954 Federalism',
    commonTraps: ['Confusing Richards (1946 regionalism) with Lyttleton (1954 true federalism).'],
    workedExample: 'NNDP formed in 1923 directly because of the 1922 Clifford Constitution elective principle.',
  },
  lit_figures_of_speech: {
    skillId: 'lit_figures_of_speech',
    examWeightPct: 92,
    examFrequencyLabel: 'Guaranteed Literature Unseen',
    coreRule: 'Personification gives human traits to non-humans; Dramatic irony occurs when the audience knows a truth a character misses; Verbal irony means saying the opposite intentionally.',
    formulaOrPattern: 'Audience knows more = Dramatic Irony · Human action on object = Personification',
    commonTraps: ['Confusing Metaphor (direct equation) with Personification (human behaviour).'],
    workedExample: '"The Lagos traffic swallowed our afternoon in anger" → Personification.',
  },
  lit_poetry_prose_analysis: {
    skillId: 'lit_poetry_prose_analysis',
    examWeightPct: 86,
    examFrequencyLabel: 'Core WASSCE Unseen Poetry & Drama',
    coreRule: 'Label end-sounds alphabetically by pronunciation (not spelling!) to map rhyme scheme (ABAB, AABB). In tragedy, hamartia is the hero’s tragic flaw.',
    formulaOrPattern: 'Rhyme = final vowel + consonant SOUND · Hamartia = tragic flaw · Catharsis = emotional purge',
    commonTraps: ['Matching letters by sight instead of sound (e.g. "love" and "move" do NOT rhyme).'],
    workedExample: 'Lines ending night / day / light / way → rhyme scheme ABAB.',
  },
  agric_soil_conservation: {
    skillId: 'agric_soil_conservation',
    examWeightPct: 88,
    examFrequencyLabel: 'High-yield Agric Soil Science',
    coreRule: 'Neutralise acidic soil (pH < 5.5) with agricultural lime (CaCO₃ / wood ash). Stop gully/sheet erosion on slopes using contour ploughing, terracing, and cover crops.',
    formulaOrPattern: 'Acidic soil + CaCO₃ (Lime) → Higher pH · Steep slope → Contour ploughing / Terracing',
    commonTraps: ['Choosing ammonium sulphate to fix acidic soil (it actually increases acidity!).'],
    workedExample: 'Ploughing across (not down) a hillside slows rainwater runoff and holds topsoil.',
  },
  agric_crop_pest_management: {
    skillId: 'agric_crop_pest_management',
    examWeightPct: 85,
    examFrequencyLabel: 'Frequent WAEC & UTME Agric',
    coreRule: 'Legumes (cowpea, groundnut, soybean) host Rhizobium bacteria in root nodules that fix atmospheric nitrogen into nitrates for the next cereal crop.',
    formulaOrPattern: 'Legume (Rhizobium) → Fixes N₂ → Enriches soil for Maize / Sorghum',
    commonTraps: ['Confusing biological pest control (natural predator) with chemical control (pesticides).'],
    workedExample: 'Rotating cowpea before maize cuts synthetic nitrogen fertiliser needs.',
  },
  acct_ledger_trial_balance: {
    skillId: 'acct_ledger_trial_balance',
    examWeightPct: 92,
    examFrequencyLabel: '#1 WAEC & UTME Accounting Base',
    coreRule: 'Every debit has a corresponding credit: Assets & Expenses have DEBIT balances; Liabilities, Capital & Revenue have CREDIT balances.',
    formulaOrPattern: 'Assets = Capital + Liabilities · Sales Returns = Debit · Purchases Returns = Credit',
    commonTraps: ['Confusing Errors of Principle (wrong account class) with Errors of Commission (wrong person’s account).'],
    workedExample: 'Charging a new delivery van to Motor Expenses is an Error of Principle and does NOT stop the trial balance agreeing.',
  },
  acct_depreciation_final_accounts: {
    skillId: 'acct_depreciation_final_accounts',
    examWeightPct: 94,
    examFrequencyLabel: 'Guaranteed WASSCE Final Accounts',
    coreRule: 'Straight-line depreciation deducts scrap value before dividing by useful life; Gross Profit = Net Sales − Cost of Goods Sold (COGS).',
    formulaOrPattern: 'Annual Dep = (Cost − Scrap) ÷ Life · COGS = Opening Stock + Purchases − Closing Stock',
    commonTraps: ['Forgetting to subtract residual (scrap) value before dividing by useful life.'],
    workedExample: 'Machine ₦500,000, scrap ₦50,000, life 5 yrs → (500,000 − 50,000) ÷ 5 = ₦90,000/year.',
  },
  comm_trade_banking_insurance: {
    skillId: 'comm_trade_banking_insurance',
    examWeightPct: 89,
    examFrequencyLabel: 'Core JAMB & WAEC Commerce',
    coreRule: 'Trade discount is deducted FIRST from catalogue price; cash discount is applied to the net balance for prompt payment. Indemnity stops insurance from becoming a profit-making gamble.',
    formulaOrPattern: 'Net Invoice = Catalogue × (1 − Trade%) · Indemnity applies to fire/marine/motor (NOT life)',
    commonTraps: ['Adding trade and cash discount percentages together instead of applying them sequentially.'],
    workedExample: '₦20,000 invoice with 10% trade discount → ₦18,000; 5% cash discount on ₦18,000 → ₦17,100.',
  },
  comm_business_units_marketing: {
    skillId: 'comm_business_units_marketing',
    examWeightPct: 87,
    examFrequencyLabel: 'High-yield Business Organisations',
    coreRule: 'Sole traders and ordinary partners face UNLIMITED liability; Limited companies (Ltd / PLC) enjoy separate legal personality and limited liability. Only a PLC invites the public to buy shares.',
    formulaOrPattern: 'Marketing Mix (4Ps): Product · Price · Place · Promotion',
    commonTraps: ['Thinking a private limited company (Ltd) can list its shares on the Nigerian Exchange (NGX).'],
    workedExample: 'A PLC requires a Certificate of Incorporation AND a Trading Certificate before commencing business.',
  },
  civic_rule_of_law_rights: {
    skillId: 'civic_rule_of_law_rights',
    examWeightPct: 93,
    examFrequencyLabel: '#1 WASSCE Civic Education Topic',
    coreRule: 'A.V. Dicey’s Rule of Law rests on three pillars: Supremacy of the Law, Equality before the Law, and Fundamental Human Rights protected by an independent judiciary.',
    formulaOrPattern: 'EFCC (financial crime) · ICPC (public-sector bribery) · NAPTIP (human trafficking) · NDLEA (illicit drugs)',
    commonTraps: ['Mixing up NAPTIP (human trafficking) with NDLEA (narcotics) or NAFDAC (food & drug safety).'],
    workedExample: 'Suspending constitutional rights during a state of emergency is a lawful limitation, not anarchy.',
  },
  civic_democracy_citizenship: {
    skillId: 'civic_democracy_citizenship',
    examWeightPct: 88,
    examFrequencyLabel: 'Tested Every WASSCE Sitting',
    coreRule: 'Nigerian citizenship can be acquired by Birth, Registration (e.g. foreign spouse), or Naturalisation (residency + good character). Active civic participation prevents political apathy.',
    formulaOrPattern: 'Citizenship: Birth · Registration · Naturalisation · Voting age in Nigeria: 18 years',
    commonTraps: ['Confusing rights (what the state guarantees you) with duties (paying tax, obeying laws, voting).'],
    workedExample: 'INEC conducts federal and state elections; SIEC conducts local government elections.',
  },
  fmath_calculus_diff_int: {
    skillId: 'fmath_calculus_diff_int',
    examWeightPct: 95,
    examFrequencyLabel: '#1 Further Mathematics Topic',
    coreRule: 'To differentiate axⁿ, multiply by n and subtract 1 from the power. To integrate axⁿ, add 1 to the power and divide by the new power. Turning points occur where dy/dx = 0.',
    formulaOrPattern: 'd/dx(axⁿ) = anxⁿ⁻¹ · ∫axⁿ dx = axⁿ⁺¹/(n+1) + C · Stationary point: dy/dx = 0',
    commonTraps: ['Forgetting to divide by the NEW power (n+1) when integrating, or differentiating constants as x instead of 0.'],
    workedExample: 'y = 3x² − 12x + 5 → dy/dx = 6x − 12 = 0 → stationary point at x = 2 (minimum since d²y/dx² = 6 > 0).',
  },
  fmath_matrices_vectors_prob: {
    skillId: 'fmath_matrices_vectors_prob',
    examWeightPct: 90,
    examFrequencyLabel: 'Core Further Maths Paper 1 & 2',
    coreRule: 'For a 2×2 matrix [[a,b],[c,d]], determinant is ad − bc (singular when ad − bc = 0). Order matters in Permutations (ⁿPᵣ) but NOT in Combinations (ⁿCᵣ).',
    formulaOrPattern: 'det = ad − bc · a·b = a₁b₁ + a₂b₂ (perpendicular if a·b = 0) · ⁿCᵣ = n! / [r!(n−r)!]',
    commonTraps: ['Writing ad + bc instead of ad − bc, or using ⁿPᵣ when selecting an unordered committee.'],
    workedExample: 'det([[4, 2], [3, 5]]) = (4×5) − (2×3) = 20 − 6 = 14.',
  },
  crs_old_testament_covenants: {
    skillId: 'crs_old_testament_covenants',
    examWeightPct: 91,
    examFrequencyLabel: 'Top WAEC & JAMB CRS Section',
    coreRule: 'Connect each patriarch/prophet to their exact covenant or moral message: Abraham (faith & circumcision), Moses (Sinai Law), Elijah (Mount Carmel), Amos (social justice), Hosea (steadfast love).',
    formulaOrPattern: 'Amos = Justice & Righteousness · Hosea = Faithful Love · Elijah = True Worship at Mt. Carmel',
    commonTraps: ['Swapping Amos (denounced oppression of the poor) with Hosea (symbolised Israel’s unfaithfulness through marriage to Gomer).'],
    workedExample: 'Joseph forgave his brothers in Egypt, declaring God turned their evil into saving many lives.',
  },
  crs_gospels_early_church: {
    skillId: 'crs_gospels_early_church',
    examWeightPct: 92,
    examFrequencyLabel: 'Core New Testament Syllabus',
    coreRule: 'Link Jesus’s parables to their exact spiritual lessons (Good Samaritan = neighbourly love; Prodigal Son = God’s forgiveness) and Acts milestones (Pentecost, Deacons, Council of Jerusalem).',
    formulaOrPattern: 'Pentecost (Acts 2) → Seven Deacons (Acts 6) → Paul’s conversion (Acts 9) → Jerusalem Council (Acts 15)',
    commonTraps: ['Confusing Stephen (first Christian martyr) with James (first apostle martyred by Herod).'],
    workedExample: 'The Council of Jerusalem ruled Gentile believers did not need circumcision to be saved.',
  },
  chem_organic_electrolysis: {
    skillId: 'chem_organic_electrolysis',
    examWeightPct: 91,
    examFrequencyLabel: 'High-Yield WAEC & JAMB Electrochemistry',
    coreRule: 'In electrolysis, quantity of electricity Q = I × t (time t MUST be in seconds!). 1 Faraday (96,500 C) transfers 1 mole of electrons; divide Q by 96,500 C to get Faradays before computing mass deposited.',
    formulaOrPattern: 'Q = I × t (Coulombs) · Moles of e⁻ = Q ÷ 96,500 · Mass = (Q ÷ 96,500) × (Molar Mass ÷ ion charge)',
    commonTraps: ['Plugging minutes directly into Q = It without multiplying by 60 to get seconds.', 'Forgetting to divide by ion charge z (e.g. Cu²⁺ needs 2 Faradays per mole, while Ag⁺ needs 1 Faraday).'],
    workedExample: '2 A passed for 965 s through AgNO₃ → Q = 2 × 965 = 1,930 C = 0.02 F → mass of Ag = 0.02 × 108 = 2.16 g.',
  },
  chem_organic_hydrocarbons: {
    skillId: 'chem_organic_hydrocarbons',
    examWeightPct: 93,
    examFrequencyLabel: 'Core WAEC & JAMB Organic Chemistry',
    coreRule: 'Homologous series differ by a constant −CH₂− (14 g/mol) unit: Alkanes = CₙH₂ₙ₊₂ (saturated, single bonds), Alkenes = CₙH₂ₙ (C=C double bond, decolourise bromine water), Alkynes = CₙH₂ₙ₋₂ (C≡C triple bond), Alkanols = CₙH₂ₙ₊₁OH.',
    formulaOrPattern: 'Alkane: CₙH₂ₙ₊₂ · Alkene: CₙH₂ₙ · Alkyne: CₙH₂ₙ₋₂ · Alkanol: CₙH₂ₙ₊₁OH (Δ = CH₂ = 14 g/mol)',
    commonTraps: ['Using the alkene formula CₙH₂ₙ when asked for a saturated alkane.', 'Forgetting that methene (n = 1) does not exist because a C=C double bond requires at least 2 carbons.'],
    workedExample: 'Pentane (n = 5, alkane) → C₅H₂(₅)₊₂ = C₅H₁₂; Pentene (alkene) → C₅H₁₀ decolourises reddish-brown bromine water.',
  },
  math_probability_stats: {
    skillId: 'math_probability_stats',
    examWeightPct: 89,
    examFrequencyLabel: 'Every WAEC & JAMB Maths Sitting',
    coreRule: 'Probability is ALWAYS between 0 and 1: P(E) = favourable outcomes ÷ total possible outcomes. Sort data in ascending order before finding the median.',
    formulaOrPattern: 'Mean = Σfx ÷ Σf · P(A or B mutually exclusive) = P(A) + P(B) · P(not A) = 1 − P(A)',
    commonTraps: ['Taking the middle number of an UNSORTED list as the median.'],
    workedExample: 'Bag with 4 red, 6 blue balls → P(red) = 4/10 = 2/5.',
  },
  phy_optics_modern: {
    skillId: 'phy_optics_modern',
    examWeightPct: 90,
    examFrequencyLabel: '#1 Modern Physics & Optics Topic',
    coreRule: 'For spherical mirrors and lenses: 1/f = 1/u + 1/v and magnification m = v/u. For radioactivity, count the exact number of half-lives n = t ÷ T½ and halve N₀ exactly n times.',
    formulaOrPattern: '1/f = 1/u + 1/v · N = N₀ × (½)ⁿ where n = t / T½',
    commonTraps: ['Reporting the fraction REMAINING when the question specifically asks for the fraction DECAYED (1 − remaining).'],
    workedExample: '80 g isotope with half-life 4 days after 12 days (3 half-lives): 80 → 40 → 20 → 10 g remaining.',
  },
  bio_human_systems: {
    skillId: 'bio_human_systems',
    examWeightPct: 90,
    examFrequencyLabel: 'Core Mammalian Physiology',
    coreRule: 'Arteries carry blood AWAY from the heart (pulmonary artery carries deoxygenated blood); veins carry blood TO the heart. Insulin lowers blood glucose; glucagon raises it; nephrons filter urea.',
    formulaOrPattern: 'High blood sugar → Pancreas secretes Insulin → Glucose stored as Glycogen in liver',
    commonTraps: ['Assuming ALL arteries carry oxygenated blood (the pulmonary artery is the famous exam exception!).'],
    workedExample: 'Ultrafiltration occurs in the Bowman’s capsule / glomerulus of the kidney nephron.',
  },
  eng_summary_comprehension: {
    skillId: 'eng_summary_comprehension',
    examWeightPct: 91,
    examFrequencyLabel: 'Guaranteed WASSCE Paper 2',
    coreRule: 'In WASSCE Summary, write one clean, complete, own-words sentence per point — NO verbatim lifting, NO examples, NO preambles that repeat the question awkwardly.',
    formulaOrPattern: 'Subject + Main Verb + Distilled Idea (concise, own words, zero illustrations)',
    commonTraps: ['Copying whole phrases verbatim from the passage (WAEC deducts half marks for mindless lifting).'],
    workedExample: 'Instead of listing "cars, buses, and trucks jam the bridge", summarise as "heavy vehicular traffic causes congestion."',
  },
  geo_map_reading_scale: {
    skillId: 'geo_map_reading_scale',
    examWeightPct: 92,
    examFrequencyLabel: 'Compulsory WASSCE Paper 3 Mapwork',
    coreRule: 'Cancel 5 zeros from an RF scale (100,000 cm = 1 km) to get km per cm; for Back Bearing add 180° if < 180° or subtract 180° if ≥ 180°; for Longitude use 15° = 1 hr (EGA / WLS).',
    formulaOrPattern: 'Ground (km) = Map (cm) × (RF ÷ 100,000) · Gradient = VI(m) ÷ HE(m)',
    commonTraps: ['Dividing RF by 10,000 instead of 100,000.', 'Mixing metres and kilometres when computing gradient VI/HE.'],
    workedExample: '6 cm on 1:50,000 = 6 × 0.5 = 3 km (3,000 m). If VI = 300 m, Gradient = 300/3,000 = 1:10.',
  },
  geo_physical_climate_landforms: {
    skillId: 'geo_physical_climate_landforms',
    examWeightPct: 86,
    examFrequencyLabel: 'High-Frequency WAEC & JAMB',
    coreRule: 'Air cools by 6.5°C for every 1,000 m rise in elevation. Distinguish dry NE Harmattan (Nov–Feb) from moist SW Monsoon (Apr–Oct), and match igneous, sedimentary, and metamorphic rocks.',
    formulaOrPattern: 'T_summit = T_sea − (Altitude_m ÷ 1,000) × 6.5°C',
    commonTraps: ['Adding instead of subtracting the altitude temperature drop.', 'Confusing Isobars (pressure) with Isotherms (temperature) or Isohyets (rainfall).'],
    workedExample: 'Sea level 30°C to 2,000 m peak: drop = 2 × 6.5 = 13°C → Summit = 17°C.',
  },
  geo_human_nigeria_population: {
    skillId: 'geo_human_nigeria_population',
    examWeightPct: 84,
    examFrequencyLabel: 'High-Frequency WAEC & JAMB',
    coreRule: 'Population Density = Total Population ÷ Land Area (persons/km²). Anchor Nigeria’s mineral and hydrological map: Lokoja (Niger–Benue confluence), Kainji (HEP), Jos (Tin), Enugu (Coal), Itakpe (Iron ore).',
    formulaOrPattern: 'Population Density = Total Population ÷ Area (km²)',
    commonTraps: ['Dropping a zero when dividing large census populations.', 'Confusing Guinea Savanna (largest belt) with coastal Mangrove Swamp.'],
    workedExample: '240,000 people across 400 km² → 240,000 ÷ 400 = 600 persons/km².',
  },
  irs_quran_revelation_tafsir: {
    skillId: 'irs_quran_revelation_tafsir',
    examWeightPct: 90,
    examFrequencyLabel: 'Guaranteed WAEC & JAMB Core',
    coreRule: 'The Glorious Qur’an (114 Surahs) began in Cave Hira via Angel Jibril (AS). Abu Bakr (RA) compiled the first single Mushaf after Yamamah; Uthman (RA) standardised copies across provinces.',
    formulaOrPattern: 'Makkan Surahs = Tawhid & Hereafter · Madinan Surahs = Community Law & Shari’ah',
    commonTraps: ['Swapping Abu Bakr’s initial compilation with Uthman’s standardisation.', 'Forgetting that Suratut-Tawbah (Ch. 9) opens without Basmalah.'],
    workedExample: 'Suratul-Asr (103) states four keys to success: Faith, righteous deeds, enjoining truth, and patience.',
  },
  irs_hadith_fiqh_ibadah: {
    skillId: 'irs_hadith_fiqh_ibadah',
    examWeightPct: 89,
    examFrequencyLabel: 'Guaranteed WAEC & JAMB Core',
    coreRule: 'Distinguish Isnad (chain of narrators) from Matn (text). Cash savings above Nisab held for 1 lunar year (Hawl) carry 2.5% (1/40) Zakat distributed among 8 Asnaf (Qur’an 9:60).',
    formulaOrPattern: 'Cash Zakat = Savings × 2.5% = Savings ÷ 40',
    commonTraps: ['Computing 25% instead of 2.5% for Zakat.', 'Confusing the 5 Pillars of Islam with the 6 Articles of Iman.'],
    workedExample: '₦1,200,000 eligible savings ÷ 40 = ₦30,000 Zakat due.',
  },
  irs_sirah_islamic_history: {
    skillId: 'irs_sirah_islamic_history',
    examWeightPct: 85,
    examFrequencyLabel: 'High-Frequency WAEC & JAMB',
    coreRule: 'Anchor key dates (570 Birth · 610 Wahy · 622 Hijrah · 624 Badr · 630 Fath Makkah · 632 Farewell), the Caliphate order (Abu Bakr, Umar, Uthman, Ali), and Nigerian Islamic centres (Kanem-Bornu & Sokoto Caliphate).',
    formulaOrPattern: '570 CE → 610 CE → 622 CE (1 AH) → 632 CE (10 AH)',
    commonTraps: ['Confusing Badr (victory) with Uhud (archers left post).', 'Mixing up Kanem-Bornu (11th c. Mai Umme Jilmi) with Sokoto Caliphate (1804 Shaykh Uthman dan Fodio).'],
    workedExample: 'Treaty of Hudaybiyyah (6 AH) enabled peaceful Da’wah that tripled Muslim numbers before 8 AH.',
  },
  comp_number_systems_logic: {
    skillId: 'comp_number_systems_logic',
    examWeightPct: 93,
    examFrequencyLabel: 'Guaranteed WAEC & JAMB Core',
    coreRule: 'Convert decimal to binary by dividing by 2 and reading remainders BOTTOM-TO-TOP; map hex 10–15 to A–F; trace cascaded logic gates one stage at a time.',
    formulaOrPattern: 'AND (all 1s) · OR (any 1) · XOR (inputs differ) · NAND/NOR = inverted outputs',
    commonTraps: ['Reading binary remainders top-to-bottom.', 'Confusing XOR (1 XOR 1 = 0) with standard OR (1 OR 1 = 1).'],
    workedExample: '42₁₀ = 32 + 8 + 2 = 101010₂; in hex 42 = 2×16 + 10 = 2A₁₆.',
  },
  comp_database_sql_networking: {
    skillId: 'comp_database_sql_networking',
    examWeightPct: 88,
    examFrequencyLabel: 'High-Frequency WAEC & JAMB',
    coreRule: 'Convert Megabytes (MB) to Megabits (Mb) by multiplying by 8 before dividing by Mbps speed. Primary Key is unique & non-null; SQL follows SELECT → FROM → WHERE → ORDER BY.',
    formulaOrPattern: 'Download Time (s) = (File_MB × 8) ÷ Speed_Mbps',
    commonTraps: ['Dividing MB directly by Mbps (forgetting 1 Byte = 8 bits).', 'Confusing Layer 2 Switch (MAC) with Layer 3 Router (IP).'],
    workedExample: '50 MB at 20 Mbps = (50 × 8) ÷ 20 = 400 ÷ 20 = 20 seconds.',
  },
  comp_hardware_security_algorithms: {
    skillId: 'comp_hardware_security_algorithms',
    examWeightPct: 85,
    examFrequencyLabel: 'High-Frequency WAEC & JAMB',
    coreRule: 'Trace FOR loops using a step-by-step trace table (inclusive bounds). Match CPU cycle (Fetch → Decode → Execute), ALU vs CU, RAM (volatile) vs ROM, and Diamond = Decision in flowcharts.',
    formulaOrPattern: 'CPU Cycle: Fetch → Decode → Execute · Excel: =AVERAGE(B2:B10)',
    commonTraps: ['Stopping a FOR 1 TO 4 loop at 3 (off-by-one).', 'Confusing Compiler (whole file at once) with Interpreter (line-by-line).'],
    workedExample: 'FOR i=1 TO 4 adding i×2 gives 2 + 4 + 6 + 8 = 20.',
  },
};

export interface WordLabItem {
  id: string;
  mode:
    | 'oral_stress'
    | 'phonetics_rhyme'
    | 'emphatic_stress'
    | 'nearest_opposite'
    | 'idioms'
    | 'listen_spell';
  prompt: string;
  targetWord?: string;
  spokenSentence?: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  examTip: string;
}

export const WORDLAB_ITEMS: WordLabItem[] = [
  // Oral English Stress
  {
    id: 'wl_stress_1',
    mode: 'oral_stress',
    prompt: 'Choose the word with the primary stress correctly capitalised for: economics',
    options: ['E-co-no-mics', 'e-CO-no-mics', 'e-co-NOM-ics', 'e-co-no-MICS'],
    correctAnswer: 'e-co-NOM-ics',
    explanation: 'Words ending in "-ics" take primary stress on the syllable immediately before "-ics".',
    examTip: 'Rule: -ic / -ics → stress the penultimate (second-to-last) syllable.',
  },
  {
    id: 'wl_stress_2',
    mode: 'oral_stress',
    prompt: 'Choose the correct primary stress pattern for: democracy',
    options: ['DE-mo-cra-cy', 'de-MOC-ra-cy', 'de-mo-CRA-cy', 'de-mo-cra-CY'],
    correctAnswer: 'de-MOC-ra-cy',
    explanation: 'Words ending in "-cy", "-ty", "-phy", or "-gy" place stress on the third syllable from the end.',
    examTip: 'Count back 3 syllables from the end: de-MOC-ra-cy, pho-TOG-ra-phy, bi-OL-o-gy.',
  },
  {
    id: 'wl_stress_3',
    mode: 'oral_stress',
    prompt: 'Choose the correct primary stress pattern for: examination',
    options: ['EX-a-mi-na-tion', 'ex-A-mi-na-tion', 'ex-a-mi-NA-tion', 'ex-a-mi-na-TION'],
    correctAnswer: 'ex-a-mi-NA-tion',
    explanation: 'Words ending in "-tion" or "-sion" ALWAYS take primary stress on the syllable right before "-tion".',
    examTip: 'edu-CA-tion, in-for-MA-tion, ex-a-mi-NA-tion.',
  },
  {
    id: 'wl_stress_4',
    mode: 'oral_stress',
    prompt: 'Choose the correct primary stress pattern for: photographic',
    options: ['PHO-to-gra-phic', 'pho-TO-gra-phic', 'pho-to-GRAPH-ic', 'pho-to-gra-PHIC'],
    correctAnswer: 'pho-to-GRAPH-ic',
    explanation: 'Adding "-ic" shifts stress onto the syllable directly before "-ic": pho-to-GRAPH-ic.',
    examTip: 'Compare PHO-to-graph (noun) → pho-TOG-ra-phy (-phy) → pho-to-GRAPH-ic (-ic).',
  },
  {
    id: 'wl_stress_5',
    mode: 'oral_stress',
    prompt: 'Choose the correct primary stress pattern for: university',
    options: ['U-ni-ver-si-ty', 'u-NI-ver-si-ty', 'u-ni-VER-si-ty', 'u-ni-ver-SI-ty'],
    correctAnswer: 'u-ni-VER-si-ty',
    explanation: 'The "-ity" suffix pulls primary stress to the syllable immediately before "-ity" (3rd from end).',
    examTip: 'ac-TIV-i-ty, u-ni-VER-si-ty, re-spon-si-BIL-i-ty.',
  },

  // Nearest / Opposite in Meaning
  {
    id: 'wl_lex_1',
    mode: 'nearest_opposite',
    prompt: 'Choose the option NEAREST in meaning to "ubiquitous" in: "Mobile POS kiosks have become ubiquitous across Lagos."',
    options: ['Expensive', 'Found everywhere', 'Outdated', 'Strictly regulated'],
    correctAnswer: 'Found everywhere',
    explanation: '"Ubiquitous" means present, appearing, or found everywhere at once.',
    examTip: 'Think of POS stands on every Nigerian street corner — everywhere = ubiquitous.',
  },
  {
    id: 'wl_lex_2',
    mode: 'nearest_opposite',
    prompt: 'Choose the option MOST NEARLY OPPOSITE in meaning to "taciturn" in: "Unlike his taciturn brother, Emeka spoke freely."',
    options: ['Talkative', 'Cautious', 'Forgetful', 'Generous'],
    correctAnswer: 'Talkative',
    explanation: '"Taciturn" means reserved or saying very little; its antonym is talkative / loquacious.',
    examTip: 'Notice the contrast clue "Unlike his… Emeka spoke freely" right inside the sentence!',
  },
  {
    id: 'wl_lex_3',
    mode: 'nearest_opposite',
    prompt: 'Choose the option NEAREST in meaning to "ephemeral" in: "Fame from viral clips is often ephemeral."',
    options: ['Short-lived', 'Dangerous', 'Profitable', 'Unforgettable'],
    correctAnswer: 'Short-lived',
    explanation: '"Ephemeral" means lasting for a very short time.',
    examTip: 'Contrast with "perennial" or "enduring" (long-lasting).',
  },
  {
    id: 'wl_lex_4',
    mode: 'nearest_opposite',
    prompt: 'Choose the option MOST NEARLY OPPOSITE in meaning to "magnanimous" in: "The captain was magnanimous in victory."',
    options: ['Petty and vindictive', 'Proud and loud', 'Quiet and tired', 'Quick and decisive'],
    correctAnswer: 'Petty and vindictive',
    explanation: '"Magnanimous" means generous and forgiving toward a rival; the opposite is petty or vindictive.',
    examTip: 'Latin root "magnus" = great/big-hearted.',
  },
  {
    id: 'wl_lex_5',
    mode: 'nearest_opposite',
    prompt: 'Choose the option NEAREST in meaning to "obdurate" in: "Despite pleas from elders, the landlord remained obdurate."',
    options: ['Stubbornly unyielding', 'Deeply sympathetic', 'Confused', 'Absent-minded'],
    correctAnswer: 'Stubbornly unyielding',
    explanation: '"Obdurate" means stubbornly refusing to change one’s opinion or course of action.',
    examTip: 'Spotting cue: "Despite pleas…" signals refusal to soften.',
  },

  // Idioms
  {
    id: 'wl_idiom_1',
    mode: 'idioms',
    prompt: 'What does "keep someone at arm’s length" mean in JAMB Use of English?',
    options: [
      'Avoid becoming too close or friendly with them',
      'Measure their height accurately',
      'Support them financially from abroad',
      'Argue loudly with them in public',
    ],
    correctAnswer: 'Avoid becoming too close or friendly with them',
    explanation: 'Keeping someone at arm’s length means maintaining deliberate emotional or social distance.',
    examTip: 'Never pick the literal body-part option in JAMB idiom questions.',
  },
  {
    id: 'wl_idiom_2',
    mode: 'idioms',
    prompt: 'If a student "burns the midnight oil" before WASSCE, they:',
    options: [
      'Study or work late into the night',
      'Waste fuel in the generator',
      'Wake up very late for class',
      'Forget to submit their assignment',
    ],
    correctAnswer: 'Study or work late into the night',
    explanation: '"Burn the midnight oil" is a classic idiom for studying or working late into the night.',
    examTip: 'Dates back to oil lamps used for night reading.',
  },
  {
    id: 'wl_idiom_3',
    mode: 'idioms',
    prompt: '"To throw in the towel" means to:',
    options: ['Admit defeat and give up', 'Clean up after sports', 'Celebrate a surprise win', 'Start a new quarrel'],
    correctAnswer: 'Admit defeat and give up',
    explanation: 'From boxing, throwing a towel into the ring signals surrender or giving up.',
    examTip: 'Always look for the figurative meaning (surrender / quit).',
  },
  {
    id: 'wl_idiom_4',
    mode: 'idioms',
    prompt: '"To leave no stone unturned" means to:',
    options: [
      'Make every possible effort to achieve a goal',
      'Destroy everything in anger',
      'Build a house carefully',
      'Postpone a difficult decision',
    ],
    correctAnswer: 'Make every possible effort to achieve a goal',
    explanation: 'It means searching or trying every possible route to succeed.',
    examTip: 'Common in WAEC comprehension and JAMB lexis items.',
  },

  // Listen & Spell (Web Speech API dictation)
  {
    id: 'wl_spell_1',
    mode: 'listen_spell',
    prompt: 'Listen to the word and type its exact WAEC/JAMB spelling.',
    targetWord: 'accommodate',
    spokenSentence: 'Accommodate. The new hostel can accommodate two hundred students. Accommodate.',
    correctAnswer: 'accommodate',
    explanation: 'Accommodate has TWO Cs and TWO Ms: a-c-c-o-m-m-o-d-a-t-e.',
    examTip: 'Memory hook: Accommodate is big enough to hold TWO Cs and TWO Ms.',
  },
  {
    id: 'wl_spell_2',
    mode: 'listen_spell',
    prompt: 'Listen to the word and type its exact spelling.',
    targetWord: 'bureaucracy',
    spokenSentence: 'Bureaucracy. Excessive bureaucracy delayed the scholarship disbursement. Bureaucracy.',
    correctAnswer: 'bureaucracy',
    explanation: 'Spelled b-u-r-e-a-u-c-r-a-c-y (starts with "bureau" + "cracy").',
    examTip: 'Break it into bureau + cracy so you never drop the "e-a-u".',
  },
  {
    id: 'wl_spell_3',
    mode: 'listen_spell',
    prompt: 'Listen to the word and type its exact spelling.',
    targetWord: 'embarrassment',
    spokenSentence: 'Embarrassment. Checking your units prevents exam embarrassment. Embarrassment.',
    correctAnswer: 'embarrassment',
    explanation: 'Embarrassment has DOUBLE R and DOUBLE S: e-m-b-a-r-r-a-s-s-m-e-n-t.',
    examTip: 'Memory hook: Two Red cheeks (RR) and Two Shy smiles (SS).',
  },
  {
    id: 'wl_spell_4',
    mode: 'listen_spell',
    prompt: 'Listen to the word and type its exact spelling.',
    targetWord: 'questionnaire',
    spokenSentence: 'Questionnaire. Every participant filled out the survey questionnaire. Questionnaire.',
    correctAnswer: 'questionnaire',
    explanation: 'Questionnaire has DOUBLE N: q-u-e-s-t-i-o-n-n-a-i-r-e.',
    examTip: 'Think: question + naire (so N appears twice in the middle).',
  },

  // WAEC Paper 3 Test of Orals: Phonetic Vowel/Consonant Sounds, Rhymes & Silent Letters
  {
    id: 'wl_phon_1',
    mode: 'phonetics_rhyme',
    prompt: 'Choose the word that has the SAME vowel sound as the underlined letters in: flOOd (/ʌ/)',
    targetWord: 'flood',
    spokenSentence: 'Flood. Compare the vowel sound in flood with food, blood, good, and mood.',
    options: ['food', 'blood', 'good', 'mood'],
    correctAnswer: 'blood',
    explanation: 'Both "flood" (/flʌd/) and "blood" (/blʌd/) contain the short central vowel /ʌ/ (as in "cup"), NOT the long /uː/ of "food" and "mood".',
    examTip: 'WAEC classic pair: ONLY "blood" and "flood" pronounce "oo" as /ʌ/.',
  },
  {
    id: 'wl_phon_2',
    mode: 'phonetics_rhyme',
    prompt: 'Choose the word that has the SAME consonant sound as the underlined letters in: maCHine (/ʃ/)',
    targetWord: 'machine',
    spokenSentence: 'Machine. Match the consonant sound in machine.',
    options: ['church', 'champagne', 'chemist', 'stomach'],
    correctAnswer: 'champagne',
    explanation: '"Machine" and "champagne" are French loanwords where "ch" is pronounced /ʃ/ (like "sh"). "Church" is /tʃ/, while "chemist" and "stomach" use /k/.',
    examTip: 'French "ch" words in WAEC: chef, chalet, machine, champagne, moustache → all /ʃ/.',
  },
  {
    id: 'wl_phon_3',
    mode: 'phonetics_rhyme',
    prompt: 'Choose the word that RHYMES with: quay',
    targetWord: 'quay',
    spokenSentence: 'Quay. Which word rhymes with quay?',
    options: ['day', 'key', 'guy', 'buy'],
    correctAnswer: 'key',
    explanation: '"Quay" (a harbour landing stage) is pronounced /kiː/, an exact homophone and rhyme with "key" (/kiː/).',
    examTip: 'Never judge WAEC rhymes by spelling alone—say the Standard RP sound: quay = key, corps = core, plait = flat.',
  },
  {
    id: 'wl_phon_4',
    mode: 'phonetics_rhyme',
    prompt: 'Choose the word with the SAME consonant sound as "th" in: THink (/θ/)',
    targetWord: 'think',
    spokenSentence: 'Think. Match the voiceless th sound in think.',
    options: ['them', 'breathe', 'author', 'father'],
    correctAnswer: 'author',
    explanation: '"Think" (/θɪŋk/) and "author" (/ˈɔːθə/) use the VOICELESS dental fricative /θ/. "Them", "breathe", and "father" use voiced /ð/.',
    examTip: 'Touch your throat: /θ/ (thin, think, author, bath) has NO vibration; /ð/ (them, father, breathe) vibrates.',
  },
  {
    id: 'wl_phon_5',
    mode: 'phonetics_rhyme',
    prompt: 'Choose the word that contains a SILENT "b" (not pronounced):',
    targetWord: 'plumber',
    spokenSentence: 'Compare timber, plumber, lumber, and number.',
    options: ['timber', 'plumber', 'lumber', 'number'],
    correctAnswer: 'plumber',
    explanation: 'In "plumber" (/ˈplʌmə/), the "b" after "m" is completely silent—just like thumb, comb, bomb, tomb, and debt.',
    examTip: 'Rule: Root words ending in -mb (plumb → plumber, climb → climber) keep the "b" silent.',
  },
  {
    id: 'wl_phon_6',
    mode: 'phonetics_rhyme',
    prompt: 'Choose the word that has the SAME vowel sound as the underlined letters in: cOlonel (/ɜː/)',
    targetWord: 'colonel',
    spokenSentence: 'Colonel. Match the stressed vowel sound in colonel.',
    options: ['colony', 'journey', 'hollow', 'collar'],
    correctAnswer: 'journey',
    explanation: '"Colonel" is pronounced /ˈkɜːnəl/ (identical to "kernel"), sharing the long central vowel /ɜː/ with "journey" (/ˈdʒɜːni/).',
    examTip: 'High-frequency WAEC /ɜː/ traps: colonel, journey, courtesy, scourge, work, world.',
  },
  {
    id: 'wl_phon_7',
    mode: 'phonetics_rhyme',
    prompt: 'Choose the word that RHYMES with: bough',
    targetWord: 'bough',
    spokenSentence: 'Bough. Which word rhymes with bough?',
    options: ['cough', 'rough', 'cow', 'dough'],
    correctAnswer: 'cow',
    explanation: '"Bough" (a tree branch) is pronounced /baʊ/, rhyming with "cow" (/kaʊ/). "Cough" ends in /ɒf/, "rough" in /ʌf/, and "dough" in /əʊ/.',
    examTip: 'Memorise the -ough family: bough (/aʊ/), dough (/əʊ/), through (/uː/), tough (/ʌf/), cough (/ɒf/).',
  },
  {
    id: 'wl_phon_8',
    mode: 'phonetics_rhyme',
    prompt: 'Choose the word that has the SAME consonant sound as the underlined letter in: meaSure (/ʒ/)',
    targetWord: 'measure',
    spokenSentence: 'Measure. Match the voiced consonant sound in the middle of measure.',
    options: ['mission', 'garage', 'sugar', 'pressure'],
    correctAnswer: 'garage',
    explanation: '"Measure" (/ˈmeʒə/) and "garage" (/ˈɡærɑːʒ/) both contain the voiced palato-alveolar fricative /ʒ/ (like vision, beige, treasure).',
    examTip: '/ʒ/ appears in -sure (measure, treasure), -sion after a vowel (vision, decision), and French words (garage, beige, genre).',
  },

  // JAMB & WAEC Emphatic Stress
  {
    id: 'wl_emph_1',
    mode: 'emphatic_stress',
    prompt: 'ADE bought a new laptop yesterday. Which question does this statement answer?',
    spokenSentence: 'ADE bought a new laptop yesterday.',
    options: [
      'Did Tunde buy a new laptop yesterday?',
      'Did Ade sell a new laptop yesterday?',
      'Did Ade buy an old laptop yesterday?',
      'Did Ade buy a new laptop last week?',
    ],
    correctAnswer: 'Did Tunde buy a new laptop yesterday?',
    explanation: 'Emphatic stress on "ADE" corrects the PERSON who bought the laptop—so the matching question must contradict "Ade" ("Tunde") while keeping every other detail identical.',
    examTip: 'Golden Emphatic Stress Rule: The correct question ALWAYS replaces ONLY the capitalised word and keeps all other words unchanged.',
  },
  {
    id: 'wl_emph_2',
    mode: 'emphatic_stress',
    prompt: 'The principal praised the PREFECT for honesty. Which question does this answer?',
    spokenSentence: 'The principal praised the PREFECT for honesty.',
    options: [
      'Did the teacher praise the prefect for honesty?',
      'Did the principal punish the prefect for honesty?',
      'Did the principal praise the captain for honesty?',
      'Did the principal praise the prefect for punctuality?',
    ],
    correctAnswer: 'Did the principal praise the captain for honesty?',
    explanation: 'Because "PREFECT" is stressed, the speaker is contradicting a wrong recipient ("captain"), while principal, praised, and honesty stay the same.',
    examTip: 'Cross out any option that still contains the capitalised word ("prefect")—the right option NEVER repeats it.',
  },
  {
    id: 'wl_emph_3',
    mode: 'emphatic_stress',
    prompt: 'Ngozi travels to Abuja BY TRAIN every December. Which question does this answer?',
    spokenSentence: 'Ngozi travels to Abuja BY TRAIN every December.',
    options: [
      'Does Ngozi travel to Lagos by train every December?',
      'Does Ngozi travel to Abuja by road every December?',
      'Does Ngozi travel to Abuja by train every Easter?',
      'Does Chidi travel to Abuja by train every December?',
    ],
    correctAnswer: 'Does Ngozi travel to Abuja by road every December?',
    explanation: 'Stress on "BY TRAIN" contrasts the mode of transport ("by road" vs "by train"). All other elements (Ngozi, Abuja, every December) remain untouched.',
    examTip: 'Quick 3-second JAMB scan: locate the 1 option that omits the capitalised phrase and swaps it for an alternative.',
  },
  {
    id: 'wl_emph_4',
    mode: 'emphatic_stress',
    prompt: 'The chemistry teacher CANCELLED the afternoon practical. Which question does this answer?',
    spokenSentence: 'The chemistry teacher CANCELLED the afternoon practical.',
    options: [
      'Did the biology teacher cancel the afternoon practical?',
      'Did the chemistry teacher postpone the afternoon practical?',
      'Did the chemistry teacher cancel the morning practical?',
      'Did the chemistry teacher cancel the afternoon lecture?',
    ],
    correctAnswer: 'Did the chemistry teacher postpone the afternoon practical?',
    explanation: '"CANCELLED" is the capitalised verb, so the question must propose a contrasting verb ("postpone") while keeping chemistry teacher and afternoon practical identical.',
    examTip: 'Watch verb contrasts carefully: cancelled vs postponed, bought vs borrowed, praised vs scolded.',
  },
  {
    id: 'wl_emph_5',
    mode: 'emphatic_stress',
    prompt: 'Our school won THREE gold medals at the relay. Which question does this answer?',
    spokenSentence: 'Our school won THREE gold medals at the relay.',
    options: [
      'Did our school win two gold medals at the relay?',
      'Did our school win three silver medals at the relay?',
      'Did their school win three gold medals at the relay?',
      'Did our school lose three gold medals at the relay?',
    ],
    correctAnswer: 'Did our school win two gold medals at the relay?',
    explanation: 'Stress on "THREE" corrects the quantity ("two" → "THREE"), leaving school, won, gold medals, and relay unchanged.',
    examTip: 'Stressed numbers/adjectives always pair with a different number/adjective in the correct question.',
  },
  {
    id: 'wl_emph_6',
    mode: 'emphatic_stress',
    prompt: 'The committee meets on FRIDAYS to review budgets. Which question does this answer?',
    spokenSentence: 'The committee meets on FRIDAYS to review budgets.',
    options: [
      'Does the board meet on Fridays to review budgets?',
      'Does the committee meet on Mondays to review budgets?',
      'Does the committee meet on Fridays to approve budgets?',
      'Does the committee meet on Fridays to review exams?',
    ],
    correctAnswer: 'Does the committee meet on Mondays to review budgets?',
    explanation: 'Only "Does the committee meet on Mondays to review budgets?" replaces the capitalised day "FRIDAYS" while preserving committee, meets, and review budgets.',
    examTip: 'Eliminate the 3 options containing "Fridays"—only the option with "Mondays" remains!',
  },
];

export interface LiteratureNovel {
  id: string;
  title: string;
  author: string;
  examTag: string;
  syllabusCycle: string;
  coverageNote: string;
  lastVerified: string;
  genre: string;
  overview: string;
  themes: string[];
  characters: Array<{ name: string; role: string }>;
  chapters: Array<{ title: string; summary: string }>;
  audioScript: string;
  checkQuestions: Array<{
    q: string;
    options: string[];
    correct: string;
    why: string;
  }>;
}

export const LITERATURE_NOVELS: LiteratureNovel[] = [
  {
    id: 'lekki_headmaster',
    title: 'The Lekki Headmaster',
    author: 'Kabir Alabi Garba',
    examTag: 'JAMB UTME 2025/2026 Set Novel',
    syllabusCycle: 'JAMB UTME 2025–2026 Active Compulsory Text',
    coverageNote: 'All 12 chapters condensed into 6 paired study blocks + 5 JAMB-style self-check questions',
    lastVerified: '2026-03',
    genre: 'Prose Fiction',
    overview:
      'Follows Mr Bepo Adewale, the dedicated principal of Stardom Schools in Lekki, Lagos, as he navigates the emotional pull of Nigeria’s "Japa" wave (relocating to the UK to join his wife Seri and children) versus his deep moral calling to shape young Nigerians at home.',
    themes: [
      'The "Japa" emigration dilemma and brain drain in Nigerian education',
      'Integrity, empathetic leadership, and moral courage under pressure',
      'Private school governance, parental expectations, and discipline',
      'Family sacrifice across continents versus patriotic duty',
    ],
    characters: [
      { name: 'Mr Bepo Adewale', role: 'Principal of Stardom Schools; deeply principled educator nicknamed "The Lekki Headmaster", torn between London and Lagos.' },
      { name: 'Mrs Ibidun Gloss', role: 'Managing Director of Stardom Schools who values Bepo’s calm leadership and tries to persuade him to stay.' },
      { name: 'Seri Adewale', role: 'Bepo’s wife living in the United Kingdom with their children Nike and Kike, urging him to join the family.' },
      { name: 'Mr Ope Wande', role: 'Vice Principal and loyal colleague who steps up during Stardom’s administrative transition.' },
      { name: 'Mrs Grace Apeh', role: 'Guidance counsellor and close staff confidante who notices Bepo’s quiet emotional burden.' },
      { name: 'Chief & Mrs Solape', role: 'Influential parents whose clashes with school discipline test Stardom’s commitment to fair standards.' },
    ],
    chapters: [
      {
        title: 'Ch. 1–2: Opening Assembly & Unexplained Tears',
        summary:
          'At morning assembly at Stardom Schools, Mr Bepo unexpectedly breaks down in tears without explaining why, sparking intense curiosity among pupils and teachers who know him as a rock of composure.',
      },
      {
        title: 'Ch. 3–4: The Pull of "Japa" & Family in London',
        summary:
          'We discover Bepo’s inner conflict: his wife Seri and children are settled in the UK and plead with him to relocate, contrasting foreign financial stability with his decades of service in Lagos.',
      },
      {
        title: 'Ch. 5–6: Building Stardom Schools’ Culture',
        summary:
          'Flashbacks trace how Bepo and MD Mrs Ibidun Gloss transformed Stardom into an elite yet disciplined school—resolving disputes between students, teachers, and entitled parents with fairness.',
      },
      {
        title: 'Ch. 7–8: Heritage, Badagry & Roots',
        summary:
          'Reflections on Nigerian history, Badagry’s Point of No Return, and cultural pride sharpen Bepo’s question: is emigration freedom, or another painful parting from home and purpose?',
      },
      {
        title: 'Ch. 9–10: Farewell Ceremony & Emotional Send-Off',
        summary:
          'Students, alumni, and teachers celebrate Bepo’s selfless mentorship with tributes and gifts, confronting him with how deeply his presence anchors the entire Stardom community.',
      },
      {
        title: 'Ch. 11–12: Airport Turning Point & Calling',
        summary:
          'At the threshold of departure, Bepo grapples with the true cost of walking away from his vocation, leaving JAMB candidates with a poignant reflection on duty, identity, and nation-building.',
      },
    ],
    audioScript:
      'Summary of The Lekki Headmaster by Kabir Alabi Garba, the compulsory JAMB UTME 2025 and 2026 Use of English novel. Set at Stardom Schools in Lekki, Lagos, the novel centres on Mr Bepo Adewale, a principled and empathetic headmaster. When Bepo breaks down in tears at morning assembly, students and teachers wonder what troubles their steady leader. His secret burden is Nigeria’s Japa dilemma: his wife Seri and children are settled in the United Kingdom urging him to relocate, yet Bepo feels bound to the pupils and school culture he built alongside Managing Director Mrs Ibidun Gloss. Key JAMB themes include brain drain and emigration, integrity in leadership, cultural heritage, and family sacrifice.',
    checkQuestions: [
      {
        q: 'What central dilemma drives Mr Bepo Adewale throughout The Lekki Headmaster?',
        options: [
          'Relocating to the UK to join his family versus staying to mentor students at Stardom Schools',
          'Choosing between contesting a governorship election and starting a bank',
          'Fleeing Lagos to avoid a police investigation',
          'Deciding whether to shut down Stardom Schools permanently',
        ],
        correct: 'Relocating to the UK to join his family versus staying to mentor students at Stardom Schools',
        why: 'The novel captures Nigeria’s "Japa" dilemma through Bepo’s emotional tug-of-war between his UK-based family and his calling at Stardom Schools.',
      },
      {
        q: 'Who serves as the Managing Director of Stardom Schools in The Lekki Headmaster?',
        options: ['Mrs Ibidun Gloss', 'Mrs Seri Adewale', 'Madam Tinubu', 'Mrs Grace Apeh'],
        correct: 'Mrs Ibidun Gloss',
        why: 'Mrs Ibidun Gloss is the Managing Director of Stardom Schools who relies heavily on Bepo’s ethical leadership.',
      },
      {
        q: 'What unusual incident at morning assembly opens the novel and alarms the Stardom community?',
        options: [
          'Mr Bepo suddenly breaks down in tears in front of students and staff',
          'The school generator catches fire during the national anthem',
          'Parents storm the assembly ground demanding fee refunds',
          'Mr Ope Wande announces his sudden resignation',
        ],
        correct: 'Mr Bepo suddenly breaks down in tears in front of students and staff',
        why: 'Bepo’s uncharacteristic tears at assembly establish the mystery of his impending departure right from the opening pages.',
      },
      {
        q: 'Why does the novel reference historical landmarks like Badagry during Bepo’s reflections on relocating?',
        options: [
          'To draw a reflective parallel between historic departures from Africa and modern voluntary brain drain ("Japa")',
          'Because Stardom Schools plans to move its campus to Badagry',
          'To explain where Bepo first met Mrs Ibidun Gloss',
          'Because Seri wants Bepo to buy land near the border',
        ],
        correct: 'To draw a reflective parallel between historic departures from Africa and modern voluntary brain drain ("Japa")',
        why: 'Kabir Alabi Garba uses Badagry’s history to deepen the theme of heritage, exile, and what Nigeria loses when skilled mentors leave.',
      },
      {
        q: 'Where do Bepo’s wife Seri and his children reside during the events of the novel?',
        options: ['United Kingdom', 'Canada', 'South Africa', 'Ghana'],
        correct: 'United Kingdom',
        why: 'Seri and their children live in the United Kingdom and repeatedly urge Bepo to complete his relocation.',
      },
    ],
  },
  {
    id: 'antony_and_cleopatra',
    title: 'Antony and Cleopatra',
    author: 'William Shakespeare',
    examTag: 'WASSCE 2026–2030 Shakespearean Text',
    syllabusCycle: 'WAEC WASSCE 2026–2030 Harmonised Syllabus',
    coverageNote: 'All 5 acts condensed into 3 dramatic arc guides + exam self-check questions',
    lastVerified: '2026-03',
    genre: 'Tragic Drama',
    overview:
      'Shakespeare’s grand political tragedy contrasts the disciplined, duty-bound world of Rome with the sensual, theatrical splendour of Egypt as Mark Antony—one of Rome’s three triumvirs—is torn between imperial power and his consuming love for Queen Cleopatra.',
    themes: [
      'Duty and Roman honour versus passion and Egyptian pleasure',
      'Political rivalry, ambition, and the shift from Republic to Empire',
      'Loyalty, betrayal, and the tragedy of divided identity',
      'Love transcending defeat and mortality',
    ],
    characters: [
      { name: 'Mark Antony', role: 'Famed Roman general and triumvir whose love for Cleopatra weakens his political standing against Octavius Caesar.' },
      { name: 'Cleopatra', role: 'Charismatic, mercurial Queen of Egypt who fiercely guards both her love for Antony and her royal dignity.' },
      { name: 'Octavius Caesar', role: 'Cold, calculating young triumvir who defeats Antony at Actium to become Rome’s sole ruler.' },
      { name: 'Domitius Enobarbus', role: 'Antony’s candid lieutenant who deserts him in despair and dies broken-hearted by guilt.' },
    ],
    chapters: [
      {
        title: 'Acts 1–2: Rome Calls & Political Marriage',
        summary:
          'Antony leaves Cleopatra in Alexandria to heal a rift with Octavius Caesar in Rome, sealing a fragile political alliance by marrying Caesar’s sister, Octavia.',
      },
      {
        title: 'Act 3: Return to Egypt & Disaster at Actium',
        summary:
          'Drawn back to Cleopatra, Antony rashly chooses to fight Caesar at sea at the Battle of Actium. Cleopatra’s ships flee mid-battle and Antony follows her, shattering his military reputation.',
      },
      {
        title: 'Acts 4–5: Enobarbus’s Remorse & The Noble Deaths',
        summary:
          'After final defeat in Alexandria and a false report of Cleopatra’s death, Antony falls on his sword and dies in Cleopatra’s arms. Rather than be paraded as Caesar’s captive in Rome, Cleopatra dies royally by venomous asps.',
      },
    ],
    audioScript:
      'Summary of Antony and Cleopatra by William Shakespeare, the prescribed Shakespearean drama for WASSCE 2026 to 2030. The tragedy pits Roman duty against Egyptian passion. Mark Antony, a celebrated Roman general and triumvir, falls deeply in love with Queen Cleopatra of Egypt, provoking rivalry with the cold, strategic Octavius Caesar. Though Antony briefly marries Caesar’s sister Octavia to keep peace, he returns to Egypt and suffers catastrophic defeat at the naval Battle of Actium. Betrayed by fortune, Antony dies in Cleopatra’s monument, and Cleopatra takes her own life with venomous asps to deny Caesar a Roman triumph.',
    checkQuestions: [
      {
        q: 'Why does Mark Antony marry Octavia in Act 2 of Antony and Cleopatra?',
        options: [
          'As a political pact to mend his strained alliance with Octavius Caesar',
          'Because Cleopatra exiled him from Alexandria',
          'To win command of Pompey’s navy',
          'Because Enobarbus ordered him to leave Egypt',
        ],
        correct: 'As a political pact to mend his strained alliance with Octavius Caesar',
        why: 'Agrippa proposes the marriage strictly as a political glue between Antony and Caesar—a pact Enobarbus predicts cannot outlast Cleopatra’s hold on Antony.',
      },
      {
        q: 'How does Cleopatra prevent Octavius Caesar from parading her in chains through Rome?',
        options: [
          'She dresses in her royal robes and dies by the bite of venomous asps',
          'She flees by ship to Athens with Charmian',
          'She surrenders her crown to Octavia in exchange for exile',
          'She poisons Octavius Caesar’s banquet',
        ],
        correct: 'She dresses in her royal robes and dies by the bite of venomous asps',
        why: 'Cleopatra chooses a queenly death with asps smuggled in a basket of figs so Caesar’s triumph is robbed of its greatest prize.',
      },
    ],
  },
  {
    id: 'so_the_path_does_not_die',
    title: 'So the Path Does Not Die',
    author: 'Pede Hollist',
    examTag: 'WASSCE 2026–2030 African Prose',
    syllabusCycle: 'WAEC WASSCE 2026–2030 Harmonised Syllabus',
    coverageNote: 'Full narrative arc condensed into 3 thematic part summaries + exam self-check questions',
    lastVerified: '2026-03',
    genre: 'African Contemporary Novel',
    overview:
      'Follows Finaba (Fina) Marah from rural Sierra Leone through civil war and migration to the United States, exploring her complex struggle to reconcile African cultural heritage, female initiation traditions, identity, and modern womanhood.',
    themes: [
      'Cultural identity, migration, and diaspora belonging',
      'Tradition versus bodily autonomy and women’s rights',
      'Resilience amid war, displacement, and generational conflict',
      'Keeping ancestral memory ("the path") alive without repeating harm',
    ],
    characters: [
      { name: 'Finaba (Fina) Marah', role: 'Resilient Sierra Leonean protagonist who navigates exile in America while seeking belonging and purpose.' },
      { name: 'Pa / Baramoi', role: 'Fina’s compassionate father who shields her from forced initiation at great family cost.' },
      { name: 'Grandmother (Nabou)', role: 'Custodian of Kuranko tradition who insists on preserving ancestral rites.' },
      { name: 'Cammy (Kemi) & Aman', role: 'Figures in Fina’s adult life who reflect the tensions of love, diaspora identity, and independence.' },
    ],
    chapters: [
      {
        title: 'Part 1: Talaba Village & The Interrupted Rite',
        summary:
          'In rural Sierra Leone, young Fina’s father intervenes to halt her female initiation ceremony, sparking village stigma and setting Fina on a life-long search for where she truly belongs.',
      },
      {
        title: 'Part 2: Freetown, Civil War & Migration to America',
        summary:
          'Fina grows up in Freetown, survives the trauma of Sierra Leone’s civil conflict, and emigrates to the United States, where she confronts racism, immigration hurdles, and emotional isolation.',
      },
      {
        title: 'Part 3: Return, Reconciliation & Redefining the Path',
        summary:
          'Fina ultimately chooses to honour her roots on her own humane terms—dedicating herself to uplifting orphaned and vulnerable girls in Sierra Leone so the cultural path survives through care rather than pain.',
      },
    ],
    audioScript:
      'Summary of So the Path Does Not Die by Pede Hollist, a WASSCE 2026 to 2030 African Prose text. The novel traces Finaba Marah from Talaba village in Sierra Leone to Freetown and the United States. When her father interrupts her traditional female initiation rite, Fina faces social stigma that shapes her lifelong quest for identity. Through civil war, diaspora struggles in America, and personal heartbreak, Fina discovers how to honour her African heritage while rejecting harmful practices—returning to support young girls so her community’s path endures with dignity.',
    checkQuestions: [
      {
        q: 'What childhood event in Talaba village sets Finaba’s lifelong struggle with belonging in motion?',
        options: [
          'Her father intervenes to stop her traditional female initiation ceremony',
          'She wins a scholarship to study medicine in London',
          'She refuses to learn her grandmother’s weaving trade',
          'Her family sells their farm to move to Lagos',
        ],
        correct: 'Her father intervenes to stop her traditional female initiation ceremony',
        why: 'Pa’s intervention protects Fina physically, yet exposes her to community stigma as an uninitiated girl—the central tension of the novel.',
      },
      {
        q: 'What does the title "So the Path Does Not Die" symbolically refer to in Pede Hollist’s novel?',
        options: [
          'Preserving living connection to one’s roots, community, and heritage across generations',
          'Constructing a paved highway between Freetown and Talaba',
          'Escaping Africa permanently so children never look back',
          'Forgetting village proverbs in favour of Western habits',
        ],
        correct: 'Preserving living connection to one’s roots, community, and heritage across generations',
        why: 'Like a village footpath that overgrows if unused, cultural connection must be actively walked—yet Fina redefines it through compassion and empowerment.',
      },
    ],
  },
  {
    id: 'redemption_road',
    title: 'Redemption Road',
    author: 'Elma Shaw',
    examTag: 'WASSCE 2026–2030 African Prose',
    syllabusCycle: 'WAEC WASSCE 2026–2030 Harmonised Syllabus',
    coverageNote: 'Full narrative arc condensed into 3 key plot movements + exam self-check questions',
    lastVerified: '2026-03',
    genre: 'Historical & Post-War Novel',
    overview:
      'Set in post-civil-war Monrovia, Liberia, Redemption Road follows Bendu Lewis, a war survivor running a peace NGO, whose hidden past erupts when she recognises Commander Cobra—the ruthless warlord who destroyed her family—living freely in the city.',
    themes: [
      'Post-war trauma, survivor’s guilt, and psychological healing',
      'Justice, impunity, and accountability after civil conflict',
      'Forgiveness versus vengeance',
      'Rebuilding community through truth and courage',
    ],
    characters: [
      { name: 'Bendu Lewis', role: 'Liberian war survivor and founder of Peace in Practice, haunted by her captivity and the loss of her sister.' },
      { name: 'Moses Varney (Commander Cobra)', role: 'Notorious rebel commander who brutalised civilians during the war and now hides behind political power.' },
      { name: 'Calvin', role: 'Bendu’s compassionate partner who supports her search for truth and justice.' },
      { name: 'Siatta & Terrance', role: 'Family and community voices showing how silence either traps or heals a wounded nation.' },
    ],
    chapters: [
      {
        title: 'Monrovia After the War & Haunted Memories',
        summary:
          'Ten years after Liberia’s civil war, Bendu appears successful running a peace organisation, yet silently carries nightmares of her wartime captivity and the disappearance of her younger sister.',
      },
      {
        title: 'Unmasking Commander Cobra',
        summary:
          'When Bendu spots her former tormentor Commander Cobra operating as a respected public figure named Moses Varney, she faces a dangerous choice: stay silent for safety or expose his crimes.',
      },
      {
        title: 'Truth, Reckoning & Redemption',
        summary:
          'Through painful testimony and solidarity with fellow survivors, Bendu confronts the past publicly—showing that true national redemption requires truth and accountability, not amnesia.',
      },
    ],
    audioScript:
      'Summary of Redemption Road by Elma Shaw, prescribed for WASSCE 2026 to 2030 African Prose. Set in post-war Monrovia, Liberia, the story follows Bendu Lewis, a survivor of the civil war who leads a peace initiative while hiding deep personal trauma. When she recognises Commander Cobra—the warlord responsible for atrocities against her family—living freely as Moses Varney, Bendu must decide between protective silence and courageous truth-telling. Key WAEC themes include post-war trauma, impunity versus justice, forgiveness, and moral courage.',
    checkQuestions: [
      {
        q: 'In which West African country is Elma Shaw’s Redemption Road set?',
        options: ['Liberia (post-civil-war Monrovia)', 'Ghana (post-independence Accra)', 'Nigeria (post-war Enugu)', 'The Gambia (Banjul)'],
        correct: 'Liberia (post-civil-war Monrovia)',
        why: 'The novel explores Liberia’s struggle for justice and healing in the aftermath of its devastating civil wars.',
      },
      {
        q: 'What triggers Bendu Lewis’s urgent moral crisis in the novel?',
        options: [
          'Spotting her wartime tormentor Commander Cobra living freely as a respected man',
          'Losing funding for her school scholarship abroad',
          'A land dispute between her uncles in the village',
          'Her partner Calvin refusing to return to Monrovia',
        ],
        correct: 'Spotting her wartime tormentor Commander Cobra living freely as a respected man',
        why: 'Seeing Moses Varney (Commander Cobra) enjoy impunity forces Bendu to confront trauma and demand accountability.',
      },
    ],
  },
  {
    id: 'once_upon_an_elephant',
    title: 'Once Upon an Elephant',
    author: 'Bosede Ademilua-Afolayan',
    examTag: 'WASSCE 2026–2030 African Drama',
    syllabusCycle: 'WAEC WASSCE 2026–2030 Harmonised Syllabus',
    coverageNote: 'Complete dramatic structure condensed into 3 core movement guides + exam self-check questions',
    lastVerified: '2026-03',
    genre: 'Political & Cultural Allegory Drama',
    overview:
      'Set in a Yoruba kingdom, the play exposes the rot of tyrannical leadership through Ajanaku—a power-hungry chief who manipulates ritual, bribes elders, and exploits innocent maidens in his desperate bid to seize the throne and achieve immortality.',
    themes: [
      'Tyranny, abuse of power, and political corruption',
      'Complicity of silent elders versus courageous youth resistance',
      'Misuse of religion and ritual for selfish ambition',
      'Retribution and the inevitable fall of despots',
    ],
    characters: [
      { name: 'Ajanaku', role: 'Ruthless, power-drunk usurper ("the elephant") who uses dark ritual (Ijedodo) to claim absolute rule.' },
      { name: 'Serubawon', role: 'Cunning medicine man and kingmaker who enables Ajanaku’s rise before seeing its horror.' },
      { name: 'Odekunle', role: 'Principled young hunter who dares to challenge tyranny and expose Ajanaku’s atrocities.' },
      { name: 'Desola & Iya Agba', role: 'Voices of innocent suffering and ancestral moral conscience in the kingdom.' },
    ],
    chapters: [
      {
        title: 'The Usurpation & Ritual Manipulation',
        summary:
          'Following the king’s death, Ajanaku connives with Serubawon to bypass royal tradition and perform the forbidden Ijedodo ritual, sacrificing young virgins to consolidate fearsome authority.',
      },
      {
        title: 'Reign of Terror & Complicit Silence',
        summary:
          'Once enthroned, Ajanaku tramples citizens’ rights while cowardly chiefs flatter him—illustrating how tyranny thrives whenever leaders choose self-interest over truth.',
      },
      {
        title: 'Rebellion & The Elephant’s Fall',
        summary:
          'Led by Odekunle and emboldened townspeople, the community confronts Ajanaku’s blood-soaked myth. Stripped of fear, the tyrant collapses, proving no dictator stands above the people forever.',
      },
    ],
    audioScript:
      'Summary of Once Upon an Elephant by Bosede Ademilua-Afolayan, a WASSCE 2026 to 2030 African Drama text. The play is a biting political allegory about tyranny and corruption in leadership. Ajanaku, whose name means elephant, conspires with the ritualist Serubawon to usurp the throne and perform dark sacrifices to gain immortality and absolute power. As citizens suffer under fear and sycophantic elders stay silent, courageous hunter Odekunle sparks collective resistance that topples the tyrant. Key WAEC themes include abuse of power, corruption, complicity, and civic courage.',
    checkQuestions: [
      {
        q: 'What political warning is symbolised by Ajanaku ("the elephant") in Bosede Ademilua-Afolayan’s play?',
        options: [
          'How unchecked ambition, ritual manipulation, and sycophancy breed destructive tyranny',
          'Why traditional kingdoms should abolish hunting guilds',
          'That military strength guarantees peaceful succession',
          'Why young people should never question village elders',
        ],
        correct: 'How unchecked ambition, ritual manipulation, and sycophancy breed destructive tyranny',
        why: 'Ajanaku’s reign mirrors modern African political dictatorship sustained by fear, propaganda, and corrupt enablers.',
      },
      {
        q: 'Which character represents courageous youth resistance against Ajanaku’s tyranny?',
        options: ['Odekunle', 'Serubawon', 'Baroka', 'Lakunle'],
        correct: 'Odekunle',
        why: 'Odekunle refuses to bow to fear and galvanises the community to expose Ajanaku’s crimes.',
      },
    ],
  },
  {
    id: 'marriage_of_anansewa',
    title: 'The Marriage of Anansewa',
    author: 'Efua T. Sutherland',
    examTag: 'WASSCE 2026–2030 African Drama',
    syllabusCycle: 'WAEC WASSCE 2026–2030 Harmonised Syllabus',
    coverageNote: 'All 4 acts condensed into 3 structured act summaries + exam self-check questions',
    lastVerified: '2026-03',
    genre: 'African Storytelling Comedy (Anansegoro)',
    overview:
      'Drawing from Ghanaian Ananse folklore, impoverished trickster George Kweku Ananse auctions photographs of his educated daughter Anansewa to four wealthy chiefs at once—spinning an outrageous comedy of greed, wits, and genuine love.',
    themes: [
      'Greed, cunning, and materialism in marriage negotiations',
      'Traditional storytelling performance (Anansegoro) and audience participation',
      'True love versus financial opportunism',
      'Social satire on status and wealth',
    ],
    characters: [
      { name: 'George Kweku Ananse', role: 'Clever, cash-strapped father who schemes to extract lavish gifts from four rich chiefs simultaneously.' },
      { name: 'Anansewa', role: 'Ananse’s intelligent, secretarial-school daughter caught in her father’s matchmaking web.' },
      { name: 'Chief-Who-Is-Chief', role: 'Noble suitor who proves his love is genuine even when Anansewa supposedly "dies".' },
      { name: 'Storyteller & Property Man', role: 'Meta-theatrical guides who narrate, sing Mboguo interludes, and bridge stage and audience.' },
    ],
    chapters: [
      {
        title: 'Acts 1–2: Photographs & Four Wealthy Suitors',
        summary:
          'Broke and desperate to upgrade his lifestyle, Ananse sends flattering photos of Anansewa to four powerful chiefs—Chief of Sapa, Chief of Akate, Chief of Mines, and Chief-Who-Is-Chief—collecting money and gifts from all four.',
      },
      {
        title: 'Act 3: The Crisis — All Chiefs Arrive to Marry Her',
        summary:
          'Ananse’s scheme implodes when multiple chiefs announce they are coming on the same day to perform the head-drink marriage rite. Cornered, Ananse persuades Anansewa to fake her own death.',
      },
      {
        title: 'Act 4: The Fake Funeral & True Love Revealed',
        summary:
          'Three chiefs send excuses or back away once they hear Anansewa is "dead", exposing shallow motives. Only Chief-Who-Is-Chief sends royal funeral tributes and vows to honour her as his wife—prompting Ananse to "revive" her for a joyful match.',
      },
    ],
    audioScript:
      'Summary of The Marriage of Anansewa by Efua Sutherland, a WASSCE 2026 to 2030 African Drama text built in the Ghanaian Anansegoro storytelling style. Cash-strapped trickster George Kweku Ananse sends his daughter Anansewa’s photographs to four wealthy chiefs, collecting gifts from every suitor until they all plan to arrive for her marriage rite. Trapped, Ananse stages Anansewa’s fake death. While three suitors withdraw, Chief-Who-Is-Chief proves genuine devotion, winning Anansewa’s hand when she miraculously wakes up.',
    checkQuestions: [
      {
        q: 'How does George Kweku Ananse escape when multiple wealthy chiefs plan to perform Anansewa’s marriage rite at once?',
        options: [
          'He stages Anansewa’s fake death to test which chief truly loves her',
          'He refunds all the gifts and sends Anansewa abroad',
          'He asks the Storyteller to arrest the three rival chiefs',
          'He marries Anansewa off secretly to the Property Man',
        ],
        correct: 'He stages Anansewa’s fake death to test which chief truly loves her',
        why: 'The staged death exposes the selfish suitors and reveals Chief-Who-Is-Chief’s genuine devotion.',
      },
      {
        q: 'What traditional Ghanaian dramatic form does Efua Sutherland pioneer in The Marriage of Anansewa?',
        options: ['Anansegoro (Ananse storytelling theatre with Mboguo musical interludes)', 'Greek chorus tragedy', 'Elizabethan blank-verse history', 'Silent mime theatre'],
        correct: 'Anansegoro (Ananse storytelling theatre with Mboguo musical interludes)',
        why: 'Sutherland adapts Akan oral spider-trickster storytelling onto the modern stage using a Storyteller, Property Man, and Mboguo songs.',
      },
    ],
  },
  {
    id: 'to_kill_a_mockingbird',
    title: 'To Kill a Mockingbird',
    author: 'Harper Lee',
    examTag: 'WASSCE 2026–2030 Non-African Prose',
    syllabusCycle: 'WAEC WASSCE 2026–2030 Harmonised Syllabus',
    coverageNote: 'Both parts (Chapters 1–31) condensed into 3 major plot arc guides + exam self-check questions',
    lastVerified: '2026-03',
    genre: 'Coming-of-Age Classic Novel',
    overview:
      'Narrated by young Scout Finch in 1930s Depression-era Maycomb, Alabama, the novel follows her father, lawyer Atticus Finch, as he courageously defends Tom Robinson, a Black man falsely accused of assault, teaching his children empathy and moral courage.',
    themes: [
      'Racial injustice and prejudice in the legal system',
      'Moral courage versus social conformity',
      'Loss of childhood innocence and growing empathy',
      'Protecting the innocent ("mockingbirds") who do no harm',
    ],
    characters: [
      { name: 'Scout (Jean Louise) Finch', role: 'Tomboyish, observant young narrator whose view of Maycomb matures through the trial.' },
      { name: 'Atticus Finch', role: 'Principled lawyer and widower who teaches his children to stand in another person’s shoes.' },
      { name: 'Tom Robinson', role: 'Kind, hardworking Black man wrongly convicted by an all-white jury despite clear proof of innocence.' },
      { name: 'Arthur "Boo" Radley', role: 'Reclusive neighbour feared by children’s rumours who quietly saves Scout and Jem’s lives.' },
    ],
    chapters: [
      {
        title: 'Part 1: Childhood in Maycomb & Boo Radley',
        summary:
          'Scout, her brother Jem, and friend Dill obsess over their mysterious neighbour Boo Radley, while Atticus instils quiet fairness and warns them it is a sin to kill a mockingbird.',
      },
      {
        title: 'Part 2: The Trial of Tom Robinson',
        summary:
          'Despite hostile townspeople, Atticus dismantles Bob Ewell’s false testimony in court, proving Tom Robinson’s crippled left arm could not have committed the crime—yet racial prejudice still secures a guilty verdict.',
      },
      {
        title: 'Part 3: Bob Ewell’s Attack & Boo Radley’s Rescue',
        summary:
          'Humiliated by Atticus, Bob Ewell attacks Scout and Jem on Halloween night. Boo Radley emerges from isolation to rescue them, finally teaching Scout that real neighbours are judged by kindness, not gossip.',
      },
    ],
    audioScript:
      'Summary of To Kill a Mockingbird by Harper Lee, a WASSCE 2026 to 2030 Non-African Prose text. Narrated by young Scout Finch in 1930s Alabama, the novel follows her father Atticus Finch defending Tom Robinson, an innocent Black man falsely accused by Mayella and Bob Ewell. Although Atticus proves Tom’s innocence, racial prejudice leads to conviction and Tom’s tragic death. Later, when vengeful Bob Ewell attacks Scout and Jem, their misunderstood neighbour Boo Radley saves them—illustrating the novel’s central symbol that harming innocent mockingbirds is a grave sin.',
    checkQuestions: [
      {
        q: 'In To Kill a Mockingbird, which two characters are the clearest human symbols of the "mockingbird"?',
        options: ['Tom Robinson and Boo Radley', 'Bob Ewell and Mr Cunningham', 'Aunt Alexandra and Dill', 'Sheriff Heck Tate and Judge Taylor'],
        correct: 'Tom Robinson and Boo Radley',
        why: 'Both Tom Robinson and Boo Radley cause zero harm to others yet are wounded by prejudice, cruelty, and gossip.',
      },
      {
        q: 'What physical evidence during the trial proves Tom Robinson could not have struck Mayella Ewell on the right side of her face?',
        options: [
          'Tom’s left arm was crippled and useless from a childhood cotton-gin accident',
          'Tom was working in another state on the evening in question',
          'Mayella admitted in court that she fell off the porch',
          'Bob Ewell was right-handed and left a signed note',
        ],
        correct: 'Tom’s left arm was crippled and useless from a childhood cotton-gin accident',
        why: 'Atticus demonstrates that the attacker was left-handed (like Bob Ewell), whereas Tom’s left arm is completely withered.',
      },
    ],
  },
  {
    id: 'an_inspector_calls',
    title: 'An Inspector Calls',
    author: 'J.B. Priestley',
    examTag: 'WASSCE 2026–2030 Non-African Drama',
    syllabusCycle: 'WAEC WASSCE 2026–2030 Harmonised Syllabus',
    coverageNote: 'All 3 acts summarised individually (Act 1, Act 2, Act 3) + exam self-check questions',
    lastVerified: '2026-03',
    genre: 'Social Morality & Mystery Play',
    overview:
      'Set in 1912 on the night wealthy industrialist Arthur Birling celebrates his daughter’s engagement, a mysterious Inspector Goole arrives to investigate the suicide of working-class girl Eva Smith—exposing how every single family member helped destroy her.',
    themes: [
      'Collective social responsibility versus selfish individualism',
      'Class inequality and exploitation of workers',
      'Generational divide (younger Birlings accept guilt; older Birlings deny it)',
      'Dramatic irony and moral conscience',
    ],
    characters: [
      { name: 'Inspector Goole', role: 'Authoritative, enigmatic moral voice who dismantles the Birling family’s complacency one by one.' },
      { name: 'Arthur & Sybil Birling', role: 'Wealthy, pompous parents who refuse responsibility even after their cruelty to Eva Smith is exposed.' },
      { name: 'Sheila & Eric Birling', role: 'The younger generation who feel genuine remorse and resolve to change their behaviour.' },
      { name: 'Gerald Croft', role: 'Sheila’s aristocratic fiancé who had a secret affair with Eva (as Daisy Renton) and later questions if the Inspector was real.' },
    ],
    chapters: [
      {
        title: 'Act 1: The Celebration Interrupted',
        summary:
          'Arthur Birling boasts that the Titanic is "unsinkable" and war is impossible (dramatic irony). Inspector Goole interrupts, revealing Eva Smith’s suicide and showing Birling fired her for asking for fair wages, while Sheila had her sacked from Milwards out of jealousy.',
      },
      {
        title: 'Act 2: Gerald’s Affair & Mrs Birling’s Cruelty',
        summary:
          'Gerald confesses keeping Eva as his mistress before ending the affair, and Mrs Birling admits turning away a pregnant, desperate Eva from her charity committee—unknowingly condemning her own son as the father.',
      },
      {
        title: 'Act 3: Eric’s Confession & The Final Phone Call',
        summary:
          'Eric admits forcing himself on Eva and stealing money for her. Inspector Goole departs warning "we are members of one body." When the older Birlings suspect a hoax and celebrate, the telephone rings: a real girl has just died and a police inspector is on his way.',
      },
    ],
    audioScript:
      'Summary of An Inspector Calls by J.B. Priestley, a WASSCE 2026 to 2030 Non-African Drama text. On the evening Arthur Birling celebrates his daughter Sheila’s engagement, mysterious Inspector Goole investigates the suicide of Eva Smith. Step by step, the Inspector reveals how Arthur, Sheila, Gerald, Sybil, and Eric each played a cruel part in Eva’s ruin. While Sheila and Eric feel true remorse, their parents try to dismiss the Inspector as a hoax—until a shocking final phone call announces a real girl has died and an inspector is coming.',
    checkQuestions: [
      {
        q: 'Why does J.B. Priestley have Arthur Birling boast that the Titanic is "unsinkable" and there will be no war?',
        options: [
          'To use dramatic irony so the audience immediately sees Birling’s arrogant, short-sighted judgement',
          'To prove Birling is an expert historian and economist',
          'To introduce Inspector Goole as a ship captain',
          'To foreshadow Gerald Croft emigrating to America',
        ],
        correct: 'To use dramatic irony so the audience immediately sees Birling’s arrogant, short-sighted judgement',
        why: 'Written in 1945 after two World Wars and the Titanic’s sinking, Birling’s speeches instantly discredit his selfish capitalist worldview.',
      },
      {
        q: 'How does the ending twist reinforce Inspector Goole’s warning about social responsibility?',
        options: [
          'A phone call reveals a girl has just died at the infirmary and a real police inspector is on his way',
          'Eva Smith walks into the dining room alive and apologises',
          'Arthur Birling receives his knighthood in the morning post',
          'Sheila agrees to marry Gerald immediately without questions',
        ],
        correct: 'A phone call reveals a girl has just died at the infirmary and a real police inspector is on his way',
        why: 'Because the older Birlings refused to learn their moral lesson, they must now face the exact interrogation all over again in reality.',
      },
    ],
  },
  {
    id: 'wassce_2026_poetry_anthology',
    title: 'WASSCE 2026–2030 Prescribed Poems',
    author: 'African & Non-African Poets',
    examTag: 'WASSCE 2026–2030 Poetry Guide',
    syllabusCycle: 'WAEC WASSCE 2026–2030 Harmonised Syllabus',
    coverageNote: 'Covers official African & Non-African prescribed poems list plus WAEC unseen & set poetry technique',
    lastVerified: '2026-03',
    genre: 'Harmonised Poetry Anthology',
    overview:
      'Quick-revision guide covering the flagship African poems (Wole Soyinka’s "Night", Niyi Osundare’s "Not My Business", Gabriel Okara’s "Once Upon a Time") and Non-African poems (Maya Angelou’s "Still I Rise", Lord Byron’s "She Walks in Beauty", Seamus Heaney’s "Digging") for the 2026–2030 WAEC syllabus.',
    themes: [
      'African Poetry: Civic apathy under tyranny ("Not My Business"), loss of sincerity ("Once Upon a Time"), awe & vulnerability ("Night")',
      'Non-African Poetry: Defiant resilience against oppression ("Still I Rise"), harmonious beauty ("She Walks in Beauty"), honouring family labour ("Digging")',
      'Poetic devices: Refrain, irony, personification, extended metaphor, enjambment, and tone shift',
    ],
    characters: [
      { name: 'Niyi Osundare — "Not My Business"', role: 'African Poem: Satirises a passive citizen who ignores the abduction of Akanni, Danladi, and Chinwe until the jeep comes for him.' },
      { name: 'Gabriel Okara — "Once Upon a Time"', role: 'African Poem: A father laments to his son how modern hypocrisy replaced sincere warmth with "cocktail faces".' },
      { name: 'Wole Soyinka — "Night"', role: 'African Poem: Uses vivid personification of descending darkness to explore human vulnerability and quiet awe.' },
      { name: 'Maya Angelou — "Still I Rise"', role: 'Non-African Poem: Triumphant anthem of Black resilience using rhetorical questions, similes, and an unstoppable refrain.' },
      { name: 'Seamus Heaney — "Digging"', role: 'Non-African Poem: Compares the poet’s pen to his father’s and grandfather’s spade, honouring rural Irish labour through writing.' },
      { name: 'Lord Byron — "She Walks in Beauty"', role: 'Non-African Poem: Celebrates balanced inner goodness and outer grace through light-and-dark imagery ("cloudless climes and starry skies").' },
    ],
    chapters: [
      {
        title: 'African Set Poems (2026–2030 List)',
        summary:
          'Includes "Once Upon a Time" (Gabriel Okara), "New Tongue" (Elizabeth L.A. Kamara), "Night" (Wole Soyinka), "Not My Business" (Niyi Osundare), "Hearty Garlands" (S.O.H. Afriyie-Vidza), and "The Breast of the Sea" (Syl Cheney-Coker).',
      },
      {
        title: 'Non-African Set Poems (2026–2030 List)',
        summary:
          'Includes "She Walks in Beauty" (Lord Byron), "The Nun’s Priest’s Tale" (Geoffrey Chaucer), "Digging" (Seamus Heaney), "Still I Rise" (Maya Angelou), "The Telephone Call" (Fleur Adcock), and "The Stone" (Wilfrid Wilson Gibson).',
      },
      {
        title: 'WAEC Poetry Exam Technique',
        summary:
          'Always quote exact short phrases (2–5 words), name the literary device accurately (e.g., refrain, ironic understatement, personification), and link the device directly to the poet’s mood and message.',
      },
    ],
    audioScript:
      'Quick poetry revision for WASSCE 2026 to 2030. In African poetry, Niyi Osundare’s Not My Business warns against civic apathy when tyranny abducts neighbours one by one, Gabriel Okara’s Once Upon a Time mourns modern hypocrisy, and Wole Soyinka’s Night personifies enveloping darkness. In Non-African poetry, Maya Angelou’s Still I Rise celebrates unbreakable resilience, Seamus Heaney’s Digging honours ancestral farm labour with a writer’s pen, and Lord Byron’s She Walks in Beauty praises harmony of mind and appearance.',
    checkQuestions: [
      {
        q: 'What poetic device drives the mounting irony in Niyi Osundare’s "Not My Business"?',
        options: [
          'A recurring refrain ("What business of mine is it / So long they don’t take the yam / From my savouring mouth?") that collapses in the final stanza',
          'Heroic couplets praising military discipline',
          'Pastoral praise of rural yam harvests',
          'A dramatic dialogue between two judges',
        ],
        correct: 'A recurring refrain ("What business of mine is it / So long they don’t take the yam / From my savouring mouth?") that collapses in the final stanza',
        why: 'The repeated selfish refrain makes the ending devastatingly ironic when the abductors finally knock on the speaker’s own door.',
      },
      {
        q: 'In Seamus Heaney’s "Digging", what resolution does the speaker reach in the final lines?',
        options: [
          'He has no spade to follow his father’s farm work, so he will "dig" with his pen instead',
          'He abandons poetry to inherit his grandfather’s peat bog',
          'He criticises manual labour as outdated',
          'He moves to London to forget his family’s past',
        ],
        correct: 'He has no spade to follow his father’s farm work, so he will "dig" with his pen instead',
        why: 'The extended metaphor links farming and writing as equally honest, skillful forms of uncovering life and memory.',
      },
    ],
  },
];

export interface JambCourseRequirement {
  id: string;
  course: string;
  faculty: 'Science & Medicine' | 'Engineering & Tech' | 'Law & Arts' | 'Social & Management' | 'Agriculture';
  requiredUtme: string[]; // Strictly compulsory UTME subjects
  electiveSlots: number; // Number of additional UTME subjects required beyond requiredUtme (total UTME subjects = 4)
  electivePool: string[]; // Eligible subjects that can satisfy electiveSlots
  electiveLabel: string; // Plain-language label for the elective category
  optionalUtmeNote: string;
  olevelRequirements: string;
  competitiveTarget: number;
  sampleUniversities: string;
  institutionCaveat: string;
  admissionCycle: string;
  lastVerified: string;
  sourceUrl: string;
}

const IBASS_SOURCE_URL = 'https://ibass.jamb.gov.ng';
const VERIFIED_CYCLE = '2025/2026 JAMB IBASS Brochure';
const LAST_VERIFIED_DATE = '2026-02-20';

export const JAMB_COURSES: JambCourseRequirement[] = [
  {
    id: 'medicine',
    course: 'Medicine & Surgery (MBBS)',
    faculty: 'Science & Medicine',
    requiredUtme: ['Use of English', 'Biology', 'Chemistry', 'Physics'],
    electiveSlots: 0,
    electivePool: [],
    electiveLabel: 'core science',
    optionalUtmeNote: 'Exact 4-subject science combination required by all Nigerian medical schools.',
    olevelRequirements: '5 credits (max 1 sitting at most federal schools): English, Maths, Biology, Chemistry, Physics.',
    competitiveTarget: 320,
    sampleUniversities: 'UI, UNILAG, OAU, ABU, UNN, UNIBEN',
    institutionCaveat: 'Most federal medical colleges (UI, UNILAG, OAU) require 5 O-Level credits in ONE sitting and high post-UTME aggregate.',
    admissionCycle: VERIFIED_CYCLE,
    lastVerified: LAST_VERIFIED_DATE,
    sourceUrl: IBASS_SOURCE_URL,
  },
  {
    id: 'computer_science',
    course: 'Computer Science / Software Engineering',
    faculty: 'Engineering & Tech',
    requiredUtme: ['Use of English', 'Mathematics', 'Physics'],
    electiveSlots: 1,
    electivePool: ['Chemistry', 'Biology', 'Economics', 'Agricultural Science', 'Geography', 'Computer Studies'],
    electiveLabel: 'science or quantitative elective',
    optionalUtmeNote: '4th subject: Chemistry, Biology, Economics, Geography, or Agricultural Science (Chemistry is accepted at every university).',
    olevelRequirements: '5 credits: English, Mathematics, Physics, Chemistry + 1 other science/trade subject.',
    competitiveTarget: 280,
    sampleUniversities: 'UNILAG, OAU, FUTA, UI, Covenant, UNN',
    institutionCaveat: 'UNILAG and OAU strictly prefer Chemistry as the 4th UTME subject; confirm special waivers on JAMB IBASS.',
    admissionCycle: VERIFIED_CYCLE,
    lastVerified: LAST_VERIFIED_DATE,
    sourceUrl: IBASS_SOURCE_URL,
  },
  {
    id: 'law',
    course: 'Law (LL.B)',
    faculty: 'Law & Arts',
    requiredUtme: ['Use of English', 'Literature-in-English'],
    electiveSlots: 2,
    electivePool: [
      'Government',
      'Christian Religious Studies',
      'Islamic Religious Studies',
      'Economics',
      'Civic Education',
      'Commerce',
      'Geography',
    ],
    electiveLabel: 'Arts or Social Science subject',
    optionalUtmeNote: 'Plus any 2 Arts/Social Science subjects (Government and CRS/IRS/Economics are the most universally accepted).',
    olevelRequirements: '5 credits including English Language, Literature-in-English, Mathematics, and 2 Arts/Social Sciences.',
    competitiveTarget: 295,
    sampleUniversities: 'UNILAG, UI, OAU, UNIBEN, ABU, UNN',
    institutionCaveat: 'Some universities (e.g. UNILAG, OAU) restrict specific non-Arts combinations and require Literature-in-English in UTME and O-Level.',
    admissionCycle: VERIFIED_CYCLE,
    lastVerified: LAST_VERIFIED_DATE,
    sourceUrl: IBASS_SOURCE_URL,
  },
  {
    id: 'nursing',
    course: 'Nursing Science (BNSc)',
    faculty: 'Science & Medicine',
    requiredUtme: ['Use of English', 'Biology', 'Chemistry', 'Physics'],
    electiveSlots: 0,
    electivePool: [],
    electiveLabel: 'core science',
    optionalUtmeNote: 'All 4 core sciences required.',
    olevelRequirements: '5 credits: English, Mathematics, Biology, Chemistry, Physics.',
    competitiveTarget: 285,
    sampleUniversities: 'UNILAG, UI, OAU, UNN, UNICAL, LASU',
    institutionCaveat: 'Federal schools increasingly require single-sitting O-Level credits for Nursing Science.',
    admissionCycle: VERIFIED_CYCLE,
    lastVerified: LAST_VERIFIED_DATE,
    sourceUrl: IBASS_SOURCE_URL,
  },
  {
    id: 'pharmacy',
    course: 'Pharmacy (Pharm.D)',
    faculty: 'Science & Medicine',
    requiredUtme: ['Use of English', 'Biology', 'Chemistry', 'Physics'],
    electiveSlots: 0,
    electivePool: [],
    electiveLabel: 'core science',
    optionalUtmeNote: 'Exact 4-subject science combination.',
    olevelRequirements: '5 credits: English, Mathematics, Biology, Chemistry, Physics.',
    competitiveTarget: 290,
    sampleUniversities: 'UNILAG, UI, OAU, UNN, UNIBEN, ABU',
    institutionCaveat: 'Verify single-sitting O-Level rules per university before locking choices on CAPS.',
    admissionCycle: VERIFIED_CYCLE,
    lastVerified: LAST_VERIFIED_DATE,
    sourceUrl: IBASS_SOURCE_URL,
  },
  {
    id: 'mech_eng',
    course: 'Mechanical / Electrical / Civil Engineering',
    faculty: 'Engineering & Tech',
    requiredUtme: ['Use of English', 'Mathematics', 'Physics', 'Chemistry'],
    electiveSlots: 0,
    electivePool: [],
    electiveLabel: 'engineering core',
    optionalUtmeNote: 'All 4 subjects strictly required across Nigerian engineering faculties.',
    olevelRequirements: '5 credits: English, Mathematics, Physics, Chemistry + 1 other relevant subject.',
    competitiveTarget: 285,
    sampleUniversities: 'UNILAG, OAU, FUTA, FUTO, ABU, UNIBEN',
    institutionCaveat: 'UNILAG requires Further Mathematics at O-Level (minimum C6) for all Engineering programmes.',
    admissionCycle: VERIFIED_CYCLE,
    lastVerified: LAST_VERIFIED_DATE,
    sourceUrl: IBASS_SOURCE_URL,
  },
  {
    id: 'accounting',
    course: 'Accounting',
    faculty: 'Social & Management',
    requiredUtme: ['Use of English', 'Mathematics', 'Economics'],
    electiveSlots: 1,
    electivePool: ['Financial Accounting', 'Government', 'Commerce', 'Geography', 'Civic Education'],
    electiveLabel: 'commercial or social science subject',
    optionalUtmeNote: '4th subject: Financial Accounting, Government, Commerce, or Geography.',
    olevelRequirements: '5 credits: English, Mathematics, Economics + 2 other commercial/social science subjects.',
    competitiveTarget: 265,
    sampleUniversities: 'UNILAG, OAU, UNN, LASU, UNILORIN, Covenant',
    institutionCaveat: 'Check whether your target university prefers Financial Accounting or Government as the 4th UTME subject.',
    admissionCycle: VERIFIED_CYCLE,
    lastVerified: LAST_VERIFIED_DATE,
    sourceUrl: IBASS_SOURCE_URL,
  },
  {
    id: 'economics',
    course: 'Economics',
    faculty: 'Social & Management',
    requiredUtme: ['Use of English', 'Mathematics', 'Economics'],
    electiveSlots: 1,
    electivePool: ['Government', 'Geography', 'Agricultural Science', 'Commerce', 'Financial Accounting'],
    electiveLabel: 'social science or quantitative elective',
    optionalUtmeNote: '4th subject: Government, Geography, Agricultural Science, or Commerce.',
    olevelRequirements: '5 credits: English, Mathematics, Economics + 2 relevant subjects.',
    competitiveTarget: 270,
    sampleUniversities: 'UI, UNILAG, OAU, ABU, UNN, UNILORIN',
    institutionCaveat: 'Mathematics is compulsory in both UTME and O-Level at UI, UNILAG, OAU, and UNN.',
    admissionCycle: VERIFIED_CYCLE,
    lastVerified: LAST_VERIFIED_DATE,
    sourceUrl: IBASS_SOURCE_URL,
  },
  {
    id: 'mass_comm',
    course: 'Mass Communication',
    faculty: 'Law & Arts',
    requiredUtme: ['Use of English', 'Literature-in-English'],
    electiveSlots: 2,
    electivePool: [
      'Government',
      'Economics',
      'Christian Religious Studies',
      'Islamic Religious Studies',
      'Civic Education',
      'Commerce',
      'Geography',
    ],
    electiveLabel: 'Arts or Social Science subject',
    optionalUtmeNote: 'Plus 2 Arts/Social Science subjects (Government and Economics/CRS are widely accepted).',
    olevelRequirements: '5 credits: English, Mathematics, Literature-in-English + 2 Arts/Social Science subjects.',
    competitiveTarget: 265,
    sampleUniversities: 'UNILAG, LASU, UNN, BUK, UNILORIN, Covenant',
    institutionCaveat: 'UNILAG requires Literature-in-English in UTME and O-Level; a few universities waive it for Government + Economics.',
    admissionCycle: VERIFIED_CYCLE,
    lastVerified: LAST_VERIFIED_DATE,
    sourceUrl: IBASS_SOURCE_URL,
  },
  {
    id: 'political_science',
    course: 'Political Science / International Relations',
    faculty: 'Social & Management',
    requiredUtme: ['Use of English', 'Government'],
    electiveSlots: 2,
    electivePool: [
      'Economics',
      'Literature-in-English',
      'Christian Religious Studies',
      'Islamic Religious Studies',
      'Geography',
      'Civic Education',
      'Commerce',
    ],
    electiveLabel: 'Arts or Social Science subject',
    optionalUtmeNote: 'Plus 2 other Arts/Social Science subjects (Economics and Literature-in-English/CRS work well).',
    olevelRequirements: '5 credits: English, Mathematics, Government + 2 relevant subjects.',
    competitiveTarget: 255,
    sampleUniversities: 'UI, UNILAG, OAU, ABU, UNN, LASU',
    institutionCaveat: 'Verify whether History can substitute Government at your chosen institution via JAMB IBASS.',
    admissionCycle: VERIFIED_CYCLE,
    lastVerified: LAST_VERIFIED_DATE,
    sourceUrl: IBASS_SOURCE_URL,
  },
  {
    id: 'biochemistry',
    course: 'Biochemistry / Microbiology',
    faculty: 'Science & Medicine',
    requiredUtme: ['Use of English', 'Biology', 'Chemistry', 'Physics'],
    electiveSlots: 0,
    electivePool: [],
    electiveLabel: 'core science',
    optionalUtmeNote: 'Some schools accept Mathematics in place of Physics, but Bio + Chem + Phy covers 100% of universities.',
    olevelRequirements: '5 credits: English, Mathematics, Biology, Chemistry, Physics.',
    competitiveTarget: 260,
    sampleUniversities: 'UI, UNILAG, OAU, UNN, UNIBEN, FUTA',
    institutionCaveat: 'Certain universities accept Biology, Chemistry, and Mathematics; Bio + Chem + Phy avoids any institutional exclusion.',
    admissionCycle: VERIFIED_CYCLE,
    lastVerified: LAST_VERIFIED_DATE,
    sourceUrl: IBASS_SOURCE_URL,
  },
  {
    id: 'architecture',
    course: 'Architecture',
    faculty: 'Engineering & Tech',
    requiredUtme: ['Use of English', 'Mathematics', 'Physics'],
    electiveSlots: 1,
    electivePool: ['Chemistry', 'Geography', 'Economics'],
    electiveLabel: 'technical or physical science elective',
    optionalUtmeNote: '4th subject: Chemistry, Geography, or Economics (Fine Art/Technical Drawing where offered).',
    olevelRequirements: '5 credits: English, Mathematics, Physics, Chemistry + 1 relevant subject.',
    competitiveTarget: 275,
    sampleUniversities: 'UNILAG, OAU, FUTA, ABU, UNN, Covenant',
    institutionCaveat: 'FUTA and UNILAG check O-Level Geography/Technical Drawing/Chemistry carefully—confirm on IBASS.',
    admissionCycle: VERIFIED_CYCLE,
    lastVerified: LAST_VERIFIED_DATE,
    sourceUrl: IBASS_SOURCE_URL,
  },
  {
    id: 'agricultural_science',
    course: 'Agricultural Science / Agronomy',
    faculty: 'Agriculture',
    requiredUtme: ['Use of English', 'Chemistry', 'Agricultural Science'],
    electiveSlots: 1,
    electivePool: ['Biology', 'Physics', 'Mathematics', 'Economics'],
    electiveLabel: 'science or economics elective',
    optionalUtmeNote: '4th subject: Biology, Physics, Mathematics, or Economics (some schools accept Biology in place of Agric Science).',
    olevelRequirements: '5 credits: English, Mathematics, Chemistry, Biology/Agricultural Science + 1 science/Economics.',
    competitiveTarget: 230,
    sampleUniversities: 'FUNAAB, UI, OAU, ABU, UNN, MOUAU',
    institutionCaveat: 'FUNAAB and UI accept Chemistry + Biology/Agric Science + Physics/Mathematics—verify faculty-specific rules on IBASS.',
    admissionCycle: VERIFIED_CYCLE,
    lastVerified: LAST_VERIFIED_DATE,
    sourceUrl: IBASS_SOURCE_URL,
  },
  {
    id: 'english_lit',
    course: 'English & Literary Studies',
    faculty: 'Law & Arts',
    requiredUtme: ['Use of English', 'Literature-in-English'],
    electiveSlots: 2,
    electivePool: [
      'Government',
      'Christian Religious Studies',
      'Islamic Religious Studies',
      'Economics',
      'Civic Education',
      'Geography',
    ],
    electiveLabel: 'Arts or Social Science subject',
    optionalUtmeNote: 'Plus 2 Arts/Social Science subjects (e.g. Government, CRS/IRS, Economics).',
    olevelRequirements: '5 credits: English, Literature-in-English, Mathematics + 2 Arts/Social Sciences.',
    competitiveTarget: 250,
    sampleUniversities: 'UI, UNILAG, OAU, UNN, UNIBEN, UNILORIN',
    institutionCaveat: 'Literature-in-English is mandatory for UTME and O-Level across Nigerian English & Literary Studies departments.',
    admissionCycle: VERIFIED_CYCLE,
    lastVerified: LAST_VERIFIED_DATE,
    sourceUrl: IBASS_SOURCE_URL,
  },
];
