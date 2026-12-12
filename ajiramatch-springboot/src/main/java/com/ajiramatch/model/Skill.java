package com.ajiramatch.model;

import jakarta.persistence.*;

/** Skill catalogue managed by the admin (used for the pick-lists in profile and job forms). */
@Entity
@Table(name = "skills")
public class Skill {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(nullable = false, unique = true, length = 50)
    public String name;
}
