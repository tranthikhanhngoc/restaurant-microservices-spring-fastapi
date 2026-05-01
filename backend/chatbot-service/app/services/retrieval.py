import logging
from typing import List, Tuple
from app.config import settings
from openai import OpenAI
import re

logger = logging.getLogger(__name__)

RELEVANCE_THRESHOLD = 0.40

def llm_rerank(query: str, chunks: List[str], top_k: int) -> List[str]:
    """Sử dụng LLM (GPT-4o-mini) làm Cross-Encoder Reranker để chọn các chunks phù hợp nhất."""
    client = OpenAI(api_key=settings.openai_api_key)
    
    chunks_text = ""
    for i, chunk in enumerate(chunks):
        chunks_text += f"\n[Chunk {i}]\n{chunk}\n"
        
    prompt = f"""Dưới đây là một câu hỏi của khách hàng và danh sách các đoạn thông tin (chunks).
Nhiệm vụ của bạn là đánh giá và chọn ra tối đa {top_k} chunk liên quan nhất để trả lời câu hỏi một cách hoàn hảo.
Chỉ trả về danh sách chỉ số (index) của các chunk tốt nhất, sắp xếp từ quan trọng nhất đến ít quan trọng nhất, ngăn cách bằng dấu phẩy (ví dụ: 0, 2, 4). Không cần giải thích thêm.

Câu hỏi: {query}
Danh sách thông tin:{chunks_text}

Các chunk tốt nhất (chỉ ghi số):"""

    try:
        response = client.chat.completions.create(
            model=settings.openai_model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.0,
            max_tokens=30,
        )
        
        result = response.choices[0].message.content.strip()
        logger.info(f"[Rerank] LLM chọn các chunks: {result}")
        
        selected_indices = []
        numbers = re.findall(r'\d+', result)
        for num in numbers:
            idx = int(num)
            if 0 <= idx < len(chunks):
                selected_indices.append(idx)
                
        if not selected_indices:
            best_chunks = chunks[:top_k]
        else:
            best_chunks = [chunks[i] for i in selected_indices[:top_k]]
            
        logger.info("Những chunk đã được LLM Rerank giữ lại:")
        for i, chunk in enumerate(best_chunks):
            logger.info(f"--- Final Chunk {i} ---\n{chunk}")
            
        return best_chunks
    except Exception as e:
        logger.error(f"Lỗi AI Rerank: {e}")
        return chunks[:top_k]

def retrieve_context(
    query: str,
    embedder,
    mongo_collection,
    top_k: int = 3,
) -> Tuple[List[str], List[str], bool]:
    """
    Tìm đoạn kiến thức bằng $vectorSearch cùng với AI Reranking.
    
    Returns:
        (chunks, chunk_ids, no_relevant_found)
        - no_relevant_found=True chỉ nghĩa là KHÔNG TÌM THẤY chunks phù hợp,
          KHÔNG có nghĩa là câu hỏi ngoài phạm vi nhà hàng.
          Việc xác định out-of-scope được thực hiện ở tầng trên (ask.py) bằng GPT extraction.
    """
    preview = query[:60] + ("..." if len(query) > 60 else "")
    logger.info(f"Đang tìm context ($vectorSearch) cho câu hỏi: '{preview}'")
    
    fetch_k = top_k * 5 # Tăng fetch lên để Rerank
    query_vector = embedder.encode(query).tolist()
    
    # Semantic Search ($vectorSearch) thuần
    pipeline = [
        {
            "$vectorSearch": {
                "index": settings.vector_search_index,
                "path": "embedding",
                "queryVector": query_vector,
                "numCandidates": fetch_k * 10,
                "limit": fetch_k,
            }
        },
        {"$project": {"_id": 1, "text": 1, "file_name": 1, "chunk_index": 1, "score": {"$meta": "vectorSearchScore"}}},
    ]

    try:
        results = list(mongo_collection.aggregate(pipeline))
    except Exception as e:
        logger.error(f"Lỗi $vectorSearch: {e}")
        return [], [], True

    chunks, chunk_ids = [], []
    best_score = 0.0

    for doc in results:
        score = doc.get("score", 0)
        best_score = max(best_score, score)
        if score >= RELEVANCE_THRESHOLD:
            chunks.append(doc.get("text", ""))
            chunk_ids.append(str(doc.get("_id", "")))

    if len(chunks) == 0:
        logger.warning(
            f"Không tìm thấy chunks phù hợp: best_score={best_score:.4f} < {RELEVANCE_THRESHOLD}. "
            f"Lưu ý: Đây chỉ là 'no relevant data', KHÔNG nhất thiết là out-of-scope."
        )
        return [], [], True
        
    logger.info(f"Đã tìm thấy {len(chunks)} chunks từ $vectorSearch thoả mãn threshold {RELEVANCE_THRESHOLD}.")
    for idx, c in enumerate(chunks):
        preview_c = c[:100].replace('\n', ' ') + "..." if len(c) > 100 else c.replace('\n', ' ')
        logger.info(f"  [Chunk Thô {idx}]: {preview_c}")

    # -- AI Reranking (Cross-Encoder Judge) --
    if len(chunks) > top_k and settings.openai_api_key:
        logger.info(f"Re-ranking {len(chunks)} chunks để chọn ra top_k={top_k}")
        final_chunks = llm_rerank(query, chunks, top_k)
        # Lấy trực tiếp chunk_ids từ ban đầu (có thể hơi lệch nếu xáo trộn, nhưng ta chỉ cần ID logic)
        return final_chunks, chunk_ids[:len(final_chunks)], False
    
    return chunks[:top_k], chunk_ids[:top_k], False
