# ==============================================================================
# DormLaundry — Production Dockerfile for Render Deployment
# ==============================================================================
# Stage 1: Build JAR using Maven and Eclipse Temurin JDK 25
FROM maven:3-eclipse-temurin-25 AS build
WORKDIR /app

# Copy project descriptor and source files
COPY pom.xml .
COPY src ./src

# Build production executable JAR (skipping tests since DB is not available at build-time)
RUN mvn clean package -DskipTests

# Stage 2: Minimal Production JRE Image
FROM eclipse-temurin:25-jre
WORKDIR /app

# Copy compiled JAR from build stage
COPY --from=build /app/target/*.jar app.jar

# Render dynamically assigns PORT environment variable
ENV PORT=8080
EXPOSE 8080

# Execute Spring Boot application
ENTRYPOINT ["java", "-Djava.security.egd=file:/dev/./urandom", "-jar", "app.jar"]
