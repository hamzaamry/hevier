// A small CSV reader (RFC 4180): quoted fields may hold commas, quotes ("") and line
// breaks; lines end in \n or \r\n. Written here because the csv-parse package needs
// Node's Buffer, which the phone's JavaScript engine (Hermes) does not have.
//
// Empty lines are skipped; rows keep however many fields they have. Throws when a quote
// is never closed.
export function parseCsvRecords(text: string): string[][] {
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const records: string[][] = [];
  let record: string[] = [];
  let field = '';
  let quoted = false; // the current field was opened with a quote, so it is not an empty line
  let inQuotes = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c !== '"') field += c;
      else if (src[i + 1] === '"') {
        field += '"';
        i++;
      } else inQuotes = false;
    } else if (c === '"' && field === '' && !quoted) {
      inQuotes = true;
      quoted = true;
    } else if (c === ',') {
      record.push(field);
      field = '';
      quoted = false;
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      if (record.length === 0 && field === '' && !quoted) continue; // an empty line
      record.push(field);
      records.push(record);
      record = [];
      field = '';
      quoted = false;
    } else field += c;
  }
  if (inQuotes) throw new Error('CSV has a quote that is never closed');
  if (record.length > 0 || field !== '' || quoted) {
    record.push(field);
    records.push(record);
  }
  return records;
}
