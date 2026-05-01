from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"
    openai_embedding_model: str = "text-embedding-3-small"

    mongo_uri: str = "mongodb+srv://<user>:<pass>@cluster.mongodb.net/"
    mongo_db_name: str = "Certified_Flavor_Chatbot"
    mongo_collection_name: str = "knowledge_chunks"

    chatbot_db_name: str = "service_chatbotdb"

    vector_search_index: str = "vector_index"
    embedding_dimensions: int = 1536

    menu_collection_name: str = "menu_embeddings"
    menu_vector_search_index: str = "menu_vector_index"
    menu_service_url: str = "http://menu-service:8013/api/menus"
    reservation_service_url: str = "http://reservation-service:8014/api/reservations"
    order_service_url: str = "http://order-service:8018/api/orders"

    eureka_server: str = "http://localhost:8761/eureka"
    eureka_enabled: bool = False

    service_host: str = "0.0.0.0"
    service_port: int = 8022
    service_name: str = "chatbot-service"

    embedding_model_path: str = "./train/artifacts/embedding_model"

    # Semantic Intent Classification (GPT-4o-mini router)
    # Set SEMANTIC_INTENT_ENABLED=false trong .env để fallback về keyword matching
    semantic_intent_enabled: bool = True

    # Semantic Chunking (SentenceTransformer cosine similarity)
    # Tạm tắt để sử dụng mặc định RecursiveCharacterTextSplitter
    semantic_chunking_enabled: bool = False
    semantic_similarity_threshold: float = 0.55
    
    # Automated Menu Sync
    menu_sync_enabled: bool = True
    menu_sync_interval: int = 2 # Minutes


settings = Settings()