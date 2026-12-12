@echo off
echo Inaanza AjiraMatch bila MySQL (H2)... (fungua http://localhost:8080)
mvn spring-boot:run -Dspring-boot.run.profiles=h2
pause
