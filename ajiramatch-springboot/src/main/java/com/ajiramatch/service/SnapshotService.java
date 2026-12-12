package com.ajiramatch.service;

import com.ajiramatch.model.*;
import com.ajiramatch.repo.*;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Builds the JSON "snapshot" the frontend renders. It is filtered by role so users
 * only receive the data they are allowed to see (no passwords). Admin sees everything.
 */
@Service
public class SnapshotService {
    private final UserRepository users;
    private final GraduateRepository graduates;
    private final EmployerRepository employers;
    private final JobRepository jobs;
    private final ApplicationRepository applications;
    private final SkillRepository skills;

    public SnapshotService(UserRepository users, GraduateRepository graduates, EmployerRepository employers,
                           JobRepository jobs, ApplicationRepository applications, SkillRepository skills) {
        this.users = users;
        this.graduates = graduates;
        this.employers = employers;
        this.jobs = jobs;
        this.applications = applications;
        this.skills = skills;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> build(User me) {
        List<Job> jobList = jobs.findAll();
        List<Employer> employerList = employers.findAll();
        List<Graduate> gradList = new ArrayList<>();
        List<User> userList = new ArrayList<>();
        List<Application> appList = new ArrayList<>();
        boolean admin = me != null && "admin".equals(me.role);

        if (!admin) {
            // hide employers (and their jobs) whose accounts were suspended by the admin
            Set<Long> blockedUsers = users.findBySuspendedTrue().stream().map(u -> u.id).collect(Collectors.toSet());
            if (!blockedUsers.isEmpty()) {
                Set<Long> blockedEmployers = employerList.stream().filter(e -> blockedUsers.contains(e.userId))
                        .map(e -> e.id).collect(Collectors.toSet());
                employerList = employerList.stream().filter(e -> !blockedEmployers.contains(e.id)).collect(Collectors.toList());
                jobList = jobList.stream().filter(j -> !blockedEmployers.contains(j.employerId)).collect(Collectors.toList());
            }
        }

        if (admin) {
            userList.addAll(users.findAll());
            gradList.addAll(graduates.findAll());
            appList.addAll(applications.findAll());
        } else if (me != null) {
            userList.add(me);
            if ("graduate".equals(me.role)) {
                Optional<Graduate> og = graduates.findByUserId(me.id);
                if (og.isPresent()) {
                    gradList.add(og.get());
                    appList.addAll(applications.findByGraduateId(og.get().id));
                }
            } else if ("employer".equals(me.role)) {
                Optional<Employer> oe = employers.findByUserId(me.id);
                if (oe.isPresent()) {
                    Long employerId = oe.get().id;
                    List<Long> myJobIds = jobList.stream().filter(j -> employerId.equals(j.employerId))
                            .map(j -> j.id).collect(Collectors.toList());
                    if (!myJobIds.isEmpty()) appList.addAll(applications.findByJobIdIn(myJobIds));
                    Set<Long> gradIds = appList.stream().map(a -> a.graduateId).collect(Collectors.toSet());
                    gradList.addAll(graduates.findAllById(gradIds));
                    Set<Long> userIds = gradList.stream().map(g -> g.userId).collect(Collectors.toSet());
                    userList.addAll(users.findAllById(userIds));
                }
            }
        }

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("me", me == null ? null : userMap(me));
        out.put("users", userList.stream().map(this::userMap).collect(Collectors.toList()));
        out.put("graduates", gradList.stream().map(this::gradMap).collect(Collectors.toList()));
        out.put("employers", employerList.stream().map(this::empMap).collect(Collectors.toList()));
        out.put("jobs", jobList.stream().map(this::jobMap).collect(Collectors.toList()));
        out.put("applications", appList.stream().map(this::appMap).collect(Collectors.toList()));
        out.put("skills", skills.findAll(Sort.by("id")).stream().map(this::skillMap).collect(Collectors.toList()));
        return out;
    }

    private Map<String, Object> userMap(User u) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", u.id); m.put("name", u.name); m.put("email", u.email); m.put("role", u.role);
        m.put("suspended", u.suspended);
        return m;
    }

    private Map<String, Object> skillMap(Skill s) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", s.id); m.put("name", s.name);
        return m;
    }

    private Map<String, Object> gradMap(Graduate g) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", g.id); m.put("user_id", g.userId);
        m.put("university", nz(g.university)); m.put("course", nz(g.course)); m.put("phone", nz(g.phone));
        m.put("bio", nz(g.bio)); m.put("experience", g.experience);
        m.put("skills", Csv.split(g.skills));
        m.put("cv_file", g.cvFile);
        m.put("has_cv", g.cvPath != null && !g.cvPath.isBlank());
        return m;
    }

    private Map<String, Object> empMap(Employer e) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", e.id); m.put("user_id", e.userId);
        m.put("company_name", e.companyName); m.put("location", nz(e.location));
        return m;
    }

    private Map<String, Object> jobMap(Job j) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", j.id); m.put("employer_id", j.employerId); m.put("title", j.title);
        m.put("description", nz(j.description)); m.put("requirements", Csv.split(j.requirements));
        m.put("experience", j.experience); m.put("location", nz(j.location));
        m.put("created_at", j.createdAt.toEpochMilli());
        return m;
    }

    private Map<String, Object> appMap(Application a) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", a.id); m.put("graduate_id", a.graduateId); m.put("job_id", a.jobId);
        m.put("match_score", a.matchScore); m.put("status", a.status);
        m.put("created_at", a.createdAt.toEpochMilli());
        return m;
    }

    private static String nz(String s) { return s == null ? "" : s; }
}
