# ==============================================================================
# DormLaundry — Root Dockerfile for Render Deployment
# ==============================================================================
FROM maven:3-eclipse-temurin-25 AS build
WORKDIR /app

# Copy pom.xml and source code from nested DormLaundry directory
COPY DormLaundry/pom.xml .
COPY DormLaundry/src ./src

# Build production executable JAR (skipping tests)
RUN mvn clean package -DskipTests

# Stage 2: Minimal Production JRE Image
FROM eclipse-temurin:25-jre
WORKDIR /app

COPY --from=build /app/target/*.jar app.jar

ENV PORT=8080
EXPOSE 8080

ENTRYPOINT ["java", "-Djava.security.egd=file:/dev/./urandom", "-jar", "app.jar"]
