package com.novahomo.chat.repository;

import com.novahomo.chat.model.AccessRequest;
import com.novahomo.chat.model.AccessRequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AccessRequestRepository extends JpaRepository<AccessRequest, String> {

    List<AccessRequest> findAllByOrderByRequestedAtDesc();

    List<AccessRequest> findByStatusOrderByRequestedAtDesc(AccessRequestStatus status);

    List<AccessRequest> findByUserId(String userId);

    List<AccessRequest> findByGroupId(String groupId);
}
