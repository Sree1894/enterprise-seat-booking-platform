FROM eclipse-temurin:17-jre
WORKDIR /app
COPY target/booking-service-*.jar app.jar
USER 10001
ENTRYPOINT ["java","-jar","/app/app.jar"]
