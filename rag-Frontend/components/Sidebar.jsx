import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

const Sidebar = ({ sessions, activeId, onSelect, onNewChat, onDelete }) => {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const onConceptsPage = location.pathname === "/concepts";
  const onDocumentsPage = location.pathname === "/documents";

  return (
    <div className={`bg-[#1f2028] border-r border-[#2e303a] hidden md:flex flex-col h-full transition-all duration-300 ${collapsed ? "w-16" : "w-64"}`}>

      {/* Header */}
      <div className={`p-3 border-b border-[#2e303a] flex ${collapsed ? "flex-col items-center gap-3" : "flex-col gap-3"}`}>

        {/* Logo + collapse button */}
        <div className={`flex items-center ${collapsed ? "justify-center" : "justify-between"}`}>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-[#24262e] rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0">Q</div>
            {!collapsed && <span className="text-white font-semibold text-sm">QNA-R</span>}
          </div>
          {!collapsed && (
            <button
              onClick={() => setCollapsed(true)}
              className="text-[#6b7280] hover:text-white transition-colors cursor-pointer text-sm p-1 rounded hover:bg-[#2e303a]"
              title="Collapse sidebar"
            >
              &#60;
            </button>
          )}
        </div>

        {/* New Chat button */}
        <button
          onClick={() => { onNewChat(); navigate("/"); }}
          className={`flex items-center justify-center gap-2 rounded-lg bg-[#2e303a] hover:bg-[#292b34] text-white text-sm transition-colors cursor-pointer ${collapsed ? "w-10 h-10" : "w-full px-3 py-2"}`}
          title="New Chat"
        >
          <span className="text-lg leading-none">+</span>
          {!collapsed && "New Chat"}
        </button>

        {/* Knowledge Bubbles button */}
        <button
          onClick={() => navigate(onConceptsPage ? "/" : "/concepts")}
          className={`flex items-center justify-center gap-2 rounded-lg border border-[#2e303a] text-sm transition-colors cursor-pointer
            ${onConceptsPage ? "bg-[#2e303a] text-white" : "text-[#9ca3af] hover:bg-[#2e303a] hover:text-white"}
            ${collapsed ? "w-10 h-10" : "w-full px-3 py-2"}`}
          title="Knowledge Bubbles"
        >
          <span className="text-base leading-none">⬡</span>
          {!collapsed && "Knowledge Bubbles"}
        </button>

        {/* Documents button */}
        <button
          onClick={() => navigate(onDocumentsPage ? "/" : "/documents")}
          className={`flex items-center justify-center gap-2 rounded-lg border border-[#2e303a] text-sm transition-colors cursor-pointer
            ${onDocumentsPage ? "bg-[#2e303a] text-white" : "text-[#9ca3af] hover:bg-[#2e303a] hover:text-white"}
            ${collapsed ? "w-10 h-10" : "w-full px-3 py-2"}`}
          title="Documents"
        >
          <span className="text-base leading-none">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="16" y1="13" x2="8" y2="13"/>
              <line x1="16" y1="17" x2="8" y2="17"/>
              <polyline points="10 9 9 9 8 9"/>
            </svg>
          </span>
          {!collapsed && "Documents"}
        </button>
      </div>

      {/* Sessions list */}
      <div className="flex-1 overflow-y-auto p-2">
        {!collapsed && (
          <p className="text-[#6b7280] text-xs font-medium px-2 mb-2 uppercase tracking-wide">Recent</p>
        )}
        {sessions.slice().reverse().map(session => (
          <div
            key={session.id}
            onClick={() => { onSelect(session.id); navigate("/"); }}
            title={collapsed ? session.title : ""}
            className={`group flex items-center justify-between rounded-lg mb-1 cursor-pointer transition-colors ${
              session.id === activeId && !onConceptsPage && !onDocumentsPage
                ? "bg-[#2e303a] text-white"
                : "text-[#9ca3af] hover:bg-[#2e303a] hover:text-white"
            } ${collapsed ? "px-0 py-2 justify-center" : "px-3 py-2"}`}
          >
            <div className={`flex items-center gap-2 overflow-hidden ${collapsed ? "justify-center w-full" : ""}`}>
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
</svg>
              {!collapsed && <span className="text-sm truncate">{session.title}</span>}
            </div>
            {!collapsed && (
              <button
                onClick={(e) => { e.stopPropagation(); onDelete(session.id); }}
                className="opacity-0 group-hover:opacity-100 text-[#6b7280] hover:text-red-400 text-xs px-1 transition-opacity cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-[#2e303a] flex justify-center">
        {collapsed ? (
          <button
            onClick={() => setCollapsed(false)}
            className="text-[#6b7280] hover:text-white transition-colors cursor-pointer text-sm p-1 rounded hover:bg-[#2e303a]"
            title="Expand sidebar"
          >
            &#62;
          </button>
        ) : (
          <p className="text-[#4b5563] text-xs text-center">QNA-R · RAG Document AI</p>
        )}
      </div>
    </div>
  );
};

export default Sidebar;