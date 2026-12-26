FROM node:22-bookworm-slim AS frontend
WORKDIR /frontend
COPY web-frontend/package.json web-frontend/package-lock.json ./
RUN npm ci --include=dev --include=optional --no-audit --no-fund
COPY web-frontend/ ./
RUN npm run build

FROM maven:3.9-eclipse-temurin-21 AS backend
WORKDIR /build
COPY deployment/pom.xml ./pom.xml
RUN mvn -B org.apache.maven.plugins:maven-dependency-plugin:3.8.1:copy-dependencies -DincludeScope=runtime -DoutputDirectory=/build/lib
COPY *.java ./
RUN mkdir classes && javac -cp 'lib/*' -d classes *.java

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=backend /build/classes ./classes
COPY --from=backend /build/lib ./lib
COPY dataset/train.csv ./dataset/train.csv
COPY --from=frontend /frontend/dist ./web-frontend/dist
ENV EVENTASSIST_HOSTED=true
USER 10001:10001
EXPOSE 10000
CMD ["java", "-Xmx256m", "-cp", "classes:lib/*", "WebServer"]
