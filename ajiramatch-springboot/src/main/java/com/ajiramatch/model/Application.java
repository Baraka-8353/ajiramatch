package com.ajiramatch.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "applications",
       uniqueConstraints = @UniqueConstraint(columnNames = {"graduate_id", "job_id"}))
public class Application {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(name = "graduate_id", nullable = false)
    public Long graduateId;
    @Column(name = "job_id", nullable = false)
    public Long jobId;
    @Column(name = "match_score")
    public int matchScore;
    @Column(nullable = false, length = 20)
    public String status = "pending"; // pending | shortlisted | accepted | rejected
    @Column(name = "created_at", nullable = false)
    public Instant createdAt = Instant.now();
}
