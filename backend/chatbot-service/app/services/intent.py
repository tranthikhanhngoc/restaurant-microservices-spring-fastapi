import logging
from typing import List
import numpy as np

logger = logging.getLogger(__name__)

# ── 1.1 Keyword lists (fallback) ──────────────────────────────────────

MENU_KEYWORDS = [
    # --- Hỏi chung về thực đơn ---
    'ăn gì', 'món gì', 'thực đơn', 'menu', 'gợi ý món', 'tư vấn món', 'đề xuất món',
    'khai vị', 'tráng miệng', 'cocktail', 'món chính', 'đồ uống',
    'bán chạy', 'signature', 'đặc biệt', 'món nào ngon',
    # --- Đặc tính / khẩu vị ---
    'cay', 'ngọt', 'mặn', 'chua', 'béo', 'thanh', 'đắng',
    'nóng', 'lạnh', 'nguội', 'ấm',
    # --- Phương thức chế biến ---
    'nướng', 'chiên', 'hấp', 'xào', 'luộc', 'hầm', 'sống', 'quay', 'rang',
    # --- Nguyên liệu / loại món ---
    'thịt', 'cá', 'tôm', 'gà', 'bò', 'heo', 'rau', 'chay', 'hải sản', 'nấm',
    'salad', 'soup', 'súp', 'lẩu', 'mì', 'cơm', 'phở', 'bún',
    # --- Giá cả ---
    'giá', 'bao nhiêu', 'đắt', 'rẻ', 'mắc', 'giá bao nhiêu', 'giá tiền',
    # --- Đồ uống ---
    'trà', 'cà phê', 'sinh tố', 'nước ép', 'bia', 'rượu', 'sữa', 'smoothie',
    'nước ngọt', 'nước suối', 'cocktail', 'mocktail', 'soda',
    # --- Gợi ý / tư vấn ---
    'ngon', 'nên ăn', 'phù hợp', 'có gì', 'nên gọi', 'nên uống', 'nên thử',
    'có món', 'có gì ăn', 'gọi gì', 'ăn gì ngon', 'uống gì',
    # --- Dinh dưỡng / chế độ ăn ---
    'ít calo', 'healthy', 'thuần chay', 'không đường', 'diet',
    'dị ứng', 'không gluten', 'không lactose',
    # --- Combo / set ---
    'combo', 'set', 'phần ăn', 'suất ăn',
]

BOOKING_KEYWORDS = [
    'đặt bàn', 'giữ chỗ', 'còn bàn', 'bàn trống', 'mấy giờ có bàn', 'bàn cho', 'người',
    'khu vực', 'phòng riêng', 'chỗ ngồi', 'đặt chỗ', 'hẹn trước',
    'book bàn', 'reservation', 'đặt trước',
]

ORDER_KEYWORDS = [
    'đơn hàng', 'trạng thái', 'kiểm tra đơn', 'mã đơn', 'giao chưa', 
    'đang ở đâu', 'đã xong chưa', 'hủy đơn', 'lịch sử đơn',
    'order', 'tracking', 'theo dõi đơn',
]

GENERAL_KEYWORDS = [
    'giờ mở cửa', 'mấy giờ mở', 'mấy giờ đóng', 'địa chỉ', 'ở đâu', 'đường nào',
    'wifi', 'mật khẩu', 'gửi xe', 'đỗ xe', 'parking',
    'thanh toán', 'thẻ', 'ví điện tử', 'momo', 'zalopay',
    'chính sách', 'quy định', 'đặt cọc',
    'hotline', 'liên hệ', 'số điện thoại',
    'tiệc', 'sinh nhật', 'sự kiện', 'party',
    'thú cưng', 'pet', 'chó', 'mèo',
    'trẻ em', 'ghế trẻ em', 'baby chair',
    'hút thuốc', 'smoking',
    'khuyến mãi', 'giảm giá', 'voucher', 'tích điểm',
    'giao hàng', 'delivery', 'ship',
]

HELP_KEYWORDS = [
    'bạn có thể làm gì', 'chatbot làm được gì', 'hỗ trợ gì', 'bạn biết gì',
    'có thể hỏi gì', 'được hỏi gì', 'tôi cần gì', 'hướng dẫn sử dụng',
    'chatbot này', 'trợ lý có thể', 'bạn giúp được gì', 'làm được gì',
    'có thể làm gì', 'giúp tôi gì', 'bạn hỗ trợ', 'hỏi về gì',
]

FOLLOW_UP_KEYWORDS = [
    'còn gì', 'ngoài ra', 'thêm', 'khác', 'nữa không', 'gì nữa',
    'còn món', 'ngoài món', 'cái khác', 'gì khác', 'đề xuất thêm',
    'thêm gợi ý', 'còn không',
]

def detect_menu_intent(question: str) -> bool:
    """Keyword matching — fallback cho classify_intent_with_vector."""
    return any(kw in question.lower() for kw in MENU_KEYWORDS)

def detect_booking_intent(question: str) -> bool:
    return any(kw in question.lower() for kw in BOOKING_KEYWORDS)

def detect_order_intent(question: str) -> bool:
    return any(kw in question.lower() for kw in ORDER_KEYWORDS)

def detect_general_intent(question: str) -> bool:
    """Keyword matching cho GENERAL intent."""
    return any(kw in question.lower() for kw in GENERAL_KEYWORDS)

def detect_help_intent(question: str) -> bool:
    """Keyword matching cho HELP intent."""
    return any(kw in question.lower() for kw in HELP_KEYWORDS)

def detect_follow_up_menu(question: str, chat_history: List[dict]) -> bool:
    """Phát hiện câu hỏi tiếp nối về menu dựa trên lịch sử."""
    if not chat_history:
        return False
    q_lower = question.lower()
    is_follow_up = any(kw in q_lower for kw in FOLLOW_UP_KEYWORDS)
    if not is_follow_up:
        return False
    last_answer = chat_history[-1].get("answer", "").lower()
    last_question = chat_history[-1].get("question", "").lower()
    menu_signals = ['món', 'giá', 'đ', 'thực đơn', 'gợi ý', 'phù hợp', 'thời tiết', 'ăn']
    return any(sig in last_answer or sig in last_question for sig in menu_signals)

# ── 1.2 Anchor Vectors ────────────────────────────────────────────────

MENU_ANCHORS = [
    # --- Hỏi chung về thực đơn ---
    "cho xem thực đơn nhà hàng", "nhà hàng có món gì ngon", "gợi ý món ăn cho tôi",
    "giá món ăn bao nhiêu", "đồ uống có những gì", "cho xem thực đơn",
    "thực đơn hôm nay có gì", "món ăn giá rẻ", "bạn có món gì ngon không",
    # --- Đặc tính / khẩu vị ---
    "nhà hàng có món gì cay không", "có món nào chua ngọt không",
    "có món gì thanh nhẹ không", "có món gì ăn mát không",
    "có món nào không cay không", "cho tôi món ngọt",
    # --- Phương thức chế biến ---
    "cho xem các món nướng", "có món chiên giòn nào không",
    "nhà hàng có lẩu không", "có món hấp không",
    # --- Nguyên liệu ---
    "có món hải sản không", "có món chay không", "các món gà có gì",
    "cho xem các món bò", "có món cá nào ngon", "có món tôm không",
    "có món nấm không", "nhà hàng có salad không",
    # --- Giá cả ---
    "sữa đậu nành giá bao nhiêu", "món này bao nhiêu tiền",
    "món nào rẻ nhất", "giá cả thực đơn như thế nào",
    "có món nào dưới 100k không", "giá một phần cơm bao nhiêu",
    "cocktail giá bao nhiêu", "đồ uống giá bao nhiêu",
    # --- Đồ uống ---
    "có đồ uống gì mát không", "cho xem menu đồ uống",
    "cà phê có những loại nào", "trà nào ngon", "có sinh tố không",
    "cocktail có những loại nào", "có bia không",
    # --- Thời tiết ---
    "trời nóng nên ăn gì", "trời lạnh có món gì ấm",
    "tư vấn món phù hợp thời tiết", "mùa hè nên uống gì",
    # --- Đặc biệt ---
    "món nào bán chạy nhất", "món signature của nhà hàng là gì",
    "khai vị nên chọn món gì", "combo ăn trưa gồm những gì",
    "có món tráng miệng không", "có khuyến mãi món nào không",
    # --- Dinh dưỡng ---
    "có món ít calo không", "món nào phù hợp cho trẻ em",
    "có đồ ăn healthy không", "có món thuần chay không",
    # --- Hỏi giá cụ thể ---
    "phở bò giá bao nhiêu", "trà sữa bao nhiêu tiền", "cơm chiên giá bao nhiêu",
]

BOOKING_ANCHORS = [
    "còn bàn cho 4 người không", "đặt bàn tối nay lúc 7h", "nhà hàng còn chỗ trống không",
    "muốn đặt bàn cho gia đình", "bàn trống lúc 12h trưa mai", "có bàn khu vực sân vườn không",
    "đặt chỗ cho 2 người", "kiểm tra bàn trống", "còn bàn không bạn",
    "7h tối nay còn bàn không", "đặt bàn 10 người", "có phòng riêng không",
    "tôi muốn giữ chỗ trước", "có bàn VIP không", "đặt bàn cuối tuần",
]

ORDER_ANCHORS = [
    "kiểm tra trạng thái đơn hàng", "đơn hàng của tôi đang ở đâu", "mã đơn CF123 thế nào rồi",
    "đã giao hàng chưa", "đơn hàng hôm nay", "hủy đơn giúp tôi",
    "kiểm tra đơn hàng", "lịch sử đặt hàng của tôi", "đơn hàng đã xong chưa",
    "theo dõi đơn hàng", "đơn hàng đang nấu chưa",
]

GENERAL_ANCHORS = [
    # --- Giờ / Địa chỉ ---
    "nhà hàng mấy giờ mở cửa", "địa chỉ nhà hàng ở đâu",
    "nhà hàng nằm ở đường nào", "nhà hàng đóng cửa lúc mấy giờ",
    # --- Tiện ích ---
    "có chỗ gửi xe không", "mật khẩu wifi là gì",
    "quán có chỗ gửi xe ô tô không", "có bãi đậu xe không",
    # --- Thanh toán ---
    "có hỗ trợ thanh toán thẻ không", "có chấp nhận ví điện tử không",
    "thanh toán bằng momo được không", "có nhận zalopay không",
    # --- Chính sách ---
    "chính sách đặt cọc thế nào", "chính sách hủy đặt bàn",
    "có phải đặt cọc trước không", "chính sách đặt cọc của nhà hàng",
    # --- Liên hệ ---
    "liên hệ nhà hàng bằng cách nào", "hotline nhà hàng số mấy",
    # --- Sự kiện ---
    "nhà hàng có phục vụ tiệc sinh nhật không", "có tổ chức sự kiện không",
    "có dịch vụ trang trí bàn tiệc không",
    # --- Thú cưng / Trẻ em ---
    "nhà hàng có cho mang thú cưng vào không", "có ghế cho trẻ em không",
    "có khu vui chơi trẻ em không",
    # --- Hút thuốc ---
    "có khu vực hút thuốc không", "nhà hàng có cấm hút thuốc không",
    # --- Tiện ích khác ---
    "nhà hàng có sân vườn không", "có phòng riêng không",
    "có chương trình tích điểm không", "có hỗ trợ giao hàng không",
    "nhà hàng có bao nhiêu chỗ ngồi", "có dịch vụ catering không",
    # --- Khuyến mãi ---
    "có chương trình khuyến mãi nào không", "có voucher giảm giá không",
]

HELP_ANCHORS = [
    "bạn có thể làm gì cho tôi", "chatbot này hỗ trợ gì", "tôi có thể hỏi bạn gì",
    "bạn giúp được gì", "hướng dẫn sử dụng chatbot", "chatbot làm được gì",
    "tôi cần hỗ trợ gì có thể hỏi bạn", "bạn biết những gì",
    "trợ lý AI có thể làm gì", "tôi hỏi được gì ở đây",
    "giới thiệu tính năng chatbot", "chatbot có tính năng gì",
    "bạn có thể trả lời câu hỏi gì", "bạn hỗ trợ dịch vụ nào",
]

OUT_OF_SCOPE_ANCHORS = [
    "thủ đô việt nam là gì", "ai là tổng thống mỹ",
    "giải phương trình toán", "lịch sử thế giới", "thời tiết hôm nay thế nào",
    "kể cho tôi một câu chuyện", "viết bài văn cho tôi",
    "dịch tiếng anh sang tiếng việt", "tin tức hôm nay",
    "bạn là ai", "bạn tên gì", "bạn có phải con người không",
    "chơi game gì hay", "phim gì hay", "nhạc gì hay nghe",
]

_menu_anchor_embeddings = None
_booking_anchor_embeddings = None
_order_anchor_embeddings = None
_general_anchor_embeddings = None
_help_anchor_embeddings = None
_oos_anchor_embeddings = None

def _get_anchor_embeddings(intent_embedder):
    """Tính embedding cho các câu anchor (chỉ tính 1 lần)."""
    global _menu_anchor_embeddings, _general_anchor_embeddings
    global _booking_anchor_embeddings, _order_anchor_embeddings
    global _help_anchor_embeddings, _oos_anchor_embeddings
    
    if _menu_anchor_embeddings is None:
        logger.info("[Intent] Đang tính embedding cho MENU_ANCHORS...")
        _menu_anchor_embeddings = intent_embedder.encode(
            MENU_ANCHORS, batch_size=32, show_progress_bar=False, convert_to_numpy=True
        )
    if _booking_anchor_embeddings is None:
        logger.info("[Intent] Đang tính embedding cho BOOKING_ANCHORS...")
        _booking_anchor_embeddings = intent_embedder.encode(
            BOOKING_ANCHORS, batch_size=32, show_progress_bar=False, convert_to_numpy=True
        )
    if _order_anchor_embeddings is None:
        logger.info("[Intent] Đang tính embedding cho ORDER_ANCHORS...")
        _order_anchor_embeddings = intent_embedder.encode(
            ORDER_ANCHORS, batch_size=32, show_progress_bar=False, convert_to_numpy=True
        )
    if _general_anchor_embeddings is None:
        logger.info("[Intent] Đang tính embedding cho GENERAL_ANCHORS...")
        _general_anchor_embeddings = intent_embedder.encode(
            GENERAL_ANCHORS, batch_size=32, show_progress_bar=False, convert_to_numpy=True
        )
    if _help_anchor_embeddings is None:
        logger.info("[Intent] Đang tính embedding cho HELP_ANCHORS...")
        _help_anchor_embeddings = intent_embedder.encode(
            HELP_ANCHORS, batch_size=32, show_progress_bar=False, convert_to_numpy=True
        )
    if _oos_anchor_embeddings is None:
        logger.info("[Intent] Đang tính embedding cho OUT_OF_SCOPE_ANCHORS...")
        _oos_anchor_embeddings = intent_embedder.encode(
            OUT_OF_SCOPE_ANCHORS, batch_size=32, show_progress_bar=False, convert_to_numpy=True
        )
    return _menu_anchor_embeddings, _booking_anchor_embeddings, _order_anchor_embeddings, _general_anchor_embeddings, _help_anchor_embeddings, _oos_anchor_embeddings

def _keyword_fallback(question: str) -> str:
    """Chuyển đổi keyword matching sang label string."""
    q_lower = question.lower()
    if detect_help_intent(q_lower): return "HELP"
    if detect_menu_intent(q_lower): return "MENU"
    if detect_booking_intent(q_lower): return "BOOKING"
    if detect_order_intent(q_lower): return "ORDER_STATUS"
    if detect_general_intent(q_lower): return "GENERAL"
    return "GENERAL"

def classify_intent_with_vector(
    question: str,
    intent_embedder,
    confidence_threshold: float = 0.05,
) -> str:
    """Phân loại intent câu hỏi bằng Local Vector cho 6 loại intent."""
    try:
        menu_anchors, booking_anchors, order_anchors, general_anchors, help_anchors, oos_anchors = _get_anchor_embeddings(intent_embedder)
        q_vector = intent_embedder.encode(question, convert_to_numpy=True)

        def get_avg_score(anchors):
            scores = np.dot(anchors, q_vector) / (
                np.linalg.norm(anchors, axis=1) * np.linalg.norm(q_vector)
            )
            return float(np.mean(scores))

        scores = {
            "MENU": get_avg_score(menu_anchors),
            "BOOKING": get_avg_score(booking_anchors),
            "ORDER_STATUS": get_avg_score(order_anchors),
            "GENERAL": get_avg_score(general_anchors),
            "HELP": get_avg_score(help_anchors),
            "OUT_OF_SCOPE": get_avg_score(oos_anchors),
        }

        # Tìm intent có score cao nhất
        best_intent = max(scores, key=scores.get)
        
        # Tính chênh lệch với intent đứng thứ hai
        sorted_scores = sorted(scores.values(), reverse=True)
        diff = sorted_scores[0] - sorted_scores[1]

        logger.info(
            f"[Intent Vector] '{question[:50]}...' → "
            f"Scores: { {k: round(v, 4) for k, v in scores.items()} }, diff={diff:.4f}"
        )

        if diff < confidence_threshold:
            fallback_result = _keyword_fallback(question)
            logger.info(f"[Intent Vector] Chênh lệch < {confidence_threshold} → fallback keyword → {fallback_result}")
            return fallback_result

        logger.info(f"[Intent Vector] Kết quả: {best_intent}")
        return best_intent

    except Exception as e:
        logger.warning(f"[Intent Vector] Lỗi: {type(e).__name__}: {e} → fallback keyword")
        return _keyword_fallback(question)
