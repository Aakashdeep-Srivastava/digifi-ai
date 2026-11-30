FROM python:3.11-slim

WORKDIR /app

# 安装系统依赖
RUN apt-get update && apt-get install -y \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# 复制依赖文件
COPY requirements.txt .

# Install CPU-only torch first (avoids ~6GB of CUDA/nvidia wheels; no GPU on this host)
RUN pip install --no-cache-dir --upgrade pip \
 && pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu

# 安装Python依赖 (torch already satisfied → no CUDA deps pulled)
RUN pip install --no-cache-dir -r requirements.txt

# 复制应用代码
COPY . .

# Ensure runtime dirs exist (debug log target, uploads, vector store)
RUN mkdir -p /app/.cursor /app/data/uploads/documents /app/data/vectordb/maritime

# 暴露端口
EXPOSE 8000

# 启动命令
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
