export function calculate(v) {
  const daily = v.hours * 60 - v.breaks - v.reserve;
  if (daily < 0) throw new Error('Daily breaks and buffer exceed available time.');
  const perActivity = v.duration + v.travel;
  if (perActivity <= 0) throw new Error('Activity or transfer duration must be positive.');
  const capacity = Math.floor(daily / perActivity) * v.days;
  const needed = v.activities * perActivity;
  const remaining = daily * v.days - needed;
  return { capacity, planned: v.activities, rows: [['Net daily minutes', daily], ['Total planned activity minutes', needed], ['Remaining total minutes', remaining], ['Whole activities that fit', capacity], ['Activities to reschedule', Math.max(0, v.activities - capacity)]] };
}
