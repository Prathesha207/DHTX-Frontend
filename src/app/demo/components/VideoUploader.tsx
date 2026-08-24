"use client";

import React, { useState, useRef } from "react";
import { UploadCloud, FileVideo, HardDrive, ArrowRight, X, AlertCircle, FolderSync } from "lucide-react";

interface VideoUploaderProps {
  onUploadFile: (file: File) => Promise<void>;
  onUploadLocalPath: (path: string) => Promise<void>;
  isUploading: boolean;
}

export const VideoUploader: React.FC<VideoUploaderProps> = ({
  onUploadFile,
  onUploadLocalPath,
  isUploading,
}) => {
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadMode, setUploadMode] = useState<"file" | "path">("file");
  const [localFilePath, setLocalFilePath] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const validateAndSetFile = (file: File) => {
    setErrorMsg(null);
    const validExtensions = ["mp4", "avi", "mov", "mkv", "webm", "m4v", "ts"];
    const ext = file.name.split(".").pop()?.toLowerCase();

    if (!ext || !validExtensions.includes(ext)) {
      setErrorMsg(`Unsupported video format (.${ext || "unknown"}). Supported: ${validExtensions.join(", ")}`);
      return;
    }

    setSelectedFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (uploadMode === "file") {
      if (!selectedFile) {
        setErrorMsg("Please select a video file first.");
        return;
      }
      try {
        await onUploadFile(selectedFile);
      } catch (err: any) {
        setErrorMsg(err.message || "Failed to upload video");
      }
    } else {
      const trimmed = localFilePath.trim();
      if (!trimmed) {
        setErrorMsg("Please enter a local file or folder path.");
        return;
      }
      try {
        await onUploadLocalPath(trimmed);
      } catch (err: any) {
        setErrorMsg(err.message || "Failed to start inference for path");
      }
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  return (
    <div className="w-full max-w-3xl mx-auto">
      {/* Mode Selector Tabs */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-semibold text-white tracking-tight">Upload Diagnostic Video</h2>
          <p className="text-xs text-slate-400">Select a video file or folder for automatic YOLO & UNet++ inspection</p>
        </div>

        <div className="flex glass-panel p-1 rounded-xl text-xs">
          <button
            type="button"
            onClick={() => {
              setUploadMode("file");
              setErrorMsg(null);
            }}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all duration-200 flex items-center space-x-1.5 ${
              uploadMode === "file"
                ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>Browser Upload</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setUploadMode("path");
              setErrorMsg(null);
            }}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all duration-200 flex items-center space-x-1.5 ${
              uploadMode === "path"
                ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>Local File or Folder</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-4 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center space-x-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {uploadMode === "file" ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            ref={inputRef}
            type="file"
            accept="video/*,.mp4,.avi,.mov,.mkv,.webm"
            className="hidden"
            onChange={handleChange}
            disabled={isUploading}
          />

          {!selectedFile ? (
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
              className={`relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-300 ${
                dragActive
                  ? "border-blue-500 bg-blue-500/10 shadow-lg shadow-blue-500/10 scale-[1.01]"
                  : "border-slate-800 hover:border-slate-700 bg-slate-900/40 hover:bg-slate-900/60"
              }`}
            >
              <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mb-4 text-blue-400">
                <UploadCloud className="w-7 h-7" />
              </div>
              <p className="text-sm font-medium text-slate-200 mb-1">
                Click or drag & drop video file here
              </p>
              <p className="text-xs text-slate-400 mb-4">
                Supports MP4, AVI, MOV, MKV, WebM up to 2GB
              </p>
              <div className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700 text-xs text-slate-300">
                <span>Browse Local Computer</span>
              </div>
            </div>
          ) : (
            <div className="p-5 rounded-2xl glass-card relative">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3.5">
                  <div className="w-12 h-12 rounded-xl bg-blue-600/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
                    <FileVideo className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white max-w-md truncate">{selectedFile.name}</p>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">{formatFileSize(selectedFile.size)}</p>
                  </div>
                </div>

                {!isUploading && (
                  <button
                    type="button"
                    onClick={() => setSelectedFile(null)}
                    className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="mt-5 flex justify-end">
                <button
                  type="submit"
                  disabled={isUploading}
                  className={`w-full sm:w-auto px-6 py-2.5 rounded-xl font-medium text-sm flex items-center justify-center space-x-2 transition-all duration-200 ${
                    isUploading
                      ? "bg-blue-600/50 text-blue-200 cursor-not-allowed"
                      : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 cursor-pointer"
                  }`}
                >
                  {isUploading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Starting Inference...</span>
                    </>
                  ) : (
                    <>
                      <span>Start Diagnostic Inference</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </form>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="p-5 rounded-2xl glass-card space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Local Video File or Folder Path
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="e.g. E:\mint-web\DHTX\Videos or E:\mint-web\DHTX\Videos\sample.mp4"
                  value={localFilePath}
                  onChange={(e) => setLocalFilePath(e.target.value)}
                  disabled={isUploading}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>
              <div className="flex items-center space-x-2 text-[11px] text-slate-400 mt-2">
                <FolderSync className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span>Pass a single video or a folder of 100+ videos. All clips automatically start inference in sequence.</span>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isUploading || !localFilePath.trim()}
                className={`w-full sm:w-auto px-6 py-2.5 rounded-xl font-medium text-sm flex items-center justify-center space-x-2 transition-all duration-200 ${
                  isUploading || !localFilePath.trim()
                    ? "bg-blue-600/40 text-slate-400 cursor-not-allowed"
                    : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 cursor-pointer"
                }`}
              >
                {isUploading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Starting Inference...</span>
                  </>
                ) : (
                  <>
                    <span>Start Diagnostic Inference</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};
