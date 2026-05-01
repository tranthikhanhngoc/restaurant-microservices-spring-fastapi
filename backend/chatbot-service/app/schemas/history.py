from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime


class ChatHistoryMessage(BaseModel):
    question: str
    answer: str
    used_fallback: bool = False
    is_out_of_scope: bool = False
    createdAt: Optional[datetime] = None


class ChatHistoryResponse(BaseModel):
    user_id: str
    conversation_id: Optional[str] = None
    messages: List[ChatHistoryMessage] = []
