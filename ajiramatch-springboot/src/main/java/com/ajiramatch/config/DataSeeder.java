package com.ajiramatch.config;

import com.ajiramatch.model.*;
import com.ajiramatch.repo.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

/** Inserts demo data the first time the application starts (empty database). */
@Component
public class DataSeeder implements CommandLineRunner {
    private final UserRepository users;
    private final GraduateRepository graduates;
    private final EmployerRepository employers;
    private final JobRepository jobs;
    private final ApplicationRepository applications;
    private final SkillRepository skillRepo;

    public DataSeeder(UserRepository users, GraduateRepository graduates, EmployerRepository employers,
                      JobRepository jobs, ApplicationRepository applications, SkillRepository skillRepo) {
        this.users = users; this.graduates = graduates; this.employers = employers;
        this.jobs = jobs; this.applications = applications; this.skillRepo = skillRepo;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (users.count() == 0) seedDemo();
        ensureAdmin();
        ensureSkills();
    }

    private static final String[] SKILLS = {"Java", "Spring Boot", "Python", "JavaScript", "PHP", "SQL", "MySQL", "HTML/CSS",
            "React", "Networking", "Linux", "Git", "Cybersecurity", "Cloud", "Mobile Development", "UI/UX", "Data Analysis",
            "Excel", "Communication", "Teamwork", "Problem Solving", "Project Management", "Accounting", "Customer Service"};

    /** Admin accounts cannot be created from the public registration form. */
    private void ensureAdmin() {
        if (users.findByEmailIgnoreCase("admin@demo.com").isPresent()) return;
        User a = new User();
        a.name = "System Admin"; a.email = "admin@demo.com"; a.role = "admin";
        a.password = new BCryptPasswordEncoder().encode("1234");   // CHANGE in production
        users.save(a);
    }

    private void ensureSkills() {
        if (skillRepo.count() > 0) return;
        for (String name : SKILLS) {
            Skill s = new Skill();
            s.name = name;
            skillRepo.save(s);
        }
    }

    private void seedDemo() {
        BCryptPasswordEncoder enc = new BCryptPasswordEncoder();
        String pass = enc.encode("1234");

        User baraka = user("Baraka Mushi", "baraka@demo.com", pass, "graduate");
        User abc = user("ABC Technologies Ltd", "abc@demo.com", pass, "employer");
        User neema = user("Neema Joseph", "neema@demo.com", pass, "graduate");

        Graduate g1 = grad(baraka, "University of Dodoma (UDOM)", "Computer Science", "+255 700 000 111",
                "Backend developer passionate about building solutions for Tanzania.", 1,
                "Java,Spring Boot,MySQL,Networking,Communication,Git");
        Graduate g2 = grad(neema, "University of Dar es Salaam (UDSM)", "Information Systems", "", "", 0,
                "Python,SQL,Data Analysis,Communication,Excel");

        Employer emp = new Employer();
        emp.userId = abc.id; emp.companyName = "ABC Technologies Ltd"; emp.location = "Dar es Salaam";
        emp = employers.save(emp);

        Job j1 = job(emp, "Software Developer", "Design, build and maintain web applications for our clients across East Africa.",
                "Java,Spring Boot,SQL,Communication,Git", 1, "Dar es Salaam", 1);
        job(emp, "Network Administrator", "Manage and secure our LAN/WAN infrastructure and support users.",
                "Networking,Linux,Cybersecurity,Problem Solving", 1, "Dodoma", 2);
        job(emp, "Database Officer", "Administer databases, run backups and produce reports.",
                "SQL,MySQL,Data Analysis,Excel", 0, "Arusha", 3);
        job(emp, "Backend Developer", "Build REST APIs and microservices.",
                "Java,Spring Boot,MySQL,Git", 2, "Mwanza", 4);
        Job j5 = job(emp, "Data Analyst", "Turn data into insights for decision makers.",
                "Python,SQL,Data Analysis,Excel,Communication", 0, "Dar es Salaam", 5);
        job(emp, "Frontend Developer", "Create beautiful and responsive user interfaces.",
                "HTML/CSS,JavaScript,React,UI/UX", 1, "Mbeya", 6);

        app(g1, j1, 100, "shortlisted");
        app(g2, j5, 100, "pending");
    }

    private User user(String name, String email, String pass, String role) {
        User u = new User(); u.name = name; u.email = email; u.password = pass; u.role = role;
        return users.save(u);
    }

    private Graduate grad(User u, String uni, String course, String phone, String bio, int exp, String skills) {
        Graduate g = new Graduate();
        g.userId = u.id; g.university = uni; g.course = course; g.phone = phone; g.bio = bio;
        g.experience = exp; g.skills = skills;
        return graduates.save(g);
    }

    private Job job(Employer e, String title, String desc, String reqs, int exp, String loc, int daysAgo) {
        Job j = new Job();
        j.employerId = e.id; j.title = title; j.description = desc; j.requirements = reqs;
        j.experience = exp; j.location = loc; j.createdAt = Instant.now().minus(daysAgo, ChronoUnit.DAYS);
        return jobs.save(j);
    }

    private void app(Graduate g, Job j, int score, String status) {
        Application a = new Application();
        a.graduateId = g.id; a.jobId = j.id; a.matchScore = score; a.status = status;
        a.createdAt = Instant.now().minus(1, ChronoUnit.DAYS);
        applications.save(a);
    }
}
