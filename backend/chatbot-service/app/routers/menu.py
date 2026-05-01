import logging
from fastapi import APIRouter, Depends, HTTPException

from app.core.dependencies import get_embedder, get_menu_collection
from app.schemas.menu import SyncMenuResponse
from app.services import sync_menu

logger = logging.getLogger(__name__)
router = APIRouter()

@router.post("/sync-menu", response_model=SyncMenuResponse, tags=["Menu Sync"])
async def sync_menu_endpoint(
    embedder=Depends(get_embedder),
    menu_collection=Depends(get_menu_collection),
):
    """
    Gọi menu-service để lấy danh sách món ăn mới nhất,
    embed toàn bộ và lưu vào collection menu_embeddings.
    Nên gọi khi thực đơn có thay đổi.
    """
    try:
        count = sync_menu(embedder=embedder, menu_collection=menu_collection)
    except Exception as e:
        logger.exception(f"Lỗi sync menu: {e}")
        raise HTTPException(status_code=500, detail=f"Lỗi đồng bộ menu: {str(e)}")

    return SyncMenuResponse(
        message=f"Đã đồng bộ thành công {count} món ăn vào chatbot knowledge base",
        items_synced=count,
    )
