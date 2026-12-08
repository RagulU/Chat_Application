package com.novahomo.chat.dto.meet;

import com.novahomo.chat.model.MeetingSignal;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MeetingSignalResponse {
    private Long id;
    private String meetingCode;
    private String fromUserId;
    private String toUserId;
    private String signalType;
    private String payload;
    private Instant createdAt;

    public static MeetingSignalResponse fromEntity(MeetingSignal s) {
        return MeetingSignalResponse.builder()
                .id(s.getId())
                .meetingCode(s.getMeetingCode())
                .fromUserId(s.getFromUserId())
                .toUserId(s.getToUserId())
                .signalType(s.getSignalType())
                .payload(s.getPayload())
                .createdAt(s.getCreatedAt())
                .build();
    }
}
