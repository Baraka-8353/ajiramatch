package com.ajiramatch.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "jobs")
public class Job {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(name = "employer_id", nullable = false)
    public Long employerId;
    @Column(nullable = false, length = 150)
    public String title;
    @Column(length = 4000)
    public String description;
    @Column(length = 1500)
    public String requirements;      // comma separated skills
    public int experience;
    @Column(length = 150)
    public String location;
    @Column(name = "created_at", nullable = false)
    public Instant createdAt = Instant.now();
}
