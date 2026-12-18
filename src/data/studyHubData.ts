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
    examFrequencyLabel: 'High-Yield JAMB Organic & Redox',
    coreRule: 'Alkanes = CₙH₂ₙ₊₂ (saturated), Alkenes = CₙH₂ₙ (decolourise bromine water), Alkynes = CₙH₂ₙ₋₂. In electrolysis, quantity of electricity Q = I × t (t MUST be in seconds!).',
    formulaOrPattern: 'Q = I × t (Coulombs) · Moles of e⁻ = Q ÷ 96,500 · Alkene + Br₂ → colourless',
    commonTraps: ['Plugging minutes directly into Q = It without multiplying by 60 to get seconds.'],
    workedExample: '2 A passed for 10 min → Q = 2 × (10 × 60) = 1,200 C.',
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
  mode: 'oral_stress' | 'nearest_opposite' | 'idioms' | 'listen_spell';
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
];

export interface LiteratureNovel {
  id: string;
  title: string;
  author: string;
  examTag: string;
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
    examTag: 'JAMB UTME Use of English Set Novel',
    genre: 'Prose Fiction',
    overview:
      'Follows Mr Bepo Adewale, the dedicated principal of Stardom Schools in Lekki, Lagos, as he navigates the emotional pull of the "Japa" wave (relocating to the UK to join his family) versus his deep calling to shape Nigerian students.',
    themes: [
      'The "Japa" emigration dilemma and brain drain in Nigeria',
      'Integrity, educational leadership, and moral courage',
      'School governance, parental pressure, and student discipline',
      'Family sacrifice across continents',
    ],
    characters: [
      { name: 'Mr Bepo Adewale', role: 'Principal of Stardom Schools; principled, empathetic educator torn between London and Lagos.' },
      { name: 'Mrs Ibidun Gloss', role: 'Managing Director of Stardom Schools who values Bepo’s steady leadership.' },
      { name: 'Seri', role: 'Bepo’s wife living in the UK with their children, urging him to relocate.' },
      { name: 'Mr Ope Wande', role: 'Vice Principal and close colleague supporting Bepo during transitions.' },
    ],
    chapters: [
      {
        title: 'Opening Assembly & Unexplained Tears',
        summary:
          'At morning assembly at Stardom Schools, Mr Bepo breaks down in tears without immediately revealing why, sparking rumours among staff and pupils about what troubles the usually composed headmaster.',
      },
      {
        title: 'The Weight of Leaving & Stardom’s Story',
        summary:
          'Flashbacks trace Bepo’s years turning Stardom into a disciplined, high-performing school, alongside the quiet pressure from his family in the UK and the temptation of higher foreign income.',
      },
      {
        title: 'Farewell, Conviction & Calling',
        summary:
          'Through heartfelt send-off moments and reflections on heritage and mentorship, the novel asks what Nigeria loses when its finest teachers depart — and what keeps purpose alive at home.',
      },
    ],
    audioScript:
      'Summary of The Lekki Headmaster by Kabir Alabi Garba. The novel centres on Mr Bepo Adewale, the principled principal of Stardom Schools in Lekki, Lagos. When Bepo breaks down in tears at morning assembly, students and teachers wonder what troubles their steady leader. At the heart of his struggle is the modern Nigerian Japa dilemma: his wife Seri and children are settled in the United Kingdom urging him to relocate, yet Bepo feels deeply bound to the students and school community he helped build. Key themes for JAMB UTME include emigration and brain drain, integrity in school leadership, family sacrifice, and moral responsibility.',
    checkQuestions: [
      {
        q: 'What central dilemma drives Mr Bepo Adewale throughout The Lekki Headmaster?',
        options: [
          'Relocating abroad to join his family versus staying to lead Stardom Schools in Lagos',
          'Choosing between politics and farming in Kano',
          'Running away from a criminal investigation',
          'Deciding whether to close Stardom Schools permanently',
        ],
        correct: 'Relocating abroad to join his family versus staying to lead Stardom Schools in Lagos',
        why: 'The novel explores the emotional tension of Nigeria’s "Japa" wave through Bepo’s loyalty to his pupils versus joining his wife Seri in the UK.',
      },
      {
        q: 'Who serves as the Managing Director of Stardom Schools in the novel?',
        options: ['Mrs Ibidun Gloss', 'Madam Tinubu', 'Mrs Talle', 'Lakunle'],
        correct: 'Mrs Ibidun Gloss',
        why: 'Mrs Ibidun Gloss is the proprietor/Managing Director of Stardom Schools.',
      },
    ],
  },
  {
    id: 'life_changer',
    title: 'The Life Changer',
    author: 'Khadija Abubakar Jalli',
    examTag: 'JAMB UTME Reference Novel',
    genre: 'Prose Fiction',
    overview:
      'Ummi recounts her university experiences — and cautionary tales of classmates like Salma, Talle, and Omar — to prepare her children, especially Bint and Omar, for the moral realities of Nigerian university life.',
    themes: [
      'Consequences of examination malpractice and shortcuts',
      'Peer pressure and moral choices on university campuses',
      'Parental guidance and storytelling as moral education',
      'Justice, greed, and personal accountability',
    ],
    characters: [
      { name: 'Ummi', role: 'Narrator and mother who uses real campus stories to counsel her children.' },
      { name: 'Salma', role: 'Ambitious but impatient student whose brush with exam malpractice nearly ruins her future.' },
      { name: 'Omar', role: 'Ummi’s son who gains admission to study Law at Ahmadu Bello University.' },
      { name: 'Bint', role: 'Sharp, inquisitive young daughter whose French-class question opens the story.' },
    ],
    chapters: [
      {
        title: 'Bint’s Question & Omar’s Admission',
        summary:
          'Bint’s lively exchange about her Meddlesome French teacher leads into news of Omar’s Law admission, prompting Ummi to share what campus life truly looks like.',
      },
      {
        title: 'Talle’s Downfall & Salma’s Campus Journey',
        summary:
          'Ummi narrates how quiet Talle gets trapped in a kidnapping scandal, and how Salma learns painfully that flirting with dishonest shortcuts and exam malpractice carries steep consequences.',
      },
      {
        title: 'Redemption & Life-Changing Lessons',
        summary:
          'Salma’s narrow escape and eventual reform underline the novel’s core lesson: character, not clever shortcuts, determines whether university changes a life for good.',
      },
    ],
    audioScript:
      'Summary of The Life Changer by Khadija Abubakar Jalli. Framed as an evening conversation between a mother named Ummi and her children, the novel prepares her son Omar for university life as a Law student. Ummi shares vivid cautionary tales, especially the story of Salma, whose impatience and involvement in examination malpractice nearly end her academic career, and Talle, whose secrecy leads into crime. Key JAMB themes are the danger of examination malpractice, campus peer pressure, parental mentorship, and personal accountability.',
    checkQuestions: [
      {
        q: 'Which course does Omar gain admission to study in The Life Changer?',
        options: ['Law', 'Medicine', 'Architecture', 'Civil Engineering'],
        correct: 'Law',
        why: 'Omar’s admission to study Law sparks Ummi’s cautionary stories about campus life.',
      },
      {
        q: 'Which character’s story primarily illustrates the danger of examination malpractice?',
        options: ['Salma', 'Bint', 'Teju', 'Sidi'],
        correct: 'Salma',
        why: 'Salma’s near-expulsion after cheating in her final-year exam is the central moral warning.',
      },
    ],
  },
  {
    id: 'second_class_citizen',
    title: 'Second Class Citizen',
    author: 'Buchi Emecheta',
    examTag: 'WAEC / NECO African Prose',
    genre: 'Semi-Autobiographical Novel',
    overview:
      'Traces Adah Ofili’s fierce determination from childhood in Lagos — fighting simply to attend school — to migrating to 1960s London, where she confronts racism, domestic abuse from her husband Francis, and poverty while refusing to abandon her dream of becoming a writer.',
    themes: [
      'Female resilience and education against patriarchal barriers',
      'Racial discrimination and disillusionment of African immigrants in Britain',
      'Marriage, financial exploitation, and women’s independence',
      'Motherhood and creative self-determination',
    ],
    characters: [
      { name: 'Adah Ofili', role: 'Determined Ibuza-born protagonist who works as a librarian in London and writes The Bride Price.' },
      { name: 'Francis Obi', role: 'Adah’s husband; fails exams repeatedly, depends on Adah’s income, and burns her manuscript.' },
      { name: 'Boy', role: 'Adah’s younger brother who automatically receives schooling Adah has to fight for.' },
      { name: 'Mr Noble', role: 'Kind older Nigerian landlord who offers Adah’s family shelter when racist landlords reject them.' },
    ],
    chapters: [
      {
        title: 'Lagos Dreams & Early Battles',
        summary:
          'Born a girl when her parents hoped for a boy, Adah sneaks into school, wins a scholarship to Methodist Girls’ High School, and earns a prestigious job at the American Consulate library in Lagos.',
      },
      {
        title: 'London Disillusionment',
        summary:
          'Joining Francis in London, Adah discovers cramped "second-class" housing, cold racial prejudice, and Francis’s hostility toward her ambition and birth-control autonomy.',
      },
      {
        title: 'Burning of the Manuscript & Liberation',
        summary:
          'When Francis burns her first manuscript ("her brainchild"), Adah finally walks out with her children to claim her dignity and independent future.',
      },
    ],
    audioScript:
      'Summary of Second Class Citizen by Buchi Emecheta. Adah Ofili grows up in Lagos determined to receive an education despite traditions that favour her younger brother. After securing a top library job, she funds her husband Francis to study in London and later joins him. In Britain, Adah faces harsh racism, overcrowded housing, and Francis’s jealousy and abuse. When Francis burns the manuscript of her novel The Bride Price, Adah leaves him to raise her children independently. Key WAEC themes include women’s determination, immigrant disillusionment, domestic oppression, and self-liberation.',
    checkQuestions: [
      {
        q: 'What act by Francis marks the final breaking point that leads Adah to leave him?',
        options: [
          'He burns the manuscript of her novel The Bride Price',
          'He moves back to Ibuza without telling her',
          'He refuses to take her to the library',
          'He sells her childhood necklace',
        ],
        correct: 'He burns the manuscript of her novel The Bride Price',
        why: 'Adah calls her manuscript her "brainchild"; Francis burning it destroys the last shred of their marriage.',
      },
      {
        q: 'Why does Adah’s parents’ household initially neglect her formal schooling in Lagos?',
        options: [
          'Tradition favoured educating her younger brother Boy while expecting daughters to attract bride price',
          'There were no primary schools in Lagos at the time',
          'Adah refused to attend Methodist Girls’ High School',
          'Her father was stationed in London throughout her childhood',
        ],
        correct:
          'Tradition favoured educating her younger brother Boy while expecting daughters to attract bride price',
        why: 'Emecheta opens the novel by exposing patriarchal son-preference: Adah sneaks into school on her own determination.',
      },
    ],
  },
  {
    id: 'lion_and_the_jewel',
    title: 'The Lion and the Jewel',
    author: 'Wole Soyinka',
    examTag: 'WAEC / NECO African Drama',
    genre: 'Satirical Comedy Drama',
    overview:
      'Set in the Yoruba village of Ilujinle across Morning, Noon, and Night, the play stages a witty battle for Sidi (the village "Jewel") between Lakunle, a pompous modernising schoolteacher who refuses to pay bride price, and Baroka, the cunning traditional Bale ("Lion").',
    themes: [
      'Tradition versus superficial Westernisation',
      'Vanity, pride, and the power of media photography',
      'Cunning rhetoric versus bookish arrogance',
      'Gender roles and bride price in traditional Yoruba society',
    ],
    characters: [
      { name: 'Sidi', role: 'The beautiful "Jewel" of Ilujinle whose magazine photographs inflate her pride.' },
      { name: 'Baroka', role: 'The 62-year-old Bale ("Lion") of Ilujinle; shrewd strategist who uses Sadiku to outwit Sidi.' },
      { name: 'Lakunle', role: '23-year-old village teacher who mimics Western manners and refuses to pay bride price.' },
      { name: 'Sadiku', role: 'Baroka’s senior wife who unwittingly carries his "impotence" bait directly to Sidi.' },
    ],
    chapters: [
      {
        title: 'Morning — The Magazine & Lakunle’s Proposal',
        summary:
          'Lakunle lectures Sidi against carrying water on her head and refuses bride price as "barbaric", while villagers arrive with a glossy Lagos magazine featuring Sidi’s photos.',
      },
      {
        title: 'Noon — Baroka’s Trick via Sadiku',
        summary:
          'Rejected by Sidi, Baroka pretends he has lost his manhood and confides this "secret" to Sadiku, knowing she will gleefully tell Sidi and lure Sidi into his palace to mock him.',
      },
      {
        title: 'Night — The Lion Wins the Jewel',
        summary:
          'Sidi visits Baroka’s palace to taunt him, falls for his flattery and poise, and ultimately chooses the shrewd Bale over the hollow speeches of Lakunle.',
      },
    ],
    audioScript:
      'Summary of The Lion and the Jewel by Wole Soyinka. Divided into Morning, Noon, and Night in the village of Ilujinle, the play follows a contest for Sidi, the village Jewel. Lakunle, a young teacher obsessed with half-understood Western modernity, refuses to pay the traditional bride price. Meanwhile, Baroka, the older village chief known as the Lion, fakes impotence and tells his senior wife Sadiku, tricking a proud Sidi into visiting his palace. By Night, Baroka outwits both Sidi and Lakunle. Key WAEC themes include tradition versus superficial modernity, vanity, and dramatic irony.',
    checkQuestions: [
      {
        q: 'How does Baroka lure Sidi into visiting his palace at Noon?',
        options: [
          'He pretends to be impotent and confides the fake secret to Sadiku',
          'He pays Lakunle to bring Sidi to the palace',
          'He threatens to banish Sidi’s parents from Ilujinle',
          'He invites the Lagos photographer back for a ceremony',
        ],
        correct: 'He pretends to be impotent and confides the fake secret to Sadiku',
        why: 'Baroka exploits Sadiku’s love of triumph and Sidi’s pride, creating classic dramatic irony.',
      },
      {
        q: 'Why does Sidi repeatedly refuse Lakunle’s marriage proposals in the Morning scene?',
        options: [
          'He refuses to pay the traditional bride price, which would invite village mockery',
          'He plans to relocate permanently to Ibadan',
          'He is already married to Sadiku',
          'He dislikes the photographs in the Lagos magazine',
        ],
        correct:
          'He refuses to pay the traditional bride price, which would invite village mockery',
        why: 'Sidi warns that marrying without bride price would make villagers gossip that she was not a virgin.',
      },
    ],
  },
];

export interface JambCourseRequirement {
  id: string;
  course: string;
  faculty: 'Science & Medicine' | 'Engineering & Tech' | 'Law & Arts' | 'Social & Management' | 'Agriculture';
  requiredUtme: string[]; // Strictly compulsory UTME subjects
  optionalUtmeNote: string;
  olevelRequirements: string;
  competitiveTarget: number;
  sampleUniversities: string;
}

export const JAMB_COURSES: JambCourseRequirement[] = [
  {
    id: 'medicine',
    course: 'Medicine & Surgery (MBBS)',
    faculty: 'Science & Medicine',
    requiredUtme: ['Use of English', 'Biology', 'Chemistry', 'Physics'],
    optionalUtmeNote: 'Exact 4-subject science combination required by all Nigerian medical schools.',
    olevelRequirements: '5 credits (max 1 sitting at most federal schools): English, Maths, Biology, Chemistry, Physics.',
    competitiveTarget: 320,
    sampleUniversities: 'UI, UNILAG, OAU, ABU, UNN, UNIBEN',
  },
  {
    id: 'computer_science',
    course: 'Computer Science / Software Engineering',
    faculty: 'Engineering & Tech',
    requiredUtme: ['Use of English', 'Mathematics', 'Physics'],
    optionalUtmeNote: '4th subject: Chemistry, Biology, Economics, or Agricultural Science (Chemistry safest for all schools).',
    olevelRequirements: '5 credits: English, Mathematics, Physics, Chemistry + 1 other science/trade subject.',
    competitiveTarget: 280,
    sampleUniversities: 'UNILAG, OAU, FUTA, UI, Covenant, UNN',
  },
  {
    id: 'law',
    course: 'Law (LL.B)',
    faculty: 'Law & Arts',
    requiredUtme: ['Use of English', 'Literature-in-English'],
    optionalUtmeNote: 'Plus any 2 Arts/Social Science subjects (Government & CRS/IRS/Economics are widely accepted).',
    olevelRequirements: '5 credits including English Language, Literature-in-English, Mathematics, and 2 Arts/Social Sciences.',
    competitiveTarget: 295,
    sampleUniversities: 'UNILAG, UI, OAU, UNIBEN, ABU, UNN',
  },
  {
    id: 'nursing',
    course: 'Nursing Science (BNSc)',
    faculty: 'Science & Medicine',
    requiredUtme: ['Use of English', 'Biology', 'Chemistry', 'Physics'],
    optionalUtmeNote: 'All 4 core sciences required.',
    olevelRequirements: '5 credits: English, Mathematics, Biology, Chemistry, Physics.',
    competitiveTarget: 285,
    sampleUniversities: 'UNILAG, UI, OAU, UNN, UNICAL, LASU',
  },
  {
    id: 'pharmacy',
    course: 'Pharmacy (Pharm.D)',
    faculty: 'Science & Medicine',
    requiredUtme: ['Use of English', 'Biology', 'Chemistry', 'Physics'],
    optionalUtmeNote: 'Exact 4-subject science combination.',
    olevelRequirements: '5 credits: English, Mathematics, Biology, Chemistry, Physics.',
    competitiveTarget: 290,
    sampleUniversities: 'UNILAG, UI, OAU, UNN, UNIBEN, ABU',
  },
  {
    id: 'mech_eng',
    course: 'Mechanical / Electrical / Civil Engineering',
    faculty: 'Engineering & Tech',
    requiredUtme: ['Use of English', 'Mathematics', 'Physics', 'Chemistry'],
    optionalUtmeNote: 'All 4 subjects strictly required across Nigerian engineering faculties.',
    olevelRequirements: '5 credits: English, Mathematics, Physics, Chemistry + 1 other relevant subject.',
    competitiveTarget: 285,
    sampleUniversities: 'UNILAG, OAU, FUTA, FUTO, ABU, UNIBEN',
  },
  {
    id: 'accounting',
    course: 'Accounting',
    faculty: 'Social & Management',
    requiredUtme: ['Use of English', 'Mathematics', 'Economics'],
    optionalUtmeNote: '4th subject: Government, Financial Accounting, or Commerce.',
    olevelRequirements: '5 credits: English, Mathematics, Economics + 2 other commercial/social science subjects.',
    competitiveTarget: 265,
    sampleUniversities: 'UNILAG, OAU, UNN, LASU, UNILORIN, Covenant',
  },
  {
    id: 'economics',
    course: 'Economics',
    faculty: 'Social & Management',
    requiredUtme: ['Use of English', 'Mathematics', 'Economics'],
    optionalUtmeNote: '4th subject: Government, Geography, or Agricultural Science.',
    olevelRequirements: '5 credits: English, Mathematics, Economics + 2 relevant subjects.',
    competitiveTarget: 270,
    sampleUniversities: 'UI, UNILAG, OAU, ABU, UNN, UNILORIN',
  },
  {
    id: 'mass_comm',
    course: 'Mass Communication',
    faculty: 'Law & Arts',
    requiredUtme: ['Use of English', 'Literature-in-English'],
    optionalUtmeNote: 'Plus 2 Arts/Social Science subjects (Government and Economics are strongly accepted).',
    olevelRequirements: '5 credits: English, Mathematics, Literature-in-English + 2 Arts/Social Science subjects.',
    competitiveTarget: 265,
    sampleUniversities: 'UNILAG, LASU, UNN, BUK, UNILORIN, Covenant',
  },
  {
    id: 'political_science',
    course: 'Political Science / International Relations',
    faculty: 'Social & Management',
    requiredUtme: ['Use of English', 'Government'],
    optionalUtmeNote: 'Plus 2 other Arts/Social Science subjects (Economics and Literature-in-English work well).',
    olevelRequirements: '5 credits: English, Mathematics, Government + 2 relevant subjects.',
    competitiveTarget: 255,
    sampleUniversities: 'UI, UNILAG, OAU, ABU, UNN, LASU',
  },
  {
    id: 'biochemistry',
    course: 'Biochemistry / Microbiology',
    faculty: 'Science & Medicine',
    requiredUtme: ['Use of English', 'Biology', 'Chemistry', 'Physics'],
    optionalUtmeNote: 'Some schools accept Mathematics in place of Physics, but Bio+Chem+Phy covers 100% of schools.',
    olevelRequirements: '5 credits: English, Mathematics, Biology, Chemistry, Physics.',
    competitiveTarget: 260,
    sampleUniversities: 'UI, UNILAG, OAU, UNN, UNIBEN, FUTA',
  },
  {
    id: 'architecture',
    course: 'Architecture',
    faculty: 'Engineering & Tech',
    requiredUtme: ['Use of English', 'Mathematics', 'Physics'],
    optionalUtmeNote: '4th subject: Chemistry, Geography, Economics, or Fine Art.',
    olevelRequirements: '5 credits: English, Mathematics, Physics, Chemistry + 1 relevant subject.',
    competitiveTarget: 275,
    sampleUniversities: 'UNILAG, OAU, FUTA, ABU, UNN, Covenant',
  },
  {
    id: 'agricultural_science',
    course: 'Agricultural Science / Agronomy',
    faculty: 'Agriculture',
    requiredUtme: ['Use of English', 'Chemistry', 'Agricultural Science'],
    optionalUtmeNote: '4th subject: Physics, Mathematics, or Biology (Biology can substitute Agric in some schools).',
    olevelRequirements: '5 credits: English, Mathematics, Chemistry, Biology/Agricultural Science + 1 science/Economics.',
    competitiveTarget: 230,
    sampleUniversities: 'FUNAAB, UI, OAU, ABU, UNN, MOUAU',
  },
  {
    id: 'english_lit',
    course: 'English & Literary Studies',
    faculty: 'Law & Arts',
    requiredUtme: ['Use of English', 'Literature-in-English'],
    optionalUtmeNote: 'Plus 2 Arts/Social Science subjects (e.g. Government, CRS/IRS, History).',
    olevelRequirements: '5 credits: English, Literature-in-English, Mathematics + 2 Arts/Social Sciences.',
    competitiveTarget: 250,
    sampleUniversities: 'UI, UNILAG, OAU, UNN, UNIBEN, UNILORIN',
  },
];
