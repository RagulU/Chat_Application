package com.novahomo.chat.dto.response;

import com.novahomo.chat.model.CallSession;
import com.novahomo.chat.model.User;
import lombok.*;

import java.time.format.DateTimeFormatter;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CallSessionResponse {

    private String id;
    private String callerId;
    private String callerName;
    private String callerUsername;
    private String callerAvatar;
    private String callerRole;
    private String callerTitle;
    private String callerPhone;

    private String calleeId;
    private String calleeName;
    private String calleeUsername;
    private String calleeAvatar;
    private String calleeRole;
    private String calleeTitle;
    private String calleePhone;

    private String callType;
    private String status;
    private String offerSdp;
    private String answerSdp;
    private List<String> callerIceCandidates;
    private List<String> calleeIceCandidates;
    private String startedAt;
    private String answeredAt;
    private String endedAt;
    private String endedById;

    private static final DateTimeFormatter ISO_FORMATTER = DateTimeFormatter.ISO_LOCAL_DATE_TIME;

    private static List<String> splitCandidates(String raw) {
        if (raw == null || raw.isBlank()) {
            return Collections.emptyList();
        }
        return Arrays.stream(raw.split("\n"))
                .filter(s -> s != null && !s.isBlank())
                .collect(Collectors.toList());
    }

    public static CallSessionResponse fromEntity(CallSession call) {
        if (call == null) return null;
        User caller = call.getCaller();
        User callee = call.getCallee();

        return CallSessionResponse.builder()
                .id(call.getId())
                .callerId(caller != null ? caller.getId() : null)
                .callerName(caller != null ? caller.getName() : null)
                .callerUsername(caller != null ? caller.getUsername() : null)
                .callerAvatar(caller != null ? caller.getAvatar() : null)
                .callerRole(caller != null && caller.getRole() != null ? caller.getRole().getValue() : null)
                .callerTitle(caller != null ? caller.getTitle() : null)
                .callerPhone(caller != null ? caller.getPhone() : null)
                .calleeId(callee != null ? callee.getId() : null)
                .calleeName(callee != null ? callee.getName() : null)
                .calleeUsername(callee != null ? callee.getUsername() : null)
                .calleeAvatar(callee != null ? callee.getAvatar() : null)
                .calleeRole(callee != null && callee.getRole() != null ? callee.getRole().getValue() : null)
                .calleeTitle(callee != null ? callee.getTitle() : null)
                .calleePhone(callee != null ? callee.getPhone() : null)
                .callType(call.getCallType())
                .status(call.getStatus())
                .offerSdp(call.getOfferSdp())
                .answerSdp(call.getAnswerSdp())
                .callerIceCandidates(splitCandidates(call.getCallerIceCandidates()))
                .calleeIceCandidates(splitCandidates(call.getCalleeIceCandidates()))
                .startedAt(call.getStartedAt() != null ? call.getStartedAt().format(ISO_FORMATTER) : null)
                .answeredAt(call.getAnsweredAt() != null ? call.getAnsweredAt().format(ISO_FORMATTER) : null)
                .endedAt(call.getEndedAt() != null ? call.getEndedAt().format(ISO_FORMATTER) : null)
                .endedById(call.getEndedById())
                .build();
    }
}
