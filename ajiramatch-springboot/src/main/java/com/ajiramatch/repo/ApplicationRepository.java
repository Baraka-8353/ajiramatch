package com.ajiramatch.repo;

import com.ajiramatch.model.Application;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Collection;
import java.util.List;

public interface ApplicationRepository extends JpaRepository<Application, Long> {
    List<Application> findByGraduateId(Long graduateId);
    List<Application> findByJobIdIn(Collection<Long> jobIds);
    boolean existsByGraduateIdAndJobId(Long graduateId, Long jobId);
    void deleteByJobId(Long jobId);
    void deleteByGraduateId(Long graduateId);
}
