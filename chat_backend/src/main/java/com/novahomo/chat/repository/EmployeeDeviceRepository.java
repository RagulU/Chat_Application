package com.novahomo.chat.repository;

import com.novahomo.chat.model.EmployeeDevice;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EmployeeDeviceRepository extends JpaRepository<EmployeeDevice, Long> {
    Optional<EmployeeDevice> findByUserIdAndActiveTrue(String userId);
    Optional<EmployeeDevice> findByCredentialIdAndActiveTrue(String credentialId);
    boolean existsByCredentialId(String credentialId);
    boolean existsByUserIdAndActiveTrue(String userId);
    List<EmployeeDevice> findAllByOrderByRegisteredAtDesc();
    List<EmployeeDevice> findByUserIdOrderByRegisteredAtDesc(String userId);
    void deleteByUserId(String userId);
}
