from fastapi import APIRouter

from .ask import router as ask_router
from .history import router as history_router
from .ingest import router as ingest_router
from .menu import router as menu_router

router = APIRouter()

router.include_router(ask_router)
router.include_router(ingest_router)
router.include_router(menu_router)
router.include_router(history_router)
