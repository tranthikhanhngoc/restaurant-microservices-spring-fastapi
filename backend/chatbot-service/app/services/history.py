import logging
from datetime import datetime, timezone
from typing import List, Optional

logger = logging.getLogger(__name__)

def _now_utc() -> datetime:
    return datetime.now(timezone.utc)

def upsert_user_cache(users_cache_col, user_id: str, full_name: str = "", role: str = "CUSTOMER"):
    """Cập nhật hoặc tạo mới bản ghi user trong users_cache."""
    if not user_id:
        return
    try:
        users_cache_col.update_one(
            {"_id": user_id},
            {
                "$set": {
                    "fullName": full_name,
                    "role": role,
                    "lastActive": _now_utc(),
                    "_class": "com.certifiedflavor.chatbot.UserCache",
                }
            },
            upsert=True
        )
    except Exception as e:
        logger.warning(f"Khong the upsert users_cache cho user {user_id}: {e}")

def upsert_conversation(
    conversations_col,
    session_id: str,
    user_id: Optional[str],
    last_question: str,
    last_answer: str,
) -> str:
    """Tạo hoặc cập nhật bản ghi conversation trong conversation_ai."""
    now = _now_utc()
    last_msg = {
        "question": last_question[:120],
        "answer": last_answer[:120],
        "createdAt": now,
    }
    filter_key = {"customerId": user_id} if user_id else {"session_id": session_id}
    conversation_key = user_id if user_id else session_id
    try:
        conversations_col.update_one(
            filter_key,
            {
                "$set": {
                    "customerId": user_id,
                    "session_id": session_id,
                    "status": "OPEN",
                    "lastMessage": last_msg,
                    "updatedAt": now,
                },
                "$setOnInsert": {"createdAt": now},
            },
            upsert=True
        )
        return conversation_key
    except Exception as e:
        logger.warning(f"Khong the upsert conversation_ai: {e}")
        return conversation_key

def append_message(
    messages_col,
    conversation_key: str,
    question: str,
    answer: str,
    source_chunk_ids: List[str],
    used_fallback: bool,
    is_out_of_scope: bool,
):
    """Thêm một tin nhắn mới vào messageList."""
    message_item = {
        "question": question,
        "answer": answer,
        "source_chunk_ids": source_chunk_ids,
        "used_fallback": used_fallback,
        "is_out_of_scope": is_out_of_scope,
        "createdAt": _now_utc(),
    }
    try:
        messages_col.update_one(
            {"conversationId": conversation_key},
            {
                "$push": {"messageList": message_item},
                "$setOnInsert": {"conversationId": conversation_key},
            },
            upsert=True
        )
        logger.info(
            f"Da luu lich su: conv_key={conversation_key} | chunk_ids={source_chunk_ids} | "
            f"fallback={used_fallback} | oos={is_out_of_scope}"
        )
    except Exception as e:
        logger.warning(f"Khong the luu lich su chat: {e}")

def get_history_by_user(conversations_col, messages_col, user_id: str) -> dict:
    """Lấy toàn bộ lịch sử hội thoại của một user."""
    result = {"user_id": user_id, "conversation_id": None, "messages": []}
    try:
        conv = conversations_col.find_one({"customerId": user_id})
        if not conv:
            return result
        result["conversation_id"] = str(conv.get("_id", ""))
        msg_doc = messages_col.find_one({"conversationId": user_id})
        if msg_doc:
            raw_list = msg_doc.get("messageList", [])
            result["messages"] = [
                {
                    "question": m.get("question", ""),
                    "answer": m.get("answer", ""),
                    "used_fallback": m.get("used_fallback", False),
                    "is_out_of_scope": m.get("is_out_of_scope", False),
                    "createdAt": m.get("createdAt"),
                }
                for m in raw_list
            ]
    except Exception as e:
        logger.warning(f"Khong the lay lich su chat cho user {user_id}: {e}")
    return result

def get_recent_messages(messages_col, user_id: Optional[str], session_id: str, limit: int = 5) -> List[dict]:
    """Lấy lịch sử gần đây (cho GPT context)."""
    conversation_key = user_id if user_id else session_id
    try:
        msg_doc = messages_col.find_one({"conversationId": conversation_key})
        if not msg_doc:
            return []
        raw_list = msg_doc.get("messageList", [])
        recent = raw_list[-limit:] if len(raw_list) > limit else raw_list
        return [
            {"question": m.get("question", ""), "answer": m.get("answer", "")}
            for m in recent if m.get("answer") and not m.get("is_out_of_scope", False)
        ]
    except Exception as e:
        logger.warning(f"Không thể lấy lịch sử gần đây: {e}")
        return []

def save_chat_history(
    users_cache_col,
    conversations_col,
    messages_col,
    session_id: str,
    user_id: Optional[str],
    question: str,
    answer: str,
    source_chunk_ids: List[str],
    used_fallback: bool,
    is_out_of_scope: bool,
):
    """Wrapper tổng hợp luồng lưu chat."""
    if user_id:
        upsert_user_cache(users_cache_col, user_id)
    conversation_key = upsert_conversation(
        conversations_col, session_id, user_id, question, answer
    )
    append_message(
        messages_col, conversation_key, question, answer,
        source_chunk_ids, used_fallback, is_out_of_scope
    )
