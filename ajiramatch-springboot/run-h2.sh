#!/bin/sh
echo "AjiraMatch (H2, bila MySQL) -> http://localhost:8080"
mvn spring-boot:run -Dspring-boot.run.profiles=h2
