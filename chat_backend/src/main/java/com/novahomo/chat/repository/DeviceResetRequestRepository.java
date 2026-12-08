package com.novahomo.chat.repository;

import com.novahomo.chat.model.DeviceResetRequest;
import com.novahomo.chat.model.QrRequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface DeviceResetRequestRepository extends JpaRepository<DeviceResetRequest, Long> {
    @Query("SELECT d FROM DeviceResetRequest d JOIN FETCH d.user LEFT JOIN FETCH d.reviewedBy ORDER BY d.requestedAt DESC")
    List<DeviceResetRequest> findAllWithDetails();

    List<DeviceResetRequest> findByUserIdOrderByRequestedAtDesc(String userId);

    Optional<DeviceResetRequest> findByResetTokenHash(String resetTokenHash);

    boolean existsByUserIdAndRequestStatus(String userId, QrRequestStatus status);

    long countByRequestStatus(QrRequestStatus status);

    void deleteByUserId(String userId);
}
