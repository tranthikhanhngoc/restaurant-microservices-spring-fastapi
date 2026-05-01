# ============================
# Stage 1: Build React App
# ============================
# Using Debian-based image instead of Alpine for rolldown-vite native binding compatibility
FROM node:22-slim AS build

# Install required dependencies for native modules
RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
# Clean install to ensure correct native bindings
RUN rm -rf node_modules package-lock.json && npm install

COPY . .
RUN npm run build

# ============================
# Stage 2: Nginx server (BẢO MẬT)
# ============================
FROM nginx:alpine

# Copy build output
COPY --from=build /app/dist /usr/share/nginx/html

# Copy custom nginx config với security headers
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Xóa tất cả source map files nếu có (safety net)
RUN find /usr/share/nginx/html -name "*.map" -type f -delete 2>/dev/null || true

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
