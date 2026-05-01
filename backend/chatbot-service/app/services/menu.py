import logging
import requests
from typing import Any, Dict, List, Tuple
from app.config import settings

logger = logging.getLogger(__name__)

MENU_RELEVANCE_THRESHOLD = 0.40

def fetch_menu_items() -> List[Dict[str, Any]]:
    """Lấy danh sách món ăn từ menu-service."""
    url = settings.menu_service_url
    logger.info(f"Fetching menu from: {url}")
    try:
        response = requests.get(url, timeout=15)
        response.raise_for_status()
        items = response.json()
        logger.info(f"Fetched {len(items)} menu items")
        return items
    except requests.RequestException as e:
        logger.error(f"Failed to fetch menu: {e}")
        raise

def build_rich_text(item: Dict[str, Any]) -> str:
    """Xây dựng chuỗi văn bản metadata món ăn."""
    name = item.get("name", "")
    price = item.get("price", "")
    category = item.get("category", "")
    description = item.get("description", "")
    tag = item.get("tag", "")
    weather = item.get("weatherSuitable", [])
    weather_str = ", ".join(weather) if weather else "Mọi thời tiết"

    parts = [f"Tên món: {name}", f"Giá: {price}đ", f"Danh mục: {category}"]
    if description:
        parts.append(f"Mô tả: {description}")
    if tag:
        parts.append(f"Đặc biệt: {tag}")
    parts.append(f"Thời tiết phù hợp: {weather_str}")
    return " | ".join(parts)

def sync_menu(embedder, menu_collection) -> int:
    """Đồng bộ thực đơn vào MongoDB Atlas."""
    items = fetch_menu_items()
    if not items:
        logger.warning("Menu trống, không có gì để sync")
        return 0

    texts = [build_rich_text(item) for item in items]
    logger.info(f"Embedding {len(texts)} menu items...")
    embeddings = embedder.encode(texts, show_progress_bar=False, batch_size=32)

    menu_collection.delete_many({})
    logger.info("Đã xóa dữ liệu cũ trong menu_embeddings")

    upserted = 0
    for i, (item, text, embedding) in enumerate(zip(items, texts, embeddings)):
        menu_item_id = item.get("id") or item.get("_id", f"item_{i}")
        menu_collection.update_one(
            {"menu_item_id": str(menu_item_id)},
            {"$set": {
                "menu_item_id": str(menu_item_id),
                "text": text,
                "embedding": embedding.tolist(),
                "metadata": {
                    "name": item.get("name", ""),
                    "price": item.get("price", ""),
                    "category": item.get("category", ""),
                    "description": item.get("description", ""),
                    "weatherSuitable": item.get("weatherSuitable", []),
                    "tag": item.get("tag", ""),
                    "image": item.get("image", ""),
                }
            }},
            upsert=True
        )
        upserted += 1

    logger.info(f"Đã sync {upserted} menu items")
    return upserted

def retrieve_menu_context(
    query: str, embedder, menu_collection, top_k: int = 5,
) -> Tuple[List[str], List[Dict], bool]:
    """Tìm món ăn bằng $vectorSearch."""
    preview = query[:60] + ("..." if len(query) > 60 else "")
    logger.info(f"Tìm menu cho câu hỏi: '{preview}'")

    query_vector = embedder.encode(query).tolist()
    pipeline = [
        {
            "$vectorSearch": {
                "index": settings.menu_vector_search_index,
                "path": "embedding",
                "queryVector": query_vector,
                "numCandidates": top_k * 10,
                "limit": top_k,
            }
        },
        {"$project": {"_id": 1, "text": 1, "metadata": 1, "score": {"$meta": "vectorSearchScore"}}},
    ]

    try:
        results = list(menu_collection.aggregate(pipeline))
    except Exception as e:
        logger.error(f"Lỗi Vector Search: {e}")
        return [], [], True

    menu_texts, menu_metadata = [], []
    for doc in results:
        text = doc.get("text", "")
        score = doc.get("score", 0)
        if score >= MENU_RELEVANCE_THRESHOLD:
            menu_texts.append(text)
            menu_metadata.append(doc.get("metadata", {}))

    is_empty = len(menu_texts) == 0
    return menu_texts, menu_metadata, is_empty
