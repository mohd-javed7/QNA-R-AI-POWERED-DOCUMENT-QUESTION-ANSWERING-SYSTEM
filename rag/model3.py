import fitz
import re
import requests
from docx import Document
from sentence_transformers import SentenceTransformer
import chromadb
import os
from dotenv import load_dotenv

load_dotenv(dotenv_path=os.path.join(os.getcwd(), ".env"))

embedding_model = SentenceTransformer("all-MiniLM-L6-v2")

client = chromadb.PersistentClient(path="./chroma_db")
collection = client.get_or_create_collection(name="documents")

def load_file(path):
    path_lower = path.lower()
    if path_lower.endswith(".txt"):
        with open(path, 'r', encoding='utf-8') as f:
            return f.read()
    elif path_lower.endswith(".pdf"):
        pdf = fitz.open(path)
        return "\n".join(page.get_text() for page in pdf)
    elif path_lower.endswith(".docx"):
        doc = Document(path)
        return "\n".join(p.text for p in doc.paragraphs)
    else:
        raise ValueError("Unsupported file format. Allowed: .txt, .pdf, .docx")

def clean_text(text):
    text = text.replace("\r", " ")
    text = re.sub(r"\n+", "\n", text)
    text = re.sub(r" +", " ", text)
    text = text.strip()
    return text

def chunk_text(text, max_size=350):
    lines = text.split("\n")
    chunks = []
    current = ""
    for line in lines:
        line = line.strip()
        if re.match(r"^(Q\d+[\.\:\-]?\s.*|[A-Z][a-zA-Z ]+[:\-]$)", line) and current:
            chunks.append(current.strip())
            current = line + " "
        else:
            if len(current) + len(line) < max_size:
                current += line + " "
            else:
                chunks.append(current.strip())
                current = line + " "
    if current:
        chunks.append(current.strip())
    return chunks

def ingest_document(filename, text):
    cleaned_text = clean_text(text)
    chunks = chunk_text(cleaned_text)
    embeddings = embedding_model.encode(chunks, normalize_embeddings=True)
    metadatas = [{"source": filename} for _ in chunks]
    ids = [f"{filename}_{i}" for i in range(len(chunks))]
    collection.add(
        documents=chunks,
        embeddings=embeddings,
        ids=ids,
        metadatas=metadatas
    )
    print(f"Added {filename} ({len(chunks)} chunks)")

def generate_answer(question, context_chunks):
    context = "\n\n".join(context_chunks)
    prompt = f"""You are a helpful assistant. Answer using the context below.

Context:
{context}

Question:
{question}

Reply in this EXACT format with no deviation:
ANSWER: [your answer, the answer should be from the context and you can use just a little your knowledge to connect the dots, but don't make up facts. If you don't know the answer, say you don't know and don't try to guess.]
Q1: [first follow-up question]
Q2: [second follow-up question]
Q3: [third follow-up question]

when answering the follow up don't ask about things that are already in the question or context. Instead, ask about related topics that would deepen understanding or explore implications. If you don't have any good follow-up questions, just leave them blank like this:
and when answering the follow one word is not enough, give a more detailed answer."""

    response = requests.post("http://localhost:11434/api/generate", json={
        "model": "llama3.2",
        "prompt": prompt,
        "stream": False
    })
    raw = response.json()["response"]

    answer = raw.strip()
    followups = []

    if "Q1:" in raw:
        lines = raw.split("\n")
        for line in lines:
            line = line.strip()
            if line.startswith("ANSWER:"):
                answer = line.replace("ANSWER:", "").strip()
            elif line.startswith("Q1:"):
                followups.append(line.replace("Q1:", "").strip())
            elif line.startswith("Q2:"):
                followups.append(line.replace("Q2:", "").strip())
            elif line.startswith("Q3:"):
                followups.append(line.replace("Q3:", "").strip())

    return answer, followups[:3]
def ask_question(q):
    q_embedding = embedding_model.encode(q, normalize_embeddings=True)
    results = collection.query(
        query_embeddings=[q_embedding],
        n_results=3
    )
    retrieved_chunks = results["documents"][0]
    retrieved_sources = results["metadatas"][0]
    unique_sources = list(set(meta["source"] for meta in retrieved_sources))
    answer, followups = generate_answer(q, retrieved_chunks)
    return {
        "answer": answer,
        "sources": unique_sources,
        "followups": followups
    }