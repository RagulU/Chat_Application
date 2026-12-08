package com.novahomo.chat.repository;

import com.novahomo.chat.model.MeetingMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MeetingMessageRepository extends JpaRepository<MeetingMessage, Long> {
    List<MeetingMessage> findByMeetingIdOrderByCreatedAtAsc(String meetingId);
    void deleteBySenderId(String senderId);
}
