import {
  MAX_CSV_IMPORT_BYTES,
  MAX_CSV_IMPORT_ROWS,
} from '../constants/domain.ts';
import { AppError } from '../utils/errors.ts';

export const CUSTOMER_CSV_TEMPLATE_HEADERS = [
  'customer_name',
  'mobile',
  'whatsapp_number',
  'address',
  'flat_number',
  'building_name',
  'locality',
  'landmark',
  'city',
  'state',
  'postal_code',
  'employee_code',
  'route_code',
  'preferred_shift',
  'customer_since',
  'opening_balance_type',
  'opening_balance_amount',
  'opening_balance_date',
  'status',
  'delivery_instructions',
] as const;

export function getCustomerCsvTemplate(): string {
  const sampleRow = [
    'Ananya Sharma',
    '9876543210',
    '9876543210',
    '12 MG Road',
    'B-204',
    'Royal Homes',
    'Kothrud',
    'Near City Park',
    'Pune',
    'Maharashtra',
    '411038',
    'EMP-0001',
    'RTE-0001',
    'MORNING',
    '2026-01-01',
    'DUE',
    '450.00',
    '2026-01-01',
    'ACTIVE',
    'Leave milk bag on door hook',
  ];
  return [
    CUSTOMER_CSV_TEMPLATE_HEADERS.join(','),
    sampleRow.map((v) => (v.includes(',') ? `"${v}"` : v)).join(','),
  ].join('\r\n');
}

/**
 * Validates raw CSV string against size limits, binary/control characters, and RFC-4180 quoting.
 */
export function parseCsvRecords(rawCsv: string): {
  headers: string[];
  rows: Array<{ rowNumber: number; values: Record<string, string> }>;
} {
  if (typeof rawCsv !== 'string' || !rawCsv.trim()) {
    throw new AppError(400, 'EMPTY_CSV', 'CSV file is empty.');
  }

  const byteLength = Buffer.byteLength(rawCsv, 'utf8');
  if (byteLength > MAX_CSV_IMPORT_BYTES) {
    throw new AppError(
      413,
      'CSV_TOO_LARGE',
      'CSV file exceeds the maximum allowed size of 2 MB.'
    );
  }

  // Reject binary / non-text control characters (allow \t=9, \n=10, \r=13)
  if (/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(rawCsv)) {
    throw new AppError(
      400,
      'INVALID_CSV_BINARY',
      'Uploaded content contains invalid binary or control characters. Upload a valid UTF-8 CSV file.'
    );
  }

  const text = rawCsv.replace(/^\uFEFF/, '');
  const table: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          currentCell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentCell += ch;
      }
      continue;
    }

    if (ch === '"') {
      if (currentCell.length > 0) {
        throw new AppError(
          400,
          'INVALID_CSV_STRUCTURE',
          'Malformed CSV quoting encountered.'
        );
      }
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentCell);
      currentCell = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') {
        i += 1;
      }
      currentRow.push(currentCell);
      if (currentRow.some((cell) => cell.trim() !== '')) {
        table.push(currentRow);
      }
      currentRow = [];
      currentCell = '';
    } else if (ch === '\n') {
      currentRow.push(currentCell);
      if (currentRow.some((cell) => cell.trim() !== '')) {
        table.push(currentRow);
      }
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += ch;
    }
  }

  if (inQuotes) {
    throw new AppError(
      400,
      'INVALID_CSV_STRUCTURE',
      'Malformed CSV: unclosed quoted string.'
    );
  }

  currentRow.push(currentCell);
  if (currentRow.some((cell) => cell.trim() !== '')) {
    table.push(currentRow);
  }

  if (table.length < 2) {
    throw new AppError(
      400,
      'CSV_NO_DATA_ROWS',
      'CSV must include a header row and at least one customer data row.'
    );
  }

  const headers = table[0].map((h) => h.trim().toLowerCase());
  const requiredColumns = ['customer_name', 'mobile', 'address'];
  const missingColumns = requiredColumns.filter((c) => !headers.includes(c));
  if (missingColumns.length > 0) {
    throw new AppError(
      400,
      'CSV_MISSING_COLUMNS',
      `CSV is missing required column(s): ${missingColumns.join(', ')}.`
    );
  }

  const dataRows = table.slice(1);
  if (dataRows.length > MAX_CSV_IMPORT_ROWS) {
    throw new AppError(
      400,
      'CSV_TOO_MANY_ROWS',
      `CSV contains ${dataRows.length} rows, exceeding the maximum of ${MAX_CSV_IMPORT_ROWS} rows per import.`
    );
  }

  const rows = dataRows.map((cells, idx) => {
    const values: Record<string, string> = {};
    for (let c = 0; c < headers.length; c += 1) {
      const key = headers[c];
      if (!key) continue;
      values[key] = (cells[c] ?? '').trim();
    }
    return {
      rowNumber: idx + 2, // 1-indexed including header row
      values,
    };
  });

  return { headers, rows };
}
