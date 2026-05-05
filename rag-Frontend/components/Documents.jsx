import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";

const Documents = ({ sessions, setSessions, activeId, onSelect, onNewChat, onDelete }) => {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingFile, setDeletingFile] = useState(null);
  const [deletingAll, setDeletingAll] = useState(false);
  const [message, setMessage] = useState(null); // { text, type: "success" | "error" }
  const navigate = useNavigate();

  const fetchFiles = async () => {
    try {
      const res = await fetch("http://127.0.0.1:8000/files");
      const data = await res.json();
      setFiles(data.files || []);
    } catch (e) {
      showMessage("Could not fetch files", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  const showMessage = (text, type = "success") => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 3000);
  };

  const deleteFile = async (filename) => {
    setDeletingFile(filename);
    try {
      const res = await fetch(`http://127.0.0.1:8000/files/${encodeURIComponent(filename)}`, {
        method: "DELETE"
      });
      const data = await res.json();
      if (res.ok) {
        setFiles(prev => prev.filter(f => f !== filename));
        // Clear cached bubbles for this file
        localStorage.removeItem(`qnar_bubbles_${filename}`);
        showMessage(`${filename} deleted`, "success");
      } else {
        showMessage(data.detail || "Delete failed", "error");
      }
    } catch (e) {
      showMessage("Could not delete file", "error");
    } finally {
      setDeletingFile(null);
    }
  };

  const deleteAll = async () => {
    setDeletingAll(true);
    try {
      const res = await fetch("http://127.0.0.1:8000/files", { method: "DELETE" });
      const data = await res.json();
      if (res.ok) {
        setFiles([]);
        // Clear all bubble caches
        Object.keys(localStorage)
          .filter(k => k.startsWith("qnar_bubbles_"))
          .forEach(k => localStorage.removeItem(k));
        showMessage("All files deleted", "success");
      } else {
        showMessage(data.detail || "Delete failed", "error");
      }
    } catch (e) {
      showMessage("Could not delete files", "error");
    } finally {
      setDeletingAll(false);
    }
  };

  const getFileIcon = (filename) => {
    if (filename.endsWith(".pdf")) return (
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-red-400">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
      </svg>
    );
    if (filename.endsWith(".docx")) return (
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-blue-400">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
      </svg>
    );
    return (
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[#9ca3af]">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
      </svg>
    );
  };

  return (
    <div className="flex h-screen bg-[#16171d]">
      <Sidebar
        sessions={sessions}
        activeId={activeId}
        onSelect={onSelect}
        onNewChat={onNewChat}
        onDelete={onDelete}
      />

      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Top bar */}
        <div className="border-b border-[#2e303a] px-8 py-4 shrink-0 flex items-center justify-between">
          <div>
            <h1 className="text-white font-semibold text-lg">Documents</h1>
            <p className="text-[#6b7280] text-xs mt-0.5">
              {files.length} {files.length === 1 ? "file" : "files"} in knowledge base
            </p>
          </div>
          {files.length > 0 && (
            <button
              onClick={deleteAll}
              disabled={deletingAll}
              className="px-3 py-1.5 text-xs rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer disabled:opacity-50"
            >
              {deletingAll ? "Clearing..." : "Clear All"}
            </button>
          )}
        </div>

        {/* Toast message */}
        {message && (
          <div className={`mx-8 mt-4 px-4 py-2 rounded-lg text-xs ${
            message.type === "success"
              ? "bg-emerald-900/20 border border-emerald-500/30 text-emerald-400"
              : "bg-red-900/20 border border-red-500/30 text-red-400"
          }`}>
            {message.text}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-8 py-6">

          {/* Loading */}
          {loading && (
            <div className="flex items-center justify-center h-full text-[#6b7280]">
              <p className="text-sm">Loading files...</p>
            </div>
          )}

          {/* Empty state */}
          {!loading && files.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-[#6b7280]">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="mb-4 opacity-40">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
              </svg>
              <p className="text-lg font-medium text-[#9ca3af]">No documents uploaded</p>
              <p className="text-sm mt-1">Upload files from the chat to get started</p>
              <button
                onClick={() => navigate("/")}
                className="mt-6 px-5 py-2 rounded-lg border border-[#2e303a] text-[#9ca3af] hover:text-white hover:bg-[#2e303a] text-sm transition-colors cursor-pointer"
              >
                ← Go to Chat
              </button>
            </div>
          )}

          {/* File list */}
          {!loading && files.length > 0 && (
            <div className="flex flex-col gap-2 max-w-2xl">
              {files.map((file) => (
                <div
                  key={file}
                  className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#1f2028] border border-[#2e303a] hover:border-[#3a3c47] transition-colors"
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    {getFileIcon(file)}
                    <span className="text-[#e5e7eb] text-sm truncate">{file}</span>
                  </div>
                  <button
                    onClick={() => deleteFile(file)}
                    disabled={deletingFile === file}
                    className="ml-4 px-3 py-1 rounded-lg text-xs text-[#6b7280] hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    {deletingFile === file ? "Deleting..." : "Delete"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Documents;