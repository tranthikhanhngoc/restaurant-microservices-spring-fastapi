import logging
from io import BytesIO
from typing import List

from docx import Document
from datetime import datetime, timezone
from langchain_text_splitters import RecursiveCharacterTextSplitter

logger = logging.getLogger(__name__)

# Recursive Character parameters
_CHUNK_SIZE = 700
_CHUNK_OVERLAP = 200

def extract_text_from_docx(file_bytes: bytes) -> str:
    """Trích xuất văn bản từ file .docx."""
    doc = Document(BytesIO(file_bytes))
    paragraphs = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
    text = "\n".join(paragraphs)
    logger.info(f"Extracted {len(paragraphs)} paragraphs, {len(text)} characters")
    return text

def chunk_text_recursive(text: str) -> List[str]:
    """Chunking bằng RecursiveCharacterTextSplitter."""
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=_CHUNK_SIZE,
        chunk_overlap=_CHUNK_OVERLAP,
        length_function=len,
        separators=["\n\n", "\n", ".", " ", ""]
    )
    chunks = splitter.split_text(text)
    logger.info(
        f"[Recursive] Chunked → {len(chunks)} đoạn "
        f"(chunk_size={_CHUNK_SIZE}, overlap={_CHUNK_OVERLAP})"
    )
    return chunks

def ingest_document(
    file_name: str,
    file_bytes: bytes,
    embedder,
    mongo_collection,
) -> int:
    """Nạp tài liệu .docx vào MongoDB Atlas."""
    raw_text = extract_text_from_docx(file_bytes)
    if not raw_text.strip():
        raise ValueError("File không có nội dung văn bản")

    # Sử dụng Recursive Character Chunking
    logger.info(f"[Ingest] Sử dụng Recursive Character Chunking (size={_CHUNK_SIZE}, overlap={_CHUNK_OVERLAP})")
    chunks = chunk_text_recursive(raw_text)

    logger.info(f"Đang embed {len(chunks)} chunks...")
    embeddings = embedder.encode(chunks, show_progress_bar=False, batch_size=32)

    delete_result = mongo_collection.delete_many({"file_name": file_name})
    logger.info(f"Đã xoá {delete_result.deleted_count} chunks cũ của '{file_name}'")

    upserted = 0
    now = datetime.now(timezone.utc)
    for i, (chunk, embedding) in enumerate(zip(chunks, embeddings)):
        mongo_collection.update_one(
            {"file_name": file_name, "chunk_index": i},
            {"$set": {
                "text": chunk,
                "file_name": file_name,
                "chunk_index": i,
                "embedding": embedding.tolist(),
                "chunking_method": "recursive",
                "updated_at": now,
            }},
            upsert=True
        )
        upserted += 1

    logger.info(f"Đã upsert {upserted} chunks vào MongoDB Atlas")
    return len(chunks)
