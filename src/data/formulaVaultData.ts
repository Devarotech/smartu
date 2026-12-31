export interface FormulaSymbol {
  symbol: string;
  meaning: string;
  unit: string;
  examTip?: string;
}

export interface FormulaWorkedExample {
  seed: number;
  problem: string;
  given: string[];
  steps: string[];
  finalAnswer: string;
  checkQuestion: {
    prompt: string;
    options: [string, string, string, string];
    correctIndex: number;
    explanation: string;
  };
}

export interface FormulaItem {
  id: string;
  subject:
    | 'Physics'
    | 'Mathematics'
    | 'Chemistry'
    | 'Further Mathematics'
    | 'Economics'
    | 'Financial Accounting';
  topic: string;
  name: string;
  latex: string;
  whenToUse: string;
  commonTrap: string;
  symbols: FormulaSymbol[];
  relatedSkillId?: string;
}

export const FORMULA_VAULT_ITEMS: FormulaItem[] = [
  // PHYSICS
  {
    id: 'phy-suvat-2',
    subject: 'Physics',
    topic: 'Kinematics & Linear Motion',
    name: 'Second Equation of Motion',
    latex: 's = ut + \\frac{1}{2}at^2',
    whenToUse: 'Use when a body moves with uniform acceleration and final velocity v is NOT given.',
    commonTrap: 'Forgetting to square t, or forgetting that u = 0 when a body "starts from rest".',
    symbols: [
      { symbol: 's', meaning: 'Displacement / distance covered', unit: 'm (metres)' },
      { symbol: 'u', meaning: 'Initial velocity', unit: 'm/s', examTip: 'u = 0 if starting from rest' },
      { symbol: 't', meaning: 'Time taken', unit: 's (seconds)', examTip: 'Convert minutes to seconds!' },
      { symbol: 'a', meaning: 'Uniform acceleration', unit: 'm/s²', examTip: 'Negative for retardation/deceleration' },
    ],
  },
  {
    id: 'phy-newton-2',
    subject: 'Physics',
    topic: 'Dynamics & Forces',
    name: "Newton's Second Law of Motion",
    latex: 'F = ma',
    whenToUse: 'Use to link the net unbalanced force acting on an object to its mass and acceleration.',
    commonTrap: 'Using grams instead of kg, or forgetting to subtract friction force before finding acceleration.',
    symbols: [
      { symbol: 'F', meaning: 'Net (resultant) force', unit: 'N (newtons)' },
      { symbol: 'm', meaning: 'Mass of the body', unit: 'kg (kilograms)', examTip: 'Divide grams by 1000' },
      { symbol: 'a', meaning: 'Acceleration produced', unit: 'm/s²' },
    ],
  },
  {
    id: 'phy-ohm',
    subject: 'Physics',
    topic: 'Current Electricity',
    name: "Ohm's Law",
    latex: 'V = IR',
    whenToUse: 'Use for ohmic metallic conductors at constant temperature to relate voltage, current, and resistance.',
    commonTrap: 'Confusing EMF (E = I(R + r)) with terminal p.d. (V = IR) when internal resistance r is present.',
    symbols: [
      { symbol: 'V', meaning: 'Potential difference (voltage)', unit: 'V (volts)' },
      { symbol: 'I', meaning: 'Electric current', unit: 'A (amperes)', examTip: '1 mA = 10⁻³ A' },
      { symbol: 'R', meaning: 'Electrical resistance', unit: 'Ω (ohms)' },
    ],
  },
  {
    id: 'phy-wave',
    subject: 'Physics',
    topic: 'Waves & Optics',
    name: 'Universal Wave Equation',
    latex: 'v = f\\lambda',
    whenToUse: 'Relates wave speed, frequency, and wavelength for sound, light, radio, and water waves.',
    commonTrap: 'Forgetting to convert cm to m or kHz/MHz to Hz before multiplying.',
    symbols: [
      { symbol: 'v', meaning: 'Wave speed (velocity)', unit: 'm/s' },
      { symbol: 'f', meaning: 'Frequency (cycles per second)', unit: 'Hz (s⁻¹)', examTip: 'f = 1/T' },
      { symbol: '\\lambda', meaning: 'Wavelength (crest to crest)', unit: 'm (metres)' },
    ],
  },
  {
    id: 'phy-ke',
    subject: 'Physics',
    topic: 'Work, Energy & Power',
    name: 'Kinetic Energy',
    latex: 'KE = \\frac{1}{2}mv^2',
    whenToUse: 'Use to calculate the energy possessed by any moving body of mass m and speed v.',
    commonTrap: 'Doubling velocity quadruples KE (2² = 4), NOT doubles it — favourite JAMB ratio trap!',
    symbols: [
      { symbol: 'KE', meaning: 'Kinetic energy', unit: 'J (joules)' },
      { symbol: 'm', meaning: 'Mass of moving body', unit: 'kg' },
      { symbol: 'v', meaning: 'Velocity / speed', unit: 'm/s' },
    ],
  },
  {
    id: 'phy-snell',
    subject: 'Physics',
    topic: 'Light & Refraction',
    name: "Snell's Law of Refraction",
    latex: 'n = \\frac{\\sin i}{\\sin r}',
    whenToUse: 'Use when a light ray crosses from air into a denser transparent medium like glass or water.',
    commonTrap: 'Measuring angles from the glass surface instead of from the NORMAL line (90° to surface).',
    symbols: [
      { symbol: 'n', meaning: 'Refractive index of the medium', unit: 'Dimensionless (no unit)' },
      { symbol: 'i', meaning: 'Angle of incidence (from normal)', unit: 'degrees (°)' },
      { symbol: 'r', meaning: 'Angle of refraction (from normal)', unit: 'degrees (°)' },
    ],
  },
  {
    id: 'phy-heat',
    subject: 'Physics',
    topic: 'Heat & Thermal Physics',
    name: 'Specific Heat Capacity',
    latex: 'Q = mc\\Delta\\theta',
    whenToUse: 'Use when heat changes the temperature of a substance WITHOUT changing its state.',
    commonTrap: 'Using this during melting/boiling — state changes use Q = mL (latent heat), not mcΔθ.',
    symbols: [
      { symbol: 'Q', meaning: 'Quantity of heat energy absorbed/lost', unit: 'J (joules)' },
      { symbol: 'm', meaning: 'Mass of the substance', unit: 'kg' },
      { symbol: 'c', meaning: 'Specific heat capacity', unit: 'J kg⁻¹ K⁻¹', examTip: 'Water = 4200 J kg⁻¹ K⁻¹' },
      { symbol: '\\Delta\\theta', meaning: 'Temperature change (θ₂ − θ₁)', unit: '°C or K (same size)' },
    ],
  },
  {
    id: 'phy-mirror',
    subject: 'Physics',
    topic: 'Mirrors & Lenses',
    name: 'Mirror & Thin Lens Formula',
    latex: '\\frac{1}{f} = \\frac{1}{u} + \\frac{1}{v}',
    whenToUse: 'Find image distance v, object distance u, or focal length f for curved mirrors and thin lenses.',
    commonTrap: 'Forgetting "Real is Positive": diverging lens / convex mirror has NEGATIVE focal length f.',
    symbols: [
      { symbol: 'f', meaning: 'Focal length', unit: 'cm or m' },
      { symbol: 'u', meaning: 'Object distance from pole/optical centre', unit: 'cm or m' },
      { symbol: 'v', meaning: 'Image distance (negative if virtual)', unit: 'cm or m' },
    ],
  },

  // MATHEMATICS
  {
    id: 'math-quadratic',
    subject: 'Mathematics',
    topic: 'Algebra & Quadratic Equations',
    name: 'Quadratic Formula',
    latex: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}',
    whenToUse: 'Solves any quadratic equation ax² + bx + c = 0, especially when factorisation is hard.',
    commonTrap: 'Dropping the minus sign when b is negative, or dividing only the square root by 2a instead of the whole numerator.',
    symbols: [
      { symbol: 'a', meaning: 'Coefficient of x² (a ≠ 0)', unit: 'Real number' },
      { symbol: 'b', meaning: 'Coefficient of x', unit: 'Real number' },
      { symbol: 'c', meaning: 'Constant term', unit: 'Real number' },
      { symbol: 'b^2 - 4ac', meaning: 'Discriminant (D > 0: 2 real roots; D = 0: equal roots)', unit: 'Indicator' },
    ],
  },
  {
    id: 'math-ap-nth',
    subject: 'Mathematics',
    topic: 'Sequences & Series',
    name: 'nth Term of an Arithmetic Progression (AP)',
    latex: 'T_n = a + (n - 1)d',
    whenToUse: 'Find any specific term in a sequence that increases or decreases by a constant difference d.',
    commonTrap: 'Writing a + nd instead of a + (n − 1)d (the 10th term has 9 steps of d, not 10!).',
    symbols: [
      { symbol: 'T_n', meaning: 'The nth term', unit: 'Number' },
      { symbol: 'a', meaning: 'First term of the sequence', unit: 'Number' },
      { symbol: 'n', meaning: 'Position of the term (1, 2, 3...)', unit: 'Positive integer' },
      { symbol: 'd', meaning: 'Common difference (T₂ − T₁)', unit: 'Number' },
    ],
  },
  {
    id: 'math-ci',
    subject: 'Mathematics',
    topic: 'Commercial Arithmetic',
    name: 'Compound Interest Amount',
    latex: 'A = P\\left(1 + \\frac{r}{100}\\right)^n',
    whenToUse: 'Find total accumulated amount when interest is compounded annually over n years.',
    commonTrap: 'Reporting A as the compound interest — remember CI = A − P!',
    symbols: [
      { symbol: 'A', meaning: 'Final total amount (Principal + Interest)', unit: '₦ (Naira)' },
      { symbol: 'P', meaning: 'Principal (initial deposit/loan)', unit: '₦ (Naira)' },
      { symbol: 'r', meaning: 'Annual interest rate', unit: '% per annum' },
      { symbol: 'n', meaning: 'Number of compounding periods', unit: 'Years' },
    ],
  },
  {
    id: 'math-cosine',
    subject: 'Mathematics',
    topic: 'Trigonometry & Bearings',
    name: 'Cosine Rule',
    latex: 'a^2 = b^2 + c^2 - 2bc\\cos A',
    whenToUse: 'Use in a non-right-angled triangle when you know 2 sides and the included angle (SAS), or all 3 sides (SSS).',
    commonTrap: 'Forgetting cos A is NEGATIVE for obtuse angles (90° < A < 180°), which turns −2bc cos A into a PLUS!',
    symbols: [
      { symbol: 'a', meaning: 'Side opposite angle A', unit: 'cm / m / km' },
      { symbol: 'b, c', meaning: 'Two sides enclosing angle A', unit: 'cm / m / km' },
      { symbol: 'A', meaning: 'Included angle between sides b and c', unit: 'degrees (°)' },
    ],
  },
  {
    id: 'math-sector',
    subject: 'Mathematics',
    topic: 'Mensuration',
    name: 'Area of a Sector of a Circle',
    latex: 'A = \\frac{\\theta}{360} \\times \\pi r^2',
    whenToUse: 'Find the area of a pie-slice sector subtending angle θ at the centre of a circle of radius r.',
    commonTrap: 'Using diameter instead of radius r, or confusing sector area (πr²) with arc length (2πr).',
    symbols: [
      { symbol: 'A', meaning: 'Area of sector', unit: 'cm² or m²' },
      { symbol: '\\theta', meaning: 'Angle subtended at the centre', unit: 'degrees (°)' },
      { symbol: 'r', meaning: 'Radius of the circle', unit: 'cm or m' },
    ],
  },
  {
    id: 'math-distance',
    subject: 'Mathematics',
    topic: 'Coordinate Geometry',
    name: 'Distance Between Two Points',
    latex: 'd = \\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}',
    whenToUse: 'Calculate the straight-line length joining coordinates (x₁, y₁) and (x₂, y₂).',
    commonTrap: 'Sign slip when subtracting a negative coordinate: 3 − (−2) = 5, not 1.',
    symbols: [
      { symbol: 'd', meaning: 'Straight-line distance', unit: 'units' },
      { symbol: 'x_1, y_1', meaning: 'Coordinates of first point', unit: 'units' },
      { symbol: 'x_2, y_2', meaning: 'Coordinates of second point', unit: 'units' },
    ],
  },

  // CHEMISTRY
  {
    id: 'chem-moles',
    subject: 'Chemistry',
    topic: 'Stoichiometry & Mole Concept',
    name: 'Amount of Substance (Moles)',
    latex: 'n = \\frac{m}{M}',
    whenToUse: 'Convert between mass in grams and moles using molar mass M (g/mol).',
    commonTrap: 'Using atomic number instead of relative atomic mass (e.g., Na = 23, not 11; Cl = 35.5, not 17).',
    symbols: [
      { symbol: 'n', meaning: 'Amount of substance (moles)', unit: 'mol' },
      { symbol: 'm', meaning: 'Given mass of substance', unit: 'g (grams)' },
      { symbol: 'M', meaning: 'Molar mass (sum of relative atomic masses)', unit: 'g/mol' },
    ],
  },
  {
    id: 'chem-titration',
    subject: 'Chemistry',
    topic: 'Volumetric Analysis (Titration)',
    name: 'Acid-Base Titration Equation',
    latex: '\\frac{C_A V_A}{C_B V_B} = \\frac{n_A}{n_B}',
    whenToUse: 'Core WAEC Paper 3 & JAMB formula linking acid and base molar concentrations and volumes.',
    commonTrap: 'Flipping the mole ratio n_A/n_B — always balance the chemical equation first! (e.g., H₂SO₄ + 2NaOH gives n_A=1, n_B=2).',
    symbols: [
      { symbol: 'C_A, C_B', meaning: 'Molar concentration of acid / base', unit: 'mol/dm³' },
      { symbol: 'V_A, V_B', meaning: 'Volume of acid / base used', unit: 'cm³ (must match both sides)' },
      { symbol: 'n_A, n_B', meaning: 'Stoichiometric mole coefficients from balanced equation', unit: 'Ratio' },
    ],
  },
  {
    id: 'chem-ideal-gas',
    subject: 'Chemistry',
    topic: 'Gas Laws',
    name: 'Combined Gas Law',
    latex: '\\frac{P_1 V_1}{T_1} = \\frac{P_2 V_2}{T_2}',
    whenToUse: 'Use when a fixed mass of gas undergoes simultaneous changes in pressure, volume, and temperature.',
    commonTrap: 'Leaving temperature in °C! You MUST convert to Kelvin: T(K) = °C + 273.',
    symbols: [
      { symbol: 'P_1, P_2', meaning: 'Initial and final pressures', unit: 'atm, mmHg, or Pa (match units)' },
      { symbol: 'V_1, V_2', meaning: 'Initial and final volumes', unit: 'cm³ or dm³' },
      { symbol: 'T_1, T_2', meaning: 'Absolute temperature in Kelvin', unit: 'K (always °C + 273)' },
    ],
  },
  {
    id: 'chem-faraday',
    subject: 'Chemistry',
    topic: 'Electrolysis',
    name: "Faraday's First Law (Charge & Mass)",
    latex: 'Q = It',
    whenToUse: 'Compute total electric charge passed through an electrolyte, then divide by 96,500 C to get Faradays.',
    commonTrap: 'Leaving time t in minutes or hours instead of converting to seconds!',
    symbols: [
      { symbol: 'Q', meaning: 'Quantity of electric charge', unit: 'C (coulombs)' },
      { symbol: 'I', meaning: 'Steady electric current', unit: 'A (amperes)' },
      { symbol: 't', meaning: 'Time current flows', unit: 's (seconds)' },
    ],
  },

  // FURTHER MATHEMATICS
  {
    id: 'fm-power-diff',
    subject: 'Further Mathematics',
    topic: 'Calculus — Differentiation',
    name: 'Power Rule of Differentiation',
    latex: '\\frac{d}{dx}(ax^n) = anx^{n-1}',
    whenToUse: 'Differentiate polynomial, root, or negative-power terms quickly to find gradients and turning points.',
    commonTrap: 'Forgetting that the derivative of any standalone constant is 0, and subtracting 1 from negative powers makes them MORE negative (−2 − 1 = −3).',
    symbols: [
      { symbol: 'a', meaning: 'Constant multiplier', unit: 'Real number' },
      { symbol: 'n', meaning: 'Exponent (power of x)', unit: 'Real number' },
      { symbol: '\\frac{dy}{dx}', meaning: 'Gradient function / rate of change', unit: 'Slope' },
    ],
  },
  {
    id: 'fm-dot-product',
    subject: 'Further Mathematics',
    topic: 'Vectors in 2D/3D',
    name: 'Scalar (Dot) Product of Vectors',
    latex: '\\mathbf{a} \\cdot \\mathbf{b} = a_1 b_1 + a_2 b_2 = |\\mathbf{a}||\\mathbf{b}|\\cos\\theta',
    whenToUse: 'Find the angle between two vectors, or prove two vectors are perpendicular (dot product = 0).',
    commonTrap: 'Returning a vector instead of a scalar number — dot product ALWAYS produces a single real number.',
    symbols: [
      { symbol: 'a_1, a_2', meaning: 'i and j components of vector a', unit: 'Scalar' },
      { symbol: '|\\mathbf{a}|', meaning: 'Magnitude √(a₁² + a₂²)', unit: 'Length' },
      { symbol: '\\theta', meaning: 'Angle between vectors a and b', unit: 'degrees (°)' },
    ],
  },

  // ECONOMICS
  {
    id: 'econ-ped',
    subject: 'Economics',
    topic: 'Elasticity of Demand',
    name: 'Price Elasticity of Demand (PED)',
    latex: 'PED = \\frac{\\%\\Delta Q_d}{\\%\\Delta P} = \\frac{\\Delta Q}{Q_1} \\div \\frac{\\Delta P}{P_1}',
    whenToUse: 'Measure how strongly quantity demanded responds to a change in price (elastic if |PED| > 1; inelastic if < 1).',
    commonTrap: 'Dividing by the NEW quantity Q₂ instead of the ORIGINAL quantity Q₁.',
    symbols: [
      { symbol: '\\Delta Q', meaning: 'Change in quantity demanded (Q₂ − Q₁)', unit: 'Units' },
      { symbol: 'Q_1', meaning: 'Original quantity demanded', unit: 'Units' },
      { symbol: '\\Delta P', meaning: 'Change in price (P₂ − P₁)', unit: '₦' },
      { symbol: 'P_1', meaning: 'Original price', unit: '₦' },
    ],
  },
  {
    id: 'econ-multiplier',
    subject: 'Economics',
    topic: 'National Income',
    name: 'Keynesian Investment Multiplier',
    latex: 'k = \\frac{1}{1 - MPC} = \\frac{1}{MPS}',
    whenToUse: 'Calculate how many times an injection of investment (ΔI) multiplies total National Income (ΔY = k × ΔI).',
    commonTrap: 'Using 1/MPC instead of 1/(1 − MPC). Remember MPC + MPS = 1!',
    symbols: [
      { symbol: 'k', meaning: 'Investment multiplier', unit: 'Ratio (times)' },
      { symbol: 'MPC', meaning: 'Marginal Propensity to Consume', unit: '0 < MPC < 1' },
      { symbol: 'MPS', meaning: 'Marginal Propensity to Save (1 − MPC)', unit: '0 < MPS < 1' },
    ],
  },

  // FINANCIAL ACCOUNTING
  {
    id: 'acc-equation',
    subject: 'Financial Accounting',
    topic: 'Double Entry & Balance Sheet',
    name: 'Accounting Equation & Working Capital',
    latex: '\\text{Assets} = \\text{Capital} + \\text{Liabilities}',
    whenToUse: 'Verify balance sheet totals, find missing capital (Net Worth = Assets − Liabilities), or check Working Capital (CA − CL).',
    commonTrap: 'Classifying Bank Overdraft as a Current Asset instead of a Current Liability!',
    symbols: [
      { symbol: 'Assets', meaning: 'Resources owned (Non-current + Current)', unit: '₦' },
      { symbol: 'Capital', meaning: "Owner's equity / Net worth", unit: '₦' },
      { symbol: 'Liabilities', meaning: 'Debts owed to outsiders', unit: '₦' },
    ],
  },
  {
    id: 'acc-depreciation',
    subject: 'Financial Accounting',
    topic: 'Depreciation of Non-Current Assets',
    name: 'Straight-Line Annual Depreciation',
    latex: 'D = \\frac{\\text{Cost} - \\text{Scrap Value}}{\\text{Useful Life (years)}}',
    whenToUse: 'Calculate the equal annual depreciation charge written off each year to the Profit & Loss account.',
    commonTrap: 'Forgetting to subtract Scrap (Residual) Value before dividing by useful life.',
    symbols: [
      { symbol: 'D', meaning: 'Annual depreciation expense', unit: '₦ per year' },
      { symbol: 'Cost', meaning: 'Purchase price + installation/delivery costs', unit: '₦' },
      { symbol: 'Scrap', meaning: 'Estimated salvage value at end of life', unit: '₦' },
    ],
  },
];
