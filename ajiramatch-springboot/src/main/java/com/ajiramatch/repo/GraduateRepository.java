package com.ajiramatch.repo;

import com.ajiramatch.model.Graduate;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface GraduateRepository extends JpaRepository<Graduate, Long> {
    Optional<Graduate> findByUserId(Long userId);
}
