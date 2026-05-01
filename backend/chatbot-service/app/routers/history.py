import logging
from fastapi import APIRouter, Depends, HTTPException, Query

from app.core.dependencies import get_conversations_col, get_messages_col
from app.schemas.history import ChatHistoryResponse
from app.services import get_history_by_user

logger = logging.getLogger(__name__)
router = APIRouter()

@router.get("/history", response_model=ChatHistoryResponse, tags=["History"])
async def get_chat_history(
    user_id: str = Query(..., description="ID của người dùng cần lấy lịch sử"),
    conversations_col=Depends(get_conversations_col),
    messages_col=Depends(get_messages_col),
):
    """
    Truy xuất toàn bộ lịch sử hội thoại của một người dùng.
    Trả về danh sách messages kèm metadata (used_fallback, is_out_of_scope).
    """
    if not user_id or not user_id.strip():
        raise HTTPException(status_code=400, detail="user_id không được để trống")

    data = get_history_by_user(conversations_col, messages_col, user_id.strip())
    return ChatHistoryResponse(**data)
