import logging
from fastapi import APIRouter, Depends, HTTPException

from app.core.dependencies import (
    get_embedder,
    get_intent_embedder,
    get_menu_collection,
    get_messages_col,
    get_mongo_collection,
    get_conversations_col,
    get_users_cache_col,
)
from app.schemas.chat import AskRequest, AskResponse
from app.services import (
    classify_intent_with_vector,
    detect_follow_up_menu,
    get_recent_messages,
    refine_menu_recommendation,
    refine_with_gpt,
    retrieve_context,
    retrieve_menu_context,
    save_chat_history,
    rewrite_query,
    extract_entities,
    get_available_tables,
    get_customer_orders,
    get_order_by_code,
    refine_booking_advice,
    refine_order_status,
)

logger = logging.getLogger(__name__)
router = APIRouter()

# ── Câu trả lời cố định ──────────────────────────────────────────────
OOS_ANSWER = (
    "Xin lỗi, tôi chỉ có thể trả lời các câu hỏi liên quan đến nhà hàng Certified Flavor, "
    "chẳng hạn như thực đơn, giờ mở cửa, đặt bàn, dịch vụ và chính sách nhà hàng. "
    "Nếu cần hỗ trợ, vui lòng liên hệ trực tiếp: 0989608496."
)

NO_INFO_ANSWER = (
    "Xin lỗi, tôi chưa có thông tin chi tiết về vấn đề này. "
    "Bạn có thể liên hệ trực tiếp nhà hàng qua hotline 0989608496 "
    "hoặc nhắn tin fanpage để được hỗ trợ tốt nhất. "
    "Nếu bạn có câu hỏi khác về thực đơn, đặt bàn hay dịch vụ nhà hàng, tôi sẵn lòng giúp đỡ!"
)

HELP_ANSWER = """Đây là những gì tôi có thể giúp bạn tại nhà hàng Certified Flavor:

- Thực đơn & Gợi ý món ăn: Hỏi về các món ăn, đồ uống, giá cả, khẩu vị (cay/ngọt/mặn), cách chế biến, hải sản, món chay, combo...
  Ví dụ: “Có món nào cay không?”, “Sữa đậu nành giá bao nhiêu?”, “Gợi ý món cho trời nóng”

- Đặt bàn: Kiểm tra bàn trống, tư vấn khu vực ngồi theo số người và giờ yêu cầu.
  Ví dụ: “Tối nay 7h còn bàn cho 4 người không?”, “Đặt bàn tầng 4 được không?”

- Theo dõi đơn hàng: Kiểm tra trạng thái đơn, thời gian giao hàng, lịch sử đơn hàng của bạn.
  Ví dụ: “ORD-20260421-013 khi nào đến?”, “Đơn hàng của tôi đã giao chưa?”

- Thông tin nhà hàng: Giờ mở cửa, địa chỉ, quy trình đặt bàn, chính sách, thanh toán, ...
  Ví dụ: “Nhà hàng mấy giờ mở cửa?”, “Có cho mang thú cưng vào không?”

Bạn cần hỗ trợ gì, cứ hỏi nhé!
"""


def _resolve_intent(vector_intent: str, gpt_intent: str, gpt_confidence: float) -> str:
    """
    Kết hợp kết quả Vector Intent và GPT Intent để ra quyết định cuối cùng.
    
    Quy tắc ưu tiên:
    1. Nếu GPT confident cao (>= 0.8) --> tin GPT
    2. Nếu Vector và GPT đồng ý --> dùng kết quả đó
    3. Nếu khác nhau, GPT confident trung bình (>= 0.5) --> tin GPT  
    4. Nếu GPT confident thấp --> tin Vector
    """
    if gpt_intent == "UNKNOWN":
        logger.info(f"[Resolve Intent] GPT trả UNKNOWN → dùng Vector: {vector_intent}")
        return vector_intent
    
    if vector_intent == gpt_intent:
        logger.info(f"[Resolve Intent] Vector + GPT đồng ý: {vector_intent}")
        return vector_intent
    
    if gpt_confidence >= 0.8:
        logger.info(
            f"[Resolve Intent] GPT confident cao ({gpt_confidence:.2f}): "
            f"Vector={vector_intent} → GPT={gpt_intent} (chọn GPT)"
        )
        return gpt_intent
    
    if gpt_confidence >= 0.5:
        logger.info(
            f"[Resolve Intent] GPT confident trung bình ({gpt_confidence:.2f}): "
            f"Vector={vector_intent} → GPT={gpt_intent} (chọn GPT)"
        )
        return gpt_intent
    
    logger.info(
        f"[Resolve Intent] GPT confident thấp ({gpt_confidence:.2f}): "
        f"Vector={vector_intent}, GPT={gpt_intent} (chọn Vector)"
    )
    return vector_intent


@router.post("/ask", response_model=AskResponse, tags=["Chat"])
async def ask(
    body: AskRequest,
    embedder=Depends(get_embedder),
    intent_embedder=Depends(get_intent_embedder),
    mongo_collection=Depends(get_mongo_collection),
    menu_collection=Depends(get_menu_collection),
    users_cache_col=Depends(get_users_cache_col),
    conversations_col=Depends(get_conversations_col),
    messages_col=Depends(get_messages_col),
):
    """
    Endpoint chính để khách hàng đặt câu hỏi.

    Pipeline xử lý:
        1. Validate input
        2. Lấy lịch sử hội thoại gần đây
        3. Query Rewriting (Standalone Query)
        4. Vector Intent Classification (Local MiniLM — 0ms)
        5. GPT Intent Confirmation + Entity Extraction (~200ms)
        6. Intent Resolution (kết hợp Vector + GPT)
        7. Follow-up detection
        8. Route to handler:
           - OUT_OF_SCOPE --> từ chối ngay
           - MENU --> Vector Search menu_embeddings --> GPT tư vấn
           - BOOKING --> Live API reservation-service --> GPT tư vấn
           - ORDER_STATUS --> Live API order-service --> GPT tư vấn
           - GENERAL --> Vector Search knowledge_chunks --> GPT RAG
        9. Lưu lịch sử --> trả kết quả
    """
    # Bước 1: Validate 
    question = body.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Câu hỏi không được để trống")

    session_id = body.session_id
    user_id = body.user_id
    logger.info(f"Câu hỏi mới: '{question[:80]}' | session={session_id}")

    # Bước 2: Lấy lịch sử hội thoại gần đây
    chat_history = get_recent_messages(
        messages_col, user_id=user_id, session_id=session_id, limit=5
    )
    if chat_history:
        logger.info(f"Đã lấy {len(chat_history)} tin nhắn lịch sử cho context")

    # Bước 3: Query Rewriting (Tạo Standalone Query)
    standalone_query = rewrite_query(question, chat_history)

    # Bước 4: Vector Intent Classification (Local MiniLM — 0ms)
    vector_intent = classify_intent_with_vector(
        question=standalone_query,
        intent_embedder=intent_embedder,
    )
    logger.info(f"[Pipeline] Vector Intent: {vector_intent}")

    # Bước 5: GPT Intent Confirmation + Entity Extraction
    extracted = extract_entities(standalone_query, chat_history)
    gpt_intent = extracted.get("intent", "UNKNOWN")
    gpt_confidence = extracted.get("confidence", 0.5)
    logger.info(f"[Pipeline] GPT Intent: {gpt_intent} (confidence={gpt_confidence})")

    # Bước 6: Intent Resolution
    final_intent = _resolve_intent(vector_intent, gpt_intent, gpt_confidence)
    logger.info(f"[Pipeline] Final Intent: {final_intent}")

    # Bước 7: Follow-up detection
    if final_intent not in ["MENU", "BOOKING", "ORDER_STATUS", "HELP", "OUT_OF_SCOPE"]:
        if detect_follow_up_menu(question, chat_history):
            final_intent = "MENU"
            logger.info("[Pipeline] Follow-up detected → chuyển sang MENU intent")

    # Bước 8a: HELP --> Giới thiệu tính năng
    if final_intent == "HELP":
        logger.info("[Pipeline] HELP intent → trả hướng dẫn")
        save_chat_history(
            users_cache_col, conversations_col, messages_col,
            session_id=session_id, user_id=user_id,
            question=question, answer=HELP_ANSWER,
            source_chunk_ids=[], used_fallback=False, is_out_of_scope=False,
        )
        return AskResponse(answer=HELP_ANSWER, sources=[], source_chunk_ids=[], used_fallback=False)

    # Bước 8b: OUT_OF_SCOPE --> Từ chối ngay
    if final_intent == "OUT_OF_SCOPE":
        logger.warning(f"Câu hỏi ngoài phạm vi: '{question[:60]}'")
        save_chat_history(
            users_cache_col, conversations_col, messages_col,
            session_id=session_id, user_id=user_id,
            question=question, answer=OOS_ANSWER,
            source_chunk_ids=[], used_fallback=True, is_out_of_scope=True,
        )
        return AskResponse(answer=OOS_ANSWER, sources=[], source_chunk_ids=[], used_fallback=True)

    # Bước 8c: MENU INTENT
    if final_intent == "MENU":
        menu_texts, menu_metadata, menu_empty = retrieve_menu_context(
            query=standalone_query,
            embedder=embedder,
            menu_collection=menu_collection,
            top_k=5,
        )

        if not menu_empty and menu_texts:
            answer, used_fallback = refine_menu_recommendation(
                question=question,
                menu_texts=menu_texts,
                menu_metadata=menu_metadata,
                chat_history=chat_history,
                history_context=body.history_context,
            )
            save_chat_history(
                users_cache_col, conversations_col, messages_col,
                session_id=session_id, user_id=user_id,
                question=question, answer=answer,
                source_chunk_ids=[], used_fallback=used_fallback,
                is_out_of_scope=False,
            )

            # Chuẩn bị menu_items để frontend render card món ăn
            answer_lower = answer.lower()
            menu_items_payload = []
            
            for meta in (menu_metadata or []):
                name = meta.get("name", "")
                if not name: continue
                if name.lower() in answer_lower:
                    menu_items_payload.append({
                        "id": meta.get("id") or name,
                        "name": name,
                        "price": meta.get("price", ""),
                        "category": meta.get("category", ""),
                        "image": meta.get("image", ""),
                        "description": meta.get("description", ""),
                    })
            
            return AskResponse(
                answer=answer,
                sources=menu_texts,
                source_chunk_ids=[],
                used_fallback=used_fallback,
                menu_items=menu_items_payload if menu_items_payload else None,
            )

        logger.info("Menu embeddings trống hoặc không tìm thấy — fallback sang knowledge_chunks")

    # Bước 8c: BOOKING INTENT (LIVE DATA)
    if final_intent == "BOOKING":
        date = extracted.get("date")
        time = extracted.get("time") or "19:00:00" # Mặc định 7h tối nếu không nói giờ
        
        tables, api_error = await get_available_tables(date, time)
        
        # Nếu API lỗi  --> trả lời lỗi rõ ràng, không nói "không có bàn"
        if api_error:
            answer = api_error
            save_chat_history(
                users_cache_col, conversations_col, messages_col,
                session_id=session_id, user_id=user_id,
                question=question, answer=answer,
                source_chunk_ids=[], used_fallback=True,
                is_out_of_scope=False,
            )
            return AskResponse(
                answer=answer, sources=[], source_chunk_ids=[], used_fallback=True
            )
        
        answer, used_fallback = refine_booking_advice(
            question=question,
            tables=tables,
            entities=extracted,
            chat_history=chat_history
        )
        
        save_chat_history(
            users_cache_col, conversations_col, messages_col,
            session_id=session_id, user_id=user_id,
            question=question, answer=answer,
            source_chunk_ids=[], used_fallback=used_fallback,
            is_out_of_scope=False,
        )
        
        return AskResponse(
            answer=answer,
            sources=[],
            source_chunk_ids=[],
            used_fallback=used_fallback
        )

    # Bước 8e: ORDER STATUS INTENT (LIVE DATA)
    if final_intent == "ORDER_STATUS":
        order_code = extracted.get("order_code")
        
        if order_code:
            # Có mã đơn cụ thể --> lookup theo mã, không yêu cầu user_id
            order, api_error = await get_order_by_code(order_code)
            if api_error:
                answer = api_error
                save_chat_history(
                    users_cache_col, conversations_col, messages_col,
                    session_id=session_id, user_id=user_id,
                    question=question, answer=answer,
                    source_chunk_ids=[], used_fallback=True,
                    is_out_of_scope=False,
                )
                return AskResponse(
                    answer=answer, sources=[], source_chunk_ids=[], used_fallback=True
                )
            # Kiểm tra quyền sở hữu (chỉ khi đã đăng nhập)
            if order and user_id:
                cust_info = order.get("customer", {})
                # Backend Java dùng userId, nhưng để chắc chắn ta check cả customerId
                actual_customer_id = cust_info.get("userId") or cust_info.get("customerId")
                if actual_customer_id and actual_customer_id != user_id:
                    logger.warning(f"User {user_id} tried to access order {order_code} of another user ({actual_customer_id}).")
                    order = None
            orders = [order] if order else []

        elif user_id:
            # Không có mã đơn --> lấy toàn bộ đơn hàng của user
            orders, api_error = await get_customer_orders(user_id)
            if api_error:
                answer = api_error
                save_chat_history(
                    users_cache_col, conversations_col, messages_col,
                    session_id=session_id, user_id=user_id,
                    question=question, answer=answer,
                    source_chunk_ids=[], used_fallback=True,
                    is_out_of_scope=False,
                )
                return AskResponse(
                    answer=answer, sources=[], source_chunk_ids=[], used_fallback=True
                )
        else:
            # Không đăng nhập, không có mã đơn --> yêu cầu cung cấp thêm thông tin
            no_id_answer = (
                "Vui lòng cung cấp mã đơn hàng (ví dụ: ORD-20260421-013) để tôi có thể kiểm tra giúp bạn. "
                "Hoặc nếu bạn đã đăng nhập, tôi có thể xem toàn bộ lịch sử đơn hàng của bạn."
            )
            save_chat_history(
                users_cache_col, conversations_col, messages_col,
                session_id=session_id, user_id=user_id,
                question=question, answer=no_id_answer,
                source_chunk_ids=[], used_fallback=True, is_out_of_scope=False,
            )
            return AskResponse(answer=no_id_answer, sources=[], source_chunk_ids=[], used_fallback=True)


        answer, used_fallback = refine_order_status(
            question=question,
            orders=orders,
            chat_history=chat_history
        )
        
        save_chat_history(
            users_cache_col, conversations_col, messages_col,
            session_id=session_id, user_id=user_id,
            question=question, answer=answer,
            source_chunk_ids=[], used_fallback=used_fallback,
            is_out_of_scope=False,
        )
        
        return AskResponse(
            answer=answer,
            sources=[],
            source_chunk_ids=[],
            used_fallback=used_fallback
        )

    # Bước 8e: GENERAL INTENT (KNOWLEDGE RAG)
    context_chunks, chunk_ids, no_relevant_found = retrieve_context(
        query=standalone_query,
        embedder=embedder,
        mongo_collection=mongo_collection,
        top_k=3,
    )

    # Không tìm thấy thông tin phù hợp trong knowledge base
    # NHƯNG câu hỏi đã được GPT xác nhận là GENERAL (liên quan nhà hàng)
    # --> Trả lời "chưa có thông tin" thay vì "ngoài phạm vi"
    if no_relevant_found or not context_chunks:
        logger.info(
            f"Không tìm thấy context phù hợp cho câu hỏi GENERAL: '{question[:60]}'. "
            f"Trả lời 'chưa có thông tin' (KHÔNG phải out-of-scope)."
        )
        save_chat_history(
            users_cache_col, conversations_col, messages_col,
            session_id=session_id, user_id=user_id,
            question=question, answer=NO_INFO_ANSWER,
            source_chunk_ids=[], used_fallback=True, is_out_of_scope=False,
        )
        return AskResponse(answer=NO_INFO_ANSWER, sources=[], source_chunk_ids=[], used_fallback=True)

    # Bước 9: GPT Generation + lưu lịch sử
    answer, used_fallback = refine_with_gpt(
        question=standalone_query,
        context_chunks=context_chunks,
        chat_history=chat_history,
        history_context=body.history_context,
    )

    logger.info("GPT-4o-mini trả lời thành công" if not used_fallback else "Dùng fallback mechanism")

    save_chat_history(
        users_cache_col, conversations_col, messages_col,
        session_id=session_id, user_id=user_id,
        question=question, answer=answer,
        source_chunk_ids=chunk_ids,
        used_fallback=used_fallback,
        is_out_of_scope=False,
    )

    return AskResponse(
        answer=answer,
        sources=context_chunks,
        source_chunk_ids=chunk_ids,
        used_fallback=used_fallback,
    )
