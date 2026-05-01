"""
FastAPI Dependency Injection getters.
Mỗi hàm lấy singleton từ app.state (đã load trong lifespan).
"""
from fastapi import Request
from sentence_transformers import SentenceTransformer


def get_embedder(request: Request):
    """RAG Embedder (OpenAIEmbedderAdapter — 1536 chiều)."""
    return request.app.state.embedder


def get_intent_embedder(request: Request) -> SentenceTransformer:
    """Intent Embedder (Local MiniLM — phân loại ý định, 384 chiều)."""
    return request.app.state.intent_embedder


def get_mongo_collection(request: Request):
    """knowledge_chunks collection."""
    return request.app.state.mongo_collection


def get_menu_collection(request: Request):
    """menu_embeddings collection."""
    return request.app.state.menu_collection


def get_users_cache_col(request: Request):
    return request.app.state.users_cache_col


def get_conversations_col(request: Request):
    return request.app.state.conversations_col


def get_messages_col(request: Request):
    return request.app.state.messages_col
