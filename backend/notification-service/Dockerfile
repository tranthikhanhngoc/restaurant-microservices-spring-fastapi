# GIAI ĐOẠN 1: Build (Dùng Maven image có sẵn để build dự án)
FROM maven:3.8.5-openjdk-17-slim AS build
WORKDIR /app

# Chỉ copy pom và src (bỏ qua wrapper cho nhẹ)
COPY pom.xml .
COPY src ./src

# Build ra file JAR
RUN mvn clean package -DskipTests

# GIAI ĐOẠN 2: Runtime (Dùng JRE Alpine cực nhẹ để chạy)
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

# Copy file JAR từ giai đoạn build sang
COPY --from=build /app/target/*.jar app.jar

# Mở cổng cho notification-service (Port 8015)
EXPOSE 8015

# Thiết lập bộ nhớ và chạy ứng dụng
ENV JAVA_OPTS="-Xmx512m -Xms256m"
ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
