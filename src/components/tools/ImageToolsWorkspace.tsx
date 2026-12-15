import React, { useEffect, useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import { Check, Copy, Download, ExternalLink, FlipHorizontal, RotateCw, ScanText, Trash2, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { copyToClipboardSafe } from '../../lib/instantGenerators';
import type { ToolItem } from '../../types/app';

const OCR_STORAGE_KEY = 'smart_tools_img_ocr_v1';

export function ImageToolsWorkspace({ tool }: { tool: ToolItem }) {
  const { firebaseUser, trackToolActivity, showToast } = useApp();
  const [srcUrl, setSrcUrl] = useState('');
  const [fileName, setFileName] = useState('image');
  const [origSize, setOrigSize] = useState(0);
  const [origDims, setOrigDims] = useState({ w: 0, h: 0 });
  const [outUrl, setOutUrl] = useState('');
  const [outSize, setOutSize] = useState(0);
  const [outDims, setOutDims] = useState({ w: 0, h: 0 });
  const [pdfJpegDataUrl, setPdfJpegDataUrl] = useState('');

  // Studio controls
  const [width, setWidth] = useState(1080);
  const [height, setHeight] = useState(1080);
  const [keepRatio, setKeepRatio] = useState(true);
  const [format, setFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [quality, setQuality] = useState(0.82);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [blur, setBlur] = useState(0);
  const [grayscale, setGrayscale] = useState(0);
  const [sepia, setSepia] = useState(0);
  const [watermark, setWatermark] = useState('All-in-One Smart Tools');
  const [thumbHeadline, setThumbHeadline] = useState('TOP 10 SMART TOOLS');
  const [passportBg, setPassportBg] = useState('#e0f2fe');
  const [cropRatio, setCropRatio] = useState<'original' | '1:1' | '16:9' | '4:3' | 'passport'>('original');

  // OCR state (persisted so extracted text does not vanish on reload)
  const [ocrText, setOcrText] = useState(() => {
    try {
      return localStorage.getItem(OCR_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrCopied, setOcrCopied] = useState(false);

  const imgRef = useRef<HTMLImageElement | null>(null);

  if (tool.status === 'external_redirect' && tool.external_url) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900">{tool.name} — External Service</h2>
        <p className="text-sm text-slate-600">
          This generative AI image capability uses an Admin-configured external service so you are never forced to buy an expensive paid API key.
        </p>
        <a
          href={tool.external_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
        >
          {tool.external_label || 'Open External Image Service'}
          <ExternalLink className="w-4 h-4" />
        </a>
      </div>
    );
  }

  const handleUpload = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a JPG, PNG, or WebP image.', 'error');
      return;
    }
    setFileName(file.name.replace(/\.[^.]+$/, ''));
    setOrigSize(file.size);
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setOrigDims({ w: img.width, h: img.height });
      setWidth(tool.slug === 'img-thumbnail' ? 1280 : tool.slug === 'img-passport' ? 413 : img.width);
      setHeight(tool.slug === 'img-thumbnail' ? 720 : tool.slug === 'img-passport' ? 531 : img.height);
    };
    img.src = url;
  };

  useEffect(() => {
    if (!imgRef.current || !srcUrl) return;
    const img = imgRef.current;

    const canvas = document.createElement('canvas');
    let targetW = Math.max(32, width);
    let targetH = Math.max(32, height);

    if (tool.slug === 'img-thumbnail') {
      targetW = 1280;
      targetH = 720;
    } else if (tool.slug === 'img-passport') {
      targetW = 413;
      targetH = 531;
    } else if (cropRatio !== 'original') {
      const ratios: Record<string, number> = { '1:1': 1, '16:9': 16 / 9, '4:3': 4 / 3, passport: 35 / 45 };
      const r = ratios[cropRatio];
      targetH = Math.round(targetW / r);
    }

    canvas.width = rotation % 180 === 90 ? targetH : targetW;
    canvas.height = rotation % 180 === 90 ? targetW : targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = tool.slug === 'img-passport' ? passportBg : '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    if (flipH) ctx.scale(-1, 1);
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) blur(${blur}px) grayscale(${grayscale}%) sepia(${sepia}%)`;

    // Cover crop math
    const imgRatio = img.width / img.height;
    const boxRatio = targetW / targetH;
    let sx = 0;
    let sy = 0;
    let sw = img.width;
    let sh = img.height;
    if (cropRatio !== 'original' || tool.slug === 'img-passport' || tool.slug === 'img-thumbnail') {
      if (imgRatio > boxRatio) {
        sw = img.height * boxRatio;
        sx = (img.width - sw) / 2;
      } else {
        sh = img.width / boxRatio;
        sy = (img.height - sh) / 2;
      }
    }
    ctx.drawImage(img, sx, sy, sw, sh, -targetW / 2, -targetH / 2, targetW, targetH);
    ctx.restore();

    if (tool.slug === 'img-watermark' && watermark.trim()) {
      ctx.font = `bold ${Math.max(20, Math.round(canvas.width / 18))}px sans-serif`;
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.strokeStyle = 'rgba(15,23,42,0.45)';
      ctx.lineWidth = 2;
      ctx.textAlign = 'right';
      ctx.strokeText(watermark, canvas.width - 28, canvas.height - 28);
      ctx.fillText(watermark, canvas.width - 28, canvas.height - 28);
    }

    if (tool.slug === 'img-thumbnail' && thumbHeadline.trim()) {
      const grad = ctx.createLinearGradient(0, canvas.height * 0.55, 0, canvas.height);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.85)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, canvas.height * 0.5, canvas.width, canvas.height * 0.5);
      ctx.font = '900 72px sans-serif';
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 8;
      ctx.textAlign = 'center';
      ctx.strokeText(thumbHeadline.toUpperCase(), canvas.width / 2, canvas.height - 64);
      ctx.fillText(thumbHeadline.toUpperCase(), canvas.width / 2, canvas.height - 64);
    }

    setOutDims({ w: canvas.width, h: canvas.height });
    try {
      setPdfJpegDataUrl(canvas.toDataURL('image/jpeg', 0.92));
    } catch {
      setPdfJpegDataUrl('');
    }

    let nextObjectUrl = '';
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        setOutSize(blob.size);
        nextObjectUrl = URL.createObjectURL(blob);
        setOutUrl(nextObjectUrl);
      },
      format,
      quality
    );

    return () => {
      if (nextObjectUrl) URL.revokeObjectURL(nextObjectUrl);
    };
  }, [srcUrl, width, height, format, quality, rotation, flipH, brightness, contrast, saturate, blur, grayscale, sepia, watermark, thumbHeadline, passportBg, cropRatio, tool.slug]);

  const downloadImage = () => {
    if (!outUrl) return;
    if (tool.slug === 'img-to-pdf') {
      if (!pdfJpegDataUrl) {
        showToast('Please wait a moment for the image preview to finish rendering.', 'error');
        return;
      }
      const doc = new jsPDF({ unit: 'pt', format: 'a4' });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const margin = 36;
      const maxW = pageW - margin * 2;
      const maxH = pageH - margin * 2;
      const imgW = outDims.w || 1000;
      const imgH = outDims.h || 750;
      const scale = Math.min(maxW / imgW, maxH / imgH);
      const drawW = imgW * scale;
      const drawH = imgH * scale;
      const x = (pageW - drawW) / 2;
      const y = (pageH - drawH) / 2;
      doc.addImage(pdfJpegDataUrl, 'JPEG', x, y, drawW, drawH);
      doc.save(`${fileName}.pdf`);
      trackToolActivity(tool.slug, 'download', `${fileName}.pdf`);
      showToast('PDF downloaded successfully!', 'success');
      return;
    }
    const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
    const a = document.createElement('a');
    a.href = outUrl;
    a.download = `${fileName}-${tool.slug}.${ext}`;
    a.click();
    trackToolActivity(tool.slug, 'download', `${fileName}-${tool.slug}.${ext}`);
    showToast('Processed image downloaded!', 'success');
  };

  const runImageOcr = async () => {
    if (!outUrl) return;
    setOcrBusy(true);
    try {
      const blob = await fetch(outUrl).then((r) => r.blob());
      const base64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || '').split(',')[1] || '');
        reader.readAsDataURL(blob);
      });
      const resp = await fetch('/api/ai/tool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolSlug: 'img-ocr',
          toolName: 'AI Image Text Extractor',
          prompt: 'Extract all visible printed or handwritten text from this image accurately, preserving line breaks.',
          uid: firebaseUser?.uid || null,
          attachment: { mimeType: blob.type || 'image/jpeg', base64Data: base64 },
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        showToast(data.error || 'OCR failed.', 'error');
        return;
      }
      const extracted = data.output || '';
      setOcrText(extracted);
      try {
        localStorage.setItem(OCR_STORAGE_KEY, extracted);
      } catch {
        // Ignore storage quota errors
      }
      showToast('Text extracted and saved!', 'success');
    } finally {
      setOcrBusy(false);
    }
  };

  const handleCopyOcr = async () => {
    if (!ocrText) return;
    const ok = await copyToClipboardSafe(ocrText);
    if (ok) {
      setOcrCopied(true);
      showToast('Extracted text copied!', 'success');
      window.setTimeout(() => setOcrCopied(false), 1800);
    } else {
      showToast('Could not copy automatically. Please select and copy.', 'error');
    }
  };

  const handleClearOcr = () => {
    setOcrText('');
    try {
      localStorage.removeItem(OCR_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <label className="block border-2 border-dashed border-slate-300 rounded-xl p-8 text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50/30">
          <Upload className="w-8 h-8 text-blue-600 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-900">Upload JPG, PNG, or WebP Image</p>
          <p className="text-xs text-slate-500 mt-1">Processed locally in your browser Canvas for instant speed &amp; privacy</p>
          <input type="file" accept="image/*" onChange={(e) => handleUpload(e.target.files?.[0])} className="hidden" />
        </label>

        {srcUrl && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Width (px)</label>
                  <input
                    type="number"
                    value={width}
                    onChange={(e) => {
                      const w = Number(e.target.value);
                      setWidth(w);
                      if (keepRatio && origDims.w) setHeight(Math.round((w * origDims.h) / origDims.w));
                    }}
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Height (px)</label>
                  <input
                    type="number"
                    value={height}
                    onChange={(e) => setHeight(Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input type="checkbox" checked={keepRatio} onChange={(e) => setKeepRatio(e.target.checked)} />
                Lock Aspect Ratio
              </label>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Output Format</label>
                  <select value={format} onChange={(e) => setFormat(e.target.value as 'image/jpeg' | 'image/png' | 'image/webp')} className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white">
                    <option value="image/jpeg">JPG</option>
                    <option value="image/png">PNG</option>
                    <option value="image/webp">WebP</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Crop Ratio</label>
                  <select value={cropRatio} onChange={(e) => setCropRatio(e.target.value as typeof cropRatio)} className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white">
                    <option value="original">Original</option>
                    <option value="1:1">1:1 Square</option>
                    <option value="16:9">16:9 Landscape</option>
                    <option value="4:3">4:3 Standard</option>
                    <option value="passport">3.5×4.5 Passport</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Compression Quality: {Math.round(quality * 100)}%</label>
                <input type="range" min={0.15} max={1} step={0.05} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full" />
              </div>

              <div className="flex gap-2">
                <button type="button" onClick={() => setRotation((r) => (r + 90) % 360)} className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold bg-slate-100 rounded-lg hover:bg-slate-200">
                  <RotateCw className="w-3.5 h-3.5" /> Rotate 90°
                </button>
                <button type="button" onClick={() => setFlipH((f) => !f)} className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold bg-slate-100 rounded-lg hover:bg-slate-200">
                  <FlipHorizontal className="w-3.5 h-3.5" /> Flip
                </button>
              </div>

              {/* Filters */}
              <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
                <div><label>Brightness ({brightness}%)</label><input type="range" min={40} max={180} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-full" /></div>
                <div><label>Contrast ({contrast}%)</label><input type="range" min={40} max={180} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full" /></div>
                <div><label>Saturation ({saturate}%)</label><input type="range" min={0} max={200} value={saturate} onChange={(e) => setSaturate(Number(e.target.value))} className="w-full" /></div>
                <div><label>Blur ({blur}px)</label><input type="range" min={0} max={12} value={blur} onChange={(e) => setBlur(Number(e.target.value))} className="w-full" /></div>
                <div className="flex gap-2 pt-1">
                  <button type="button" onClick={() => setGrayscale((g) => (g ? 0 : 100))} className={`px-2.5 py-1 rounded ${grayscale ? 'bg-slate-900 text-white' : 'bg-slate-100'}`}>B&amp;W</button>
                  <button type="button" onClick={() => setSepia((s) => (s ? 0 : 100))} className={`px-2.5 py-1 rounded ${sepia ? 'bg-amber-700 text-white' : 'bg-slate-100'}`}>Sepia</button>
                </div>
              </div>

              {tool.slug === 'img-watermark' && (
                <div>
                  <label className="text-xs font-semibold text-slate-700">Watermark Text</label>
                  <input type="text" value={watermark} onChange={(e) => setWatermark(e.target.value)} className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg" />
                </div>
              )}

              {tool.slug === 'img-thumbnail' && (
                <div>
                  <label className="text-xs font-semibold text-slate-700">Thumbnail Headline (1280×720)</label>
                  <input type="text" value={thumbHeadline} onChange={(e) => setThumbHeadline(e.target.value)} className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg" />
                </div>
              )}

              {tool.slug === 'img-passport' && (
                <div>
                  <label className="text-xs font-semibold text-slate-700">Passport Background Color</label>
                  <input type="color" value={passportBg} onChange={(e) => setPassportBg(e.target.value)} className="block mt-1 h-9 w-24 rounded border border-slate-300" />
                </div>
              )}
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 flex items-center justify-center min-h-[300px]">
                {outUrl && <img src={outUrl} alt="Processed preview" className="max-h-[420px] max-w-full rounded-lg shadow-sm" />}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-slate-600">
                <span>Original: {(origSize / 1024).toFixed(1)} KB ({origDims.w}×{origDims.h})</span>
                <span className="font-bold text-emerald-700">Output: {(outSize / 1024).toFixed(1)} KB</span>
              </div>

              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={downloadImage} className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700">
                  <Download className="w-4 h-4" />
                  {tool.slug === 'img-to-pdf' ? 'Download PDF' : 'Download Processed Image'}
                </button>
                {tool.slug === 'img-ocr' && (
                  <button type="button" onClick={runImageOcr} disabled={ocrBusy} className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50">
                    <ScanText className="w-4 h-4" />
                    {ocrBusy ? 'Extracting Text...' : 'Extract Text (AI OCR)'}
                  </button>
                )}
              </div>

              {ocrText && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
                    <span className="text-xs font-bold text-slate-700">Extracted Text (Saved until cleared)</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleCopyOcr()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                      >
                        {ocrCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {ocrCopied ? 'Copied!' : 'Copy Text'}
                      </button>
                      <button
                        type="button"
                        onClick={handleClearOcr}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 rounded-lg hover:bg-rose-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Clear
                      </button>
                    </div>
                  </div>
                  <div className="whitespace-pre-wrap text-sm text-slate-800">{ocrText}</div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
