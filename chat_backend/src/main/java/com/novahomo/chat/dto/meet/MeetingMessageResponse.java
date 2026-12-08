package com.novahomo.chat.dto.meet;

import com.novahomo.chat.model.MeetingMessage;
import com.novahomo.chat.model.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MeetingMessageResponse {
    private Long id;
    private String senderId;
    private String senderName;
    private String senderAvatar;
    private String senderRole;
    private String content;
    private Instant createdAt;

    public static MeetingMessageResponse fromEntity(MeetingMessage m) {
        User u = m.getSender();
        return MeetingMessageResponse.builder()
                .id(m.getId())
                .senderId(u.getId())
                .senderName(u.getName())
                .senderAvatar(u.getAvatar())
                .senderRole(u.getRole() != null ? u.getRole().getValue() : "employee")
                .content(m.getContent())
                .createdAt(m.getCreatedAt())
                .build();
    }
}
