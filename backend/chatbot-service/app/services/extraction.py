import logging
import json
import datetime
from typing import Optional, Dict, Any, List
from openai import OpenAI
from app.config import settings

logger = logging.getLogger(__name__)

EXTRACTION_SYSTEM_PROMPT = """Bạn là chuyên gia phân loại ý định (intent) và trích xuất thông tin từ câu hỏi của khách hàng cho hệ thống nhà hàng Certified Flavor.

BƯỚC 1: PHÂN LOẠI Ý ĐỊNH (intent)
Xác định ý định của khách hàng. Chỉ chọn MỘT trong các giá trị sau:

- "MENU": Hỏi về món ăn, thực đơn, giá cả món, gợi ý món, đồ uống, nguyên liệu, khẩu vị (cay/ngọt/mặn), phương thức chế biến (nướng/chiên/hấp), dinh dưỡng, combo.
  Ví dụ: "có món cay không?", "sữa đậu nành giá bao nhiêu?", "gợi ý món cho trời nóng", "có món chay không?"

- "BOOKING": Hỏi về đặt bàn, kiểm tra bàn trống, giữ chỗ.
  Ví dụ: "còn bàn cho 4 người không?", "đặt bàn tối nay 7h"

- "ORDER_STATUS": Hỏi về trạng thái đơn hàng, theo dõi đơn, thời gian giao hàng, đơn đến chưa, đơn ở đâu rồi, đơn đã xong chưa.
  Mã đơn có thể có các định dạng: CF123, ORD-20260421-013, #12345, hoặc bất kỳ chuỗi số/chữ nào mà khách gọi là "mã đơn".
  Ví dụ: "ORD-20260421-013 khi nào đến?", "đơn CF123 thế nào rồi?", "đơn tôi giao chưa?", "bạn có thể làm gì với đơn hàng?"

- "GENERAL": Hỏi về thông tin nhà hàng KHÔNG phải món ăn: giờ mở cửa, địa chỉ, chính sách (thú cưng, hút thuốc, đặt cọc...), wifi, gửi xe, thanh toán, tiệc, sự kiện, khuyến mãi chung.
  Ví dụ: "mấy giờ mở cửa?", "có cho mang thú cưng không?", "wifi mật khẩu gì?"

- "HELP": Khách hàng hỏi về khả năng của chatbot, muốn biết chatbot có thể hỗ trợ gì, hoặc hỏi "bạn có thể làm gì?", "chatbot hỗ trợ gì?".
  Ví dụ: "bạn có thể giúp tôi gì?", "chatbot này làm được gì?", "tôi cần hỗ trợ gì có thể hỏi bạn", "bạn biết gì?", "làm thế nào để sử dụng chatbot"

- "OUT_OF_SCOPE": Câu hỏi HOÀN TOÀN không liên quan đến nhà hàng, ẩm thực, hay dịch vụ ăn uống.
  Ví dụ: "thủ đô Việt Nam là gì?", "giải bài toán này", "kể chuyện cười", "viết code Python"

QUAN TRỌNG:
- Nếu câu hỏi có LIÊN QUAN đến nhà hàng dù chỉ gián tiếp → GENERAL, KHÔNG PHẢI OUT_OF_SCOPE.
- Nếu câu nhắc đến một mã đơn hàng cụ thể hoặc hỏi về trạng thái/thời gian đơn → ORDER_STATUS.
- Khi có mã đơn trong câu hỏi, hãy trích xuất NGUYÊN VĂN mã đó vào trường order_code.

BƯỚC 2: TRÍCH XUẤT THỰC THỂ (chỉ khi intent là BOOKING hoặc ORDER_STATUS)
- date: Định dạng YYYY-MM-DD. Nếu "tối nay" hoặc không nói ngày → dùng ngày hiện tại. Nếu "mai" → ngày hiện tại + 1.
- time: Định dạng HH:mm:ss. "7h tối" → "19:00:00". Không nói giờ → null.
- guest_count: Số người (integer). Mặc định 2 nếu không đề cập.
- order_code: Mã đơn hàng NGUYÊN VĂN như khách viết (ví dụ: CF123, ORD-20260421-013, #456...). Không có → null.
  LƯU Ý: Trích xuất TOÀN BỘ chuỗi ký tự là mã đơn, bao gồm cả tiền tố như "ORD-", "#", v.v.

Thời gian hiện tại: {current_time}

ĐỊNH DẠNG TRẢ VỀ: JSON duy nhất với các field:
- "intent": string (bắt buộc)
- "confidence": float 0.0-1.0 (mức độ chắc chắn)
- "date": string hoặc null (chỉ cho BOOKING)
- "time": string hoặc null (chỉ cho BOOKING)
- "guest_count": integer hoặc null (chỉ cho BOOKING)
- "order_code": string hoặc null (chỉ cho ORDER_STATUS)
"""

def extract_entities(question: str, chat_history: list = None) -> Dict[str, Any]:
    """
    Sử dụng LLM để phân loại intent chính xác và trích xuất thực thể.
    Hỗ trợ 6 intent: MENU, BOOKING, ORDER_STATUS, GENERAL, HELP, OUT_OF_SCOPE.
    """
    if not settings.openai_api_key:
        logger.warning("OpenAI API Key is missing, cannot extract entities.")
        return {"intent": "UNKNOWN", "confidence": 0.0}

    current_time = datetime.datetime.now()
    formatted_now = current_time.strftime("%Y-%m-%d %H:%M:%S (Thứ %w)") # %w: 0-6 (0 là CN)
    
    # Chuẩn bị lịch sử hội thoại để hiểu ngữ cảnh (ví dụ: hỏi tiếp nối)
    history_str = ""
    if chat_history:
        history_str = "\\n".join([f"User: {h['question']}\\nAI: {h['answer']}" for h in chat_history[-2:]])

    prompt = f"""Lịch sử gần đây:
{history_str}

Câu hỏi mới nhất: {question}

Hãy phân loại intent và trích xuất thực thể. Trả về JSON:"""

    try:
        client = OpenAI(api_key=settings.openai_api_key)
        response = client.chat.completions.create(
            model=settings.openai_model,
            messages=[
                {"role": "system", "content": EXTRACTION_SYSTEM_PROMPT.format(current_time=formatted_now)},
                {"role": "user", "content": prompt}
            ],
            response_format={"type": "json_object"},
            temperature=0,
        )
        
        extracted_data = json.loads(response.choices[0].message.content)
        logger.info(f"[Extraction] Result: {extracted_data}")
        return extracted_data
    except Exception as e:
        logger.error(f"[Extraction] Error: {e}")
        return {"intent": "UNKNOWN", "confidence": 0.0}
