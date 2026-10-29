import React, { useState, useEffect } from "react";
import {
  X,
  Download,
  ExternalLink,
  FileText,
  FileImage,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Loader2,
  AlertCircle
} from "lucide-react";
import { uploadService } from "../../services/uploadService";

export const FilePreviewModal = ({ isOpen, onClose, file }) => {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setZoom(1);
      setRotation(0);
      setLoading(true);
      setError(false);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen, file]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !file) return null;

  // Resolve file details whether passed from backend Document or frontend upload state
  const fileName = file.originalName || file.name || "Medical Document";
  const fileIdOrName = file._id || file.storedName || file.filename || file.path;
  const directUrl = file.preview || (file.url ? file.url : uploadService.getFileUrl(fileIdOrName));

  const isPdf =
    file.mimeType === "application/pdf" ||
    file.type === "application/pdf" ||
    fileName.toLowerCase().endsWith(".pdf");

  const isImage =
    file.mimeType?.startsWith("image/") ||
    file.type?.startsWith("image/") ||
    /\.(jpg|jpeg|png|webp|svg|gif|bmp)$/i.test(fileName);

  const formattedSize =
    typeof file.size === "number"
      ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
      : file.size || "Unknown size";

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 0.25, 0.5));
  const handleRotate = () => setRotation((prev) => (prev + 90) % 360);

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-5xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[95vh] text-white">
        {/* MODAL HEADER */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800/80 bg-slate-900/90 shrink-0">
          <div className="flex items-center gap-3 min-w-0 pr-4">
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0 border border-blue-500/20">
              {isPdf ? <FileText className="w-5 h-5 text-red-400" /> : <FileImage className="w-5 h-5 text-blue-400" />}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white truncate max-w-md sm:max-w-xl" title={fileName}>
                {fileName}
              </h3>
              <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                {file.category && (
                  <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-semibold text-[10px]">
                    {file.category}
                  </span>
                )}
                <span>•</span>
                <span>{formattedSize}</span>
                {file.uploadedAt && (
                  <>
                    <span>•</span>
                    <span>{new Date(file.uploadedAt).toLocaleDateString("en-IN")}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* ACTION BUTTONS & CONTROLS */}
          <div className="flex items-center gap-2 shrink-0">
            {isImage && (
              <div className="hidden sm:flex items-center gap-1 bg-slate-800/70 rounded-lg p-1 border border-slate-700/60 mr-2">
                <button
                  type="button"
                  onClick={handleZoomOut}
                  className="p-1.5 text-slate-300 hover:text-white rounded-md hover:bg-slate-700/60 transition-colors"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-[11px] font-mono px-1.5 text-slate-400">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={handleZoomIn}
                  className="p-1.5 text-slate-300 hover:text-white rounded-md hover:bg-slate-700/60 transition-colors"
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleRotate}
                  className="p-1.5 text-slate-300 hover:text-white rounded-md hover:bg-slate-700/60 transition-colors ml-1 border-l border-slate-700"
                  title="Rotate 90°"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
              </div>
            )}

            <a
              href={directUrl}
              target="_blank"
              rel="noreferrer"
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all border border-slate-700/80 flex items-center gap-1.5 text-xs font-semibold"
              title="Open in new tab"
            >
              <ExternalLink className="w-4 h-4" />
              <span className="hidden md:inline">Open in Tab</span>
            </a>

            <a
              href={directUrl}
              download={fileName}
              className="p-2 rounded-xl bg-gradient-to-r from-[#0a6cf0] to-[#0095ff] hover:opacity-90 text-white transition-all shadow-md flex items-center gap-1.5 text-xs font-semibold"
              title="Download File"
            >
              <Download className="w-4 h-4" />
              <span className="hidden md:inline">Download</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors ml-1"
              title="Close (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* MODAL BODY / PREVIEW CONTAINER */}
        <div className="relative flex-1 bg-slate-950 flex items-center justify-center overflow-auto p-4 min-h-[50vh] max-h-[82vh]">
          {loading && !error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-400 z-10 bg-slate-950/60">
              <Loader2 className="w-8 h-8 animate-spin text-[#0a6cf0]" />
              <span className="text-xs">Loading document preview...</span>
            </div>
          )}

          {error ? (
            <div className="flex flex-col items-center justify-center text-center p-8 max-w-md gap-3">
              <div className="w-14 h-14 rounded-2xl bg-red-500/10 text-red-400 flex items-center justify-center border border-red-500/20">
                <AlertCircle className="w-7 h-7" />
              </div>
              <h4 className="text-sm font-bold text-white">Preview Not Available</h4>
              <p className="text-xs text-slate-400">
                The file could not be rendered directly in the viewer. You can open it in a new window or download it.
              </p>
              <div className="flex items-center gap-2 mt-2">
                <a
                  href={directUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white border border-slate-700"
                >
                  Open in New Tab
                </a>
                <a
                  href={directUrl}
                  download={fileName}
                  className="px-4 py-2 rounded-xl bg-[#0a6cf0] hover:bg-blue-600 text-xs font-bold text-white"
                >
                  Download File
                </a>
              </div>
            </div>
          ) : isPdf ? (
            <iframe
              src={directUrl}
              title={fileName}
              onLoad={() => setLoading(false)}
              onError={() => {
                setLoading(false);
                setError(true);
              }}
              className="w-full h-[76vh] rounded-lg border border-slate-800 bg-white"
            />
          ) : isImage ? (
            <div className="w-full h-full flex items-center justify-center overflow-auto p-2">
              <img
                src={directUrl}
                alt={fileName}
                onLoad={() => setLoading(false)}
                onError={() => {
                  setLoading(false);
                  setError(true);
                }}
                style={{
                  transform: `scale(${zoom}) rotate(${rotation}deg)`,
                  transition: "transform 0.2s ease-in-out",
                  maxHeight: "76vh",
                  maxWidth: "100%",
                }}
                className="object-contain rounded-lg shadow-2xl select-none"
              />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center p-8 max-w-md gap-3">
              <div className="w-16 h-16 rounded-2xl bg-blue-500/10 text-blue-400 flex items-center justify-center border border-blue-500/20">
                <FileText className="w-8 h-8" />
              </div>
              <h4 className="text-sm font-bold text-white">{fileName}</h4>
              <p className="text-xs text-slate-400">
                This document format ({file.mimeType || "Binary"}) is best viewed by opening or downloading.
              </p>
              <a
                href={directUrl}
                download={fileName}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0a6cf0] to-[#0095ff] text-xs font-bold text-white shadow-lg mt-2 inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" /> Download File ({formattedSize})
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FilePreviewModal;