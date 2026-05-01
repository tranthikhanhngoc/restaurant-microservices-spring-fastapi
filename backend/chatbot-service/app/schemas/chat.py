from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid


class AskRequest(BaseModel):
    question: str
    session_id: Optional[str] = Field(
        default_factory=lambda: str(uuid.uuid4())
    )
    user_id: Optional[str] = None
    history_context: Optional[str] = None


class AskResponse(BaseModel):
    answer: str
    sources: List[str]
    source_chunk_ids: List[str]
    used_fallback: bool
    # Trả về khi intent là MENU – danh sách món ăn có cấu trúc để hiển thị card
    menu_items: Optional[List[Dict[str, Any]]] = None