import { FORMULA_VAULT_ITEMS, type FormulaWorkedExample } from '../data/formulaVaultData';

function pickFrom<T>(arr: readonly T[], seed: number): T {
  const idx = Math.abs(Math.floor(seed)) % arr.length;
  return arr[idx];
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function buildOptions(
  correctVal: number,
  unit: string,
  distractors: number[],
  seed: number
): { options: [string, string, string, string]; correctIndex: number } {
  const fmt = (v: number) => `${Number.isInteger(v) ? v : round2(v)}${unit ? ` ${unit}` : ''}`;
  const correctStr = fmt(correctVal);
  const uniq = new Set<string>([correctStr]);
  const pool: string[] = [correctStr];
  for (const d of distractors) {
    const s = fmt(d);
    if (!uniq.has(s) && pool.length < 4) {
      uniq.add(s);
      pool.push(s);
    }
  }
  let pad = 1;
  while (pool.length < 4) {
    const fallback = fmt(round2(correctVal + pad * 3));
    if (!uniq.has(fallback)) {
      uniq.add(fallback);
      pool.push(fallback);
    }
    pad += 1;
  }
  // Deterministic shuffle based on seed
  const shift = Math.abs(Math.floor(seed)) % 4;
  const rotated = [
    pool[(0 + shift) % 4],
    pool[(1 + shift) % 4],
    pool[(2 + shift) % 4],
    pool[(3 + shift) % 4],
  ] as [string, string, string, string];
  return {
    options: rotated,
    correctIndex: rotated.indexOf(correctStr),
  };
}

/**
 * Pure deterministic parametric worked-example & self-check generator.
 * Incrementing `seed` gives the student a brand-new numerical worked example
 * and fresh check-yourself question without requiring any network call.
 */
export function generateFormulaExample(formulaId: string, seed = 0): FormulaWorkedExample {
  const s = Math.max(0, Math.floor(seed));

  switch (formulaId) {
    case 'phy-suvat-2': {
      const u = pickFrom([0, 4, 5, 6, 10], s);
      const a = pickFrom([2, 4, 6, 3], s + 1);
      const t = pickFrom([4, 5, 6, 8], s + 2);
      const ans = round2(u * t + 0.5 * a * t * t);
      const cqT = t + 2;
      const cqAns = round2(u * cqT + 0.5 * a * cqT * cqT);
      const { options, correctIndex } = buildOptions(
        cqAns,
        'm',
        [round2(u * cqT + a * cqT * cqT), round2(u * cqT + 0.5 * a * cqT), round2(cqAns + 10)],
        s + 3
      );
      return {
        seed: s,
        problem: `A car with initial velocity ${u} m/s accelerates uniformly at ${a} m/s² for ${t} s. Calculate the distance covered.`,
        given: [`u = ${u} m/s`, `a = ${a} m/s²`, `t = ${t} s`],
        steps: [
          `Write the formula: s = ut + ½at²`,
          `Substitute values: s = (${u} × ${t}) + ½ × ${a} × ${t}²`,
          `Simplify: s = ${u * t} + ${0.5 * a * t * t} = ${ans} m`,
        ],
        finalAnswer: `${ans} m`,
        checkQuestion: {
          prompt: `Using the same u = ${u} m/s and a = ${a} m/s², what distance is covered in ${cqT} s?`,
          options,
          correctIndex,
          explanation: `s = (${u})(${cqT}) + ½(${a})(${cqT}²) = ${u * cqT} + ${0.5 * a * cqT * cqT} = ${cqAns} m.`,
        },
      };
    }

    case 'phy-newton-2': {
      const m = pickFrom([1200, 800, 500, 1500, 600], s);
      const a = pickFrom([2, 3, 4, 2.5], s + 1);
      const f = round2(m * a);
      const cqA = a + 1;
      const cqF = round2(m * cqA);
      const { options, correctIndex } = buildOptions(
        cqF,
        'N',
        [round2(m / cqA), round2(m + cqA), round2(cqF * 2)],
        s + 2
      );
      return {
        seed: s,
        problem: `A net force gives a ${m} kg danfo bus an acceleration of ${a} m/s². Find the magnitude of the force.`,
        given: [`m = ${m} kg`, `a = ${a} m/s²`],
        steps: [`Apply Newton's second law: F = ma`, `Multiply: F = ${m} × ${a} = ${f} N`],
        finalAnswer: `${f} N`,
        checkQuestion: {
          prompt: `What net force gives the same ${m} kg bus an acceleration of ${cqA} m/s²?`,
          options,
          correctIndex,
          explanation: `F = ma = ${m} × ${cqA} = ${cqF} N.`,
        },
      };
    }

    case 'phy-ohm': {
      const i = pickFrom([2, 3, 4, 5, 1.5], s);
      const r = pickFrom([6, 8, 10, 12, 4], s + 1);
      const v = round2(i * r);
      const cqI = i + 1;
      const cqV = round2(cqI * r);
      const { options, correctIndex } = buildOptions(
        cqV,
        'V',
        [round2(r / cqI), round2(cqI + r), round2(cqV + 4)],
        s + 1
      );
      return {
        seed: s,
        problem: `A current of ${i} A flows through a ${r} Ω resistor. Calculate the potential difference across the resistor.`,
        given: [`I = ${i} A`, `R = ${r} Ω`],
        steps: [`Use Ohm's Law: V = IR`, `Substitute: V = ${i} × ${r} = ${v} V`],
        finalAnswer: `${v} V`,
        checkQuestion: {
          prompt: `If the current increases to ${cqI} A through the same ${r} Ω resistor, find the new voltage.`,
          options,
          correctIndex,
          explanation: `V = IR = ${cqI} × ${r} = ${cqV} V.`,
        },
      };
    }

    case 'phy-wave': {
      const f = pickFrom([250, 400, 500, 200, 300], s);
      const lam = pickFrom([1.2, 0.8, 0.6, 1.5], s + 1);
      const v = round2(f * lam);
      const cqF = f + 100;
      const cqV = round2(cqF * lam);
      const { options, correctIndex } = buildOptions(
        cqV,
        'm/s',
        [round2(cqF / lam), round2(cqV / 2), round2(cqF + lam)],
        s + 2
      );
      return {
        seed: s,
        problem: `A sound wave has frequency ${f} Hz and wavelength ${lam} m. Calculate its speed.`,
        given: [`f = ${f} Hz`, `λ = ${lam} m`],
        steps: [`Wave equation: v = fλ`, `Substitute: v = ${f} × ${lam} = ${v} m/s`],
        finalAnswer: `${v} m/s`,
        checkQuestion: {
          prompt: `Find the speed of a wave of frequency ${cqF} Hz and wavelength ${lam} m.`,
          options,
          correctIndex,
          explanation: `v = fλ = ${cqF} × ${lam} = ${cqV} m/s.`,
        },
      };
    }

    case 'phy-ke': {
      const m = pickFrom([2, 4, 6, 8, 10], s);
      const v = pickFrom([5, 6, 10, 8], s + 1);
      const ke = round2(0.5 * m * v * v);
      const cqV = v * 2;
      const cqKe = round2(0.5 * m * cqV * cqV);
      const { options, correctIndex } = buildOptions(
        cqKe,
        'J',
        [round2(ke * 2), round2(m * cqV), round2(cqKe / 2)],
        s + 3
      );
      return {
        seed: s,
        problem: `A ${m} kg football moves at ${v} m/s. Find its kinetic energy.`,
        given: [`m = ${m} kg`, `v = ${v} m/s`],
        steps: [`Formula: KE = ½mv²`, `Substitute: KE = ½ × ${m} × ${v}² = ${0.5 * m} × ${v * v} = ${ke} J`],
        finalAnswer: `${ke} J`,
        checkQuestion: {
          prompt: `If the speed of that ${m} kg object DOUBLES to ${cqV} m/s, what is its new KE?`,
          options,
          correctIndex,
          explanation: `Doubling speed quadruples KE: ½ × ${m} × ${cqV}² = ${cqKe} J (4 × ${ke} J).`,
        },
      };
    }

    case 'phy-snell': {
      const pair = pickFrom(
        [
          { i: 30, sinI: 0.5, r: 19.5, sinR: 0.333, n: 1.5 },
          { i: 45, sinI: 0.707, r: 28.1, sinR: 0.471, n: 1.5 },
          { i: 60, sinI: 0.866, r: 40.5, sinR: 0.65, n: 1.33 },
        ],
        s
      );
      const { options, correctIndex } = buildOptions(
        pair.n,
        '',
        [round2(1 / pair.n), round2(pair.sinI + pair.sinR), round2(pair.i / pair.r)],
        s + 1
      );
      return {
        seed: s,
        problem: `A ray of light strikes a transparent block at an angle of incidence i = ${pair.i}° (sin i = ${pair.sinI}) and refracts at r = ${pair.r}° (sin r = ${pair.sinR}). Calculate the refractive index n.`,
        given: [`i = ${pair.i}° (sin i = ${pair.sinI})`, `r = ${pair.r}° (sin r = ${pair.sinR})`],
        steps: [
          `Apply Snell's Law: n = sin i / sin r`,
          `Divide: n = ${pair.sinI} / ${pair.sinR} ≈ ${pair.n}`,
        ],
        finalAnswer: `n = ${pair.n}`,
        checkQuestion: {
          prompt: `What is the refractive index when sin i = ${pair.sinI} and sin r = ${pair.sinR}?`,
          options,
          correctIndex,
          explanation: `n = sin i / sin r = ${pair.sinI} / ${pair.sinR} ≈ ${pair.n}. Never divide raw angles i/r!`,
        },
      };
    }

    case 'phy-heat': {
      const m = pickFrom([2, 3, 1.5, 4], s);
      const dt = pickFrom([10, 20, 25, 30], s + 1);
      const c = 4200;
      const q = round2(m * c * dt);
      const cqDt = dt + 10;
      const cqQ = round2(m * c * cqDt);
      const { options, correctIndex } = buildOptions(
        cqQ / 1000,
        'kJ',
        [round2(q / 1000), round2((c * cqDt) / 1000), round2((cqQ * 2) / 1000)],
        s + 2
      );
      return {
        seed: s,
        problem: `Calculate the heat required to raise the temperature of ${m} kg of water (c = 4200 J kg⁻¹ K⁻¹) by ${dt} °C.`,
        given: [`m = ${m} kg`, `c = 4200 J kg⁻¹ K⁻¹`, `Δθ = ${dt} K`],
        steps: [
          `Formula: Q = mcΔθ`,
          `Substitute: Q = ${m} × 4200 × ${dt} = ${q.toLocaleString()} J (${q / 1000} kJ)`,
        ],
        finalAnswer: `${q / 1000} kJ`,
        checkQuestion: {
          prompt: `How many kJ are needed to raise ${m} kg of water by ${cqDt} °C?`,
          options,
          correctIndex,
          explanation: `Q = ${m} × 4200 × ${cqDt} = ${cqQ.toLocaleString()} J = ${cqQ / 1000} kJ.`,
        },
      };
    }

    case 'phy-mirror': {
      const pair = pickFrom(
        [
          { f: 10, u: 15, v: 30 },
          { f: 12, u: 20, v: 30 },
          { f: 6, u: 10, v: 15 },
          { f: 15, u: 20, v: 60 },
        ],
        s
      );
      const { options, correctIndex } = buildOptions(
        pair.v,
        'cm',
        [pair.u + pair.f, Math.abs(pair.u - pair.f), round2((pair.u * pair.f) / (pair.u + pair.f))],
        s + 2
      );
      return {
        seed: s,
        problem: `An object is placed ${pair.u} cm in front of a converging lens of focal length ${pair.f} cm. Find the image distance v.`,
        given: [`u = +${pair.u} cm`, `f = +${pair.f} cm`],
        steps: [
          `Formula: 1/v = 1/f − 1/u`,
          `Substitute: 1/v = 1/${pair.f} − 1/${pair.u} = (${pair.u} − ${pair.f}) / (${pair.f * pair.u}) = 1/${pair.v}`,
          `Invert both sides: v = +${pair.v} cm (real image)`,
        ],
        finalAnswer: `${pair.v} cm`,
        checkQuestion: {
          prompt: `For u = ${pair.u} cm and f = ${pair.f} cm, what is the image distance v?`,
          options,
          correctIndex,
          explanation: `v = (uf)/(u − f) = (${pair.u} × ${pair.f})/(${pair.u - pair.f}) = ${pair.v} cm.`,
        },
      };
    }

    case 'math-quadratic': {
      const pair = pickFrom(
        [
          { r1: 2, r2: 3 },
          { r1: 1, r2: 4 },
          { r1: 2, r2: 5 },
          { r1: 3, r2: 4 },
        ],
        s
      );
      const b = -(pair.r1 + pair.r2);
      const c = pair.r1 * pair.r2;
      const disc = b * b - 4 * c;
      const { options, correctIndex } = buildOptions(
        disc,
        '',
        [b * b + 4 * c, Math.abs(b) - 4 * c, disc + 4],
        s + 1
      );
      return {
        seed: s,
        problem: `Solve x² − ${Math.abs(b)}x + ${c} = 0 using the quadratic formula.`,
        given: [`a = 1`, `b = ${b}`, `c = ${c}`],
        steps: [
          `Discriminant: b² − 4ac = (${b})² − 4(1)(${c}) = ${b * b} − ${4 * c} = ${disc}`,
          `Apply formula: x = (${-b} ± √${disc}) / 2 = (${-b} ± ${Math.sqrt(disc)}) / 2`,
          `Roots: x = ${pair.r1} or x = ${pair.r2}`,
        ],
        finalAnswer: `x = ${pair.r1} or ${pair.r2}`,
        checkQuestion: {
          prompt: `What is the discriminant (b² − 4ac) of x² − ${Math.abs(b)}x + ${c} = 0?`,
          options,
          correctIndex,
          explanation: `b² − 4ac = (${b})² − 4(1)(${c}) = ${b * b} − ${4 * c} = ${disc}.`,
        },
      };
    }

    case 'math-ap-nth': {
      const a = pickFrom([3, 5, 7, 4, 2], s);
      const d = pickFrom([4, 3, 5, 6], s + 1);
      const n = pickFrom([10, 12, 15, 8], s + 2);
      const tn = a + (n - 1) * d;
      const cqN = n + 2;
      const cqTn = a + (cqN - 1) * d;
      const { options, correctIndex } = buildOptions(
        cqTn,
        '',
        [a + cqN * d, a + (cqN - 2) * d, cqN * d],
        s + 2
      );
      return {
        seed: s,
        problem: `Find the ${n}th term of the arithmetic progression whose first term is ${a} and common difference is ${d}.`,
        given: [`a = ${a}`, `d = ${d}`, `n = ${n}`],
        steps: [
          `Formula: Tₙ = a + (n − 1)d`,
          `Substitute: T_${n} = ${a} + (${n} − 1)(${d}) = ${a} + ${(n - 1) * d} = ${tn}`,
        ],
        finalAnswer: `${tn}`,
        checkQuestion: {
          prompt: `For the same AP (a = ${a}, d = ${d}), what is the ${cqN}th term?`,
          options,
          correctIndex,
          explanation: `T_${cqN} = ${a} + (${cqN - 1})(${d}) = ${cqTn}. Remember to use (n − 1), not n!`,
        },
      };
    }

    case 'math-ci': {
      const p = pickFrom([10000, 20000, 50000, 40000], s);
      const r = pickFrom([10, 5, 20], s + 1);
      const n = 2;
      const amt = round2(p * Math.pow(1 + r / 100, n));
      const ci = round2(amt - p);
      const { options, correctIndex } = buildOptions(
        ci,
        '₦',
        [amt, round2((p * r * n) / 100), round2(ci + 500)],
        s + 1
      );
      return {
        seed: s,
        problem: `Calculate the compound amount and compound interest on ₦${p.toLocaleString()} invested for ${n} years at ${r}% per annum.`,
        given: [`P = ₦${p.toLocaleString()}`, `r = ${r}%`, `n = ${n} years`],
        steps: [
          `A = P(1 + r/100)ⁿ = ${p}(1 + ${r / 100})² = ${p} × ${round2(Math.pow(1 + r / 100, 2))}`,
          `Total Amount A = ₦${amt.toLocaleString()}`,
          `Compound Interest = A − P = ₦${ci.toLocaleString()}`,
        ],
        finalAnswer: `A = ₦${amt.toLocaleString()} (CI = ₦${ci.toLocaleString()})`,
        checkQuestion: {
          prompt: `What is the Compound Interest (CI = A − P) alone on ₦${p.toLocaleString()} at ${r}% for 2 years?`,
          options,
          correctIndex,
          explanation: `CI = A − P = ₦${amt.toLocaleString()} − ₦${p.toLocaleString()} = ₦${ci.toLocaleString()}.`,
        },
      };
    }

    case 'math-cosine': {
      // cos(60°) = 0.5 makes clean numbers!
      const b = pickFrom([6, 8, 10, 4], s);
      const c = pickFrom([8, 10, 6, 12], s + 1);
      const aSq = b * b + c * c - b * c;
      const a = round2(Math.sqrt(aSq));
      const { options, correctIndex } = buildOptions(
        aSq,
        '',
        [b * b + c * c, b * b + c * c + b * c, b * b + c * c - 2 * b * c],
        s + 2
      );
      return {
        seed: s,
        problem: `In △ABC, b = ${b} cm, c = ${c} cm, and included angle A = 60°. Find a² and side a.`,
        given: [`b = ${b} cm`, `c = ${c} cm`, `cos 60° = 0.5`],
        steps: [
          `a² = b² + c² − 2bc cos A`,
          `a² = ${b}² + ${c}² − 2(${b})(${c})(0.5) = ${b * b} + ${c * c} − ${b * c} = ${aSq}`,
          `a = √${aSq} ≈ ${a} cm`,
        ],
        finalAnswer: `a ≈ ${a} cm`,
        checkQuestion: {
          prompt: `For b = ${b}, c = ${c}, and angle A = 60°, what is the exact value of a²?`,
          options,
          correctIndex,
          explanation: `a² = ${b * b} + ${c * c} − 2(${b})(${c})(0.5) = ${aSq}.`,
        },
      };
    }

    case 'math-sector': {
      const r = pickFrom([7, 14, 21], s);
      const theta = pickFrom([60, 90, 120, 45], s + 1);
      const area = round2((theta / 360) * (22 / 7) * r * r);
      const { options, correctIndex } = buildOptions(
        area,
        'cm²',
        [round2((theta / 360) * 2 * (22 / 7) * r), round2((22 / 7) * r * r), round2(area * 2)],
        s + 1
      );
      return {
        seed: s,
        problem: `Find the area of a sector of radius ${r} cm subtending ${theta}° at the centre (take π = 22/7).`,
        given: [`r = ${r} cm`, `θ = ${theta}°`, `π = 22/7`],
        steps: [
          `A = (θ / 360) × πr²`,
          `A = (${theta} / 360) × (22/7) × ${r} × ${r} = ${area} cm²`,
        ],
        finalAnswer: `${area} cm²`,
        checkQuestion: {
          prompt: `What is the area of this sector (r = ${r} cm, θ = ${theta}°)?`,
          options,
          correctIndex,
          explanation: `A = (${theta}/360) × (22/7) × ${r}² = ${area} cm².`,
        },
      };
    }

    case 'math-distance': {
      const trip = pickFrom(
        [
          { x1: 1, y1: 2, x2: 4, y2: 6, d: 5 },
          { x1: -2, y1: 1, x2: 4, y2: 9, d: 10 },
          { x1: 2, y1: -3, x2: 7, y2: 9, d: 13 },
          { x1: -1, y1: -2, x2: 7, y2: 4, d: 10 },
        ],
        s
      );
      const dx = trip.x2 - trip.x1;
      const dy = trip.y2 - trip.y1;
      const { options, correctIndex } = buildOptions(
        trip.d,
        'units',
        [dx + dy, dx * dx + dy * dy, Math.abs(dx - dy) + 2],
        s + 1
      );
      return {
        seed: s,
        problem: `Find the distance between points P(${trip.x1}, ${trip.y1}) and Q(${trip.x2}, ${trip.y2}).`,
        given: [`(x₁, y₁) = (${trip.x1}, ${trip.y1})`, `(x₂, y₂) = (${trip.x2}, ${trip.y2})`],
        steps: [
          `Δx = ${trip.x2} − (${trip.x1}) = ${dx}; Δy = ${trip.y2} − (${trip.y1}) = ${dy}`,
          `d = √(${dx}² + ${dy}²) = √(${dx * dx} + ${dy * dy}) = √${dx * dx + dy * dy} = ${trip.d}`,
        ],
        finalAnswer: `${trip.d} units`,
        checkQuestion: {
          prompt: `What is the straight-line distance from P(${trip.x1}, ${trip.y1}) to Q(${trip.x2}, ${trip.y2})?`,
          options,
          correctIndex,
          explanation: `d = √(${dx}² + ${dy}²) = √${dx * dx + dy * dy} = ${trip.d} units.`,
        },
      };
    }

    case 'chem-moles': {
      const sub = pickFrom(
        [
          { name: 'CaCO₃', M: 100, mass: 25 },
          { name: 'NaOH', M: 40, mass: 20 },
          { name: 'H₂SO₄', M: 98, mass: 49 },
          { name: 'Na₂CO₃', M: 106, mass: 53 },
        ],
        s
      );
      const n = round2(sub.mass / sub.M);
      const cqMass = sub.mass * 2;
      const cqN = round2(cqMass / sub.M);
      const { options, correctIndex } = buildOptions(
        cqN,
        'mol',
        [round2(sub.M / cqMass), round2(cqN * 2), round2(n)],
        s + 1
      );
      return {
        seed: s,
        problem: `How many moles are present in ${sub.mass} g of ${sub.name}? (Molar mass M = ${sub.M} g/mol)`,
        given: [`m = ${sub.mass} g`, `M = ${sub.M} g/mol`],
        steps: [`Formula: n = m / M`, `n = ${sub.mass} / ${sub.M} = ${n} mol`],
        finalAnswer: `${n} mol`,
        checkQuestion: {
          prompt: `How many moles are in ${cqMass} g of ${sub.name} (M = ${sub.M} g/mol)?`,
          options,
          correctIndex,
          explanation: `n = m / M = ${cqMass} / ${sub.M} = ${cqN} mol.`,
        },
      };
    }

    case 'chem-titration': {
      const va = pickFrom([20, 25, 15], s);
      const cb = pickFrom([0.1, 0.2, 0.15], s + 1);
      const vb = 25;
      // H2SO4 + 2NaOH -> nA=1, nB=2
      const ca = round2((cb * vb * 1) / (va * 2));
      const { options, correctIndex } = buildOptions(
        ca,
        'mol/dm³',
        [round2(ca * 2), round2(ca * 4), round2(cb)],
        s + 2
      );
      return {
        seed: s,
        problem: `${va} cm³ of H₂SO₄ completely neutralises ${vb} cm³ of ${cb} mol/dm³ NaOH (H₂SO₄ + 2NaOH → Na₂SO₄ + 2H₂O). Find the molar concentration of the acid C_A.`,
        given: [`V_A = ${va} cm³`, `V_B = ${vb} cm³`, `C_B = ${cb} mol/dm³`, `n_A = 1, n_B = 2`],
        steps: [
          `C_A V_A / (C_B V_B) = n_A / n_B = 1 / 2`,
          `C_A = (C_B × V_B × 1) / (V_A × 2) = (${cb} × ${vb}) / (${va} × 2) = ${ca} mol/dm³`,
        ],
        finalAnswer: `${ca} mol/dm³`,
        checkQuestion: {
          prompt: `For this dibasic acid titration (n_A=1, n_B=2), what is C_A?`,
          options,
          correctIndex,
          explanation: `Because 1 mol H₂SO₄ neutralises 2 mol NaOH, C_A = (${cb}×${vb})/(2×${va}) = ${ca} mol/dm³.`,
        },
      };
    }

    case 'chem-ideal-gas': {
      const v1 = pickFrom([300, 200, 400], s);
      const t1C = 27; // 300 K
      const t2C = pickFrom([127, 327, 77], s + 1); // 400 K, 600 K, 350 K
      const t1 = t1C + 273;
      const t2 = t2C + 273;
      const v2 = round2((v1 * t2) / t1);
      const { options, correctIndex } = buildOptions(
        v2,
        'cm³',
        [round2((v1 * t2C) / t1C), round2((v1 * t1) / t2), round2(v2 + 50)],
        s + 1
      );
      return {
        seed: s,
        problem: `A fixed mass of gas occupies ${v1} cm³ at ${t1C}°C. At constant pressure, what volume will it occupy at ${t2C}°C?`,
        given: [`V₁ = ${v1} cm³`, `T₁ = ${t1C} + 273 = ${t1} K`, `T₂ = ${t2C} + 273 = ${t2} K`],
        steps: [
          `Convert °C to Kelvin first! T₁ = ${t1} K, T₂ = ${t2} K`,
          `At constant P: V₂ = V₁ × (T₂ / T₁) = ${v1} × (${t2} / ${t1}) = ${v2} cm³`,
        ],
        finalAnswer: `${v2} cm³`,
        checkQuestion: {
          prompt: `What is the final volume V₂ at ${t2C}°C (remember to convert to Kelvin)?`,
          options,
          correctIndex,
          explanation: `V₂ = ${v1} × (${t2}/${t1}) = ${v2} cm³. Using Celsius directly is the #1 exam trap.`,
        },
      };
    }

    case 'chem-faraday': {
      const i = pickFrom([2, 3, 5, 4], s);
      const mins = pickFrom([10, 15, 20, 30], s + 1);
      const secs = mins * 60;
      const q = i * secs;
      const { options, correctIndex } = buildOptions(
        q,
        'C',
        [i * mins, round2(q / 2), q + 600],
        s + 2
      );
      return {
        seed: s,
        problem: `A steady current of ${i} A is passed through copper(II) sulfate solution for ${mins} minutes. Calculate the total charge passed.`,
        given: [`I = ${i} A`, `t = ${mins} min = ${mins} × 60 = ${secs} s`],
        steps: [
          `Convert minutes to seconds: t = ${mins} × 60 = ${secs} s`,
          `Q = It = ${i} × ${secs} = ${q.toLocaleString()} C`,
        ],
        finalAnswer: `${q.toLocaleString()} C`,
        checkQuestion: {
          prompt: `How many coulombs of charge flow when ${i} A passes for ${mins} minutes?`,
          options,
          correctIndex,
          explanation: `Q = It = ${i} × (${mins} × 60) = ${q.toLocaleString()} C.`,
        },
      };
    }

    case 'fm-power-diff': {
      const a = pickFrom([3, 4, 5, 2], s);
      const n = pickFrom([3, 4, 5, 2], s + 1);
      const xVal = pickFrom([2, 1, 3], s + 2);
      const grad = a * n * Math.pow(xVal, n - 1);
      const { options, correctIndex } = buildOptions(
        grad,
        '',
        [a * Math.pow(xVal, n), a * n * Math.pow(xVal, n), grad + a],
        s + 1
      );
      return {
        seed: s,
        problem: `Given y = ${a}x^${n}, find dy/dx and evaluate the gradient at x = ${xVal}.`,
        given: [`a = ${a}`, `n = ${n}`, `x = ${xVal}`],
        steps: [
          `Power rule: dy/dx = (${a} × ${n})x^(${n} − 1) = ${a * n}x^${n - 1}`,
          `At x = ${xVal}: dy/dx = ${a * n} × (${xVal})^${n - 1} = ${grad}`,
        ],
        finalAnswer: `dy/dx = ${a * n}x^${n - 1}; gradient = ${grad}`,
        checkQuestion: {
          prompt: `What is the numerical gradient of y = ${a}x^${n} at x = ${xVal}?`,
          options,
          correctIndex,
          explanation: `dy/dx = ${a * n}x^${n - 1}. Substituting x = ${xVal} gives ${grad}.`,
        },
      };
    }

    case 'fm-dot-product': {
      const a1 = pickFrom([2, 3, 4, 5], s);
      const a2 = pickFrom([1, -2, 3, -1], s + 1);
      const b1 = pickFrom([3, 2, -1, 4], s + 2);
      const b2 = pickFrom([4, 3, 2, 5], s + 3);
      const dot = a1 * b1 + a2 * b2;
      const { options, correctIndex } = buildOptions(
        dot,
        '',
        [a1 * b2 + a2 * b1, a1 * b1 - a2 * b2, dot + 4],
        s + 1
      );
      return {
        seed: s,
        problem: `Find the dot product of vectors a = (${a1}i + ${a2}j) and b = (${b1}i + ${b2}j).`,
        given: [`a = (${a1}, ${a2})`, `b = (${b1}, ${b2})`],
        steps: [
          `a · b = a₁b₁ + a₂b₂`,
          `a · b = (${a1})(${b1}) + (${a2})(${b2}) = ${a1 * b1} + (${a2 * b2}) = ${dot}`,
        ],
        finalAnswer: `${dot}`,
        checkQuestion: {
          prompt: `Compute a · b for a = (${a1}, ${a2}) and b = (${b1}, ${b2}).`,
          options,
          correctIndex,
          explanation: `Multiply matching components and sum: (${a1}×${b1}) + (${a2}×${b2}) = ${dot}.`,
        },
      };
    }

    case 'econ-ped': {
      const p1 = pickFrom([100, 200, 50], s);
      const p2 = p1 * 1.2; // +20%
      const q1 = pickFrom([100, 50, 200], s + 1);
      const dropPct = pickFrom([40, 30, 10], s + 2);
      const q2 = q1 * (1 - dropPct / 100);
      const ped = round2(dropPct / 20);
      const { options, correctIndex } = buildOptions(
        ped,
        '',
        [round2(20 / dropPct), round2(ped + 1), round2(ped * 2)],
        s + 2
      );
      return {
        seed: s,
        problem: `When the price of garri rises from ₦${p1} to ₦${p2}, weekly quantity demanded falls from ${q1} to ${q2} bags. Calculate the magnitude of PED.`,
        given: [`P₁ = ₦${p1}, P₂ = ₦${p2} (+20%)`, `Q₁ = ${q1}, Q₂ = ${q2} (−${dropPct}%)`],
        steps: [
          `%ΔP = (${p2} − ${p1}) / ${p1} × 100 = +20%`,
          `%ΔQ = (${q2} − ${q1}) / ${q1} × 100 = −${dropPct}%`,
          `|PED| = ${dropPct}% / 20% = ${ped} (${ped > 1 ? 'Elastic' : ped < 1 ? 'Inelastic' : 'Unitary'})`,
        ],
        finalAnswer: `|PED| = ${ped}`,
        checkQuestion: {
          prompt: `What is the absolute Price Elasticity of Demand (|PED|) in this scenario?`,
          options,
          correctIndex,
          explanation: `|PED| = |%ΔQ / %ΔP| = ${dropPct} / 20 = ${ped}.`,
        },
      };
    }

    case 'econ-multiplier': {
      const mpc = pickFrom([0.8, 0.75, 0.5, 0.6], s);
      const k = round2(1 / (1 - mpc));
      const dI = pickFrom([100, 200, 50], s + 1);
      const dY = round2(k * dI);
      const { options, correctIndex } = buildOptions(
        dY,
        '₦m',
        [round2(dI / mpc), round2(dI * (1 - mpc)), round2(dY / 2)],
        s + 1
      );
      return {
        seed: s,
        problem: `In an economy where MPC = ${mpc}, government increases investment by ₦${dI}m. Find the multiplier k and total change in National Income ΔY.`,
        given: [`MPC = ${mpc}`, `MPS = 1 − ${mpc} = ${round2(1 - mpc)}`, `ΔI = ₦${dI}m`],
        steps: [
          `k = 1 / (1 − MPC) = 1 / ${round2(1 - mpc)} = ${k}`,
          `ΔY = k × ΔI = ${k} × ₦${dI}m = ₦${dY}m`,
        ],
        finalAnswer: `k = ${k}; ΔY = ₦${dY}m`,
        checkQuestion: {
          prompt: `With MPC = ${mpc} and ΔI = ₦${dI}m, what is the total increase in National Income (ΔY)?`,
          options,
          correctIndex,
          explanation: `k = 1/(1 − ${mpc}) = ${k}, so ΔY = ${k} × ₦${dI}m = ₦${dY}m.`,
        },
      };
    }

    case 'acc-equation': {
      const assets = pickFrom([850000, 1200000, 640000, 950000], s);
      const liab = pickFrom([250000, 420000, 190000, 310000], s + 1);
      const capital = assets - liab;
      const { options, correctIndex } = buildOptions(
        capital,
        '₦',
        [assets + liab, capital - 50000, liab],
        s + 2
      );
      return {
        seed: s,
        problem: `A trader has Total Assets of ₦${assets.toLocaleString()} and Total Liabilities of ₦${liab.toLocaleString()}. Calculate the owner's Capital (Net Worth).`,
        given: [`Assets = ₦${assets.toLocaleString()}`, `Liabilities = ₦${liab.toLocaleString()}`],
        steps: [
          `Rearrange Assets = Capital + Liabilities`,
          `Capital = ₦${assets.toLocaleString()} − ₦${liab.toLocaleString()} = ₦${capital.toLocaleString()}`,
        ],
        finalAnswer: `₦${capital.toLocaleString()}`,
        checkQuestion: {
          prompt: `What is the owner's Capital when Assets = ₦${assets.toLocaleString()} and Liabilities = ₦${liab.toLocaleString()}?`,
          options,
          correctIndex,
          explanation: `Capital = Assets − Liabilities = ₦${capital.toLocaleString()}.`,
        },
      };
    }

    case 'acc-depreciation':
    default: {
      const cost = pickFrom([500000, 800000, 650000, 1000000], s);
      const scrap = pickFrom([50000, 100000, 50000, 200000], s + 1);
      const life = pickFrom([5, 4, 10], s + 2);
      const dep = round2((cost - scrap) / life);
      const { options, correctIndex } = buildOptions(
        dep,
        '₦/yr',
        [round2(cost / life), round2((cost + scrap) / life), round2(dep * 2)],
        s + 1
      );
      return {
        seed: s,
        problem: `A delivery van costs ₦${cost.toLocaleString()} with an estimated scrap value of ₦${scrap.toLocaleString()} after ${life} years. Find the annual straight-line depreciation.`,
        given: [`Cost = ₦${cost.toLocaleString()}`, `Scrap = ₦${scrap.toLocaleString()}`, `Useful life = ${life} yrs`],
        steps: [
          `Depreciable amount = ₦${cost.toLocaleString()} − ₦${scrap.toLocaleString()} = ₦${(cost - scrap).toLocaleString()}`,
          `Annual Depreciation = ₦${(cost - scrap).toLocaleString()} ÷ ${life} = ₦${dep.toLocaleString()}/year`,
        ],
        finalAnswer: `₦${dep.toLocaleString()} / year`,
        checkQuestion: {
          prompt: `What is the annual straight-line depreciation charge for this asset?`,
          options,
          correctIndex,
          explanation: `D = (Cost − Scrap) / Life = (${cost.toLocaleString()} − ${scrap.toLocaleString()}) / ${life} = ₦${dep.toLocaleString()}/yr.`,
        },
      };
    }
  }
}

export function listFormulaSubjects(): string[] {
  return Array.from(new Set(FORMULA_VAULT_ITEMS.map((f) => f.subject)));
}
