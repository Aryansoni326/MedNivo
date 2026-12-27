import JSZip from 'jszip';

function mimeFromExt(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  return 'image/png';
}

/**
 * Extracts embedded cell images from an .xlsx archive mapped by 0-based Excel row index.
 * Falls back gracefully to an empty map for .csv/.xls or sheets without embedded drawings.
 */
export async function extractXlsxImagesByRow(buffer: ArrayBuffer): Promise<Map<number, string>> {
  const rowImages = new Map<number, string>();
  try {
    const zip = await JSZip.loadAsync(buffer);
    const drawingFiles = Object.keys(zip.files).filter(
      name => /^xl\/drawings\/drawing\d+\.xml$/i.test(name) && !zip.files[name].dir
    );
    if (drawingFiles.length === 0) return rowImages;

    const parser = new DOMParser();

    for (const drawingPath of drawingFiles) {
      const fileName = drawingPath.split('/').pop() || '';
      const relsPath = `xl/drawings/_rels/${fileName}.rels`;
      const relMap = new Map<string, string>();

      const relsFile = zip.file(relsPath);
      if (relsFile) {
        const relsXml = await relsFile.async('text');
        const relDoc = parser.parseFromString(relsXml, 'application/xml');
        const relNodes = Array.from(relDoc.getElementsByTagName('Relationship'));
        for (const rel of relNodes) {
          const id = rel.getAttribute('Id');
          const target = rel.getAttribute('Target');
          if (id && target) {
            const normalized = target.replace(/^(\.\.\/)+/, 'xl/');
            relMap.set(id, normalized.startsWith('xl/') ? normalized : `xl/${normalized}`);
          }
        }
      }

      const drawingXml = await zip.file(drawingPath)!.async('text');
      const doc = parser.parseFromString(drawingXml, 'application/xml');
      const anchors = [
        ...Array.from(doc.getElementsByTagNameNS('*', 'twoCellAnchor')),
        ...Array.from(doc.getElementsByTagNameNS('*', 'oneCellAnchor')),
      ];

      for (const anchor of anchors) {
        const fromEl = anchor.getElementsByTagNameNS('*', 'from')[0];
        const rowEl = fromEl?.getElementsByTagNameNS('*', 'row')[0];
        const blipEl = anchor.getElementsByTagNameNS('*', 'blip')[0];
        if (!rowEl || !blipEl) continue;

        const rowIndex = Number(rowEl.textContent?.trim());
        if (!Number.isFinite(rowIndex)) continue;

        const rId =
          blipEl.getAttribute('r:embed') ||
          blipEl.getAttributeNS(
            'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
            'embed'
          );
        if (!rId) continue;

        const mediaPath = relMap.get(rId);
        if (!mediaPath) continue;
        const mediaFile = zip.file(mediaPath);
        if (!mediaFile) continue;

        const base64 = await mediaFile.async('base64');
        const mime = mimeFromExt(mediaPath);
        if (!rowImages.has(rowIndex)) {
          rowImages.set(rowIndex, `data:${mime};base64,${base64}`);
        }
      }
    }
  } catch {
    // Non-zip (.csv/.xls) or malformed drawing XML: return whatever was extracted
  }
  return rowImages;
}
