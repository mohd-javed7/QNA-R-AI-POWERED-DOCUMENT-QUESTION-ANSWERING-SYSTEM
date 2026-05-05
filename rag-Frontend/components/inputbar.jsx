import { useState, forwardRef, useImperativeHandle } from "react";

const Inputbar = forwardRef(({ Setmessages, onFirstMessage }, ref) => {
    const [input, Setinput] = useState("");

    // Expose triggerQuery so Chatbox can call it from followup chips
    useImperativeHandle(ref, () => ({
        triggerQuery: (question) => {
            Setinput(question);
            setTimeout(() => handleSendText(question), 0);
        }
    }));

    const extractURL = (text) => {
        const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+\.[^\s]+)/gi;
        const match = text.match(urlRegex);
        return match ? match[0] : null;
    };

    const handleFileUpload = async (file) => {
        if (!file) return;
        const formData = new FormData();
        formData.append("file", file);
        Setmessages(prev => [...prev, { sender: "user", text: `Uploading ${file.name}...` }]);
        try {
            const res = await fetch("http://127.0.0.1:8000/upload", { method: "POST", body: formData });
            const data = await res.json();
            Setmessages(prev => [...prev, { sender: "bot", text: data.message }]);
        } catch {
            Setmessages(prev => [...prev, { sender: "bot", text: "Upload failed" }]);
        }
    };

    // Extracted so triggerQuery can call it directly with a question string
    const handleSendText = async (userQuery) => {
        if (!userQuery.trim()) return;

        if (onFirstMessage) onFirstMessage(userQuery);

        const foundURL = extractURL(userQuery);

        let thinkingIndex;
        Setmessages(prev => {
            thinkingIndex = prev.length + 1;
            return [
                ...prev,
                { sender: "user", text: userQuery },
                { sender: "bot", text: foundURL ? "Fetching URL..." : "Thinking...", sources: [], followups: [] }
            ];
        });

        if (foundURL) {
            try {
                const res = await fetch("http://127.0.0.1:8000/ingest-url", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ url: foundURL }),
                });
                const data = await res.json();
                Setmessages(prev => {
                    const updated = [...prev];
                    updated[thinkingIndex] = {
                        sender: "bot",
                        text: data.message || "URL ingested. You can now ask questions about it.",
                        sources: data.filename ? [data.filename] : [],
                        followups: []
                    };
                    return updated;
                });
            } catch {
                Setmessages(prev => {
                    const updated = [...prev];
                    updated[thinkingIndex] = { sender: "bot", text: "Could not fetch that URL.", sources: [], followups: [] };
                    return updated;
                });
            }
        } else {
            try {
                const res = await fetch("http://127.0.0.1:8000/query", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ question: userQuery }),
                });
                const data = await res.json();
                Setmessages(prev => {
                    const updated = [...prev];
                    updated[thinkingIndex] = {
                        sender: "bot",
                        text: data.answer,
                        sources: data.sources || [],
                        followups: data.followups || []
                    };
                    return updated;
                });
            } catch {
                Setmessages(prev => {
                    const updated = [...prev];
                    updated[thinkingIndex] = { sender: "bot", text: "Error connecting to server", sources: [], followups: [] };
                    return updated;
                });
            }
        }
    };

    const handleSend = async () => {
        if (!input.trim()) return;
        const userQuery = input;
        Setinput("");
        await handleSendText(userQuery);
    };

    return (
        <div className="w-full p-2 bg-[#1f2028] flex gap-2 rounded-4xl mb-1">
            <input
                type="file"
                className="hidden"
                id="fileUpload"
                onChange={(e) => handleFileUpload(e.target.files[0])}
            />
            <button
                onClick={() => document.getElementById("fileUpload").click()}
                className="w-10 h-10 flex items-center justify-center rounded-full text-[#f3f4f6] text-3xl hover:bg-[#16171d] cursor-pointer"
            >
                +
            </button>
            <input
                type="text"
                value={input}
                onChange={(e) => Setinput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleSend(); }}
                className="flex-1 px-4 py-2 text-[#f3f4f6] focus:outline-none"
                placeholder="Ask something or paste a URL..."
            />
            <button
                className="w-10 h-10 flex items-center justify-center rounded-full text-[#f3f4f6] cursor-pointer"
                onClick={handleSend}
            >
                ➤
            </button>
        </div>
    );
});

export default Inputbar;