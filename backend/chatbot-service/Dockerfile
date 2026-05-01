FROM python:3.11-slim

WORKDIR /chatbot-service

# Cài dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Pre-download SentenceTransformer model vào image để không cần download lúc runtime
RUN python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('paraphrase-multilingual-MiniLM-L12-v2')"

# Copy toàn bộ source
COPY . .

# Expose port 8022
EXPOSE 8022

# Chạy service
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8022"]
