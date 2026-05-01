"""
Singleton resources: load 1 lần khi app khởi động, lưu vào app.state.
"""
import logging
import math
import threading
import time
from pathlib import Path
from typing import List, Union

import numpy as np
from openai import OpenAI
from sentence_transformers import SentenceTransformer
from pymongo import MongoClient

from app.config import settings

logger = logging.getLogger(__name__)


class OpenAIEmbedderAdapter:
    """
    Adapter bọc OpenAI Embeddings API, giả dạng interface .encode()
    giống SentenceTransformer để các hàm cũ chạy không cần sửa.

    Tính năng:
        - Auto-batching: Gom nhiều text thành batch (mặc định 100/batch)
          để tránh RateLimitError của OpenAI.
        - Retry logic: Tự động retry khi gặp lỗi tạm thời.
        - Output: Trả về numpy.ndarray giống SentenceTransformer.
    """

    def __init__(self, api_key: str, model: str = "text-embedding-3-small", max_batch: int = 100):
        self._client = OpenAI(api_key=api_key)
        self._model = model
        self._max_batch = max_batch
        logger.info(f"OpenAIEmbedderAdapter khởi tạo: model={model}, max_batch={max_batch}")

    def encode(
        self,
        sentences: Union[str, List[str]],
        # batch_size: int = 32,  # Giữ tham số để tương thích, nhưng dùng _max_batch
        # show_progress_bar: bool = False,
        # convert_to_numpy: bool = True,
        **kwargs,
    ) -> np.ndarray:
        """
        Nhúng văn bản qua OpenAI API, trả về numpy array.

        Tương thích hoàn toàn với SentenceTransformer.encode():
            embedder.encode("một câu")           -->  np.ndarray shape (1536,)
            embedder.encode(["câu 1", "câu 2"])  -->  np.ndarray shape (2, 1536)
        """
        # Chuẩn hóa input
        single_input = isinstance(sentences, str)
        if single_input:
            sentences = [sentences]

        all_embeddings: List[List[float]] = []
        total = len(sentences)
        num_batches = math.ceil(total / self._max_batch)

        for batch_idx in range(num_batches):
            start = batch_idx * self._max_batch
            end = min(start + self._max_batch, total)
            batch = sentences[start:end]

            # Retry tối đa 3 lần
            for attempt in range(3):
                try:
                    response = self._client.embeddings.create(
                        input=batch,
                        model=self._model,
                    )
                    batch_embeddings = [item.embedding for item in response.data]
                    all_embeddings.extend(batch_embeddings)

                    if num_batches > 1:
                        logger.debug(
                            f"[OpenAI Embed] Batch {batch_idx + 1}/{num_batches}: "
                            f"{len(batch)} texts OK"
                        )
                    break  # Thành công → thoát retry

                except Exception as e:
                    wait_time = 2 ** attempt  # Exponential backoff: 1s, 2s, 4s
                    logger.warning(
                        f"[OpenAI Embed] Lỗi batch {batch_idx + 1} "
                        f"(attempt {attempt + 1}/3): {e}. "
                        f"Retry sau {wait_time}s..."
                    )
                    time.sleep(wait_time)
                    if attempt == 2:
                        raise RuntimeError(
                            f"OpenAI Embedding thất bại sau 3 lần thử: {e}"
                        ) from e

        result = np.array(all_embeddings, dtype=np.float32)

        if single_input:
            return result[0]  # shape (1536,) — giống SentenceTransformer

        logger.info(f"[OpenAI Embed] Hoàn tất: {total} texts → array shape {result.shape}")
        return result  # shape (N, 1536)


# ═══════════════════════════════════════════════════════════════════════


def _register_eureka():
    """Đăng ký service lên Eureka Discovery Server (chạy trong thread riêng)."""
    try:
        import os
        import py_eureka_client.eureka_client as eureka_client
        instance_host = os.getenv("INSTANCE_HOST", settings.service_name)
        eureka_client.init(
            eureka_server=settings.eureka_server,
            app_name=settings.service_name,
            instance_port=settings.service_port,
            instance_host=instance_host,
        )
        logger.info(f"Đã đăng ký '{settings.service_name}' lên Eureka: {settings.eureka_server} (host: {instance_host})")
    except Exception as e:
        logger.warning(f"Không thể đăng ký Eureka: {e} (tiếp tục chạy bình thường)")


def load_resources(app):
    """Gọi trong lifespan startup để khởi tạo tất cả singleton."""

    # ── 1a. Intent Embedder (Local MiniLM — phân loại ý định) ──
    FALLBACK_MODEL = "paraphrase-multilingual-MiniLM-L12-v2"
    model_path = Path(settings.embedding_model_path)
    if model_path.exists():
        try:
            logger.info(f"Loading Intent Embedder từ local: {model_path}")
            app.state.intent_embedder = SentenceTransformer(str(model_path))
            logger.info("Intent Embedder (local MiniLM) loaded thành công")
        except Exception as e:
            logger.warning(
                f"Không load được model local ({e}). "
                f"Fallback về HuggingFace: '{FALLBACK_MODEL}'"
            )
            app.state.intent_embedder = SentenceTransformer(FALLBACK_MODEL)
            logger.info(f"Intent Embedder fallback loaded: {FALLBACK_MODEL}")
    else:
        logger.warning(f"Không tìm thấy model local tại {model_path}. Downloading từ HuggingFace...")
        app.state.intent_embedder = SentenceTransformer(FALLBACK_MODEL)
        logger.info(f"Intent Embedder downloaded: {FALLBACK_MODEL}")

    # ── 1b. RAG Embedder (OpenAI API — nhúng vector 1536 chiều) ──
    if settings.openai_api_key:
        app.state.embedder = OpenAIEmbedderAdapter(
            api_key=settings.openai_api_key,
            model=settings.openai_embedding_model,
        )
        logger.info(
            f"RAG Embedder: OpenAI '{settings.openai_embedding_model}' "
            f"({settings.embedding_dimensions} chiều)"
        )
    else:
        logger.warning(
            "OPENAI_API_KEY chưa cấu hình! "
            "Fallback RAG Embedder → local MiniLM (384 chiều). "
            "Vector Search sẽ LỖI nếu DB đang dùng 1536 chiều."
        )
        app.state.embedder = app.state.intent_embedder

    # ── 2. MongoDB Atlas – RAG knowledge base ──
    mongo_client = MongoClient(settings.mongo_uri)
    db = mongo_client[settings.mongo_db_name]
    app.state.mongo_collection = db[settings.mongo_collection_name]
    logger.info(f"MongoDB Atlas connected: {settings.mongo_db_name}.{settings.mongo_collection_name}")

    # ── 2b. MongoDB Atlas – menu_embeddings ──
    app.state.menu_collection = db[settings.menu_collection_name]
    logger.info(f"MongoDB Atlas connected: {settings.mongo_db_name}.{settings.menu_collection_name}")

    # ── 3. MongoDB Atlas – service_chatbotdb (lịch sử hỏi đáp) ──
    chatbot_db = mongo_client[settings.chatbot_db_name]
    app.state.users_cache_col    = chatbot_db["users_cache"]
    app.state.conversations_col  = chatbot_db["conversation_ai"]
    app.state.messages_col       = chatbot_db["message"]
    app.state.conversations_col.create_index("session_id", unique=True, background=True)
    app.state.messages_col.create_index("conversationId", unique=True, background=True)
    logger.info(f"MongoDB Atlas connected: {settings.chatbot_db_name} (users_cache, conversation_ai, message)")

    # ── 4. Eureka Service Discovery ──
    if settings.eureka_enabled:
        t = threading.Thread(target=_register_eureka, daemon=True)
        t.start()
    else:
        logger.info("Eureka disabled (EUREKA_ENABLED=false). Chạy standalone.")
