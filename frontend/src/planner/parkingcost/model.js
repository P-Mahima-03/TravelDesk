export function calculate(v) {
  const uncapped = v.hours * v.hourly;
  const perVisit = v.cap > 0 ? Math.min(uncapped, v.cap) : uncapped;
  const hourlyTotal = perVisit * v.visits;
  const fixedTotal = (v.fixed + v.access) * v.visits;
  return { gap: hourlyTotal - fixedTotal, rows: [['Uncapped hourly charge', uncapped], ['Capped charge per visit', perVisit], ['Hourly option total', hourlyTotal], ['Fixed option total', fixedTotal], ['Potential savings', Math.abs(hourlyTotal - fixedTotal)]] };
}
