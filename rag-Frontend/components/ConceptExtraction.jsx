import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";

const ConceptExtraction = ({ sessions, setSessions, activeId, onSelect, onNewChat, onDelete }) => {
  const [bubbles, setBubbles] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchFiles = async () => {
      try {
        const res = await fetch("http://127.0.0.1:8000/files");
        const data = await res.json();
        setFiles(data.files);
        if (data.files.length > 0) setSelectedFile(data.files[0]);
      } catch (e) {
        console.error("Could not fetch files");
      }
    };
    fetchFiles();
  }, []);

  useEffect(() => {
    if (selectedFile === null) return;
    try {
      const key = `qnar_bubbles_${selectedFile}`;
      const saved = localStorage.getItem(key);
      if (saved) setBubbles(JSON.parse(saved));
      else setBubbles([]);
    } catch (e) {
      setBubbles([]);
    }
  }, [selectedFile]);

  const extractConcepts = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("http://127.0.0.1:8000/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: selectedFile || null }),
      });
      const data = await res.json();
      if (!data.concepts) throw new Error("No concepts returned");
      setBubbles(data.concepts);
      const key = `qnar_bubbles_${selectedFile || "all"}`;
      localStorage.setItem(key, JSON.stringify(data.concepts));
    } catch (err) {
      console.log("Extract error:", err);
      setError("Extraction failed — Gemini returned an unexpected response.");
    } finally {
      setLoading(false);
    }
  };

  const clearBubbles = () => {
    setBubbles([]);
    const key = `qnar_bubbles_${selectedFile || "all"}`;
    localStorage.removeItem(key);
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
        <div className="border-b border-[#2e303a] px-8 py-4 shrink-0">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-white font-semibold text-lg">Knowledge Bubbles</h1>
              <p className="text-[#6b7280] text-xs mt-0.5">
                Key concepts extracted from your uploaded documents
              </p>
            </div>
            <div className="flex gap-2">
              {bubbles.length > 0 && (
                <button
                  onClick={clearBubbles}
                  className="px-3 py-1.5 text-xs rounded-lg border border-[#2e303a] text-[#6b7280] hover:text-red-400 hover:border-red-400/40 transition-colors cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                onClick={extractConcepts}
                disabled={loading || files.length === 0}
                className="px-4 py-1.5 text-xs rounded-lg bg-[#2e303a] hover:bg-[#3a3c47] text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                {loading ? "Extracting..." : bubbles.length > 0 ? "Re-extract" : "Extract Concepts"}
              </button>
            </div>
          </div>

          {/* File selector */}
          {files.length > 0 && (
            <div className="flex items-center gap-2 mt-3">
              <span className="text-[#4b5563] text-xs shrink-0">Source:</span>
              <div className="flex gap-1 flex-wrap">
                {files.map(file => (
                  <button
                    key={file}
                    onClick={() => setSelectedFile(file)}
                    className={`px-3 py-1 rounded-full text-xs transition-colors cursor-pointer border ${
                      selectedFile === file
                        ? "bg-[#2e303a] text-white border-[#3a3c47]"
                        : "text-[#6b7280] border-[#2e303a] hover:text-white hover:bg-[#2e303a]"
                    }`}
                  >
                    📄 {file}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Main content */}
        <div className="flex-1 overflow-y-auto px-8 py-6">

          {/* Error state — with retry button */}
          {error && !loading && (
            <div className="mb-4 px-4 py-3 rounded-lg bg-[#2e303a] border border-[#3a3c47] text-[#9ca3af] text-sm flex items-center justify-between">
              <span>{error}</span>
              <button
                onClick={extractConcepts}
                className="ml-4 px-3 py-1 rounded-lg bg-[#3a3c47] hover:bg-[#44464f] text-white text-xs cursor-pointer transition-colors shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          {/* Empty state */}
          {bubbles.length === 0 && !loading && !error && (
            <div className="flex flex-col items-center justify-center h-full text-[#6b7280]">
              <div className="text-6xl mb-4">⬡</div>
              <p className="text-lg font-medium text-[#9ca3af]">No concepts extracted yet</p>
              <p className="text-sm mt-1">
                {files.length === 0
                  ? "Upload a document in chat first"
                  : `Extract concepts from ${selectedFile}`}
              </p>
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => navigate("/")}
                  className="px-5 py-2 rounded-lg border border-[#2e303a] text-[#9ca3af] hover:text-white hover:bg-[#2e303a] text-sm transition-colors cursor-pointer"
                >
                  ← Go to Chat
                </button>
                {files.length > 0 && (
                  <button
                    onClick={extractConcepts}
                    className="px-5 py-2 rounded-lg bg-[#2e303a] hover:bg-[#3a3c47] text-white text-sm transition-colors cursor-pointer"
                  >
                    Extract Now
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Loading state */}
          {loading && (
            <div className="flex flex-col items-center justify-center h-full text-[#6b7280]">
              <div className="text-5xl mb-4 animate-pulse">⬡</div>
              <p className="text-sm">Extracting concepts from {selectedFile}...</p>
              <p className="text-xs mt-2 text-[#4b5563]">This may take a few seconds</p>
            </div>
          )}

          {/* Bubble grid */}
          {!loading && bubbles.length > 0 && (
            <>
              <p className="text-[#4b5563] text-xs mb-4">
                {bubbles.length} concepts from {selectedFile} — click to expand
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {bubbles.map((bubble, i) => (
                  <div
                    key={i}
                    onClick={() => setSelected(bubble)}
                    className="rounded-2xl border border-[#2e303a] bg-[#1f2028] p-5 cursor-pointer transition-all duration-200 hover:bg-[#2e303a] hover:border-[#3a3c47] hover:scale-[1.01] hover:shadow-lg"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-2 h-2 rounded-full bg-[#6b7280] shrink-0" />
                      <h3 className="font-semibold text-sm text-[#e5e7eb]">{bubble.title}</h3>
                    </div>
                    <p className="text-[#6b7280] text-xs leading-relaxed">{bubble.description}</p>
                    <p className="text-xs mt-3 text-[#4b5563]">Click to expand →</p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Detail popup */}
      {selected && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 px-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-[#1f2028] border border-[#2e303a] rounded-2xl p-6 max-w-md w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-[#6b7280]" />
                <h2 className="text-white font-semibold text-base">{selected.title}</h2>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="text-[#6b7280] hover:text-white transition-colors cursor-pointer text-sm"
              >
                ✕
              </button>
            </div>
            <p className="text-[#9ca3af] text-sm leading-relaxed">{selected.description}</p>
            <div className="mt-4 pt-4 border-t border-[#2e303a]">
              <p className="text-[#6b7280] text-xs leading-relaxed">{selected.detail}</p>
            </div>
            <button
              onClick={() => { navigate("/"); setSelected(null); }}
              className="mt-5 w-full px-4 py-2 rounded-lg bg-[#2e303a] hover:bg-[#3a3c47] text-white text-xs transition-colors cursor-pointer"
            >
              Ask about this in chat →
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ConceptExtraction;