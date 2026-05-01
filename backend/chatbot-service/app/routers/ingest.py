import logging
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from app.config import settings
from app.core.dependencies import get_embedder, get_mongo_collection
from app.schemas.ingest import IngestResponse, FileListResponse
from app.services import ingest_document

logger = logging.getLogger(__name__)
router = APIRouter()

@router.post("/ingest", response_model=IngestResponse, tags=["Ingestion"])
async def ingest(
    file: UploadFile = File(...),
    embedder=Depends(get_embedder),
    mongo_collection=Depends(get_mongo_collection),
):
    """
    Admin upload file .docx để cập nhật knowledge base của chatbot.
    """
    # Validate định dạng file
    if not file.filename.endswith(".docx"):
        raise HTTPException(
            status_code=400,
            detail="Chỉ hỗ trợ file .docx. Vui lòng chuyển đổi file sang định dạng .docx",
        )

    logger.info(f"Nhan file ingest: '{file.filename}' ({file.content_type})")

    # Xử lý ingestion
    try:
        file_bytes = await file.read()
        chunks_count = ingest_document(
            file_name=file.filename,
            file_bytes=file_bytes,
            embedder=embedder,
            mongo_collection=mongo_collection,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.exception(f"Lỗi khi ingest file '{file.filename}': {e}")
        raise HTTPException(status_code=500, detail=f"Lỗi xử lý file: {str(e)}")

    logger.info(f"Ingest hoàn tất: '{file.filename}' → {chunks_count} chunks")
    return IngestResponse(
        message=f"Đã nạp thành công {chunks_count} đoạn kiến thức từ file",
        file_name=file.filename,
        chunks_count=chunks_count,
    )


@router.get("/files", response_model=FileListResponse, tags=["Ingestion"])
async def get_ingested_files(
    mongo_collection=Depends(get_mongo_collection),
):
    """Lấy danh sách các file đã nạp vào knowledge base."""
    pipeline = [
        {
            "$group": {
                "_id": "$file_name",
                "chunks_count": {"$sum": 1},
                "updated_at": {"$max": "$updated_at"}
            }
        },
        {
            "$project": {
                "file_name": "$_id",
                "chunks_count": 1,
                "updated_at": 1,
                "_id": 0
            }
        },
        {"$sort": {"updated_at": -1}}
    ]
    
    try:
        files = list(mongo_collection.aggregate(pipeline))
        return FileListResponse(files=files)
    except Exception as e:
        logger.error(f"Lỗi khi lấy danh sách file: {e}")
        raise HTTPException(status_code=500, detail="Không thể lấy danh sách file kiến thức")
