from fastapi import FastAPI, UploadFile, File, HTTPException
from pydantic import BaseModel
import os
import json
import requests
from urllib.parse import urlparse
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
from fastapi.middleware.cors import CORSMiddleware
from rag.model3 import ask_question, ingest_document, load_file, collection, client

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class QueryRequest(BaseModel):
    question: str

class SummarizeRequest(BaseModel):
    filename: str | None = None

class URLRequest(BaseModel):
    url: str

def scrape_static(url: str) -> str:
    headers = {"User-Agent": "Mozilla/5.0"}
    response = requests.get(url, headers=headers, timeout=10)
    response.raise_for_status()
    soup = BeautifulSoup(response.text, "lxml")
    for tag in soup(["script", "style", "nav", "footer", "header", "aside", "iframe"]):
        tag.decompose()
    text = soup.get_text(separator="\n")
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    return "\n".join(lines)

def scrape_with_playwright(url: str) -> str:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()
        page.goto(url, wait_until="networkidle", timeout=15000)
        page.wait_for_timeout(2000)
        html = page.content()
        browser.close()
    soup = BeautifulSoup(html, "lxml")
    for tag in soup(["script", "style", "nav", "footer", "header", "aside", "iframe"]):
        tag.decompose()
    text = soup.get_text(separator="\n")
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    return "\n".join(lines)

@app.get("/")
def home():
    return {"message": "QNA-R API running"}

@app.get("/files")
def get_files():
    try:
        results = collection.get()
        if not results["metadatas"]:
            return {"files": []}
        unique_files = list(set(meta["source"] for meta in results["metadatas"]))
        return {"files": unique_files}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/files/{filename}")
def delete_file(filename: str):
    try:
        results = collection.get(where={"source": filename})
        if not results["ids"]:
            raise HTTPException(status_code=404, detail="File not found")
        collection.delete(ids=results["ids"])
        return {"message": f"{filename} deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/files")
def delete_all_files():
    try:
        global collection
        client.delete_collection("documents")
        collection = client.get_or_create_collection(name="documents")
        return {"message": "All files deleted successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/ingest-url")
def ingest_url(data: URLRequest):
    url = data.url.strip()
    if not url.startswith("http"):
        url = "https://" + url
    try:
        try:
            clean = scrape_static(url)
            if len(clean) < 500:
                print("Static scrape too short, trying playwright...")
                clean = scrape_with_playwright(url)
        except Exception:
            print("Static scrape failed, trying playwright...")
            clean = scrape_with_playwright(url)

        print(f"Scraped {len(clean)} characters from {url}")
        print("Sample:", clean[:300])

        if len(clean) < 100:
            raise HTTPException(status_code=400, detail="Page has no readable content")

        parsed = urlparse(url)
        domain = parsed.netloc.replace("www.", "")
        path = parsed.path.strip("/").replace("/", "_")[:30]
        filename = f"{domain}_{path}" if path else domain

        existing = collection.get(where={"source": filename})
        if existing["ids"]:
            return {"message": f"{filename} is already in the knowledge base", "filename": filename}

        ingest_document(filename, clean)
        return {
            "message": f"Successfully ingested {url}",
            "filename": filename,
            "characters": len(clean)
        }

    except requests.exceptions.Timeout:
        raise HTTPException(status_code=408, detail="URL took too long to respond")
    except HTTPException:
        raise
    except Exception as e:
        print("Ingest URL error:", str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/summarize")
def summarize(data: SummarizeRequest = None):
    try:
        if data and data.filename:
            results = collection.get(where={"source": data.filename})
        else:
            results = collection.get()
        if not results["documents"]:
            raise HTTPException(status_code=400, detail="No documents found")
        all_text = " ".join(results["documents"])[:4000]
        prompt = f"""Extract 6-8 key concepts from this text.
Return ONLY JSON array like:
[
  {{
    "title": "...",
    "description": "...",
    "detail": "..."
  }}
]
Text:
{all_text}
"""
        response = requests.post(
            "http://localhost:11434/api/generate",
            json={
                "model": "llama3.2",
                "prompt": prompt,
                "stream": False
            }
        )
        data = response.json()
        if "response" not in data:
            raise HTTPException(status_code=500, detail=f"Ollama error: {data}")
        raw = data["response"].strip()
        if "```" in raw:
            raw = raw.split("```")[1].strip()
        start = raw.find("[")
        end = raw.rfind("]") + 1
        if start == -1 or end == -1:
            raise HTTPException(status_code=500, detail=f"No JSON found: {raw}")
        json_part = raw[start:end]
        concepts = json.loads(json_part)
        return {"concepts": concepts}
    except Exception as e:
        print("Summarize error:", str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/query")
def query(data: QueryRequest):
    try:
        result = ask_question(data.question)
        return {
            "answer": result["answer"],
            "sources": result.get("sources", []),
            "followups": result.get("followups", [])  # 👈 added
        }
    except Exception as e:
        print("QUERY ERROR:", str(e))
        return {"answer": f"Error: {str(e)}", "sources": [], "followups": []}

@app.post("/upload")
async def upload(file: UploadFile = File(...)):
    filename = file.filename
    if not filename.endswith((".txt", ".pdf", ".docx")):
        return {"message": "Unsupported file type"}
    existing = collection.get(where={"source": filename})
    if existing["ids"]:
        return {"message": f"{filename} already exists"}
    temp_path = f"temp_{filename}"
    with open(temp_path, "wb") as f:
        f.write(await file.read())
    text = load_file(temp_path)
    ingest_document(filename, text)
    os.remove(temp_path)
    return {"message": f"{filename} uploaded successfully"}