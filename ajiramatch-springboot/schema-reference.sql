-- MySQL schema (kwa ajili ya hatua inayofuata: Spring Boot + MySQL)
CREATE DATABASE IF NOT EXISTS employment_matching CHARACTER SET utf8mb4;
USE employment_matching;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,           -- BCrypt hash
  role ENUM('graduate','employer') NOT NULL
);

CREATE TABLE graduates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  university VARCHAR(150), course VARCHAR(150), phone VARCHAR(30), bio TEXT,
  experience INT DEFAULT 0,
  skills TEXT,                              -- comma separated: Java,Spring Boot,MySQL
  cv_file VARCHAR(255),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE employers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  company_name VARCHAR(150) NOT NULL, location VARCHAR(150),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE jobs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  employer_id INT NOT NULL,
  title VARCHAR(150) NOT NULL, description TEXT,
  requirements TEXT,                        -- comma separated skills
  experience INT DEFAULT 0, location VARCHAR(150),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employer_id) REFERENCES employers(id) ON DELETE CASCADE
);

CREATE TABLE applications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  graduate_id INT NOT NULL, job_id INT NOT NULL,
  match_score INT, status ENUM('pending','shortlisted','accepted','rejected') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (graduate_id) REFERENCES graduates(id) ON DELETE CASCADE,
  FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
);
