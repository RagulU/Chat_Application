package com.novahomo.chat.repository;

import com.novahomo.chat.model.MeetingRoom;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface MeetingRoomRepository extends JpaRepository<MeetingRoom, String> {
    Optional<MeetingRoom> findByMeetingCodeIgnoreCase(String meetingCode);
    boolean existsByMeetingCodeIgnoreCase(String meetingCode);
    List<MeetingRoom> findByStatusOrderByCreatedAtDesc(String status);
    List<MeetingRoom> findByStatusInOrderByCreatedAtDesc(Collection<String> statuses);
    List<MeetingRoom> findTop20ByOrderByCreatedAtDesc();
}
