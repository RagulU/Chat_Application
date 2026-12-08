package com.novahomo.chat.repository;

import com.novahomo.chat.model.CallSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface CallSessionRepository extends JpaRepository<CallSession, String> {

    List<CallSession> findByCallerIdOrCalleeIdOrderByStartedAtDesc(String callerId, String calleeId);

    @Query("SELECT c FROM CallSession c WHERE (c.caller.id = :userId OR c.callee.id = :userId) " +
           "AND (c.status IN ('RINGING', 'ACTIVE') OR (c.endedAt IS NOT NULL AND c.endedAt >= :recentCutoff)) " +
           "ORDER BY c.startedAt DESC")
    List<CallSession> findRelevantCallsForUser(@Param("userId") String userId,
                                               @Param("recentCutoff") LocalDateTime recentCutoff);

    @Query("SELECT c FROM CallSession c WHERE (c.caller.id = :userId OR c.callee.id = :userId) " +
           "AND c.status IN ('RINGING', 'ACTIVE')")
    List<CallSession> findOpenCallsForUser(@Param("userId") String userId);
}
