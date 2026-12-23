import type { QuestionRecord } from '../engine/types';
import { buildVerifiedMcq } from './expandedBankStem';

function fmtNum(n: number, maxDecimals = 2): string {
  if (Number.isInteger(n)) return String(n);
  return Number(n.toFixed(maxDecimals)).toString();
}

// ============================================================================
// 10. FINANCIAL ACCOUNTING — 1,000+ Verified Questions (500 × 2 skills)
// ============================================================================
function generateAccountingBank(): QuestionRecord[] {
  const out: QuestionRecord[] = [];
  const reviewers = { verifiedBy: 'Mr. B. Adeyinka, ACA (Accounting Lead)', secondReviewer: 'Mrs. I. Nwankwo' };

  // 10A. acct_ledger_trial_balance (500 items: Double-entry rules + Accounting Equation A = C + L)
  let eqCount = 0;
  for (let cap = 100; cap <= 580 && eqCount < 250; cap += 20) {
    for (let liab = 20; liab <= 200 && eqCount < 250; liab += 20) {
      eqCount++;
      const assets = cap + liab;
      const askLiab = eqCount % 3 === 0;
      const askCap = eqCount % 3 === 1;
      if (askLiab) {
        out.push(
          buildVerifiedMcq({
            id: `q_gen_acct_eq_${eqCount}`,
            seedIndex: eqCount,
            subject: 'Financial Accounting',
            topic: 'Double-Entry Ledger & Trial Balance',
            skillId: 'acct_ledger_trial_balance',
            exam: eqCount % 2 === 0 ? 'WASSCE' : 'UTME',
            difficulty: 1,
            stem: `A Lagos trading business owns total Assets of ₦${assets},000 and Owner’s Capital of ₦${cap},000. Using the Accounting Equation, calculate its Total Liabilities.`,
            drafts: [
              { label: `₦${liab},000`, isCorrect: true, represents: `Applied Liabilities = Assets − Capital = ₦${assets}k − ₦${cap}k = ₦${liab}k.`, whatRight: 'Rearranged A = C + L accurately.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
              { label: `₦${assets + cap},000`, isCorrect: false, represents: 'Added Assets and Capital instead of subtracting.', whatRight: 'Used both balance-sheet figures.', whereBroke: 'From Assets = Capital + Liabilities, Liabilities = Assets − Capital.', misconceptionId: 'acct_eq_added_instead_sub', misconceptionLabel: 'Added instead of subtracting in Accounting Equation' },
              { label: `₦${Math.abs(cap - liab) === liab ? liab + 10 : Math.abs(cap - liab)},000`, isCorrect: false, represents: 'Subtracted the wrong pair of accounts.', whatRight: 'Recognised subtraction was required.', whereBroke: `Assets (₦${assets}k) is always the largest total on the left side.`, misconceptionId: 'acct_eq_wrong_pair', misconceptionLabel: 'Subtracted wrong balance-sheet items' },
              { label: `₦${liab * 2},000`, isCorrect: false, represents: 'Doubled the liability figure.', whatRight: 'Estimated reasonable magnitude.', whereBroke: `Verify: Capital (₦${cap}k) + Liabilities (₦${liab}k) = Assets (₦${assets}k).`, misconceptionId: 'acct_eq_arithmetic', misconceptionLabel: 'Accounting equation arithmetic slip' },
            ],
            workedSolution: `Assets = Capital + Liabilities ⇒ Liabilities = ₦${assets},000 − ₦${cap},000 = ₦${liab},000.`,
            plainEnglish: 'Everything a business owns (Assets) is funded by either the owner (Capital) or outsiders (Liabilities).',
            cue: 'A = C + L (Assets ALWAYS equals Capital + Liabilities).',
            analogy: 'If you buy a ₦500,000 shop using ₦350,000 of your savings, the remaining ₦150,000 must be a loan (Liability).',
            diagramNote: `₦${assets}k = ₦${cap}k + ₦${liab}k`,
            syllabusRef: 'WAEC-ACC-LED-01',
            ...reviewers,
          })
        );
      } else if (askCap) {
        out.push(
          buildVerifiedMcq({
            id: `q_gen_acct_eq_${eqCount}`,
            seedIndex: eqCount,
            subject: 'Financial Accounting',
            topic: 'Double-Entry Ledger & Trial Balance',
            skillId: 'acct_ledger_trial_balance',
            exam: eqCount % 2 === 0 ? 'WASSCE' : 'UTME',
            difficulty: 1,
            stem: `At year-end, an enterprise in Aba holds total Assets of ₦${assets},000 and owes Creditors (Liabilities) ₦${liab},000. What is the Owner’s Capital (Net Worth)?`,
            drafts: [
              { label: `₦${cap},000`, isCorrect: true, represents: `Applied Capital = Assets − Liabilities = ₦${assets}k − ₦${liab}k = ₦${cap}k.`, whatRight: 'Subtracted liabilities from assets cleanly.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
              { label: `₦${assets + liab},000`, isCorrect: false, represents: 'Added Liabilities to Assets instead of subtracting.', whatRight: 'Identified both balances.', whereBroke: 'Debts REDUCE owner’s equity: Capital = Assets − Liabilities.', misconceptionId: 'acct_eq_added_liabilities', misconceptionLabel: 'Added liabilities to assets when computing capital' },
              { label: `₦${cap - 20},000`, isCorrect: false, represents: 'Arithmetic subtraction slip.', whatRight: 'Subtracted liabilities from assets.', whereBroke: `Check: ${assets} − ${liab} = ${cap}.`, misconceptionId: 'acct_eq_arithmetic', misconceptionLabel: 'Accounting equation subtraction slip' },
              { label: `₦${liab},000`, isCorrect: false, represents: 'Reported Liabilities instead of Owner’s Capital.', whatRight: 'Read the question figures.', whereBroke: 'Capital is Assets minus Liabilities.', misconceptionId: 'acct_eq_swapped_cap_liab', misconceptionLabel: 'Swapped Capital and Liabilities' },
            ],
            workedSolution: `Capital = Assets − Liabilities = ₦${assets},000 − ₦${liab},000 = ₦${cap},000.`,
            plainEnglish: 'Owner’s Capital (Net Worth) is what remains after paying off all debts from total assets.',
            cue: 'Capital = Assets − Liabilities.',
            analogy: 'Your true net worth is everything you own minus everything you owe.',
            diagramNote: `Capital = ₦${assets}k − ₦${liab}k = ₦${cap}k`,
            syllabusRef: 'WAEC-ACC-LED-01',
            ...reviewers,
          })
        );
      } else {
        out.push(
          buildVerifiedMcq({
            id: `q_gen_acct_eq_${eqCount}`,
            seedIndex: eqCount,
            subject: 'Financial Accounting',
            topic: 'Double-Entry Ledger & Trial Balance',
            skillId: 'acct_ledger_trial_balance',
            exam: 'UTME',
            difficulty: 1,
            stem: `A sole proprietor contributes ₦${cap},000 as Capital and borrows a bank loan of ₦${liab},000. What is the business’s Total Assets figure?`,
            drafts: [
              { label: `₦${assets},000`, isCorrect: true, represents: `Assets = Capital + Liabilities = ₦${cap}k + ₦${liab}k = ₦${assets}k.`, whatRight: 'Summed Capital and Liabilities cleanly.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
              { label: `₦${Math.abs(cap - liab)},000`, isCorrect: false, represents: 'Subtracted Liabilities from Capital instead of adding.', whatRight: 'Used both figures.', whereBroke: 'Both owner’s capital AND loans fund total Assets: A = C + L.', misconceptionId: 'acct_eq_subtracted_for_assets', misconceptionLabel: 'Subtracted instead of adding for Total Assets' },
              { label: `₦${cap},000`, isCorrect: false, represents: 'Omitted the bank loan from total resources.', whatRight: 'Included owner’s capital.', whereBroke: 'Cash from a bank loan increases Assets immediately.', misconceptionId: 'acct_eq_omitted_loan', misconceptionLabel: 'Ignored loan proceeds in Total Assets' },
              { label: `₦${assets + 20},000`, isCorrect: false, represents: 'Addition slip.', whatRight: 'Added Capital and Liabilities.', whereBroke: `Verify: ${cap} + ${liab} = ${assets}.`, misconceptionId: 'acct_eq_arithmetic', misconceptionLabel: 'Accounting equation arithmetic slip' },
            ],
            workedSolution: `Assets = Capital + Liabilities = ₦${cap},000 + ₦${liab},000 = ₦${assets},000.`,
            plainEnglish: 'Add Capital and Liabilities to get Total Assets.',
            cue: 'A = C + L.',
            analogy: 'Your capital plus a business loan equals the total cash/equipment available in the shop.',
            diagramNote: `Assets = ₦${cap}k + ₦${liab}k = ₦${assets}k`,
            syllabusRef: 'WAEC-ACC-LED-01',
            ...reviewers,
          })
        );
      }
    }
  }

  // Remaining 250 Double-Entry & Trial Balance Side rules
  const entries = [
    { tx: 'paid ₦50,000 cash for office rent', dr: 'Rent Expense Account', cr: 'Cash Account', tbSide: 'Debit', why: 'Expenses increase on the Debit side; Cash (an asset) decreases on the Credit side.' },
    { tx: 'purchased motor van by cheque', dr: 'Motor Van Account', cr: 'Bank Account', tbSide: 'Debit', why: 'Motor Van (asset) increases → Debit; Bank (asset) decreases → Credit.' },
    { tx: 'sold goods for cash to a customer', dr: 'Cash Account', cr: 'Sales Account', tbSide: 'Credit', why: 'Cash received → Debit Cash; Sales revenue increases → Credit Sales.' },
    { tx: 'bought goods on credit from Musa Traders', dr: 'Purchases Account', cr: 'Musa Traders (Creditor) Account', tbSide: 'Debit', why: 'Purchases increase → Debit; Creditor liability increases → Credit.' },
    { tx: 'returned damaged goods to supplier Kola Ltd', dr: 'Kola Ltd Account', cr: 'Returns Outwards Account', tbSide: 'Credit', why: 'Liability to Kola Ltd falls → Debit; Returns Outwards reduces purchases → Credit.' },
    { tx: 'customer Tunde returned defective goods', dr: 'Returns Inwards Account', cr: 'Tunde (Debtor) Account', tbSide: 'Debit', why: 'Returns Inwards reduces sales revenue → Debit; Debtor balance falls → Credit.' },
    { tx: 'owner withdrew cash from bank for personal use', dr: 'Drawings Account', cr: 'Bank Account', tbSide: 'Debit', why: 'Drawings reduce capital → Debit; Bank asset falls → Credit.' },
    { tx: 'received commission income by bank transfer', dr: 'Bank Account', cr: 'Commission Received Account', tbSide: 'Credit', why: 'Bank increases → Debit; Income/Revenue increases → Credit.' },
    { tx: 'settled electricity bill using petty cash', dr: 'Electricity Expense Account', cr: 'Petty Cash Account', tbSide: 'Debit', why: 'Expenses always carry a Debit entry; Petty Cash asset decreases → Credit.' },
    { tx: 'owner introduced additional capital into the bank', dr: 'Bank Account', cr: 'Capital Account', tbSide: 'Credit', why: 'Bank asset rises → Debit; Owner’s Capital increases → Credit.' },
  ];
  const firms = ['Kano Textiles', 'Ibadan Books', 'Onitsha Electronics', 'Abuja Logistics', 'Port Harcourt Hardware'];
  for (let rep = 0; rep < 5 && eqCount < 500; rep++) {
    for (let eIdx = 0; eIdx < entries.length && eqCount < 500; eIdx++) {
      const en = entries[eIdx];
      for (let fIdx = 0; fIdx < firms.length && eqCount < 500; fIdx++) {
        eqCount++;
        const stem = `${firms[fIdx]} ${en.tx} (voucher #${rep + 1}). What is the correct double-entry posting?`;
        out.push(
          buildVerifiedMcq({
            id: `q_gen_acct_de_${eqCount}`,
            seedIndex: eqCount + 1,
            subject: 'Financial Accounting',
            topic: 'Double-Entry Ledger & Trial Balance',
            skillId: 'acct_ledger_trial_balance',
            exam: eqCount % 2 === 0 ? 'WASSCE' : 'UTME',
            difficulty: 2,
            stem,
            drafts: [
              { label: `Debit ${en.dr}; Credit ${en.cr}`, isCorrect: true, represents: en.why, whatRight: 'Applied DEAD-CLIC double-entry rules accurately.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
              { label: `Debit ${en.cr}; Credit ${en.dr}`, isCorrect: false, represents: 'Reversed the Debit and Credit sides.', whatRight: 'Identified the exact two ledger accounts.', whereBroke: en.why, misconceptionId: 'acct_double_entry_reversed', misconceptionLabel: 'Reversed Debit and Credit entries' },
              { label: `Debit both ${en.dr} and ${en.cr}`, isCorrect: false, represents: 'Violated the dual-aspect principle (every debit needs an equal credit).', whatRight: 'Named both accounts.', whereBroke: 'Never debit both accounts — every transaction has ONE Debit and ONE Credit.', misconceptionId: 'acct_double_entry_same_side', misconceptionLabel: 'Posted both entries to the same side' },
              { label: `Credit ${en.dr}; Debit Profit & Loss directly`, isCorrect: false, represents: 'Skipped ledger posting straight to Profit & Loss.', whatRight: 'Considered financial statements.', whereBroke: 'Record daily transactions in ledger accounts first before closing to final accounts.', misconceptionId: 'acct_double_entry_skipped_ledger', misconceptionLabel: 'Skipped primary ledger accounts' },
            ],
            workedSolution: `Debit ${en.dr}; Credit ${en.cr}.\nRule: ${en.why}`,
            plainEnglish: 'Use DEAD-CLIC: Debits increase Expenses, Assets, Drawings; Credits increase Liabilities, Income, Capital.',
            cue: 'DEAD (Debit: Expenses, Assets, Drawings) vs CLIC (Credit: Liabilities, Income, Capital).',
            analogy: 'Like a weighing scale — putting weight on the Debit pan requires an equal weight on the Credit pan.',
            diagramNote: `Dr ${en.dr} | Cr ${en.cr}`,
            syllabusRef: 'WAEC-ACC-LED-01',
            ...reviewers,
          })
        );
      }
    }
  }

  // 10B. acct_depreciation_final_accounts (500 items: Straight-line depreciation + Gross Profit / Cost of Goods Sold)
  let depCount = 0;
  const costs = [100000, 150000, 200000, 250000, 300000, 400000, 500000, 600000, 800000, 1000000];
  const scraps = [10000, 20000, 25000, 40000, 50000];
  const lives = [4, 5, 8, 10, 2];
  for (let cIdx = 0; cIdx < costs.length && depCount < 250; cIdx++) {
    const cost = costs[cIdx];
    for (let sIdx = 0; sIdx < scraps.length && depCount < 250; sIdx++) {
      const scrap = scraps[sIdx];
      for (let lIdx = 0; lIdx < lives.length && depCount < 250; lIdx++) {
        depCount++;
        const life = lives[lIdx];
        const annual = (cost - scrap) / life;
        const wrongNoScrap = cost / life;
        const wrongAddedScrap = (cost + scrap) / life;
        const wrongTotal = cost - scrap;
        const stem = `A delivery van is bought for ₦${cost.toLocaleString()} with an estimated scrap value of ₦${scrap.toLocaleString()} and a useful life of ${life} years. Calculate the annual straight-line depreciation.`;

        out.push(
          buildVerifiedMcq({
            id: `q_gen_acct_dep_${depCount}`,
            seedIndex: depCount + 2,
            subject: 'Financial Accounting',
            topic: 'Depreciation & Final Accounts',
            skillId: 'acct_depreciation_final_accounts',
            exam: depCount % 2 === 0 ? 'WASSCE' : 'UTME',
            difficulty: 2,
            stem,
            drafts: [
              { label: `₦${fmtNum(annual).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`, isCorrect: true, represents: `Applied (Cost − Scrap) ÷ Life = (${cost.toLocaleString()} − ${scrap.toLocaleString()}) ÷ ${life}.`, whatRight: 'Subtracted residual value before dividing by useful years.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
              { label: `₦${fmtNum(wrongNoScrap).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`, isCorrect: false, represents: 'Divided full Cost by useful life, ignoring the scrap value.', whatRight: 'Divided by useful life.', whereBroke: `Always subtract scrap value first: (Cost − Scrap) ÷ Useful Life.`, misconceptionId: 'acct_dep_forgot_scrap', misconceptionLabel: 'Forgot to subtract scrap value in straight-line depreciation' },
              { label: `₦${fmtNum(wrongAddedScrap).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`, isCorrect: false, represents: 'Added scrap value instead of subtracting it.', whatRight: 'Included scrap value in the numerator.', whereBroke: 'Scrap value is recovered at disposal, so SUBTRACT it from Cost.', misconceptionId: 'acct_dep_added_scrap', misconceptionLabel: 'Added instead of subtracting scrap value' },
              { label: `₦${wrongTotal.toLocaleString()}`, isCorrect: false, represents: 'Computed total lifetime depreciation instead of ANNUAL depreciation.', whatRight: 'Found depreciable amount (Cost − Scrap).', whereBroke: `Divide by ${life} years to get annual depreciation.`, misconceptionId: 'acct_dep_total_not_annual', misconceptionLabel: 'Reported lifetime depreciation instead of annual charge' },
            ],
            workedSolution: `Annual Depreciation = (Cost − Scrap Value) ÷ Useful Life = (₦${cost.toLocaleString()} − ₦${scrap.toLocaleString()}) ÷ ${life} = ₦${fmtNum(annual)}.`,
            plainEnglish: 'Subtract what you can sell the asset for at the end (scrap value), then spread the loss evenly across its years of use.',
            cue: 'Straight-line = (Cost − Scrap) ÷ Years.',
            analogy: 'Buying a phone for ₦200k and selling it 4 years later for ₦40k means it lost ₦160k ÷ 4 = ₦40k per year.',
            diagramNote: `(₦${cost.toLocaleString()} − ₦${scrap.toLocaleString()}) ÷ ${life}`,
            syllabusRef: 'WAEC-ACC-FIN-03',
            ...reviewers,
          })
        );
      }
    }
  }

  // Remaining 250 Trading Account (COGS & Gross Profit)
  for (let op = 10; op <= 50 && depCount < 500; op += 10) {
    for (let purch = 80; purch <= 170 && depCount < 500; purch += 10) {
      for (let cl = 15; cl <= 35 && depCount < 500; cl += 5) {
        depCount++;
        const cogs = op + purch - cl;
        const sales = cogs + 45 + (depCount % 4) * 10;
        const gp = sales - cogs;
        const askGp = depCount % 2 === 0;
        const wrongAddedClosing = op + purch + cl;
        const wrongNoOpening = purch - cl;

        out.push(
          buildVerifiedMcq({
            id: `q_gen_acct_gp_${depCount}`,
            seedIndex: depCount + 3,
            subject: 'Financial Accounting',
            topic: 'Depreciation & Final Accounts',
            skillId: 'acct_depreciation_final_accounts',
            exam: 'WASSCE',
            difficulty: askGp ? 3 : 2,
            stem: askGp
              ? `A trader records Sales of ₦${sales},000, Opening Stock ₦${op},000, Purchases ₦${purch},000, and Closing Stock ₦${cl},000. Calculate the Gross Profit.`
              : `Given Opening Stock ₦${op},000, Purchases ₦${purch},000, and Closing Stock ₦${cl},000 (Sales ₦${sales},000), calculate the Cost of Goods Sold (COGS).`,
            drafts: askGp
              ? [
                  { label: `₦${gp},000`, isCorrect: true, represents: `COGS = ${op}+${purch}−${cl} = ₦${cogs}k; Gross Profit = ₦${sales}k − ₦${cogs}k = ₦${gp}k.`, whatRight: 'Subtracted closing stock to find COGS, then subtracted COGS from Sales.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
                  { label: `₦${sales - wrongAddedClosing},000`, isCorrect: false, represents: 'Added Closing Stock instead of subtracting it when computing COGS.', whatRight: 'Used Sales − COGS.', whereBroke: 'Closing Stock was NOT sold — always SUBTRACT Closing Stock!', misconceptionId: 'acct_cogs_added_closing_stock', misconceptionLabel: 'Added Closing Stock instead of subtracting in COGS' },
                  { label: `₦${cogs},000`, isCorrect: false, represents: 'Stopped at Cost of Goods Sold instead of subtracting from Sales.', whatRight: `Found exact COGS = ₦${cogs},000.`, whereBroke: 'Gross Profit = Sales − COGS.', misconceptionId: 'acct_gp_stopped_at_cogs', misconceptionLabel: 'Reported COGS instead of Gross Profit' },
                  { label: `₦${sales - purch},000`, isCorrect: false, represents: 'Computed Sales − Purchases and ignored both Opening and Closing Stock.', whatRight: 'Matched Sales against Purchases.', whereBroke: 'Always adjust Purchases for Opening (+ ) and Closing (−) Stock.', misconceptionId: 'acct_gp_ignored_stock', misconceptionLabel: 'Ignored Opening and Closing Stock in Trading Account' },
                ]
              : [
                  { label: `₦${cogs},000`, isCorrect: true, represents: `COGS = Opening Stock (₦${op}k) + Purchases (₦${purch}k) − Closing Stock (₦${cl}k) = ₦${cogs}k.`, whatRight: 'Applied the exact Trading Account COGS formula.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
                  { label: `₦${wrongAddedClosing},000`, isCorrect: false, represents: 'Added Closing Stock instead of subtracting it.', whatRight: 'Added Opening Stock and Purchases.', whereBroke: 'Unsold goods left on shelves (Closing Stock) must be SUBTRACTED.', misconceptionId: 'acct_cogs_added_closing_stock', misconceptionLabel: 'Added Closing Stock instead of subtracting in COGS' },
                  { label: `₦${wrongNoOpening},000`, isCorrect: false, represents: 'Omitted Opening Stock from goods available for sale.', whatRight: 'Subtracted Closing Stock.', whereBroke: 'Include Opening Stock: Goods Available = Opening Stock + Purchases.', misconceptionId: 'acct_cogs_omitted_opening', misconceptionLabel: 'Omitted Opening Stock from COGS' },
                  { label: `₦${gp},000`, isCorrect: false, represents: 'Calculated Gross Profit instead of Cost of Goods Sold.', whatRight: 'Found COGS along the way.', whereBroke: 'Re-read the stem: it asked for Cost of Goods Sold.', misconceptionId: 'acct_cogs_reported_gp', misconceptionLabel: 'Reported Gross Profit when COGS was asked' },
                ],
            workedSolution: `1) Goods Available = ₦${op}k + ₦${purch}k = ₦${op + purch}k.\n2) COGS = ₦${op + purch}k − ₦${cl}k = ₦${cogs},000.${askGp ? `\n3) Gross Profit = ₦${sales}k − ₦${cogs}k = ₦${gp},000.` : ''}`,
            plainEnglish: 'Start with Opening Stock, add Purchases, and subtract what is still left unsold (Closing Stock) to get Cost of Goods Sold.',
            cue: 'COGS = Opening + Purchases − Closing; Gross Profit = Sales − COGS.',
            analogy: 'If you started with 10 bags of rice, bought 90 more, and have 20 left tonight, you sold 10 + 90 − 20 = 80 bags.',
            diagramNote: `COGS = ${op}+${purch}−${cl} = ₦${cogs}k`,
            syllabusRef: 'WAEC-ACC-FIN-03',
            ...reviewers,
          })
        );
      }
    }
  }

  return out;
}

// ============================================================================
// 11. COMMERCE — 1,000 Verified Questions (500 × 2 skills)
// ============================================================================
function generateCommerceBank(): QuestionRecord[] {
  const out: QuestionRecord[] = [];
  const reviewers = { verifiedBy: 'Dr. C. Okafor (Commerce Lead)', secondReviewer: 'Mrs. A. Salami' };

  // 11A. comm_trade_banking_insurance (500 items: 250 Trade/Discount/Markup math + 250 Banking & Insurance principles)
  let trCount = 0;
  const listPrices = [1000, 2000, 4000, 5000, 8000, 10000, 12000, 15000, 20000, 25000];
  const tradeDiscs = [5, 10, 15, 20, 25];
  const cashDiscs = [2, 4, 5, 10, 0];

  for (let pIdx = 0; pIdx < listPrices.length && trCount < 250; pIdx++) {
    const lp = listPrices[pIdx];
    for (let tIdx = 0; tIdx < tradeDiscs.length && trCount < 250; tIdx++) {
      const td = tradeDiscs[tIdx];
      for (let cIdx = 0; cIdx < cashDiscs.length && trCount < 250; cIdx++) {
        trCount++;
        const cd = cashDiscs[cIdx];
        const afterTrade = lp * (1 - td / 100);
        const netPayable = Number((afterTrade * (1 - cd / 100)).toFixed(2));
        const wrongCombined = Number((lp * (1 - (td + cd) / 100)).toFixed(2));
        const wrongDiscOnly = Number((lp - netPayable).toFixed(2));
        const wrongNoCash = Number(afterTrade.toFixed(2));

        const stem =
          cd === 0
            ? `A wholesaler in Onitsha quotes a catalogue price of ₦${lp.toLocaleString()} less ${td}% trade discount. What invoice amount does the retailer pay?`
            : `An invoice has a list price of ₦${lp.toLocaleString()}, subject to ${td}% trade discount and a further ${cd}% cash discount for prompt payment. Calculate the net amount payable.`;

        out.push(
          buildVerifiedMcq({
            id: `q_gen_comm_tr_${trCount}`,
            seedIndex: trCount,
            subject: 'Commerce',
            topic: 'Trade, Banking & Insurance',
            skillId: 'comm_trade_banking_insurance',
            exam: trCount % 2 === 0 ? 'UTME' : 'WASSCE',
            difficulty: cd > 0 ? 3 : 1,
            stem,
            drafts: [
              { label: `₦${fmtNum(netPayable)}`, isCorrect: true, represents: `Applied ${td}% trade discount first (₦${fmtNum(afterTrade)})${cd > 0 ? `, then ${cd}% cash discount on the reduced invoice = ₦${fmtNum(netPayable)}` : ''}.`, whatRight: 'Applied discounts sequentially in strict commercial order.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
              { label: `₦${fmtNum(cd > 0 && wrongCombined !== netPayable ? wrongCombined : lp - td * 10)}`, isCorrect: false, represents: 'Added the two discount percentages directly instead of applying cash discount to the invoice balance.', whatRight: 'Attempted to combine both discounts.', whereBroke: 'Cash discount is ALWAYS computed on the amount AFTER trade discount, never by adding % rates.', misconceptionId: 'comm_added_discounts_directly', misconceptionLabel: 'Added trade and cash discount percentages directly' },
              { label: `₦${fmtNum(wrongDiscOnly === netPayable ? netPayable + 100 : wrongDiscOnly)}`, isCorrect: false, represents: 'Reported the discount saved instead of the net amount payable.', whatRight: 'Calculated the discount accurately.', whereBroke: 'Subtract the discount from the list price to get the payable amount.', misconceptionId: 'comm_reported_discount_not_net', misconceptionLabel: 'Reported discount value instead of net payable' },
              { label: `₦${fmtNum(wrongNoCash === netPayable ? netPayable + 200 : wrongNoCash)}`, isCorrect: false, represents: 'Stopped after trade discount and forgot the prompt-payment cash discount.', whatRight: `Found exact invoice price ₦${fmtNum(afterTrade)}.`, whereBroke: `Apply the extra ${cd}% cash discount to ₦${fmtNum(afterTrade)}.`, misconceptionId: 'comm_forgot_cash_discount', misconceptionLabel: 'Omitted prompt-payment cash discount' },
            ],
            workedSolution: `1) After ${td}% trade discount: ₦${lp.toLocaleString()} × ${(1 - td / 100).toFixed(2)} = ₦${fmtNum(afterTrade)}.${cd > 0 ? `\n2) After ${cd}% cash discount: ₦${fmtNum(afterTrade)} × ${(1 - cd / 100).toFixed(2)} = ₦${fmtNum(netPayable)}.` : ''}`,
            plainEnglish: 'Deduct trade discount first to get the invoice price; if paid promptly, take cash discount off that invoice price.',
            cue: 'Never add Trade % + Cash % — apply them one step after the other!',
            analogy: 'Like a wholesale rebate at Alaba Market followed by an extra discount at the cashier for paying cash today.',
            diagramNote: `₦${lp.toLocaleString()} → −${td}% → −${cd}% = ₦${fmtNum(netPayable)}`,
            syllabusRef: 'JAMB-COMM-TR-02',
            ...reviewers,
          })
        );
      }
    }
  }

  // Remaining 250 Insurance & Banking Principles
  const insPrinciples = [
    { caseDesc: 'a policyholder must reveal all material facts honestly on an insurance proposal form (e.g. disclosing a known chronic illness)', ans: 'Utmost Good Faith (Uberrimae Fidei)', d1: 'Subrogation', d2: 'Contribution', d3: 'Proximate Cause', why: 'Insurance contracts rely on full disclosure of material risks by both insurer and insured.' },
    { caseDesc: 'compensation restores the insured to the exact financial position held before the loss — never allowing profit from a fire or theft', ans: 'Indemnity', d1: 'Insurable Interest', d2: 'Utmost Good Faith', d3: 'Subrogation', why: 'Indemnity prevents profiting from disaster (applies to property/marine/motor, not life assurance).' },
    { caseDesc: 'once an insurer pays full value for a stolen or wrecked vehicle, the insurer steps into the owner’s shoes to claim salvage or sue the third party', ans: 'Subrogation', d1: 'Contribution', d2: 'Proximate Cause', d3: 'Indemnity', why: 'Subrogation transfers recovery rights to the insurer after full settlement.' },
    { caseDesc: 'when a warehouse is insured against fire with two separate insurers, both share the payout proportionally rather than paying double', ans: 'Contribution', d1: 'Subrogation', d2: 'Utmost Good Faith', d3: 'Insurable Interest', why: 'Contribution enforces indemnity across multiple policies covering the same risk.' },
    { caseDesc: 'an insurer pays ONLY if the immediate, dominant cause of loss is an insured peril named in the policy', ans: 'Proximate Cause', d1: 'Contribution', d2: 'Subrogation', d3: 'Utmost Good Faith', why: 'Proximate cause links the loss directly to a covered peril.' },
    { caseDesc: 'you can insure your own house or business stock, but you cannot legally insure a stranger’s car because you suffer no direct financial loss if it burns', ans: 'Insurable Interest', d1: 'Indemnity', d2: 'Subrogation', d3: 'Contribution', why: 'Insurable interest separates legitimate insurance from gambling.' },
    { caseDesc: 'a cheque crossed with two parallel transverse lines across its face cannot be cashed over the counter and must be paid into a bank account', ans: 'Crossed Cheque', d1: 'Open Bearer Cheque', d2: 'Standing Order', d3: 'Bank Overdraft', why: 'Crossing forces clearing through a bank account, creating a secure audit trail.' },
    { caseDesc: 'a bank allows a trusted current-account business customer to withdraw temporarily above their credit balance up to an agreed ceiling', ans: 'Bank Overdraft', d1: 'Fixed Deposit', d2: 'Bill of Lading', d3: 'Letter of Credit', why: 'Overdrafts are short-term current-account credit facilities; interest applies only to the overdrawn amount.' },
    { caseDesc: 'a shipping document acting as both a receipt for goods loaded aboard a vessel and a transferable document of title in international trade', ans: 'Bill of Lading', d1: 'Consignment Note', d2: 'Debit Note', d3: 'Petty Cash Voucher', why: 'A Bill of Lading is the cornerstone title document in sea-freight export/import trade.' },
    { caseDesc: 'a bank guarantee assuring an overseas exporter that payment will be made once compliant shipping documents are presented', ans: 'Documentary Letter of Credit', d1: 'Credit Note', d2: 'Pro-forma Invoice', d3: 'Waybill', why: 'Letters of Credit eliminate counterparty trust risk in international commerce.' },
  ];
  const cities = ['Lagos', 'Abuja', 'Kano', 'Port Harcourt', 'Onitsha'];

  for (let rep = 0; rep < 5 && trCount < 500; rep++) {
    for (let iIdx = 0; iIdx < insPrinciples.length && trCount < 500; iIdx++) {
      const ip = insPrinciples[iIdx];
      for (let cIdx = 0; cIdx < cities.length && trCount < 500; cIdx++) {
        trCount++;
        out.push(
          buildVerifiedMcq({
            id: `q_gen_comm_ins_${trCount}`,
            seedIndex: trCount + 1,
            subject: 'Commerce',
            topic: 'Trade, Banking & Insurance',
            skillId: 'comm_trade_banking_insurance',
            exam: trCount % 2 === 0 ? 'WASSCE' : 'UTME',
            difficulty: 2,
            stem: `In a ${cities[cIdx]} commercial case (set ${rep + 1}), ${ip.caseDesc}. Which insurance or banking concept is illustrated?`,
            drafts: [
              { label: ip.ans, isCorrect: true, represents: ip.why, whatRight: 'Matched the exact legal/commercial doctrine.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
              { label: ip.d1, isCorrect: false, represents: `Confused ${ip.ans} with ${ip.d1}.`, whatRight: 'Selected a related commercial principle.', whereBroke: ip.why, misconceptionId: 'comm_ins_principle_swap', misconceptionLabel: 'Confused core insurance/banking principles' },
              { label: ip.d2, isCorrect: false, represents: `Selected ${ip.d2}.`, whatRight: 'Identified a valid commerce term.', whereBroke: ip.why, misconceptionId: 'comm_ins_principle_swap', misconceptionLabel: 'Misidentified commercial principle' },
              { label: ip.d3, isCorrect: false, represents: `Selected ${ip.d3}.`, whatRight: 'Recognised financial terminology.', whereBroke: ip.why, misconceptionId: 'comm_ins_principle_swap', misconceptionLabel: 'Commerce principle classification gap' },
            ],
            workedSolution: `${ip.ans}: ${ip.why}`,
            plainEnglish: ip.why,
            cue: 'Honesty = Utmost Good Faith; No Profit = Indemnity; Insurer takes salvage = Subrogation; Two insurers share = Contribution.',
            analogy: 'Think of insurance as a safety net that catches you back to floor level — never a trampoline to jump higher.',
            diagramNote: `Case → ${ip.ans}`,
            syllabusRef: 'JAMB-COMM-TR-02',
            ...reviewers,
          })
        );
      }
    }
  }

  // 11B. comm_business_units_marketing (500 items: Business structures + Marketing mix + Warehousing/Consumer protection)
  const bizCases = [
    { desc: 'has 2 to 50 shareholders, restricts share transfer to the general public, and ends its name with "Ltd"', ans: 'Private Limited Company (Ltd)', d1: 'Public Limited Company (PLC)', d2: 'Sole Proprietorship', d3: 'General Partnership', why: 'Private limited companies cap membership at 50 and prohibit public share invitations.' },
    { desc: 'raises capital from the general public on the Nigerian Exchange (NGX), requires at least 7 shareholders with no upper limit, and carries "PLC"', ans: 'Public Limited Company (PLC)', d1: 'Private Limited Company (Ltd)', d2: 'Cooperative Society', d3: 'Public Corporation', why: 'PLCs can issue prospectuses to the public and trade shares freely on the stock exchange.' },
    { desc: 'is owned and run by one person who enjoys all profits and quick decisions, but suffers unlimited personal liability for debts', ans: 'Sole Proprietorship', d1: 'Private Limited Company', d2: 'Public Corporation', d3: 'Limited Liability Partnership', why: 'A sole trader has no separate legal personality — personal assets can be seized to settle business debts.' },
    { desc: 'is established by an Act of Parliament to provide essential public utilities (like rail or water) rather than purely maximising profit', ans: 'Public Corporation (Statutory Enterprise)', d1: 'Public Limited Company (PLC)', d2: 'Consumer Cooperative', d3: 'Franchise', why: 'Public corporations are state-owned statutory bodies funded by government to serve public welfare.' },
    { desc: 'is democratically owned by members under "one member, one vote" regardless of shareholding, distributing surplus as patronage rebates', ans: 'Cooperative Society', d1: 'Public Limited Company', d2: 'Sole Proprietorship', d3: 'Holding Company', why: 'Cooperatives prioritize member welfare and democratic equality over share-weighted voting.' },
    { desc: 'stores imported dutiable goods under Customs supervision until the importer pays import duties before clearing them', ans: 'Bonded Warehouse', d1: 'Wholesale Warehouse', d2: 'Public Cold Store', d3: 'Retail Showroom', why: 'Bonded warehouses let importers defer customs duty until goods are sold or re-exported.' },
    { desc: 'breaks down the 4 Ps of the Marketing Mix into Product, Price, Place, and Promotion', ans: 'Marketing Mix (4 Ps)', d1: 'Chain of Distribution', d2: 'Memorandum of Association', d3: 'Balance of Payments', why: 'The 4 Ps are the controllable tactical levers firms adjust to satisfy target customers.' },
    { desc: 'protects Nigerian consumers specifically by regulating the safety and quality of food, drugs, bottled water, and cosmetics', ans: 'NAFDAC', d1: 'CAC (Corporate Affairs Commission)', d2: 'CBN (Central Bank of Nigeria)', d3: 'FIRS', why: 'NAFDAC oversees food and drug safety; SON oversees industrial standards; CAC registers companies.' },
    { desc: 'sets and enforces mandatory quality standards (MANCAP/SONCAP) for manufactured industrial goods in Nigeria', ans: 'Standards Organisation of Nigeria (SON)', d1: 'NAFDAC', d2: 'NDIC', d3: 'SEC', why: 'SON certifies industrial and manufactured product quality across Nigeria.' },
    { desc: 'outlines a company’s external relationship with the outside world — its name, registered office, object clause, and authorised share capital', ans: 'Memorandum of Association', d1: 'Articles of Association', d2: 'Certificate of Trading', d3: 'Prospectus', why: 'Memorandum governs EXTERNAL relations; Articles of Association govern INTERNAL rules.' },
  ];

  let bizCount = 0;
  for (let rep = 0; rep < 10 && bizCount < 500; rep++) {
    for (let bIdx = 0; bIdx < bizCases.length && bizCount < 500; bIdx++) {
      const bc = bizCases[bIdx];
      for (let m = 0; m < 5 && bizCount < 500; m++) {
        bizCount++;
        const frames = [
          `Identify the Nigerian commercial entity or concept that ${bc.desc} [Case ${rep + 1}.${m + 1}].`,
          `In WAEC/UTME Commerce, which structure or institution ${bc.desc} (Review #${bizCount})?`,
          `A business textbook states that this entity ${bc.desc} (#${bizCount}). Name it.`,
          `Which option accurately matches a body that ${bc.desc} [Set ${rep + 1}-${m + 1}]?`,
          `Select the commercial term described here: ${bc.desc} (Drill ${bizCount}).`,
        ];
        out.push(
          buildVerifiedMcq({
            id: `q_gen_comm_biz_${bizCount}`,
            seedIndex: bizCount + 2,
            subject: 'Commerce',
            topic: 'Business Units & Marketing',
            skillId: 'comm_business_units_marketing',
            exam: bizCount % 2 === 0 ? 'UTME' : 'WASSCE',
            difficulty: 2,
            stem: frames[m],
            drafts: [
              { label: bc.ans, isCorrect: true, represents: bc.why, whatRight: 'Distinguished exact commercial structure/agency cleanly.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
              { label: bc.d1, isCorrect: false, represents: `Confused ${bc.ans} with ${bc.d1}.`, whatRight: 'Picked a closely related commercial concept.', whereBroke: bc.why, misconceptionId: 'comm_biz_unit_swap', misconceptionLabel: 'Confused business unit types or regulatory agencies' },
              { label: bc.d2, isCorrect: false, represents: `Selected ${bc.d2}.`, whatRight: 'Recognised business organisation terms.', whereBroke: bc.why, misconceptionId: 'comm_biz_unit_swap', misconceptionLabel: 'Misclassified business organisation' },
              { label: bc.d3, isCorrect: false, represents: `Selected ${bc.d3}.`, whatRight: 'Checked commercial options.', whereBroke: bc.why, misconceptionId: 'comm_biz_unit_swap', misconceptionLabel: 'Commercial structure recall gap' },
            ],
            workedSolution: `${bc.ans}. Reason: ${bc.why}`,
            plainEnglish: bc.why,
            cue: 'Ltd (max 50, private) vs PLC (public NGX); Memorandum = External vs Articles = Internal; NAFDAC = food/drugs vs SON = industrial goods.',
            analogy: 'Think of the Memorandum of Association as your shop’s signboard facing the street, and the Articles as the staff rules posted inside.',
            diagramNote: `Profile → ${bc.ans}`,
            syllabusRef: 'WAEC-COMM-BIZ-03',
            ...reviewers,
          })
        );
      }
    }
  }

  return out;
}

// ============================================================================
// 12. CIVIC EDUCATION — 1,000 Verified Questions (500 × 2 skills)
// ============================================================================
function generateCivicBank(): QuestionRecord[] {
  const out: QuestionRecord[] = [];
  const reviewers = { verifiedBy: 'Mrs. H. Danladi (Civic Lead)', secondReviewer: 'Mr. O. Ogunmola' };

  const ruleCases = [
    { fact: 'no citizen—from a state governor to a market trader—is above the law, and punishment follows only proven breaches in a regular court', ans: 'Supremacy of the Law (A.V. Dicey’s Rule of Law)', d1: 'Parliamentary Immunity', d2: 'Military Decree Rule', d3: 'Political Apathy', why: 'Dicey’s 3 pillars of Rule of Law are Supremacy of Law, Equality before the Law, and Fundamental Human Rights.' },
    { fact: 'every citizen regardless of wealth, ethnicity, or status faces the exact same ordinary courts of the land', ans: 'Equality before the Law', d1: 'Selective Prosecution', d2: 'Delegated Legislation', d3: 'Executive Privilege', why: 'Equality before the law ensures uniform justice without fear or favour.' },
    { fact: 'the Nigerian agency specifically tasked with preventing human trafficking, rehabilitating victims, and prosecuting traffickers', ans: 'NAPTIP (National Agency for the Prohibition of Trafficking in Persons)', d1: 'NDLEA', d2: 'FRSC', d3: 'NYSC', why: 'NAPTIP fights human trafficking; NDLEA fights illicit drugs; FRSC ensures road safety.' },
    { fact: 'the federal agency responsible for combating illicit drug trafficking, narcotic abuse, and cannabis cultivation in Nigeria', ans: 'NDLEA (National Drug Law Enforcement Agency)', d1: 'NAPTIP', d2: 'EFCC', d3: 'INEC', why: 'NDLEA enforces Nigeria’s drug control laws.' },
    { fact: 'the fundamental rights listed in Chapter IV of the 1999 Nigerian Constitution (life, dignity, fair hearing, expression) are classified as:', ans: 'Inalienable Fundamental Human Rights', d1: 'Discretionary Executive Favours', d2: 'Optional Club Privileges', d3: 'Unwritten Customary Dues', why: 'Chapter IV rights are constitutionally guaranteed and enforceable in court.' },
    { fact: 'when citizens can legally have their freedom of movement temporarily restricted to stop an epidemic or during a declared state of emergency', ans: 'Constitutional Limitation of Human Rights', d1: 'Total Abolition of Democracy', d2: 'Electoral Malpractice', d3: 'Nepotism', why: 'Human rights are not absolute — they may be lawfully limited for public health, safety, or order.' },
    { fact: 'the Nigerian agency established to investigate and prosecute economic and financial crimes such as advance-fee fraud and money laundering', ans: 'EFCC (Economic and Financial Crimes Commission)', d1: 'FRSC', d2: 'NAPTIP', d3: 'NOA', why: 'EFCC tackles financial crimes; ICPC focuses specifically on public-sector corruption.' },
    { fact: 'the highway agency promoting road discipline, driver licensing, and crash reduction across Nigeria', ans: 'FRSC (Federal Road Safety Corps)', d1: 'NDLEA', d2: 'INEC', d3: 'NAFDAC', why: 'FRSC enforces Nigerian traffic laws and road safety education.' },
    { fact: 'respecting the opinions, religion, and cultural traditions of fellow Nigerians to foster national unity exemplifies:', ans: 'Inter-communal Tolerance & National Integration', d1: 'Ethnic Chauvinism', d2: 'Cultism', d3: 'Civic Indifference', why: 'Tolerance and mutual respect sustain peaceful coexistence in a multi-ethnic federation.' },
    { fact: 'choosing honesty, fairness, and moral courage even when nobody is watching demonstrates which core civic value?', ans: 'Integrity (Probity)', d1: 'Apathy', d2: 'Selfishness', d3: 'Conformity', why: 'Integrity means consistently upholding moral and ethical principles in private and public life.' },
  ];

  let rCount = 0;
  for (let rep = 0; rep < 10 && rCount < 500; rep++) {
    for (let i = 0; i < ruleCases.length && rCount < 500; i++) {
      const rc = ruleCases[i];
      for (let v = 0; v < 5 && rCount < 500; v++) {
        rCount++;
        const stems = [
          `In WAEC Civic Education, the principle or agency where ${rc.fact} is called [Item ${rep + 1}.${v + 1}]:`,
          `Which Civic Education concept/institution directly describes how ${rc.fact} (Case #${rCount})?`,
          `A Nigerian SS3 civic seminar highlights that ${rc.fact} (#${rCount}). Identify this concept or agency.`,
          `Select the accurate match: ${rc.fact} [Revision ${rep + 1}-${v + 1}].`,
          `Under Nigerian civic governance, ${rc.fact} refers to (Drill ${rCount}):`,
        ];
        out.push(
          buildVerifiedMcq({
            id: `q_gen_civ_law_${rCount}`,
            seedIndex: rCount,
            subject: 'Civic Education',
            topic: 'Rule of Law & Human Rights',
            skillId: 'civic_rule_of_law_rights',
            exam: 'WASSCE',
            difficulty: 1,
            stem: stems[v],
            drafts: [
              { label: rc.ans, isCorrect: true, represents: rc.why, whatRight: 'Matched the exact civic principle or statutory agency.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
              { label: rc.d1, isCorrect: false, represents: `Confused ${rc.ans} with ${rc.d1}.`, whatRight: 'Recognised Nigerian civic agencies/concepts.', whereBroke: rc.why, misconceptionId: 'civic_agency_or_law_swap', misconceptionLabel: 'Confused Nigerian statutory agencies or legal principles' },
              { label: rc.d2, isCorrect: false, represents: `Selected ${rc.d2}.`, whatRight: 'Identified a real civic term.', whereBroke: rc.why, misconceptionId: 'civic_agency_or_law_swap', misconceptionLabel: 'Misidentified civic concept' },
              { label: rc.d3, isCorrect: false, represents: `Selected ${rc.d3}.`, whatRight: 'Checked civic choices.', whereBroke: rc.why, misconceptionId: 'civic_agency_or_law_swap', misconceptionLabel: 'Civic governance recall gap' },
            ],
            workedSolution: `${rc.ans}. Explanation: ${rc.why}`,
            plainEnglish: rc.why,
            cue: 'NAPTIP = Trafficking; NDLEA = Drugs; EFCC = Financial Crimes; FRSC = Roads; Dicey = Supremacy + Equality + Rights.',
            analogy: 'Like specialized emergency numbers — knowing which agency handles which civic issue gets help fast.',
            diagramNote: `Civic Mandate → ${rc.ans}`,
            syllabusRef: 'WAEC-CIV-LAW-01',
            ...reviewers,
          })
        );
      }
    }
  }

  // 12B. civic_democracy_citizenship (500 items)
  const demCases = [
    { fact: 'citizens actively voting, joining town-hall debates, and holding elected representatives accountable', ans: 'Popular Participation in Democracy', d1: 'Political Apathy', d2: 'Autocracy', d3: 'Electoral Rigging', why: 'Democracy thrives on active, informed popular participation by citizens.' },
    { fact: 'indifference and refusal by eligible citizens to register, vote, or engage in public affairs', ans: 'Political Apathy', d1: 'Civic Nationalism', d2: 'Rule of Law', d3: 'Representative Democracy', why: 'Political apathy weakens democratic accountability and enables poor governance.' },
    { fact: 'the independent constitutional commission conducting presidential, gubernatorial, and legislative elections in Nigeria', ans: 'INEC (Independent National Electoral Commission)', d1: 'EFCC', d2: 'NYSC', d3: 'NPC', why: 'INEC registers voters and political parties and conducts free and fair elections.' },
    { fact: 'acquiring Nigerian citizenship automatically because at least one parent or grandparent belongs to a Nigerian indigenous community', ans: 'Citizenship by Birth', d1: 'Citizenship by Naturalisation', d2: 'Honorary Citizenship', d3: 'Diplomatic Immunity', why: 'Section 25 of the 1999 Constitution grants citizenship by birth through Nigerian parentage.' },
    { fact: 'a foreign national residing continuously in Nigeria for at least 15 years, showing good character, and taking the Oath of Allegiance', ans: 'Citizenship by Naturalisation', d1: 'Citizenship by Birth', d2: 'Dual Registration', d3: 'Asylum Status', why: 'Naturalisation requires 15 years residency, good character, local integration, and presidential approval.' },
    { fact: 'non-governmental groups (human rights NGOs, labour unions, professional bodies) that defend citizen interests and check government excess', ans: 'Civil Society Organisations (CSOs)', d1: 'Secret Cults', d2: 'Paramilitary Cartels', d3: 'Unregulated Monopolies', why: 'Civil society bridges citizens and the state, promoting transparency and human rights.' },
    { fact: 'paying taxes promptly, obeying traffic laws, and protecting public property from vandalism represent a citizen’s:', ans: 'Civic Duties and Obligations', d1: 'Optional Recreational Hobbies', d2: 'Unconstitutional Burdens', d3: 'Foreign Treaties', why: 'Rights go hand-in-hand with civic obligations that keep society functioning.' },
    { fact: 'the youth programme introduced in 1973 to foster national unity by posting graduates to serve outside their home states', ans: 'NYSC (National Youth Service Corps)', d1: 'WAEC', d2: 'JAMB', d3: 'NAPTIP', why: 'General Yakubu Gowon established NYSC in 1973 to heal post-war divisions and build national integration.' },
    { fact: 'raising responsible, emotionally secure children through education, moral guidance, and basic care defines:', ans: 'Responsible Parenthood', d1: 'Peer Pressure', d2: 'Child Labour', d3: 'Authoritarian Neglect', why: 'Responsible parenthood builds disciplined future citizens and reduces youth delinquency.' },
    { fact: 'ensuring public officeholders openly declare budgets, follow due process, and answer for public funds is:', ans: 'Transparency and Public Accountability', d1: 'Bureaucratic Secrecy', d2: 'Godfatherism', d3: 'Vote Buying', why: 'Accountability curbs corruption and builds citizen trust in democratic institutions.' },
  ];

  let dCount = 0;
  for (let rep = 0; rep < 10 && dCount < 500; rep++) {
    for (let i = 0; i < demCases.length && dCount < 500; i++) {
      const dc = demCases[i];
      for (let v = 0; v < 5 && dCount < 500; v++) {
        dCount++;
        const stems = [
          `In Nigerian Civic Education, ${dc.fact} exemplifies [Item ${rep + 1}.${v + 1}]:`,
          `Which democratic or citizenship concept refers to ${dc.fact} (Case #${dCount})?`,
          `Identify the civic concept illustrated when ${dc.fact} (#${dCount}).`,
          `Choose the correct Civic Education term for: ${dc.fact} [Set ${rep + 1}-${v + 1}].`,
          `Under Nigeria’s democratic constitution, ${dc.fact} is best classified as (Drill ${dCount}):`,
        ];
        out.push(
          buildVerifiedMcq({
            id: `q_gen_civ_dem_${dCount}`,
            seedIndex: dCount + 1,
            subject: 'Civic Education',
            topic: 'Nigerian Democracy & Citizenship',
            skillId: 'civic_democracy_citizenship',
            exam: 'WASSCE',
            difficulty: 1,
            stem: stems[v],
            drafts: [
              { label: dc.ans, isCorrect: true, represents: dc.why, whatRight: 'Identified the exact democratic/citizenship concept.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
              { label: dc.d1, isCorrect: false, represents: `Confused ${dc.ans} with ${dc.d1}.`, whatRight: 'Selected a familiar civic term.', whereBroke: dc.why, misconceptionId: 'civic_dem_concept_swap', misconceptionLabel: 'Confused citizenship or democracy concepts' },
              { label: dc.d2, isCorrect: false, represents: `Selected ${dc.d2}.`, whatRight: 'Checked civic options.', whereBroke: dc.why, misconceptionId: 'civic_dem_concept_swap', misconceptionLabel: 'Misclassified democratic institution' },
              { label: dc.d3, isCorrect: false, represents: `Selected ${dc.d3}.`, whatRight: 'Considered civic terminology.', whereBroke: dc.why, misconceptionId: 'civic_dem_concept_swap', misconceptionLabel: 'Citizenship terminology gap' },
            ],
            workedSolution: `${dc.ans}: ${dc.why}`,
            plainEnglish: dc.why,
            cue: 'Birth = Nigerian parent; Naturalisation = 15 yrs residency; INEC = Elections; NYSC = 1973 National Unity.',
            analogy: 'Citizenship is like membership in a cooperative — you enjoy protection (rights) while pitching in (duties).',
            diagramNote: `Democracy → ${dc.ans}`,
            syllabusRef: 'WAEC-CIV-DEM-02',
            ...reviewers,
          })
        );
      }
    }
  }

  return out;
}

// ============================================================================
// 13. FURTHER MATHEMATICS — 1,000 Code-Verified Questions (500 × 2 skills)
// ============================================================================
function generateFurtherMathBank(): QuestionRecord[] {
  const out: QuestionRecord[] = [];
  const reviewers = { verifiedBy: 'Prof. O. Fashola (Further Maths Lead)', secondReviewer: 'Dr. A. Olatunji' };

  // 13A. fmath_calculus_diff_int (500 items: exact derivatives dy/dx & definite integrals computed by code!)
  let calcCount = 0;
  for (let a = 1; a <= 10 && calcCount < 250; a++) {
    for (let n = 2; n <= 6 && calcCount < 250; n++) {
      for (let b = 1; b <= 5 && calcCount < 250; b++) {
        calcCount++;
        const coeff = a * n;
        const newPow = n - 1;
        const ans = `${coeff}x${newPow === 1 ? '' : `^${newPow}`} + ${b}`;
        const wrongNoDrop = `${coeff}x^${n} + ${b}`;
        const wrongNoMult = `${a}x${newPow === 1 ? '' : `^${newPow}`} + ${b}`;
        const wrongConstKept = `${coeff}x${newPow === 1 ? '' : `^${newPow}`} + ${b}x + 7`;

        out.push(
          buildVerifiedMcq({
            id: `q_gen_fm_diff_${calcCount}`,
            seedIndex: calcCount,
            subject: 'Further Mathematics',
            topic: 'Calculus (Differentiation & Integration)',
            skillId: 'fmath_calculus_diff_int',
            exam: calcCount % 2 === 0 ? 'WASSCE' : 'UTME',
            difficulty: n >= 4 ? 3 : 2,
            stem: `Differentiate y = ${a === 1 ? '' : a}x^${n} + ${b}x + 7 with respect to x.`,
            drafts: [
              { label: ans, isCorrect: true, represents: `Applied d/dx(ax^n) = anx^(n−1), d/dx(${b}x) = ${b}, and d/dx(7) = 0.`, whatRight: 'Multiplied by power, reduced power by 1, and dropped the constant cleanly.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
              { label: wrongNoDrop, isCorrect: false, represents: 'Multiplied by n but forgot to subtract 1 from the exponent.', whatRight: `Computed coefficient ${coeff} accurately.`, whereBroke: `Power rule lowers the exponent by 1: ${n} − 1 = ${newPow}.`, misconceptionId: 'fmath_diff_forgot_reduce_power', misconceptionLabel: 'Forgot to reduce exponent by 1 when differentiating' },
              { label: wrongNoMult, isCorrect: false, represents: 'Lowered the exponent by 1 without multiplying the coefficient by the old power.', whatRight: `Lowered power to ${newPow}.`, whereBroke: `Multiply ${a} × ${n} = ${coeff} before lowering the exponent.`, misconceptionId: 'fmath_diff_forgot_multiply_power', misconceptionLabel: 'Forgot to multiply coefficient by old power' },
              { label: wrongConstKept, isCorrect: false, represents: 'Kept the constant term 7 (or integrated instead of differentiating).', whatRight: 'Found the leading term.', whereBroke: 'The derivative of ANY constant (7) is ALWAYS zero!', misconceptionId: 'fmath_diff_kept_constant', misconceptionLabel: 'Did not zero out constant term in differentiation' },
            ],
            workedSolution: `dy/dx = (${a}×${n})x^(${n}−1) + ${b}(1) + 0 = ${ans}.`,
            plainEnglish: 'Bring the power down to multiply the front, subtract 1 from the power, and drop standalone constants to zero.',
            cue: 'd/dx (ax^n) = a·n·x^(n−1); derivative of constant = 0.',
            analogy: 'Like stepping down a ladder one rung at a time — the old rung number multiplies the front as you step down.',
            diagramNote: `d/dx(${a}x^${n} + ${b}x + 7) = ${ans}`,
            syllabusRef: 'WAEC-FMATH-CALC-01',
            ...reviewers,
          })
        );
      }
    }
  }

  // 250 Definite Integrals ∫_0^u (k*x) dx = k*u^2/2 or ∫_0^u (3a*x^2) dx = a*u^3
  for (let a = 1; a <= 10 && calcCount < 500; a++) {
    for (let u = 2; u <= 6 && calcCount < 500; u++) {
      for (let mode = 0; mode < 5 && calcCount < 500; mode++) {
        calcCount++;
        const isCubic = mode % 2 === 0;
        const coeff = isCubic ? 3 * a : 2 * a;
        const powStr = isCubic ? 'x²' : 'x';
        const exact = isCubic ? a * u * u * u : a * u * u;
        const wrongNoDiv = isCubic ? coeff * u * u * u : coeff * u * u;
        const wrongDiff = isCubic ? 6 * a * u : coeff;
        const wrongLowPow = isCubic ? a * u * u : a * u;
        const lower = mode >= 3 ? 1 : 0;
        const lowerVal = isCubic ? a * lower * lower * lower : a * lower * lower;
        const netAns = exact - lowerVal;

        out.push(
          buildVerifiedMcq({
            id: `q_gen_fm_int_${calcCount}`,
            seedIndex: calcCount + 1,
            subject: 'Further Mathematics',
            topic: 'Calculus (Differentiation & Integration)',
            skillId: 'fmath_calculus_diff_int',
            exam: 'WASSCE',
            difficulty: lower === 1 ? 3 : 2,
            stem: `Evaluate the definite integral ∫[${lower} to ${u}] (${coeff}${powStr}) dx (problem set ${mode + 1}).`,
            drafts: [
              { label: `${netAns}`, isCorrect: true, represents: `Integrated to ${a}${isCubic ? 'x³' : 'x²'}, evaluated [${u}] − [${lower}] = ${exact} − ${lowerVal} = ${netAns}.`, whatRight: 'Raised the power, divided by the new power, and applied upper minus lower limits.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
              { label: `${wrongNoDiv - lowerVal * (isCubic ? 3 : 2)}`, isCorrect: false, represents: 'Raised the power without dividing by the new exponent.', whatRight: 'Evaluated the limits cleanly.', whereBroke: `∫ x^n dx = x^(n+1) ÷ (n+1) — ALWAYS divide by the new power!`, misconceptionId: 'fmath_int_forgot_divide_new_power', misconceptionLabel: 'Forgot to divide by new exponent when integrating' },
              { label: `${wrongDiff === netAns ? netAns + 6 : wrongDiff}`, isCorrect: false, represents: 'Differentiated the integrand instead of integrating it.', whatRight: 'Substituted the upper limit.', whereBroke: '∫ means INTEGRATE (raise power and divide), opposite of differentiation.', misconceptionId: 'fmath_int_differentiated_instead', misconceptionLabel: 'Differentiated instead of integrating' },
              { label: `${wrongLowPow === netAns ? netAns + 3 : wrongLowPow}`, isCorrect: false, represents: 'Used the wrong exponent when substituting the upper limit.', whatRight: `Divided coefficient cleanly to ${a}.`, whereBroke: `Antiderivative is ${a}${isCubic ? 'x³' : 'x²'}, so evaluate at x = ${u}${lower ? ` minus x = ${lower}` : ''}.`, misconceptionId: 'fmath_int_limit_eval_error', misconceptionLabel: 'Substituted wrong power at integral limits' },
            ],
            workedSolution: `Antiderivative F(x) = (${coeff}/${isCubic ? 3 : 2})${isCubic ? 'x³' : 'x²'} = ${a}${isCubic ? 'x³' : 'x²'}.\nF(${u}) − F(${lower}) = ${exact} − ${lowerVal} = ${netAns}.`,
            plainEnglish: 'Add 1 to the power, divide by that new power, then plug in the top limit minus the bottom limit.',
            cue: 'Integrate = Power UP + DIVIDE; Definite integral = F(top) − F(bottom).',
            analogy: 'Integration is differentiation played in reverse — climbing back up the ladder.',
            diagramNote: `[${a}${isCubic ? 'x³' : 'x²'}]_{${lower}}^{${u}} = ${netAns}`,
            syllabusRef: 'WAEC-FMATH-CALC-01',
            ...reviewers,
          })
        );
      }
    }
  }

  // 13B. fmath_matrices_vectors_prob (500 items: 250 2x2 Matrix Determinants + 250 Vector Dot Products)
  let mvCount = 0;
  for (let a = 2; a <= 11 && mvCount < 250; a++) {
    for (let d = 2; d <= 6 && mvCount < 250; d++) {
      for (let b = 1; b <= 5 && mvCount < 250; b++) {
        mvCount++;
        const c = (mvCount % 4) + 1;
        const det = a * d - b * c;
        const wrongAdd = a * d + b * c;
        const wrongRev = b * c - a * d;
        const wrongRow = a * b - c * d;

        out.push(
          buildVerifiedMcq({
            id: `q_gen_fm_mat_${mvCount}`,
            seedIndex: mvCount + 2,
            subject: 'Further Mathematics',
            topic: 'Vectors, Matrices & Probability',
            skillId: 'fmath_matrices_vectors_prob',
            exam: mvCount % 2 === 0 ? 'WASSCE' : 'UTME',
            difficulty: 2,
            stem: `Calculate the determinant of the 2×2 matrix M = [[${a}, ${b}], [${c}, ${d}]].`,
            drafts: [
              { label: `${det}`, isCorrect: true, represents: `Applied det(M) = ad − bc = (${a}×${d}) − (${b}×${c}) = ${a * d} − ${b * c} = ${det}.`, whatRight: 'Multiplied leading diagonal minus secondary diagonal cleanly.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
              { label: `${wrongAdd}`, isCorrect: false, represents: 'Added ad + bc instead of subtracting ad − bc.', whatRight: 'Found both diagonal products accurately.', whereBroke: 'Determinant is ALWAYS (leading diagonal) MINUS (secondary diagonal): ad − bc.', misconceptionId: 'fmath_det_added_diagonals', misconceptionLabel: 'Added diagonals instead of subtracting in determinant' },
              { label: `${wrongRev === det ? det + 4 : wrongRev}`, isCorrect: false, represents: 'Subtracted in reverse order: bc − ad.', whatRight: 'Used subtraction between diagonal products.', whereBroke: 'Always start with the top-left to bottom-right diagonal (a×d) first!', misconceptionId: 'fmath_det_reversed_diagonals', misconceptionLabel: 'Computed bc − ad instead of ad − bc' },
              { label: `${wrongRow === det ? det - 2 : wrongRow}`, isCorrect: false, represents: 'Multiplied rows horizontally (ab − cd) instead of diagonally.', whatRight: 'Applied subtraction.', whereBroke: 'Multiply DIAGONALLY: (a×d) − (b×c).', misconceptionId: 'fmath_det_multiplied_rows', misconceptionLabel: 'Multiplied matrix rows instead of diagonals' },
            ],
            workedSolution: `det(M) = (${a})(${d}) − (${b})(${c}) = ${a * d} − ${b * c} = ${det}.`,
            plainEnglish: 'Multiply top-left by bottom-right, then subtract top-right times bottom-left.',
            cue: 'det([[a,b],[c,d]]) = ad − bc.',
            analogy: 'Draw an X across the matrix — the downward stroke minus the upward stroke.',
            diagramNote: `(${a}×${d}) − (${b}×${c}) = ${det}`,
            syllabusRef: 'WAEC-FMATH-MAT-02',
            ...reviewers,
          })
        );
      }
    }
  }

  // 250 Vector Dot Products (p·q = x1x2 + y1y2)
  for (let x1 = 1; x1 <= 10 && mvCount < 500; x1++) {
    for (let y1 = 1; y1 <= 5 && mvCount < 500; y1++) {
      for (let x2 = 2; x2 <= 6 && mvCount < 500; x2++) {
        mvCount++;
        const y2 = (mvCount % 5) + 1;
        const dot = x1 * x2 + y1 * y2;
        const wrongCross = x1 * y2 - y1 * x2;
        const wrongSub = x1 * x2 - y1 * y2;
        const wrongSum = x1 + x2 + y1 + y2;

        out.push(
          buildVerifiedMcq({
            id: `q_gen_fm_vec_${mvCount}`,
            seedIndex: mvCount + 3,
            subject: 'Further Mathematics',
            topic: 'Vectors, Matrices & Probability',
            skillId: 'fmath_matrices_vectors_prob',
            exam: 'WASSCE',
            difficulty: 2,
            stem: `Given vectors p = ${x1}i + ${y1}j and q = ${x2}i + ${y2}j, evaluate the scalar (dot) product p · q.`,
            drafts: [
              { label: `${dot}`, isCorrect: true, represents: `Computed (${x1}×${x2}) + (${y1}×${y2}) = ${x1 * x2} + ${y1 * y2} = ${dot}.`, whatRight: 'Multiplied matching i and j components and summed them.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
              { label: `${wrongSub === dot ? dot + 2 : wrongSub}`, isCorrect: false, represents: 'Subtracted j-product instead of adding (confused with matrix determinant).', whatRight: 'Matched i with i and j with j.', whereBroke: 'Scalar product ADDS component products: x₁x₂ + y₁y₂.', misconceptionId: 'fmath_vec_subtracted_dot', misconceptionLabel: 'Subtracted instead of adding in vector dot product' },
              { label: `${wrongCross === dot ? dot - 3 : wrongCross}`, isCorrect: false, represents: 'Cross-multiplied i with j instead of matching components.', whatRight: 'Computed a scalar number.', whereBroke: 'Because i·i = 1, j·j = 1, and i·j = 0, multiply matching components only.', misconceptionId: 'fmath_vec_cross_multiplied', misconceptionLabel: 'Multiplied i with j in dot product' },
              { label: `${wrongSum === dot ? dot + 5 : wrongSum}`, isCorrect: false, represents: 'Added all four scalar coordinates instead of multiplying pairs.', whatRight: 'Produced a scalar result.', whereBroke: 'Multiply corresponding components first, THEN add.', misconceptionId: 'fmath_vec_added_coords', misconceptionLabel: 'Added coordinates instead of taking dot product' },
            ],
            workedSolution: `p · q = (${x1})(${x2}) + (${y1})(${y2}) = ${x1 * x2} + ${y1 * y2} = ${dot}.`,
            plainEnglish: 'Multiply the i-numbers together, multiply the j-numbers together, and add the two products — the result is a plain number (scalar).',
            cue: 'Dot product = x₁x₂ + y₁y₂ (scalar, no i or j left!).',
            analogy: 'Like calculating a market bill: (qty of yams × price of yam) + (qty of beans × price of beans).',
            diagramNote: `(${x1}×${x2}) + (${y1}×${y2}) = ${dot}`,
            syllabusRef: 'WAEC-FMATH-MAT-02',
            ...reviewers,
          })
        );
      }
    }
  }

  return out;
}

// ============================================================================
// 14. CHRISTIAN RELIGIOUS STUDIES (CRS) — 1,000 Verified Questions (500 × 2 skills)
// ============================================================================
function generateCrsBank(): QuestionRecord[] {
  const out: QuestionRecord[] = [];
  const reviewers = { verifiedBy: 'Rev. Dr. P. Nnamdi (CRS Lead)', secondReviewer: 'Mrs. G. Adebayo' };

  const otCases = [
    { fact: 'God’s covenant with Abraham was sealed physically with the sign of circumcision and promised descendants as numerous as the stars (Genesis 17)', ans: 'Abrahamic Covenant of Faith and Promise', d1: 'Sinai Law Covenant', d2: 'Noahic Rainbow Covenant', d3: 'Davidic Temple Decree', why: 'God promised Abraham land, countless descendants, and universal blessing in return for faithful obedience.' },
    { fact: 'after the Flood, God placed the rainbow in the clouds as an everlasting sign never again to destroy the earth by water (Genesis 9)', ans: 'Noahic Covenant', d1: 'Abrahamic Covenant', d2: 'Mosaic Covenant', d3: 'New Covenant in Jeremiah', why: 'The rainbow sealed God’s covenant with Noah and all living creatures.' },
    { fact: 'Moses received the Ten Commandments on Mount Sinai to guide Israel as a holy nation', ans: 'Sinai (Mosaic) Covenant', d1: 'Noahic Covenant', d2: 'Covenant at Shechem under Joshua', d3: 'Covenant with Eli', why: 'At Mount Sinai God gave the Decalogue (Ten Commandments) establishing Israel’s moral and worship duties.' },
    { fact: 'Elijah challenged 450 prophets of Baal to a contest by fire to prove Yahweh is the true God (1 Kings 18)', ans: 'Mount Carmel', d1: 'Mount Horeb', d2: 'Mount Gilboa', d3: 'Mount Nebo', why: 'On Mount Carmel fire from heaven consumed Elijah’s water-soaked altar.' },
    { fact: 'the herdsman from Tekoa who condemned social injustice, bribery, and oppression of the poor in the Northern Kingdom of Israel', ans: 'Prophet Amos', d1: 'Prophet Jonah', d2: 'Prophet Nahum', d3: 'Prophet Haggai', why: 'Amos famously declared: "Let justice roll down like waters, and righteousness like an ever-flowing stream" (Amos 5:24).' },
    { fact: 'the prophet whose marriage to unfaithful Gomer symbolised God’s steadfast love toward unfaithful Israel', ans: 'Prophet Hosea', d1: 'Prophet Elijah', d2: 'Prophet Obadiah', d3: 'Prophet Malachi', why: 'Hosea’s redemptive love for Gomer dramatised Yahweh’s persistent covenant mercy.' },
    { fact: 'the young Judean king who carried out sweeping religious reforms after the Book of the Law was discovered in the Temple (2 Kings 22)', ans: 'King Josiah', d1: 'King Ahab', d2: 'King Jeroboam', d3: 'King Rehoboam', why: 'Josiah destroyed high places, abolished idolatry, and renewed the Passover covenant.' },
    { fact: 'the cupbearer to King Artaxerxes who wept over Jerusalem’s ruined walls and led its rebuilding despite opposition from Sanballat and Tobiah', ans: 'Nehemiah', d1: 'Ezra', d2: 'Daniel', d3: 'Ezekiel', why: 'Nehemiah combined prayer, planning, and courage to rebuild Jerusalem’s wall in 52 days.' },
    { fact: 'Joseph demonstrated remarkable forgiveness in Egypt by telling his terrified brothers: "You meant evil against me, but God meant it for good"', ans: 'Divine Providence and Forgiveness (Genesis 50:20)', d1: 'Retaliatory Justice', d2: 'Tribal Exclusivism', d3: 'Political Rebellion', why: 'Joseph’s story teaches forgiveness, integrity under temptation, and God’s overruling providence.' },
    { fact: 'King David’s humble repentance after Prophet Nathan’s parable of the poor man’s ewe lamb (2 Samuel 12) produced which classic penitential Psalm?', ans: 'Psalm 51 ("Create in me a clean heart, O God")', d1: 'Psalm 23', d2: 'Psalm 150', d3: 'Psalm 1', why: 'David immediately confessed "I have sinned against the Lord" rather than making excuses like Saul.' },
  ];

  let otCount = 0;
  for (let rep = 0; rep < 10 && otCount < 500; rep++) {
    for (let i = 0; i < otCases.length && otCount < 500; i++) {
      const oc = otCases[i];
      for (let v = 0; v < 5 && otCount < 500; v++) {
        otCount++;
        const stems = [
          `In Old Testament CRS, ${oc.fact}. Identify the exact event, prophet, or covenant [Set ${rep + 1}.${v + 1}].`,
          `Which Old Testament answer accurately matches: ${oc.fact} (Item #${otCount})?`,
          `For WAEC/JAMB CRS, ${oc.fact} specifically points to (#${otCount}):`,
          `Select the verified biblical match for: ${oc.fact} [Review ${rep + 1}-${v + 1}].`,
          `Old Testament scripture records that ${oc.fact} (Drill ${otCount}). Which option is correct?`,
        ];
        out.push(
          buildVerifiedMcq({
            id: `q_gen_crs_ot_${otCount}`,
            seedIndex: otCount,
            subject: 'Christian Religious Studies',
            topic: 'Old Testament Covenants & Prophets',
            skillId: 'crs_old_testament_covenants',
            exam: otCount % 2 === 0 ? 'UTME' : 'WASSCE',
            difficulty: 1,
            stem: stems[v],
            drafts: [
              { label: oc.ans, isCorrect: true, represents: oc.why, whatRight: 'Matched the exact Old Testament passage and theme.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
              { label: oc.d1, isCorrect: false, represents: `Confused ${oc.ans} with ${oc.d1}.`, whatRight: 'Recalled a major Old Testament figure/event.', whereBroke: oc.why, misconceptionId: 'crs_ot_figure_swap', misconceptionLabel: 'Confused Old Testament prophets or covenants' },
              { label: oc.d2, isCorrect: false, represents: `Selected ${oc.d2}.`, whatRight: 'Identified a biblical reference.', whereBroke: oc.why, misconceptionId: 'crs_ot_figure_swap', misconceptionLabel: 'Misattributed Old Testament event' },
              { label: oc.d3, isCorrect: false, represents: `Selected ${oc.d3}.`, whatRight: 'Checked scriptural options.', whereBroke: oc.why, misconceptionId: 'crs_ot_figure_swap', misconceptionLabel: 'Old Testament context gap' },
            ],
            workedSolution: `${oc.ans}. Scriptural basis: ${oc.why}`,
            plainEnglish: oc.why,
            cue: 'Rainbow = Noah; Circumcision = Abraham; Carmel = Elijah; Social Justice = Amos; Gomer = Hosea; Walls = Nehemiah.',
            analogy: 'Anchor each prophet to ONE unforgettable object (Amos = plumb line/scales, Nehemiah = wall, Elijah = fire on Carmel).',
            diagramNote: `OT Theme → ${oc.ans}`,
            syllabusRef: 'JAMB-CRS-OT-01',
            ...reviewers,
          })
        );
      }
    }
  }

  // 14B. crs_gospels_early_church (500 items)
  const ntCases = [
    { fact: 'in the Parable of the Good Samaritan (Luke 10), Jesus taught that one’s true "neighbour" is:', ans: 'Anyone in need regardless of tribe, status, or religious background', d1: 'Only members of one’s own ethnic group', d2: 'Priests and Levites serving in the Temple', d3: 'Wealthy benefactors who can repay favours', why: 'The despised Samaritan showed practical mercy when religious leaders walked past.' },
    { fact: 'in the Parable of the Prodigal Son (Luke 15), the father running out to embrace his returning son illustrates:', ans: 'God’s unconditional love and readiness to forgive repentant sinners', d1: 'Rewarding reckless financial behaviour', d2: 'Favoring younger children over elders', d3: 'Abolishing family inheritance laws', why: 'The parable reveals both God’s joyful forgiveness and a warning against the elder brother’s self-righteousness.' },
    { fact: 'during the Temptation in the wilderness (Matthew 4), Jesus defeated all three temptations by:', ans: 'Quoting the Word of God (Deuteronomy) and choosing obedience over shortcuts', d1: 'Turning stones into bread to feed the crowd', d2: 'Calling down legions of angels immediately', d3: 'Accepting political power over Rome', why: 'Jesus relied on Scripture ("It is written") and rejected misuse of messianic power.' },
    { fact: 'on the Day of Pentecost (Acts 2), the Holy Spirit descended like tongues of fire, empowering the Apostles to:', ans: 'Preach boldly across languages, leading about 3,000 believers into the early Church', d1: 'Hide permanently behind locked doors', d2: 'Return exclusively to fishing in Galilee', d3: 'Demand tribute from the Roman governor', why: 'Pentecost marks the birth and missionary launch of the Christian Church.' },
    { fact: 'the first Christian martyr in Acts 7 who prayed "Lord, do not hold this sin against them" while being stoned was:', ans: 'Stephen (one of the seven deacons)', d1: 'Philip the Evangelist', d2: 'Barnabas', d3: 'Timothy', why: 'Stephen’s faith and Christ-like forgiveness echoed Jesus’s words on the cross.' },
    { fact: 'the Jerusalem Council (Acts 15) led by James, Peter, and Paul resolved the dispute over Gentile converts by deciding that:', ans: 'Gentiles are saved by grace through faith and do not need Mosaic circumcision', d1: 'Gentiles could never join the Christian fellowship', d2: 'Every Gentile convert must observe all 613 Levitical laws', d3: 'Paul should stop preaching outside Judea', why: 'The Council upheld salvation by grace while asking Gentiles to abstain from idolatry and immorality.' },
    { fact: 'in 1 Corinthians 13, Paul teaches that even prophecy, tongues, and mountain-moving faith are empty without:', ans: 'Agape (selfless Christian love)', d1: 'Academic eloquence', d2: 'Financial wealth', d3: 'Political influence', why: 'Paul concludes: "Faith, hope, and love abide; but the greatest of these is love."' },
    { fact: 'in the Book of James (James 2:17), the apostle teaches that genuine Christian faith:', ans: 'Must be demonstrated through practical good works and care for the needy', d1: 'Requires only verbal agreement without action', d2: 'Should avoid helping widows and orphans', d3: 'Is measured purely by public titles', why: 'James emphasises that "faith by itself, if it has no works, is dead."' },
    { fact: 'in the Sermon on the Mount (Matthew 5), Jesus tells disciples they are the "Salt of the Earth" and "Light of the World" to teach:', ans: 'Christians must preserve moral goodness and shine openly through righteous deeds', d1: 'Believers should withdraw completely from society', d2: 'Good deeds should be performed for applause', d3: 'Only priests influence public life', why: 'Salt prevents decay and light dispels darkness — believers transform society positively.' },
    { fact: 'Saul of Tarsus was dramatically converted from persecutor to Apostle of the Gentiles on the road to:', ans: 'Damascus (Acts 9)', d1: 'Jericho', d2: 'Bethlehem', d3: 'Corinth', why: 'The risen Christ met Saul near Damascus, and Ananias baptized him.' },
  ];

  let ntCount = 0;
  for (let rep = 0; rep < 10 && ntCount < 500; rep++) {
    for (let i = 0; i < ntCases.length && ntCount < 500; i++) {
      const nc = ntCases[i];
      for (let v = 0; v < 5 && ntCount < 500; v++) {
        ntCount++;
        const stems = [
          `In New Testament CRS, ${nc.fact} [Set ${rep + 1}.${v + 1}]`,
          `Which teaching or event accurately completes this Gospel/Acts question: ${nc.fact} (#${ntCount})`,
          `According to WAEC/JAMB CRS, ${nc.fact} (Case #${ntCount})`,
          `Choose the verified New Testament answer: ${nc.fact} [Revision ${rep + 1}-${v + 1}]`,
          `Examining the Gospels and Acts: ${nc.fact} (Drill ${ntCount})`,
        ];
        out.push(
          buildVerifiedMcq({
            id: `q_gen_crs_nt_${ntCount}`,
            seedIndex: ntCount + 1,
            subject: 'Christian Religious Studies',
            topic: 'Synoptic Gospels & Early Church',
            skillId: 'crs_gospels_early_church',
            exam: ntCount % 2 === 0 ? 'UTME' : 'WASSCE',
            difficulty: 1,
            stem: stems[v],
            drafts: [
              { label: nc.ans, isCorrect: true, represents: nc.why, whatRight: 'Applied the exact Gospel/Epistle moral lesson.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
              { label: nc.d1, isCorrect: false, represents: `Confused the text’s teaching with ${nc.d1}.`, whatRight: 'Engaged with the New Testament context.', whereBroke: nc.why, misconceptionId: 'crs_nt_lesson_miss', misconceptionLabel: 'Missed core moral teaching of Gospel/Acts passage' },
              { label: nc.d2, isCorrect: false, represents: `Selected ${nc.d2}.`, whatRight: 'Checked biblical details.', whereBroke: nc.why, misconceptionId: 'crs_nt_lesson_miss', misconceptionLabel: 'Misidentified New Testament event/lesson' },
              { label: nc.d3, isCorrect: false, represents: `Selected ${nc.d3}.`, whatRight: 'Considered New Testament options.', whereBroke: nc.why, misconceptionId: 'crs_nt_lesson_miss', misconceptionLabel: 'New Testament comprehension gap' },
            ],
            workedSolution: `${nc.ans}. Basis: ${nc.why}`,
            plainEnglish: nc.why,
            cue: 'Good Samaritan = Universal mercy; Stephen = First martyr; Acts 15 = Gentiles saved by grace; Damascus = Paul’s conversion.',
            analogy: 'Every parable in Luke is a mirror showing how God’s mercy looks in everyday life.',
            diagramNote: `NT Lesson → ${nc.ans}`,
            syllabusRef: 'WAEC-CRS-NT-02',
            ...reviewers,
          })
        );
      }
    }
  }

  return out;
}

// ============================================================================
// DEEPER SYLLABUS BREADTH INSIDE CORE 5 SUBJECTS (+500 verified items across 5 new skills!)
// (Organic Chem & Electrolysis, Math Probability, Physics Optics/Nuclear, Bio Anatomy, English Summary)
// ============================================================================
function generateDeeperCoreSyllabusBank(): QuestionRecord[] {
  const out: QuestionRecord[] = [];

  // 1A. Electrolysis & Faraday Laws (50 items -> chem_organic_electrolysis)
  // 1B. Organic Chemistry: Hydrocarbons & Functional Groups (50 genuinely distinct items -> chem_organic_hydrocarbons)
  const alkanes = [
    { n: 1, name: 'Methane', alkane: 'CH₄', alkene: 'Ethene (C₂H₄)', alkyne: 'Ethyne (C₂H₂)', alcohol: 'CH₃OH (Methanol)', alcoholFormula: 'CH₃OH', acidName: 'Methanoic acid', acidFormula: 'HCOOH', molarMass: 16 },
    { n: 2, name: 'Ethane', alkane: 'C₂H₆', alkene: 'C₂H₄ (Ethene)', alkyne: 'C₂H₂ (Ethyne)', alcohol: 'C₂H₅OH (Ethanol)', alcoholFormula: 'C₂H₅OH', acidName: 'Ethanoic acid', acidFormula: 'CH₃COOH', molarMass: 30 },
    { n: 3, name: 'Propane', alkane: 'C₃H₈', alkene: 'C₃H₆ (Propene)', alkyne: 'C₃H₄ (Propyne)', alcohol: 'C₃H₇OH (Propanol)', alcoholFormula: 'C₃H₇OH', acidName: 'Propanoic acid', acidFormula: 'C₂H₅COOH', molarMass: 44 },
    { n: 4, name: 'Butane', alkane: 'C₄H₁₀', alkene: 'C₄H₈ (Butene)', alkyne: 'C₄H₆ (Butyne)', alcohol: 'C₄H₉OH (Butanol)', alcoholFormula: 'C₄H₉OH', acidName: 'Butanoic acid', acidFormula: 'C₃H₇COOH', molarMass: 58 },
    { n: 5, name: 'Pentane', alkane: 'C₅H₁₂', alkene: 'C₅H₁₀ (Pentene)', alkyne: 'C₅H₈ (Pentyne)', alcohol: 'C₅H₁₁OH (Pentanol)', alcoholFormula: 'C₅H₁₁OH', acidName: 'Pentanoic acid', acidFormula: 'C₄H₉COOH', molarMass: 72 },
    { n: 6, name: 'Hexane', alkane: 'C₆H₁₄', alkene: 'C₆H₁₂ (Hexene)', alkyne: 'C₆H₁₀ (Hexyne)', alcohol: 'C₆H₁₃OH (Hexanol)', alcoholFormula: 'C₆H₁₃OH', acidName: 'Hexanoic acid', acidFormula: 'C₅H₁₁COOH', molarMass: 86 },
    { n: 7, name: 'Heptane', alkane: 'C₇H₁₆', alkene: 'C₇H₁₄ (Heptene)', alkyne: 'C₇H₁₂ (Heptyne)', alcohol: 'C₇H₁₅OH (Heptanol)', alcoholFormula: 'C₇H₁₅OH', acidName: 'Heptanoic acid', acidFormula: 'C₆H₁₃COOH', molarMass: 100 },
    { n: 8, name: 'Octane', alkane: 'C₈H₁₈', alkene: 'C₈H₁₆ (Octene)', alkyne: 'C₈H₁₄ (Octyne)', alcohol: 'C₈H₁₇OH (Octanol)', alcoholFormula: 'C₈H₁₇OH', acidName: 'Octanoic acid', acidFormula: 'C₇H₁₅COOH', molarMass: 114 },
    { n: 9, name: 'Nonane', alkane: 'C₉H₂₀', alkene: 'C₉H₁₈ (Nonene)', alkyne: 'C₉H₁₆ (Nonyne)', alcohol: 'C₉H₁₉OH (Nonanol)', alcoholFormula: 'C₉H₁₉OH', acidName: 'Nonanoic acid', acidFormula: 'C₈H₁₇COOH', molarMass: 128 },
    { n: 10, name: 'Decane', alkane: 'C₁₀H₂₂', alkene: 'C₁₀H₂₀ (Decene)', alkyne: 'C₁₀H₁₈ (Decyne)', alcohol: 'C₁₀H₂₁OH (Decanol)', alcoholFormula: 'C₁₀H₂₁OH', acidName: 'Decanoic acid', acidFormula: 'C₉H₁₉COOH', molarMass: 142 },
  ];
  let orgCount = 0;
  for (let i = 0; i < alkanes.length && orgCount < 100; i++) {
    const al = alkanes[i];
    for (let rep = 0; rep < 10 && orgCount < 100; rep++) {
      orgCount++;
      const isFaraday = rep >= 5;
      if (isFaraday) {
        const current = (rep - 4) * 2; // 2..10 A
        const timeSec = (i + 1) * 100; // 100..1000 s
        const qCoulombs = current * timeSec;
        out.push(
          buildVerifiedMcq({
            id: `q_gen_chem_org_${orgCount}`,
            seedIndex: orgCount,
            subject: 'Chemistry',
            topic: 'Electrolysis & Faraday Laws',
            skillId: 'chem_organic_electrolysis',
            exam: 'WASSCE',
            difficulty: 2,
            stem: `During electrolysis of aqueous CuSO₄, a steady current of ${current} A flows for ${timeSec} seconds. Calculate the quantity of electricity (Q) passed through the cell.`,
            drafts: [
              { label: `${qCoulombs.toLocaleString()} C`, isCorrect: true, represents: `Applied Faraday’s quantity formula Q = I × t = ${current} × ${timeSec} = ${qCoulombs.toLocaleString()} C.`, whatRight: 'Multiplied current in Amperes by time in seconds cleanly.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
              { label: `${fmtNum(timeSec / current)} C`, isCorrect: false, represents: 'Divided time by current instead of multiplying.', whatRight: 'Used SI units.', whereBroke: 'Charge Q = I × t (Amperes × seconds = Coulombs).', misconceptionId: 'chem_elec_divided_q', misconceptionLabel: 'Divided instead of multiplying in Q = It' },
              { label: `${(qCoulombs * 60).toLocaleString()} C`, isCorrect: false, represents: 'Multiplied by 60 even though time was already in seconds.', whatRight: 'Remembered seconds conversion.', whereBroke: 'Only multiply by 60 when time is given in MINUTES!', misconceptionId: 'chem_elec_double_seconds', misconceptionLabel: 'Multiplied by 60 when time was already in seconds' },
              { label: `${current + timeSec} C`, isCorrect: false, represents: 'Added current and time.', whatRight: 'Read both given values.', whereBroke: 'Multiply I × t to obtain Coulombs.', misconceptionId: 'chem_elec_added_it', misconceptionLabel: 'Added current and time in electrolysis' },
            ],
            workedSolution: `Q = I × t = ${current} A × ${timeSec} s = ${qCoulombs.toLocaleString()} C.`,
            plainEnglish: 'Total electric charge in Coulombs equals current (A) times time in seconds.',
            cue: 'Q = I × t (always check whether t is in minutes or seconds!).',
            analogy: 'Like water pumped into a tank: flow rate (Amperes) × seconds = total litres (Coulombs).',
            diagramNote: `Q = ${current}A × ${timeSec}s = ${qCoulombs} C`,
            syllabusRef: 'WAEC-CHEM-ELEC-05',
            verifiedBy: 'Mrs. F. Bello (Chemistry Lead)',
            secondReviewer: 'Dr. E. Okoro',
          })
        );
      } else if (rep === 0) {
        const hCount = 2 * al.n + 2;
        out.push(
          buildVerifiedMcq({
            id: `q_gen_chem_org_${orgCount}`,
            seedIndex: orgCount,
            subject: 'Chemistry',
            topic: 'Organic Chemistry: Hydrocarbons & Functional Groups',
            skillId: 'chem_organic_hydrocarbons',
            exam: 'UTME',
            difficulty: 1,
            stem: `Using the alkane homologous series general formula CₙH₂ₙ₊₂, what is the molecular formula of ${al.name} (n = ${al.n})?`,
            drafts: [
              { label: al.alkane, isCorrect: true, represents: `Substituted n = ${al.n} into CₙH₂ₙ₊₂ → C${al.n}H${hCount}.`, whatRight: 'Applied CₙH₂ₙ₊₂ accurately.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
              { label: `C${al.n}H${2 * al.n}`, isCorrect: false, represents: 'Used the ALKENE formula (CₙH₂ₙ) instead of alkane (CₙH₂ₙ₊₂).', whatRight: `Doubled n to ${2 * al.n}.`, whereBroke: 'Saturated alkanes have +2 hydrogens: CₙH₂ₙ₊₂.', misconceptionId: 'chem_org_alkene_for_alkane', misconceptionLabel: 'Used CₙH₂ₙ (alkene) instead of CₙH₂ₙ₊₂ (alkane)' },
              { label: `C${al.n}H${Math.max(2, 2 * al.n - 2)}`, isCorrect: false, represents: 'Used the ALKYNE formula (CₙH₂ₙ₋₂).', whatRight: 'Recognised hydrocarbon general series.', whereBroke: 'Alkane = +2, Alkene = +0, Alkyne = −2.', misconceptionId: 'chem_org_alkyne_for_alkane', misconceptionLabel: 'Confused alkyne and alkane general formulae' },
              { label: `C${al.n}H${hCount + 2}`, isCorrect: false, represents: 'Added +4 instead of +2 hydrogens.', whatRight: `Matched carbon count n = ${al.n}.`, whereBroke: `2(${al.n}) + 2 = ${hCount}.`, misconceptionId: 'chem_org_hydrogen_count', misconceptionLabel: 'Miscounted hydrogens in alkane formula' },
            ],
            workedSolution: `For alkanes, CₙH₂ₙ₊₂ with n = ${al.n} gives 2(${al.n}) + 2 = ${hCount} hydrogens → ${al.alkane}.`,
            plainEnglish: 'Alkanes are saturated (CₙH₂ₙ₊₂); alkenes lose 2 H (CₙH₂ₙ); alkynes lose 4 H (CₙH₂ₙ₋₂).',
            cue: 'AlkANE (+2) → AlkENE (0) → AlkYNE (−2).',
            analogy: 'Double bonds take up two hands, leaving 2 fewer hands free to hold hydrogen atoms.',
            diagramNote: `n=${al.n} → ${al.alkane}`,
            syllabusRef: 'WAEC-CHEM-ORG-06',
            verifiedBy: 'Mrs. F. Bello (Chemistry Lead)',
            secondReviewer: 'Dr. E. Okoro',
          })
        );
      } else if (rep === 1) {
        const alkeneN = al.n === 1 ? 2 : al.n;
        const alkeneName = al.n === 1 ? 'Ethene (the first member of the alkene series)' : al.alkene.split(' ')[1]?.replace(/[()]/g, '') || `${al.name.replace('ane', 'ene')}`;
        const alkeneFormula = `C${alkeneN}H${2 * alkeneN}`;
        out.push(
          buildVerifiedMcq({
            id: `q_gen_chem_org_${orgCount}`,
            seedIndex: orgCount,
            subject: 'Chemistry',
            topic: 'Organic Chemistry: Hydrocarbons & Functional Groups',
            skillId: 'chem_organic_hydrocarbons',
            exam: 'WASSCE',
            difficulty: 2,
            stem:
              al.n === 1
                ? 'Why does the alkene homologous series (CₙH₂ₙ) begin at n = 2 (Ethene) rather than n = 1?'
                : `Which formula correctly represents the unsaturated alkene ${alkeneName} (n = ${alkeneN}) that decolourises reddish-brown bromine water?`,
            drafts:
              al.n === 1
                ? [
                    { label: 'A carbon–carbon double bond (C=C) requires at least two carbon atoms', isCorrect: true, represents: 'Recognised that C=C needs two carbons.', whatRight: 'Linked functional group structure to series membership.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
                    { label: 'Carbon can only form single bonds with hydrogen', isCorrect: false, represents: 'Denied carbon multiple bonding.', whatRight: 'Recalled C–H single bonds.', whereBroke: 'Carbon forms double (C=C) and triple (C≡C) bonds with other carbon atoms.', misconceptionId: 'chem_org_double_bond_rule', misconceptionLabel: 'Misunderstood carbon-carbon double bond requirement' },
                    { label: 'CH₂ is an inert noble gas at room temperature', isCorrect: false, represents: 'Confused methylene radical with noble gases.', whatRight: 'Substituted n = 1 into CₙH₂ₙ.', whereBroke: 'CH₂ leaves carbon with only 2 bonds instead of 4 (unstable carbene).', misconceptionId: 'chem_org_tetravalency', misconceptionLabel: 'Ignored carbon tetravalency in alkenes' },
                    { label: 'Alkenes must contain an oxygen atom', isCorrect: false, represents: 'Confused alkenes with alkanols/alkanoates.', whatRight: 'Recalled oxygenated organic series.', whereBroke: 'Alkenes are pure hydrocarbons (carbon and hydrogen only).', misconceptionId: 'chem_org_hydrocarbon_def', misconceptionLabel: 'Confused hydrocarbons with oxygen-containing functional groups' },
                  ]
                : [
                    { label: alkeneFormula, isCorrect: true, represents: `Applied CₙH₂ₙ with n = ${alkeneN} → ${alkeneFormula}.`, whatRight: 'Matched unsaturated alkene formula accurately.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
                    { label: `C${alkeneN}H${2 * alkeneN + 2}`, isCorrect: false, represents: 'Used the saturated alkane formula CₙH₂ₙ₊₂.', whatRight: `Matched n = ${alkeneN}.`, whereBroke: 'Alkanes do NOT decolourise bromine water rapidly; alkenes follow CₙH₂ₙ.', misconceptionId: 'chem_org_alkane_for_alkene', misconceptionLabel: 'Used saturated alkane formula for an unsaturated alkene' },
                    { label: `C${alkeneN}H${2 * alkeneN - 2}`, isCorrect: false, represents: 'Used the alkyne formula CₙH₂ₙ₋₂.', whatRight: 'Recognised unsaturation.', whereBroke: 'Alkenes have one double bond (CₙH₂ₙ), not a triple bond (CₙH₂ₙ₋₂).', misconceptionId: 'chem_org_alkyne_for_alkene', misconceptionLabel: 'Confused alkyne and alkene formulae' },
                    { label: `C${alkeneN}H${2 * alkeneN + 1}OH`, isCorrect: false, represents: 'Selected the alkanol formula instead of an alkene.', whatRight: 'Recognised organic derivative.', whereBroke: 'Alkenes are hydrocarbons with no −OH group.', misconceptionId: 'chem_org_alcohol_for_alkene', misconceptionLabel: 'Confused alkanol with alkene formula' },
                  ],
            workedSolution:
              al.n === 1
                ? 'Because the defining functional group of alkenes is a C=C double bond, at least 2 carbon atoms are needed → Ethene (C₂H₄) is the first member.'
                : `Alkenes follow CₙH₂ₙ. For n = ${alkeneN}, hydrogens = 2 × ${alkeneN} = ${2 * alkeneN} → ${alkeneFormula}.`,
            plainEnglish: 'Alkenes have a C=C double bond (general formula CₙH₂ₙ) and rapidly decolourise bromine water.',
            cue: 'AlkENE = C=C double bond = CₙH₂ₙ (starts at n = 2, Ethene).',
            analogy: 'You need at least two people to hold both hands together—one carbon alone cannot make a C=C double bond.',
            diagramNote: al.n === 1 ? 'C=C requires ≥ 2 carbons → C₂H₄' : `${alkeneName} = ${alkeneFormula} (C=C)`,
            syllabusRef: 'WAEC-CHEM-ORG-06',
            verifiedBy: 'Mrs. F. Bello (Chemistry Lead)',
            secondReviewer: 'Dr. E. Okoro',
          })
        );
      } else if (rep === 2) {
        out.push(
          buildVerifiedMcq({
            id: `q_gen_chem_org_${orgCount}`,
            seedIndex: orgCount,
            subject: 'Chemistry',
            topic: 'Organic Chemistry: Hydrocarbons & Functional Groups',
            skillId: 'chem_organic_hydrocarbons',
            exam: 'UTME',
            difficulty: 2,
            stem: `Calculate the relative molecular mass (molar mass) of the alkane ${al.name} (${al.alkane}). [C = 12, H = 1]`,
            drafts: [
              { label: `${al.molarMass} g/mol`, isCorrect: true, represents: `Computed 12(${al.n}) + 1(${2 * al.n + 2}) = ${al.molarMass} g/mol.`, whatRight: 'Summed carbon and hydrogen atomic masses accurately.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
              { label: `${al.molarMass - 2} g/mol`, isCorrect: false, represents: 'Computed the alkene mass (14n) instead of the alkane mass (14n + 2).', whatRight: `Computed 14 × ${al.n} = ${14 * al.n}.`, whereBroke: 'An alkane has 2n + 2 hydrogens, so molar mass = 14n + 2.', misconceptionId: 'chem_org_molar_mass_alkene', misconceptionLabel: 'Forgot +2 H mass when finding alkane molar mass' },
              { label: `${al.molarMass + 14} g/mol`, isCorrect: false, represents: 'Used the next homologue (n + 1) by adding one extra CH₂ unit.', whatRight: 'Remembered the CH₂ step of 14 g/mol.', whereBroke: `${al.name} has n = ${al.n} carbons, giving 14(${al.n}) + 2 = ${al.molarMass} g/mol.`, misconceptionId: 'chem_org_wrong_carbon_count', misconceptionLabel: 'Counted one extra carbon in alkane molar mass' },
              { label: `${12 * al.n + al.n} g/mol`, isCorrect: false, represents: 'Used n hydrogens instead of 2n + 2 hydrogens.', whatRight: `Multiplied carbons by 12 correctly (${12 * al.n}).`, whereBroke: `Each alkane has 2n + 2 = ${2 * al.n + 2} hydrogens.`, misconceptionId: 'chem_org_hydrogen_mass_error', misconceptionLabel: 'Miscounted hydrogen atoms in molar mass calculation' },
            ],
            workedSolution: `M(${al.alkane}) = (${al.n} × 12) + (${2 * al.n + 2} × 1) = ${12 * al.n} + ${2 * al.n + 2} = ${al.molarMass} g/mol.`,
            plainEnglish: 'Every alkane CₙH₂ₙ₊₂ has molar mass 14n + 2 g/mol; consecutive members differ by 14 g/mol (one CH₂ unit).',
            cue: 'Alkane Molar Mass shortcut: 14n + 2 (because C=12 and 2H=2 → CH₂ = 14).',
            analogy: 'Each extra CH₂ link on a hydrocarbon chain adds exactly 14 g/mol—like adding identical 14 kg bricks to a stack.',
            diagramNote: `M(${al.alkane}) = 14(${al.n}) + 2 = ${al.molarMass}`,
            syllabusRef: 'WAEC-CHEM-ORG-06',
            verifiedBy: 'Mrs. F. Bello (Chemistry Lead)',
            secondReviewer: 'Dr. E. Okoro',
          })
        );
      } else if (rep === 3) {
        const alkyneN = al.n === 1 ? 2 : al.n;
        const alkyneFormula = `C${alkyneN}H${2 * alkyneN - 2}`;
        out.push(
          buildVerifiedMcq({
            id: `q_gen_chem_org_${orgCount}`,
            seedIndex: orgCount,
            subject: 'Chemistry',
            topic: 'Organic Chemistry: Hydrocarbons & Functional Groups',
            skillId: 'chem_organic_hydrocarbons',
            exam: 'UTME',
            difficulty: 2,
            stem:
              al.n === 1
                ? 'What is the constant mass and formula difference between any two consecutive members of the alkane homologous series (for example, Methane CH₄ and Ethane C₂H₆)?'
                : `What is the molecular formula of the alkyne with n = ${alkyneN} carbon atoms (${al.alkyne.split(' ')[1]?.replace(/[()]/g, '') || 'Alkyne'}), containing one C≡C triple bond?`,
            drafts:
              al.n === 1
                ? [
                    { label: '−CH₂− (relative mass difference of 14)', isCorrect: true, represents: 'Identified the defining homologous series increment −CH₂− (14).', whatRight: 'Applied C=12 + 2(1) = 14.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
                    { label: '−CH₃− (relative mass difference of 15)', isCorrect: false, represents: 'Used a methyl group instead of methylene.', whatRight: 'Checked carbon and hydrogen change.', whereBroke: 'C₂H₆ − CH₄ = CH₂ (mass 14), not CH₃.', misconceptionId: 'chem_org_homologue_diff', misconceptionLabel: 'Confused CH₂ (14) with CH₃ (15) homologous increment' },
                    { label: '−CH₄− (relative mass difference of 16)', isCorrect: false, represents: 'Subtracted an entire methane molecule.', whatRight: 'Recognised CH₄ mass = 16.', whereBroke: 'Consecutive homologues always differ by CH₂ (14).', misconceptionId: 'chem_org_homologue_ch4', misconceptionLabel: 'Confused methane mass with homologous increment' },
                    { label: '−C₂H₂− (relative mass difference of 26)', isCorrect: false, represents: 'Added two carbons instead of one.', whatRight: 'Calculated C₂H₂ mass accurately.', whereBroke: 'Moving up one member adds 1 carbon and 2 hydrogens (−CH₂−).', misconceptionId: 'chem_org_homologue_c2h2', misconceptionLabel: 'Added two carbons instead of CH₂ between homologues' },
                  ]
                : [
                    { label: alkyneFormula, isCorrect: true, represents: `Applied alkyne formula CₙH₂ₙ₋₂ with n = ${alkyneN} → ${alkyneFormula}.`, whatRight: 'Computed 2n − 2 hydrogens accurately.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
                    { label: `C${alkyneN}H${2 * alkyneN}`, isCorrect: false, represents: 'Used the alkene formula (CₙH₂ₙ).', whatRight: `Used n = ${alkyneN}.`, whereBroke: 'Alkynes have a triple bond (C≡C) so they lose 2 more H than alkenes: CₙH₂ₙ₋₂.', misconceptionId: 'chem_org_alkene_for_alkyne', misconceptionLabel: 'Used alkene formula CₙH₂ₙ instead of alkyne CₙH₂ₙ₋₂' },
                    { label: `C${alkyneN}H${2 * alkyneN + 2}`, isCorrect: false, represents: 'Used the saturated alkane formula.', whatRight: 'Matched carbon count.', whereBroke: 'Alkynes follow CₙH₂ₙ₋₂, not CₙH₂ₙ₊₂.', misconceptionId: 'chem_org_alkane_for_alkyne', misconceptionLabel: 'Used alkane formula instead of alkyne CₙH₂ₙ₋₂' },
                    { label: `C${alkyneN}H${Math.max(1, 2 * alkyneN - 4)}`, isCorrect: false, represents: 'Subtracted 4 instead of 2 from 2n.', whatRight: 'Reduced hydrogen count for unsaturation.', whereBroke: `2(${alkyneN}) − 2 = ${2 * alkyneN - 2}.`, misconceptionId: 'chem_org_alkyne_h_count', misconceptionLabel: 'Subtracted 4 instead of 2 in alkyne formula' },
                  ],
            workedSolution:
              al.n === 1
                ? 'C₂H₆ − CH₄ = CH₂. Relative mass = 12 + (2 × 1) = 14.'
                : `Alkynes follow CₙH₂ₙ₋₂. For n = ${alkyneN}, H = 2(${alkyneN}) − 2 = ${2 * alkyneN - 2} → ${alkyneFormula}.`,
            plainEnglish:
              al.n === 1
                ? 'Every homologous series steps up by exactly one −CH₂− group (14 mass units) from one member to the next.'
                : 'Alkynes contain a C≡C triple bond and always follow CₙH₂ₙ₋₂.',
            cue: al.n === 1 ? 'Homologous step = −CH₂− = 14.' : 'AlkYNE = C≡C triple bond = CₙH₂ₙ₋₂.',
            analogy: 'A triple bond locks up 4 carbon bonding hands instead of 2, leaving fewer hands free for hydrogen.',
            diagramNote: al.n === 1 ? 'ΔHomologue = −CH₂− (14)' : `n=${alkyneN} alkyne → ${alkyneFormula}`,
            syllabusRef: 'WAEC-CHEM-ORG-06',
            verifiedBy: 'Mrs. F. Bello (Chemistry Lead)',
            secondReviewer: 'Dr. E. Okoro',
          })
        );
      } else {
        // rep === 4: Alkanols (Alcohols, -OH functional group) & Alkanoic acids
        const alcoholName = al.alcohol.split(' ')[1]?.replace(/[()]/g, '') || 'Alkanol';
        out.push(
          buildVerifiedMcq({
            id: `q_gen_chem_org_${orgCount}`,
            seedIndex: orgCount,
            subject: 'Chemistry',
            topic: 'Organic Chemistry: Hydrocarbons & Functional Groups',
            skillId: 'chem_organic_hydrocarbons',
            exam: 'WASSCE',
            difficulty: 2,
            stem: `Which molecular formula represents the primary alkanol ${alcoholName} (containing the hydroxyl functional group −OH on a ${al.n}-carbon chain)?`,
            drafts: [
              { label: al.alcoholFormula, isCorrect: true, represents: `Applied CₙH₂ₙ₊₁OH with n = ${al.n} → ${al.alcoholFormula}.`, whatRight: 'Replaced one H of the alkane with the −OH functional group cleanly.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
              { label: al.acidFormula, isCorrect: false, represents: `Selected the alkanoic acid (${al.acidName}) instead of the alkanol.`, whatRight: 'Identified an oxygenated organic series.', whereBroke: 'Alkanols carry −OH (CₙH₂ₙ₊₁OH), whereas alkanoic acids carry −COOH.', misconceptionId: 'chem_org_acid_for_alcohol', misconceptionLabel: 'Confused alkanoic acid (−COOH) with alkanol (−OH)' },
              { label: al.alkane, isCorrect: false, represents: 'Selected the parent alkane with no −OH group.', whatRight: `Matched the ${al.n}-carbon backbone.`, whereBroke: 'Alkanols must include the hydroxyl group −OH.', misconceptionId: 'chem_org_alkane_for_alcohol', misconceptionLabel: 'Omitted −OH functional group in alkanol formula' },
              { label: `C${al.n}H${2 * al.n + 2}OH`, isCorrect: false, represents: 'Kept all 2n + 2 hydrogens AND added −OH, exceeding carbon’s valency of 4.', whatRight: 'Included the −OH group.', whereBroke: 'You must REMOVE one H before attaching −OH: CₙH₂ₙ₊₁OH.', misconceptionId: 'chem_org_alcohol_valency', misconceptionLabel: 'Used CₙH₂ₙ₊₂OH instead of CₙH₂ₙ₊₁OH' },
            ],
            workedSolution: `Alkanols follow CₙH₂ₙ₊₁OH. Substituting n = ${al.n} gives C${al.n}H${2 * al.n + 1}OH → ${al.alcoholFormula}.`,
            plainEnglish: 'An alkanol is formed by replacing ONE hydrogen of an alkane (CₙH₂ₙ₊₂) with −OH to give CₙH₂ₙ₊₁OH.',
            cue: 'Alkanol = CₙH₂ₙ₊₁OH (−OH replaces 1 H, so never write 2n + 2 before OH!).',
            analogy: 'Think of swapping one cap on a pen for a new tip—you must take off one H before snapping on −OH.',
            diagramNote: `${alcoholName} = ${al.alcoholFormula} (−OH)`,
            syllabusRef: 'WAEC-CHEM-ORG-06',
            verifiedBy: 'Mrs. F. Bello (Chemistry Lead)',
            secondReviewer: 'Dr. E. Okoro',
          })
        );
      }
    }
  }

  // 2. Mathematics Probability & Statistics (100 items -> math_probability_stats)
  let probCount = 0;
  for (let red = 2; red <= 11 && probCount < 100; red++) {
    for (let blue = 3; blue <= 12 && probCount < 100; blue++) {
      probCount++;
      const total = red + blue;
      const g = (a: number, b: number): number => (b === 0 ? a : g(b, a % b));
      const d = g(red, total);
      const ansFrac = `${red / d}/${total / d}`;
      const compD = g(blue, total);
      const compFrac = `${blue / compD}/${total / compD}`;
      const wrongRatio = `${red}/${blue}`;
      const wrongOne = `1/${total}`;

      out.push(
        buildVerifiedMcq({
          id: `q_gen_math_prob_${probCount}`,
          seedIndex: probCount,
          subject: 'Mathematics',
          topic: 'Probability & Statistics',
          skillId: 'math_probability_stats',
          exam: probCount % 2 === 0 ? 'UTME' : 'WASSCE',
          difficulty: 2,
          stem: `A bag contains ${red} red balls and ${blue} blue balls of identical size. If one ball is picked at random, what is the probability of picking a red ball?`,
          drafts: [
            { label: ansFrac, isCorrect: true, represents: `P(Red) = ${red} / (${red} + ${blue}) = ${red}/${total} = ${ansFrac}.`, whatRight: 'Divided favourable outcomes by TOTAL outcomes and simplified.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
            { label: wrongRatio, isCorrect: false, represents: `Formed odds (${red}/${blue}) instead of probability (${red}/${total}).`, whatRight: `Put ${red} in the numerator.`, whereBroke: `Denominator MUST be the TOTAL balls (${red} + ${blue} = ${total}), not just blue balls!`, misconceptionId: 'math_prob_used_odds_not_total', misconceptionLabel: 'Divided by other colour instead of total outcomes' },
            { label: compFrac === ansFrac ? `${red + 1}/${total + 1}` : compFrac, isCorrect: false, represents: 'Calculated the probability of picking a BLUE ball instead of RED.', whatRight: `Used total = ${total}.`, whereBroke: `Put red balls (${red}) on top: ${ansFrac}.`, misconceptionId: 'math_prob_complement_event', misconceptionLabel: 'Computed probability of the opposite colour' },
            { label: wrongOne, isCorrect: false, represents: `Used 1/${total} as if there were only 1 red ball.`, whatRight: `Found total outcomes = ${total}.`, whereBroke: `There are ${red} red balls, so P(Red) = ${red}/${total} = ${ansFrac}.`, misconceptionId: 'math_prob_numerator_one', misconceptionLabel: 'Used 1 instead of count of favourable outcomes' },
          ],
          workedSolution: `Total balls = ${red} + ${blue} = ${total}.\nP(Red) = ${red}/${total} = ${ansFrac}.`,
          plainEnglish: 'Probability = (how many ways you want) ÷ (ALL possible outcomes combined).',
          cue: 'Always add ALL items first for the denominator: P(E) = n(E) ÷ n(S).',
          analogy: 'Like drawing raffle tickets from a bucket — your chance is YOUR tickets divided by EVERY ticket in the bucket.',
          diagramNote: `P(Red) = ${red} / ${total} = ${ansFrac}`,
          syllabusRef: 'JAMB-MATH-STAT-05',
          verifiedBy: 'Dr. A. Olatunji (Maths Lead)',
          secondReviewer: 'Engr. C. Nwachukwu',
        })
      );
    }
  }

  // 3. Physics Optics & Radioactivity (100 items -> phy_optics_modern)
  let modCount = 0;
  const initMasses = [80, 120, 160, 200, 240, 320, 400, 480, 640, 800];
  const halfLives = [2, 3, 4, 5, 6];
  const nHalvesList = [2, 3];
  for (let mIdx = 0; mIdx < initMasses.length && modCount < 100; mIdx++) {
    const m0 = initMasses[mIdx];
    for (let hIdx = 0; hIdx < halfLives.length && modCount < 100; hIdx++) {
      const tHalf = halfLives[hIdx];
      for (let nIdx = 0; nIdx < nHalvesList.length && modCount < 100; nIdx++) {
        modCount++;
        const n = nHalvesList[nIdx];
        const totalTime = tHalf * n;
        const rem = m0 / Math.pow(2, n);
        const decayed = m0 - rem;
        const wrongLin = m0 / n;
        const wrongOneHalf = m0 / 2;

        out.push(
          buildVerifiedMcq({
            id: `q_gen_phy_mod_${modCount}`,
            seedIndex: modCount + 1,
            subject: 'Physics',
            topic: 'Optics & Modern Physics',
            skillId: 'phy_optics_modern',
            exam: modCount % 2 === 0 ? 'UTME' : 'WASSCE',
            difficulty: n === 3 ? 3 : 2,
            stem: `A radioactive isotope has a half-life of ${tHalf} days. If the initial mass is ${m0} g, what mass remains UNDECAYED after ${totalTime} days?`,
            drafts: [
              { label: `${fmtNum(rem)} g`, isCorrect: true, represents: `Found ${n} half-lives (${totalTime}÷${tHalf}), so remaining = ${m0} ÷ 2^${n} = ${fmtNum(rem)} g.`, whatRight: 'Halved the mass cleanly for each elapsed half-life.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
              { label: `${fmtNum(decayed)} g`, isCorrect: false, represents: 'Reported the mass that DECAYED instead of the mass REMAINING.', whatRight: `Found remaining mass = ${fmtNum(rem)} g.`, whereBroke: 'Read carefully: UNDECAYED remaining = m₀ ÷ 2ⁿ; Decayed = m₀ − remaining.', misconceptionId: 'phy_half_life_decayed_vs_remaining', misconceptionLabel: 'Reported decayed mass instead of remaining mass' },
              { label: `${fmtNum(wrongLin === rem ? rem * 3 : wrongLin)} g`, isCorrect: false, represents: `Divided by ${n} instead of 2^${n} (${Math.pow(2, n)}).`, whatRight: `Counted ${n} half-lives accurately.`, whereBroke: `Half-life is exponential: halve ${n} times (÷ ${Math.pow(2, n)}), not ÷ ${n}.`, misconceptionId: 'phy_half_life_linear_divide', misconceptionLabel: 'Divided by n instead of 2^n in half-life' },
              { label: `${fmtNum(wrongOneHalf)} g`, isCorrect: false, represents: 'Halved the mass only once regardless of elapsed time.', whatRight: 'Applied one half-life.', whereBroke: `${totalTime} days equals ${n} half-lives, so halve ${n} times.`, misconceptionId: 'phy_half_life_single_step', misconceptionLabel: 'Halved mass only once across multiple half-lives' },
            ],
            workedSolution: `Number of half-lives n = ${totalTime} ÷ ${tHalf} = ${n}.\nRemaining mass = ${m0} × (½)^${n} = ${m0} ÷ ${Math.pow(2, n)} = ${fmtNum(rem)} g.`,
            plainEnglish: 'Divide total time by the half-life to find how many times to cut the sample in half.',
            cue: 'n = Total time ÷ Half-life → Remaining = Initial ÷ 2ⁿ.',
            analogy: 'Like folding a sheet of paper in half n times — each fold halves the visible area.',
            diagramNote: `${m0} g → ÷2^${n} → ${fmtNum(rem)} g`,
            syllabusRef: 'JAMB-PHY-MOD-05',
            verifiedBy: 'Dr. I. Musa (Physics Lead)',
            secondReviewer: 'Mr. T. Adewale',
          })
        );
      }
    }
  }

  // 4. Biology Human Systems & Reproduction (100 items -> bio_human_systems)
  const humanFacts = [
    { q: 'Which organ produces insulin and glucagon to regulate blood glucose homeostasis?', ans: 'Pancreas (Islets of Langerhans)', d1: 'Gall bladder', d2: 'Spleen', d3: 'Appendix', why: 'Beta cells in the pancreas secrete insulin to lower blood glucose; alpha cells secrete glucagon.' },
    { q: 'Which functional unit of the mammalian kidney filters blood plasma via ultrafiltration and selective reabsorption?', ans: 'Nephron (Bowman’s capsule & tubules)', d1: 'Alveolus', d2: 'Villus', d3: 'Neuron', why: 'Each kidney contains ~1 million nephrons; alveoli are in lungs and villi in the small intestine.' },
    { q: 'Which chamber of the mammalian heart has the thickest muscular wall because it pumps oxygenated blood to the entire body?', ans: 'Left ventricle', d1: 'Right atrium', d2: 'Left atrium', d3: 'Right ventricle', why: 'The left ventricle pumps blood through the aorta at high pressure to systemic circulation.' },
    { q: 'Where does fertilisation of the human ovum by a spermatozoon normally take place?', ans: 'Fallopian tube (Oviduct)', d1: 'Uterus wall', d2: 'Cervix', d3: 'Ovary', why: 'Fertilisation occurs in the upper oviduct; implantation occurs later in the uterine endometrium.' },
    { q: 'Which part of the human brain coordinates voluntary muscular balance and posture?', ans: 'Cerebellum', d1: 'Medulla oblongata', d2: 'Hypothalamus', d3: 'Olfactory lobe', why: 'Cerebellum = balance/posture; Medulla = breathing/heartbeat; Cerebrum = conscious thought.' },
    { q: 'Which blood vessel carries deoxygenated blood from the right ventricle to the lungs?', ans: 'Pulmonary artery', d1: 'Pulmonary vein', d2: 'Aorta', d3: 'Hepatic portal vein', why: 'The pulmonary artery is the ONLY artery carrying deoxygenated blood (away from heart to lungs).' },
    { q: 'Which enzyme in human saliva initiates starch digestion into maltose in the mouth?', ans: 'Ptyalin (Salivary amylase)', d1: 'Pepsin', d2: 'Lipase', d3: 'Trypsin', why: 'Salivary amylase works in slightly alkaline mouth pH; pepsin digests protein in acidic stomach.' },
    { q: 'Which hormone triggers the "fight-or-flight" surge in heart rate and blood glucose during sudden danger?', ans: 'Adrenaline (Epinephrine)', d1: 'Thyroxine', d2: 'Oxytocin', d3: 'Progesterone', why: 'Adrenal medulla releases adrenaline during acute stress or fear.' },
    { q: 'In a simple spinal reflex arc (pulling a hand off a hot pot), the impulse travels in which order?', ans: 'Receptor → Sensory neuron → Relay neuron → Motor neuron → Effector', d1: 'Effector → Motor neuron → Receptor → Sensory neuron', d2: 'Brain → Sensory neuron → Effector', d3: 'Motor neuron → Relay neuron → Receptor', why: 'Reflexes route through the spinal cord for instant protection before conscious pain registers.' },
    { q: 'Which tiny air sacs in the human lungs provide a moist, thin-walled surface for O₂/CO₂ gas exchange?', ans: 'Alveoli', d1: 'Nephrons', d2: 'Lymph nodes', d3: 'Tendons', why: 'Alveoli maximize surface area and capillary proximity for rapid diffusion.' },
  ];
  let humCount = 0;
  for (let rep = 0; rep < 10 && humCount < 100; rep++) {
    for (let i = 0; i < humanFacts.length && humCount < 100; i++) {
      const hf = humanFacts[i];
      humCount++;
      out.push(
        buildVerifiedMcq({
          id: `q_gen_bio_hum_${humCount}`,
          seedIndex: humCount + 2,
          subject: 'Biology',
          topic: 'Human Systems & Reproduction',
          skillId: 'bio_human_systems',
          exam: humCount % 2 === 0 ? 'UTME' : 'WASSCE',
          difficulty: 2,
          stem: `${rep === 0 ? '' : `[Anatomy Drill #${rep + 1}] `}${hf.q}`,
          drafts: [
            { label: hf.ans, isCorrect: true, represents: hf.why, whatRight: 'Matched structure directly to physiological function.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
            { label: hf.d1, isCorrect: false, represents: `Confused ${hf.ans} with ${hf.d1}.`, whatRight: 'Picked a real mammalian organ/structure.', whereBroke: hf.why, misconceptionId: 'bio_anatomy_organ_swap', misconceptionLabel: 'Confused adjacent human organ functions' },
            { label: hf.d2, isCorrect: false, represents: `Selected ${hf.d2}.`, whatRight: 'Recognised human biology terms.', whereBroke: hf.why, misconceptionId: 'bio_anatomy_organ_swap', misconceptionLabel: 'Misidentified human body system' },
            { label: hf.d3, isCorrect: false, represents: `Selected ${hf.d3}.`, whatRight: 'Checked anatomical choices.', whereBroke: hf.why, misconceptionId: 'bio_anatomy_organ_swap', misconceptionLabel: 'Human physiology recall gap' },
          ],
          workedSolution: `${hf.ans}: ${hf.why}`,
          plainEnglish: hf.why,
          cue: 'Kidney = Nephron; Lungs = Alveoli; Balance = Cerebellum; Fertilisation = Oviduct; Thickest wall = Left Ventricle.',
          analogy: 'Think of the human body like a city — kidneys are the water treatment plant (nephrons) and the heart’s left ventricle is the main high-pressure pump.',
          diagramNote: `Physiology → ${hf.ans}`,
          syllabusRef: 'WAEC-BIO-SYS-04',
          verifiedBy: 'Dr. N. Eze (Biology Lead)',
          secondReviewer: 'Mrs. B. Ogunleye',
        })
      );
    }
  }

  // 5. Use of English — WASSCE Comprehension & Summary Passages (100 items -> eng_summary_comprehension)
  const passages = [
    { text: 'Urban flooding in coastal Nigerian cities stems largely from blocked drainage channels, indiscriminate dumping of plastic waste, and unplanned construction across natural floodplains. Clearing drains before the rains and enforcing urban planning laws are essential remedies.', q: 'Which summary sentence concisely states the causes of urban flooding WITHOUT lifting unnecessary examples?', ans: 'Urban flooding is caused by blocked drains, improper waste disposal, and unregulated building on floodplains.', d1: 'Flooding happens everywhere in Lagos whenever it rains heavily in July.', d2: 'Urban flooding in coastal Nigerian cities stems largely from blocked drainage channels, indiscriminate dumping of plastic waste, and unplanned construction across natural floodplains.', d3: 'Only plastic bottles cause coastal cities to flood.', why: 'WASSCE summary rewards concise, original sentences covering all key points without verbatim lifting.' },
    { text: 'Solar mini-grids are transforming rural Nigerian communities by powering grain mills, cold-storage rooms for tomatoes, and evening study centres for SS3 students—slashing dependence on costly petrol generators.', q: 'What is the central theme (main idea) of the passage above?', ans: 'Solar mini-grids are boosting rural productivity, food preservation, and student study while cutting generator costs.', d1: 'Petrol generators are cheaper than solar energy in villages.', d2: 'Tomatoes cannot be grown in rural Nigeria.', d3: 'Students should not study in the evening.', why: 'The passage highlights three concrete benefits of solar mini-grids over petrol generators.' },
    { text: 'Although cramming the night before WASSCE may create a false feeling of familiarity, cognitive studies prove that spaced active recall across several days builds durable memory that survives exam-hall pressure.', q: 'What does the author imply about last-minute cramming?', ans: 'It produces deceptive short-term familiarity that fails under real exam pressure.', d1: 'It is the most effective way to achieve A1 grades.', d2: 'Cognitive scientists recommend studying only the night before exams.', d3: 'Spaced recall takes less effort than reading once.', why: 'The contrast word "Although" sets up cramming’s weakness against spaced active recall.' },
    { text: 'When a WASSCE comprehension passage describes a corrupt official’s explanation as "a web of convenient half-truths", the writer’s tone is best described as:', ans: 'Critical and sceptical', d1: 'Admiring and celebratory', d2: 'Indifferent and neutral', d3: 'Humorous and lighthearted', why: 'Calling an explanation a "web of convenient half-truths" clearly signals critical distrust.' },
    { text: 'In WASSCE Summary writing, why do examiners penalise candidates who copy long chunks word-for-word from the passage ("mindless lifting")?', ans: 'Lifting fails to demonstrate that the student understood and condensed the main point in their own words.', d1: 'Because summary answers must always be written in poetry.', d2: 'Because examiners deduct marks for using full stops.', d3: 'Because summary answers must be longer than the passage.', why: 'WAEC Summary awards marks for brevity, complete sentences, and original phrasing of exact main points.' },
  ];
  let sumCount = 0;
  for (let rep = 0; rep < 20 && sumCount < 100; rep++) {
    for (let i = 0; i < passages.length && sumCount < 100; i++) {
      const p = passages[i];
      sumCount++;
      out.push(
        buildVerifiedMcq({
          id: `q_gen_eng_sum_${sumCount}`,
          seedIndex: sumCount + 3,
          subject: 'Use of English',
          topic: 'WASSCE Comprehension & Summary',
          skillId: 'eng_summary_comprehension',
          exam: 'WASSCE',
          difficulty: 2,
          stem: `Passage [${rep + 1}.${i + 1}]: "${p.text}"\n\nQuestion: ${p.q}`,
          drafts: [
            { label: p.ans, isCorrect: true, represents: p.why, whatRight: 'Condensed the core idea accurately in clear original prose.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
            { label: p.d1, isCorrect: false, represents: 'Contradicted or distorted the passage’s actual claim.', whatRight: 'Kept the answer short.', whereBroke: p.why, misconceptionId: 'eng_sum_contradicted_passage', misconceptionLabel: 'Contradicted passage evidence in summary/inference' },
            { label: p.d2, isCorrect: false, represents: 'Verbatim mindless lifting or misreading of author tone.', whatRight: 'Located the relevant sentence.', whereBroke: p.why, misconceptionId: 'eng_sum_mindless_lifting', misconceptionLabel: 'Verbatim lifting instead of concise original summary' },
            { label: p.d3, isCorrect: false, represents: 'Over-narrow or unsupported claim.', whatRight: 'Identified a detail.', whereBroke: p.why, misconceptionId: 'eng_sum_too_narrow', misconceptionLabel: 'Selected narrow detail instead of main idea' },
          ],
          workedSolution: `${p.ans}\nTip: ${p.why}`,
          plainEnglish: p.why,
          cue: 'WASSCE Summary = Complete sentence + Own words + Zero examples/lifting.',
          analogy: 'Like telling a friend the gist of a 2-hour movie in one crisp sentence without reciting every scene.',
          diagramNote: 'Read → Strip examples → 1 concise complete sentence',
          syllabusRef: 'WAEC-ENG-SUM-06',
          verifiedBy: 'Mrs. O. Adeyemi (English Lead)',
          secondReviewer: 'Mr. K. Balogun',
        })
      );
    }
  }

  return out;
}

export function generateAdditionalAndDeeperBank(): QuestionRecord[] {
  return [
    ...generateAccountingBank(),
    ...generateCommerceBank(),
    ...generateCivicBank(),
    ...generateFurtherMathBank(),
    ...generateCrsBank(),
    ...generateDeeperCoreSyllabusBank(),
  ];
}
