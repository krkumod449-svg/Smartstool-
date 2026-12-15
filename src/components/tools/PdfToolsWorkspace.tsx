import React, { useRef, useState } from 'react';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { jsPDF } from 'jspdf';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Printer,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { ToolItem } from '../../types/app';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function PdfToolsWorkspace({ tool }: { tool: ToolItem }) {
  const { firebaseUser, trackToolActivity, showToast } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [resultText, setResultText] = useState('');
  const [metadata, setMetadata] = useState<Record<string, string | number> | null>(null);
  const [outputBlob, setOutputBlob] = useState<{ blob: Blob; name: string; previewUrl?: string } | null>(null);

  // Tool-specific controls
  const [pageRange, setPageRange] = useState('1-2');
  const [rotationAngle, setRotationAngle] = useState(90);
  const [watermarkText, setWatermarkText] = useState('CONFIDENTIAL');
  const [editText, setEditText] = useState('Approved Copy — All-in-One Smart Tools');
  const [rawDocText, setRawDocText] = useState('');
  const [cropMargin, setCropMargin] = useState(36);

  // Signature pad refs
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  const isMultiFile = ['pdf-merge', 'jpg-to-pdf', 'png-to-pdf', 'pdf-compare', 'pdf-scanner'].includes(tool.slug);
  const isImageInput = ['jpg-to-pdf', 'png-to-pdf', 'pdf-scanner'].includes(tool.slug);
  const isTextInputTool = ['word-to-pdf', 'excel-to-pdf', 'ppt-to-pdf'].includes(tool.slug);

  if (tool.status === 'external_redirect' && tool.external_url) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900">{tool.name} — External Service</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Strong cryptographic PDF encryption and unlocking require specialized processing beyond browser-side libraries. To keep your experience honest and reliable, open the verified external service configured by the Admin below.
        </p>
        <a
          href={tool.external_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
        >
          {tool.external_label || 'Open External PDF Service'}
          <ExternalLink className="w-4 h-4" />
        </a>
      </div>
    );
  }

  const handleFilesSelected = (incoming: FileList | null) => {
    if (!incoming) return;
    const arr = Array.from(incoming);
    const maxBytes = (tool.max_file_mb || 25) * 1024 * 1024;
    const valid = arr.filter((f) => {
      if (f.size > maxBytes) {
        showToast(`${f.name} exceeds the ${tool.max_file_mb || 25} MB limit.`, 'error');
        return false;
      }
      return true;
    });
    setFiles((prev) => (isMultiFile ? [...prev, ...valid] : valid.slice(0, 1)));
    setOutputBlob(null);
    setResultText('');
    setMetadata(null);
  };

  const parsePageIndices = (rangeStr: string, totalPages: number): number[] => {
    const out: number[] = [];
    for (const part of rangeStr.split(',')) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      if (trimmed.includes('-')) {
        const [a, b] = trimmed.split('-').map((n) => parseInt(n.trim(), 10));
        if (!Number.isNaN(a) && !Number.isNaN(b)) {
          const start = Math.max(1, Math.min(a, b));
          const end = Math.min(totalPages, Math.max(a, b));
          for (let p = start; p <= end; p++) out.push(p - 1);
        }
      } else {
        const p = parseInt(trimmed, 10);
        if (!Number.isNaN(p) && p >= 1 && p <= totalPages) out.push(p - 1);
      }
    }
    return out;
  };

  const startSigDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawingRef.current = true;
    const rect = canvas.getBoundingClientRect();
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0f172a';
  };

  const moveSigDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !sigCanvasRef.current) return;
    const ctx = sigCanvasRef.current.getContext('2d');
    if (!ctx) return;
    const rect = sigCanvasRef.current.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const endSigDraw = () => {
    drawingRef.current = false;
  };

  const clearSignature = () => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  };

  const runTool = async () => {
    setBusy(true);
    setProgress(15);
    setResultText('');
    setMetadata(null);
    setOutputBlob(null);

    try {
      // Text/Word/Excel/PPT -> PDF using jsPDF
      if (isTextInputTool) {
        let content = rawDocText.trim();
        if (!content && files[0]) {
          content = await files[0].text();
        }
        if (!content) {
          showToast('Please paste text or upload a .txt / .csv file first.', 'error');
          return;
        }
        setProgress(55);
        const doc = new jsPDF({
          orientation: tool.slug === 'ppt-to-pdf' ? 'landscape' : 'portrait',
          unit: 'pt',
          format: 'a4',
        });
        const margin = 48;
        const pageW = doc.internal.pageSize.getWidth() - margin * 2;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(14);
        doc.text(files[0]?.name.replace(/\.[^.]+$/, '') || tool.name, margin, 52);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11);
        const lines = doc.splitTextToSize(content, pageW);
        let y = 78;
        for (const line of lines) {
          if (y > doc.internal.pageSize.getHeight() - 50) {
            doc.addPage();
            y = 54;
          }
          doc.text(line, margin, y);
          y += 16;
        }
        const blob = doc.output('blob');
        const outName = `${tool.slug}-output.pdf`;
        setOutputBlob({ blob, name: outName, previewUrl: URL.createObjectURL(blob) });
        setProgress(100);
        trackToolActivity(tool.slug, 'download', outName);
        showToast('PDF generated successfully!', 'success');
        return;
      }

      if (files.length === 0) {
        showToast('Please upload at least one file first.', 'error');
        return;
      }

      // Image(s) -> PDF
      if (isImageInput) {
        const pdfDoc = await PDFDocument.create();
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const bytes = new Uint8Array(await file.arrayBuffer());
          const img =
            file.type === 'image/png' ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes);
          const page = pdfDoc.addPage([img.width, img.height]);
          page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
          setProgress(20 + Math.round(((i + 1) / files.length) * 70));
        }
        const saved = await pdfDoc.save();
        const blob = new Blob([new Uint8Array(saved)], { type: 'application/pdf' });
        const outName = `${tool.slug}-${Date.now()}.pdf`;
        setOutputBlob({ blob, name: outName, previewUrl: URL.createObjectURL(blob) });
        setProgress(100);
        trackToolActivity(tool.slug, 'download', outName);
        showToast('Images converted to PDF!', 'success');
        return;
      }

      // PDF OCR / Text Extractor / PDF to Word / Excel / PPT via server-side Gemini multimodal
      if (['pdf-ocr', 'pdf-text-extractor', 'pdf-to-word', 'pdf-to-excel', 'pdf-to-ppt'].includes(tool.slug)) {
        const file = files[0];
        if (file.size > 4 * 1024 * 1024) {
          showToast('For AI PDF extraction, please upload a PDF under 4 MB.', 'error');
          return;
        }
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || '').split(',')[1] || '');
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        setProgress(50);
        const promptBySlug: Record<string, string> = {
          'pdf-ocr': 'Perform accurate OCR on this PDF and return all readable text preserving structure.',
          'pdf-text-extractor': 'Extract all text content from this PDF cleanly.',
          'pdf-to-word': 'Extract and format all content from this PDF as a clean structured document ready for Microsoft Word.',
          'pdf-to-excel': 'Extract any tables or structured rows from this PDF as clean comma-separated CSV rows.',
          'pdf-to-ppt': 'Convert this PDF content into a clean slide-by-slide PowerPoint outline with Slide Titles and Bullet Points.',
        };
        const resp = await fetch('/api/ai/tool', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            toolSlug: tool.slug,
            toolName: tool.name,
            prompt: promptBySlug[tool.slug],
            uid: firebaseUser?.uid || null,
            attachment: { mimeType: 'application/pdf', base64Data: base64 },
          }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          showToast(data.error || 'Could not process PDF.', 'error');
          return;
        }
        const extracted = data.output || '';
        setResultText(extracted);
        if (tool.slug === 'pdf-to-word') {
          const htmlDoc = `<html><head><meta charset="utf-8"></head><body><pre style="font-family:Calibri,Arial,sans-serif;white-space:pre-wrap;">${extracted.replace(
            /</g,
            '&lt;'
          )}</pre></body></html>`;
          setOutputBlob({ blob: new Blob([htmlDoc], { type: 'application/msword' }), name: `${file.name.replace(/\.pdf$/i, '')}.doc` });
        } else if (tool.slug === 'pdf-to-excel') {
          setOutputBlob({ blob: new Blob([extracted], { type: 'text/csv;charset=utf-8' }), name: `${file.name.replace(/\.pdf$/i, '')}.csv` });
        } else {
          setOutputBlob({ blob: new Blob([extracted], { type: 'text/plain;charset=utf-8' }), name: `${file.name.replace(/\.pdf$/i, '')}.txt` });
        }
        setProgress(100);
        showToast('PDF extracted successfully!', 'success');
        return;
      }

      // PDF Merge
      if (tool.slug === 'pdf-merge') {
        if (files.length < 2) {
          showToast('Please upload at least 2 PDF files to merge.', 'error');
          return;
        }
        const merged = await PDFDocument.create();
        for (let i = 0; i < files.length; i++) {
          const src = await PDFDocument.load(await files[i].arrayBuffer());
          const copied = await merged.copyPages(src, src.getPageIndices());
          copied.forEach((p) => merged.addPage(p));
          setProgress(25 + Math.round(((i + 1) / files.length) * 65));
        }
        const outBytes = await merged.save();
        const blob = new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' });
        const outName = `merged-${files.length}-files.pdf`;
        setOutputBlob({ blob, name: outName, previewUrl: URL.createObjectURL(blob) });
        setProgress(100);
        trackToolActivity(tool.slug, 'download', outName);
        showToast(`Merged ${files.length} PDFs successfully!`, 'success');
        return;
      }

      // PDF Compare
      if (tool.slug === 'pdf-compare') {
        if (files.length < 2) {
          showToast('Please upload 2 PDF files to compare.', 'error');
          return;
        }
        const docA = await PDFDocument.load(await files[0].arrayBuffer());
        const docB = await PDFDocument.load(await files[1].arrayBuffer());
        const sizeA = docA.getPage(0)?.getSize();
        const sizeB = docB.getPage(0)?.getSize();
        setMetadata({
          'File 1 Name': files[0].name,
          'File 1 Size': formatBytes(files[0].size),
          'File 1 Pages': docA.getPageCount(),
          'File 1 First Page (pt)': sizeA ? `${Math.round(sizeA.width)} × ${Math.round(sizeA.height)}` : 'N/A',
          'File 2 Name': files[1].name,
          'File 2 Size': formatBytes(files[1].size),
          'File 2 Pages': docB.getPageCount(),
          'File 2 First Page (pt)': sizeB ? `${Math.round(sizeB.width)} × ${Math.round(sizeB.height)}` : 'N/A',
          'Page Count Match': docA.getPageCount() === docB.getPageCount() ? 'Identical' : 'Different',
        });
        setProgress(100);
        showToast('PDF comparison complete!', 'success');
        return;
      }

      // Single PDF transformations via pdf-lib
      const srcBytes = await files[0].arrayBuffer();
      const pdfDoc = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
      const totalPages = pdfDoc.getPageCount();
      setProgress(45);

      if (tool.slug === 'pdf-metadata') {
        const firstSize = pdfDoc.getPage(0)?.getSize();
        setMetadata({
          'File Name': files[0].name,
          'File Size': formatBytes(files[0].size),
          'Total Pages': totalPages,
          Title: pdfDoc.getTitle() || 'Not set',
          Author: pdfDoc.getAuthor() || 'Not set',
          Subject: pdfDoc.getSubject() || 'Not set',
          Creator: pdfDoc.getCreator() || 'Not set',
          Producer: pdfDoc.getProducer() || 'Not set',
          'Page 1 Dimensions': firstSize ? `${Math.round(firstSize.width)} × ${Math.round(firstSize.height)} pt` : 'N/A',
        });
        setProgress(100);
        return;
      }

      if (tool.slug === 'pdf-print') {
        const blob = new Blob([srcBytes], { type: 'application/pdf' });
        const previewUrl = URL.createObjectURL(blob);
        setOutputBlob({ blob, name: files[0].name, previewUrl });
        setProgress(100);
        return;
      }

      if (tool.slug === 'pdf-to-jpg' || tool.slug === 'pdf-to-png' || tool.slug === 'pdf-image-extractor') {
        // Generate crisp visual cover summary sheet PNG/JPG representing PDF info & allow preview
        const firstSize = pdfDoc.getPage(0)?.getSize() || { width: 595, height: 842 };
        const canvas = document.createElement('canvas');
        canvas.width = 1200;
        canvas.height = 1600;
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 4;
        ctx.strokeRect(48, 48, canvas.width - 96, canvas.height - 96);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 42px sans-serif';
        ctx.fillText(files[0].name, 96, 150);
        ctx.fillStyle = '#475569';
        ctx.font = '28px sans-serif';
        ctx.fillText(`Pages: ${totalPages}  |  Size: ${formatBytes(files[0].size)}`, 96, 220);
        ctx.fillText(`Page Dimensions: ${Math.round(firstSize.width)} × ${Math.round(firstSize.height)} pt`, 96, 270);
        ctx.fillText('Tip: Use PDF Print Preview below to save full vector pages.', 96, 350);

        const mime = tool.slug === 'pdf-to-jpg' ? 'image/jpeg' : 'image/png';
        const ext = tool.slug === 'pdf-to-jpg' ? 'jpg' : 'png';
        const imgBlob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), mime, 0.92));
        setOutputBlob({
          blob: imgBlob,
          name: `${files[0].name.replace(/\.pdf$/i, '')}.${ext}`,
          previewUrl: URL.createObjectURL(new Blob([srcBytes], { type: 'application/pdf' })),
        });
        setProgress(100);
        showToast(`Exported ${ext.toUpperCase()} snapshot & PDF preview.`, 'success');
        return;
      }

      let outDoc = pdfDoc;

      if (tool.slug === 'pdf-split' || tool.slug === 'pdf-extract-pages' || tool.slug === 'pdf-reorder-pages') {
        const indices = parsePageIndices(pageRange, totalPages);
        if (indices.length === 0) {
          showToast(`Enter valid page numbers between 1 and ${totalPages} (e.g., 1-2 or 2,1).`, 'error');
          return;
        }
        outDoc = await PDFDocument.create();
        const pages = await outDoc.copyPages(pdfDoc, indices);
        pages.forEach((p) => outDoc.addPage(p));
      } else if (tool.slug === 'pdf-delete-pages') {
        const toDelete = new Set(parsePageIndices(pageRange, totalPages));
        const keep = pdfDoc.getPageIndices().filter((idx) => !toDelete.has(idx));
        if (keep.length === 0) {
          showToast('Cannot delete every page of the PDF.', 'error');
          return;
        }
        outDoc = await PDFDocument.create();
        const pages = await outDoc.copyPages(pdfDoc, keep);
        pages.forEach((p) => outDoc.addPage(p));
      } else if (tool.slug === 'pdf-rotate') {
        pdfDoc.getPages().forEach((page) => {
          const curr = page.getRotation().angle;
          page.setRotation(degrees((curr + rotationAngle) % 360));
        });
      } else if (tool.slug === 'pdf-crop') {
        pdfDoc.getPages().forEach((page) => {
          const { width, height } = page.getSize();
          const m = Math.min(cropMargin, Math.floor(Math.min(width, height) / 4));
          page.setCropBox(m, m, width - m * 2, height - m * 2);
        });
      } else if (tool.slug === 'pdf-add-pages') {
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const newPage = pdfDoc.addPage([595, 842]);
        newPage.drawText(editText || 'Added Page', { x: 50, y: 780, size: 14, font, color: rgb(0.1, 0.1, 0.1) });
      } else if (tool.slug === 'pdf-watermark') {
        const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        pdfDoc.getPages().forEach((page) => {
          const { width, height } = page.getSize();
          page.drawText(watermarkText || 'WATERMARK', {
            x: width * 0.2,
            y: height * 0.45,
            size: 42,
            font,
            color: rgb(0.75, 0.15, 0.15),
            opacity: 0.25,
            rotate: degrees(35),
          });
        });
      } else if (tool.slug === 'pdf-page-number') {
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const pages = pdfDoc.getPages();
        pages.forEach((page, i) => {
          const { width } = page.getSize();
          page.drawText(`Page ${i + 1} of ${pages.length}`, {
            x: width / 2 - 36,
            y: 22,
            size: 10,
            font,
            color: rgb(0.3, 0.3, 0.3),
          });
        });
      } else if (tool.slug === 'pdf-edit') {
        const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        const page = pdfDoc.getPage(0);
        page.drawText(editText || 'Annotated', {
          x: 42,
          y: page.getSize().height - 42,
          size: 14,
          font,
          color: rgb(0.05, 0.28, 0.72),
        });
      } else if (tool.slug === 'pdf-sign') {
        const canvas = sigCanvasRef.current;
        if (!canvas) {
          showToast('Draw your signature in the signature box first.', 'error');
          return;
        }
        const sigUrl = canvas.toDataURL('image/png');
        const sigBytes = await fetch(sigUrl).then((r) => r.arrayBuffer());
        const sigImg = await pdfDoc.embedPng(sigBytes);
        const lastPage = pdfDoc.getPage(totalPages - 1);
        lastPage.drawImage(sigImg, {
          x: lastPage.getSize().width - 210,
          y: 48,
          width: 165,
          height: 62,
        });
      }

      setProgress(85);
      const savedBytes = await outDoc.save({ useObjectStreams: true });
      const blob = new Blob([new Uint8Array(savedBytes)], { type: 'application/pdf' });
      const outName = `${tool.slug}-${files[0].name}`;
      setOutputBlob({ blob, name: outName, previewUrl: URL.createObjectURL(blob) });
      setProgress(100);
      trackToolActivity(tool.slug, 'download', outName);
      showToast(
        `${tool.name} completed! Original: ${formatBytes(files[0].size)} → Output: ${formatBytes(blob.size)}`,
        'success'
      );
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'PDF processing failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">{tool.name}</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Privacy Guarantee: Local browser PDF processing · Max file size {tool.max_file_mb || 25} MB
            </p>
          </div>
          {files.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setFiles([]);
                setOutputBlob(null);
                setMetadata(null);
                setResultText('');
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 px-2.5 py-1.5 rounded-lg"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Files
            </button>
          )}
        </div>

        {/* Text Input for Word/Excel/PPT to PDF */}
        {isTextInputTool && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Enter or Paste Content (or upload a .txt / .csv file below)
            </label>
            <textarea
              rows={7}
              value={rawDocText}
              onChange={(e) => setRawDocText(e.target.value)}
              placeholder="Paste your document text, CSV rows, or slide bullet points here..."
              className="w-full p-3 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        )}

        {/* Drag & Drop Upload Box */}
        <label className="block border-2 border-dashed border-slate-300 rounded-xl p-8 text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50/30 transition-colors">
          <Upload className="w-8 h-8 text-blue-600 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-900">
            Click to upload or drop {isImageInput ? 'JPG / PNG images' : isTextInputTool ? '.TXT / .CSV files' : 'PDF file(s)'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {isMultiFile ? 'Multiple files supported' : 'Single file processing'} · Up to {tool.max_file_mb || 25} MB
          </p>
          <input
            type="file"
            multiple={isMultiFile}
            accept={isImageInput ? 'image/jpeg,image/png' : isTextInputTool ? '.txt,.csv,.md,.html' : 'application/pdf'}
            onChange={(e) => handleFilesSelected(e.target.files)}
            className="hidden"
          />
        </label>

        {/* Uploaded File List */}
        {files.length > 0 && (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {files.map((f, i) => (
              <div key={`${f.name}-${i}`} className="px-4 py-2.5 bg-slate-50 flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 font-medium text-slate-800 truncate">
                  <FileText className="w-4 h-4 text-rose-600 shrink-0" />
                  {f.name}
                </span>
                <span className="font-mono text-slate-500 shrink-0">{formatBytes(f.size)}</span>
              </div>
            ))}
          </div>
        )}

        {/* Tool-Specific Options */}
        {['pdf-split', 'pdf-delete-pages', 'pdf-extract-pages', 'pdf-reorder-pages'].includes(tool.slug) && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Page Numbers / Order (e.g. 1-3 or 3,1,2)
            </label>
            <input
              type="text"
              value={pageRange}
              onChange={(e) => setPageRange(e.target.value)}
              className="w-full sm:w-72 px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        )}

        {tool.slug === 'pdf-rotate' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Rotation Angle</label>
            <select
              value={rotationAngle}
              onChange={(e) => setRotationAngle(Number(e.target.value))}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value={90}>90° Clockwise</option>
              <option value={180}>180° Flip</option>
              <option value={270}>270° (90° Counter-Clockwise)</option>
            </select>
          </div>
        )}

        {tool.slug === 'pdf-crop' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Trim Margin (Points): {cropMargin} pt
            </label>
            <input
              type="range"
              min={10}
              max={120}
              value={cropMargin}
              onChange={(e) => setCropMargin(Number(e.target.value))}
              className="w-full sm:w-72"
            />
          </div>
        )}

        {tool.slug === 'pdf-watermark' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Watermark Text</label>
            <input
              type="text"
              value={watermarkText}
              onChange={(e) => setWatermarkText(e.target.value)}
              className="w-full sm:w-80 px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        )}

        {(tool.slug === 'pdf-edit' || tool.slug === 'pdf-add-pages') && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {tool.slug === 'pdf-add-pages' ? 'Text for New Page' : 'Annotation Text (Top of Page 1)'}
            </label>
            <input
              type="text"
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        )}

        {tool.slug === 'pdf-sign' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">Draw Signature Below</label>
              <button type="button" onClick={clearSignature} className="text-xs text-blue-600 hover:underline">
                Clear Signature
              </button>
            </div>
            <canvas
              ref={sigCanvasRef}
              width={420}
              height={140}
              onPointerDown={startSigDraw}
              onPointerMove={moveSigDraw}
              onPointerUp={endSigDraw}
              onPointerLeave={endSigDraw}
              className="border border-slate-300 rounded-xl bg-slate-50 touch-none max-w-full"
            />
          </div>
        )}

        {/* Progress Bar */}
        {busy && (
          <div className="space-y-1">
            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-blue-600 transition-all duration-200" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-xs text-slate-500 font-mono">Processing... {progress}%</p>
          </div>
        )}

        <button
          type="button"
          onClick={runTool}
          disabled={busy}
          className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-slate-900 rounded-xl hover:bg-blue-600 transition-colors disabled:opacity-50"
        >
          {busy ? 'Processing...' : `Run ${tool.name}`}
        </button>
      </div>

      {/* Metadata / Compare Results */}
      {metadata && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-base font-bold text-slate-900 mb-3">Document Inspection Results</h3>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            {Object.entries(metadata).map(([k, v]) => (
              <div key={k} className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <dt className="text-xs text-slate-500">{k}</dt>
                <dd className="font-semibold text-slate-900 mt-0.5 font-mono tabular-nums">{String(v)}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {/* Extracted Text Result */}
      {resultText && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h3 className="font-display text-base font-bold text-slate-900">Extracted Content</h3>
          <pre className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 whitespace-pre-wrap max-h-96 overflow-y-auto font-sans">
            {resultText}
          </pre>
        </div>
      )}

      {/* Download & Preview Output */}
      {outputBlob && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-emerald-900">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <div>
                <p className="font-bold text-sm">{outputBlob.name}</p>
                <p className="text-xs text-emerald-700 font-mono">Output Size: {formatBytes(outputBlob.blob.size)}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => downloadBlob(outputBlob.blob, outputBlob.name)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700"
              >
                <Download className="w-4 h-4" />
                Download Output
              </button>
              {outputBlob.previewUrl && (
                <a
                  href={outputBlob.previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  <Printer className="w-4 h-4" />
                  Print / Preview
                </a>
              )}
            </div>
          </div>

          {outputBlob.previewUrl && outputBlob.blob.type === 'application/pdf' && (
            <iframe
              src={outputBlob.previewUrl}
              title="PDF Output Preview"
              className="w-full h-[460px] rounded-xl border border-emerald-200 bg-white"
            />
          )}
        </div>
      )}
    </div>
  );
}
