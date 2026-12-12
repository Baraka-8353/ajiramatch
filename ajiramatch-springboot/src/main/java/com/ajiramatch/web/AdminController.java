package com.ajiramatch.web;

import com.ajiramatch.model.*;
import com.ajiramatch.repo.*;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Map;
import java.util.Optional;

/** Admin-only endpoints: users, jobs and skill catalogue management. */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final UserRepository users;
    private final GraduateRepository graduates;
    private final EmployerRepository employers;
    private final JobRepository jobs;
    private final ApplicationRepository applications;
    private final SkillRepository skills;
    private final Path uploadDir;

    public AdminController(UserRepository users, GraduateRepository graduates, EmployerRepository employers,
                           JobRepository jobs, ApplicationRepository applications, SkillRepository skills,
                           @Value("${app.upload-dir:uploads}") String uploadDir) {
        this.users = users;
        this.graduates = graduates;
        this.employers = employers;
        this.jobs = jobs;
        this.applications = applications;
        this.skills = skills;
        this.uploadDir = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    public record SuspendReq(Boolean suspended) {}
    public record SkillReq(String name) {}

    private User requireAdmin(HttpSession s) {
        Object id = s.getAttribute("uid");
        if (id == null) throw new ApiException(HttpStatus.UNAUTHORIZED, "login_first");
        User u = users.findById((Long) id).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "login_first"));
        if (u.suspended || !"admin".equals(u.role)) throw new ApiException(HttpStatus.FORBIDDEN, "err_forbidden");
        return u;
    }

    private static Map<String, Object> ok() { return Map.of("ok", true); }

    /* ---------------- users ---------------- */
    @PutMapping("/users/{id}/suspend")
    @Transactional
    public Map<String, Object> suspend(@PathVariable Long id, @RequestBody SuspendReq r, HttpSession s) {
        requireAdmin(s);
        User u = users.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "not_found"));
        if ("admin".equals(u.role)) throw new ApiException(HttpStatus.FORBIDDEN, "err_forbidden");
        u.suspended = Boolean.TRUE.equals(r.suspended());
        users.save(u);
        return ok();
    }

    /** Deletes the account together with its data (applications, jobs, CV file). */
    @DeleteMapping("/users/{id}")
    @Transactional
    public Map<String, Object> deleteUser(@PathVariable Long id, HttpSession s) {
        requireAdmin(s);
        User u = users.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "not_found"));
        if ("admin".equals(u.role)) throw new ApiException(HttpStatus.FORBIDDEN, "err_forbidden");

        if ("graduate".equals(u.role)) {
            Optional<Graduate> og = graduates.findByUserId(u.id);
            if (og.isPresent()) {
                Graduate g = og.get();
                applications.deleteByGraduateId(g.id);
                deleteCvFile(g);
                graduates.delete(g);
            }
        } else if ("employer".equals(u.role)) {
            Optional<Employer> oe = employers.findByUserId(u.id);
            if (oe.isPresent()) {
                Employer e = oe.get();
                for (Job j : jobs.findByEmployerId(e.id)) {
                    applications.deleteByJobId(j.id);
                    jobs.delete(j);
                }
                employers.delete(e);
            }
        }
        users.delete(u);
        return ok();
    }

    private void deleteCvFile(Graduate g) {
        if (g.cvPath == null || g.cvPath.isBlank()) return;
        try {
            Path p = uploadDir.resolve(g.cvPath).normalize();
            if (p.startsWith(uploadDir)) Files.deleteIfExists(p);
        } catch (IOException ignored) {
            // file cleanup is best-effort
        }
    }

    /* ---------------- jobs ---------------- */
    @DeleteMapping("/jobs/{id}")
    @Transactional
    public Map<String, Object> deleteJob(@PathVariable Long id, HttpSession s) {
        requireAdmin(s);
        Job j = jobs.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "not_found"));
        applications.deleteByJobId(j.id);
        jobs.delete(j);
        return ok();
    }

    /* ---------------- skill catalogue ---------------- */
    @PostMapping("/skills")
    @Transactional
    public Map<String, Object> addSkill(@RequestBody SkillReq r, HttpSession s) {
        requireAdmin(s);
        String name = r.name() == null ? "" : r.name().replace(",", " ").trim();
        if (name.length() > 50) name = name.substring(0, 50);
        if (name.isEmpty()) throw new ApiException(HttpStatus.BAD_REQUEST, "err_fill");
        if (skills.findByNameIgnoreCase(name).isPresent()) throw new ApiException(HttpStatus.CONFLICT, "err_skill_exists");
        Skill sk = new Skill();
        sk.name = name;
        skills.save(sk);
        return ok();
    }

    @DeleteMapping("/skills/{id}")
    @Transactional
    public Map<String, Object> deleteSkill(@PathVariable Long id, HttpSession s) {
        requireAdmin(s);
        Skill sk = skills.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "not_found"));
        skills.delete(sk);
        return ok();
    }
}
