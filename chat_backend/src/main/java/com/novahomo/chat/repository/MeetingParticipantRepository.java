package com.novahomo.chat.repository;

import com.novahomo.chat.model.MeetingParticipant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MeetingParticipantRepository extends JpaRepository<MeetingParticipant, Long> {
    Optional<MeetingParticipant> findByMeetingIdAndUserId(String meetingId, String userId);
    List<MeetingParticipant> findByMeetingIdAndActiveTrueOrderByJoinedAtAsc(String meetingId);
    List<MeetingParticipant> findByMeetingId(String meetingId);
    long countByMeetingIdAndActiveTrue(String meetingId);
    void deleteByUserId(String userId);
}
