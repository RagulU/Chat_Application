package com.novahomo.chat.dto.response;

import com.novahomo.chat.model.AccessRequest;
import com.novahomo.chat.model.AccessRequestStatus;
import lombok.*;

import java.time.format.DateTimeFormatter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AccessRequestResponse {
    private String id;
    private String userId;
    private String groupId;
    private AccessRequestStatus status;
    private String requestedAt;
    private String note;

    private static final DateTimeFormatter ISO_FORMATTER = DateTimeFormatter.ISO_LOCAL_DATE_TIME;

    public static AccessRequestResponse fromEntity(AccessRequest req) {
        if (req == null) return null;
        return AccessRequestResponse.builder()
                .id(req.getId())
                .userId(req.getUser() != null ? req.getUser().getId() : null)
                .groupId(req.getGroup() != null ? req.getGroup().getId() : null)
                .status(req.getStatus())
                .requestedAt(req.getRequestedAt() != null ? req.getRequestedAt().format(ISO_FORMATTER) : null)
                .note(req.getNote())
                .build();
    }
}
