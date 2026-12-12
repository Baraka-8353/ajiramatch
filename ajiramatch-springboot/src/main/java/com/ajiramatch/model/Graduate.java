package com.ajiramatch.model;

import jakarta.persistence.*;

@Entity
@Table(name = "graduates")
public class Graduate {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(name = "user_id", nullable = false, unique = true)
    public Long userId;
    @Column(length = 150) public String university;
    @Column(length = 150) public String course;
    @Column(length = 30)  public String phone;
    @Column(length = 2000) public String bio;
    public int experience;
    @Column(length = 1500)
    public String skills;            // comma separated: Java,Spring Boot,MySQL
    @Column(name = "cv_file", length = 255)
    public String cvFile;            // original file name (for display)
    @Column(name = "cv_path", length = 255)
    public String cvPath;            // stored file name on disk
}
