package com.novahomo.chat.repository;

import com.novahomo.chat.model.DeviceLoginRequest;
import com.novahomo.chat.model.QrRequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface DeviceLoginRequestRepository extends JpaRepository<DeviceLoginRequest, Long> {
    @Query("SELECT d FROM DeviceLoginRequest d JOIN FETCH d.user LEFT JOIN FETCH d.reviewedBy ORDER BY d.requestedAt DESC")
    List<DeviceLoginRequest> findAllWithDetails();

    @Query("SELECT d FROM DeviceLoginRequest d JOIN FETCH d.user WHERE d.id = :id")
    Optional<DeviceLoginRequest> findByIdWithUser(@Param("id") Long id);

    boolean existsByUserIdAndCredentialIdAndRequestStatus(String userId, String credentialId, QrRequestStatus status);

    long countByRequestStatus(QrRequestStatus status);

    void deleteByUserId(String userId);
}
