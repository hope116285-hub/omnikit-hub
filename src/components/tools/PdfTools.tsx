import React, { useState } from 'react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import JSZip from 'jszip';
import { ArrowDown, ArrowUp, Download, FileText, Package, Plus, Sparkles, Trash2 } from 'lucide-react';
import { parsePageSelection } from '../../lib/calculators';

export type PdfToolSlug = 'pdf-merger' | 'pdf-splitter' | 'images-to-pdf';

interface PdfItem {
  id: string;
  name: string;
  bytes: Uint8Array;
  pageCount: number;
}

interface ImageQueueItem {
  id: string;
  name: string;
  dataUrl: string;
}

interface PdfToolsProps {
  slug: PdfToolSlug;
  lang: 'zh' | 'en';
}

function downloadUint8(bytes: Uint8Array | Blob, filename: string, mime = 'application/pdf') {
  const blob = bytes instanceof Blob ? bytes : new Blob([new Uint8Array(bytes)], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function createSamplePdfBytes(label: string, pages: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  for (let i = 1; i <= pages; i++) {
    const page = doc.addPage([595, 842]);
    page.drawRectangle({ x: 40, y: 740, width: 515, height: 64, color: rgb(0.145, 0.388, 0.922) });
    page.drawText(`${label} - Page ${i}/${pages}`, { x: 60, y: 765, size: 20, font, color: rgb(1, 1, 1) });
    page.drawText('Generated 100% locally in your browser via OmniKit Hub.', {
      x: 60,
      y: 690,
      size: 12,
      font,
      color: rgb(0.25, 0.32, 0.42),
    });
  }
  return await doc.save();
}

export const PdfTools: React.FC<PdfToolsProps> = ({ slug, lang }) => {
  const isZh = lang === 'zh';
  const [pdfList, setPdfList] = useState<PdfItem[]>([]);
  const [splitTarget, setSplitTarget] = useState<PdfItem | null>(null);
  const [rangeSpec, setRangeSpec] = useState('1-2, 4');
  const [imgQueue, setImgQueue] = useState<ImageQueueItem[]>([]);
  const [pageLayout, setPageLayout] = useState<'a4' | 'fit'>('a4');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  async function addPdfFiles(files: FileList | File[]) {
    setBusy(true);
    setStatus('');
    try {
      const next: PdfItem[] = [];
      for (const file of Array.from(files)) {
        const buf = new Uint8Array(await file.arrayBuffer());
        const doc = await PDFDocument.load(buf);
        next.push({
          id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          bytes: buf,
          pageCount: doc.getPageCount(),
        });
      }
      if (slug === 'pdf-splitter' && next[0]) {
        setSplitTarget(next[0]);
        setRangeSpec(next[0].pageCount >= 2 ? `1-${Math.min(2, next[0].pageCount)}` : '1');
      } else {
        setPdfList((prev) => [...prev, ...next]);
      }
    } catch {
      setStatus(isZh ? '读取 PDF 失败，请确认文件未加密。' : 'Failed to read PDF. Ensure it is not password-protected.');
    } finally {
      setBusy(false);
    }
  }

  async function handleMerge() {
    if (pdfList.length < 2) {
      setStatus(isZh ? '请至少添加 2 个 PDF 文件再合并。' : 'Add at least 2 PDF files to merge.');
      return;
    }
    setBusy(true);
    setStatus('');
    try {
      const merged = await PDFDocument.create();
      for (const item of pdfList) {
        const src = await PDFDocument.load(item.bytes);
        const copied = await merged.copyPages(src, src.getPageIndices());
        copied.forEach((p) => merged.addPage(p));
      }
      const bytes = await merged.save();
      downloadUint8(bytes, 'omnikit-merged.pdf');
      setStatus(
        isZh
          ? `已成功合并 ${pdfList.length} 份文档（共 ${merged.getPageCount()} 页）并开始下载。`
          : `Merged ${pdfList.length} PDFs (${merged.getPageCount()} pages).`
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleExtractRange(asZipAllPages: boolean) {
    if (!splitTarget) return;
    setBusy(true);
    setStatus('');
    try {
      const src = await PDFDocument.load(splitTarget.bytes);
      if (asZipAllPages) {
        const zip = new JSZip();
        for (let i = 0; i < src.getPageCount(); i++) {
          const single = await PDFDocument.create();
          const [page] = await single.copyPages(src, [i]);
          single.addPage(page);
          zip.file(`page-${i + 1}.pdf`, await single.save());
        }
        const blob = await zip.generateAsync({ type: 'blob' });
        downloadUint8(blob, 'omnikit-split-pages.zip', 'application/zip');
        setStatus(isZh ? `已拆分为 ${src.getPageCount()} 个独立单页 PDF 并打包 ZIP。` : `Split into ${src.getPageCount()} PDFs (ZIP).`);
        return;
      }

      const indices = parsePageSelection(rangeSpec, src.getPageCount());
      if (indices.length === 0) {
        setStatus(isZh ? '页码范围无效，请按 1-3, 5 格式输入。' : 'Invalid page range (example: 1-3, 5).');
        return;
      }
      const out = await PDFDocument.create();
      const copied = await out.copyPages(src, indices);
      copied.forEach((p) => out.addPage(p));
      const bytes = await out.save();
      downloadUint8(bytes, `omnikit-extracted-${indices.length}p.pdf`);
      setStatus(isZh ? `已提取 ${indices.length} 页并导出新 PDF。` : `Extracted ${indices.length} pages.`);
    } finally {
      setBusy(false);
    }
  }

  async function handleBuildImagesPdf() {
    if (imgQueue.length === 0) return;
    setBusy(true);
    setStatus('');
    try {
      const doc = await PDFDocument.create();
      for (const item of imgQueue) {
        // Normalize via canvas to crisp PNG so WebP/HEIC-decoded browser images embed cleanly
        const img = new Image();
        await new Promise<void>((res, rej) => {
          img.onload = () => res();
          img.onerror = () => rej(new Error('Image load error'));
          img.src = item.dataUrl;
        });
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext('2d');
        if (!ctx) continue;
        ctx.drawImage(img, 0, 0);
        const pngDataUrl = c.toDataURL('image/png');
        const pngBytes = Uint8Array.from(atob(pngDataUrl.split(',')[1]), (ch) => ch.charCodeAt(0));
        const embedded = await doc.embedPng(pngBytes);

        if (pageLayout === 'fit') {
          const page = doc.addPage([embedded.width, embedded.height]);
          page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
        } else {
          const pageW = 595.28;
          const pageH = 841.89;
          const margin = 28;
          const maxW = pageW - margin * 2;
          const maxH = pageH - margin * 2;
          const scale = Math.min(maxW / embedded.width, maxH / embedded.height);
          const drawW = embedded.width * scale;
          const drawH = embedded.height * scale;
          const page = doc.addPage([pageW, pageH]);
          page.drawImage(embedded, {
            x: (pageW - drawW) / 2,
            y: (pageH - drawH) / 2,
            width: drawW,
            height: drawH,
          });
        }
      }
      const bytes = await doc.save();
      downloadUint8(bytes, 'omnikit-images-to-pdf.pdf');
      setStatus(isZh ? `已将 ${imgQueue.length} 张图片合成 PDF 并开始下载。` : `Built ${imgQueue.length}-page PDF.`);
    } finally {
      setBusy(false);
    }
  }

  function movePdf(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= pdfList.length) return;
    const copy = [...pdfList];
    const [picked] = copy.splice(idx, 1);
    copy.splice(target, 0, picked);
    setPdfList(copy);
  }

  if (slug === 'pdf-splitter') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/40 p-5">
          <div>
            <p className="text-sm font-semibold text-slate-800">
              {splitTarget ? `${splitTarget.name}（${splitTarget.pageCount} ${isZh ? '页' : 'pages'}）` : isZh ? '选择单个 PDF 进行拆分或提取指定页' : 'Select a PDF to split or extract pages'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {isZh ? '100% 浏览器内解析，合同/财务文档安全不泄密' : 'Processed locally in browser memory — confidential docs stay private.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700">
              <FileText className="h-3.5 w-3.5" />
              {isZh ? '选择 PDF' : 'Pick PDF'}
              <input type="file" accept="application/pdf" className="hidden" onChange={(e) => e.target.files && void addPdfFiles(e.target.files)} />
            </label>
            <button
              type="button"
              onClick={async () => {
                const bytes = await createSamplePdfBytes('OmniKit Sample Deck', 5);
                setSplitTarget({ id: 'demo', name: 'sample-5-pages.pdf', bytes, pageCount: 5 });
                setRangeSpec('1, 3-5');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Sparkles className="h-3.5 w-3.5 text-blue-600" />
              {isZh ? '加载 5 页示例 PDF' : 'Load 5-Page Sample'}
            </button>
          </div>
        </div>

        {splitTarget && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white/85 p-4">
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[220px] flex-1">
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  {isZh ? '要提取的页码（支持逗号与区间，例如 1, 3-5）' : 'Pages to extract (e.g. 1, 3-5)'}
                </label>
                <input
                  value={rangeSpec}
                  onChange={(e) => setRangeSpec(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleExtractRange(false)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Download className="h-3.5 w-3.5" />
                {isZh ? '导出提取页 PDF' : 'Download Extracted PDF'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleExtractRange(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Package className="h-3.5 w-3.5" />
                {isZh ? '每页拆为独立文件 (ZIP)' : 'Split All Pages (ZIP)'}
              </button>
            </div>
          </div>
        )}
        {status && <p className="rounded-xl bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700">{status}</p>}
      </div>
    );
  }

  if (slug === 'images-to-pdf') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/80 p-4">
          <div className="flex items-center gap-2">
            {(['a4', 'fit'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setPageLayout(mode)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  pageLayout === mode ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {mode === 'a4' ? (isZh ? '标准 A4 留白排版' : 'A4 Padded Print') : isZh ? '按图片原尺寸贴合' : 'Exact Image Size'}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800">
              <Plus className="h-3.5 w-3.5" />
              {isZh ? '添加图片 (可多选)' : 'Add Images'}
              <input
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  files.forEach((f) => {
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === 'string') {
                        setImgQueue((prev) => [
                          ...prev,
                          { id: `${f.name}-${Math.random()}`, name: f.name, dataUrl: reader.result as string },
                        ]);
                      }
                    };
                    reader.readAsDataURL(f);
                  });
                }}
              />
            </label>
            <button
              type="button"
              disabled={busy || imgQueue.length === 0}
              onClick={() => void handleBuildImagesPdf()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-45"
            >
              <Download className="h-3.5 w-3.5" />
              {isZh ? `合成 ${imgQueue.length} 页 PDF` : `Build ${imgQueue.length}-Page PDF`}
            </button>
          </div>
        </div>

        {imgQueue.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-3">
            {imgQueue.map((item, idx) => (
              <div key={item.id} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2.5">
                <img src={item.dataUrl} alt={item.name} className="h-12 w-12 rounded object-cover" />
                <span className="min-w-0 flex-1 truncate text-xs font-medium text-slate-700">
                  {idx + 1}. {item.name}
                </span>
                <button
                  type="button"
                  onClick={() => setImgQueue((q) => q.filter((x) => x.id !== item.id))}
                  className="text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
        {status && <p className="rounded-xl bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700">{status}</p>}
      </div>
    );
  }

  // Default: pdf-merger
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/40 p-5">
        <div>
          <p className="text-sm font-semibold text-slate-800">
            {isZh ? '多份 PDF 无损合并，可上下调整顺序' : 'Merge multiple PDFs locally with custom page order'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {isZh ? '不限制文件个数与总页数，零上传等待' : 'Unlimited files and pages, executed inside your browser.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700">
            <Plus className="h-3.5 w-3.5" />
            {isZh ? '添加 PDF 文件' : 'Add PDFs'}
            <input type="file" multiple accept="application/pdf" className="hidden" onChange={(e) => e.target.files && void addPdfFiles(e.target.files)} />
          </label>
          <button
            type="button"
            onClick={async () => {
              const a = await createSamplePdfBytes('Part A Cover', 1);
              const b = await createSamplePdfBytes('Part B Report', 2);
              setPdfList([
                { id: 's1', name: 'part-a-cover.pdf', bytes: a, pageCount: 1 },
                { id: 's2', name: 'part-b-report.pdf', bytes: b, pageCount: 2 },
              ]);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
            {isZh ? '加载 2 个示例 PDF' : 'Load 2 Sample PDFs'}
          </button>
        </div>
      </div>

      {pdfList.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white/85 p-4">
          <div className="space-y-2">
            {pdfList.map((item, idx) => (
              <div key={item.id} className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                    {idx + 1}
                  </span>
                  <span className="text-xs font-semibold text-slate-800">{item.name}</span>
                  <span className="rounded-md bg-white px-2 py-0.5 text-[11px] text-slate-500">
                    {item.pageCount} {isZh ? '页' : 'pages'}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => movePdf(idx, -1)} className="rounded p-1 text-slate-500 hover:bg-slate-200">
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => movePdf(idx, 1)} className="rounded p-1 text-slate-500 hover:bg-slate-200">
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPdfList((list) => list.filter((x) => x.id !== item.id))}
                    className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={busy || pdfList.length < 2}
              onClick={() => void handleMerge()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-45"
            >
              <Download className="h-3.5 w-3.5" />
              {isZh ? '合并并下载 PDF' : 'Merge & Download PDF'}
            </button>
          </div>
        </div>
      )}
      {status && <p className="rounded-xl bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700">{status}</p>}
    </div>
  );
};
