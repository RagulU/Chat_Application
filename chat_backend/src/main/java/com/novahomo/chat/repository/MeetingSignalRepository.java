package com.novahomo.chat.repository;

import com.novahomo.chat.model.MeetingSignal;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MeetingSignalRepository extends JpaRepository<MeetingSignal, Long> {
    List<MeetingSignal> findByMeetingCodeIgnoreCaseAndToUserIdAndIdGreaterThanOrderByIdAsc(
            String meetingCode, String toUserId, Long sinceId);
    void deleteByMeetingCodeIgnoreCase(String meetingCode);
}
