import { LIMITS, validatePoints } from './model.js';

export function parseCSV(raw, delimiter = ',') {
  if (![',', ';', '\t'].includes(delimiter)) throw new Error('Unsupported delimiter.');
  if (raw.length > 10 * 1024 * 1024) throw new Error('CSV exceeds the 10 MB input limit.');
  const input = raw.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [], field = '', quoted = false, closed = false;
  function pushField() { row.push(field); field = ''; closed = false; }
  function pushRow() {
    // Ignore blank lines, but keep delimiters and quoted fields for validation.
    const blank = !row.length && !closed && !field.trim();
    pushField();
    if (!blank) rows.push(row);
    row = [];
    if (rows.length > 10001) throw new Error('CSV exceeds 10,000 data rows.');
  }
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char === '"') {
        if (input[i + 1] === '"') { field += '"'; i++; }
        else { quoted = false; closed = true; }
      } else field += char;
    } else if (char === delimiter) pushField();
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && input[i + 1] === '\n') i++;
      pushRow();
    } else if (char === '"' && field === '' && !closed) quoted = true;
    else if (closed || char === '"') throw new Error(`Malformed CSV near record ${rows.length + 1}.`);
    else field += char;
  }
  if (quoted) throw new Error('CSV ends inside a quoted field.');
  if (field !== '' || row.length || closed) pushRow();
  if (rows.length < 2) throw new Error('CSV needs a header and at least one data row.');
  const headers = rows.shift().map(header => header.trim());
  if (headers.length < 2 || headers.length > 100 || headers.some(h => !h) || new Set(headers).size !== headers.length) throw new Error('Use 2–100 nonempty, unique column headers.');
  rows.forEach((cells, i) => {
    if (cells.length !== headers.length) throw new Error(`Record ${i + 2} has ${cells.length} fields; expected ${headers.length}.`);
  });
  return { headers, rows };
}

export function csvPoints(table, xIndex, yIndex) {
  return csvSeries(table, xIndex, [yIndex])[0].points;
}

// Sort the shared X axis once. Retain source row numbers for diagnostics.
export function csvSeries(table, xIndex, yIndices, existingRuns = []) {
  if (!Array.isArray(yIndices) || !yIndices.length) throw new Error('Select at least one Y column.');
  const columns = [xIndex, ...yIndices];
  if (new Set(columns).size !== columns.length || columns.some(i =>
    !Number.isInteger(i) || i < 0 || i >= table.headers.length)) {
    throw new Error('Choose distinct X and Y columns.');
  }
  if (existingRuns.length + yIndices.length > LIMITS.runs) throw new Error(`Workspace supports up to ${LIMITS.runs} runs.`);
  const remaining = LIMITS.totalPoints - existingRuns.reduce((sum, run) => sum + run.points.length, 0);
  if (table.rows.length * yIndices.length > remaining) throw new Error(`Only ${remaining} points available. Select fewer columns or reduce the row count.`);
  function number(row, column) {
    const value = table.rows[row][column].trim();
    const n = Number(value);
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value) || !Number.isFinite(n) || Math.abs(n) > 1e12) {
      throw new Error(`Record ${row + 2}: selected columns require a decimal number between -1e12 and 1e12. Check “${table.headers[column]}”.`);
    }
    return n;
  }
  const order = table.rows.map((_, row) => ({ row, x: number(row, xIndex) })).sort((a, b) => a.x - b.x);
  for (let i = 1; i < order.length; i++) {
    if (order[i].x === order[i - 1].x) throw new Error(`X values must be unique. Check records ${order[i - 1].row + 2} and ${order[i].row + 2}.`);
  }
  return yIndices.map(column => ({
    column,
    points: validatePoints(order.map(({ x, row }) => ({ x, y: number(row, column) }))),
  }));
}

export function csvCell(value) {
  let text = String(value);
  // Text exports are spreadsheet-safe. Numeric negatives stay numeric.
  if (typeof value !== 'number' && /^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
export function measurementsCSV(runs) {
  const rows = [['run', 'sample', 'group', 'status', 'x', 'y']];
  for (const run of runs) for (const point of run.points) rows.push([run.name, run.sample, run.group, run.status, point.x, point.y]);
  return '\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
export function summaryCSV(series) {
  const rows = [['group', 'x', 'n', 'mean', 'sample_sd']];
  for (const group of series) for (const point of group.points) rows.push([group.name, point.x, point.n, point.mean, point.sd ?? '']);
  return '\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
