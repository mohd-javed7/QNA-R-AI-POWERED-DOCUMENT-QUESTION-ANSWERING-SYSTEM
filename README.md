# QNA-R — AI Document Intelligence System

A full-stack Retrieval-Augmented Generation (RAG) system where users 
upload documents or paste URLs to interact with content conversationally.

## Features
- Upload PDF, DOCX, TXT documents
- Ingest any webpage via URL (static + JS-rendered sites)
- Semantic search using Sentence Transformers + ChromaDB
- Local LLM inference via Ollama (Llama 3.2)
- Knowledge Bubbles — visual concept extraction
- Smart follow-up question generation
- Multi-session persistent chat history
- Source citation on every answer
- Text-to-speech with voice selection
- Document manager with per-file deletion

## Tech Stack
**Frontend:** React 18, Vite, Tailwind CSS, React Router DOM  
**Backend:** Python, FastAPI, Uvicorn  
**AI/ML:** Sentence Transformers, ChromaDB, Llama 3.2, Ollama  
**Scraping:** BeautifulSoup4, Playwright  


## Screenshots
**Simple UI**
<img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/ab560aed-0f35-4a1d-b958-80d5ec96baf3" />
**Files uplaoded and Questions asked**
<img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/6b8a7a94-b27c-49f9-9085-ce201476f45a" />
**You can Paste URL and treat it as as Document (Web Page Ingestion)**
<img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/16b0bcd5-4395-4ba9-9ba0-cd89c0168ec5" />
**Knowledge Bubble**
<img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/3137f358-8bf4-4b49-80bc-dd702651f94b" />
**Knowledge Base**
<img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/818104b2-0215-43c9-a910-c6d5e6d167a0" />



