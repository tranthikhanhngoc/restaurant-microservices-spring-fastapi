from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.lifespan import load_resources
from app.routers import router

import logging
import asyncio
from contextlib import asynccontextmanager
from app.config import settings
from app.services import sync_menu

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S"
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("=" * 60)
    logger.info("Chatbot Service đang khởi động...")
    logger.info("=" * 60)
    load_resources(app)
    
    # ── Background Task: Automated Menu Sync ──
    if settings.menu_sync_enabled:
        async def periodic_menu_sync():
            # Chờ một lúc để các resource khác (Eureka, DB) ổn định
            await asyncio.sleep(2010) 
            logger.info(f"Bắt đầu tác vụ tự động đồng bộ thực đơn (mỗi {settings.menu_sync_interval} phút)")
            
            while True:
                try:
                    # Truy cập resources từ app.state
                    embedder = app.state.embedder
                    menu_collection = app.state.menu_collection
                    
                    logger.info("--- [Auto-Sync] Đang tự động cập nhật thực đơn vào Chatbot Knowledge Base... ---")
                    count = sync_menu(embedder=embedder, menu_collection=menu_collection)
                    logger.info(f"--- [Auto-Sync] Hoàn tất! Đã cập nhật {count} món ăn. ---")
                except Exception as e:
                    logger.error(f"[Auto-Sync] Lỗi trong quá trình tự động cập nhật: {e}")
                
                # Chờ cho đến lần chạy tiếp theo
                await asyncio.sleep(settings.menu_sync_interval * 60)

        # Chạy task dưới dạng background task không block app khởi động
        asyncio.create_task(periodic_menu_sync())

    logger.info("=" * 60)
    logger.info("Chatbot Service sẵn sàng nhận request tại port 8022")
    logger.info("=" * 60)
    yield
    logger.info("Chatbot Service đang tắt...")


app = FastAPI(
    title="Chatbot AI Service",
    description=(
        "RAG Pipeline cho hệ thống nhà hàng.\n\n"
        "- **POST /api/chatbot/ingest**      – Admin upload file Word để nạp kiến thức\n"
        "- **POST /api/chatbot/ask**         – Khách hàng đặt câu hỏi\n"
        "- **GET  /api/chatbot/history**     – Lấy lịch sử hội thoại AI của người dùng\n"
        "- **POST /api/chatbot/sync-menu**   – Đồng bộ thực đơn cho chatbot"
    ),
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router, prefix="/api/chatbot")


@app.get("/api/chatbot/health", tags=["Health"])
async def health_check():
    return {"status": "ok", "service": "chatbot-service", "port": 8022}