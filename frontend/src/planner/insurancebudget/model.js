export function calculate(v) {
  const a = v.premiumA + v.claims * Math.min(v.amount, v.excessA);
  const b = v.premiumB + v.claims * Math.min(v.amount, v.excessB);
  return { gap: a - b, rows: [['Plan A premium only', v.premiumA], ['Plan B premium only', v.premiumB], ['Plan A scenario cost', a], ['Plan B scenario cost', b], ['Scenario cost difference', Math.abs(a - b)]] };
}
