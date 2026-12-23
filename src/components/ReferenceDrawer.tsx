import React, { useEffect, useMemo, useState } from 'react';
import { Atom, BookOpen, Calculator, FlaskConical, Landmark, Microscope, Search, X } from 'lucide-react';

interface ElementInfo {
  z: number;
  symbol: string;
  name: string;
  ar: string;
  config: string;
  valency: string;
  family: 'alkali' | 'alkaline' | 'transition' | 'nonmetal' | 'halogen' | 'noble' | 'metalloid' | 'post_transition';
  examTip: string;
}

const EXAM_ELEMENTS: ElementInfo[] = [
  { z: 1, symbol: 'H', name: 'Hydrogen', ar: '1.0', config: '1s¹', valency: '+1, -1', family: 'nonmetal', examTip: 'Gives a "pop" sound with a lighted splint; burns to form water.' },
  { z: 2, symbol: 'He', name: 'Helium', ar: '4.0', config: '1s²', valency: '0', family: 'noble', examTip: 'Duplet stable configuration; used in weather balloons (non-flammable).' },
  { z: 3, symbol: 'Li', name: 'Lithium', ar: '7.0', config: '2, 1', valency: '+1', family: 'alkali', examTip: 'Lightest metal; reacts calmly with water to liberate H₂.' },
  { z: 4, symbol: 'Be', name: 'Beryllium', ar: '9.0', config: '2, 2', valency: '+2', family: 'alkaline', examTip: 'Amphoteric oxide (BeO) shows diagonal relationship with Aluminium.' },
  { z: 5, symbol: 'B', name: 'Boron', ar: '10.8', config: '2, 3', valency: '+3', family: 'metalloid', examTip: 'Forms covalent electron-deficient compounds like BF₃.' },
  { z: 6, symbol: 'C', name: 'Carbon', ar: '12.0', config: '2, 4', valency: '4', family: 'nonmetal', examTip: 'Allotropes: Diamond (sp³, giant covalent, non-conductor) & Graphite (sp², conducts electricity).' },
  { z: 7, symbol: 'N', name: 'Nitrogen', ar: '14.0', config: '2, 5', valency: '-3, +3, +5', family: 'nonmetal', examTip: 'Triple bond N≡N makes N₂ unreactive; Haber process: N₂ + 3H₂ ⇌ 2NH₃ (Fe catalyst).' },
  { z: 8, symbol: 'O', name: 'Oxygen', ar: '16.0', config: '2, 6', valency: '-2', family: 'nonmetal', examTip: 'Rekindles a glowing splint; standard oxidation state is -2 (except peroxides -1).' },
  { z: 9, symbol: 'F', name: 'Fluorine', ar: '19.0', config: '2, 7', valency: '-1', family: 'halogen', examTip: 'Most electronegative element; strongest oxidising halogen.' },
  { z: 10, symbol: 'Ne', name: 'Neon', ar: '20.2', config: '2, 8', valency: '0', family: 'noble', examTip: 'Octet complete; glows reddish-orange in discharge tubes.' },
  { z: 11, symbol: 'Na', name: 'Sodium', ar: '23.0', config: '2, 8, 1', valency: '+1', family: 'alkali', examTip: 'Stored under paraffin oil; golden-yellow flame test; extracted by Downs process.' },
  { z: 12, symbol: 'Mg', name: 'Magnesium', ar: '24.3', config: '2, 8, 2', valency: '+2', family: 'alkaline', examTip: 'Burns with dazzling white light forming white MgO ash; reacts with steam.' },
  { z: 13, symbol: 'Al', name: 'Aluminium', ar: '27.0', config: '2, 8, 3', valency: '+3', family: 'post_transition', examTip: 'Amphoteric oxide (Al₂O₃); extracted from bauxite dissolved in molten cryolite.' },
  { z: 14, symbol: 'Si', name: 'Silicon', ar: '28.1', config: '2, 8, 4', valency: '4', family: 'metalloid', examTip: 'Key semiconductor; SiO₂ (sand/quartz) has giant covalent structure.' },
  { z: 15, symbol: 'P', name: 'Phosphorus', ar: '31.0', config: '2, 8, 5', valency: '3, 5', family: 'nonmetal', examTip: 'White phosphorus stored under water (ignites spontaneously in air).' },
  { z: 16, symbol: 'S', name: 'Sulfur', ar: '32.1', config: '2, 8, 6', valency: '-2, +4, +6', family: 'nonmetal', examTip: 'Extracted by Frasch process; Contact process uses V₂O₅ catalyst to make H₂SO₄.' },
  { z: 17, symbol: 'Cl', name: 'Chlorine', ar: '35.5', config: '2, 8, 7', valency: '-1', family: 'halogen', examTip: 'Greenish-yellow choking gas; bleaches damp litmus paper via HOCl.' },
  { z: 18, symbol: 'Ar', name: 'Argon', ar: '39.9', config: '2, 8, 8', valency: '0', family: 'noble', examTip: 'Inert gas used inside incandescent light bulbs and welding.' },
  { z: 19, symbol: 'K', name: 'Potassium', ar: '39.1', config: '2, 8, 8, 1', valency: '+1', family: 'alkali', examTip: 'Lilac/violet flame test; reacts violently with cold water.' },
  { z: 20, symbol: 'Ca', name: 'Calcium', ar: '40.1', config: '2, 8, 8, 2', valency: '+2', family: 'alkaline', examTip: 'Brick-red flame test; Ca(OH)₂ limewater turns milky with CO₂.' },
  { z: 21, symbol: 'Sc', name: 'Scandium', ar: '45.0', config: '[Ar] 3d¹ 4s²', valency: '+3', family: 'transition', examTip: 'First d-block element; forms colourless Sc³⁺ ions.' },
  { z: 22, symbol: 'Ti', name: 'Titanium', ar: '47.9', config: '[Ar] 3d² 4s²', valency: '+2, +3, +4', family: 'transition', examTip: 'Corrosion-resistant aerospace metal; TiO₂ is bright white pigment.' },
  { z: 23, symbol: 'V', name: 'Vanadium', ar: '50.9', config: '[Ar] 3d³ 4s²', valency: '+2 to +5', family: 'transition', examTip: 'V₂O₅ catalyses 2SO₂ + O₂ ⇌ 2SO₃ in the Contact Process.' },
  { z: 24, symbol: 'Cr', name: 'Chromium', ar: '52.0', config: '[Ar] 3d⁵ 4s¹', valency: '+2, +3, +6', family: 'transition', examTip: 'Half-filled 3d⁵ exception! Acidified K₂Cr₂O₇ turns orange → green with reducing agents.' },
  { z: 25, symbol: 'Mn', name: 'Manganese', ar: '54.9', config: '[Ar] 3d⁵ 4s²', valency: '+2, +4, +7', family: 'transition', examTip: 'Acidified KMnO₄ turns purple → colourless; MnO₂ catalyses H₂O₂ decomposition.' },
  { z: 26, symbol: 'Fe', name: 'Iron', ar: '55.8', config: '[Ar] 3d⁶ 4s²', valency: '+2, +3', family: 'transition', examTip: 'Fe²⁺ gives dirty-green ppt with NaOH; Fe³⁺ gives reddish-brown ppt. Blast furnace extraction.' },
  { z: 27, symbol: 'Co', name: 'Cobalt', ar: '58.9', config: '[Ar] 3d⁷ 4s²', valency: '+2, +3', family: 'transition', examTip: 'Anhydrous CoCl₂ paper turns blue → pink in the presence of water.' },
  { z: 28, symbol: 'Ni', name: 'Nickel', ar: '58.7', config: '[Ar] 3d⁸ 4s²', valency: '+2', family: 'transition', examTip: 'Finely divided Ni catalyses hydrogenation of vegetable oils to margarine.' },
  { z: 29, symbol: 'Cu', name: 'Copper', ar: '63.5', config: '[Ar] 3d¹⁰ 4s¹', valency: '+1, +2', family: 'transition', examTip: 'Full 3d¹⁰ exception! Cu²⁺ gives light-blue ppt with NaOH, deep-blue solution in excess NH₃.' },
  { z: 30, symbol: 'Zn', name: 'Zinc', ar: '65.4', config: '[Ar] 3d¹⁰ 4s²', valency: '+2', family: 'transition', examTip: 'White ppt with NaOH soluble in excess (amphoteric); not a true transition metal (full 3d¹⁰).' },
  { z: 35, symbol: 'Br', name: 'Bromine', ar: '79.9', config: '[Ar] 3d¹⁰ 4s² 4p⁵', valency: '-1', family: 'halogen', examTip: 'Only non-metal liquid at room temp; bromine water is decolourised by alkenes/alkynes.' },
  { z: 47, symbol: 'Ag', name: 'Silver', ar: '107.9', config: '[Kr] 4d¹⁰ 5s¹', valency: '+1', family: 'transition', examTip: 'AgNO₃ + Cl⁻ gives white curdy ppt soluble in aqueous NH₃.' },
  { z: 53, symbol: 'I', name: 'Iodine', ar: '126.9', config: '[Kr] 4d¹⁰ 5s² 5p⁵', valency: '-1', family: 'halogen', examTip: 'Sublimes into violet vapour; turns starch solution blue-black.' },
  { z: 56, symbol: 'Ba', name: 'Barium', ar: '137.3', config: '[Xe] 6s²', valency: '+2', family: 'alkaline', examTip: 'BaCl₂ + SO₄²⁻ forms white ppt insoluble in dilute HCl (confirmatory sulfate test).' },
  { z: 79, symbol: 'Au', name: 'Gold', ar: '197.0', config: '[Xe] 4f¹⁴ 5d¹⁰ 6s¹', valency: '+1, +3', family: 'transition', examTip: 'Bottom of reactivity series; found native; dissolves only in aqua regia.' },
  { z: 80, symbol: 'Hg', name: 'Mercury', ar: '200.6', config: '[Xe] 4f¹⁴ 5d¹⁰ 6s²', valency: '+1, +2', family: 'transition', examTip: 'Only metal liquid at room temperature; used in barometers & thermometers.' },
  { z: 82, symbol: 'Pb', name: 'Lead', ar: '207.2', config: '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p²', valency: '+2, +4', family: 'post_transition', examTip: 'Pb²⁺ forms bright yellow ppt (PbI₂) with KI; white ppt with NaOH soluble in excess.' },
  { z: 92, symbol: 'U', name: 'Uranium', ar: '238.0', config: '[Rn] 5f³ 6d¹ 7s²', valency: '+4, +6', family: 'transition', examTip: 'U-235 undergoes nuclear fission when bombarded with slow neutrons.' },
];

const FAMILY_STYLES: Record<ElementInfo['family'], string> = {
  alkali: 'border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200',
  alkaline: 'border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200',
  transition: 'border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 text-sky-900 dark:text-sky-200',
  nonmetal: 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200',
  halogen: 'border-violet-200 dark:border-violet-900/60 bg-violet-50/70 dark:bg-violet-950/30 text-violet-900 dark:text-violet-200',
  noble: 'border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-900 dark:text-indigo-200',
  metalloid: 'border-teal-200 dark:border-teal-900/60 bg-teal-50/70 dark:bg-teal-950/30 text-teal-900 dark:text-teal-200',
  post_transition: 'border-slate-300 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/60 text-slate-900 dark:text-slate-200',
};

type RefTab = 'periodic' | 'chem_guide' | 'physics' | 'maths' | 'biology' | 'commercial';

interface ReferenceDrawerProps {
  open: boolean;
  onClose: () => void;
  defaultTab?: RefTab;
}

export const ReferenceDrawer: React.FC<ReferenceDrawerProps> = ({
  open,
  onClose,
  defaultTab = 'periodic',
}) => {
  const [tab, setTab] = useState<RefTab>(defaultTab);
  const [query, setQuery] = useState('');
  const [selectedEl, setSelectedEl] = useState<ElementInfo>(EXAM_ELEMENTS[10]); // Na default

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filteredElements = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return EXAM_ELEMENTS;
    return EXAM_ELEMENTS.filter(
      (el) =>
        el.symbol.toLowerCase().includes(q) ||
        el.name.toLowerCase().includes(q) ||
        String(el.z) === q
    );
  }, [query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="WAEC and JAMB Formula Sheet and Periodic Table"
    >
      <div
        className="w-full max-w-2xl h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Study & Guided Practice Reference · Locked During Timed CBT Exam
            </p>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Periodic Table & Exam Formula Sheet
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reference sheet"
            className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap gap-2">
          {[
            { id: 'periodic' as const, label: 'Periodic Table', icon: <Atom className="w-3.5 h-3.5" /> },
            { id: 'chem_guide' as const, label: 'Chem Ions & Organic', icon: <FlaskConical className="w-3.5 h-3.5" /> },
            { id: 'physics' as const, label: 'Physics Constants', icon: <BookOpen className="w-3.5 h-3.5" /> },
            { id: 'maths' as const, label: 'Maths Identities', icon: <Calculator className="w-3.5 h-3.5" /> },
            { id: 'biology' as const, label: 'Biology Sheet', icon: <Microscope className="w-3.5 h-3.5" /> },
            { id: 'commercial' as const, label: 'Econ & Accounting', icon: <Landmark className="w-3.5 h-3.5" /> },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                tab === item.id
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'periodic' && (
            <div className="space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search element by symbol, name, or atomic number (e.g. Na, Copper, 17)..."
                  className="w-full min-h-[42px] pl-10 pr-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Selected Element Inspector */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-14 h-14 rounded-xl border flex flex-col items-center justify-center ${FAMILY_STYLES[selectedEl.family]}`}>
                      <span className="text-[10px] font-bold tabular-nums">{selectedEl.z}</span>
                      <span className="text-xl font-extrabold leading-none">{selectedEl.symbol}</span>
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-slate-900 dark:text-white">
                        {selectedEl.name}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        Atomic No. {selectedEl.z} · Aᵣ = {selectedEl.ar} · Valency: {selectedEl.valency}
                      </p>
                      <p className="text-xs font-mono text-slate-700 dark:text-slate-300 mt-0.5">
                        Config: {selectedEl.config}
                      </p>
                    </div>
                  </div>
                </div>
                <p className="mt-3 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                  <strong>WAEC / JAMB Exam Tip:</strong> {selectedEl.examTip}
                </p>
              </div>

              {/* Element Tile Grid */}
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {filteredElements.map((el) => {
                  const active = el.z === selectedEl.z;
                  return (
                    <button
                      key={el.z}
                      type="button"
                      onClick={() => setSelectedEl(el)}
                      className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                        FAMILY_STYLES[el.family]
                      } ${active ? 'ring-2 ring-emerald-600 dark:ring-emerald-400 scale-[1.02]' : ''}`}
                    >
                      <div className="flex items-center justify-between text-[10px] opacity-75 tabular-nums">
                        <span>{el.z}</span>
                        <span>{el.ar}</span>
                      </div>
                      <p className="text-base font-extrabold leading-tight mt-0.5">{el.symbol}</p>
                      <p className="text-[10px] truncate opacity-85">{el.name}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'chem_guide' && (
            <div className="space-y-4 text-xs">
              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                <h4 className="font-bold text-emerald-700 dark:text-emerald-400">
                  WAEC Cation Precipitate Quick-Table (NaOH &amp; NH₃)
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[11.5px]">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                        <th className="py-1.5 pr-2 font-semibold">Cation</th>
                        <th className="py-1.5 px-2 font-semibold">With NaOH(aq)</th>
                        <th className="py-1.5 pl-2 font-semibold">With NH₃(aq)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-200">
                      <tr><td className="py-1.5 pr-2 font-mono font-bold">Zn²⁺</td><td className="py-1.5 px-2">White gel. ppt, <strong>soluble</strong> in excess</td><td className="py-1.5 pl-2">White gel. ppt, <strong>soluble</strong> in excess</td></tr>
                      <tr><td className="py-1.5 pr-2 font-mono font-bold">Pb²⁺ / Al³⁺</td><td className="py-1.5 px-2">White ppt, <strong>soluble</strong> in excess</td><td className="py-1.5 pl-2">White ppt, <strong>insoluble</strong> in excess</td></tr>
                      <tr><td className="py-1.5 pr-2 font-mono font-bold">Ca²⁺</td><td className="py-1.5 px-2">White chalky ppt, <strong>insoluble</strong></td><td className="py-1.5 pl-2">No visible precipitate</td></tr>
                      <tr><td className="py-1.5 pr-2 font-mono font-bold">Cu²⁺</td><td className="py-1.5 px-2">Pale blue ppt, <strong>insoluble</strong></td><td className="py-1.5 pl-2">Pale blue → <strong>deep royal-blue solution</strong></td></tr>
                      <tr><td className="py-1.5 pr-2 font-mono font-bold">Fe²⁺</td><td className="py-1.5 px-2">Dirty green ppt, turns brown on standing</td><td className="py-1.5 pl-2">Dirty green ppt, insoluble</td></tr>
                      <tr><td className="py-1.5 pr-2 font-mono font-bold">Fe³⁺</td><td className="py-1.5 px-2">Reddish-brown ppt, insoluble</td><td className="py-1.5 pl-2">Reddish-brown ppt, insoluble</td></tr>
                      <tr><td className="py-1.5 pr-2 font-mono font-bold">NH₄⁺</td><td className="py-1.5 px-2">No ppt; on warming → NH₃ turns red litmus blue</td><td className="py-1.5 pl-2">No visible reaction</td></tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                <h4 className="font-bold text-emerald-700 dark:text-emerald-400">
                  Confirmatory Anion &amp; Gas Tests
                </h4>
                <ul className="space-y-1.5 text-slate-700 dark:text-slate-200 leading-relaxed">
                  <li><strong>SO₄²⁻:</strong> BaCl₂(aq) + dil. HCl → thick white BaSO₄ ppt <em>insoluble</em> in excess acid.</li>
                  <li><strong>Cl⁻:</strong> AgNO₃(aq) + dil. HNO₃ → white curdy AgCl ppt (soluble in aqueous NH₃).</li>
                  <li><strong>CO₃²⁻:</strong> Dil. HCl → brisk effervescence; CO₂ turns limewater milky.</li>
                  <li><strong>NO₃⁻:</strong> Fresh FeSO₄(aq) + conc. H₂SO₄ down tube wall → brown ring at junction.</li>
                  <li><strong>Gases:</strong> H₂ (pop sound) · O₂ (rekindles glowing splint) · Cl₂ (bleaches moist litmus) · SO₂ (turns acidified K₂Cr₂O₇ orange → green).</li>
                </ul>
              </section>

              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                <h4 className="font-bold text-emerald-700 dark:text-emerald-400">
                  Organic Homologous Series &amp; Functional Groups
                </h4>
                <ul className="space-y-1.5 font-mono text-[11.5px] text-slate-700 dark:text-slate-200">
                  <li>Alkanes: CₙH₂ₙ₊₂ (single C–C; substitution with Cl₂ in UV light)</li>
                  <li>Alkenes: CₙH₂ₙ (C=C double bond; decolourises Br₂ water &amp; KMnO₄)</li>
                  <li>Alkynes: CₙH₂ₙ₋₂ (C≡C triple bond; terminal alkynes give ppt with ammoniacal AgNO₃)</li>
                  <li>Alkanols: R–OH (react with Na → H₂; oxidised by K₂Cr₂O₇ → alkanoic acid)</li>
                  <li>Alkanoic acids: R–COOH (turn blue litmus red; liberate CO₂ from NaHCO₃)</li>
                  <li>Esters: R–COOR′ (sweet fruity smell; Alkanol + Acid ⇌ Ester + Water, conc. H₂SO₄)</li>
                </ul>
              </section>
            </div>
          )}

          {tab === 'physics' && (
            <div className="space-y-5 text-xs">
              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                  Standard WAEC & JAMB Constants
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 tabular-nums text-slate-700 dark:text-slate-200">
                  <p>g = 9.8 m s⁻² (or 10 m s⁻² when stated)</p>
                  <p>c = 3.0 × 10⁸ m s⁻¹ (speed of light)</p>
                  <p>h = 6.63 × 10⁻³⁴ J s (Planck’s constant)</p>
                  <p>e = 1.60 × 10⁻¹⁹ C (electronic charge)</p>
                  <p>Nₐ = 6.02 × 10²³ mol⁻¹ (Avogadro)</p>
                  <p>R = 8.31 J mol⁻¹ K⁻¹ · Molar gas vol = 22.4 dm³</p>
                </div>
              </section>

              {[
                {
                  title: 'Mechanics & Motion',
                  items: [
                    'v = u + at  ·  s = ut + ½at²  ·  v² = u² + 2as',
                    'Projectile: T = (2u sinθ)/g  ·  H = (u² sin²θ)/(2g)  ·  R = (u² sin2θ)/g',
                    'F = ma = Δp/Δt  ·  Work W = Fs cosθ  ·  Power P = W/t = Fv',
                    'Kinetic Energy = ½mv²  ·  Potential Energy = mgh  ·  Efficiency = (MA / VR) × 100%',
                  ],
                },
                {
                  title: 'Waves, Heat & Optics',
                  items: [
                    'v = fλ  ·  T = 1/f  ·  Mirror / Lens: 1/f = 1/u + 1/v  ·  m = v/u',
                    'Snell’s Law: n = sin i / sin r = c / v = 1 / sin C',
                    'Heat: Q = mcΔθ  ·  Latent heat Q = mL  ·  Gas Law: P₁V₁/T₁ = P₂V₂/T₂ (T in Kelvin!)',
                  ],
                },
                {
                  title: 'Electricity, Magnetism & Nuclear',
                  items: [
                    'V = IR  ·  E = I(R + r)  ·  Power P = IV = I²R = V²/R  ·  R = ρL/A',
                    'Capacitors: Q = CV  ·  Energy E = ½CV²  ·  Transformer: Vₛ/Vₚ = Nₛ/Nₚ = Iₚ/Iₛ',
                    'Radioactivity: N = N₀(½)^(t/T½)  ·  Photoelectric: hf = Φ + ½mv²ₘₐₓ',
                  ],
                },
              ].map((grp) => (
                <section key={grp.title} className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                  <h4 className="font-bold text-emerald-700 dark:text-emerald-400">{grp.title}</h4>
                  <ul className="space-y-1.5 text-slate-700 dark:text-slate-200 font-mono text-[11.5px]">
                    {grp.items.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}

          {tab === 'maths' && (
            <div className="space-y-4 text-xs">
              {[
                {
                  title: 'Algebra, Indices & Logarithms',
                  items: [
                    'aᵐ × aⁿ = aᵐ⁺ⁿ  ·  aᵐ ÷ aⁿ = aᵐ⁻ⁿ  ·  (aᵐ)ⁿ = aᵐⁿ  ·  a⁻ⁿ = 1/aⁿ',
                    'log(xy) = log x + log y  ·  log(x/y) = log x − log y  ·  log(xⁿ) = n log x',
                    'Quadratic: x = [−b ± √(b² − 4ac)] / 2a  ·  Sum α+β = −b/a  ·  Product αβ = c/a',
                  ],
                },
                {
                  title: 'Progressions (AP & GP)',
                  items: [
                    'AP: Tₙ = a + (n − 1)d  ·  Sₙ = (n/2)[2a + (n − 1)d]',
                    'GP: Tₙ = arⁿ⁻¹  ·  Sₙ = a(rⁿ − 1)/(r − 1)  ·  S∞ = a/(1 − r) for |r| < 1',
                  ],
                },
                {
                  title: 'Trigonometry & Mensuration',
                  items: [
                    'sin²θ + cos²θ = 1  ·  tan θ = sin θ / cos θ  ·  1 + tan²θ = sec²θ',
                    'Sine Rule: a/sin A = b/sin B = c/sin C  ·  Cosine Rule: a² = b² + c² − 2bc cos A',
                    'Circle: Area = πr², Arc = (θ/360)2πr  ·  Cylinder Vol = πr²h  ·  Cone Vol = ⅓πr²h  ·  Sphere Vol = ⁴⁄₃πr³',
                  ],
                },
                {
                  title: 'Calculus (Differentiation & Integration)',
                  items: [
                    'd/dx (xⁿ) = nxⁿ⁻¹  ·  ∫ xⁿ dx = xⁿ⁺¹/(n + 1) + C  (n ≠ −1)',
                    'd/dx (sin x) = cos x  ·  d/dx (cos x) = −sin x  ·  Stationary point: dy/dx = 0',
                  ],
                },
              ].map((grp) => (
                <section key={grp.title} className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                  <h4 className="font-bold text-emerald-700 dark:text-emerald-400">{grp.title}</h4>
                  <ul className="space-y-1.5 text-slate-700 dark:text-slate-200 font-mono text-[11.5px]">
                    {grp.items.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}

          {tab === 'biology' && (
            <div className="space-y-4 text-xs">
              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                <h4 className="font-bold text-emerald-700 dark:text-emerald-400">
                  WAEC Biology Food Tests (Paper 3 Favourite)
                </h4>
                <ul className="space-y-1.5 text-slate-700 dark:text-slate-200 leading-relaxed">
                  <li><strong>Starch:</strong> Add Iodine solution → <strong>Blue-black</strong> colouration.</li>
                  <li><strong>Reducing Sugar (Glucose/Maltose):</strong> Heat with Benedict’s / Fehling’s solution → Blue → Green → Yellow → <strong>Brick-red precipitate</strong>.</li>
                  <li><strong>Non-Reducing Sugar (Sucrose):</strong> Boil with dil. HCl (hydrolyse), neutralise with NaHCO₃, then heat with Benedict’s → <strong>Brick-red precipitate</strong>.</li>
                  <li><strong>Protein (Biuret Test):</strong> NaOH(aq) + drops of 1% CuSO₄(aq) → <strong>Violet / Purple</strong> colour. (Millon’s reagent + heat → deep red ppt).</li>
                  <li><strong>Fats &amp; Oils:</strong> Translucent grease spot on paper, OR Sudan III stain → <strong>Red oil layer</strong>.</li>
                </ul>
              </section>

              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                <h4 className="font-bold text-emerald-700 dark:text-emerald-400">
                  Genetics, Cell Division &amp; Blood Groups
                </h4>
                <ul className="space-y-1.5 text-slate-700 dark:text-slate-200 leading-relaxed">
                  <li><strong>Mitosis:</strong> 1 division → 2 genetically identical diploid (2n) daughter cells (growth &amp; repair).</li>
                  <li><strong>Meiosis:</strong> 2 divisions → 4 genetically varied haploid (n) gametes (crossing over at Prophase I).</li>
                  <li><strong>Mendelian Ratios:</strong> Monohybrid F₂ (Tt × Tt) = <strong>3 : 1</strong> phenotypic (1 : 2 : 1 genotypic) · Test cross (Tt × tt) = <strong>1 : 1</strong> · Dihybrid F₂ = <strong>9 : 3 : 3 : 1</strong>.</li>
                  <li><strong>ABO Blood Groups:</strong> Group <strong>O</strong> = Universal Donor (no A/B antigens) · Group <strong>AB</strong> = Universal Recipient (no anti-A/anti-B antibodies).</li>
                </ul>
              </section>

              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                <h4 className="font-bold text-emerald-700 dark:text-emerald-400">
                  Plant Transport, Photosynthesis &amp; Homeostasis
                </h4>
                <ul className="space-y-1.5 text-slate-700 dark:text-slate-200 leading-relaxed">
                  <li><strong>Xylem vs Phloem:</strong> Xylem (dead lignified vessels) carries water &amp; mineral salts <em>upwards</em>; Phloem (living sieve tubes + companion cells) translocates sucrose <em>both ways</em>.</li>
                  <li><strong>Photosynthesis:</strong> 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂ (Light reaction in grana splits water; Dark/Calvin cycle in stroma fixes CO₂).</li>
                  <li><strong>Kidney Nephron:</strong> Ultrafiltration in Bowman’s capsule; Selective reabsorption of glucose &amp; amino acids in Proximal Convoluted Tubule; ADH regulates water reabsorption in Collecting Duct.</li>
                </ul>
              </section>
            </div>
          )}

          {tab === 'commercial' && (
            <div className="space-y-4 text-xs">
              {[
                {
                  title: 'Economics Elasticity & Demand',
                  items: [
                    'PED = (% Δ Quantity Demanded) / (% Δ Price) = (ΔQ / ΔP) × (P₁ / Q₁)',
                    'YED = (% Δ Quantity Demanded) / (% Δ Income)  (>0 normal good, <0 inferior good)',
                    'Total Revenue TR = P × Q  ·  Marginal Cost MC = ΔTC / ΔQ  ·  Profit Max: MR = MC',
                  ],
                },
                {
                  title: 'National Income & Multiplier',
                  items: [
                    'GDP (Expenditure) = C + I + G + (X − M)  ·  GNP = GDP + Net Factor Income from Abroad',
                    'MPC + MPS = 1  ·  Multiplier k = 1 / (1 − MPC) = 1 / MPS',
                  ],
                },
                {
                  title: 'Financial Accounting & Commerce Ratios',
                  items: [
                    'Gross Profit Margin = (Gross Profit / Sales) × 100%  ·  Mark-up = (Gross Profit / Cost of Sales) × 100%',
                    'Working Capital = Current Assets − Current Liabilities',
                    'Current Ratio = Current Assets : Current Liabilities  (Benchmark 2:1)',
                    'Acid-Test (Quick) Ratio = (Current Assets − Closing Stock) : Current Liabilities  (Benchmark 1:1)',
                    'Rate of Stock Turnover = Cost of Goods Sold / Average Stock',
                    'ROCE = (Net Profit / Capital Employed) × 100%',
                  ],
                },
              ].map((grp) => (
                <section key={grp.title} className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                  <h4 className="font-bold text-emerald-700 dark:text-emerald-400">{grp.title}</h4>
                  <ul className="space-y-1.5 text-slate-700 dark:text-slate-200 leading-relaxed">
                    {grp.items.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
