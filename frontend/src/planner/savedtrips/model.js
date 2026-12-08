export const fields = [{"key": "title", "label": "Trip name", "type": "text", "required": true}, {"key": "destination", "label": "Destination", "type": "text", "required": true}, {"key": "date", "label": "Preferred departure (optional)", "type": "date", "required": false}, {"key": "amount", "label": "Estimated cost in USD", "type": "number", "required": true}];
export const statuses = ["Considering", "Shortlisted", "Archived"];
export function validate(values) {
  for (const field of fields) {
    const value = String(values[field.key] ?? '').trim();
    if (field.required && !value) return `${field.label} is required.`;
    if (value && field.type === 'number' && (!Number.isFinite(Number(value)) || Number(value) < 0)) return 'Enter a valid non-negative cost.';
    if (value.length > 2000) return 'Please shorten your entry.';
  }
  return '';
}
export function visibleItems(items, query, status) {
  const term = query.trim().toLowerCase();
  return items.filter(item => (!status || item.status === status) && fields.some(field => String(item[field.key] ?? '').toLowerCase().includes(term)));
}
export function counts(items) {
  return statuses.map(status => ({status, count: items.filter(item => item.status === status).length}));
}
