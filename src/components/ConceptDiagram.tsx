import React, { useEffect, useState } from 'react';
import { Maximize2, X } from 'lucide-react';

interface ConceptDiagramProps {
  skillId: string;
  diagramNote?: string | null;
}

export const ConceptDiagram: React.FC<ConceptDiagramProps> = ({ skillId, diagramNote }) => {
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomed(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomed]);

  const renderSvg = () => {
    if (skillId === 'phy_kinematics_distance' || skillId === 'phy_accel_definition') {
      return (
        <figure className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-4 space-y-2 [&_svg]:rounded-lg [&_svg]:bg-slate-50 [&_svg]:p-2">
          <figcaption className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Visual diagram: Velocity–Time Graph (Distance = Area of Triangle, not Rectangle)
          </figcaption>
          <svg
            viewBox="0 0 360 175"
            className="w-full max-w-md h-auto"
            role="img"
            aria-label="Velocity versus time graph comparing triangular area of uniform acceleration with rectangular constant-speed area"
          >
            {/* Dashed rectangle for v * t mistake */}
            <rect
              x="56"
              y="32"
              width="210"
              height="108"
              fill="none"
              stroke="#B45309"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            {/* Shaded triangle for 1/2 (u+v) t */}
            <polygon
              points="56,140 266,32 266,140"
              fill="#D1FAE5"
              stroke="#0B6E4F"
              strokeWidth="2.5"
            />
            {/* Axes */}
            <line x1="56" y1="20" x2="56" y2="140" stroke="#0F172A" strokeWidth="2" />
            <line x1="56" y1="140" x2="310" y2="140" stroke="#0F172A" strokeWidth="2" />
            {/* Labels */}
            <text x="12" y="36" fontSize="11" fontWeight="700" fill="#0F172A">
              v (m/s)
            </text>
            <text x="36" y="144" fontSize="11" fontWeight="700" fill="#0F172A">
              u=0
            </text>
            <text x="262" y="158" fontSize="11" fontWeight="700" fill="#0F172A">
              t (s)
            </text>
            <text x="150" y="114" fontSize="12" fontWeight="700" fill="#065F46">
              Area = ½ × v × t
            </text>
            <text x="68" y="52" fontSize="10" fontWeight="600" fill="#92400E">
              Dashed box = v × t (2× too large)
            </text>
            <text x="274" y="88" fontSize="10" fontWeight="600" fill="#0B6E4F">
              Slope = a
            </text>
          </svg>
        </figure>
      );
    }

    if (skillId === 'phy_circuits_ohm') {
      return (
        <figure className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-4 space-y-2 [&_svg]:rounded-lg [&_svg]:bg-slate-50 [&_svg]:p-2">
          <figcaption className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Visual diagram: Series (R = R₁ + R₂) vs Parallel (1/R = 1/R₁ + 1/R₂)
          </figcaption>
          <svg
            viewBox="0 0 380 150"
            className="w-full max-w-md h-auto"
            role="img"
            aria-label="Schematic comparing resistors in series versus resistors in parallel"
          >
            {/* Series panel */}
            <text x="16" y="20" fontSize="11" fontWeight="700" fill="#0F172A">
              Series: one lane (R adds)
            </text>
            <line x1="16" y1="74" x2="46" y2="74" stroke="#0F172A" strokeWidth="2" />
            <rect x="46" y="62" width="44" height="24" rx="4" fill="#FFFFFF" stroke="#0B6E4F" strokeWidth="2" />
            <text x="61" y="78" fontSize="11" fontWeight="700" fill="#065F46">
              R₁
            </text>
            <line x1="90" y1="74" x2="112" y2="74" stroke="#0F172A" strokeWidth="2" />
            <rect x="112" y="62" width="44" height="24" rx="4" fill="#FFFFFF" stroke="#0B6E4F" strokeWidth="2" />
            <text x="127" y="78" fontSize="11" fontWeight="700" fill="#065F46">
              R₂
            </text>
            <line x1="156" y1="74" x2="178" y2="74" stroke="#0F172A" strokeWidth="2" />
            <text x="20" y="118" fontSize="11" fontWeight="600" fill="#334155">
              Same current I · Rₜ = R₁ + R₂
            </text>

            {/* Divider */}
            <line x1="192" y1="14" x2="192" y2="136" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="3 3" />

            {/* Parallel panel */}
            <text x="206" y="20" fontSize="11" fontWeight="700" fill="#0F172A">
              Parallel: two lanes (R drops)
            </text>
            <line x1="206" y1="74" x2="232" y2="74" stroke="#0F172A" strokeWidth="2" />
            <line x1="232" y1="48" x2="232" y2="100" stroke="#0F172A" strokeWidth="2" />
            <line x1="232" y1="48" x2="262" y2="48" stroke="#0F172A" strokeWidth="2" />
            <rect x="262" y="36" width="48" height="24" rx="4" fill="#D1FAE5" stroke="#0B6E4F" strokeWidth="2" />
            <text x="279" y="52" fontSize="11" fontWeight="700" fill="#065F46">
              R₁
            </text>
            <line x1="310" y1="48" x2="338" y2="48" stroke="#0F172A" strokeWidth="2" />

            <line x1="232" y1="100" x2="262" y2="100" stroke="#0F172A" strokeWidth="2" />
            <rect x="262" y="88" width="48" height="24" rx="4" fill="#D1FAE5" stroke="#0B6E4F" strokeWidth="2" />
            <text x="279" y="104" fontSize="11" fontWeight="700" fill="#065F46">
              R₂
            </text>
            <line x1="310" y1="100" x2="338" y2="100" stroke="#0F172A" strokeWidth="2" />
            <line x1="338" y1="48" x2="338" y2="100" stroke="#0F172A" strokeWidth="2" />
            <line x1="338" y1="74" x2="366" y2="74" stroke="#0F172A" strokeWidth="2" />
            <text x="206" y="132" fontSize="11" fontWeight="600" fill="#334155">
              Same voltage V · Rₜ &lt; min(R₁,R₂)
            </text>
          </svg>
        </figure>
      );
    }

    if (skillId === 'math_trig_bearings') {
      return (
        <figure className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-4 space-y-2 [&_svg]:rounded-lg [&_svg]:bg-slate-50 [&_svg]:p-2">
          <figcaption className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Visual diagram: Three-Figure Bearing (Always clockwise from North 000°)
          </figcaption>
          <svg
            viewBox="0 0 260 170"
            className="w-full max-w-xs h-auto"
            role="img"
            aria-label="Compass diagram illustrating clockwise three-figure bearing measured from North"
          >
            <circle cx="115" cy="88" r="56" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
            {/* N-S and E-W axes */}
            <line x1="115" y1="22" x2="115" y2="154" stroke="#64748B" strokeWidth="1.5" />
            <line x1="49" y1="88" x2="181" y2="88" stroke="#64748B" strokeWidth="1.5" />
            {/* Bearing ray (e.g. 130 deg) */}
            <line x1="115" y1="88" x2="158" y2="124" stroke="#0B6E4F" strokeWidth="2.5" />
            {/* Clockwise arc from North */}
            <path
              d="M 115 58 A 30 30 0 0 1 138 107"
              fill="none"
              stroke="#B45309"
              strokeWidth="2.5"
            />
            <text x="110" y="16" fontSize="12" fontWeight="700" fill="#0F172A">
              N (000°)
            </text>
            <text x="186" y="92" fontSize="11" fontWeight="700" fill="#475569">
              E (090°)
            </text>
            <text x="108" y="167" fontSize="11" fontWeight="700" fill="#475569">
              S (180°)
            </text>
            <text x="10" y="92" fontSize="11" fontWeight="700" fill="#475569">
              W (270°)
            </text>
            <text x="148" y="64" fontSize="10" fontWeight="700" fill="#92400E">
              Clockwise θ
            </text>
          </svg>
        </figure>
      );
    }

    if (skillId === 'bio_osmosis_transport') {
      return (
        <figure className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-4 space-y-2 [&_svg]:rounded-lg [&_svg]:bg-slate-50 [&_svg]:p-2">
          <figcaption className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Visual diagram: Osmosis (Water moves from dilute to concentrated across membrane)
          </figcaption>
          <svg
            viewBox="0 0 360 135"
            className="w-full max-w-md h-auto"
            role="img"
            aria-label="Osmosis diagram showing water molecules moving across a selectively permeable membrane from dilute to concentrated solution"
          >
            <rect x="16" y="22" width="145" height="90" rx="8" fill="#EFF6FF" stroke="#93C5FD" strokeWidth="1.5" />
            <rect x="199" y="22" width="145" height="90" rx="8" fill="#FEF3C7" stroke="#FCD34D" strokeWidth="1.5" />
            {/* Membrane */}
            <line x1="180" y1="16" x2="180" y2="118" stroke="#0B6E4F" strokeWidth="4" strokeDasharray="8 5" />
            {/* Arrows */}
            <line x1="128" y1="68" x2="225" y2="68" stroke="#0B6E4F" strokeWidth="3" />
            <polygon points="225,62 237,68 225,74" fill="#0B6E4F" />
            <text x="26" y="42" fontSize="11" fontWeight="700" fill="#1E3A8A">
              Dilute (Hypotonic)
            </text>
            <text x="26" y="58" fontSize="10" fill="#1E40AF">
              Higher water potential
            </text>
            <text x="208" y="42" fontSize="11" fontWeight="700" fill="#92400E">
              Concentrated (Hypertonic)
            </text>
            <text x="208" y="58" fontSize="10" fill="#B45309">
              Lower water potential
            </text>
            <text x="115" y="102" fontSize="10" fontWeight="700" fill="#065F46">
              Net H₂O flow →
            </text>
          </svg>
        </figure>
      );
    }

    if (skillId === 'econ_demand_elasticity') {
      return (
        <figure className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-4 space-y-2 [&_svg]:rounded-lg [&_svg]:bg-slate-50 [&_svg]:p-2">
          <figcaption className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Visual diagram: Price Elasticity of Demand (Flat = Elastic, Steep = Inelastic)
          </figcaption>
          <svg
            viewBox="0 0 340 160"
            className="w-full max-w-md h-auto"
            role="img"
            aria-label="Demand curves comparing steep inelastic demand against flatter elastic demand"
          >
            <line x1="48" y1="18" x2="48" y2="132" stroke="#0F172A" strokeWidth="2" />
            <line x1="48" y1="132" x2="310" y2="132" stroke="#0F172A" strokeWidth="2" />
            {/* Steep inelastic */}
            <line x1="92" y1="26" x2="132" y2="122" stroke="#B45309" strokeWidth="2.5" />
            {/* Flatter elastic */}
            <line x1="68" y1="68" x2="278" y2="112" stroke="#0B6E4F" strokeWidth="2.5" />
            <text x="10" y="28" fontSize="11" fontWeight="700" fill="#0F172A">
              Price
            </text>
            <text x="260" y="150" fontSize="11" fontWeight="700" fill="#0F172A">
              Quantity
            </text>
            <text x="110" y="42" fontSize="10" fontWeight="700" fill="#92400E">
              Inelastic (|PED| &lt; 1, steep)
            </text>
            <text x="176" y="92" fontSize="10" fontWeight="700" fill="#065F46">
              Elastic (|PED| &gt; 1, flatter)
            </text>
          </svg>
        </figure>
      );
    }

    if (skillId === 'phy_optics_modern') {
      return (
        <figure className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-4 space-y-2 [&_svg]:rounded-lg [&_svg]:bg-slate-50 [&_svg]:p-2">
          <figcaption className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Visual diagram: Radioactive Half-Life Decay Curve (N = N₀ × (½)ⁿ)
          </figcaption>
          <svg
            viewBox="0 0 380 165"
            className="w-full max-w-md h-auto"
            role="img"
            aria-label="Exponential half-life decay curve halving from N0 to one half, one quarter, and one eighth across 3 half-lives"
          >
            <line x1="52" y1="18" x2="52" y2="136" stroke="#0F172A" strokeWidth="2" />
            <line x1="52" y1="136" x2="345" y2="136" stroke="#0F172A" strokeWidth="2" />
            <path
              d="M 52 28 Q 105 74, 140 82 T 228 109 T 316 122"
              fill="none"
              stroke="#0B6E4F"
              strokeWidth="2.5"
            />
            {[
              { x: 52, y: 28, lbl: 'N₀' },
              { x: 140, y: 82, lbl: '½N₀' },
              { x: 228, y: 109, lbl: '¼N₀' },
              { x: 316, y: 122, lbl: '⅛N₀' },
            ].map((pt, i) => (
              <g key={pt.lbl}>
                <line x1={pt.x} y1={pt.y} x2={pt.x} y2="136" stroke="#CBD5E1" strokeDasharray="3 3" />
                <circle cx={pt.x} cy={pt.y} r="4.5" fill="#0B6E4F" />
                <text x={pt.x + 6} y={pt.y - 4} fontSize="10" fontWeight="700" fill="#065F46">
                  {pt.lbl}
                </text>
                <text x={pt.x - 8} y="152" fontSize="10" fontWeight="600" fill="#334155">
                  {i === 0 ? '0' : `${i}T½`}
                </text>
              </g>
            ))}
            <text x="10" y="30" fontSize="10" fontWeight="700" fill="#0F172A">
              Mass
            </text>
            <text x="180" y="42" fontSize="10" fontWeight="600" fill="#92400E">
              Decayed = N₀ − Remaining
            </text>
          </svg>
        </figure>
      );
    }

    if (skillId === 'acct_ledger_trial_balance' || skillId === 'acct_depreciation_final_accounts') {
      return (
        <figure className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-4 space-y-2 [&_svg]:rounded-lg [&_svg]:bg-slate-50 [&_svg]:p-2">
          <figcaption className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Visual diagram: Double-Entry T-Account Rule (DEAD on Debit · CLIC on Credit)
          </figcaption>
          <svg
            viewBox="0 0 380 140"
            className="w-full max-w-md h-auto"
            role="img"
            aria-label="Accounting T-account showing Debit increases Drawings, Expenses, Assets and Credit increases Liabilities, Income, Capital"
          >
            <rect x="14" y="14" width="352" height="114" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
            <line x1="28" y1="42" x2="352" y2="42" stroke="#0F172A" strokeWidth="2.5" />
            <line x1="190" y1="42" x2="190" y2="118" stroke="#0F172A" strokeWidth="2.5" />
            <text x="34" y="33" fontSize="12" fontWeight="700" fill="#0B6E4F">
              Dr (Debit — DEAD)
            </text>
            <text x="206" y="33" fontSize="12" fontWeight="700" fill="#92400E">
              Cr (Credit — CLIC)
            </text>
            <text x="34" y="64" fontSize="11" fontWeight="600" fill="#0F172A">
              + Drawings
            </text>
            <text x="34" y="84" fontSize="11" fontWeight="600" fill="#0F172A">
              + Expenses / Purchases
            </text>
            <text x="34" y="104" fontSize="11" fontWeight="600" fill="#0F172A">
              + Assets (Cash, Van)
            </text>
            <text x="206" y="64" fontSize="11" fontWeight="600" fill="#0F172A">
              + Capital
            </text>
            <text x="206" y="84" fontSize="11" fontWeight="600" fill="#0F172A">
              + Liabilities (Creditors)
            </text>
            <text x="206" y="104" fontSize="11" fontWeight="600" fill="#0F172A">
              + Income / Sales
            </text>
          </svg>
        </figure>
      );
    }

    if (skillId === 'fmath_calculus_diff_int') {
      return (
        <figure className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-4 space-y-2 [&_svg]:rounded-lg [&_svg]:bg-slate-50 [&_svg]:p-2">
          <figcaption className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Visual diagram: Stationary Point (Flat tangent dy/dx = 0 · U-shape d²y/dx² &gt; 0)
          </figcaption>
          <svg
            viewBox="0 0 360 155"
            className="w-full max-w-md h-auto"
            role="img"
            aria-label="Parabola curve illustrating zero slope tangent at minimum stationary point where second derivative is positive"
          >
            <line x1="44" y1="16" x2="44" y2="132" stroke="#0F172A" strokeWidth="1.5" />
            <line x1="44" y1="132" x2="326" y2="132" stroke="#0F172A" strokeWidth="1.5" />
            <path d="M 88 26 Q 185 186, 282 26" fill="none" stroke="#0B6E4F" strokeWidth="2.5" />
            <line x1="132" y1="106" x2="238" y2="106" stroke="#B45309" strokeWidth="2" strokeDasharray="5 3" />
            <circle cx="185" cy="106" r="5" fill="#B45309" />
            <text x="148" y="96" fontSize="10" fontWeight="700" fill="#92400E">
              dy/dx = 0 (flat slope)
            </text>
            <text x="130" y="123" fontSize="10" fontWeight="700" fill="#065F46">
              Minimum: d²y/dx² &gt; 0
            </text>
            <text x="24" y="24" fontSize="11" fontWeight="700" fill="#0F172A">
              y
            </text>
            <text x="330" y="136" fontSize="11" fontWeight="700" fill="#0F172A">
              x
            </text>
          </svg>
        </figure>
      );
    }

    if (skillId === 'chem_organic_electrolysis') {
      return (
        <figure className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-4 space-y-2 [&_svg]:rounded-lg [&_svg]:bg-slate-50 [&_svg]:p-2">
          <figcaption className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Visual diagram: Electrolytic Cell (Anode = Oxidation · Cathode = Reduction)
          </figcaption>
          <svg
            viewBox="0 0 380 150"
            className="w-full max-w-md h-auto"
            role="img"
            aria-label="Electrolytic cell showing positive anode attracting anions for oxidation and negative cathode attracting cations for reduction"
          >
            <rect x="64" y="46" width="252" height="90" rx="6" fill="#EFF6FF" stroke="#93C5FD" strokeWidth="1.5" />
            {/* Battery */}
            <line x1="114" y1="20" x2="178" y2="20" stroke="#0F172A" strokeWidth="2" />
            <line x1="178" y1="10" x2="178" y2="30" stroke="#0F172A" strokeWidth="2.5" />
            <line x1="190" y1="15" x2="190" y2="25" stroke="#0F172A" strokeWidth="3.5" />
            <line x1="190" y1="20" x2="266" y2="20" stroke="#0F172A" strokeWidth="2" />
            <line x1="114" y1="20" x2="114" y2="54" stroke="#0F172A" strokeWidth="2" />
            <line x1="266" y1="20" x2="266" y2="54" stroke="#0F172A" strokeWidth="2" />
            {/* Electrodes */}
            <rect x="104" y="54" width="20" height="62" rx="3" fill="#FEF3C7" stroke="#B45309" strokeWidth="2" />
            <rect x="256" y="54" width="20" height="62" rx="3" fill="#D1FAE5" stroke="#0B6E4F" strokeWidth="2" />
            <text x="72" y="42" fontSize="10" fontWeight="700" fill="#92400E">
              + Anode (Oxidation)
            </text>
            <text x="218" y="42" fontSize="10" fontWeight="700" fill="#065F46">
              − Cathode (Reduction)
            </text>
            <text x="140" y="92" fontSize="10" fontWeight="700" fill="#1E3A8A">
              ← Anions (−) · Cations (+) →
            </text>
            <text x="134" y="124" fontSize="10" fontWeight="700" fill="#0F172A">
              Q = I × t · 1 F = 96,500 C
            </text>
          </svg>
        </figure>
      );
    }

    if (skillId === 'chem_organic_hydrocarbons') {
      return (
        <figure className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-4 space-y-2 [&_svg]:rounded-lg [&_svg]:bg-slate-50 [&_svg]:p-2">
          <figcaption className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Visual diagram: Homologous Series (Alkanes · Alkenes · Alkynes · Alkanols)
          </figcaption>
          <svg
            viewBox="0 0 380 140"
            className="w-full max-w-md h-auto"
            role="img"
            aria-label="Comparison of alkane, alkene, alkyne, and alkanol general formulas and characteristic functional groups"
          >
            <rect x="12" y="16" width="82" height="84" rx="8" fill="#ECFDF5" stroke="#0B6E4F" strokeWidth="1.5" />
            <text x="53" y="36" textAnchor="middle" fontSize="10" fontWeight="700" fill="#065F46">Alkanes</text>
            <text x="53" y="56" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0F172A">CₙH₂ₙ₊₂</text>
            <text x="53" y="74" textAnchor="middle" fontSize="9" fill="#475569">C−C single</text>
            <text x="53" y="88" textAnchor="middle" fontSize="8.5" fill="#065F46">Saturated</text>

            <rect x="103" y="16" width="82" height="84" rx="8" fill="#FEF3C7" stroke="#B45309" strokeWidth="1.5" />
            <text x="144" y="36" textAnchor="middle" fontSize="10" fontWeight="700" fill="#92400E">Alkenes</text>
            <text x="144" y="56" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0F172A">CₙH₂ₙ</text>
            <text x="144" y="74" textAnchor="middle" fontSize="9" fill="#475569">C=C double</text>
            <text x="144" y="88" textAnchor="middle" fontSize="8.5" fill="#92400E">Br₂ decolorised</text>

            <rect x="194" y="16" width="82" height="84" rx="8" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="1.5" />
            <text x="235" y="36" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1E40AF">Alkynes</text>
            <text x="235" y="56" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0F172A">CₙH₂ₙ₋₂</text>
            <text x="235" y="74" textAnchor="middle" fontSize="9" fill="#475569">C≡C triple</text>
            <text x="235" y="88" textAnchor="middle" fontSize="8.5" fill="#1E40AF">Unsaturated</text>

            <rect x="285" y="16" width="83" height="84" rx="8" fill="#F5F3FF" stroke="#6D28D9" strokeWidth="1.5" />
            <text x="326" y="36" textAnchor="middle" fontSize="10" fontWeight="700" fill="#5B21B6">Alkanols</text>
            <text x="326" y="56" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0F172A">CₙH₂ₙ₊₁OH</text>
            <text x="326" y="74" textAnchor="middle" fontSize="9" fill="#475569">−OH group</text>
            <text x="326" y="88" textAnchor="middle" fontSize="8.5" fill="#5B21B6">H-bonding</text>

            <text x="190" y="124" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0F172A">
              Consecutive homologues differ by −CH₂− (+14 g/mol)
            </text>
          </svg>
        </figure>
      );
    }

    if (skillId === 'math_probability_stats') {
      return (
        <figure className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-4 space-y-2 [&_svg]:rounded-lg [&_svg]:bg-slate-50 [&_svg]:p-2">
          <figcaption className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Visual diagram: Mean (x̄) &amp; Spread (Variance σ² = Σ(x − x̄)² ÷ N)
          </figcaption>
          <svg
            viewBox="0 0 360 135"
            className="w-full max-w-md h-auto"
            role="img"
            aria-label="Number line showing student test scores balanced around the mean with deviations squared to compute variance"
          >
            <line x1="26" y1="74" x2="334" y2="74" stroke="#0F172A" strokeWidth="2" />
            <line x1="180" y1="26" x2="180" y2="96" stroke="#0B6E4F" strokeWidth="2.5" strokeDasharray="4 3" />
            {[
              { x: 64, lbl: '12 (−6)' },
              { x: 136, lbl: '16 (−2)' },
              { x: 180, lbl: '18 (0)' },
              { x: 224, lbl: '20 (+2)' },
              { x: 296, lbl: '24 (+6)' },
            ].map((pt) => (
              <g key={pt.lbl}>
                <circle cx={pt.x} cy="74" r="5" fill={pt.x === 180 ? '#0B6E4F' : '#334155'} />
                <text x={pt.x - 18} y="100" fontSize="10" fontWeight="600" fill="#334155">
                  {pt.lbl}
                </text>
              </g>
            ))}
            <text x="148" y="20" fontSize="11" fontWeight="700" fill="#065F46">
              Mean x̄ = 18
            </text>
            <text x="58" y="124" fontSize="10" fontWeight="700" fill="#92400E">
              Square deviations so −6 and +6 don’t cancel: σ² = 80 ÷ 5 = 16
            </text>
          </svg>
        </figure>
      );
    }

    if (skillId === 'geo_map_reading_scale') {
      return (
        <figure className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-4 space-y-2 [&_svg]:rounded-lg [&_svg]:bg-slate-50 [&_svg]:p-2">
          <figcaption className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Visual diagram: Whole-Circle Bearing &amp; Back-Bearing (±180° Reversal)
          </figcaption>
          <svg
            viewBox="0 0 360 150"
            className="w-full max-w-md h-auto"
            role="img"
            aria-label="Compass diagram showing forward bearing 060 degrees from P to Q and back bearing 240 degrees from Q to P"
          >
            <line x1="90" y1="22" x2="90" y2="128" stroke="#64748B" strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="250" y1="18" x2="250" y2="124" stroke="#64748B" strokeWidth="1.5" strokeDasharray="4 3" />
            <text x="85" y="16" fontSize="11" fontWeight="700" fill="#0F172A">N</text>
            <text x="245" y="14" fontSize="11" fontWeight="700" fill="#0F172A">N</text>
            <line x1="90" y1="108" x2="250" y2="52" stroke="#0B6E4F" strokeWidth="2.5" />
            <circle cx="90" cy="108" r="5" fill="#0B6E4F" />
            <circle cx="250" cy="52" r="5" fill="#92400E" />
            <text x="72" y="124" fontSize="11" fontWeight="700" fill="#0F172A">P</text>
            <text x="260" y="56" fontSize="11" fontWeight="700" fill="#0F172A">Q</text>
            <text x="100" y="76" fontSize="10" fontWeight="700" fill="#065F46">Forward = 060°</text>
            <text x="196" y="102" fontSize="10" fontWeight="700" fill="#92400E">Back = 060° + 180° = 240°</text>
            <text x="20" y="144" fontSize="10" fontWeight="600" fill="#334155">Scale rule: RF ÷ 100,000 = km per cm</text>
          </svg>
        </figure>
      );
    }

    if (skillId === 'comp_number_systems_logic') {
      return (
        <figure className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-4 space-y-2 [&_svg]:rounded-lg [&_svg]:bg-slate-50 [&_svg]:p-2">
          <figcaption className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Visual diagram: Cascaded Logic Gate Flow &amp; Binary Place-Value Weights
          </figcaption>
          <svg
            viewBox="0 0 380 140"
            className="w-full max-w-md h-auto"
            role="img"
            aria-label="Two-stage logic circuit diagram feeding A and B into Gate 1 output X then combining with C into Gate 2 output Y"
          >
            <line x1="20" y1="34" x2="90" y2="34" stroke="#0F172A" strokeWidth="2" />
            <line x1="20" y1="62" x2="90" y2="62" stroke="#0F172A" strokeWidth="2" />
            <rect x="90" y="22" width="74" height="52" rx="8" fill="#ECFDF5" stroke="#0B6E4F" strokeWidth="2" />
            <text x="104" y="52" fontSize="11" fontWeight="700" fill="#065F46">Gate 1</text>
            <line x1="164" y1="48" x2="220" y2="48" stroke="#0B6E4F" strokeWidth="2" />
            <line x1="164" y1="84" x2="220" y2="84" stroke="#0F172A" strokeWidth="2" />
            <rect x="220" y="34" width="74" height="60" rx="8" fill="#FEF3C7" stroke="#B45309" strokeWidth="2" />
            <text x="234" y="68" fontSize="11" fontWeight="700" fill="#92400E">Gate 2</text>
            <line x1="294" y1="64" x2="345" y2="64" stroke="#0F172A" strokeWidth="2" />
            <text x="8" y="38" fontSize="11" fontWeight="700" fill="#0F172A">A</text>
            <text x="8" y="66" fontSize="11" fontWeight="700" fill="#0F172A">B</text>
            <text x="184" y="42" fontSize="10" fontWeight="700" fill="#065F46">X</text>
            <text x="148" y="88" fontSize="11" fontWeight="700" fill="#0F172A">C</text>
            <text x="350" y="68" fontSize="11" fontWeight="700" fill="#0F172A">Y</text>
            <text x="22" y="124" fontSize="10" fontWeight="600" fill="#334155">
              Binary weights: 128 · 64 · 32 · 16 · 8 · 4 · 2 · 1 (read remainders bottom→top)
            </text>
          </svg>
        </figure>
      );
    }

    if (skillId === 'irs_hadith_fiqh_ibadah') {
      return (
        <figure className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-4 space-y-2 [&_svg]:rounded-lg [&_svg]:bg-slate-50 [&_svg]:p-2">
          <figcaption className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Visual diagram: Anatomy of a Hadith (Isnad + Matn) &amp; Zakat Formula
          </figcaption>
          <svg
            viewBox="0 0 380 120"
            className="w-full max-w-md h-auto"
            role="img"
            aria-label="Diagram splitting a Hadith into Isnad chain of narrators and Matn text alongside the 2.5 percent Zakat rule"
          >
            <rect x="14" y="16" width="166" height="54" rx="8" fill="#ECFDF5" stroke="#0B6E4F" strokeWidth="1.5" />
            <text x="26" y="38" fontSize="11" fontWeight="700" fill="#065F46">Isnad (Chain)</text>
            <text x="26" y="56" fontSize="10" fill="#065F46">Narrators → Prophet (SAW)</text>
            <rect x="200" y="16" width="166" height="54" rx="8" fill="#FEF3C7" stroke="#B45309" strokeWidth="1.5" />
            <text x="212" y="38" fontSize="11" fontWeight="700" fill="#92400E">Matn (Text)</text>
            <text x="212" y="56" fontSize="10" fill="#92400E">Actual saying / ruling</text>
            <text x="184" y="48" fontSize="14" fontWeight="700" fill="#334155">+</text>
            <text x="38" y="100" fontSize="10" fontWeight="700" fill="#0F172A">
              Cash Zakat (above Nisab, 1 lunar year) = 2.5% = Eligible Savings ÷ 40
            </text>
          </svg>
        </figure>
      );
    }

    return null;
  };

  const svg = renderSvg();
  if (!svg && !diagramNote) return null;

  return (
    <div className="mt-2.5 space-y-2">
      {svg && (
        <div className="relative group">
          {svg}
          <button
            type="button"
            onClick={() => setZoomed(true)}
            aria-label="Zoom diagram"
            className="mt-2 inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#0B6E4F] hover:text-[#0B6E4F] transition-colors"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            Zoom diagram
          </button>
        </div>
      )}
      {diagramNote && (
        <p className="rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 px-3 py-2 font-mono text-xs text-slate-700 dark:text-slate-300">
          Visual cue: {diagramNote}
        </p>
      )}

      {zoomed && svg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Zoomed diagram viewer"
          onClick={() => setZoomed(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                Expanded Diagram View
              </span>
              <button
                type="button"
                onClick={() => setZoomed(false)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
                Close
              </button>
            </div>
            <div className="[&_svg]:max-w-none [&_svg]:w-full">{svg}</div>
            {diagramNote && (
              <p className="rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 font-mono text-xs text-slate-700 dark:text-slate-300">
                Visual cue: {diagramNote}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
