from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel


class IngestResponse(BaseModel):
    message: str
    file_name: str
    chunks_count: int


class ProcessedFile(BaseModel):
    file_name: str
    chunks_count: int
    updated_at: Optional[datetime]


class FileListResponse(BaseModel):
    files: List[ProcessedFile]
