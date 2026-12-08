package com.novahomo.chat.repository;

import com.novahomo.chat.model.QrOnboardingRequest;
import com.novahomo.chat.model.QrRequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface QrOnboardingRequestRepository extends JpaRepository<QrOnboardingRequest, Long> {

    @Query("SELECT r FROM QrOnboardingRequest r JOIN FETCH r.user u LEFT JOIN FETCH r.reviewedBy WHERE r.requestStatus = :status ORDER BY r.requestedAt DESC")
    List<QrOnboardingRequest> findByRequestStatusWithUser(@Param("status") QrRequestStatus status);

    @Query("SELECT r FROM QrOnboardingRequest r JOIN FETCH r.user u LEFT JOIN FETCH r.reviewedBy ORDER BY r.requestedAt DESC")
    List<QrOnboardingRequest> findAllWithDetails();

    @Query("SELECT r FROM QrOnboardingRequest r JOIN FETCH r.user u LEFT JOIN FETCH r.reviewedBy WHERE r.id = :id")
    Optional<QrOnboardingRequest> findByIdWithDetails(@Param("id") Long id);

    Optional<QrOnboardingRequest> findTopByUserIdOrderByRequestedAtDesc(String userId);

    long countByRequestStatus(QrRequestStatus status);

    void deleteByUserId(String userId);
}
