import path from 'node:path';
import type { Writable } from 'node:stream';
import zlib from 'node:zlib';

const LOCAL_FILE_HEADER_SIGNATURE = 0x04034b50;
const CENTRAL_FILE_HEADER_SIGNATURE = 0x02014b50;
const END_OF_CENTRAL_DIR_SIGNATURE = 0x06054b50;
const METHOD_STORE = 0;
const METHOD_DEFLATE = 8;
const UTF8_FLAG = 0x0800;

interface ZipCentralRecord {
  nameBuf: Buffer;
  crc32: number;
  compressionMethod: number;
  compressedSize: number;
  uncompressedSize: number;
  headerOffset: number;
  modTime: number;
  modDate: number;
}

export class ZipWriteAbortedError extends Error {
  constructor(message = 'ZIP stream aborted by client disconnect or timeout.') {
    super(message);
    this.name = 'ZipWriteAbortedError';
  }
}

function encodeDosDateTime(date: Date): { modTime: number; modDate: number } {
  const year = Math.max(1980, date.getUTCFullYear());
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();
  const hours = date.getUTCHours();
  const minutes = date.getUTCMinutes();
  const seconds = Math.floor(date.getUTCSeconds() / 2);

  const modTime = ((hours & 0x1f) << 11) | ((minutes & 0x3f) << 5) | (seconds & 0x1f);
  const modDate = (((year - 1980) & 0x7f) << 9) | ((month & 0x0f) << 5) | (day & 0x1f);
  return { modTime, modDate };
}

/**
 * Strips any directory traversal segments, path separators, control characters,
 * and unsafe characters, guaranteeing a flat single-file name within the ZIP.
 */
export function sanitizeZipEntryFilename(
  rawName: string,
  fallbackBase = 'document.pdf'
): string {
  // Always strip path prefixes across POSIX/Windows separators
  const baseSegment = rawName
    .split(/[\\/]+/)
    .filter((seg) => seg && seg !== '.' && seg !== '..')
    .pop() ?? '';

  const cleaned = baseSegment
    .replace(/\.\.+/g, '.')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[.-]+|[.-]+$/g, '');

  const normalized = cleaned.slice(0, 160) || fallbackBase;
  if (normalized.toLowerCase().endsWith('.pdf')) {
    return normalized;
  }
  return `${normalized}.pdf`;
}

export function allocateUniqueZipEntryName(
  rawName: string,
  usedNamesLower: Set<string>,
  fallbackBase = 'document.pdf'
): string {
  const safeName = sanitizeZipEntryFilename(rawName, fallbackBase);
  const ext = path.extname(safeName) || '.pdf';
  const stem = safeName.slice(0, safeName.length - ext.length) || 'document';

  let candidate = `${stem}${ext}`;
  let suffix = 2;
  while (usedNamesLower.has(candidate.toLowerCase())) {
    const tag = `-${suffix}`;
    const maxStemLen = Math.max(1, 160 - ext.length - tag.length);
    candidate = `${stem.slice(0, maxStemLen)}${tag}${ext}`;
    suffix += 1;
  }
  usedNamesLower.add(candidate.toLowerCase());
  return candidate;
}

async function writeBufferWithBackpressure(
  stream: Writable,
  chunk: Buffer,
  signal?: AbortSignal
): Promise<void> {
  if (signal?.aborted || stream.destroyed || stream.writableEnded) {
    throw new ZipWriteAbortedError();
  }

  const canContinue = stream.write(chunk);
  if (canContinue) {
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const cleanup = () => {
      stream.off('drain', onDrain);
      stream.off('error', onError);
      stream.off('close', onClose);
      signal?.removeEventListener('abort', onAbort);
    };
    const onDrain = () => {
      cleanup();
      resolve();
    };
    const onError = (err: Error) => {
      cleanup();
      reject(err);
    };
    const onClose = () => {
      cleanup();
      reject(new ZipWriteAbortedError('Destination stream closed before ZIP completed.'));
    };
    const onAbort = () => {
      cleanup();
      reject(new ZipWriteAbortedError());
    };

    stream.once('drain', onDrain);
    stream.once('error', onError);
    stream.once('close', onClose);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Zero-dependency streaming ZIP archive writer using Node 22 built-in zlib.crc32
 * and raw DEFLATE. Streams each file sequentially directly to the target stream so
 * at most one invoice PDF buffer is live in memory at any point.
 */
export class StreamingZipArchive {
  private readonly stream: Writable;
  private readonly signal?: AbortSignal;
  private readonly records: ZipCentralRecord[] = [];
  private readonly usedNamesLower = new Set<string>();
  private offset = 0;
  private finalized = false;

  constructor(stream: Writable, options?: { signal?: AbortSignal }) {
    this.stream = stream;
    this.signal = options?.signal;
  }

  async addFile(
    rawFilename: string,
    content: Buffer,
    modifiedAt: Date = new Date()
  ): Promise<string> {
    if (this.finalized) {
      throw new Error('Cannot add file to an already finalized ZIP archive.');
    }
    if (this.signal?.aborted || this.stream.destroyed || this.stream.writableEnded) {
      throw new ZipWriteAbortedError();
    }

    const entryName = allocateUniqueZipEntryName(rawFilename, this.usedNamesLower);
    const nameBuf = Buffer.from(entryName, 'utf8');
    const uncompressedSize = content.length;
    const crc = zlib.crc32(content) >>> 0;

    // Try fast DEFLATE level 1; store uncompressed if deflate doesn't shrink payload
    const deflated = zlib.deflateRawSync(content, { level: 1 });
    const useDeflate = deflated.length < uncompressedSize;
    const payload = useDeflate ? deflated : content;
    const compressionMethod = useDeflate ? METHOD_DEFLATE : METHOD_STORE;
    const compressedSize = payload.length;

    const { modTime, modDate } = encodeDosDateTime(modifiedAt);
    const headerOffset = this.offset;

    const localHeader = Buffer.allocUnsafe(30);
    localHeader.writeUInt32LE(LOCAL_FILE_HEADER_SIGNATURE, 0);
    localHeader.writeUInt16LE(20, 4); // Version needed to extract (2.0)
    localHeader.writeUInt16LE(UTF8_FLAG, 6); // UTF-8 filename encoding
    localHeader.writeUInt16LE(compressionMethod, 8);
    localHeader.writeUInt16LE(modTime, 10);
    localHeader.writeUInt16LE(modDate, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressedSize, 18);
    localHeader.writeUInt32LE(uncompressedSize, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // Extra field length

    await writeBufferWithBackpressure(this.stream, localHeader, this.signal);
    await writeBufferWithBackpressure(this.stream, nameBuf, this.signal);
    await writeBufferWithBackpressure(this.stream, payload, this.signal);

    this.offset += localHeader.length + nameBuf.length + payload.length;
    this.records.push({
      nameBuf,
      crc32: crc,
      compressionMethod,
      compressedSize,
      uncompressedSize,
      headerOffset,
      modTime,
      modDate,
    });

    return entryName;
  }

  async finalize(): Promise<{ entryCount: number; totalBytes: number }> {
    if (this.finalized) {
      return { entryCount: this.records.length, totalBytes: this.offset };
    }
    this.finalized = true;

    const centralDirStartOffset = this.offset;
    let centralDirSize = 0;

    for (const rec of this.records) {
      const centralHeader = Buffer.allocUnsafe(46);
      centralHeader.writeUInt32LE(CENTRAL_FILE_HEADER_SIGNATURE, 0);
      centralHeader.writeUInt16LE(20, 4); // Version made by
      centralHeader.writeUInt16LE(20, 6); // Version needed
      centralHeader.writeUInt16LE(UTF8_FLAG, 8);
      centralHeader.writeUInt16LE(rec.compressionMethod, 10);
      centralHeader.writeUInt16LE(rec.modTime, 12);
      centralHeader.writeUInt16LE(rec.modDate, 14);
      centralHeader.writeUInt32LE(rec.crc32, 16);
      centralHeader.writeUInt32LE(rec.compressedSize, 20);
      centralHeader.writeUInt32LE(rec.uncompressedSize, 24);
      centralHeader.writeUInt16LE(rec.nameBuf.length, 28);
      centralHeader.writeUInt16LE(0, 30); // Extra length
      centralHeader.writeUInt16LE(0, 32); // File comment length
      centralHeader.writeUInt16LE(0, 34); // Disk number start
      centralHeader.writeUInt16LE(0, 36); // Internal attrs
      centralHeader.writeUInt32LE(0, 38); // External attrs
      centralHeader.writeUInt32LE(rec.headerOffset, 42);

      await writeBufferWithBackpressure(this.stream, centralHeader, this.signal);
      await writeBufferWithBackpressure(this.stream, rec.nameBuf, this.signal);
      centralDirSize += centralHeader.length + rec.nameBuf.length;
    }

    const eocd = Buffer.allocUnsafe(22);
    eocd.writeUInt32LE(END_OF_CENTRAL_DIR_SIGNATURE, 0);
    eocd.writeUInt16LE(0, 4); // Disk number
    eocd.writeUInt16LE(0, 6); // Start disk
    eocd.writeUInt16LE(this.records.length, 8);
    eocd.writeUInt16LE(this.records.length, 10);
    eocd.writeUInt32LE(centralDirSize, 12);
    eocd.writeUInt32LE(centralDirStartOffset, 16);
    eocd.writeUInt16LE(0, 20); // Comment length

    await writeBufferWithBackpressure(this.stream, eocd, this.signal);
    this.offset += centralDirSize + eocd.length;

    return {
      entryCount: this.records.length,
      totalBytes: this.offset,
    };
  }
}

export interface ParsedZipEntry {
  filename: string;
  compressionMethod: number;
  compressedSize: number;
  uncompressedSize: number;
  crc32: number;
  data: Buffer;
}

/**
 * Lightweight ZIP parser for automated verification & unit tests.
 */
export function parseZipBuffer(zipBuffer: Buffer): ParsedZipEntry[] {
  let eocdOffset = -1;
  const minOffset = Math.max(0, zipBuffer.length - 65_557);
  for (let i = zipBuffer.length - 22; i >= minOffset; i -= 1) {
    if (zipBuffer.readUInt32LE(i) === END_OF_CENTRAL_DIR_SIGNATURE) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error('Invalid ZIP buffer: End of Central Directory record missing.');
  }

  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  const cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);

  const entries: ParsedZipEntry[] = [];
  let cursor = cdOffset;
  for (let idx = 0; idx < totalEntries; idx += 1) {
    if (zipBuffer.readUInt32LE(cursor) !== CENTRAL_FILE_HEADER_SIGNATURE) {
      throw new Error('Invalid ZIP buffer: Central directory signature mismatch.');
    }
    const compressionMethod = zipBuffer.readUInt16LE(cursor + 10);
    const crc32 = zipBuffer.readUInt32LE(cursor + 16);
    const compressedSize = zipBuffer.readUInt32LE(cursor + 20);
    const uncompressedSize = zipBuffer.readUInt32LE(cursor + 24);
    const nameLen = zipBuffer.readUInt16LE(cursor + 28);
    const extraLen = zipBuffer.readUInt16LE(cursor + 30);
    const commentLen = zipBuffer.readUInt16LE(cursor + 32);
    const localHeaderOffset = zipBuffer.readUInt32LE(cursor + 42);
    const filename = zipBuffer.toString('utf8', cursor + 46, cursor + 46 + nameLen);

    if (zipBuffer.readUInt32LE(localHeaderOffset) !== LOCAL_FILE_HEADER_SIGNATURE) {
      throw new Error(`Invalid local header for ZIP entry "${filename}".`);
    }
    const localNameLen = zipBuffer.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = zipBuffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const compressedData = zipBuffer.subarray(dataStart, dataStart + compressedSize);
    const data =
      compressionMethod === METHOD_DEFLATE
        ? zlib.inflateRawSync(compressedData)
        : compressionMethod === METHOD_STORE
        ? Buffer.from(compressedData)
        : (() => {
            throw new Error(`Unsupported compression method ${compressionMethod}`);
          })();

    entries.push({
      filename,
      compressionMethod,
      compressedSize,
      uncompressedSize,
      crc32,
      data,
    });

    cursor += 46 + nameLen + extraLen + commentLen;
  }

  return entries;
}
