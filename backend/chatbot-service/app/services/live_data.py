import logging
import httpx
from typing import List, Optional, Dict, Any, Tuple
from app.config import settings

logger = logging.getLogger(__name__)

async def get_available_tables(date: str, time: str) -> Tuple[List[Dict[str, Any]], Optional[str]]:
    """
    Gọi reservation-service để lấy danh sách bàn trống.
    
    Returns:
        (tables, error_message)
        - tables: danh sách bàn trống
        - error_message: None nếu thành công, string mô tả lỗi nếu thất bại
    """
    url = f"{settings.reservation_service_url}/available-tables"
    params = {"date": date, "time": time}
    
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(url, params=params)
            response.raise_for_status()
            tables = response.json()
            logger.info(f"[Live Data] Found {len(tables)} available tables for {date} {time}")
            return tables, None
    except httpx.ConnectError as e:
        logger.error(f"[Live Data] Cannot connect to reservation-service: {e}")
        return [], "Không thể kết nối đến hệ thống đặt bàn. Vui lòng thử lại sau hoặc liên hệ hotline."
    except httpx.TimeoutException as e:
        logger.error(f"[Live Data] Timeout when fetching available tables: {e}")
        return [], "Hệ thống đặt bàn đang phản hồi chậm. Vui lòng thử lại sau."
    except Exception as e:
        logger.error(f"[Live Data] Error fetching available tables: {e}")
        return [], "Có lỗi xảy ra khi kiểm tra bàn trống. Vui lòng liên hệ hotline nhà hàng."

async def get_customer_orders(customer_id: str) -> Tuple[List[Dict[str, Any]], Optional[str]]:
    """
    Gọi order-service để lấy danh sách đơn hàng của khách.
    
    Returns:
        (orders, error_message)
    """
    url = f"{settings.order_service_url}/customer/{customer_id}"
    
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(url)
            response.raise_for_status()
            data = response.json()
            # Cấu trúc ApiResponse của Spring Boot: { "success": True, "data": [...], "message": "..." }
            orders = data.get("data", [])
            logger.info(f"[Live Data] Found {len(orders)} orders for customer {customer_id}")
            return orders, None
    except httpx.ConnectError as e:
        logger.error(f"[Live Data] Cannot connect to order-service: {e}")
        return [], "Không thể kết nối đến hệ thống đơn hàng. Vui lòng thử lại sau."
    except httpx.TimeoutException as e:
        logger.error(f"[Live Data] Timeout when fetching customer orders: {e}")
        return [], "Hệ thống đơn hàng đang phản hồi chậm. Vui lòng thử lại sau."
    except Exception as e:
        logger.error(f"[Live Data] Error fetching customer orders: {e}")
        return [], "Có lỗi xảy ra khi kiểm tra đơn hàng. Vui lòng thử lại sau."

async def get_order_by_code(order_code: str) -> Tuple[Optional[Dict[str, Any]], Optional[str]]:
    """
    Gọi order-service để lấy chi tiết đơn hàng theo mã đơn.
    
    Returns:
        (order, error_message)
    """
    url = f"{settings.order_service_url}/code/{order_code}"
    
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(url)
            response.raise_for_status()
            data = response.json()
            order = data.get("data")
            logger.info(f"[Live Data] Found order details for code {order_code}")
            return order, None
    except httpx.ConnectError as e:
        logger.error(f"[Live Data] Cannot connect to order-service: {e}")
        return None, "Không thể kết nối đến hệ thống đơn hàng. Vui lòng thử lại sau."
    except httpx.TimeoutException as e:
        logger.error(f"[Live Data] Timeout when fetching order {order_code}: {e}")
        return None, "Hệ thống đơn hàng đang phản hồi chậm. Vui lòng thử lại sau."
    except Exception as e:
        logger.error(f"[Live Data] Error fetching order by code {order_code}: {e}")
        return None, "Có lỗi xảy ra khi kiểm tra đơn hàng. Vui lòng thử lại sau."
