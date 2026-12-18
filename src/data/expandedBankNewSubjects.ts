import type { QuestionRecord } from '../engine/types';
import { buildVerifiedMcq } from './expandedBankStem';

function fmt(n: number, decimals = 2): string {
  if (Number.isInteger(n)) return String(n);
  return Number(n.toFixed(decimals)).toString();
}

function pickDistinctNumericDistractors(
  correct: number,
  candidates: number[],
  unit: string,
  decimals = 2
): [string, string, string] {
  const seen = new Set<string>([`${fmt(correct, decimals)}${unit}`]);
  const out: string[] = [];
  for (const cand of candidates) {
    if (!Number.isFinite(cand)) continue;
    const lbl = `${fmt(cand, decimals)}${unit}`;
    if (!seen.has(lbl)) {
      seen.add(lbl);
      out.push(lbl);
    }
    if (out.length === 3) break;
  }
  let bump = 1;
  while (out.length < 3) {
    const fallback = `${fmt(correct + bump * (decimals === 0 ? 5 : 1.5), decimals)}${unit}`;
    if (!seen.has(fallback)) {
      seen.add(fallback);
      out.push(fallback);
    }
    bump += 1;
  }
  return [out[0], out[1], out[2]];
}

// ============================================================================
// 15. GEOGRAPHY — 1,040+ Verified Items (3 skills + Theory + Practical)
// ============================================================================
function generateGeographyBank(): QuestionRecord[] {
  const out: QuestionRecord[] = [];
  const reviewers = {
    verifiedBy: 'Mr. A. Ogunleye (Geography Lead)',
    secondReviewer: 'Mrs. H. Danjuma',
  };

  // 15A. geo_map_reading_scale (350 items: RF Ground Distance + Back Bearing + Longitude Time)
  let mapIdx = 0;
  const scales = [
    { rf: 25000, kmPerCm: 0.25 },
    { rf: 50000, kmPerCm: 0.5 },
    { rf: 100000, kmPerCm: 1.0 },
    { rf: 200000, kmPerCm: 2.0 },
    { rf: 250000, kmPerCm: 2.5 },
  ];
  const towns = [
    ['Ibadan', 'Oyo'],
    ['Kano', 'Zaria'],
    ['Enugu', 'Awka'],
    ['Benin City', 'Asaba'],
    ['Jos', 'Bauchi'],
    ['Akure', 'Ado-Ekiti'],
    ['Minna', 'Suleja'],
    ['Abeokuta', 'Sagamu'],
  ];

  // 140 RF scale distance problems
  for (let s = 0; s < scales.length && mapIdx < 140; s += 1) {
    for (let cm = 2; cm <= 30 && mapIdx < 140; cm += 1) {
      mapIdx += 1;
      const sc = scales[s];
      const [tA, tB] = towns[mapIdx % towns.length];
      const km = Number((cm * sc.kmPerCm).toFixed(2));
      const [d1, d2, d3] = pickDistinctNumericDistractors(
        km,
        [km * 10, km / 2, cm / sc.kmPerCm, km + sc.kmPerCm * 4],
        ' km',
        2
      );
      out.push(
        buildVerifiedMcq({
          id: `q_gen_geo_map_${mapIdx}`,
          seedIndex: mapIdx,
          subject: 'Geography',
          topic: 'Map Reading, Scale & Bearings',
          skillId: 'geo_map_reading_scale',
          exam: mapIdx % 2 === 0 ? 'WASSCE' : 'UTME',
          difficulty: sc.rf >= 200000 ? 2 : 1,
          stem: `On a Nigerian topographical map drawn to a scale of 1:${sc.rf.toLocaleString('en-US')}, the straight-line distance between ${tA} and ${tB} measures ${cm} cm. Calculate the actual ground distance in kilometres.`,
          drafts: [
            {
              label: `${fmt(km, 2)} km`,
              isCorrect: true,
              represents: `Converted 1:${sc.rf.toLocaleString('en-US')} to 1 cm = ${sc.kmPerCm} km, then multiplied ${cm} × ${sc.kmPerCm} = ${fmt(km, 2)} km.`,
              whatRight: 'Divided RF by 100,000 cm/km accurately.',
              whereBroke: 'None — full marks.',
              misconceptionId: null,
              misconceptionLabel: null,
            },
            {
              label: d1,
              isCorrect: false,
              represents: 'Divided the RF by 10,000 instead of 100,000 cm per km.',
              whatRight: 'Multiplied map distance by scale factor.',
              whereBroke: '1 km = 1,000 m = 100,000 cm (five zeros, not four).',
              misconceptionId: 'geo_rf_cm_km_zero_slip',
              misconceptionLabel: 'Dropped a zero converting cm to km in RF scale',
            },
            {
              label: d2,
              isCorrect: false,
              represents: 'Halved the true ground distance.',
              whatRight: 'Recognised scale conversion was needed.',
              whereBroke: `At 1:${sc.rf.toLocaleString('en-US')}, 1 cm represents ${sc.kmPerCm} km, so ${cm} cm = ${fmt(km, 2)} km.`,
              misconceptionId: 'geo_rf_scale_factor_error',
              misconceptionLabel: 'Applied wrong cm-to-km scale ratio',
            },
            {
              label: d3,
              isCorrect: false,
              represents: 'Divided by the km-per-cm factor instead of multiplying.',
              whatRight: 'Identified the map length and RF.',
              whereBroke: 'Ground distance = Map distance (cm) × (RF ÷ 100,000).',
              misconceptionId: 'geo_rf_inverted_operation',
              misconceptionLabel: 'Inverted map scale multiplication',
            },
          ],
          workedSolution: `1 km = 100,000 cm. Scale 1:${sc.rf.toLocaleString('en-US')} means 1 cm = ${sc.rf} ÷ 100,000 = ${sc.kmPerCm} km.\nActual distance = ${cm} × ${sc.kmPerCm} = ${fmt(km, 2)} km.`,
          plainEnglish: 'Cancel 5 zeros from the RF to get kilometres per centimetre, then multiply by the ruler measurement.',
          cue: 'RF ÷ 100,000 = km per cm.',
          analogy: 'Every 1 cm on a 1:50,000 sheet equals half a kilometre (500 m) on the highway.',
          diagramNote: `1 cm = ${sc.kmPerCm} km → ${cm} cm = ${fmt(km, 2)} km`,
          syllabusRef: 'WAEC-GEO-MAP-01',
          ...reviewers,
        })
      );
    }
  }

  // 110 Back-bearing problems (005° to 355°)
  let bearIdx = 0;
  for (let fwd = 12; fwd <= 342 && bearIdx < 110; fwd += 3) {
    bearIdx += 1;
    const back = fwd < 180 ? fwd + 180 : fwd - 180;
    const fwdStr = String(fwd).padStart(3, '0');
    const backStr = String(back).padStart(3, '0');
    const wrong1 = String((360 - fwd) % 360).padStart(3, '0');
    const wrong2 = String((fwd + 90) % 360).padStart(3, '0');
    const wrong3 = String((back + 15) % 360).padStart(3, '0');
    const safeD1 = wrong1 === backStr ? String((back + 30) % 360).padStart(3, '0') : wrong1;
    const safeD2 = wrong2 === backStr || wrong2 === safeD1 ? String((back + 45) % 360).padStart(3, '0') : wrong2;
    const safeD3 = wrong3 === backStr || wrong3 === safeD1 || wrong3 === safeD2 ? String((back + 60) % 360).padStart(3, '0') : wrong3;

    out.push(
      buildVerifiedMcq({
        id: `q_gen_geo_bear_${bearIdx}`,
        seedIndex: 200 + bearIdx,
        subject: 'Geography',
        topic: 'Map Reading, Scale & Bearings',
        skillId: 'geo_map_reading_scale',
        exam: bearIdx % 2 === 0 ? 'UTME' : 'WASSCE',
        difficulty: 2,
        stem: `The forward whole-circle bearing of Survey Beacon Q from Beacon P is ${fwdStr}°. What is the back bearing of Beacon P from Beacon Q?`,
        drafts: [
          {
            label: `${backStr}°`,
            isCorrect: true,
            represents: `Applied Back Bearing = Forward Bearing ${fwd < 180 ? '+ 180°' : '− 180°'} = ${backStr}°.`,
            whatRight: 'Used the 180° reversal rule cleanly.',
            whereBroke: 'None — full marks.',
            misconceptionId: null,
            misconceptionLabel: null,
          },
          {
            label: `${safeD1}°`,
            isCorrect: false,
            represents: 'Subtracted the forward bearing from 360° instead of adding/subtracting 180°.',
            whatRight: 'Recognised bearings lie within 000°–360°.',
            whereBroke: 'Opposite direction differs by 180°, not 360° − θ.',
            misconceptionId: 'geo_bearing_360_trap',
            misconceptionLabel: 'Used 360° − θ instead of ±180° for back bearing',
          },
          {
            label: `${safeD2}°`,
            isCorrect: false,
            represents: 'Rotated by 90° (perpendicular) instead of 180° (opposite).',
            whatRight: 'Adjusted the angle clockwise.',
            whereBroke: 'A back bearing reverses direction completely (180°).',
            misconceptionId: 'geo_bearing_90_trap',
            misconceptionLabel: 'Added 90° instead of 180° for back bearing',
          },
          {
            label: `${safeD3}°`,
            isCorrect: false,
            represents: 'Arithmetic offset error when adding or subtracting 180°.',
            whatRight: 'Moved into the correct opposite quadrant.',
            whereBroke: `Verify: ${fwd} ${fwd < 180 ? '+ 180' : '− 180'} = ${back}°.`,
            misconceptionId: 'geo_bearing_arithmetic',
            misconceptionLabel: 'Back-bearing arithmetic slip',
          },
        ],
        workedSolution: `Since ${fwdStr}° is ${fwd < 180 ? 'less than 180°, add 180°' : 'greater than or equal to 180°, subtract 180°'}: Back Bearing = ${fwd} ${fwd < 180 ? '+' : '−'} 180 = ${backStr}°.`,
        plainEnglish: 'To turn straight back to your starting beacon, add 180° if under 180°, or subtract 180° if 180° or more.',
        cue: '< 180° → +180°; ≥ 180° → −180°.',
        analogy: 'Walking North (000°) and turning straight back faces South (180°).',
        diagramNote: `Forward ${fwdStr}° ↔ Back ${backStr}°`,
        syllabusRef: 'WAEC-GEO-MAP-01',
        ...reviewers,
      })
    );
  }

  // 100 Longitude & Local Time calculations (15° = 1 hour, 1° = 4 mins)
  let lonIdx = 0;
  for (let lon = 15; lon <= 150 && lonIdx < 100; lon += 15) {
    for (let gmtHr = 6; gmtHr <= 15 && lonIdx < 100; gmtHr += 1) {
      lonIdx += 1;
      const isEast = lonIdx % 2 === 1;
      const hrsDiff = lon / 15;
      const localHr = isEast ? (gmtHr + hrsDiff) % 24 : (gmtHr - hrsDiff + 24) % 24;
      const wrongOpp = isEast ? (gmtHr - hrsDiff + 24) % 24 : (gmtHr + hrsDiff) % 24;
      const fmtHr = (h: number) => `${String(h).padStart(2, '0')}:00 hrs`;
      const correctLbl = fmtHr(localHr);
      const d1 = fmtHr(wrongOpp === localHr ? (localHr + 2) % 24 : wrongOpp);
      const d2 = fmtHr((localHr + 1) % 24 === wrongOpp ? (localHr + 3) % 24 : (localHr + 1) % 24);
      const d3 = fmtHr((localHr + 23) % 24 === wrongOpp ? (localHr + 4) % 24 : (localHr + 23) % 24);

      out.push(
        buildVerifiedMcq({
          id: `q_gen_geo_lon_${lonIdx}`,
          seedIndex: 400 + lonIdx,
          subject: 'Geography',
          topic: 'Map Reading, Scale & Bearings',
          skillId: 'geo_map_reading_scale',
          exam: lonIdx % 2 === 0 ? 'UTME' : 'WASSCE',
          difficulty: 2,
          stem: `When local mean time on the Greenwich Meridian (0°) is ${fmtHr(gmtHr)}, what is the local time at a town located on longitude ${lon}°${isEast ? 'E' : 'W'}?`,
          drafts: [
            {
              label: correctLbl,
              isCorrect: true,
              represents: `Computed ${lon}° ÷ 15°/hr = ${hrsDiff} hr(s) and ${isEast ? 'added (East Gain Add)' : 'subtracted (West Lose Subtract)'} to get ${correctLbl}.`,
              whatRight: 'Applied EGA / WLS and 15° = 1 hour cleanly.',
              whereBroke: 'None — full marks.',
              misconceptionId: null,
              misconceptionLabel: null,
            },
            {
              label: d1,
              isCorrect: false,
              represents: `Applied the opposite hemisphere rule (${isEast ? 'subtracted instead of adding for East' : 'added instead of subtracting for West'}).`,
              whatRight: `Found the ${hrsDiff}-hour time difference accurately.`,
              whereBroke: 'Remember EGA (East Gain Add) and WLS (West Lose Subtract).',
              misconceptionId: 'geo_lon_ega_wls_reversed',
              misconceptionLabel: 'Reversed East Gain Add / West Lose Subtract rule',
            },
            {
              label: d2,
              isCorrect: false,
              represents: 'Off by 1 hour when dividing longitude by 15°.',
              whatRight: 'Moved in the correct hemisphere direction.',
              whereBroke: `Earth rotates 360° in 24 hrs ⇒ 15° = 1 hour, so ${lon}° = ${hrsDiff} hrs.`,
              misconceptionId: 'geo_lon_hour_division',
              misconceptionLabel: 'Divided longitude by wrong degrees-per-hour factor',
            },
            {
              label: d3,
              isCorrect: false,
              represents: 'Clock arithmetic slip around 24-hour time.',
              whatRight: 'Used longitude-time conversion.',
              whereBroke: `${gmtHr}:00 ${isEast ? '+' : '−'} ${hrsDiff} hr(s) = ${correctLbl}.`,
              misconceptionId: 'geo_lon_clock_slip',
              misconceptionLabel: '24-hour clock arithmetic slip',
            },
          ],
          workedSolution: `Time difference = ${lon}° ÷ 15°/hr = ${hrsDiff} hours.\nSince the town is ${isEast ? 'East of Greenwich (EGA — add)' : 'West of Greenwich (WLS — subtract)'}: ${fmtHr(gmtHr)} ${isEast ? '+' : '−'} ${hrsDiff} hrs = ${correctLbl}.`,
          plainEnglish: 'Every 15° of longitude equals 1 hour. Going East adds time (EGA); going West subtracts time (WLS).',
          cue: '15° = 1 hr · East Gain Add (EGA) · West Lose Subtract (WLS).',
          analogy: 'Lagos (WAT, 15°E) is always 1 hour ahead of London (GMT, 0°).',
          diagramNote: `${lon}°${isEast ? 'E' : 'W'} = ${isEast ? '+' : '−'}${hrsDiff}h from GMT`,
          syllabusRef: 'JAMB-GEO-MAP-01',
          ...reviewers,
        })
      );
    }
  }

  // 15B. geo_physical_climate_landforms (350 items: Altitude Lapse Rate + Temp Range + Landforms/Rocks/Climate)
  let physIdx = 0;
  // 170 Environmental Lapse Rate problems (6.5°C per 1000m)
  for (let seaTemp = 24; seaTemp <= 33 && physIdx < 170; seaTemp += 1) {
    for (let altM = 400; altM <= 3600 && physIdx < 170; altM += 200) {
      physIdx += 1;
      const drop = Number(((altM / 1000) * 6.5).toFixed(1));
      const summitTemp = Number((seaTemp - drop).toFixed(1));
      const [d1, d2, d3] = pickDistinctNumericDistractors(
        summitTemp,
        [Number((seaTemp + drop).toFixed(1)), Number((seaTemp - (altM / 1000) * 5).toFixed(1)), drop],
        '°C',
        1
      );
      out.push(
        buildVerifiedMcq({
          id: `q_gen_geo_lapse_${physIdx}`,
          seedIndex: 600 + physIdx,
          subject: 'Geography',
          topic: 'Physical Geography, Climate & Landforms',
          skillId: 'geo_physical_climate_landforms',
          exam: physIdx % 2 === 0 ? 'WASSCE' : 'UTME',
          difficulty: 2,
          stem: `If the air temperature at sea level (0 m) is ${seaTemp}°C, calculate the expected temperature at the summit of a plateau standing ${altM} m above sea level (using the normal environmental lapse rate of 6.5°C per 1,000 m).`,
          drafts: [
            {
              label: `${fmt(summitTemp, 1)}°C`,
              isCorrect: true,
              represents: `Computed temperature drop = (${altM}/1000) × 6.5 = ${fmt(drop, 1)}°C, then ${seaTemp} − ${fmt(drop, 1)} = ${fmt(summitTemp, 1)}°C.`,
              whatRight: 'Subtracted the exact altitude lapse drop from sea-level temperature.',
              whereBroke: 'None — full marks.',
              misconceptionId: null,
              misconceptionLabel: null,
            },
            {
              label: d1,
              isCorrect: false,
              represents: 'Added the lapse change instead of subtracting as altitude rises.',
              whatRight: 'Calculated the temperature change correctly.',
              whereBroke: 'Temperature DECREASES as you climb higher into the troposphere (Jos is cooler than Lagos!).',
              misconceptionId: 'geo_lapse_added_temp',
              misconceptionLabel: 'Added temperature drop instead of subtracting at higher altitude',
            },
            {
              label: d2,
              isCorrect: false,
              represents: 'Used 5.0°C/1,000 m instead of the standard 6.5°C/1,000 m lapse rate.',
              whatRight: 'Subtracted temperature with elevation.',
              whereBroke: 'Standard WAEC/JAMB environmental lapse rate is 6.5°C per 1,000 m.',
              misconceptionId: 'geo_lapse_wrong_rate',
              misconceptionLabel: 'Used wrong environmental lapse rate',
            },
            {
              label: d3,
              isCorrect: false,
              represents: 'Stopped at the temperature drop without subtracting it from sea-level temperature.',
              whatRight: 'Found the exact drop due to altitude.',
              whereBroke: `Subtract ${fmt(drop, 1)}°C from ${seaTemp}°C to find the summit temperature.`,
              misconceptionId: 'geo_lapse_stopped_at_drop',
              misconceptionLabel: 'Reported temperature drop instead of final summit temperature',
            },
          ],
          workedSolution: `Temperature drop = (${altM} ÷ 1000) × 6.5°C = ${fmt(drop, 1)}°C.\nSummit temperature = ${seaTemp}°C − ${fmt(drop, 1)}°C = ${fmt(summitTemp, 1)}°C.`,
          plainEnglish: 'Air cools by 6.5°C for every 1,000 m you climb up a mountain or plateau.',
          cue: 'T_summit = T_sea − (Altitude_km × 6.5°C).',
          analogy: 'That is why Jos Plateau (1,200 m) and Obudu Cattle Ranch feel much cooler than coastal Lagos.',
          diagramNote: `Sea ${seaTemp}°C → Climb ${altM}m (−${fmt(drop, 1)}°C) → ${fmt(summitTemp, 1)}°C`,
          syllabusRef: 'WAEC-GEO-CLIM-02',
          ...reviewers,
        })
      );
    }
  }

  // 180 Physical Geography concept & rock/landform/climate items
  const physConcepts = [
    { cat: 'Rocks', prompt: 'Granite and basalt formed directly from cooling magma or lava belong to which rock class?', ans: 'Igneous rocks', d1: 'Sedimentary rocks', d2: 'Metamorphic rocks', d3: 'Organic limestone', why: 'Igneous rocks crystallise from molten magma (intrusive granite) or surface lava (extrusive basalt).' },
    { cat: 'Rocks', prompt: 'Sandstone, shale, and coal formed in stratified layers often containing fossils are classified as:', ans: 'Sedimentary rocks', d1: 'Plutonic igneous rocks', d2: 'Volcanic basaltic rocks', d3: 'Foliated metamorphic rocks', why: 'Sedimentary rocks form by deposition, compaction, and cementation in layers (strata) that preserve fossils.' },
    { cat: 'Rocks', prompt: 'When limestone undergoes intense heat and pressure inside the crust, it recrystallises into which metamorphic rock?', ans: 'Marble', d1: 'Quartzite', d2: 'Slate', d3: 'Gneiss', why: 'Limestone metamorphoses into Marble; sandstone into Quartzite; shale into Slate; granite into Gneiss.' },
    { cat: 'Landforms', prompt: 'Which river feature is formed at the lower course when a river cuts across the narrow neck of a pronounced meander?', ans: 'Ox-bow lake', d1: 'V-shaped gorge', d2: 'Interlocking spur', d3: 'Waterfall plunge pool', why: 'Erosion on the outer meander banks narrows the neck until floodwater cuts straight through, isolating an ox-bow lake.' },
    { cat: 'Landforms', prompt: 'A crescent-shaped desert sand dune whose horns point downwind in arid regions is called a:', ans: 'Barchan', d1: 'Zeugen', d2: 'Yardang', d3: 'Inselberg', why: 'Barchans are mobile crescent-shaped depositional dunes formed where wind blows steadily from one direction.' },
    { cat: 'Landforms', prompt: 'Which steep-sided, isolated residual rock hill rises sharply above an eroded plain in Northern Nigeria (e.g. Zuma Rock)?', ans: 'Inselberg', d1: 'Delta', d2: 'Moraine', d3: 'Atoll', why: 'Inselbergs (such as Zuma Rock and Olumo Rock) are resistant granitic outcrops left standing after surrounding rock erodes.' },
    { cat: 'Climate', prompt: 'Which dry, dusty wind blows from the Sahara Desert across Nigeria between November and February?', ans: 'North-East Trade Wind (Harmattan)', d1: 'South-West Monsoon Wind', d2: 'Westerly Roaring Forties', d3: 'Polar Easterlies', why: 'The Tropical Continental (cT) North-East Trade Wind carries dry Harmattan dust southward during dry season.' },
    { cat: 'Climate', prompt: 'Which moisture-laden wind brings Nigeria’s rainy season from the Atlantic Ocean between April and October?', ans: 'South-West Monsoon (Tropical Maritime) wind', d1: 'North-East Harmattan wind', d2: 'Katabatic mountain breeze', d3: 'Mistral wind', why: 'Warm, humid Tropical Maritime (mT) air moves inland from the Gulf of Guinea to bring rainfall.' },
    { cat: 'Climate', prompt: 'Rainfall caused when moist air is forced to rise over a highland barrier such as the Cameroon Mountains or Jos Plateau is:', ans: 'Relief (orographic) rainfall', d1: 'Convectional rainfall', d2: 'Frontal (cyclonic) rainfall', d3: 'Dew-point condensation', why: 'Orographic/relief rainfall occurs on the windward slope while the leeward side remains a drier rain shadow.' },
    { cat: 'Weather', prompt: 'Which meteorological instrument measures atmospheric pressure in millibars (hPa)?', ans: 'Barometer', d1: 'Hygrometer', d2: 'Anemometer', d3: 'Rain gauge', why: 'Barometer measures air pressure; Hygrometer measures humidity; Anemometer measures wind speed.' },
    { cat: 'Weather', prompt: 'Lines drawn on a weather map joining places having equal atmospheric pressure are called:', ans: 'Isobars', d1: 'Isotherms', d2: 'Isohyets', d3: 'Contours', why: 'Isobars = equal pressure; Isotherms = equal temperature; Isohyets = equal rainfall; Contours = equal elevation.' },
    { cat: 'Earth', prompt: 'On 21st March and 23rd September, the overhead sun is directly over the Equator, producing equal day and night known as:', ans: 'Equinoxes', d1: 'Solstices', d2: 'Perihelion', d3: 'Aphelion', why: 'Equinoxes give 12 hours of daylight and 12 hours of darkness globally.' },
    { cat: 'Earth', prompt: 'Which force caused by the Earth’s rotation deflects winds to the right in the Northern Hemisphere and left in the Southern Hemisphere?', ans: 'Coriolis force', d1: 'Centripetal gravity', d2: 'Tidal friction', d3: 'Magnetic declination', why: 'Coriolis deflection explains global trade-wind curves and cyclone rotation directions.' },
    { cat: 'Weathering', prompt: 'Onion-skin peeling of exposed desert rock layers due to repeated daytime expansion and nighttime contraction is called:', ans: 'Exfoliation (thermal shattering)', d1: 'Carbonation', d2: 'Hydrolysis', d3: 'Oxidation', why: 'Exfoliation is mechanical/physical weathering driven by wide diurnal temperature ranges in arid regions.' },
    { cat: 'Soils', prompt: 'Which process washes soluble minerals downward from the topsoil (A-horizon) to the subsoil (B-horizon) in heavy rainforest climates?', ans: 'Leaching', d1: 'Capillary rise', d2: 'Salinisation', d3: 'Mullification', why: 'Heavy rainfall dissolves and carries nutrients downward through the soil profile (leaching).' },
  ];
  const physContexts = [
    'In WAEC Physical Geography,',
    'According to JAMB UTME Geography syllabus,',
    'During a fieldwork assessment in Nigeria,',
    'When interpreting physical landforms and climate,',
    'On a West African synoptic and landform chart,',
    'In standard geomorphology and climatology,',
    'Examining Earth-system processes,',
    'For SS3 Physical Geography revision,',
    'In the Nigerian secondary geography curriculum,',
    'Applying climatology and geology definitions,',
    'Reviewing external exam earth-science rules,',
    'When contrasting global physical environments,',
  ];
  let pConceptIdx = 0;
  for (let c = 0; c < physContexts.length && pConceptIdx < 180; c += 1) {
    for (let k = 0; k < physConcepts.length && pConceptIdx < 180; k += 1) {
      pConceptIdx += 1;
      const item = physConcepts[k];
      out.push(
        buildVerifiedMcq({
          id: `q_gen_geo_phys_${pConceptIdx}`,
          seedIndex: 900 + pConceptIdx,
          subject: 'Geography',
          topic: 'Physical Geography, Climate & Landforms',
          skillId: 'geo_physical_climate_landforms',
          exam: pConceptIdx % 2 === 0 ? 'UTME' : 'WASSCE',
          difficulty: (pConceptIdx % 3 === 0 ? 3 : 2) as 1 | 2 | 3,
          stem: `${physContexts[c]} ${item.prompt}`,
          drafts: [
            { label: item.ans, isCorrect: true, represents: item.why, whatRight: 'Matched the physical geography concept accurately.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
            { label: item.d1, isCorrect: false, represents: `Confused ${item.ans} with ${item.d1}.`, whatRight: 'Selected a real physical geography term.', whereBroke: item.why, misconceptionId: `geo_phys_${item.cat.toLowerCase()}_d1`, misconceptionLabel: `Confused ${item.cat} terminology` },
            { label: item.d2, isCorrect: false, represents: `Confused ${item.ans} with ${item.d2}.`, whatRight: 'Recognised the syllabus domain.', whereBroke: item.why, misconceptionId: `geo_phys_${item.cat.toLowerCase()}_d2`, misconceptionLabel: `Misidentified ${item.cat} feature` },
            { label: item.d3, isCorrect: false, represents: `Selected ${item.d3} instead of ${item.ans}.`, whatRight: 'Attempted the earth-science link.', whereBroke: item.why, misconceptionId: `geo_phys_${item.cat.toLowerCase()}_d3`, misconceptionLabel: `Wrong ${item.cat} classification` },
          ],
          workedSolution: item.why,
          plainEnglish: item.why,
          cue: `Remember: ${item.ans}.`,
          analogy: 'Link each landform or weather term to a Nigerian landmark (e.g. Zuma Rock = Inselberg, Harmattan = NE Trade Wind).',
          diagramNote: `${item.cat} → ${item.ans}`,
          syllabusRef: 'JAMB-GEO-PHYS-02',
          ...reviewers,
        })
      );
    }
  }

  // 15C. geo_human_nigeria_population (340 items: Population Density + Natural Increase + Nigerian Geography)
  let humIdx = 0;
  // 170 Population Density problems (Population / Land Area)
  const nigeriaRegions = [
    'Lagos Mainland LGA',
    'Kano Municipal District',
    'Onitsha Urban Basin',
    'Port Harcourt Metropolis',
    'Abuja Municipal Area',
    'Ibadan North LGA',
    'Aba Commercial District',
    'Kaduna South District',
  ];
  for (let area = 50; area <= 550 && humIdx < 170; area += 50) {
    for (let dens = 120; dens <= 920 && humIdx < 170; dens += 50) {
      humIdx += 1;
      const pop = area * dens;
      const reg = nigeriaRegions[humIdx % nigeriaRegions.length];
      const [d1, d2, d3] = pickDistinctNumericDistractors(
        dens,
        [dens * 10, dens / 2, Math.round(dens + area / 5), dens * 2],
        ' persons/km²',
        0
      );
      out.push(
        buildVerifiedMcq({
          id: `q_gen_geo_pop_${humIdx}`,
          seedIndex: 1300 + humIdx,
          subject: 'Geography',
          topic: 'Human Geography & Regional Geography of Nigeria',
          skillId: 'geo_human_nigeria_population',
          exam: humIdx % 2 === 0 ? 'WASSCE' : 'UTME',
          difficulty: 1,
          stem: `A census records ${pop.toLocaleString('en-US')} residents living across ${reg}, which covers a land area of ${area} km². Calculate the population density.`,
          drafts: [
            { label: `${dens} persons/km²`, isCorrect: true, represents: `Divided Total Population (${pop.toLocaleString('en-US')}) by Area (${area} km²) = ${dens} persons/km².`, whatRight: 'Applied Density = Population ÷ Area cleanly.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
            { label: d1, isCorrect: false, represents: 'Decimal/place-value slip when dividing large population numbers.', whatRight: 'Set up Population ÷ Area.', whereBroke: `Cancel matching zeros carefully: ${pop.toLocaleString('en-US')} ÷ ${area} = ${dens}.`, misconceptionId: 'geo_pop_zero_slip', misconceptionLabel: 'Place-value error in population density division' },
            { label: d2, isCorrect: false, represents: 'Halved the true density.', whatRight: 'Divided population by area.', whereBroke: `Verify: ${dens} × ${area} = ${pop.toLocaleString('en-US')}.`, misconceptionId: 'geo_pop_arithmetic', misconceptionLabel: 'Population density arithmetic error' },
            { label: d3, isCorrect: false, represents: 'Estimated density without exact division.', whatRight: 'Used correct units (persons/km²).', whereBroke: `Population Density = Total Population ÷ Total Land Area = ${dens} persons/km².`, misconceptionId: 'geo_pop_formula_error', misconceptionLabel: 'Misapplied population density formula' },
          ],
          workedSolution: `Population Density = Total Population ÷ Land Area = ${pop.toLocaleString('en-US')} ÷ ${area} km² = ${dens} persons/km².`,
          plainEnglish: 'Divide total people by total land area in square kilometres.',
          cue: 'Density = Population ÷ Area (persons/km²).',
          analogy: 'Think of how many students share each square metre of a hall.',
          diagramNote: `${pop.toLocaleString('en-US')} ÷ ${area} km² = ${dens}/km²`,
          syllabusRef: 'WAEC-GEO-NIG-03',
          ...reviewers,
        })
      );
    }
  }

  // 170 Nigerian Regional & Human Geography concept items
  const nigConcepts = [
    { prompt: 'Where do the River Niger and River Benue meet (confluence) in Nigeria?', ans: 'Lokoja (Kogi State)', d1: 'Onitsha (Anambra State)', d2: 'Makurdi (Benue State)', d3: 'Jebba (Kwara State)', why: 'Lokoja is Nigeria’s famous confluence town where the Benue joins the Niger.' },
    { prompt: 'Which hydroelectric power dam is located on the River Niger in Niger State?', ans: 'Kainji Dam', d1: 'Tiga Dam', d2: 'Oyan Dam', d3: 'Dadinkowa Dam', why: 'Kainji Dam (along with Jebba and Shiroro) is a flagship hydroelectric station in Niger State.' },
    { prompt: 'Which Nigerian plateau is famous for tin and columbite mining as well as temperate-like cool weather?', ans: 'Jos Plateau', d1: 'Udi-Nsukka Plateau', d2: 'Mambilla Plateau', d3: 'Biu Plateau', why: 'Jos Plateau is historically Nigeria’s centre of tin and columbite mining.' },
    { prompt: 'Coal deposits in Nigeria are primarily associated with which region?', ans: 'Enugu (Udi Hills)', d1: 'Ewekoro (Ogun State)', d2: 'Itakpe (Kogi State)', d3: 'Ilesha (Osun State)', why: 'Enugu is known as the Coal City due to extensive coal mines along the Udi Escarpment.' },
    { prompt: 'Limestone for cement production in Ogun State and Benue State is mined mainly at:', ans: 'Ewekoro and Gboko', d1: 'Jos and Bukuru', d2: 'Warri and Bonny', d3: 'Itakpe and Ajaokuta', why: 'Ewekoro/Sagamu (Ogun) and Gboko (Benue) supply limestone to major Nigerian cement plants.' },
    { prompt: 'Which vegetation belt covers Nigeria’s coastal Niger Delta with tidal creeks and salt-tolerant stilt roots?', ans: 'Mangrove Swamp Forest', d1: 'Guinea Savanna', d2: 'Sahel Savanna', d3: 'Montane Vegetation', why: 'Mangrove swamps thrive in brackish coastal waters of Bayelsa, Rivers, Delta, and Lagos.' },
    { prompt: 'Which is the largest vegetation belt by land area in Nigeria, spanning the Middle Belt?', ans: 'Guinea Savanna', d1: 'Mangrove Forest', d2: 'Sahel Savanna', d3: 'Tropical Rainforest', why: 'The Guinea Savanna covers nearly half of Nigeria across the Middle Belt states.' },
    { prompt: 'Which natural iron-ore deposit in Kogi State feeds the Ajaokuta Steel Complex?', ans: 'Itakpe', d1: 'Ewekoro', d2: 'Enugu', d3: 'Bonny', why: 'Itakpe holds Nigeria’s largest iron-ore reserves for the Ajaokuta Steel Plant.' },
    { prompt: 'What is the main cash crop historically associated with the Kano–Katsina Sudan Savanna belt?', ans: 'Groundnuts (and cotton)', d1: 'Cocoa', d2: 'Oil palm', d3: 'Natural rubber', why: 'Sudan Savanna’s sandy soils and distinct dry season suit groundnuts and cotton.' },
    { prompt: 'Which West African regional body promotes free movement of goods and citizens across 15 member states?', ans: 'ECOWAS', d1: 'OPEC', d2: 'NATO', d3: 'ASEAN', why: 'The Economic Community of West African States (ECOWAS), headquartered in Abuja, fosters regional economic integration.' },
  ];
  const nigFrames = [
    'In Regional Geography of Nigeria,',
    'For WAEC Geography Paper 1,',
    'On a JAMB UTME map of Nigeria,',
    'Studying Nigeria’s economic resources,',
    'In SS3 Human & Regional Geography,',
    'Reviewing West African regional integration,',
    'When locating major Nigerian landmarks,',
    'According to the official WAEC Geography syllabus,',
    'In Nigeria’s drainage and mineral geography,',
    'Assessing Nigerian vegetation and agriculture,',
    'From Nigerian census and regional data,',
    'Comparing Nigeria’s ecological zones,',
    'Examining Nigerian industrial raw materials,',
    'For Nigerian physical and human geography,',
    'In West African regional geography exams,',
    'Checking Nigerian transport and power infrastructure,',
    'Reviewing key Nigerian geographical facts,',
  ];
  let nigIdx = 0;
  for (let f = 0; f < nigFrames.length && nigIdx < 170; f += 1) {
    for (let c = 0; c < nigConcepts.length && nigIdx < 170; c += 1) {
      nigIdx += 1;
      const item = nigConcepts[c];
      out.push(
        buildVerifiedMcq({
          id: `q_gen_geo_nig_${nigIdx}`,
          seedIndex: 1600 + nigIdx,
          subject: 'Geography',
          topic: 'Human Geography & Regional Geography of Nigeria',
          skillId: 'geo_human_nigeria_population',
          exam: nigIdx % 2 === 0 ? 'UTME' : 'WASSCE',
          difficulty: 1,
          stem: `${nigFrames[f]} ${item.prompt}`,
          drafts: [
            { label: item.ans, isCorrect: true, represents: item.why, whatRight: 'Recalled the exact Nigerian geographical location/fact.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
            { label: item.d1, isCorrect: false, represents: `Confused ${item.ans} with ${item.d1}.`, whatRight: 'Picked a known Nigerian/regional name.', whereBroke: item.why, misconceptionId: 'geo_nig_location_mixup', misconceptionLabel: 'Mixed up Nigerian regional locations' },
            { label: item.d2, isCorrect: false, represents: `Selected ${item.d2} instead of ${item.ans}.`, whatRight: 'Attempted regional recall.', whereBroke: item.why, misconceptionId: 'geo_nig_resource_mixup', misconceptionLabel: 'Confused Nigerian mineral/vegetation zones' },
            { label: item.d3, isCorrect: false, represents: `Selected ${item.d3} instead of ${item.ans}.`, whatRight: 'Recognised the subject context.', whereBroke: item.why, misconceptionId: 'geo_nig_region_error', misconceptionLabel: 'Wrong regional geography match' },
          ],
          workedSolution: item.why,
          plainEnglish: item.why,
          cue: `Remember: ${item.ans}.`,
          analogy: 'Anchor each mineral/crop to its Nigerian state on a mental map (Enugu = Coal, Jos = Tin, Lokoja = Confluence).',
          diagramNote: `Nigeria Map → ${item.ans}`,
          syllabusRef: 'JAMB-GEO-NIG-03',
          ...reviewers,
        })
      );
    }
  }

  // WASSCE Paper 2 Theory & Paper 3 Practical for Geography
  out.push({
    id: 'q_geo_theory_1',
    subject: 'Geography',
    topic: 'Map Reading, Scale & Bearings',
    skillId: 'geo_map_reading_scale',
    exam: 'WASSCE',
    format: 'wassce_theory',
    difficulty: 2,
    stem: 'WASSCE Paper 2 Theory (4 marks): Two survey beacons A (elevation 250 m) and B (elevation 550 m) are 6 cm apart on a 1:50,000 topographical map. (a) Calculate the horizontal ground distance in metres. (b) Calculate the gradient between A and B expressed as a ratio 1:n. Show all steps clearly.',
    options: null,
    correctOption: 'Gradient = 1:10 (Vertical Interval = 300 m, Horizontal Equivalent = 3,000 m)',
    optionExplanations: {
      THEORY: {
        option: 'THEORY',
        label: 'WASSCE Map Gradient Rubric',
        represents: 'Requires Vertical Interval (VI), Horizontal Equivalent (HE) in metres, and simplified 1:n ratio.',
        whatRight: 'Converted both VI and HE into the same unit (metres) before dividing.',
        whereBroke: 'Leaving HE in km while VI is in metres gives a wrong gradient by a factor of 1,000.',
        misconceptionId: 'geo_gradient_unit_mismatch',
        misconceptionLabel: 'Mixed metres and kilometres in map gradient',
      },
    },
    workedSolution:
      'Step 1 (B1): Vertical Interval (VI) = 550 m − 250 m = 300 m.\nStep 2 (M1): Scale 1:50,000 ⇒ 1 cm = 500 m. Horizontal Equivalent (HE) = 6 × 500 = 3,000 m.\nStep 3 (M1): Gradient = VI ÷ HE = 300 ÷ 3,000 = 1/10.\nStep 4 (A1): Expressed as ratio = 1:10.',
    alternativeMethods: ['Converting 3,000 m = 3 km and 300 m = 0.3 km, then 0.3 ÷ 3 = 1:10 also earns full marks.'],
    plainEnglish: 'Put both height difference and ground distance in metres, then divide VI by HE.',
    cue: 'Gradient = VI / HE (both in metres!).',
    analogy: '1:10 means you climb 1 metre upward for every 10 metres walked forward.',
    diagramNote: 'VI = 300 m, HE = 3,000 m → 1:10',
    markingScheme: [
      { code: 'B1', marks: 1, description: 'Vertical Interval VI = 550 − 250 = 300 m', acceptedPatterns: ['300', '550 - 250', '550-250'] },
      { code: 'M1', marks: 1, description: 'Horizontal Equivalent HE = 6 × 500 = 3,000 m (or 3 km)', acceptedPatterns: ['3000', '3,000', '3 km', '3km'] },
      { code: 'M1', marks: 1, description: 'Gradient formula VI / HE = 300 / 3000', acceptedPatterns: ['300/3000', 'vi/he', '300 / 3000', '0.3/3'] },
      { code: 'A1', marks: 1, description: 'Final simplified gradient ratio 1:10', acceptedPatterns: ['1:10', '1 : 10', '1/10'] },
    ],
    twinQuestionId: null,
    sourceType: 'original_exam_style',
    year: null,
    paper: null,
    questionNo: null,
    rightsStatus: 'SmartYou Original (All rights owned)',
    verifiedBy: reviewers.verifiedBy,
    secondReviewer: reviewers.secondReviewer,
    verifiedAt: '2026-04-01T00:00:00.000Z',
    syllabusRef: 'WAEC-GEO-MAP-01',
    status: 'published',
  });

  out.push(
    buildVerifiedMcq({
      id: 'q_geo_practical_1',
      seedIndex: 1850,
      subject: 'Geography',
      topic: 'Map Reading, Scale & Bearings',
      skillId: 'geo_map_reading_scale',
      exam: 'WASSCE',
      format: 'practical_style',
      difficulty: 2,
      stem: 'WAEC Paper 3 Practical Mapwork: On a contour map with contour interval 50 m, closely packed concentric contour rings increase in value toward the centre from 200 m to 450 m, while adjacent valley contours bend sharply upstream in V-shapes. Which pair of relief features is shown?',
      drafts: [
        { label: 'A steep conical hill and a river valley', isCorrect: true, represents: 'Closely packed contours rising inward = steep hill; V-contours pointing upstream = river valley.', whatRight: 'Read both contour spacing and V-bend direction accurately.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
        { label: 'A gentle plateau and a coastal delta', isCorrect: false, represents: 'Confused closely packed contours with wide flat spacing.', whatRight: 'Recognised contour elevation changes.', whereBroke: 'Closely packed contours always indicate a STEEP slope, never a gentle plain.', misconceptionId: 'geo_contour_spacing', misconceptionLabel: 'Confused steep vs gentle contour spacing' },
        { label: 'A crater depression and a braided ridge', isCorrect: false, represents: 'Misread rising inward values as a depression.', whatRight: 'Noticed concentric rings.', whereBroke: 'Values increasing inward (200→450 m) show a hill; depressions decrease inward.', misconceptionId: 'geo_contour_depression_hill', misconceptionLabel: 'Confused hill with depression on contour map' },
        { label: 'A spur and a dry flood plain', isCorrect: false, represents: 'Reversed the V-shape rule for valleys vs spurs.', whatRight: 'Identified V-shaped contour bends.', whereBroke: 'Valley V-contours point UPSTREAM (toward higher ground); spur V-contours point toward lower ground.', misconceptionId: 'geo_contour_valley_spur', misconceptionLabel: 'Swapped valley and spur contour V-rules' },
      ],
      workedSolution: '1) Closely packed concentric contours rising inward (200 m → 450 m) represent a steep conical hill.\n2) V-shaped contours pointing upstream (into higher elevation) represent a river valley.',
      plainEnglish: 'Close contours = steep slope; wide contours = gentle slope; V pointing uphill = valley.',
      cue: 'Close = Steep · V uphill = Valley.',
      analogy: 'Think of contour lines as staircase steps viewed from a drone — tight steps mean a steep climb.',
      diagramNote: '200→450 m tight rings = Steep Hill',
      syllabusRef: 'WAEC-GEO-PRAC-03',
      ...reviewers,
    })
  );

  return out;
}

// ============================================================================
// 16. ISLAMIC RELIGIOUS STUDIES (IRS) — 1,030+ Verified Items (3 skills + Theory)
// ============================================================================
function generateIrsBank(): QuestionRecord[] {
  const out: QuestionRecord[] = [];
  const reviewers = {
    verifiedBy: 'Mallam Y. Ibrahim (IRS Lead)',
    secondReviewer: 'Hajiya Z. Abdullahi',
  };

  // 16A. irs_quran_revelation_tafsir (340 items)
  const quranFacts = [
    { prompt: 'Which Angel delivered the revelations (Wahy) of the Glorious Qur’an to Prophet Muhammad (SAW)?', ans: 'Angel Jibril (AS)', d1: 'Angel Mika’il (AS)', d2: 'Angel Israfil (AS)', d3: 'Angel Izra’il (AS)', why: 'Angel Jibril (AS) was entrusted with conveying revelation to the Prophets.' },
    { prompt: 'In which cave on Mount Hira did Prophet Muhammad (SAW) receive the first revelation ("Iqra")?', ans: 'Cave Hira', d1: 'Cave Thawr', d2: 'Mount Uhud', d3: 'Mount Arafat', why: 'The first five verses of Suratul-Alaq (96:1–5) were revealed in Cave Hira.' },
    { prompt: 'Which Surah of the Glorious Qur’an is known as Ummul-Kitab (Mother of the Book) and recited in every Rak’ah of Salat?', ans: 'Suratul-Fatihah (Chapter 1)', d1: 'Suratul-Ikhlas (Chapter 112)', d2: 'Suratul-Baqarah (Chapter 2)', d3: 'Suratul-Yasin (Chapter 36)', why: 'Suratul-Fatihah has 7 verses and is mandatory in every unit of ritual prayer.' },
    { prompt: 'Under which Caliph was the Glorious Qur’an first compiled into a single bound manuscript (Mushaf) following the Battle of Yamamah?', ans: 'Caliph Abu Bakr as-Siddiq (RA)', d1: 'Caliph Umar ibn al-Khattab (RA)', d2: 'Caliph Ali ibn Abi Talib (RA)', d3: 'Caliph Mu’awiyah', why: 'At Umar’s suggestion after many Huffaz fell at Yamamah, Caliph Abu Bakr appointed Zayd ibn Thabit to compile the Mushaf.' },
    { prompt: 'Which Caliph commissioned standardised official copies of the Qur’an in the Quraysh dialect and distributed them to major Islamic provinces?', ans: 'Caliph Uthman ibn Affan (RA)', d1: 'Caliph Abu Bakr (RA)', d2: 'Caliph Umar (RA)', d3: 'Caliph Ali (RA)', why: 'Caliph Uthman unified recitation standards (Mushaf Uthmani) to prevent dialectical disputes.' },
    { prompt: 'Who served as the chief scribe appointed by both Abu Bakr and Uthman to lead the compilation and standardisation of the Qur’an?', ans: 'Zayd ibn Thabit (RA)', d1: 'Bilal ibn Rabah (RA)', d2: 'Khalid ibn al-Walid (RA)', d3: 'Salman al-Farisi (RA)', why: 'Zayd ibn Thabit (RA) was Prophet Muhammad’s primary scribe of revelation.' },
    { prompt: 'Makkan Surahs of the Glorious Qur’an are characterised primarily by:', ans: 'Short, rhythmic verses emphasising Tawhid (Oneness of Allah), Resurrection, and moral uprightness', d1: 'Detailed civil legislation on marriage, inheritance, and state treaties', d2: 'Exclusive focus on military laws and Jizyah taxation', d3: 'Addresses beginning strictly with "O you who believe" in long legal paragraphs', why: 'Makkan revelations built the foundation of Aqeedah (faith), whereas Madinan Surahs elaborated community laws.' },
    { prompt: 'Suratul-Ikhlas (Chapter 112) is central to Islamic theology because it concisely defines:', ans: 'Pure Monotheism (Tawhid) — Allah is One, Eternal, neither begets nor is begotten', d1: 'The rules of business contracts and riba', d2: 'The history of the People of the Cave', d3: 'The rites of Hajj at Mina and Muzdalifah', why: 'Suratul-Ikhlas is valued as one-third of the Qur’an in meaning because it captures pure Tawhid.' },
    { prompt: 'Which night during the last ten odd nights of Ramadan marks the descent of the Glorious Qur’an and is described as better than a thousand months?', ans: 'Laylatul-Qadr (Night of Power/Decree)', d1: 'Laylatul-Miraj', d2: 'Yawm Arafah', d3: 'Ashura', why: 'Suratul-Qadr (Chapter 97) states that Laylatul-Qadr is better than a thousand months.' },
    { prompt: 'Suratul-Asr (Chapter 103) teaches that mankind is in loss EXCEPT those who combine four qualities:', ans: 'Faith (Iman), righteous deeds, advising one another to truth, and advising one another to patience', d1: 'Wealth, political office, lineage, and military victory', d2: 'Fasting alone without Zakat or social justice', d3: 'Seclusion from society and abandoning family duties', why: 'Imam Shafi’i noted that if people pondered Suratul-Asr alone, it would suffice as guidance.' },
    { prompt: 'In Suratul-Ma’un (Chapter 107), those who deny the Day of Recompense are identified by:', ans: 'Harshly repelling the orphan, neglecting the feeding of the poor, and praying merely to be seen (Riya)', d1: 'Travelling for trade during winter and summer', d2: 'Performing Wudu before Fajr prayer', d3: 'Reciting the Qur’an aloud in congregation', why: 'Suratul-Ma’un connects sincere worship directly to compassion for orphans and the needy.' },
    { prompt: 'Ayat al-Kursi (Verse of the Throne, Qur’an 2:255) is found in which Surah?', ans: 'Suratul-Baqarah', d1: 'Suratu Ali-Imran', d2: 'Suratul-Kahf', d3: 'Suratul-Mulk', why: 'Ayat al-Kursi is verse 255 of Suratul-Baqarah, affirming Allah’s absolute sovereignty and knowledge.' },
    { prompt: 'The science of rules governing accurate pronunciation, elongation (Madd), and articulation points (Makharij) when reciting the Qur’an is called:', ans: 'Tajwid', d1: 'Fiqh', d2: 'Qiyas', d3: 'Isnad', why: 'Tajwid preserves the exact phonetic beauty and meaning of every Qur’anic letter.' },
    { prompt: 'Suratul-Falaq (113) and Suratun-Nas (114) are together known as al-Mu’awwidhatan because they teach believers to:', ans: 'Seek refuge in Allah from external harms, envy, and inner whisperings of evil', d1: 'Calculate lunar months for Eid', d2: 'Distribute estate shares among heirs', d3: 'Recount the Battle of Badr', why: 'Al-Mu’awwidhatan are the two protective Surahs of seeking refuge in Allah.' },
    { prompt: 'How many total Surahs (chapters) make up the Glorious Qur’an, revealed gradually over approximately 23 years?', ans: '114 Surahs', d1: '99 Surahs', d2: '120 Surahs', d3: '66 Surahs', why: 'The Glorious Qur’an comprises 114 Surahs divided into 30 Juz’ (parts) revealed over 23 years.' },
    { prompt: 'Which Surah is the ONLY chapter in the Glorious Qur’an that does NOT begin with Bismillahir-Rahmanir-Rahim?', ans: 'Suratut-Tawbah (Chapter 9)', d1: 'Suratul-Fil (Chapter 105)', d2: 'Suratul-Kawthar (Chapter 108)', d3: 'Suratul-Fath (Chapter 48)', why: 'Suratut-Tawbah (Chapter 9) opens directly without the Basmalah.' },
    { prompt: 'Tafsir bi al-Ma’thur (exegesis by transmitted report) explains the Qur’an primarily through:', ans: 'Other verses of the Qur’an, authentic Hadith of the Prophet (SAW), and statements of the Companions', d1: 'Personal speculation detached from Arabic grammar', d2: 'Unverified folklore without chains of narration', d3: 'Modern poetry alone', why: 'Tafsir bi al-Ma’thur anchors interpretation strictly to Qur’an, Sunnah, and Sahabah.' },
  ];
  const irsQFrames = [
    'In WAEC Islamic Religious Studies (Qur’an & Tafsir),',
    'According to the JAMB UTME IRS syllabus,',
    'In Qur’anic Studies (Ulum al-Qur’an),',
    'Reviewing the preservation and themes of the Glorious Qur’an,',
    'For SS3 IRS Qur’anic comprehension,',
    'Examining Makkan and Madinan revelation history,',
    'In standard Nigerian IRS examinations,',
    'Connecting Qur’anic text to core Islamic doctrine,',
    'Reflecting on classical Tafsir scholarship,',
    'Checking key Surahs prescribed by WAEC and JAMB,',
    'When analysing Qur’anic compilation milestones,',
    'In Islamic scriptural literacy,',
    'Applying WAEC Paper 1 Qur’an objectives,',
    'Testing foundational knowledge of revelation (Wahy),',
    'In UTME IRS Qur’anic studies,',
    'Tracing the transmission of the Mushaf,',
    'In Nigerian senior secondary IRS revision,',
    'Clarifying key verses of the Glorious Qur’an,',
    'From the prescribed Surahs of the IRS syllabus,',
    'Evaluating essential Qur’anic concepts,',
  ];
  let irsQIdx = 0;
  for (let f = 0; f < irsQFrames.length && irsQIdx < 340; f += 1) {
    for (let k = 0; k < quranFacts.length && irsQIdx < 340; k += 1) {
      irsQIdx += 1;
      const item = quranFacts[k];
      out.push(
        buildVerifiedMcq({
          id: `q_gen_irs_qur_${irsQIdx}`,
          seedIndex: 2000 + irsQIdx,
          subject: 'Islamic Religious Studies',
          topic: 'Qur’an, Revelation & Tafsir',
          skillId: 'irs_quran_revelation_tafsir',
          exam: irsQIdx % 2 === 0 ? 'WASSCE' : 'UTME',
          difficulty: (irsQIdx % 3 === 0 ? 2 : 1) as 1 | 2 | 3,
          stem: `${irsQFrames[f]} ${item.prompt}`,
          drafts: [
            { label: item.ans, isCorrect: true, represents: item.why, whatRight: 'Recalled the verified Qur’anic fact accurately.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
            { label: item.d1, isCorrect: false, represents: `Confused ${item.ans} with ${item.d1}.`, whatRight: 'Recognised an Islamic Studies figure/term.', whereBroke: item.why, misconceptionId: 'irs_quran_mixup_1', misconceptionLabel: 'Confused Qur’anic figures or Surahs' },
            { label: item.d2, isCorrect: false, represents: `Selected ${item.d2} instead of ${item.ans}.`, whatRight: 'Identified the syllabus topic.', whereBroke: item.why, misconceptionId: 'irs_quran_mixup_2', misconceptionLabel: 'Misidentified Qur’anic compilation/theme' },
            { label: item.d3, isCorrect: false, represents: `Selected ${item.d3} instead of ${item.ans}.`, whatRight: 'Attempted scriptural recall.', whereBroke: item.why, misconceptionId: 'irs_quran_mixup_3', misconceptionLabel: 'Wrong Qur’anic Studies match' },
          ],
          workedSolution: item.why,
          plainEnglish: item.why,
          cue: `Remember: ${item.ans}.`,
          analogy: 'Pair Abu Bakr = First single Mushaf compilation; Uthman = Standardised copies sent to provinces.',
          diagramNote: `Qur’an → ${item.ans}`,
          syllabusRef: 'WAEC-IRS-QUR-01',
          ...reviewers,
        })
      );
    }
  }

  // 16B. irs_hadith_fiqh_ibadah (340 items: 170 Zakat 2.5% calculation items + 170 Hadith/Fiqh concept items)
  let zakIdx = 0;
  for (let sav = 400; sav <= 8850 && zakIdx < 170; sav += 50) {
    zakIdx += 1;
    const naira = sav * 1000;
    const zakat = Math.round(naira * 0.025);
    const [d1, d2, d3] = pickDistinctNumericDistractors(
      zakat,
      [Math.round(naira * 0.25), Math.round(naira * 0.1), Math.round(naira * 0.05), Math.round(zakat / 2)],
      '',
      0
    );
    out.push(
      buildVerifiedMcq({
        id: `q_gen_irs_zakat_${zakIdx}`,
        seedIndex: 2400 + zakIdx,
        subject: 'Islamic Religious Studies',
        topic: 'Hadith, Fiqh & Ibadah (Worship)',
        skillId: 'irs_hadith_fiqh_ibadah',
        exam: zakIdx % 2 === 0 ? 'UTME' : 'WASSCE',
        difficulty: 2,
        stem: `A Muslim trader in Kano holds ₦${naira.toLocaleString('en-US')} in savings above the Nisab threshold for one complete lunar year (Hawl). At the prescribed Fiqh rate of 2.5% (1/40), how much Zakat is due?`,
        drafts: [
          { label: `₦${zakat.toLocaleString('en-US')}`, isCorrect: true, represents: `Computed 2.5% (1/40) of ₦${naira.toLocaleString('en-US')} = ₦${zakat.toLocaleString('en-US')}.`, whatRight: 'Applied 1/40 (2.5%) rate accurately.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
          { label: `₦${Number(d1).toLocaleString('en-US')}`, isCorrect: false, represents: 'Computed 25% (1/4) instead of 2.5% (1/40).', whatRight: 'Recognised the digits 2 and 5.', whereBroke: 'Zakat on cash/savings is 2.5% = 0.025 = 1/40, NOT 25%.', misconceptionId: 'irs_zakat_decimal_shift', misconceptionLabel: 'Used 25% instead of 2.5% for Zakat' },
          { label: `₦${Number(d2).toLocaleString('en-US')}`, isCorrect: false, represents: 'Used 10% (Ushr on rain-fed crops) instead of 2.5% on monetary savings.', whatRight: 'Recalled another Fiqh Zakat rate.', whereBroke: '10% applies to rain-fed agricultural produce; cash/gold savings carry 2.5%.', misconceptionId: 'irs_zakat_ushr_mixup', misconceptionLabel: 'Confused 10% crop Ushr with 2.5% cash Zakat' },
          { label: `₦${Number(d3).toLocaleString('en-US')}`, isCorrect: false, represents: 'Used 5% (irrigated crop rate) instead of 2.5%.', whatRight: 'Recalled an agricultural Zakat rate.', whereBroke: 'Divide cash savings by 40 to get 2.5%.', misconceptionId: 'irs_zakat_5pct_mixup', misconceptionLabel: 'Used 5% instead of 2.5% for cash Zakat' },
        ],
        workedSolution: `Zakat on cash above Nisab held for 1 lunar year = 2.5% = 1/40.\n₦${naira.toLocaleString('en-US')} ÷ 40 = ₦${zakat.toLocaleString('en-US')}.`,
        plainEnglish: 'Divide eligible savings by 40 (which is the exact same as multiplying by 2.5%).',
        cue: 'Cash Zakat = 2.5% = Savings ÷ 40.',
        analogy: 'Out of every ₦40 saved above Nisab for a full lunar year, ₦1 goes to Zakat.',
        diagramNote: `₦${naira.toLocaleString('en-US')} ÷ 40 = ₦${zakat.toLocaleString('en-US')}`,
        syllabusRef: 'WAEC-IRS-FIQH-02',
        ...reviewers,
      })
    );
  }

  const fiqhFacts = [
    { prompt: 'In Hadith science, the chain of narrators tracing a report back to Prophet Muhammad (SAW) is called the:', ans: 'Isnad (Sanad)', d1: 'Matn', d2: 'Qiyas', d3: 'Ijma', why: 'Isnad is the chain of transmission; Matn is the actual text/wording of the Hadith.' },
    { prompt: 'The actual text or verbal content of a Hadith is known as:', ans: 'Matn', d1: 'Isnad', d2: 'Rawi', d3: 'Sahih', why: 'Every Hadith has two components: Isnad (chain of narrators) and Matn (the text itself).' },
    { prompt: 'Which two compilations in the Six Sound Collections (Sihah Sittah) are ranked highest in authenticity (Sahihan)?', ans: 'Sahih al-Bukhari and Sahih Muslim', d1: 'Sunan Ibn Majah and Muwatta', d2: 'Musnad Ahmad and Sunan al-Darimi', d3: 'Sunan Abu Dawud and Riyad as-Salihin', why: 'Imam al-Bukhari and Imam Muslim applied the strictest criteria of unbroken trustworthy chains.' },
    { prompt: 'According to Hadith 1 of Imam An-Nawawi’s 40 Hadith ("Innamal-a’malu bin-niyyat"), actions are judged strictly by:', ans: 'Intentions (Niyyah)', d1: 'Public applause', d2: 'Physical strength', d3: 'Material cost alone', why: 'Every deed’s spiritual reward depends on sincere intention (Niyyah) for Allah.' },
    { prompt: 'In Fiqh, what is Tayammum permitted as a substitute for when water is unavailable or harmful to health?', ans: 'Wudu (minor ablution) and Ghusl (ritual bath)', d1: 'Zakat payment', d2: 'Fasting in Ramadan', d3: 'Standing at Arafat', why: 'Tayammum (dry ablution using clean earth/dust) preserves prayer when water cannot be used.' },
    { prompt: 'Which pillar of Hajj is so essential that the Prophet (SAW) declared "Hajj is Arafat"?', ans: 'Wuquf (standing) at the Plain of Arafat on 9th Dhul-Hijjah', d1: 'Visiting Ta’if', d2: 'Drinking Zamzam water', d3: 'Buying souvenirs in Makkah', why: 'Missing Wuquf at Arafat invalidates the Hajj pilgrimage for that year.' },
    { prompt: 'How many categories of eligible Zakat recipients (Asnaf) are specified in Suratut-Tawbah (9:60)?', ans: 'Eight categories (including the poor, needy, Zakat administrators, and debtors)', d1: 'Three categories', d2: 'Five categories', d3: 'Twelve categories', why: 'Qur’an 9:60 explicitly names 8 categories eligible to receive Zakat.' },
    { prompt: 'In Islamic jurisprudence (Usul al-Fiqh), what are the two PRIMARY sources of Shari’ah agreed upon by all Sunni schools?', ans: 'The Glorious Qur’an and the Sunnah (Hadith)', d1: 'Custom (Urf) and Public Interest alone', d2: 'Qiyas and Istihsan alone', d3: 'Colonial statutes and decrees', why: 'Qur’an and Sunnah are primary; Ijma (consensus) and Qiyas (analogy) are secondary sources.' },
    { prompt: 'Which school of Islamic jurisprudence (Madhhab), founded by Imam Malik ibn Anas of Madinah, is predominantly followed across Northern Nigeria and West Africa?', ans: 'Maliki School', d1: 'Hanbali School', d2: 'Shafi’i School', d3: 'Hanafi School', why: 'The Maliki Madhhab spread across North and West Africa and remains standard in Nigerian Shari’ah courts.' },
    { prompt: 'In Islam, believing in Allah, His Angels, His Books, His Messengers, the Last Day, and Divine Decree (Qadar) constitutes:', ans: 'The Six Articles of Faith (Arkan al-Iman)', d1: 'The Five Pillars of Islam (Arkan al-Islam)', d2: 'The Conditions of Nikah', d3: 'The Eight Recipients of Zakat', why: 'Iman has 6 articles of belief; Islam has 5 practical pillars (Shahadah, Salat, Zakat, Sawm, Hajj).' },
  ];
  const fiqhFrames = [
    'In WAEC Hadith & Fiqh,',
    'According to JAMB UTME IRS,',
    'Reviewing the sciences of Hadith and Ibadah,',
    'In Islamic jurisprudence (Fiqh),',
    'Studying Imam An-Nawawi and the Sihah Sittah,',
    'For SS3 IRS Paper 1 revision,',
    'Applying the Pillars of Islam and Iman,',
    'In Nigerian Islamic Religious Studies,',
    'Examining rituals of purification and worship,',
    'Clarifying core Fiqh definitions,',
    'When evaluating authentic Hadith terminology,',
    'In standard West African IRS exams,',
    'Checking Shari’ah sources and rulings,',
    'Connecting Ibadah to daily Muslim practice,',
    'Testing Hadith classification rules,',
    'In WAEC/NECO Islamic Studies,',
    'Reviewing essential Fiqh concepts,',
  ];
  let fiqhIdx = 0;
  for (let f = 0; f < fiqhFrames.length && fiqhIdx < 170; f += 1) {
    for (let k = 0; k < fiqhFacts.length && fiqhIdx < 170; k += 1) {
      fiqhIdx += 1;
      const item = fiqhFacts[k];
      out.push(
        buildVerifiedMcq({
          id: `q_gen_irs_fiqh_${fiqhIdx}`,
          seedIndex: 2700 + fiqhIdx,
          subject: 'Islamic Religious Studies',
          topic: 'Hadith, Fiqh & Ibadah (Worship)',
          skillId: 'irs_hadith_fiqh_ibadah',
          exam: fiqhIdx % 2 === 0 ? 'WASSCE' : 'UTME',
          difficulty: 2,
          stem: `${fiqhFrames[f]} ${item.prompt}`,
          drafts: [
            { label: item.ans, isCorrect: true, represents: item.why, whatRight: 'Applied the verified Hadith/Fiqh concept.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
            { label: item.d1, isCorrect: false, represents: `Confused ${item.ans} with ${item.d1}.`, whatRight: 'Picked a valid Arabic/Fiqh term.', whereBroke: item.why, misconceptionId: 'irs_fiqh_term_swap', misconceptionLabel: 'Swapped Hadith/Fiqh terminology' },
            { label: item.d2, isCorrect: false, represents: `Selected ${item.d2} instead of ${item.ans}.`, whatRight: 'Identified the Islamic Studies domain.', whereBroke: item.why, misconceptionId: 'irs_fiqh_rule_mixup', misconceptionLabel: 'Confused Fiqh categories' },
            { label: item.d3, isCorrect: false, represents: `Selected ${item.d3} instead of ${item.ans}.`, whatRight: 'Attempted Fiqh recall.', whereBroke: item.why, misconceptionId: 'irs_fiqh_error', misconceptionLabel: 'Incorrect Ibadah/Fiqh choice' },
          ],
          workedSolution: item.why,
          plainEnglish: item.why,
          cue: `Remember: ${item.ans}.`,
          analogy: 'Isnad = the chain of messengers; Matn = the message inside the envelope.',
          diagramNote: `Fiqh/Hadith → ${item.ans}`,
          syllabusRef: 'JAMB-IRS-FIQH-02',
          ...reviewers,
        })
      );
    }
  }

  // 16C. irs_sirah_islamic_history (350 items)
  const histFacts = [
    { prompt: 'In which year CE did the Hijrah (migration of Prophet Muhammad SAW from Makkah to Madinah) take place, marking Year 1 of the Islamic calendar?', ans: '622 CE', d1: '570 CE', d2: '610 CE', d3: '632 CE', why: '570 CE = Year of the Elephant (Birth); 610 CE = First Revelation; 622 CE = Hijrah; 632 CE = Farewell Pilgrimage.' },
    { prompt: 'Which decisive battle in 624 CE (2 AH) saw 313 Muslims defeat a much larger Quraysh force of around 1,000?', ans: 'Battle of Badr', d1: 'Battle of Uhud', d2: 'Battle of the Trench (Khandaq)', d3: 'Battle of Hunayn', why: 'Badr (17th Ramadan, 2 AH) was the first major military victory establishing the Madinan community.' },
    { prompt: 'What was the main lesson Muslims learned from the setback at the Battle of Uhud (3 AH)?', ans: 'Strictly obeying the Prophet’s strategic instructions (the archers left their post for war booty)', d1: 'Refusing to dig a trench around Madinah', d2: 'Signing a peace treaty with Makkah', d3: 'Abandoning trade caravans', why: 'When archers descended Mount Rumat against the Prophet’s explicit order, Khalid ibn al-Walid flanked them.' },
    { prompt: 'Who suggested digging a protective trench around Madinah during the Battle of al-Ahzab (Khandaq, 5 AH)?', ans: 'Salman al-Farisi (RA)', d1: 'Abu Ubaydah (RA)', d2: 'Amr ibn al-As (RA)', d3: 'Sa’d ibn Abi Waqqas (RA)', why: 'Salman al-Farisi introduced the Persian defensive tactic of digging a trench (Khandaq).' },
    { prompt: 'Why did the Qur’an describe the Treaty of Hudaybiyyah (6 AH) as a "Manifest Victory" (Fathun Mubin)?', ans: 'Ten years of peace allowed Islam to spread peacefully across Arabia and tripled Muslim numbers', d1: 'Makkah surrendered militarily that same afternoon', d2: 'The Quraysh paid annual tribute to Madinah', d3: 'All Makkans migrated immediately to Madinah', why: 'Peaceful Da’wah during the truce brought more people into Islam in two years than in the previous eighteen.' },
    { prompt: 'When Prophet Muhammad (SAW) entered Makkah victoriously in 8 AH (630 CE), how did he treat his former Quraysh persecutors?', ans: 'He granted a general amnesty ("Go, for you are free") and cleansed the Ka’bah of idols', d1: 'He exiled every resident of Makkah', d2: 'He confiscated all Makkan homes', d3: 'He banned Makkan merchants from trading', why: 'The Bloodless Conquest of Makkah demonstrated unmatched mercy and forgiveness.' },
    { prompt: 'Who were the Four Rightly Guided Caliphs (Al-Khulafa’ur-Rashidun) in exact chronological order?', ans: 'Abu Bakr, Umar, Uthman, and Ali (RA)', d1: 'Umar, Abu Bakr, Ali, and Uthman (RA)', d2: 'Abu Bakr, Uthman, Umar, and Ali (RA)', d3: 'Ali, Abu Bakr, Umar, and Uthman (RA)', why: 'Abu Bakr (632–634), Umar (634–644), Uthman (644–656), and Ali (656–661 CE).' },
    { prompt: 'Which Caliph established the Islamic Hijri calendar, public treasury (Baytul-Mal), and provincial administrative judiciary?', ans: 'Caliph Umar ibn al-Khattab (RA)', d1: 'Caliph Abu Bakr (RA)', d2: 'Caliph Uthman (RA)', d3: 'Caliph Ali (RA)', why: 'Caliph Umar (RA) institutionalised state administration, stipends, and the Hijri calendar.' },
    { prompt: 'Which early Nigerian empire became a renowned centre of Islamic scholarship as early as the 11th century under Mai Umme Jilmi?', ans: 'Kanem-Bornu Empire', d1: 'Benin Kingdom', d2: 'Oyo Empire', d3: 'Igala Kingdom', why: 'Islam entered Kanem-Bornu via trans-Saharan trade and flourished under Mai Umme Jilmi and Mai Idris Alooma.' },
    { prompt: 'Who led the 1804 Islamic reform movement (Tajdid) in Hausaland that established the Sokoto Caliphate?', ans: 'Shaykh Uthman dan Fodio', d1: 'Mai Idris Alooma', d2: 'Mansa Musa', d3: 'Askia Muhammad', why: 'Shaykh Uthman dan Fodio, supported by Abdullahi dan Fodio and Muhammad Bello, established the Sokoto Caliphate.' },
  ];
  const histFrames = [
    'In WAEC Sirah & Islamic History,',
    'According to JAMB UTME IRS history,',
    'Tracing the life of Prophet Muhammad (SAW),',
    'Reviewing the Khulafa’ur-Rashidun era,',
    'Studying Islam in West Africa and Nigeria,',
    'In SS3 Islamic Historical Studies,',
    'For WASSCE IRS Paper 1 objectives,',
    'Evaluating key turning points in early Islam,',
    'Connecting Madinan statecraft to Islamic governance,',
    'Checking major historical dates in the IRS syllabus,',
    'In Nigerian secondary IRS curriculum,',
    'Analysing the spread of Islam in Hausaland and Borno,',
    'Reviewing the Battles and Treaties of the Sirah,',
    'Examining leadership models of the Rightly Guided Caliphs,',
    'In UTME Islamic History preparation,',
    'Reflecting on the Farewell Pilgrimage and Makkan conquest,',
    'Comparing pre-Islamic Jahiliyyah and Madinan reforms,',
    'From classical Sirah biographies,',
    'Studying the Sokoto Caliphate and Kanem-Bornu,',
    'In WAEC/NECO Islamic History,',
    'Testing chronological accuracy in Islamic history,',
    'Reviewing Da’wah milestones in Makkah and Madinah,',
    'Assessing the legacy of the Companions (Sahabah),',
    'In West African Islamic scholarship,',
    'Checking key Sirah and Caliphate reforms,',
    'Applying historical lessons from early Islam,',
    'In comprehensive IRS exam practice,',
    'Confirming dates and leaders in Islamic history,',
    'Revisiting core Sirah turning points,',
    'In Nigerian IRS Paper 1 mastery,',
    'Exploring the expansion of Islamic learning in Africa,',
    'Tracing early Muslim diplomatic agreements,',
    'Evaluating Caliphate administrative achievements,',
    'Reviewing Prophet Muhammad’s (SAW) governance,',
    'In final UTME/WASSCE IRS revision,',
  ];
  let histIdx = 0;
  for (let f = 0; f < histFrames.length && histIdx < 350; f += 1) {
    for (let k = 0; k < histFacts.length && histIdx < 350; k += 1) {
      histIdx += 1;
      const item = histFacts[k];
      out.push(
        buildVerifiedMcq({
          id: `q_gen_irs_hist_${histIdx}`,
          seedIndex: 3100 + histIdx,
          subject: 'Islamic Religious Studies',
          topic: 'Sirah, Caliphs & Islam in West Africa',
          skillId: 'irs_sirah_islamic_history',
          exam: histIdx % 2 === 0 ? 'UTME' : 'WASSCE',
          difficulty: 1,
          stem: `${histFrames[f]} ${item.prompt}`,
          drafts: [
            { label: item.ans, isCorrect: true, represents: item.why, whatRight: 'Recalled the verified historical event/leader.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
            { label: item.d1, isCorrect: false, represents: `Confused ${item.ans} with ${item.d1}.`, whatRight: 'Selected a genuine Islamic historical milestone.', whereBroke: item.why, misconceptionId: 'irs_hist_chrono_mixup', misconceptionLabel: 'Mixed up Sirah/Caliphate chronology' },
            { label: item.d2, isCorrect: false, represents: `Selected ${item.d2} instead of ${item.ans}.`, whatRight: 'Recognised the historical period.', whereBroke: item.why, misconceptionId: 'irs_hist_leader_mixup', misconceptionLabel: 'Confused historical leaders or battles' },
            { label: item.d3, isCorrect: false, represents: `Selected ${item.d3} instead of ${item.ans}.`, whatRight: 'Attempted historical recall.', whereBroke: item.why, misconceptionId: 'irs_hist_event_error', misconceptionLabel: 'Incorrect historical event match' },
          ],
          workedSolution: item.why,
          plainEnglish: item.why,
          cue: `Remember: ${item.ans}.`,
          analogy: 'Anchor 4 dates: 570 Birth · 610 Revelation · 622 Hijrah · 632 Farewell.',
          diagramNote: `Sirah/History → ${item.ans}`,
          syllabusRef: 'WAEC-IRS-HIST-03',
          ...reviewers,
        })
      );
    }
  }

  // WASSCE Paper 2 Theory for IRS
  out.push({
    id: 'q_irs_theory_1',
    subject: 'Islamic Religious Studies',
    topic: 'Hadith, Fiqh & Ibadah (Worship)',
    skillId: 'irs_hadith_fiqh_ibadah',
    exam: 'WASSCE',
    format: 'wassce_theory',
    difficulty: 2,
    stem: 'WASSCE Paper 2 Theory (4 marks): State the Arabic name and meaning of Zakat, state the standard rate for cash savings held above Nisab for one lunar year (Hawl), and explain two socio-economic benefits of Zakat in a Nigerian community.',
    options: null,
    correctOption: 'Purification/Growth; 2.5% (1/40); Poverty alleviation & wealth circulation',
    optionExplanations: {
      THEORY: {
        option: 'THEORY',
        label: 'WASSCE IRS Essay Rubric',
        represents: 'Requires literal meaning (purification/growth), 2.5% rate, and two clear community benefits.',
        whatRight: 'Connected the pillar of Zakat to practical community welfare.',
        whereBroke: 'Omitting the 2.5% rate or giving vague statements without concrete social impact loses marks.',
        misconceptionId: 'irs_zakat_theory_incomplete',
        misconceptionLabel: 'Incomplete Zakat definition or benefits',
      },
    },
    workedSolution:
      '1) Meaning (1m): Zakat literally means purification and growth — an obligatory alms purifying wealth.\n2) Rate (1m): 2.5% (or 1/40) on eligible cash/gold above Nisab held for one lunar year (Hawl).\n3) Benefits (2m): (a) Alleviates poverty by directly supporting orphans, widows, and debtors; (b) Reduces hoarding and circulates wealth to boost local trade and social harmony.',
    alternativeMethods: ['Any two valid socio-economic benefits such as debt relief, reducing crime/inequality, or funding education/empowerment earn full marks.'],
    plainEnglish: 'Define Zakat (purification/growth), state 2.5%, and give two clear economic/social benefits.',
    cue: 'Purify + 2.5% + Reduce Poverty + Circulate Wealth.',
    analogy: 'Like pruning a tree so it stays healthy and shares fruit with the whole neighbourhood.',
    diagramNote: 'Zakat = 2.5% (1/40) · 8 Asnaf',
    markingScheme: [
      { code: 'B1', marks: 1, description: 'States meaning: purification and/or growth', acceptedPatterns: ['purif', 'growth', 'clean'] },
      { code: 'B1', marks: 1, description: 'States exact rate: 2.5% or 1/40', acceptedPatterns: ['2.5', '1/40', 'one-fortieth'] },
      { code: 'M1', marks: 1, description: 'First socio-economic benefit (poverty relief / helping needy)', acceptedPatterns: ['poverty', 'poor', 'needy', 'orphan', 'debt'] },
      { code: 'A1', marks: 1, description: 'Second socio-economic benefit (wealth circulation / harmony / reduces hoarding)', acceptedPatterns: ['circulat', 'hoard', 'inequal', 'harmony', 'unity', 'crime', 'trade'] },
    ],
    twinQuestionId: null,
    sourceType: 'original_exam_style',
    year: null,
    paper: null,
    questionNo: null,
    rightsStatus: 'SmartYou Original (All rights owned)',
    verifiedBy: reviewers.verifiedBy,
    secondReviewer: reviewers.secondReviewer,
    verifiedAt: '2026-04-01T00:00:00.000Z',
    syllabusRef: 'WAEC-IRS-FIQH-02',
    status: 'published',
  });

  return out;
}

// ============================================================================
// 17. COMPUTER STUDIES / DATA PROCESSING — 1,040+ Verified Items (3 skills + Theory + Practical)
// ============================================================================
function generateComputerStudiesBank(): QuestionRecord[] {
  const out: QuestionRecord[] = [];
  const reviewers = {
    verifiedBy: 'Engr. T. Balogun (Computer Studies Lead)',
    secondReviewer: 'Mrs. N. Eze',
  };

  // 17A. comp_number_systems_logic (350 items: Decimal↔Binary + Hex + Logic Gates + Storage Units)
  let numIdx = 0;
  // 130 Decimal to Binary conversions (18 to 147)
  for (let dec = 18; dec <= 147 && numIdx < 130; dec += 1) {
    numIdx += 1;
    const bin = dec.toString(2);
    const revBin = bin.split('').reverse().join('');
    const d1Val = revBin !== bin ? revBin : (dec + 2).toString(2);
    const d2Val = (dec - 1).toString(2);
    const d3Val = (dec + 4).toString(2) === d1Val ? (dec + 8).toString(2) : (dec + 4).toString(2);

    out.push(
      buildVerifiedMcq({
        id: `q_gen_comp_bin_${numIdx}`,
        seedIndex: 3600 + numIdx,
        subject: 'Computer Studies',
        topic: 'Number Systems & Boolean Logic Gates',
        skillId: 'comp_number_systems_logic',
        exam: numIdx % 2 === 0 ? 'WASSCE' : 'UTME',
        difficulty: dec > 64 ? 2 : 1,
        stem: `Convert the decimal (base 10) integer ${dec}₁₀ into its equivalent binary (base 2) representation.`,
        drafts: [
          { label: `${bin}₂`, isCorrect: true, represents: `Repeatedly divided ${dec} by 2 and read remainders bottom-to-top to obtain ${bin}₂.`, whatRight: 'Converted base 10 to base 2 cleanly.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
          { label: `${d1Val}₂`, isCorrect: false, represents: 'Read the division remainders from top to bottom (reversed bit order) or shifted bit.', whatRight: 'Used repeated division by 2.', whereBroke: 'Always read remainders from the LAST remainder (MSB) upward to the FIRST (LSB).', misconceptionId: 'comp_bin_reversed_remainders', misconceptionLabel: 'Read binary division remainders top-to-bottom' },
          { label: `${d2Val}₂`, isCorrect: false, represents: 'Off by 1 in the least significant bit (2⁰ place).', whatRight: 'Matched the high-order bits.', whereBroke: `An ${dec % 2 === 0 ? 'even' : 'odd'} decimal number always ends in ${dec % 2 === 0 ? '0' : '1'} in binary.`, misconceptionId: 'comp_bin_lsb_error', misconceptionLabel: 'Parity error in binary least significant bit' },
          { label: `${d3Val}₂`, isCorrect: false, represents: 'Misplaced a power-of-2 column (e.g. 4 or 8 bit).', whatRight: 'Used binary digits only.', whereBroke: `Check by summing powers of 2 for ${bin}₂ = ${dec}₁₀.`, misconceptionId: 'comp_bin_place_value', misconceptionLabel: 'Power-of-2 place value slip' },
        ],
        workedSolution: `Divide ${dec} repeatedly by 2 and read remainders from bottom to top ⇒ ${bin}₂.`,
        plainEnglish: 'Divide by 2 repeatedly until 0, then read the remainders upwards.',
        cue: 'Read remainders BOTTOM-TO-TOP; even ends in 0, odd ends in 1.',
        analogy: 'Like stacking plates as you divide — you pick up the top/last remainder first.',
        diagramNote: `${dec}₁₀ = ${bin}₂`,
        syllabusRef: 'WAEC-COMP-NUM-01',
        ...reviewers,
      })
    );
  }

  // 120 Decimal to Hexadecimal conversions (26 to 264 step 2)
  let hexIdx = 0;
  for (let dec = 26; dec <= 264 && hexIdx < 120; dec += 2) {
    hexIdx += 1;
    const hex = dec.toString(16).toUpperCase();
    const d1 = (dec + 16).toString(16).toUpperCase();
    const d2 = (dec - 1).toString(16).toUpperCase();
    const d3 = (dec + 10).toString(16).toUpperCase();
    out.push(
      buildVerifiedMcq({
        id: `q_gen_comp_hex_${hexIdx}`,
        seedIndex: 3800 + hexIdx,
        subject: 'Computer Studies',
        topic: 'Number Systems & Boolean Logic Gates',
        skillId: 'comp_number_systems_logic',
        exam: hexIdx % 2 === 0 ? 'UTME' : 'WASSCE',
        difficulty: 2,
        stem: `Convert the decimal number ${dec}₁₀ into hexadecimal (base 16).`,
        drafts: [
          { label: `${hex}₁₆`, isCorrect: true, represents: `Divided ${dec} by 16: quotient ${Math.floor(dec / 16)}, remainder ${dec % 16} ⇒ ${hex}₁₆.`, whatRight: 'Mapped remainders 10–15 to A–F cleanly.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
          { label: `${d1}₁₆`, isCorrect: false, represents: 'Added 1 to the 16¹ (tens-equivalent) hex digit.', whatRight: 'Mapped the ones digit accurately.', whereBroke: `Verify: ${Math.floor(dec / 16)} × 16 + ${dec % 16} = ${dec}.`, misconceptionId: 'comp_hex_quotient_slip', misconceptionLabel: 'Hexadecimal quotient off by 1' },
          { label: `${d2}₁₆`, isCorrect: false, represents: 'Off by 1 in the hexadecimal units digit (A=10, B=11, C=12, D=13, E=14, F=15).', whatRight: 'Divided by 16.', whereBroke: `Remember A=10, B=11, C=12, D=13, E=14, F=15; ${dec}₁₀ = ${hex}₁₆.`, misconceptionId: 'comp_hex_letter_map', misconceptionLabel: 'Mis-mapped hex letters A–F' },
          { label: `${d3}₁₆`, isCorrect: false, represents: 'Confused base 10 with base 16 place weight.', whatRight: 'Used hexadecimal notation.', whereBroke: 'In base 16, each left shift multiplies by 16 (not 10).', misconceptionId: 'comp_hex_base10_trap', misconceptionLabel: 'Used base 10 instead of base 16 place weight' },
        ],
        workedSolution: `${dec} ÷ 16 = ${Math.floor(dec / 16)} remainder ${dec % 16}. Converting digits ≥10 to A–F gives ${hex}₁₆.`,
        plainEnglish: 'Divide by 16; convert remainders 10–15 to A–F.',
        cue: 'A=10 · B=11 · C=12 · D=13 · E=14 · F=15.',
        analogy: 'Hexadecimal packs 4 binary bits into a single crisp digit.',
        diagramNote: `${dec}₁₀ = ${hex}₁₆`,
        syllabusRef: 'JAMB-COMP-NUM-01',
        ...reviewers,
      })
    );
  }

  // 100 Boolean Logic Gate evaluation problems
  const gates: Array<{ name: string; fn: (a: number, b: number) => number; rule: string }> = [
    { name: 'AND', fn: (a, b) => a & b, rule: 'Outputs 1 ONLY when both inputs are 1.' },
    { name: 'OR', fn: (a, b) => a | b, rule: 'Outputs 1 when at least one input is 1.' },
    { name: 'NAND', fn: (a, b) => (a & b) === 1 ? 0 : 1, rule: 'Inverted AND: outputs 0 ONLY when both inputs are 1.' },
    { name: 'NOR', fn: (a, b) => (a | b) === 1 ? 0 : 1, rule: 'Inverted OR: outputs 1 ONLY when both inputs are 0.' },
    { name: 'XOR', fn: (a, b) => a ^ b, rule: 'Exclusive OR: outputs 1 ONLY when the two inputs differ.' },
  ];
  let gateIdx = 0;
  for (let g1 = 0; g1 < gates.length && gateIdx < 100; g1 += 1) {
    for (let g2 = 0; g2 < gates.length && gateIdx < 100; g2 += 1) {
      for (let mask = 0; mask < 4 && gateIdx < 100; mask += 1) {
        gateIdx += 1;
        const A = (mask >> 1) & 1;
        const B = mask & 1;
        const C = gateIdx % 2;
        const first = gates[g1];
        const second = gates[g2];
        const mid = first.fn(A, B);
        const finalOut = second.fn(mid, C);
        const oppOut = finalOut === 1 ? 0 : 1;

        out.push(
          buildVerifiedMcq({
            id: `q_gen_comp_gate_${gateIdx}`,
            seedIndex: 4100 + gateIdx,
            subject: 'Computer Studies',
            topic: 'Number Systems & Boolean Logic Gates',
            skillId: 'comp_number_systems_logic',
            exam: gateIdx % 2 === 0 ? 'WASSCE' : 'UTME',
            difficulty: 2,
            stem: `In a digital logic circuit, inputs A = ${A} and B = ${B} feed into a ${first.name} gate whose output X then combines with C = ${C} in a ${second.name} gate. What are the intermediate output X and final output Y?`,
            drafts: [
              { label: `X = ${mid}, Y = ${finalOut}`, isCorrect: true, represents: `A ${first.name} B = ${mid}; then ${mid} ${second.name} ${C} = ${finalOut}.`, whatRight: 'Evaluated both cascaded gates in order cleanly.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
              { label: `X = ${mid}, Y = ${oppOut}`, isCorrect: false, represents: `Evaluated the first ${first.name} gate right, but inverted the second ${second.name} gate.`, whatRight: `Found X = ${mid} accurately.`, whereBroke: `${second.name} rule: ${second.rule}`, misconceptionId: 'comp_gate_second_stage_error', misconceptionLabel: 'Misapplied second-stage logic gate truth table' },
              { label: `X = ${mid === 1 ? 0 : 1}, Y = ${finalOut}`, isCorrect: false, represents: `Misread the first ${first.name} gate output X.`, whatRight: 'Arrived at the final bit value.', whereBroke: `${first.name} rule: ${first.rule}`, misconceptionId: 'comp_gate_first_stage_error', misconceptionLabel: 'Misapplied first-stage logic gate truth table' },
              { label: `X = ${mid === 1 ? 0 : 1}, Y = ${oppOut}`, isCorrect: false, represents: 'Inverted both gate truth tables.', whatRight: 'Used binary outputs 0 and 1.', whereBroke: `Trace step-by-step: ${A} ${first.name} ${B} = ${mid}; ${mid} ${second.name} ${C} = ${finalOut}.`, misconceptionId: 'comp_gate_inversion_error', misconceptionLabel: 'Confused inverted vs standard logic gates' },
            ],
            workedSolution: `Stage 1 (${first.name}): ${A} ${first.name} ${B} = ${mid} (${first.rule})\nStage 2 (${second.name}): ${mid} ${second.name} ${C} = ${finalOut} (${second.rule})`,
            plainEnglish: 'Solve the first gate to get X, then feed X and C into the second gate.',
            cue: 'AND = all 1s · OR = any 1 · XOR = different · N-prefix = flip output.',
            analogy: 'Think of AND as two switches in series, and OR as two switches in parallel.',
            diagramNote: `(${A} ${first.name} ${B} = ${mid}) ${second.name} ${C} = ${finalOut}`,
            syllabusRef: 'WAEC-COMP-LOG-01',
            ...reviewers,
          })
        );
      }
    }
  }

  // 17B. comp_database_sql_networking (340 items: 170 Bandwidth/Download Time calcs + 170 DB/SQL/Networking concepts)
  let netIdx = 0;
  for (let mb = 10; mb <= 170 && netIdx < 170; mb += 10) {
    for (let mbps = 4; mbps <= 40 && netIdx < 170; mbps += 4) {
      netIdx += 1;
      const totalMegabits = mb * 8;
      const seconds = Number((totalMegabits / mbps).toFixed(1));
      const [d1, d2, d3] = pickDistinctNumericDistractors(
        seconds,
        [Number((mb / mbps).toFixed(1)), Number((seconds * 2).toFixed(1)), Number((seconds + 8).toFixed(1))],
        ' s',
        1
      );
      out.push(
        buildVerifiedMcq({
          id: `q_gen_comp_net_${netIdx}`,
          seedIndex: 4300 + netIdx,
          subject: 'Computer Studies',
          topic: 'Databases, SQL & Computer Networking',
          skillId: 'comp_database_sql_networking',
          exam: netIdx % 2 === 0 ? 'UTME' : 'WASSCE',
          difficulty: 2,
          stem: `A school computer lab downloads a ${mb} MB (Megabyte) study pack over a steady ${mbps} Mbps (Megabits per second) fibre connection. Taking 1 Byte = 8 bits, how many seconds will the download take?`,
          drafts: [
            { label: `${fmt(seconds, 1)} s`, isCorrect: true, represents: `Converted ${mb} MB × 8 = ${totalMegabits} Mb, then divided by ${mbps} Mbps = ${fmt(seconds, 1)} s.`, whatRight: 'Converted Bytes to bits (× 8) before dividing by Mbps.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
            { label: d1, isCorrect: false, represents: 'Divided MB directly by Mbps without multiplying by 8 bits per Byte.', whatRight: 'Divided file size by speed.', whereBroke: 'Capital B = Bytes, lowercase b = bits (1 Byte = 8 bits!). Always multiply MB by 8 first.', misconceptionId: 'comp_net_byte_bit_mixup', misconceptionLabel: 'Forgot 1 Byte = 8 bits in transfer time' },
            { label: d2, isCorrect: false, represents: 'Doubled the transfer duration.', whatRight: 'Converted units into bits.', whereBroke: `Verify: (${mb} × 8) ÷ ${mbps} = ${fmt(seconds, 1)} s.`, misconceptionId: 'comp_net_arithmetic', misconceptionLabel: 'Bandwidth division arithmetic slip' },
            { label: d3, isCorrect: false, represents: 'Added speed/size offset instead of exact division.', whatRight: 'Recognised time increases with file size.', whereBroke: `Time = (File Size in MB × 8) ÷ Bandwidth in Mbps = ${fmt(seconds, 1)} s.`, misconceptionId: 'comp_net_formula', misconceptionLabel: 'Misapplied network transfer formula' },
          ],
          workedSolution: `File size in Megabits = ${mb} MB × 8 bits/Byte = ${totalMegabits} Mb.\nDownload time = ${totalMegabits} ÷ ${mbps} = ${fmt(seconds, 1)} seconds.`,
          plainEnglish: 'Multiply Megabytes (MB) by 8 to get Megabits (Mb), then divide by the Mbps speed.',
          cue: 'Big B = Bytes · small b = bits · 1 B = 8 b.',
          analogy: 'If a water tank holds 10 buckets of 8 litres each (80 L) and a tap fills 4 L/s, it takes 80 ÷ 4 = 20 s.',
          diagramNote: `(${mb} MB × 8) ÷ ${mbps} Mbps = ${fmt(seconds, 1)} s`,
          syllabusRef: 'WAEC-COMP-NET-02',
          ...reviewers,
        })
      );
    }
  }

  const dbNetFacts = [
    { prompt: 'In a relational database table, which field uniquely identifies every record and cannot contain NULL or duplicate values?', ans: 'Primary Key', d1: 'Foreign Key', d2: 'Candidate View', d3: 'Text Blob', why: 'A Primary Key enforces entity integrity by uniquely identifying every row with no NULLs.' },
    { prompt: 'Which SQL clause filters rows returned by a SELECT query based on a condition (e.g. score >= 70)?', ans: 'WHERE', d1: 'ORDER BY', d2: 'GROUP BY', d3: 'CREATE TABLE', why: 'WHERE filters individual rows before grouping; ORDER BY sorts the result.' },
    { prompt: 'Which field in a child table links back to the Primary Key of a parent table to enforce referential integrity?', ans: 'Foreign Key', d1: 'Primary Index', d2: 'Boolean Flag', d3: 'Macro Key', why: 'A Foreign Key creates a controlled relational link between two tables.' },
    { prompt: 'In database normalisation, eliminating repeating groups so every cell holds a single atomic value achieves:', ans: 'First Normal Form (1NF)', d1: 'Third Normal Form (3NF)', d2: 'Denormalisation', d3: 'Data redundancy', why: '1NF requires atomic cell values and no repeating columns.' },
    { prompt: 'Which network topology connects every computer to a central switch or hub so a single cable fault does not bring down other nodes?', ans: 'Star topology', d1: 'Bus topology', d2: 'Ring topology', d3: 'Daisy-chain topology', why: 'In Star topology each node has a dedicated cable to the central switch, isolating individual cable faults.' },
    { prompt: 'Which OSI model layer handles logical IP addressing and packet routing across different networks?', ans: 'Network Layer (Layer 3)', d1: 'Physical Layer (Layer 1)', d2: 'Data Link Layer (Layer 2)', d3: 'Application Layer (Layer 7)', why: 'Routers operate at Layer 3 (Network) using IP addresses; switches use MAC addresses at Layer 2.' },
    { prompt: 'Which protocol automatically translates human-readable domain names (like smartyou.ng) into numeric IP addresses?', ans: 'DNS (Domain Name System)', d1: 'SMTP', d2: 'FTP', d3: 'DHCP', why: 'DNS is the internet’s phonebook mapping domain names to IP addresses.' },
    { prompt: 'Which protocol guarantees reliable, ordered delivery of packets with acknowledgements and retransmission?', ans: 'TCP (Transmission Control Protocol)', d1: 'UDP (User Datagram Protocol)', d2: 'ARP', d3: 'ICMP', why: 'TCP establishes a connection and checks packet order/acknowledgements; UDP is connectionless.' },
    { prompt: 'Which network device connects two different networks (such as a school LAN and the internet) and forwards packets based on IP tables?', ans: 'Router', d1: 'Repeater', d2: 'Passive Hub', d3: 'Patch Panel', why: 'A Router routes packets between separate IP networks (Layer 3).' },
    { prompt: 'HTTPS protects web traffic between browser and server by adding which cryptographic protocol over HTTP?', ans: 'TLS / SSL encryption', d1: 'Plain ASCII encoding', d2: 'Telnet framing', d3: 'POP3 polling', why: 'HTTPS encrypts HTTP requests and responses in transit using TLS/SSL.' },
  ];
  const dbFrames = [
    'In WAEC Data Processing & Computer Studies,',
    'According to the JAMB UTME Computer Studies syllabus,',
    'When designing relational databases and networks,',
    'In SS3 Database & Networking revision,',
    'For WASSCE Paper 1 Computer Studies,',
    'Reviewing SQL and the OSI 7-layer model,',
    'Applying relational integrity and internet protocols,',
    'In Nigerian secondary ICT exams,',
    'Evaluating database keys and network topologies,',
    'Checking standard networking and SQL definitions,',
    'In UTME Computer Studies objectives,',
    'Tracing packets across school LANs and WANs,',
    'Mastering RDBMS normalisation and queries,',
    'In WAEC/NECO Data Processing,',
    'Testing client-server protocol knowledge,',
    'Reviewing core ICT infrastructure rules,',
    'In final exam Computer Studies drills,',
  ];
  let dbIdx = 0;
  for (let f = 0; f < dbFrames.length && dbIdx < 170; f += 1) {
    for (let k = 0; k < dbNetFacts.length && dbIdx < 170; k += 1) {
      dbIdx += 1;
      const item = dbNetFacts[k];
      out.push(
        buildVerifiedMcq({
          id: `q_gen_comp_db_${dbIdx}`,
          seedIndex: 4600 + dbIdx,
          subject: 'Computer Studies',
          topic: 'Databases, SQL & Computer Networking',
          skillId: 'comp_database_sql_networking',
          exam: dbIdx % 2 === 0 ? 'WASSCE' : 'UTME',
          difficulty: 2,
          stem: `${dbFrames[f]} ${item.prompt}`,
          drafts: [
            { label: item.ans, isCorrect: true, represents: item.why, whatRight: 'Matched the verified database/networking concept.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
            { label: item.d1, isCorrect: false, represents: `Confused ${item.ans} with ${item.d1}.`, whatRight: 'Picked a genuine ICT term.', whereBroke: item.why, misconceptionId: 'comp_db_net_swap_1', misconceptionLabel: 'Swapped database/network terms' },
            { label: item.d2, isCorrect: false, represents: `Selected ${item.d2} instead of ${item.ans}.`, whatRight: 'Identified the syllabus category.', whereBroke: item.why, misconceptionId: 'comp_db_net_swap_2', misconceptionLabel: 'Confused OSI/SQL concept' },
            { label: item.d3, isCorrect: false, represents: `Selected ${item.d3} instead of ${item.ans}.`, whatRight: 'Attempted ICT recall.', whereBroke: item.why, misconceptionId: 'comp_db_net_error', misconceptionLabel: 'Incorrect database/networking choice' },
          ],
          workedSolution: item.why,
          plainEnglish: item.why,
          cue: `Remember: ${item.ans}.`,
          analogy: 'Primary Key = your unique JAMB Registration Number; Foreign Key = using that same number on an admission form.',
          diagramNote: `DB/Network → ${item.ans}`,
          syllabusRef: 'JAMB-COMP-DB-02',
          ...reviewers,
        })
      );
    }
  }

  // 17C. comp_hardware_security_algorithms (350 items: 170 Spreadsheet/Loop trace calcs + 180 Hardware/Security concepts)
  let algIdx = 0;
  for (let start = 1; start <= 17 && algIdx < 170; start += 1) {
    for (let step = 2; step <= 11 && algIdx < 170; step += 1) {
      algIdx += 1;
      // Trace pseudocode: total = 0; for i = 1 to 4: total = total + (start + i * step)
      const v1 = start + step;
      const v2 = start + 2 * step;
      const v3 = start + 3 * step;
      const v4 = start + 4 * step;
      const total = v1 + v2 + v3 + v4;
      const [d1, d2, d3] = pickDistinctNumericDistractors(
        total,
        [v1 + v2 + v3, total + start, v4, total - step],
        '',
        0
      );
      out.push(
        buildVerifiedMcq({
          id: `q_gen_comp_alg_${algIdx}`,
          seedIndex: 5000 + algIdx,
          subject: 'Computer Studies',
          topic: 'Computer Architecture, Security & Algorithms',
          skillId: 'comp_hardware_security_algorithms',
          exam: algIdx % 2 === 0 ? 'WASSCE' : 'UTME',
          difficulty: 2,
          stem: `Trace the following pseudocode algorithm:\nSET total = 0\nFOR i = 1 TO 4\n  total = total + (${start} + i × ${step})\nNEXT i\nPRINT total\nWhat value is printed?`,
          drafts: [
            { label: `${total}`, isCorrect: true, represents: `Summed the 4 iterations: ${v1} + ${v2} + ${v3} + ${v4} = ${total}.`, whatRight: 'Traced all 4 loop iterations accurately.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
            { label: d1, isCorrect: false, represents: 'Stopped at i = 3 (off-by-one loop bound error).', whatRight: 'Computed each iteration term accurately.', whereBroke: 'FOR i = 1 TO 4 is inclusive — include i = 1, 2, 3, AND 4.', misconceptionId: 'comp_loop_off_by_one', misconceptionLabel: 'Off-by-one error in FOR loop trace' },
            { label: d2, isCorrect: false, represents: 'Added initial start value an extra time outside the loop.', whatRight: 'Accumulated into total.', whereBroke: `Trace table: i=1→${v1}, i=2→${v1 + v2}, i=3→${v1 + v2 + v3}, i=4→${total}.`, misconceptionId: 'comp_loop_init_error', misconceptionLabel: 'Misread initial accumulator value in loop' },
            { label: d3, isCorrect: false, represents: 'Reported only the final term instead of the running cumulative total.', whatRight: 'Evaluated the final iteration expression.', whereBroke: 'total = total + ... accumulates ALL four values together.', misconceptionId: 'comp_loop_overwrote_total', misconceptionLabel: 'Overwrote accumulator instead of summing in loop' },
          ],
          workedSolution: `Trace table:\ni=1: ${start} + ${step} = ${v1} (total = ${v1})\ni=2: ${start} + ${2 * step} = ${v2} (total = ${v1 + v2})\ni=3: ${start} + ${3 * step} = ${v3} (total = ${v1 + v2 + v3})\ni=4: ${start} + ${4 * step} = ${v4} (total = ${total}).`,
          plainEnglish: 'Build a quick 4-row trace table for i = 1, 2, 3, 4 and add each value into total.',
          cue: 'FOR 1 TO 4 runs 4 times (inclusive).',
          analogy: 'Like adding four weekly savings deposits into one piggy bank.',
          diagramNote: `${v1} + ${v2} + ${v3} + ${v4} = ${total}`,
          syllabusRef: 'WAEC-COMP-ALG-03',
          ...reviewers,
        })
      );
    }
  }

  const hwFacts = [
    { prompt: 'Which CPU component performs all arithmetic calculations (addition, subtraction) and logical comparisons (<, >, =)?', ans: 'Arithmetic Logic Unit (ALU)', d1: 'Control Unit (CU)', d2: 'Hard Disk Drive', d3: 'Power Supply Unit', why: 'The ALU executes arithmetic/logic operations; the Control Unit fetches and decodes instructions.' },
    { prompt: 'Why is RAM (Random Access Memory) classified as volatile memory?', ans: 'Its stored contents are lost immediately when electrical power is switched off', d1: 'It can never be overwritten once manufactured', d2: 'It spins mechanically like a magnetic platter', d3: 'It only stores BIOS boot firmware', why: 'RAM holds active programs/data temporarily while powered; ROM is non-volatile.' },
    { prompt: 'Which flowchart symbol is used to represent a decision/branching condition (e.g. Score >= 50?)?', ans: 'Diamond (Rhombus)', d1: 'Rectangle (Process)', d2: 'Parallelogram (Input/Output)', d3: 'Oval (Start/Stop)', why: 'Oval = Start/Stop; Parallelogram = Input/Output; Rectangle = Process; Diamond = Decision.' },
    { prompt: 'Which cyber-attack tricks victims into revealing passwords or bank PINs using deceptive emails or cloned websites?', ans: 'Phishing', d1: 'Defragmentation', d2: 'Multiplexing', d3: 'Pipelining', why: 'Phishing uses social engineering to harvest sensitive credentials.' },
    { prompt: 'Malicious software that encrypts a victim’s files and demands payment to unlock them is called:', ans: 'Ransomware', d1: 'Firmware', d2: 'Compiler', d3: 'Device driver', why: 'Ransomware denies access to files via encryption until a ransom is paid; offline backups are a primary defence.' },
    { prompt: 'Which software translates an ENTIRE high-level program into machine code before execution, producing a standalone executable?', ans: 'Compiler', d1: 'Interpreter', d2: 'Spreadsheet', d3: 'Browser', why: 'A Compiler translates the whole source file at once; an Interpreter executes line by line.' },
    { prompt: 'In Microsoft Excel / Google Sheets, which formula calculates the arithmetic mean of cells B2 through B10?', ans: '=AVERAGE(B2:B10)', d1: '=SUM(B2:B10)', d2: '=COUNT(B2:B10)', d3: '=MAX(B2:B10)', why: 'AVERAGE divides the sum by the count of numeric cells in the range B2:B10.' },
    { prompt: 'Which small, ultra-fast memory sits inside or right beside the CPU to hold frequently accessed instructions and speed up execution?', ans: 'Cache memory', d1: 'Optical CD-ROM', d2: 'Magnetic tape', d3: 'USB flash drive', why: 'L1/L2/L3 Cache bridges the speed gap between the CPU registers and main RAM.' },
    { prompt: 'What is the exact sequence of the CPU machine instruction cycle?', ans: 'Fetch → Decode → Execute', d1: 'Compile → Print → Format', d2: 'Execute → Fetch → Delete', d3: 'Decode → Boot → Archive', why: 'The Control Unit fetches the instruction from memory, decodes the opcode, and executes it.' },
    { prompt: 'Which network security barrier inspects and filters incoming and outgoing traffic based on predefined security rules?', ans: 'Firewall', d1: 'Plotter', d2: 'Modem splitter', d3: 'Thermal printer', why: 'A Firewall enforces access-control rules between a trusted internal network and untrusted external networks.' },
  ];
  const hwFrames = [
    'In WAEC Computer Architecture & Security,',
    'According to JAMB UTME Computer Studies,',
    'Reviewing CPU components and memory hierarchy,',
    'In SS3 Computer Studies Paper 1,',
    'Evaluating cybersecurity threats and defences,',
    'Applying programming translators and flowcharts,',
    'In Nigerian Data Processing examinations,',
    'Testing spreadsheet formulas and system software,',
    'Comparing volatile and non-volatile storage,',
    'Checking foundational ICT hardware concepts,',
    'In WASSCE Computer Studies revision,',
    'Analysing system architecture and algorithms,',
    'For UTME ICT and programming fundamentals,',
    'Examining software engineering basics,',
    'Reviewing safe computing and cyber hygiene,',
    'In standard West African ICT assessments,',
    'Mastering flowchart symbols and CPU cycles,',
    'In comprehensive Computer Studies practice,',
  ];
  let hwIdx = 0;
  for (let f = 0; f < hwFrames.length && hwIdx < 180; f += 1) {
    for (let k = 0; k < hwFacts.length && hwIdx < 180; k += 1) {
      hwIdx += 1;
      const item = hwFacts[k];
      out.push(
        buildVerifiedMcq({
          id: `q_gen_comp_hw_${hwIdx}`,
          seedIndex: 5300 + hwIdx,
          subject: 'Computer Studies',
          topic: 'Computer Architecture, Security & Algorithms',
          skillId: 'comp_hardware_security_algorithms',
          exam: hwIdx % 2 === 0 ? 'UTME' : 'WASSCE',
          difficulty: 1,
          stem: `${hwFrames[f]} ${item.prompt}`,
          drafts: [
            { label: item.ans, isCorrect: true, represents: item.why, whatRight: 'Recalled the verified Computer Studies concept.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
            { label: item.d1, isCorrect: false, represents: `Confused ${item.ans} with ${item.d1}.`, whatRight: 'Picked a real computing term.', whereBroke: item.why, misconceptionId: 'comp_hw_sec_swap', misconceptionLabel: 'Swapped hardware/security/translator terms' },
            { label: item.d2, isCorrect: false, represents: `Selected ${item.d2} instead of ${item.ans}.`, whatRight: 'Recognised the ICT topic.', whereBroke: item.why, misconceptionId: 'comp_hw_sec_mixup', misconceptionLabel: 'Confused system software or hardware roles' },
            { label: item.d3, isCorrect: false, represents: `Selected ${item.d3} instead of ${item.ans}.`, whatRight: 'Attempted ICT recall.', whereBroke: item.why, misconceptionId: 'comp_hw_sec_error', misconceptionLabel: 'Incorrect computing concept match' },
          ],
          workedSolution: item.why,
          plainEnglish: item.why,
          cue: `Remember: ${item.ans}.`,
          analogy: 'RAM is your study desk (cleared when you pack up); SSD/ROM is your bookshelf (stays saved).',
          diagramNote: `Computing → ${item.ans}`,
          syllabusRef: 'WAEC-COMP-HW-03',
          ...reviewers,
        })
      );
    }
  }

  // WASSCE Paper 2 Theory & Paper 3 Practical for Computer Studies
  out.push({
    id: 'q_comp_theory_1',
    subject: 'Computer Studies',
    topic: 'Databases, SQL & Computer Networking',
    skillId: 'comp_database_sql_networking',
    exam: 'WASSCE',
    format: 'wassce_theory',
    difficulty: 2,
    stem: 'WASSCE Paper 2 Theory (4 marks): A school database has a table Students(student_id, full_name, class_name, math_score). (a) State which column should be the Primary Key and why. (b) Write an SQL query to display full_name and math_score for all students in class_name = "SS3" who scored at least 70, ordered from highest score to lowest.',
    options: null,
    correctOption: 'Primary Key: student_id; SQL: SELECT full_name, math_score FROM Students WHERE class_name = \'SS3\' AND math_score >= 70 ORDER BY math_score DESC;',
    optionExplanations: {
      THEORY: {
        option: 'THEORY',
        label: 'WASSCE SQL & Primary Key Rubric',
        represents: 'Requires identifying student_id as unique non-null Primary Key and valid SELECT/FROM/WHERE/ORDER BY DESC clauses.',
        whatRight: 'Structured SQL clauses in valid order (SELECT → FROM → WHERE → ORDER BY).',
        whereBroke: 'Using ASC instead of DESC or omitting WHERE conditions loses accuracy marks.',
        misconceptionId: 'comp_sql_clause_order',
        misconceptionLabel: 'Incorrect SQL WHERE or ORDER BY DESC clause',
      },
    },
    workedSolution:
      '(a) Primary Key (1m): student_id, because it uniquely identifies every student and cannot be duplicated or NULL.\n(b) SQL Query (3m):\nSELECT full_name, math_score\nFROM Students\nWHERE class_name = \'SS3\' AND math_score >= 70\nORDER BY math_score DESC;',
    alternativeMethods: ['Using double quotes around "SS3" or > 69 for integer scores earns full marks.'],
    plainEnglish: 'Choose the unique ID column as Primary Key, then write SELECT … FROM … WHERE … ORDER BY … DESC.',
    cue: 'SELECT → FROM → WHERE → ORDER BY DESC.',
    analogy: 'SQL reads just like asking the bursar: "Show names and scores from the Students register where class is SS3, highest first."',
    diagramNote: 'PK = student_id · ORDER BY math_score DESC',
    markingScheme: [
      { code: 'B1', marks: 1, description: 'Identifies student_id as Primary Key (unique / non-null)', acceptedPatterns: ['student_id', 'unique'] },
      { code: 'M1', marks: 1, description: 'SELECT full_name, math_score FROM Students', acceptedPatterns: ['select', 'from students'] },
      { code: 'M1', marks: 1, description: 'WHERE clause filtering SS3 and math_score >= 70', acceptedPatterns: ['where', 'ss3', '70'] },
      { code: 'A1', marks: 1, description: 'ORDER BY math_score DESC (highest to lowest)', acceptedPatterns: ['order by', 'desc'] },
    ],
    twinQuestionId: null,
    sourceType: 'original_exam_style',
    year: null,
    paper: null,
    questionNo: null,
    rightsStatus: 'SmartYou Original (All rights owned)',
    verifiedBy: reviewers.verifiedBy,
    secondReviewer: reviewers.secondReviewer,
    verifiedAt: '2026-04-01T00:00:00.000Z',
    syllabusRef: 'WAEC-COMP-DB-02',
    status: 'published',
  });

  out.push(
    buildVerifiedMcq({
      id: 'q_comp_practical_1',
      seedIndex: 5600,
      subject: 'Computer Studies',
      topic: 'Number Systems & Boolean Logic Gates',
      skillId: 'comp_number_systems_logic',
      exam: 'WASSCE',
      format: 'practical_style',
      difficulty: 2,
      stem: 'WAEC Paper 3 Practical (Digital Logic Lab): A burglar alarm sounds (Y = 1) ONLY when the Main Switch is ON (A = 1) AND either the Window Sensor (B = 1) OR Door Sensor (C = 1) is triggered. Which Boolean expression and output for (A=1, B=0, C=1) is correct?',
      drafts: [
        { label: 'Y = A · (B + C); Output Y = 1', isCorrect: true, represents: 'A = 1 AND (B OR C = 0 + 1 = 1) ⇒ 1 · 1 = 1.', whatRight: 'Translated English AND/OR conditions into Boolean algebra cleanly.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
        { label: 'Y = A + (B · C); Output Y = 1', isCorrect: false, represents: 'Swapped AND (·) and OR (+) — this would sound the alarm whenever the switch is ON even with no break-in!', whatRight: 'Used valid Boolean operators.', whereBroke: 'Main Switch is REQUIRED (AND ·), while either sensor triggers it (OR +).', misconceptionId: 'comp_bool_swapped_and_or', misconceptionLabel: 'Swapped AND (·) and OR (+) in Boolean circuit' },
        { label: 'Y = A · B · C; Output Y = 0', isCorrect: false, represents: 'Required BOTH window and door to be broken simultaneously.', whatRight: 'Recognised AND multiplication.', whereBroke: '"Either B OR C" requires (B + C), not B · C.', misconceptionId: 'comp_bool_all_and', misconceptionLabel: 'Used AND instead of OR for either/or condition' },
        { label: 'Y = A · (B + C); Output Y = 0', isCorrect: false, represents: 'Wrote the right formula but evaluated 0 + 1 = 0 instead of 1.', whatRight: 'Derived Y = A · (B + C) correctly.', whereBroke: 'In Boolean OR, 0 + 1 = 1, so 1 · (0 + 1) = 1.', misconceptionId: 'comp_bool_eval_slip', misconceptionLabel: 'Boolean OR evaluation error' },
      ],
      workedSolution: 'Condition: A AND (B OR C) ⇒ Y = A · (B + C).\nSubstitute A = 1, B = 0, C = 1: Y = 1 · (0 + 1) = 1 · 1 = 1 (Alarm sounds).',
      plainEnglish: 'AND = dot (·), OR = plus (+). Put parentheses around the OR group.',
      cue: 'AND = · · OR = +.',
      analogy: 'Power switch must be ON (AND), then pressing either Bell 1 OR Bell 2 rings the alarm.',
      diagramNote: 'Y = A · (B + C) → 1 · (0 + 1) = 1',
      syllabusRef: 'WAEC-COMP-PRAC-03',
      ...reviewers,
    })
  );

  return out;
}

export function generateNewSubjectsBank(): QuestionRecord[] {
  return [
    ...generateGeographyBank(),
    ...generateIrsBank(),
    ...generateComputerStudiesBank(),
  ];
}
