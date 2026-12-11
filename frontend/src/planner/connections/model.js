export function calculate(v) {
  const usable = v.layover - v.arrivalDelay - v.boarding;
  const required = v.transfer + v.checks;
  const margin = usable - required;
  return { margin, buffer: v.buffer, rows: [['Usable connection time (min)', usable], ['Required transfer time (min)', required], ['Remaining time (min)', margin], ['Extra time needed for buffer (min)', Math.max(0, v.buffer - margin)]] };
}
