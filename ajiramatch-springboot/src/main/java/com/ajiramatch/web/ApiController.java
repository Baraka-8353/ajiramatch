package com.ajiramatch.web;

import com.ajiramatch.model.*;
import com.ajiramatch.repo.*;
import com.ajiramatch.service.Csv;
import com.ajiramatch.service.MatchingService;
import com.ajiramatch.service.SnapshotService;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.Instant;
import java.util.*;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api")
public class ApiController {

    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    private static final Set<String> STATUSES = Set.of("pending", "shortlisted", "accepted", "rejected");
    private static final Set<String> CV_EXT = Set.of(".pdf", ".doc", ".docx");

    private final UserRepository users;
    private final GraduateRepository graduates;
    private final EmployerRepository employers;
    private final JobRepository jobs;
    private final ApplicationRepository applications;
    private final SnapshotService snapshots;
    private final MatchingService matching;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    private final Path uploadDir;

    public ApiController(UserRepository users, GraduateRepository graduates, EmployerRepository employers,
                         JobRepository jobs, ApplicationRepository applications, SnapshotService snapshots,
                         MatchingService matching, @Value("${app.upload-dir:uploads}") String uploadDir) {
        this.users = users;
        this.graduates = graduates;
        this.employers = employers;
        this.jobs = jobs;
        this.applications = applications;
        this.snapshots = snapshots;
        this.matching = matching;
        this.uploadDir = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    /* ---------------- request bodies ---------------- */
    public record RegisterReq(String name, String email, String password, String role,
                              String university, String course, String location) {}
    public record LoginReq(String email, String password) {}
    public record ProfileReq(String name, String phone, String university, String course,
                             Integer experience, String bio, List<String> skills) {}
    public record CompanyReq(@JsonProperty("company_name") String companyName, String location) {}
    public record JobReq(String title, String description, List<String> requirements,
                         Integer experience, String location) {}
    public record ApplyReq(@JsonProperty("job_id") Long jobId) {}
    public record StatusReq(String status) {}

    /* ---------------- helpers ---------------- */
    private User currentUser(HttpSession s) {
        Object id = s.getAttribute("uid");
        if (id == null) throw new ApiException(HttpStatus.UNAUTHORIZED, "login_first");
        User u = users.findById((Long) id).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "login_first"));
        if (u.suspended) { s.invalidate(); throw new ApiException(HttpStatus.FORBIDDEN, "err_suspended"); }
        return u;
    }

    private User requireRole(HttpSession s, String role) {
        User u = currentUser(s);
        if (!role.equals(u.role)) throw new ApiException(HttpStatus.FORBIDDEN, "err_forbidden");
        return u;
    }

    private static String clip(String s, int max) {
        if (s == null) return "";
        String v = s.trim();
        return v.length() > max ? v.substring(0, max) : v;
    }

    private static Map<String, Object> ok() { return Map.of("ok", true); }

    /* ---------------- auth ---------------- */
    @PostMapping("/auth/register")
    @Transactional
    public Map<String, Object> register(@RequestBody RegisterReq r, HttpServletRequest req) {
        String name = clip(r.name(), 120), email = clip(r.email(), 120).toLowerCase(Locale.ROOT);
        String pass = r.password() == null ? "" : r.password();
        String role = r.role() == null ? "" : r.role();
        if (name.isEmpty() || email.isEmpty() || pass.isEmpty() || !EMAIL.matcher(email).matches()
                || !(role.equals("graduate") || role.equals("employer")))
            throw new ApiException(HttpStatus.BAD_REQUEST, "err_fill");
        if (pass.length() < 4) throw new ApiException(HttpStatus.BAD_REQUEST, "err_pass_short");
        if (users.findByEmailIgnoreCase(email).isPresent())
            throw new ApiException(HttpStatus.CONFLICT, "err_email_used");

        User u = new User();
        u.name = name; u.email = email; u.password = encoder.encode(pass); u.role = role;
        u = users.save(u);
        if (role.equals("graduate")) {
            Graduate g = new Graduate();
            g.userId = u.id; g.university = clip(r.university(), 150); g.course = clip(r.course(), 150);
            g.skills = "";
            graduates.save(g);
        } else {
            Employer e = new Employer();
            e.userId = u.id; e.companyName = name; e.location = clip(r.location(), 150);
            employers.save(e);
        }
        login(req, u);
        return ok();
    }

    @PostMapping("/auth/login")
    public Map<String, Object> login(@RequestBody LoginReq r, HttpServletRequest req) {
        String email = r.email() == null ? "" : r.email().trim();
        User u = users.findByEmailIgnoreCase(email).orElse(null);
        if (u == null || r.password() == null || !encoder.matches(r.password(), u.password))
            throw new ApiException(HttpStatus.UNAUTHORIZED, "err_login");
        if (u.suspended) throw new ApiException(HttpStatus.FORBIDDEN, "err_suspended");
        login(req, u);
        return ok();
    }

    private void login(HttpServletRequest req, User u) {
        HttpSession old = req.getSession(false);
        if (old != null) old.invalidate();                 // prevent session fixation
        req.getSession(true).setAttribute("uid", u.id);
    }

    @PostMapping("/auth/logout")
    public Map<String, Object> logout(HttpSession s) {
        s.invalidate();
        return ok();
    }

    /* ---------------- snapshot (what the UI renders) ---------------- */
    @GetMapping("/snapshot")
    public Map<String, Object> snapshot(HttpSession s) {
        Object id = s.getAttribute("uid");
        User me = id == null ? null : users.findById((Long) id).orElse(null);
        if (me != null && me.suspended) { s.invalidate(); me = null; }
        return snapshots.build(me);
    }

    /* ---------------- graduate ---------------- */
    @PutMapping("/graduate/profile")
    @Transactional
    public Map<String, Object> saveProfile(@RequestBody ProfileReq p, HttpSession s) {
        User u = requireRole(s, "graduate");
        Graduate g = graduates.findByUserId(u.id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "not_found"));
        String name = clip(p.name(), 120);
        if (!name.isEmpty()) { u.name = name; users.save(u); }
        g.phone = clip(p.phone(), 30);
        g.university = clip(p.university(), 150);
        g.course = clip(p.course(), 150);
        g.bio = clip(p.bio(), 2000);
        g.experience = Math.max(0, Math.min(50, p.experience() == null ? 0 : p.experience()));
        g.skills = Csv.join(Csv.clean(p.skills()));
        graduates.save(g);
        return ok();
    }

    @PostMapping(value = "/graduate/cv", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public Map<String, Object> uploadCv(@RequestParam("file") MultipartFile file, HttpSession s) throws IOException {
        User u = requireRole(s, "graduate");
        Graduate g = graduates.findByUserId(u.id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "not_found"));
        String original = file.getOriginalFilename() == null ? "cv" : file.getOriginalFilename();
        original = original.replace("\\", "/");
        original = original.substring(original.lastIndexOf('/') + 1);
        String lower = original.toLowerCase(Locale.ROOT);
        int dot = lower.lastIndexOf('.');
        String ext = dot >= 0 ? lower.substring(dot) : "";
        if (file.isEmpty() || !CV_EXT.contains(ext)) throw new ApiException(HttpStatus.BAD_REQUEST, "err_cv_type");

        Files.createDirectories(uploadDir);
        String stored = "cv_" + g.id + "_" + UUID.randomUUID() + ext;
        Path target = uploadDir.resolve(stored).normalize();
        if (!target.startsWith(uploadDir)) throw new ApiException(HttpStatus.BAD_REQUEST, "err_cv_type");
        try (java.io.InputStream in = file.getInputStream()) {
            Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
        }

        if (g.cvPath != null && !g.cvPath.isBlank()) {          // remove the previous CV
            Files.deleteIfExists(uploadDir.resolve(g.cvPath).normalize());
        }
        g.cvFile = clip(original, 255);
        g.cvPath = stored;
        graduates.save(g);
        return ok();
    }

    /** Download a CV: the graduate himself, or an employer that received an application from him. */
    @GetMapping("/graduates/{id}/cv")
    @Transactional(readOnly = true)
    public ResponseEntity<Resource> downloadCv(@PathVariable Long id, HttpSession s) throws IOException {
        User u = currentUser(s);
        Graduate g = graduates.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "not_found"));
        boolean allowed = false;
        if ("graduate".equals(u.role)) {
            allowed = g.userId.equals(u.id);
        } else if ("admin".equals(u.role)) {
            allowed = true;
        } else {
            Optional<Employer> e = employers.findByUserId(u.id);
            if (e.isPresent()) {
                List<Long> myJobIds = jobs.findByEmployerId(e.get().id).stream().map(j -> j.id).toList();
                allowed = !myJobIds.isEmpty() && applications.findByJobIdIn(myJobIds).stream()
                        .anyMatch(a -> a.graduateId.equals(g.id));
            }
        }
        if (!allowed) throw new ApiException(HttpStatus.FORBIDDEN, "err_forbidden");
        if (g.cvPath == null || g.cvPath.isBlank()) throw new ApiException(HttpStatus.NOT_FOUND, "not_found");
        Path file = uploadDir.resolve(g.cvPath).normalize();
        if (!file.startsWith(uploadDir) || !Files.exists(file)) throw new ApiException(HttpStatus.NOT_FOUND, "not_found");
        String name = g.cvFile == null ? "cv" : g.cvFile;
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(name, StandardCharsets.UTF_8).build().toString())
                .body(new FileSystemResource(file));
    }

    /* ---------------- applications ---------------- */
    @PostMapping("/applications")
    @Transactional
    public Map<String, Object> apply(@RequestBody ApplyReq r, HttpSession s) {
        User u = requireRole(s, "graduate");
        Graduate g = graduates.findByUserId(u.id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "not_found"));
        if (r.jobId() == null) throw new ApiException(HttpStatus.BAD_REQUEST, "err_fill");
        Job job = jobs.findById(r.jobId()).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "not_found"));
        if (applications.existsByGraduateIdAndJobId(g.id, job.id))
            throw new ApiException(HttpStatus.CONFLICT, "already_applied");
        Application a = new Application();
        a.graduateId = g.id; a.jobId = job.id; a.status = "pending";
        a.matchScore = matching.score(Csv.split(job.requirements), Csv.split(g.skills));
        a.createdAt = Instant.now();
        applications.save(a);
        return ok();
    }

    @PutMapping("/applications/{id}/status")
    @Transactional
    public Map<String, Object> setStatus(@PathVariable Long id, @RequestBody StatusReq r, HttpSession s) {
        User u = requireRole(s, "employer");
        Employer e = employers.findByUserId(u.id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "not_found"));
        Application a = applications.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "not_found"));
        Job job = jobs.findById(a.jobId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "not_found"));
        if (!e.id.equals(job.employerId)) throw new ApiException(HttpStatus.FORBIDDEN, "err_forbidden");
        if (r.status() == null || !STATUSES.contains(r.status())) throw new ApiException(HttpStatus.BAD_REQUEST, "err_fill");
        a.status = r.status();
        applications.save(a);
        return ok();
    }

    /* ---------------- employer ---------------- */
    @PutMapping("/employer/profile")
    @Transactional
    public Map<String, Object> saveCompany(@RequestBody CompanyReq r, HttpSession s) {
        User u = requireRole(s, "employer");
        Employer e = employers.findByUserId(u.id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "not_found"));
        String name = clip(r.companyName(), 150);
        if (!name.isEmpty()) { e.companyName = name; u.name = name; users.save(u); }
        e.location = clip(r.location(), 150);
        employers.save(e);
        return ok();
    }

    @PostMapping("/jobs")
    @Transactional
    public Map<String, Object> postJob(@RequestBody JobReq r, HttpSession s) {
        User u = requireRole(s, "employer");
        Employer e = employers.findByUserId(u.id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "not_found"));
        String title = clip(r.title(), 150);
        List<String> reqs = Csv.clean(r.requirements());
        if (title.isEmpty() || reqs.isEmpty()) throw new ApiException(HttpStatus.BAD_REQUEST, "err_fill");
        Job j = new Job();
        j.employerId = e.id; j.title = title; j.description = clip(r.description(), 4000);
        j.requirements = Csv.join(reqs);
        j.experience = Math.max(0, Math.min(40, r.experience() == null ? 0 : r.experience()));
        j.location = clip(r.location(), 150);
        j.createdAt = Instant.now();
        jobs.save(j);
        return ok();
    }

    @DeleteMapping("/jobs/{id}")
    @Transactional
    public Map<String, Object> deleteJob(@PathVariable Long id, HttpSession s) {
        User u = requireRole(s, "employer");
        Employer e = employers.findByUserId(u.id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "not_found"));
        Job j = jobs.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "not_found"));
        if (!e.id.equals(j.employerId)) throw new ApiException(HttpStatus.FORBIDDEN, "err_forbidden");
        applications.deleteByJobId(j.id);
        jobs.delete(j);
        return ok();
    }
}
