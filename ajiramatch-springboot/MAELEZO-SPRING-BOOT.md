# AjiraMatch — Toleo la Spring Boot + MySQL

Hili ni toleo kamili la **backend** kulingana na prototype yako: **Spring Boot 3 (Java 17) + MySQL + REST API**,
na frontend ile ile (HTML/CSS/Bootstrap/JS, SW/EN) inayotolewa na Spring Boot yenyewe.

> ⚠️ **Muhimu:** Msimbo wa Java uliandikwa na kukaguliwa syntax, lakini **haukuweza kuendeshwa (compile/run) kwenye mazingira niliyotumia kuutengeneza**
> (hakukuwa na Maven/internet ya Maven Central). Frontend imejaribiwa dhidi ya API ya majaribio. Ukikutana na hitilafu ya compile
> au ya kuanza, nitumie ujumbe kamili wa hitilafu (copy/paste) nitaisahihisha.

## 1. Vitu vya kuinstall (mara moja)

| Kitu | Toleo | Kiungo |
|------|-------|--------|
| JDK (Java) | **17 au zaidi** | https://adoptium.net |
| Maven | 3.8+ | https://maven.apache.org/download.cgi (au tumia IntelliJ/Eclipse/VS Code, zina Maven ndani) |
| MySQL | 8.x (au XAMPP) | https://dev.mysql.com/downloads/ — **hiari**, unaweza kuanza na H2 |

Hakikisha: `java -version` na `mvn -version` zinafanya kazi kwenye terminal/CMD.

## 2. Ku-extract
Bofya kulia `ajiramatch-springboot.zip` → **Extract All**. Ingia kwenye folda `ajiramatch-springboot` (ile yenye `pom.xml`).

## 3. Njia A — Jaribu haraka BILA MySQL (H2)
- Windows: bofya mara mbili **`run-h2.bat`**
- Mac/Linux: `./run-h2.sh`
- Au: `mvn spring-boot:run -Dspring-boot.run.profiles=h2`

Mara ya kwanza Maven itapakua maktaba (inahitaji internet, dakika 2–5). Subiri uone `Started EmploymentMatchingApplication`.
Kisha fungua browser: **http://localhost:8080**

## 4. Njia B — Na MySQL (kama prototype yako)
1. Washa MySQL (XAMPP: bonyeza *Start* kwenye MySQL).
2. Fungua `src/main/resources/application.properties` na weka username/password yako ya MySQL:
   ```
   spring.datasource.username=root
   spring.datasource.password=NENOSIRI_LAKO
   ```
3. **Hauhitaji kuunda database wala tables kwa mkono** — database `employment_matching` na tables zote
   (users, graduates, employers, jobs, applications) huundwa kiotomatiki unapoanza mfumo mara ya kwanza,
   pamoja na data za majaribio.
4. Endesha: `run-mysql.bat` (Windows) / `./run-mysql.sh` / `mvn spring-boot:run`
5. Fungua **http://localhost:8080**

(`schema-reference.sql` ni kwa ajili ya kumbukumbu tu; usiiendeshe ikiwa unatumia njia hii.)

## 5. Kutumia IDE (IntelliJ IDEA / Eclipse / VS Code)
**File → Open →** chagua `pom.xml` → *Open as Project* → subiri Maven ipakue maktaba →
fungua `EmploymentMatchingApplication.java` → bonyeza **Run**. (Kwa H2: weka *Active profiles* = `h2`.)

## 6. Akaunti za majaribio (nenosiri `1234`)
- Mhitimu: `baraka@demo.com`
- Mhitimu: `neema@demo.com`
- Mwajiri: `abc@demo.com`

## 7. Muundo wa Mradi
```
src/main/java/com/ajiramatch/
├── EmploymentMatchingApplication.java   <- main
├── model/      User, Graduate, Employer, Job, Application   (JPA entities = tables)
├── repo/       Spring Data JPA repositories
├── service/    MatchingService (AI algorithm), SnapshotService, Csv
├── web/        ApiController (REST), ApiException, GlobalExceptionHandler
└── config/     DataSeeder (data za majaribio)
src/main/resources/
├── application.properties        <- MySQL
├── application-h2.properties     <- H2 (bila MySQL)
└── static/                       <- frontend (index.html, css, js, vendor)
```

## 8. REST API
| Method | URL | Maelezo |
|--------|-----|---------|
| POST | /api/auth/register, /api/auth/login, /api/auth/logout | Usajili / kuingia / kutoka (session + BCrypt) |
| GET | /api/snapshot | Data ambazo mtumiaji ana ruhusa kuziona (hazina nenosiri) |
| PUT | /api/graduate/profile | Wasifu + ujuzi wa mhitimu |
| POST | /api/graduate/cv | Pakia CV (PDF/DOC/DOCX, hadi 5MB) → folda `uploads/` |
| GET | /api/graduates/{id}/cv | Pakua CV (mhitimu mwenyewe au mwajiri aliyepokea ombi lake) |
| POST | /api/applications | Omba kazi (alama ya ulinganifu hukokotolewa na seva) |
| PUT | /api/applications/{id}/status | Mwajiri abadilishe hali ya ombi |
| PUT | /api/employer/profile | Wasifu wa kampuni |
| POST / DELETE | /api/jobs, /api/jobs/{id} | Weka / futa kazi |

Algorithm: `MatchingService.java` — `Match Score = (Matched / Required) × 100` (na majina mbadala kama MySQL ≈ SQL).

## 9. Matatizo ya Kawaida
| Tatizo | Suluhisho |
|--------|-----------|
| `'mvn' is not recognized` | Maven haijawekwa kwenye PATH; tumia IDE au install Maven |
| `release version 17 not supported` | Install JDK 17+ na hakikisha `JAVA_HOME` inaelekeza huko |
| `Access denied for user 'root'` | Rekebisha password kwenye `application.properties` |
| `Communications link failure` | MySQL haijawashwa / port si 3306 |
| `Port 8080 was already in use` | Weka `server.port=8081` kwenye `application.properties` |
| Ukurasa unaonyesha "Hitilafu ya seva" | Spring Boot haifanyi kazi; usifungue `index.html` moja kwa moja, tumia http://localhost:8080 |

## 10. Usalama (kwa kumbukumbu)
- Nenosiri limehifadhiwa kwa **BCrypt**; kila kitendo kinakaguliwa kwa role na umiliki upande wa seva.
- Cookie ya session ni `HttpOnly` + `SameSite=Lax`. Hakuna Spring Security kamili wala CSRF token (ili kurahisisha MVP).
- Kabla ya kuweka mtandaoni (production): tumia **HTTPS**, weka `server.servlet.session.cookie.secure=true`,
  ongeza **Spring Security** (CSRF, rate limiting ya login), na usitumie password ya MySQL tupu.
