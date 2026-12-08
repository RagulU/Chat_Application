package com.novahomo.chat.repository;

import com.novahomo.chat.model.AuthorizedEmployee;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AuthorizedEmployeeRepository extends JpaRepository<AuthorizedEmployee, Long> {
    Optional<AuthorizedEmployee> findByEmployeeIdIgnoreCaseAndActiveTrue(String employeeId);
    Optional<AuthorizedEmployee> findByEmployeeIdIgnoreCase(String employeeId);
    Optional<AuthorizedEmployee> findByEmailIgnoreCase(String email);
    boolean existsByEmployeeIdIgnoreCase(String employeeId);
    boolean existsByEmailIgnoreCase(String email);
    List<AuthorizedEmployee> findAllByOrderByCreatedAtDesc();
}
