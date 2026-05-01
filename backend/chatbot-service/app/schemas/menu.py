from pydantic import BaseModel


class SyncMenuResponse(BaseModel):
    message: str
    items_synced: int
