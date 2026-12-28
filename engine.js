/**
 * Groww Lakshya — Deterministic Goal Allocation Engine & Scenario Simulator
 * Follows PMx Round 1 PS assumptions:
 * - Savings: 3% p.a. | Debt MF: 7% p.a. | Equity MF: market-dependent (12% baseline, -15% stress test)
 */

window.LakshyaEngine = (function () {
  const RATES = {
    savings: 0.03,
    debt: 0.07,
    equity: 0.12
  };

  function formatINR(num) {
    const val = Math.round(Number(num) || 0);
    const sign = val < 0 ? '-' : '';
    const abs = Math.abs(val).toString();
    if (abs.length <= 3) return sign + '₹' + abs;
    const last3 = abs.slice(-3);
    const rest = abs.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    return sign + '₹' + rest + ',' + last3;
  }

  function formatCompactINR(num) {
    const n = Math.round(Number(num) || 0);
    if (n >= 100000) {
      return '₹' + (n / 100000).toFixed(1).replace(/\.0$/, '') + 'L';
    }
    if (n >= 1000) {
      return '₹' + Math.round(n / 1000) + 'k';
    }
    return '₹' + n;
  }

  function getDeadlineLabel(months) {
    const base = new Date(2026, 11, 1); // Dec 2026
    base.setMonth(base.getMonth() + Number(months || 24));
    const mNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return mNames[base.getMonth()] + ' ' + base.getFullYear();
  }

  /**
   * Monthly effective compounding projection (matches ₹1,22,678 benchmark at 7% p.a.)
   */
  function projectMonthlyCorpus(initialSavings, monthlySip, months, annualRate) {
    const r = Math.pow(1 + annualRate, 1 / 12) - 1;
    let val = Number(initialSavings) || 0;
    for (let m = 1; m <= months; m++) {
      val = val * (1 + r) + (Number(monthlySip) || 0);
    }
    return Math.round(val);
  }

  /**
   * Glide-path monthly projection with equity -> debt -> final 3m savings parking
   */
  function projectGlideSeries(initialSavings, monthlySip, months, equityWeightStart, debtRate = RATES.debt) {
    const series = [Math.round(initialSavings)];
    let val = Number(initialSavings) || 0;

    for (let m = 1; m <= months; m++) {
      const rem = months - m + 1;
      let eqW = 0;
      let savW = 0;
      if (rem <= 3) {
        // Final 3 months auto-parked in high-liquidity savings to protect payout
        eqW = 0;
        savW = 1;
      } else if (equityWeightStart > 0) {
        const glideFrac = Math.max(0, (rem - 3) / Math.max(1, months - 3));
        eqW = Math.round(equityWeightStart * glideFrac * 100) / 100;
        savW = 0;
      }
      const debtW = Math.max(0, 1 - eqW - savW);
      const blendedAnnual = eqW * RATES.equity + debtW * debtRate + savW * RATES.savings;
      const r = Math.pow(1 + blendedAnnual, 1 / 12) - 1;
      val = val * (1 + r) + (Number(monthlySip) || 0);
      series.push(Math.round(val));
    }

    return {
      finalValue: series[series.length - 1],
      series
    };
  }

  /**
   * Computes full goal plan diagnosis, levers, and Plan A vs Plan B
   */
  function evaluateGoalPlan(inputs) {
    const todayPrice = Math.max(5000, Number(inputs.todayPrice) || 120000);
    const saved = Math.max(0, Number(inputs.savedAmount) || 0);
    const monthlySip = Math.max(0, Number(inputs.monthlySip) || 0);
    const months = Math.max(6, Math.min(36, Number(inputs.totalMonths) || 24));
    const inflationPct = Math.max(0, Number(inputs.inflationPct) ?? 5);
    const hasEmergencyFund = Boolean(inputs.hasEmergencyFund);
    const flexibleDeadline = Boolean(inputs.flexibleDeadline);

    const futureTarget = Math.round(todayPrice * Math.pow(1 + inflationPct / 100, months / 12));
    const debtBenchmark = projectMonthlyCorpus(saved, monthlySip, months, RATES.debt);
    const gap = Math.max(0, futureTarget - debtBenchmark);

    // Trajectory arrays for chart
    const debtSeries = [Math.round(saved)];
    const targetSeries = [Math.round(todayPrice)];
    const rDebtM = Math.pow(1 + RATES.debt, 1 / 12) - 1;
    const rInflM = Math.pow(1 + inflationPct / 100, 1 / 12) - 1;
    let curVal = saved;
    let curTarget = todayPrice;
    for (let m = 1; m <= months; m++) {
      curVal = curVal * (1 + rDebtM) + monthlySip;
      curTarget = curTarget * (1 + rInflM);
      debtSeries.push(Math.round(curVal));
      targetSeries.push(Math.round(curTarget));
    }

    // Lever 1: Save more monthly (step-up in ₹50 increments with ~1% safety cushion so Plan A stays resilient)
    const minSafeTarget = Math.round(futureTarget * 1.01);
    let recStepUp = 0;
    while (projectMonthlyCorpus(saved, monthlySip + recStepUp, months, RATES.debt) < minSafeTarget && recStepUp < 50000) {
      recStepUp += 50;
    }
    const planASip = monthlySip + recStepUp;
    const planACorpus = projectMonthlyCorpus(saved, planASip, months, RATES.debt);
    const planACushion = planACorpus - futureTarget;

    // Lever 2: One-time lump sum top-up (rounded to nearest ₹500)
    let lumpSum = 0;
    while (projectMonthlyCorpus(saved + lumpSum, monthlySip, months, RATES.debt) < futureTarget && lumpSum < 500000) {
      lumpSum += 500;
    }
    const lumpCorpus = projectMonthlyCorpus(saved + lumpSum, monthlySip, months, RATES.debt);

    // Lever 3: Extend deadline (months)
    let extraMonths = 0;
    let extCorpus = debtBenchmark;
    let extTarget = futureTarget;
    while (extCorpus < extTarget && extraMonths < 24) {
      extraMonths += 1;
      extCorpus = projectMonthlyCorpus(saved, monthlySip, months + extraMonths, RATES.debt);
      extTarget = Math.round(todayPrice * Math.pow(1 + inflationPct / 100, (months + extraMonths) / 12));
    }

    // Lever 4: Adjust purchase budget
    const budgetReduction = gap > 0 ? Math.ceil(gap / 100) * 100 : 0;
    const adjustedBudget = Math.max(0, futureTarget - budgetReduction);

    // Plan B: Risk-based alternative (only qualified if emergency fund & >= 18 months)
    const equityQualified = hasEmergencyFund && months >= 18;
    const eqStart = months >= 24 ? 0.20 : 0.15;
    let planBSip = monthlySip;
    if (gap > 0) {
      // Find minimum SIP with equity glide path
      let testSip = monthlySip;
      while (projectGlideSeries(saved, testSip, months, eqStart).finalValue < futureTarget && testSip < 50000) {
        testSip += 50;
      }
      planBSip = Math.min(planASip, testSip);
    }
    const planBGlide = projectGlideSeries(saved, planBSip, months, eqStart);
    const planBCorpus = planBGlide.finalValue;
    // -15% stress test on the equity slice near month 18 (approx 20% of mid-corpus exposed before glide down)
    const midCorpus = planBGlide.series[Math.min(months - 1, Math.round(months * 0.75))];
    const stressImpact = Math.round(midCorpus * eqStart * 0.15);
    const planBStress = planBCorpus - stressImpact;
    const planBStressShortfall = Math.max(0, futureTarget - planBStress);

    return {
      todayPrice,
      saved,
      monthlySip,
      months,
      inflationPct,
      hasEmergencyFund,
      flexibleDeadline,
      deadlineLabel: getDeadlineLabel(months),
      futureTarget,
      debtBenchmark,
      gap,
      debtSeries,
      targetSeries,
      levers: {
        stepUp: recStepUp,
        planASip,
        planACorpus,
        planACushion,
        lumpSum,
        lumpCorpus,
        extraMonths,
        extMonthsTotal: months + extraMonths,
        extCorpus,
        extTarget,
        budgetReduction,
        adjustedBudget
      },
      planA: {
        name: 'Lower-risk plan',
        sip: planASip,
        corpus: planACorpus,
        cushion: planACushion,
        equityPct: 0,
        debtMonths: Math.max(3, months - 3),
        savingsMonths: 3
      },
      planB: {
        name: 'Risk-based alternative',
        qualified: equityQualified,
        disqualifyReason: !hasEmergencyFund
          ? 'Emergency fund not set aside. Lakshya keeps 0% equity until 3 months of expenses are protected.'
          : months < 18
            ? 'Time horizon under 18 months. Short horizons should avoid equity drawdowns.'
            : '',
        sip: planBSip,
        sipSaving: Math.max(0, planASip - planBSip),
        corpus: planBCorpus,
        equityStartPct: Math.round(eqStart * 100),
        stressTestCorpus: planBStress,
        stressImpact,
        stressShortfall: planBStressShortfall
      }
    };
  }

  /**
   * 5 PS Scenarios ("Moments That Matter")
   */
  function evaluateScenario(goal, scenarioKey, incomeSubMode = 'raise', simPlanMode = 'B') {
    const baseSip = Math.max(3400, goal.monthlySip || 3400);
    const target = goal.targetAmount || 132300;

    if (scenarioKey === 'dip') {
      if (simPlanMode === 'A') {
        return {
          key: 'dip',
          pillLabel: 'Market Dip -15%',
          alertTitle: 'Equity fell 15% — Your Plan A is 100% protected!',
          alertBody:
            'Because your Lower-risk Plan A holds 0% equity (100% Short-Term Debt & Savings), a 15% stock market drop causes ₹0 loss to your bike fund.',
          tone: 'mint',
          prevProjection: 134210,
          revisedProjection: 134210,
          gap: 0,
          gapLabel: 'Portfolio impact',
          gapValueText: '₹0 (Protected)',
          timeRemaining: `${goal.monthsLeft || 18} months`,
          suggested: {
            title: 'Suggested: Hold steady — Do nothing',
            badge: '0% equity exposure',
            desc: 'Keep your ₹3,450/month Debt SIP unchanged. No panic action or extra savings needed.',
            currentSip: baseSip,
            proposedSip: baseSip,
            proposedEst: 134210,
            whatChanged: 'No change needed — your ₹3,450/mo Debt SIP continues unaffected.',
            whySuggests:
              'Short-term goals kept out of equity are insulated from stock market drawdowns.',
            benefitTradeoff:
              'Zero stress and ₹1,910 safety cushion remains fully intact.',
            ifDoNothing:
              'Doing nothing is the ideal choice — your target stays on track for Dec 2028.'
          },
          alternative: {
            title: 'Compare: Switch to Plan B (20% Equity)',
            desc: 'See how a 20% equity allocation behaves under the same -15% market dip.',
            currentSip: baseSip,
            proposedSip: 3400,
            proposedEst: 130140,
            switchSimModeTo: 'B',
            whatChanged: 'Previewing 20% equity stress test instead of changing your active plan.',
            whySuggests: 'Helps you compare Plan A safety against Plan B market sensitivity.',
            benefitTradeoff: 'Educational comparison only.',
            ifDoNothing: 'Your Plan A remains 0% equity.'
          }
        };
      }
      return {
        key: 'dip',
        pillLabel: 'Market Dip -15%',
        alertTitle: 'Equity markets fell 15%.',
        alertBody:
          'Because a risk-based Bike plan holds 20% equity (₹14,400 of ₹72,000), 80% of your money in debt was untouched. Actual portfolio impact is –₹2,160.',
        tone: 'amber',
        prevProjection: 134620,
        revisedProjection: 130140,
        gap: 2160,
        timeRemaining: '14 months',
        suggested: {
          title: 'Suggested: +₹150/month',
          badge: 'Closes ₹2,160 gap',
          desc: 'Raises monthly SIP from ₹3,400 to ₹3,550 for the next 14 months. No extra risk added.',
          currentSip: 3400,
          proposedSip: 3550,
          proposedEst: 132450,
          whatChanged: 'Monthly SIP increases by ₹150 (from ₹3,400 to ₹3,550) for the remaining 14 months.',
          whySuggests:
            'The 15% equity dip reduced your projected corpus by ₹2,160. A small savings step-up recovers the shortfall without adding risk.',
          benefitTradeoff:
            'Restores your ₹1,32,300 bike target by Dec 2028. Trade-off: ₹150 less monthly discretionary spend.',
          ifDoNothing:
            'Your ₹3,400 SIP continues as is, with an estimated ₹2,160 gap at month 24 unless markets rebound.'
        },
        alternative: {
          title: 'Alternative: Extend deadline by 1 month',
          desc: 'Keep your ₹3,400/month SIP unchanged and buy the bike in Jan 2029 instead of Dec 2028.',
          currentSip: 3400,
          proposedSip: 3400,
          proposedEst: 133540,
          extendMonths: 1,
          whatChanged: 'Goal deadline moves by +1 month (Dec 2028 → Jan 2029); monthly SIP remains ₹3,400.',
          whySuggests: 'One extra monthly SIP + debt compounding recovers the ₹2,160 dip without straining monthly cashflow.',
          benefitTradeoff: 'Zero increase in monthly SIP. Trade-off: bike purchase shifts by 4 weeks.',
          ifDoNothing: 'Your ₹3,400 SIP continues for 24m with a ₹2,160 projected shortfall at Dec 2028.'
        }
      };
    }

    if (scenarioKey === 'rally') {
      return {
        key: 'rally',
        pillLabel: 'Market Rally +25%',
        alertTitle: 'Equity markets rallied +25% at Month 12!',
        alertBody:
          'Your equity sleeve gained ₹5,400 ahead of schedule, lifting projected corpus to ₹1,40,020 (+₹7,720 above target). Finfluencers say "stay invested for upside", but protecting your Dec 2028 bike date matters most.',
        tone: 'mint',
        prevProjection: 134620,
        revisedProjection: 140020,
        gap: 0,
        gapLabel: 'Surplus cushion',
        gapValueText: '+₹7,720',
        timeRemaining: '12 months',
        suggested: {
          title: 'Suggested: Lock gains (Move equity 20% → 0%)',
          badge: 'Eliminates crash risk',
          desc: 'Shifts equity profits into Short-Term Debt / Liquid funds and lowers monthly SIP by ₹300/mo.',
          currentSip: 3400,
          proposedSip: 3100,
          proposedEst: 133800,
          lockEquity: true,
          whatChanged: 'Equity allocation shifts from 20% → 0% (locked in Debt/Liquid) and monthly SIP drops ₹300 to ₹3,100.',
          whySuggests:
            'Your target is already secured with a buffer. Locking gains now ensures a late market drop cannot derail your purchase.',
          benefitTradeoff:
            'High certainty of hitting ₹1,32,300 on time + frees ₹300/mo. Trade-off: caps further upside if markets keep rising.',
          ifDoNothing:
            'You stay 20% exposed to equity volatility; a sudden correction before Month 24 could erase today’s ₹7,720 cushion.'
        },
        alternative: {
          title: 'Alternative: Keep SIP ₹3,400 & finish 2 months early',
          desc: 'De-risk equity to 0% and bring your bike purchase forward to Oct 2028.',
          currentSip: 3400,
          proposedSip: 3400,
          proposedEst: 135100,
          extendMonths: -2,
          whatChanged: 'Equity locks into Debt/Savings and target completion advances by 2 months to Oct 2028.',
          whySuggests: 'Combines rally gains with steady ₹3,400 contributions to reach your bike goal faster.',
          benefitTradeoff: 'Buy your bike 2 months earlier with zero market risk.',
          ifDoNothing: 'Target remains Dec 2028 while carrying unnecessary market risk.'
        }
      };
    }

    if (scenarioKey === 'inflation') {
      return {
        key: 'inflation',
        pillLabel: 'Inflation 10%',
        alertTitle: 'Bike prices rose 10% in Year 1 (vs 5% assumed).',
        alertBody:
          'Ex-showroom price revisions pushed your expected Month 24 bike cost from ₹1,32,300 to ₹1,38,600 (+₹6,300). Lakshya detected this early so you have 12 months to adjust calmly.',
        tone: 'amber',
        prevProjection: 132300,
        revisedProjection: 138600,
        prevLabel: 'Original target',
        revLabel: 'Revised bike cost',
        gap: 4325,
        timeRemaining: '12 months',
        suggested: {
          title: 'Suggested: +₹350/month inflation step-up',
          badge: 'Closes ₹4,325 gap',
          desc: 'Adjusts SIP from ₹3,450 to ₹3,800 for the final 12 months using Debt funds — zero equity risk added.',
          currentSip: 3450,
          proposedSip: 3800,
          proposedEst: 138780,
          newTarget: 138600,
          whatChanged: 'Goal target updates to ₹1,38,600 and monthly SIP steps up by ₹350 (₹3,450 → ₹3,800) for 12 months.',
          whySuggests:
            'A ₹350/mo top-up offsets the 10% Year-1 price hike smoothly without taking speculative equity risk in the final year.',
          benefitTradeoff:
            'Buys the exact same bike model on time. Trade-off: ₹350/mo extra savings commitment.',
          ifDoNothing:
            'You stay at ₹1,34,275 projected corpus and will need ₹4,325 extra cash at the dealership.'
        },
        alternative: {
          title: 'Alternative: Extend deadline by 2 months',
          desc: 'Keep SIP at ₹3,450/mo and cover the higher price by purchasing in Feb 2029.',
          currentSip: 3450,
          proposedSip: 3450,
          proposedEst: 141200,
          extendMonths: 2,
          whatChanged: 'Monthly SIP stays ₹3,450; deadline shifts +2 months to Feb 2029.',
          whySuggests: 'Two extra contributions bridge the inflation gap without stretching monthly salary.',
          benefitTradeoff: 'No change to monthly budget. Trade-off: 2-month wait for delivery.',
          ifDoNothing: 'Projected ₹4,325 cash shortfall at Month 24.'
        }
      };
    }

    if (scenarioKey === 'repocut') {
      return {
        key: 'repocut',
        pillLabel: 'RBI Cut -0.5%',
        alertTitle: 'RBI cut the repo rate by 0.50% at Month 6.',
        alertBody:
          'Short-term debt fund yields eased from 7.0% to 6.5% p.a. Over your remaining 18 months, the impact on your bike corpus is only –₹765 (₹1,34,275 → ₹1,33,510), still above your ₹1,32,300 target.',
        tone: 'mint',
        prevProjection: 134275,
        revisedProjection: 133510,
        gap: 0,
        gapLabel: 'Safety cushion left',
        gapValueText: '+₹1,210',
        timeRemaining: '18 months',
        suggested: {
          title: 'Suggested: Hold steady — Do nothing',
          badge: 'Buffer intact',
          desc: 'Your existing ₹1,975 safety cushion absorbs the –₹765 rate impact completely. No SIP hike or risk change required.',
          currentSip: 3450,
          proposedSip: 3450,
          proposedEst: 133510,
          whatChanged: 'No money moves and SIP stays at ₹3,450/mo. Lakshya continues tracking monthly inflation.',
          whySuggests:
            'Chasing higher yield after a small 0.5% RBI cut often pushes investors into risky credit or equity. Doing nothing keeps your goal safe.',
          benefitTradeoff:
            'Zero extra cost, zero exit load, and ₹1,210 cushion still intact above ₹1,32,300.',
          ifDoNothing:
            'Doing nothing IS the recommended action — your Dec 2028 target stays fully funded.'
        },
        alternative: {
          title: 'Optional: Add ₹50/mo buffer booster',
          desc: 'Restore the full ₹1,975 cushion by rounding SIP up to ₹3,500/mo.',
          currentSip: 3450,
          proposedSip: 3500,
          proposedEst: 134450,
          whatChanged: 'Optional ₹50/mo top-up (₹3,450 → ₹3,500) to rebuild full original margin.',
          whySuggests: 'Restores the exact ₹2,150 margin if you prefer maximum cushion against future inflation.',
          benefitTradeoff: 'Minimal ₹50/mo extra outlay for stronger safety buffer.',
          ifDoNothing: 'Still comfortably on track with ₹1,210 surplus.'
        }
      };
    }

    // Scenario 5: Income change (+20% raise or 2-month job pause)
    if (incomeSubMode === 'pause') {
      return {
        key: 'income',
        incomeSubMode: 'pause',
        pillLabel: 'Income Change',
        alertTitle: '2-month job break at Month 12 — Pause SIP safely.',
        alertBody:
          'Missing 2 SIPs (₹6,900) would temporarily drop your projection to ₹1,26,950. Do NOT withdraw existing savings — Lakshya lets you pause SIPs with zero penalty.',
        tone: 'amber',
        prevProjection: 134275,
        revisedProjection: 126950,
        gap: 5350,
        timeRemaining: '12 months',
        suggested: {
          title: 'Suggested: Pause 2 months + Extend 2 months',
          badge: 'Zero stress on cash',
          desc: 'Pause ₹3,450 SIP for 2 months during transition, then resume at ₹3,450/mo until Feb 2029.',
          currentSip: 3450,
          proposedSip: 3450,
          proposedEst: 134900,
          extendMonths: 2,
          whatChanged: 'AutoPay pauses for 2 billing cycles (₹0 debit) and goal date extends by 2 months to Feb 2029.',
          whySuggests:
            'Protecting your monthly living liquidity comes first. Pausing beats panic-redeeming existing mutual fund units.',
          benefitTradeoff:
            'Zero debit during job break and no SIP step-up needed later. Trade-off: bike date moves 2 months.',
          ifDoNothing:
            'Failed AutoPay mandates can trigger bank bounce charges and leave a ₹5,350 gap.'
        },
        alternative: {
          title: 'Alternative: Pause 2m + Step-up ₹550/mo after',
          desc: 'Keep Dec 2028 target by increasing SIP to ₹4,000/mo once new salary starts.',
          currentSip: 3450,
          proposedSip: 4000,
          proposedEst: 133100,
          whatChanged: 'Pause 2 months now, then step up SIP from ₹3,450 to ₹4,000/mo for the final 10 months.',
          whySuggests: 'Catches up the missed ₹6,900 contributions inside the original 24-month window.',
          benefitTradeoff: 'Keeps Dec 2028 bike purchase date intact.',
          ifDoNothing: 'AutoPay failure risk during transition months.'
        }
      };
    }

    return {
      key: 'income',
      incomeSubMode: 'raise',
      pillLabel: 'Income Change',
      alertTitle: 'Congrats on your +20% salary raise (₹42,000/mo)!',
      alertBody:
        'Your monthly surplus grew by ₹7,000/mo. Allocating just ₹1,200/mo of the raise to your Bike goal lets you reach ₹1,32,300 3 months early and lock out all market risk.',
      tone: 'mint',
      prevProjection: 134275,
      revisedProjection: 148400,
      prevLabel: 'Current projection',
      revLabel: 'With +₹1,200/mo raise',
      gap: 0,
      gapLabel: 'Time saved',
      gapValueText: '3 months early',
      timeRemaining: '12 months',
      suggested: {
        title: 'Suggested: +₹1,200/mo boost → Buy Sep 2028',
        badge: '3 months early',
        desc: 'Raises SIP from ₹3,450 to ₹4,650/mo (still only 11% of new salary) and achieves goal early.',
        currentSip: 3450,
        proposedSip: 4650,
        proposedEst: 133650,
        extendMonths: -3,
        whatChanged: 'Monthly SIP increases by ₹1,200 (₹3,450 → ₹4,650) and goal date advances to Sep 2028.',
        whySuggests:
          'Channeling 17% of your raise closes the remaining target faster while shrinking exposure to inflation.',
        benefitTradeoff:
          'Get your bike 3 months sooner and eliminate 3 months of inflation risk. Trade-off: ₹1,200/mo of raise committed.',
        ifDoNothing:
          'Your plan continues normally and reaches target in Dec 2028.'
      },
      alternative: {
        title: 'Alternative: Keep ₹3,450 & de-risk equity to 0%',
        desc: 'Use extra salary elsewhere while keeping bike goal 100% debt/savings.',
        currentSip: 3450,
        proposedSip: 3450,
        proposedEst: 134275,
        lockEquity: true,
        whatChanged: 'Keeps ₹3,450/mo SIP unchanged and shifts any equity portion to 100% Debt/Savings.',
        whySuggests: 'Locks predictability while letting you deploy your raise to a new goal.',
        benefitTradeoff: 'Zero budget impact; high predictability.',
        ifDoNothing: 'Plan continues as scheduled for Dec 2028.'
      }
    };
  }

  /**
   * Parses natural language English / Hinglish / Hindi goal inputs
   */
  function parseGoalText(text) {
    const raw = (text || '').trim();
    const lower = raw.toLowerCase();

    let category = 'bike';
    let title = 'Bike purchase';
    let defaultPrice = 120000;

    if (/laptop|macbook|computer|pc|लैपटॉप/.test(lower)) {
      category = 'laptop';
      title = 'Laptop upgrade';
      defaultPrice = 80000;
    } else if (/camera|dslr|sony|canon|कैमरा/.test(lower)) {
      category = 'other';
      title = 'Camera for side gig';
      defaultPrice = 80000;
    } else if (/car|gaadi|swift|कार/.test(lower)) {
      category = 'car';
      title = 'First car downpayment';
      defaultPrice = 250000;
    } else if (/trip|travel|goa|ladakh|europe|bali|यात्रा|घूमना/.test(lower)) {
      category = 'travel';
      title = 'Travel goal';
      defaultPrice = 65000;
    } else if (/course|cert|mba|degree|study|पढ़ाई|कोर्स/.test(lower)) {
      category = 'education';
      title = 'Certification course';
      defaultPrice = 48000;
    } else if (/wedding|shaadi|शादी/.test(lower)) {
      category = 'other';
      title = "Sibling's wedding fund";
      defaultPrice = 150000;
    } else if (/bike|scooty|enfield|pulsar|बाइक/.test(lower)) {
      category = 'bike';
      title = 'Bike purchase';
      defaultPrice = 120000;
    } else if (raw.length > 3) {
      category = 'other';
      title = raw.slice(0, 26);
      defaultPrice = 100000;
    }

    // Extract timeline (months / years / saal / mahine / महीने)
    let months = 24;
    const yrMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:yr|yrs|year|years|saal|साल)/);
    const moMatch = lower.match(/(\d+)\s*(?:mo|mos|month|months|mahine|महीने)/);
    if (yrMatch) {
      months = Math.round(parseFloat(yrMatch[1]) * 12);
    } else if (moMatch) {
      months = parseInt(moMatch[1], 10);
    } else if (/two years|do saal|2 yrs/.test(lower)) {
      months = 24;
    } else if (/one year|ek saal|1 yr/.test(lower)) {
      months = 12;
    } else if (/three years|teen saal|3 yrs/.test(lower)) {
      months = 36;
    }
    months = Math.max(6, Math.min(36, months));

    // Extract price if mentioned (e.g. 80k, 1.2 lakh, 60000)
    let price = defaultPrice;
    const lakhMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lac|l\b)/);
    const kMatch = lower.match(/(\d+(?:\.\d+)?)\s*k\b/);
    const numMatch = lower.match(/(?:₹|rs\.?\s*)?(\d{4,6})/);
    if (lakhMatch) {
      price = Math.round(parseFloat(lakhMatch[1]) * 100000);
    } else if (kMatch) {
      price = Math.round(parseFloat(kMatch[1]) * 1000);
    } else if (numMatch) {
      price = parseInt(numMatch[1], 10);
    }

    return { category, title, months, price };
  }

  return {
    RATES,
    formatINR,
    formatCompactINR,
    getDeadlineLabel,
    projectMonthlyCorpus,
    projectGlideSeries,
    evaluateGoalPlan,
    evaluateScenario,
    parseGoalText
  };
})();
