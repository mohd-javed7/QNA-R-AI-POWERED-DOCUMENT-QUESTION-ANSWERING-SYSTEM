import './App.css'
import { useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Chatbox from '../components/chatbox'
import ConceptExtraction from '../components/ConceptExtraction'
import Documents from '../components/Documents'

function App() {
  const [sessions, setSessions] = useState(() => {
    const saved = localStorage.getItem("qnar_sessions");
    return saved ? JSON.parse(saved) : [{ id: Date.now(), title: "New Chat", messages: [] }];
  });

  const [activeId, setActiveId] = useState(() => {
    const saved = localStorage.getItem("qnar_active_id");
    return saved ? JSON.parse(saved) : sessions[0]?.id;
  });

  // Defined here so BOTH Chatbox and ConceptExtraction can use them via sharedProps
  const handleNewChat = () => {
    const newId = Date.now();
    setSessions(prev => [...prev, { id: newId, title: "New Chat", messages: [] }]);
    setActiveId(newId);
  };

  const handleDeleteSession = (id) => {
    setSessions(prev => {
      const updated = prev.filter(s => s.id !== id);
      if (updated.length === 0) {
        const newSession = { id: Date.now(), title: "New Chat", messages: [] };
        setActiveId(newSession.id);
        return [newSession];
      }
      if (id === activeId) setActiveId(updated[updated.length - 1].id);
      return updated;
    });
  };

  const sharedProps = {
    sessions,
    setSessions,
    activeId,
    onSelect: setActiveId,
    onNewChat: handleNewChat,
    onDelete: handleDeleteSession
  };

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Chatbox {...sharedProps} />} />
        <Route path="/concepts" element={<ConceptExtraction {...sharedProps} />} />
        <Route path="/documents" element={<Documents {...sharedProps} />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App