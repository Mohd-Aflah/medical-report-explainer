// Takes the text out of a PDF in the browser, for the local model. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
const PDF = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/';

/** Puts pieces of text that stand at the same height on one line, so a value stays beside its test. */
export function lines(items) {
  const rows = [];
  for (const { str, transform, height } of items) {
    if (!str.trim()) continue;
    const [, , , , x, y] = transform,
      row = rows.find((r) => Math.abs(r.y - y) < Math.max(2, (height || 8) / 2));
    if (row) row.parts.push({ x, str });
    else rows.push({ y, parts: [{ x, str }] });
  }
  return rows
    .sort((a, b) => b.y - a.y)
    .map((r) =>
      r.parts
        .sort((a, b) => a.x - b.x)
        .map((p) => p.str.trim())
        .join(' '),
    )
    .join('\n');
}
/** The text of all pages. Only the reading program comes from the internet: the report is not sent. */
export async function pdfText(file) {
  let pdfjs, code;
  try {
    pdfjs = await import(PDF + 'build/pdf.min.mjs');
    const r = await fetch(PDF + 'build/pdf.worker.min.mjs');
    if (!r.ok) throw 0;
    code = await r.blob();
  } catch {
    throw new Error('Reading a PDF needs the internet once, for the program PDF.js. Or open a picture or a text file.');
  }
  // A worker cannot start from another site, so it is loaded as a local copy.
  const address = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
  pdfjs.GlobalWorkerOptions.workerSrc = address;
  const pages = [];
  try {
    const pdf = await pdfjs.getDocument({
      data: await file.arrayBuffer(),
      cMapUrl: PDF + 'cmaps/',
      standardFontDataUrl: PDF + 'standard_fonts/',
    }).promise;
    for (let n = 1; n <= pdf.numPages; n++) pages.push(lines((await (await pdf.getPage(n)).getTextContent()).items));
  } catch (e) {
    throw new Error(
      e?.name === 'PasswordException'
        ? 'That PDF is locked with a password. Remove it and try again.'
        : 'That PDF could not be read. It may be damaged.',
    );
  } finally {
    URL.revokeObjectURL(address);
  }
  const text = pages.join('\n\n').trim();
  if (!text) throw new Error('This PDF is a scan without text. Open a picture of one page instead, as JPEG or PNG.');
  return text;
}
