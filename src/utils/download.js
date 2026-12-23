// A cell that starts with one of these runs as a formula in a spreadsheet
const FORMULA = /^[=+\-@\t\r]/;
const cell = value => {
  let text = value == null ? '' : String(value);
  if (typeof value === 'string' && FORMULA.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};
export const toCsv = (header, rows) => [header, ...rows].map(row => row.map(cell).join(',')).join('\r\n');

export function downloadFile(name, content, type) {
  // The byte order mark lets Excel read Hindi and Gujarati names
  const url = URL.createObjectURL(new Blob([type.startsWith('text/csv') ? '\uFEFF' : '', content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
