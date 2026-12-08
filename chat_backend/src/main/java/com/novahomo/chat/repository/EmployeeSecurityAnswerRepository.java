package com.novahomo.chat.repository;

import com.novahomo.chat.model.EmployeeSecurityAnswer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EmployeeSecurityAnswerRepository extends JpaRepository<EmployeeSecurityAnswer, Long> {
    List<EmployeeSecurityAnswer> findByUserIdOrderByIdAsc(String userId);
    void deleteByUserId(String userId);
}
