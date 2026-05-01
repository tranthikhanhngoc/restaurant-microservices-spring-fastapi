# Build Stage
FROM maven:3.8.5-openjdk-17 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn dependency:go-offline -B
COPY src ./src
RUN mvn clean package -DskipTests

# Run Stage
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

# Copy JAR from build stage
COPY --from=build /app/target/news-service-0.0.1-SNAPSHOT.jar app.jar

# Expose port (news-service port)
EXPOSE 8088

# Run the application
ENTRYPOINT ["java", "-jar", "app.jar"]
