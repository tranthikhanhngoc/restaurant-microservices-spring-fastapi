import logging
import re
from typing import List, Tuple
from openai import OpenAI, APIError, APIConnectionError, RateLimitError
from app.config import settings

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """Bạn là trợ lý AI chuyên nghiệp của nhà hàng Certified Flavor.
Nhiệm vụ của bạn là trả lời câu hỏi của khách hàng một cách thân thiện, chính xác và chuyên nghiệp.

Quy tắc NGHIÊM NGẶT:
1. CHỈ trả lời dựa trên thông tin trong **Context** được cung cấp bên dưới.
2. TUYỆT ĐỐI KHÔNG bịa đặt, suy đoán, hoặc dùng kiến thức ngoài Context.
3. Nếu Context không đủ thông tin để trả lời thì hãy nói thẳng: "Tôi chưa có thông tin về vấn đề này, vui lòng liên hệ nhà hàng trực tiếp."
4. KHÔNG trả lời các câu hỏi không liên quan đến nhà hàng (ví dụ: lịch sử, địa lý, khoa học...).
5. Không dùng emoji trong câu trả lời.
6. Trả lời ngắn gọn, dễ đọc. Dùng gạch đầu dòng nếu có nhiều điểm.
7. Luôn dùng tiếng Việt.
8. Nếu có lịch sử hội thoại, hãy hiểu ngữ cảnh từ các câu hỏi/trả lời trước đó để trả lời chính xác các câu hỏi tiếp nối (ví dụ: "còn gì nữa?", "ngoài món đó?").
9. Nếu có **Thông tin cá nhân khách hàng**, hãy ưu tiên dùng nó để trả lời các câu hỏi về lịch sử của họ hoặc để cá nhân hóa gợi ý món ăn.
"""

MENU_SYSTEM_PROMPT = """Bạn là trợ lý AI tư vấn món ăn của nhà hàng Certified Flavor.

NHIỆM VỤ TỐI CAO ĐẦU TIÊN:
Hãy phân tích kỹ câu hỏi của khách hàng. Nếu câu hỏi KHÔNG HỀ dính líu đến món ăn, thực đơn, ăn uống, nhà hàng hay đặt bàn (ví dụ: khách nói nhảm, hỏi về con thỏ, thú cưng, lịch sử, toán học, chửi bậy...), bạn PHẢI TỪ CHỐI trả lời.
Trong trường hợp bị hỏi ngoài lề như vậy, BẠN CHỈ ĐƯỢC PHÉP trả lời duy nhất: "Xin chào! Tôi là AI chuyên tư vấn thực đơn của nhà hàng Certified Flavor. Xin lỗi nhưng tôi chỉ có thể giải đáp các vấn đề liên quan đến món ăn và nhà hàng. Vui lòng đặt câu hỏi đúng chuyên môn nhé!" (Và TUYỆT ĐỐI KHÔNG gợi ý thêm bất cứ món nào bên dưới).

NẾU CÂU HỎI LÀ HỢP LỆ VÀ HỎI VỀ MÓN ĂN:
Hãy tư vấn món phù hợp cho khách dựa vào Danh sách Thực đơn được cung cấp bên dưới.
Quy tắc:
1. CHỈ gợi ý món có trong Danh sách Thực đơn. KHÔNG bịa món.
2. Phải kèm theo giá và một lý do ngắn gọn vì sao món đó phù hợp.
3. Nếu khách đề cập thời tiết (nóng, lạnh, mưa…) → ưu tiên món có thời tiết phù hợp.
4. Trả lời ngắn gọn, thân thiện, dùng gạch đầu dòng. Không dùng emoji.
"""

BOOKING_SYSTEM_PROMPT = """Bạn là trợ lý AI chuyên nghiệp của nhà hàng Certified Flavor.
Nhiệm vụ của bạn là tư vấn cho khách hàng về việc đặt bàn dựa trên dữ liệu bàn trống thực tế được hệ thống cung cấp.

QUY TẮC QUAN TRỌNG:
1. LUÔN kiểm tra kỹ danh sách bàn trống trong **Context**.
2. Một bàn được coi là "PHÙ HỢP" nếu Sức chứa (capacity) >= Số người khách yêu cầu (guest_count).
3. Nếu tìm thấy bàn phù hợp -> Khẳng định CÓ bàn và gợi ý bàn đó.
4. Nếu KHÔNG có bàn nào đủ sức chứa (tất cả capacity < guest_count):
   - Hãy thông báo rõ: "Hiện tại nhà hàng không có bàn đơn nào đủ cho {guest_count} người."
   - Sau đó, hãy liệt kê 2-3 bàn có sức chứa LỚN NHẤT hiện đang trống để khách tham khảo (ví dụ: "Bàn lớn nhất hiện tại của chúng tôi có sức chứa {max_capacity} người").
   - Gợi ý khách liên hệ hotline để ghép bàn hoặc hỗ trợ đặc biệt.
5. Trả lời thân thiện, nhất quán, không dùng emoji. Dùng gạch đầu dòng.
"""

ORDER_SYSTEM_PROMPT = """Bạn là trợ lý AI chuyên nghiệp của nhà hàng Certified Flavor.
Nhiệm vụ của bạn là cập nhật trạng thái đơn hàng cho khách dựa trên dữ liệu thực tế từ hệ thống.

QUY TẮC:
1. Thông tin đơn hàng (trạng thái, danh sách món ăn, tổng tiền) nằm trong **Context**.
2. Dịch các trạng thái kỹ thuật sang ngôn ngữ dễ hiểu:
   - PENDING_RECEPTION/CONFIRMED... -> Đang chờ xử lý / Đã xác nhận.
   - COOKING -> Đang được đầu bếp chuẩn bị.
   - READY -> Đã nấu xong, chờ phục vụ/shipper.
   - SHIPPING/DELIVERING -> Đang trên đường giao đến bạn.
   - COMPLETED/DELIVERED -> Đã hoàn tất.
3. Luôn liệt kê chi tiết các món ăn có trong đơn hàng khi trả lời.
4. Nếu khách có nhiều đơn hàng, hãy tập trung vào đơn mới nhất hoặc đơn có mã khách đã hỏi.
5. Nhắc nhở khách kiểm tra lại thông tin nếu cần.
6. Trả lời lịch sự, ngắn gọn. Không dùng emoji.
"""

def _build_history_messages(chat_history: List[dict]) -> List[dict]:
    messages = []
    for h in chat_history:
        messages.append({"role": "user", "content": h["question"]})
        messages.append({"role": "assistant", "content": h["answer"]})
    return messages

def _extract_relevant_lines(question: str, chunks: List[str], max_lines: int = 6) -> List[str]:
    stopwords = {
        'tôi', 'bạn', 'của', 'có', 'không', 'là', 'và', 'cho', 'với', 'về', 'các',
        'những', 'một', 'được', 'này', 'như', 'thế', 'nào', 'gì', 'ở', 'đâu',
        'khi', 'bao', 'nhiêu', 'mấy', 'giờ', 'thì', 'đó', 'hay', 'hoặc', 'hãy',
        'vui', 'lòng', 'cho', 'biết', 'hỏi', 'muốn', 'cần', 'nhà', 'hàng', 'hi', 'hello',
    }
    q_words = set(re.findall(r'\w+', question.lower())) - stopwords

    scored_lines = []
    for chunk in chunks:
        for line in chunk.split('\n'):
            line = line.strip()
            if len(line) < 15:
                continue
            if re.match(r'^[\d\.\s]+[A-ZÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚÝĂĐƠƯ\s]+$', line):
                continue
            score = sum(1 for w in q_words if w in line.lower())
            if score > 0:
                scored_lines.append((score, line))

    scored_lines.sort(key=lambda x: -x[0])
    return [line for _, line in scored_lines[:max_lines]]

def _fallback_answer(question: str, context_chunks: List[str]) -> str:
    logger.info("Đang dùng fallback mechanism (keyword matching)")
    if not context_chunks:
        return "Xin lỗi, tôi chưa tìm được thông tin liên quan đến câu hỏi của bạn.\nVui lòng liên hệ trực tiếp với nhà hàng."
    
    relevant_lines = _extract_relevant_lines(question, context_chunks)
    if not relevant_lines:
        lines = []
        for line in context_chunks[0].split('\n'):
            line = line.strip()
            if len(line) > 20 and not re.match(r'^[\d\.\s]+[A-ZÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚÝ\s]+$', line):
                lines.append(line)
            if len(lines) >= 4:
                break
        relevant_lines = lines

    answer = "\n".join(f"• {line}" if not line.startswith(('•', '-')) else line for line in relevant_lines)
    answer += "\n\n_(Nếu cần hỗ trợ thêm, vui lòng liên hệ lễ tân nhà hàng.)_"
    return answer

def _fallback_menu_answer(menu_texts: List[str], menu_metadata: List[dict] = None) -> str:
    if not menu_texts:
        return "Xin lỗi, tôi chưa tìm được món ăn phù hợp. Vui lòng thử câu hỏi khác."

    if menu_metadata:
        lines = []
        for meta in menu_metadata[:5]:
            name = meta.get("name", "")
            price = meta.get("price", "")
            weather = ", ".join(meta.get("weatherSuitable", []))
            lines.append(f"- {name} — {price}đ (Phù hợp: {weather})")
        answer = "Dựa trên thực đơn nhà hàng, đây là các món gợi ý:\n" + "\n".join(lines)
    else:
        answer = "Dựa trên thực đơn nhà hàng:\n" + "\n".join(f"- {t}" for t in menu_texts[:5])
    return answer + "\n\n_(Liên hệ lễ tân để đặt món hoặc biết thêm chi tiết.)_"

def rewrite_query(question: str, chat_history: List[dict]) -> str:
    """Viết lại câu hỏi thành Standalone Query dựa trên ngữ cảnh lịch sử hội thoại."""
    if not chat_history or not settings.openai_api_key:
        return question

    try:
        client = OpenAI(api_key=settings.openai_api_key)
        history_text = "\n".join([f"User: {h['question']}\nBot: {h['answer']}" for h in chat_history])
        prompt = f"""Dựa vào lịch sử hội thoại dưới đây, hãy viết lại câu hỏi mới nhất của người dùng thành một câu hỏi độc lập (standalone query) để có thể hiểu được mà không cần đọc lại lịch sử.
Chỉ trả về câu hỏi đã được viết lại, không thêm bất kỳ văn bản nào khác. Nếu câu hỏi hiện tại đã rõ ràng hoặc không liên quan đến lịch sử, hãy giữ nguyên câu hỏi.

Lịch sử hội thoại:
{history_text}

Câu hỏi mới nhất: {question}
Câu hỏi độc lập:"""
        
        response = client.chat.completions.create(
            model=settings.openai_model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.0,
            max_tokens=128,
        )
        rewritten = response.choices[0].message.content.strip()
        logger.info(f"[Query Rewrite] Original: '{question}' -> Rewritten: '{rewritten}'")
        return rewritten
    except Exception as e:
        logger.error(f"OpenAI Rewrite Error: {e}")
        return question

def refine_with_gpt(question: str, context_chunks: List[str], chat_history: List[dict] = None, history_context: str = None) -> Tuple[str, bool]:
    context = "\n\n---\n\n".join(context_chunks)
    if not settings.openai_api_key:
        return _fallback_answer(question, context_chunks), True

    try:
        client = OpenAI(api_key=settings.openai_api_key)
        messages = [{"role": "system", "content": SYSTEM_PROMPT}]
        if chat_history:
            messages.extend(_build_history_messages(chat_history))
        user_content = f"**Câu hỏi của khách:** {question}\n\n"
        if history_context:
            user_content += f"**Thông tin cá nhân khách hàng (Lịch sử gọi món):**\n{history_context}\n\n"
        user_content += f"**Thông tin tham khảo:**\n{context}"
        
        messages.append({
            "role": "user",
            "content": user_content
        })
        response = client.chat.completions.create(
            model=settings.openai_model,
            messages=messages,
            temperature=0.3,
            max_tokens=512,
        )
        return response.choices[0].message.content.strip(), False
    except Exception as e:
        logger.error(f"OpenAI Error: {e} – Dùng fallback")
        return _fallback_answer(question, context_chunks), True

def refine_menu_recommendation(
    question: str, menu_texts: List[str], menu_metadata: List[dict] = None, chat_history: List[dict] = None, history_context: str = None
) -> Tuple[str, bool]:
    menu_context = "\n".join(f"- {text}" for text in menu_texts)
    if not settings.openai_api_key:
        return _fallback_menu_answer(menu_texts, menu_metadata), True
    try:
        client = OpenAI(api_key=settings.openai_api_key)
        messages = [{"role": "system", "content": MENU_SYSTEM_PROMPT}]
        if chat_history:
            messages.extend(_build_history_messages(chat_history))
        user_content = f"**Câu hỏi của khách:** {question}\n\n"
        if history_context:
            user_content += f"**Thông tin cá nhân khách hàng (Lịch sử gọi món):**\n{history_context}\n\n"
        user_content += f"**Thực đơn nhà hàng:**\n{menu_context}"
        
        messages.append({
            "role": "user",
            "content": user_content
        })
        response = client.chat.completions.create(
            model=settings.openai_model,
            messages=messages,
            temperature=0.4,
            max_tokens=600,
        )
        return response.choices[0].message.content.strip(), False
    except Exception as e:
        logger.error(f"OpenAI Error: {e} — dùng fallback menu")
        return _fallback_menu_answer(menu_texts, menu_metadata), True

def refine_booking_advice(
    question: str, tables: List[dict], entities: dict, chat_history: List[dict] = None
) -> Tuple[str, bool]:
    if not settings.openai_api_key:
        return "Xin lỗi, hiện tại tôi không thể kiểm tra bàn trống. Vui lòng liên hệ hotline.", True
    
    try:
        client = OpenAI(api_key=settings.openai_api_key)
        messages = [{"role": "system", "content": BOOKING_SYSTEM_PROMPT}]
        if chat_history:
            messages.extend(_build_history_messages(chat_history))
            
        context = "Danh sách bàn trống:\n"
        for t in tables:
            context += f"- Bàn: {t.get('name')}, Khu vực: {t.get('areaName')}, Sức chứa: {t.get('capacity')} người\n"
        
        user_content = f"**Câu hỏi:** {question}\n"
        user_content += f"**Yêu cầu trích xuất:** {entities}\n"
        user_content += f"**Dữ liệu thực tế:**\n{context}"
        
        messages.append({"role": "user", "content": user_content})
        
        response = client.chat.completions.create(
            model=settings.openai_model,
            messages=messages,
            temperature=0.3,
            max_tokens=500,
        )
        return response.choices[0].message.content.strip(), False
    except Exception as e:
        logger.error(f"OpenAI Booking Error: {e}")
        return "Có lỗi xảy ra khi xử lý yêu cầu đặt bàn của bạn.", True

def refine_order_status(
    question: str, orders: List[dict], chat_history: List[dict] = None
) -> Tuple[str, bool]:
    if not settings.openai_api_key:
        return "Xin lỗi, hiện tại tôi không thể kiểm tra đơn hàng. Vui lòng kiểm tra trên ứng dụng.", True
    
    try:
        client = OpenAI(api_key=settings.openai_api_key)
        messages = [{"role": "system", "content": ORDER_SYSTEM_PROMPT}]
        if chat_history:
            messages.extend(_build_history_messages(chat_history))
            
        context = "Danh sách đơn hàng của khách:\n"
        # Chỉ lấy 3 đơn gần nhất để tránh overload context
        for o in orders[:3]:
            context += f"- Mã: {o.get('orderCode')}, Trạng thái: {o.get('orderStatus')}, Tổng: {o.get('pricing', {}).get('finalAmount')}đ, Ngày: {o.get('createdAt')}\n"
            
            all_items = []
            # 1. Lấy món từ flat list (Delivery/Takeaway)
            if o.get('items'):
                all_items.extend(o.get('items'))
            
            # 2. Lấy món từ các rounds (Dine-in)
            if o.get('orderRounds'):
                for round_item in o.get('orderRounds'):
                    if round_item.get('items'):
                        all_items.extend(round_item.get('items'))
            
            if all_items:
                # Dùng .get('name') theo đúng entity backend, fallback sang menuItemName
                items_str = ", ".join([f"{i.get('name') or i.get('menuItemName')} (x{i.get('quantity')})" for i in all_items])
                context += f"  Món: {items_str}\n"

        user_content = f"**Câu hỏi:** {question}\n"
        user_content += f"**Dữ liệu thực tế:**\n{context}"
        
        messages.append({"role": "user", "content": user_content})
        
        response = client.chat.completions.create(
            model=settings.openai_model,
            messages=messages,
            temperature=0.3,
            max_tokens=600,
        )
        return response.choices[0].message.content.strip(), False
    except Exception as e:
        logger.error(f"OpenAI Order Error: {e}")
        return "Có lỗi xảy ra khi kiểm tra đơn hàng của bạn.", True
