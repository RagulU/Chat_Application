package com.novahomo.chat.dto.response;

import com.novahomo.chat.model.AuditLog;
import lombok.*;

import java.time.format.DateTimeFormatter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuditLogResponse {
    private String id;
    private String actorId;
    private String action;
    private String target;
    private String timestamp;

    private static final DateTimeFormatter ISO_FORMATTER = DateTimeFormatter.ISO_LOCAL_DATE_TIME;

    public static AuditLogResponse fromEntity(AuditLog log) {
        if (log == null) return null;
        return AuditLogResponse.builder()
                .id(log.getId())
                .actorId(log.getActor() != null ? log.getActor().getId() : "system")
                .action(log.getAction())
                .target(log.getTarget())
                .timestamp(log.getTimestamp() != null ? log.getTimestamp().format(ISO_FORMATTER) : null)
                .build();
    }
}
