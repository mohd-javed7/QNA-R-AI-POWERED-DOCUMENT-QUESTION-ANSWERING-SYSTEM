import Inputbar from "./inputbar";
import Sidebar from "./Sidebar";
import { useRef, useEffect, useState } from "react";

const FileIcon = ({ size = 10 }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
  </svg>
);

const Chatbox = ({ sessions, setSessions, activeId, onSelect }) => {
  const bottomRef = useRef(null);
  const [speakingIndex, setSpeakingIndex] = useState(null);
  const [voices, setVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState(null);
  const [openVoiceMenu, setOpenVoiceMenu] = useState(null);
  const inputbarRef = useRef(null);

  useEffect(() => {
    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      if (available.length > 0) {
        setVoices(available);
        const englishVoice = available.find(v => v.lang.startsWith("en"));
        setSelectedVoice(englishVoice || available[0]);
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, []);

  useEffect(() => {
    const handleClick = () => setOpenVoiceMenu(null);
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  const speak = (text, index) => {
    if (speakingIndex === index) {
      window.speechSynthesis.cancel();
      setSpeakingIndex(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    if (selectedVoice) utterance.voice = selectedVoice;
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.onend = () => setSpeakingIndex(null);
    utterance.onerror = () => setSpeakingIndex(null);
    setSpeakingIndex(index);
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    localStorage.setItem("qnar_sessions", JSON.stringify(sessions));
  }, [sessions]);

  useEffect(() => {
    localStorage.setItem("qnar_active_id", JSON.stringify(activeId));
  }, [activeId]);

  useEffect(() => {
    window.speechSynthesis.cancel();
    setSpeakingIndex(null);
  }, [activeId]);

  const activeSession = sessions.find(s => s.id === activeId);
  const messages = activeSession?.messages || [];

  const setMessages = (updater) => {
    setSessions(prev => prev.map(s =>
      s.id === activeId
        ? { ...s, messages: typeof updater === "function" ? updater(s.messages) : updater }
        : s
    ));
  };

  const handleFirstMessage = (text) => {
    setSessions(prev => prev.map(s =>
      s.id === activeId && s.title === "New Chat"
        ? { ...s, title: text.slice(0, 28) + (text.length > 28 ? "..." : "") }
        : s
    ));
  };

  const handleNewChat = () => {
    const newId = Date.now();
    setSessions(prev => [...prev, { id: newId, title: "New Chat", messages: [] }]);
    onSelect(newId);
  };

  const handleDeleteSession = (id) => {
    setSessions(prev => {
      const updated = prev.filter(s => s.id !== id);
      if (updated.length === 0) {
        const newSession = { id: Date.now(), title: "New Chat", messages: [] };
        onSelect(newSession.id);
        return [newSession];
      }
      if (id === activeId) onSelect(updated[updated.length - 1].id);
      return updated;
    });
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="flex h-screen bg-[#16171d]">
      <Sidebar
        sessions={sessions}
        activeId={activeId}
        onSelect={onSelect}
        onNewChat={handleNewChat}
        onDelete={handleDeleteSession}
      />
      <div className="flex-1 flex flex-col items-center overflow-hidden">
        <div className="flex-1 w-full max-w-4xl p-4 text-white overflow-y-auto">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-[#6b7280]">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="mb-4 opacity-40">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
              <p className="text-lg font-medium">Upload a document to get started</p>
              <p className="text-sm mt-1">Supports TXT, PDF, DOCX</p>
            </div>
          )}
          {messages.map((msg, index) => (
            <div
              key={index}
              className={`flex flex-col mb-3 ${msg.sender === "user" ? "items-end" : "items-start"}`}
            >
              <div className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"} w-full`}>
                {msg.sender === "bot" && (
                  <div className="w-8 h-8 rounded-full bg-[#1f2028] flex items-center justify-center text-white text-xs mr-2 mt-1 shrink-0">
                    Q
                  </div>
                )}
                <div
                  className={`px-4 py-2 rounded-2xl max-w-md text-sm leading-relaxed ${msg.sender === "user"
                      ? "bg-[#2e303a] text-white rounded-br-sm"
                      : "bg-[#1f2028] text-[#e5e7eb] rounded-bl-sm"
                    }`}
                >
                  {msg.text}
                </div>

                {/* Inline voice badge + speak button */}
                {msg.sender === "bot" && msg.text !== "Thinking..." && msg.text !== "Fetching URL..." && (
                  <div className="ml-2 mt-1 flex items-center gap-1 self-start shrink-0 relative">
                    <div className="relative">
                      <button
                        onClick={(e) => { e.stopPropagation(); setOpenVoiceMenu(openVoiceMenu === index ? null : index); }}
                        title="Change voice"
                        className="text-[#4b5563] hover:text-[#9ca3af] text-xs cursor-pointer transition-colors px-1.5 py-0.5 rounded bg-[#2e303a] hover:bg-[#3a3c47] border border-[#3a3c47]"
                      >
                        {selectedVoice?.lang || "en"}
                      </button>
                      {openVoiceMenu === index && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute bottom-7 left-0 bg-[#1f2028] border border-[#2e303a] rounded-xl shadow-2xl z-50 w-56 max-h-48 overflow-y-auto"
                        >
                          <p className="text-[#4b5563] text-xs px-3 py-2 border-b border-[#2e303a]">Select Voice</p>
                          {voices.filter(v => v.lang.startsWith("en")).map(v => (
                            <button
                              key={v.name}
                              onClick={() => { setSelectedVoice(v); setOpenVoiceMenu(null); }}
                              className={`w-full text-left px-3 py-1.5 text-xs transition-colors cursor-pointer ${selectedVoice?.name === v.name
                                  ? "text-white bg-[#2e303a]"
                                  : "text-[#9ca3af] hover:bg-[#2e303a] hover:text-white"
                                }`}
                            >
                              <span className="block truncate">{v.name}</span>
                              <span className="text-[#4b5563] text-xs">{v.lang}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => speak(msg.text, index)}
                      title={speakingIndex === index ? "Stop" : "Read aloud"}
                      className="w-6 h-6 flex items-center justify-center text-[#6b7280] hover:text-white transition-colors cursor-pointer"
                    >
                      {speakingIndex === index ? (
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                          <rect x="4" y="4" width="16" height="16" rx="2" />
                        </svg>
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                          <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                          <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                        </svg>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {/* Sources */}
              {msg.sender === "bot" && msg.sources && msg.sources.length > 0 && (
                <div className="flex items-center gap-1.5 mt-1.5 ml-10 flex-wrap">
                  <span className="text-[#4b5563] text-xs">Sources:</span>
                  {msg.sources.map((source, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded-full bg-[#2e303a] text-[#9ca3af] text-xs border border-[#3a3c47] flex items-center gap-1"
                    >
                      <FileIcon size={10} />
                      {source}
                    </span>
                  ))}
                </div>
              )}

              {/* Follow-up questions */}
              {msg.sender === "bot" && msg.followups && msg.followups.length > 0 && (
                <div className="flex flex-col gap-1.5 mt-2 ml-10">
                  {msg.followups.map((q, i) => (
                    <button
                      key={i}
                      onClick={() => inputbarRef.current?.triggerQuery(q)}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs bg-[#2e303a] text-[#9ca3af] hover:text-white hover:bg-[#3a3c47] border border-[#3a3c47] transition-colors cursor-pointer text-left w-fit"
                    >
                      <span className="text-[#4b5563] font-medium shrink-0">{i + 1}.</span>
                      {q}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        <div className="w-full max-w-3xl px-4 pb-4">
          <Inputbar
            ref={inputbarRef}
            Setmessages={setMessages}
            onFirstMessage={handleFirstMessage}
            hasMessages={messages.length > 0}
          />
        </div>
      </div>
    </div>
  );
};

export default Chatbox;