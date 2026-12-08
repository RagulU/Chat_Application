package com.novahomo.chat.repository;

import com.novahomo.chat.model.Message;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MessageRepository extends JpaRepository<Message, String> {

    List<Message> findByGroupIdOrderByCreatedAtAsc(String groupId);

    Page<Message> findByGroupIdOrderByCreatedAtDesc(String groupId, Pageable pageable);

    List<Message> findByGroupIdAndIsPinnedTrue(String groupId);

    Optional<Message> findTopByGroupIdOrderByCreatedAtDesc(String groupId);

    @Query("SELECT COUNT(m) FROM Message m WHERE m.group.id = :groupId " +
           "AND (m.isSystem IS NULL OR m.isSystem = false) " +
           "AND m.sender.id <> :userId " +
           "AND m.id NOT IN (SELECT m2.id FROM Message m2 JOIN m2.readBy r WHERE m2.group.id = :groupId AND r = :userId)")
    long countUnreadMessagesForUser(@Param("groupId") String groupId, @Param("userId") String userId);

    void deleteByGroupId(String groupId);
}
