import React, { useEffect, useState } from 'react';
import JSZip from 'jszip';
import { Download, FileImage, Package, Scissors, Sparkles, Trash2, Upload } from 'lucide-react';

export type ImageToolSlug =
  | 'image-compressor'
  | 'webp-png-converter'
  | 'svg-to-png'
  | 'image-resizer-aspect-crop';

interface ProcessedImageItem {
  id: string;
  name: string;
  originalSize: number;
  outputSize: number;
  width: number;
  height: number;
  blob: Blob;
  url: string;
  mime: string;
}

interface ImageToolsProps {
  slug: ImageToolSlug;
  lang: 'zh' | 'en';
}

const DEFAULT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2563EB"/>
      <stop offset="100%" stop-color="#06B6D4"/>
    </linearGradient>
  </defs>
  <rect width="256" height="256" rx="56" fill="url(#g)"/>
  <circle cx="128" cy="128" r="64" fill="none" stroke="#ffffff" stroke-width="18"/>
  <circle cx="128" cy="128" r="22" fill="#ffffff"/>
</svg>`;

const CROP_PRESETS = [
  { id: 'xhs', labelZh: '小红书 3:4 (1200×1600)', labelEn: 'Xiaohongshu 3:4 (1200×1600)', w: 1200, h: 1600 },
  { id: 'ig', labelZh: 'Instagram 4:5 (1080×1350)', labelEn: 'Instagram 4:5 (1080×1350)', w: 1080, h: 1350 },
  { id: 'og', labelZh: '网页 OG 封面 (1200×630)', labelEn: 'OpenGraph 1200×630', w: 1200, h: 630 },
  { id: 'hero', labelZh: '宽屏 16:9 (1920×1080)', labelEn: 'Widescreen 16:9 (1920×1080)', w: 1920, h: 1080 },
  { id: 'sq', labelZh: '头像 1:1 (1024×1024)', labelEn: 'Square 1:1 (1024×1024)', w: 1024, h: 1024 },
];

function formatKb(bytes: number): string {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode image'));
    img.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Canvas export failed'))),
      mime,
      quality
    );
  });
}

function mimeExtension(mime: string): string {
  if (mime === 'image/webp') return 'webp';
  if (mime === 'image/jpeg') return 'jpg';
  return 'png';
}

export const ImageTools: React.FC<ImageToolsProps> = ({ slug, lang }) => {
  const isZh = lang === 'zh';
  const [quality, setQuality] = useState(0.82);
  const [maxWidth, setMaxWidth] = useState(1920);
  const [targetMime, setTargetMime] = useState<'image/webp' | 'image/png' | 'image/jpeg'>(
    slug === 'webp-png-converter' ? 'image/webp' : 'image/jpeg'
  );
  const [items, setItems] = useState<ProcessedImageItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // SVG-to-PNG state
  const [svgInput, setSvgInput] = useState(DEFAULT_SVG);
  const [svgSize, setSvgSize] = useState(1024);
  const [svgPreviewUrl, setSvgPreviewUrl] = useState<string | null>(null);

  // Cropper state
  const [cropPresetId, setCropPresetId] = useState('xhs');
  const [cropFitMode, setCropFitMode] = useState<'cover' | 'contain'>('cover');
  const [cropPreview, setCropPreview] = useState<{ url: string; blob: Blob; name: string; size: number } | null>(null);

  useEffect(() => {
    setError('');
    if (slug === 'webp-png-converter') setTargetMime('image/png');
    if (slug === 'image-compressor') setTargetMime('image/webp');
  }, [slug]);

  useEffect(() => {
    return () => {
      items.forEach((item) => URL.revokeObjectURL(item.url));
      if (svgPreviewUrl) URL.revokeObjectURL(svgPreviewUrl);
      if (cropPreview) URL.revokeObjectURL(cropPreview.url);
    };
  }, [items, svgPreviewUrl, cropPreview]);

  async function processFiles(files: FileList | File[]) {
    const list = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (list.length === 0) {
      setError(isZh ? '请选择 PNG / JPG / WebP 图片文件。' : 'Please select PNG, JPG, or WebP images.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const processed: ProcessedImageItem[] = [];
      for (const file of list) {
        const srcUrl = URL.createObjectURL(file);
        try {
          const img = await loadImageElement(srcUrl);
          const scale = maxWidth > 0 && img.width > maxWidth ? maxWidth / img.width : 1;
          const width = Math.max(1, Math.round(img.width * scale));
          const height = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas 2D unavailable');
          if (targetMime === 'image/jpeg') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, width, height);
          }
          ctx.drawImage(img, 0, 0, width, height);
          const blob = await canvasToBlob(canvas, targetMime, targetMime === 'image/png' ? undefined : quality);
          const baseName = file.name.replace(/\.[^.]+$/, '');
          const ext = mimeExtension(targetMime);
          processed.push({
            id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: `${baseName}.${ext}`,
            originalSize: file.size,
            outputSize: blob.size,
            width,
            height,
            blob,
            url: URL.createObjectURL(blob),
            mime: targetMime,
          });
        } finally {
          URL.revokeObjectURL(srcUrl);
        }
      }
      setItems((prev) => [...processed, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Processing failed');
    } finally {
      setBusy(false);
    }
  }

  async function runDemoBatch() {
    setBusy(true);
    setError('');
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1600;
      canvas.height = 1000;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const grad = ctx.createLinearGradient(0, 0, 1600, 1000);
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(0.55, '#2563eb');
      grad.addColorStop(1, '#06b6d4');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1600, 1000);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = 'bold 72px sans-serif';
      ctx.fillText('OmniKit Studio Sample', 120, 480);
      ctx.font = '34px sans-serif';
      ctx.fillStyle = 'rgba(226,232,240,0.85)';
      ctx.fillText('1600x1000 high-res canvas demo for instant browser compression', 120, 550);
      const demoBlob = await canvasToBlob(canvas, 'image/png');
      const file = new File([demoBlob], 'omnikit-sample-banner.png', { type: 'image/png' });
      await processFiles([file]);
    } finally {
      setBusy(false);
    }
  }

  async function downloadAllZip() {
    if (items.length === 0) return;
    const zip = new JSZip();
    items.forEach((item, idx) => zip.file(`${idx + 1}-${item.name}`, item.blob));
    const blob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(blob, 'omnikit-images-bundle.zip');
  }

  async function renderSvgToCanvasBlob(size: number): Promise<Blob> {
    const svgBlob = new Blob([svgInput], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    try {
      const img = await loadImageElement(url);
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      return await canvasToBlob(canvas, 'image/png');
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function handleExportSvgPng() {
    setBusy(true);
    setError('');
    try {
      const blob = await renderSvgToCanvasBlob(svgSize);
      if (svgPreviewUrl) URL.revokeObjectURL(svgPreviewUrl);
      setSvgPreviewUrl(URL.createObjectURL(blob));
      downloadBlob(blob, `icon-${svgSize}x${svgSize}.png`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid SVG markup');
    } finally {
      setBusy(false);
    }
  }

  async function handleExportFaviconPack() {
    setBusy(true);
    setError('');
    try {
      const zip = new JSZip();
      for (const size of [32, 192, 512, 1024]) {
        const blob = await renderSvgToCanvasBlob(size);
        zip.file(`icon-${size}x${size}.png`, blob);
      }
      const bundle = await zip.generateAsync({ type: 'blob' });
      downloadBlob(bundle, 'omnikit-favicon-pack.zip');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid SVG markup');
    } finally {
      setBusy(false);
    }
  }

  async function handleCropUpload(file: File) {
    setBusy(true);
    setError('');
    try {
      const preset = CROP_PRESETS.find((p) => p.id === cropPresetId) ?? CROP_PRESETS[0];
      const srcUrl = URL.createObjectURL(file);
      try {
        const img = await loadImageElement(srcUrl);
        const canvas = document.createElement('canvas');
        canvas.width = preset.w;
        canvas.height = preset.h;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable');
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, preset.w, preset.h);

        const imgRatio = img.width / img.height;
        const targetRatio = preset.w / preset.h;
        let drawW = preset.w;
        let drawH = preset.h;
        let offsetX = 0;
        let offsetY = 0;

        if (cropFitMode === 'cover') {
          if (imgRatio > targetRatio) {
            drawH = preset.h;
            drawW = preset.h * imgRatio;
            offsetX = (preset.w - drawW) / 2;
          } else {
            drawW = preset.w;
            drawH = preset.w / imgRatio;
            offsetY = (preset.h - drawH) / 2;
          }
        } else {
          if (imgRatio > targetRatio) {
            drawW = preset.w;
            drawH = preset.w / imgRatio;
            offsetY = (preset.h - drawH) / 2;
          } else {
            drawH = preset.h;
            drawW = preset.h * imgRatio;
            offsetX = (preset.w - drawW) / 2;
          }
        }

        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
        const blob = await canvasToBlob(canvas, 'image/png');
        if (cropPreview) URL.revokeObjectURL(cropPreview.url);
        const base = file.name.replace(/\.[^.]+$/, '');
        setCropPreview({
          url: URL.createObjectURL(blob),
          blob,
          name: `${base}-${preset.w}x${preset.h}.png`,
          size: blob.size,
        });
      } finally {
        URL.revokeObjectURL(srcUrl);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Crop failed');
    } finally {
      setBusy(false);
    }
  }

  if (slug === 'svg-to-png') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/80 p-4">
          <div className="flex flex-wrap items-center gap-2">
            {[256, 512, 1024, 2048].map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setSvgSize(sz)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  svgSize === sz ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {sz}×{sz}px
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              {isZh ? '导入 .svg 文件' : 'Load .svg file'}
              <input
                type="file"
                accept=".svg,image/svg+xml"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) setSvgInput(await f.text());
                }}
              />
            </label>
            <button
              type="button"
              disabled={busy}
              onClick={handleExportSvgPng}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              {isZh ? `导出 ${svgSize}px PNG` : `Export ${svgSize}px PNG`}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleExportFaviconPack}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <Package className="h-3.5 w-3.5" />
              {isZh ? '一键图标 ZIP (32~1024)' : 'Icon ZIP Pack'}
            </button>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>{isZh ? 'SVG 源码输入' : 'SVG Markup'}</span>
              <button type="button" onClick={() => setSvgInput(DEFAULT_SVG)} className="text-blue-600 hover:underline">
                {isZh ? '恢复示例图形' : 'Reset Sample SVG'}
              </button>
            </div>
            <textarea
              value={svgInput}
              onChange={(e) => setSvgInput(e.target.value)}
              rows={11}
              spellCheck={false}
              className="w-full rounded-2xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs text-sky-200 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/70 p-6">
            <div
              className="flex h-48 w-48 items-center justify-center rounded-2xl border border-slate-200 bg-[linear-gradient(45deg,#f8fafc_25%,#e2e8f0_25%,#e2e8f0_50%,#f8fafc_50%,#f8fafc_75%,#e2e8f0_75%)] bg-[length:20px_20px] p-4"
              dangerouslySetInnerHTML={{ __html: svgInput }}
            />
            <p className="mt-3 text-xs text-slate-500">
              {isZh ? '透明棋盘底实时渲染，纯浏览器矢量转位图' : 'Live transparent canvas preview, zero upload'}
            </p>
          </div>
        </div>
        {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-600">{error}</p>}
      </div>
    );
  }

  if (slug === 'image-resizer-aspect-crop') {
    const activePreset = CROP_PRESETS.find((p) => p.id === cropPresetId) ?? CROP_PRESETS[0];
    return (
      <div className="space-y-5">
        <div className="grid gap-4 rounded-2xl border border-slate-200/80 bg-white/80 p-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600">
              {isZh ? '选择社媒 / 网页尺寸模板' : 'Target Platform Preset'}
            </label>
            <div className="flex flex-wrap gap-2">
              {CROP_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setCropPresetId(preset.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                    cropPresetId === preset.id
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {isZh ? preset.labelZh : preset.labelEn}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col justify-between gap-3">
            <div className="flex items-center gap-2">
              {(['cover', 'contain'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setCropFitMode(mode)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                    cropFitMode === mode ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {mode === 'cover'
                    ? isZh
                      ? '居中智能裁满 (Cover)'
                      : 'Smart Center Crop (Cover)'
                    : isZh
                    ? '完整保留留边 (Contain)'
                    : 'Fit Inside (Contain)'}
                </button>
              ))}
            </div>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700">
              <Scissors className="h-4 w-4" />
              {isZh
                ? `上传图片并生成 ${activePreset.w}×${activePreset.h}`
                : `Upload Image & Crop to ${activePreset.w}×${activePreset.h}`}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleCropUpload(f);
                }}
              />
            </label>
          </div>
        </div>

        {cropPreview && (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-white/85 p-5">
            <img src={cropPreview.url} alt={cropPreview.name} className="max-h-72 rounded-xl border border-slate-200 object-contain shadow-sm" />
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-medium text-slate-600">
                {cropPreview.name} · {formatKb(cropPreview.size)}
              </span>
              <button
                type="button"
                onClick={() => downloadBlob(cropPreview.blob, cropPreview.name)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Download className="h-3.5 w-3.5" />
                {isZh ? '下载成品 PNG' : 'Download Cropped PNG'}
              </button>
            </div>
          </div>
        )}
        {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-600">{error}</p>}
      </div>
    );
  }

  // Default: image-compressor & webp-png-converter
  return (
    <div className="space-y-5">
      <div className="grid gap-4 rounded-2xl border border-slate-200/80 bg-white/80 p-4 md:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            {isZh ? '输出格式' : 'Output Format'}
          </label>
          <div className="flex gap-2">
            {(['image/webp', 'image/jpeg', 'image/png'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setTargetMime(fmt)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold uppercase transition ${
                  targetMime === fmt ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {mimeExtension(fmt)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 flex justify-between text-xs font-semibold text-slate-600">
            <span>{isZh ? '压缩质量' : 'Quality'}</span>
            <span className="font-mono text-blue-600">{Math.round(quality * 100)}%</span>
          </label>
          <input
            type="range"
            min={0.2}
            max={0.96}
            step={0.02}
            value={quality}
            onChange={(e) => setQuality(Number(e.target.value))}
            className="w-full accent-blue-600"
          />
        </div>

        <div>
          <label className="mb-1 flex justify-between text-xs font-semibold text-slate-600">
            <span>{isZh ? '最大宽度限制' : 'Max Width'}</span>
            <span className="font-mono text-blue-600">{maxWidth === 0 ? '原尺寸' : `${maxWidth}px`}</span>
          </label>
          <select
            value={maxWidth}
            onChange={(e) => setMaxWidth(Number(e.target.value))}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value={0}>{isZh ? '保持原始分辨率' : 'Keep Original Size'}</option>
            <option value={1920}>1920px (Web HD)</option>
            <option value={1280}>1280px (Blog / Article)</option>
            <option value={800}>800px (Thumbnail)</option>
          </select>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/40 p-7 text-center">
        <FileImage className="mb-2 h-8 w-8 text-blue-600" />
        <p className="text-sm font-semibold text-slate-800">
          {isZh ? '选择或拖入多张 PNG / JPG / WebP，100% 本地极速处理' : 'Drop or pick multiple PNG / JPG / WebP images — 100% local'}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {isZh ? '不经过任何服务器，适合敏感截图、证件、设计原稿批量瘦身' : 'Zero server upload. Instant privacy-first batch processing.'}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-700">
            <Upload className="h-3.5 w-3.5" />
            {busy ? (isZh ? '处理中...' : 'Processing...') : isZh ? '选择本地图片' : 'Select Images'}
            <input
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files && void processFiles(e.target.files)}
            />
          </label>
          <button
            type="button"
            disabled={busy}
            onClick={() => void runDemoBatch()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
            {isZh ? '生成示例图体验压缩' : 'Try Sample Image'}
          </button>
        </div>
      </div>

      {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-600">{error}</p>}

      {items.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white/85 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">
              {isZh ? `已完成 ${items.length} 张图片` : `${items.length} processed image(s)`}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={downloadAllZip}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Package className="h-3.5 w-3.5" />
                {isZh ? '打包下载 ZIP' : 'Download ZIP'}
              </button>
              <button
                type="button"
                onClick={() => setItems([])}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-500 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {isZh ? '清空' : 'Clear'}
              </button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {items.map((item) => {
              const savedPct = Math.round(((item.originalSize - item.outputSize) / Math.max(1, item.originalSize)) * 100);
              return (
                <div key={item.id} className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3">
                  <img src={item.url} alt={item.name} className="h-14 w-14 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-slate-800">{item.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {item.width}×{item.height} · {formatKb(item.originalSize)} →{' '}
                      <span className="font-semibold text-emerald-600">{formatKb(item.outputSize)}</span> ({savedPct >= 0 ? `-${savedPct}%` : `+${Math.abs(savedPct)}%`})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadBlob(item.blob, item.name)}
                    className="rounded-lg bg-blue-600 p-2 text-white hover:bg-blue-700"
                    title={isZh ? '下载' : 'Download'}
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
