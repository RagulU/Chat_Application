package com.novahomo.chat.service;

import com.novahomo.chat.dto.response.CallSessionResponse;
import com.novahomo.chat.model.CallSession;
import com.novahomo.chat.model.User;
import com.novahomo.chat.model.UserStatus;
import com.novahomo.chat.repository.CallSessionRepository;
import com.novahomo.chat.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class CallService {

    private final CallSessionRepository callSessionRepository;
    private final UserRepository userRepository;

    private void expireStaleRingingCalls(List<CallSession> calls) {
        LocalDateTime cutoff = LocalDateTime.now().minusSeconds(60);
        for (CallSession c : calls) {
            if ("RINGING".equals(c.getStatus()) && c.getStartedAt() != null && c.getStartedAt().isBefore(cutoff)) {
                c.setStatus("MISSED");
                c.setEndedAt(LocalDateTime.now());
                callSessionRepository.save(c);
            }
        }
    }

    @Transactional
    public CallSessionResponse initiateCall(User caller, String targetUserId, String callType, String offerSdp) {
        if (caller == null) {
            throw new SecurityException("Authentication required to place calls.");
        }
        if (targetUserId == null || targetUserId.isBlank()) {
            throw new IllegalArgumentException("Target user is required.");
        }
        if (caller.getId().equals(targetUserId)) {
            throw new IllegalArgumentException("You cannot call yourself.");
        }

        User callee = userRepository.findById(targetUserId)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + targetUserId));

        if (callee.getStatus() == UserStatus.SUSPENDED) {
            throw new IllegalStateException("Cannot call a deactivated user account.");
        }

        // Clean up stale ringing calls and check active calls
        List<CallSession> callerOpen = callSessionRepository.findOpenCallsForUser(caller.getId());
        expireStaleRingingCalls(callerOpen);
        for (CallSession c : callerOpen) {
            if ("ACTIVE".equals(c.getStatus())) {
                throw new IllegalStateException("You are already on an active call.");
            }
            if ("RINGING".equals(c.getStatus()) && c.getCaller().getId().equals(caller.getId())) {
                c.setStatus("ENDED");
                c.setEndedAt(LocalDateTime.now());
                c.setEndedById(caller.getId());
                callSessionRepository.save(c);
            }
        }

        List<CallSession> calleeOpen = callSessionRepository.findOpenCallsForUser(callee.getId());
        expireStaleRingingCalls(calleeOpen);
        for (CallSession c : calleeOpen) {
            if ("ACTIVE".equals(c.getStatus())) {
                throw new IllegalStateException(callee.getName() + " is currently on another call.");
            }
        }

        String normalizedType = "video".equalsIgnoreCase(callType) ? "video" : "audio";
        CallSession call = CallSession.builder()
                .caller(caller)
                .callee(callee)
                .callType(normalizedType)
                .status("RINGING")
                .offerSdp(offerSdp)
                .startedAt(LocalDateTime.now())
                .build();

        CallSession saved = callSessionRepository.save(call);
        return CallSessionResponse.fromEntity(saved);
    }

    @Transactional
    public Optional<CallSessionResponse> getActiveCallForUser(User user) {
        if (user == null) return Optional.empty();
        List<CallSession> openCalls = callSessionRepository.findOpenCallsForUser(user.getId());
        expireStaleRingingCalls(openCalls);

        LocalDateTime recentCutoff = LocalDateTime.now().minusSeconds(6);
        List<CallSession> relevant = callSessionRepository.findRelevantCallsForUser(user.getId(), recentCutoff);
        if (relevant.isEmpty()) {
            return Optional.empty();
        }

        // Prioritize ACTIVE, then RINGING, then recently ended/rejected
        CallSession chosen = relevant.stream()
                .filter(c -> "ACTIVE".equals(c.getStatus()))
                .findFirst()
                .orElseGet(() -> relevant.stream()
                        .filter(c -> "RINGING".equals(c.getStatus()))
                        .findFirst()
                        .orElse(relevant.get(0)));

        return Optional.of(CallSessionResponse.fromEntity(chosen));
    }

    @Transactional(readOnly = true)
    public List<CallSessionResponse> getCallHistory(User user) {
        if (user == null) return List.of();
        return callSessionRepository.findByCallerIdOrCalleeIdOrderByStartedAtDesc(user.getId(), user.getId()).stream()
                .limit(30)
                .map(CallSessionResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional
    public CallSessionResponse acceptCall(String callId, User actor, String answerSdp) {
        CallSession call = callSessionRepository.findById(callId)
                .orElseThrow(() -> new IllegalArgumentException("Call not found: " + callId));

        if (!call.getCallee().getId().equals(actor.getId())) {
            throw new SecurityException("Only the recipient can accept this call.");
        }
        if (!"RINGING".equals(call.getStatus())) {
            throw new IllegalStateException("Call is no longer ringing (status: " + call.getStatus() + ").");
        }

        call.setStatus("ACTIVE");
        call.setAnsweredAt(LocalDateTime.now());
        if (answerSdp != null && !answerSdp.isBlank()) {
            call.setAnswerSdp(answerSdp);
        }
        return CallSessionResponse.fromEntity(callSessionRepository.save(call));
    }

    @Transactional
    public CallSessionResponse rejectCall(String callId, User actor) {
        CallSession call = callSessionRepository.findById(callId)
                .orElseThrow(() -> new IllegalArgumentException("Call not found: " + callId));

        boolean isCaller = call.getCaller().getId().equals(actor.getId());
        boolean isCallee = call.getCallee().getId().equals(actor.getId());
        if (!isCaller && !isCallee) {
            throw new SecurityException("Unauthorized to update this call.");
        }

        if ("RINGING".equals(call.getStatus())) {
            call.setStatus(isCallee ? "REJECTED" : "ENDED");
            call.setEndedAt(LocalDateTime.now());
            call.setEndedById(actor.getId());
        } else if ("ACTIVE".equals(call.getStatus())) {
            call.setStatus("ENDED");
            call.setEndedAt(LocalDateTime.now());
            call.setEndedById(actor.getId());
        }
        return CallSessionResponse.fromEntity(callSessionRepository.save(call));
    }

    @Transactional
    public CallSessionResponse endCall(String callId, User actor) {
        CallSession call = callSessionRepository.findById(callId)
                .orElseThrow(() -> new IllegalArgumentException("Call not found: " + callId));

        boolean isCaller = call.getCaller().getId().equals(actor.getId());
        boolean isCallee = call.getCallee().getId().equals(actor.getId());
        if (!isCaller && !isCallee) {
            throw new SecurityException("Unauthorized to end this call.");
        }

        if ("RINGING".equals(call.getStatus()) || "ACTIVE".equals(call.getStatus())) {
            call.setStatus("ENDED");
            call.setEndedAt(LocalDateTime.now());
            call.setEndedById(actor.getId());
        }
        return CallSessionResponse.fromEntity(callSessionRepository.save(call));
    }

    @Transactional
    public CallSessionResponse addSignal(String callId, User actor, String offerSdp, String answerSdp, String candidate) {
        CallSession call = callSessionRepository.findById(callId)
                .orElseThrow(() -> new IllegalArgumentException("Call not found: " + callId));

        boolean isCaller = call.getCaller().getId().equals(actor.getId());
        boolean isCallee = call.getCallee().getId().equals(actor.getId());
        if (!isCaller && !isCallee) {
            throw new SecurityException("Unauthorized to signal for this call.");
        }

        if (isCaller) {
            if (offerSdp != null && !offerSdp.isBlank()) {
                call.setOfferSdp(offerSdp);
            }
            if (candidate != null && !candidate.isBlank()) {
                String existing = call.getCallerIceCandidates();
                if (existing == null || existing.isBlank()) {
                    call.setCallerIceCandidates(candidate);
                } else if (!existing.contains(candidate)) {
                    call.setCallerIceCandidates(existing + "\n" + candidate);
                }
            }
        } else {
            if (answerSdp != null && !answerSdp.isBlank()) {
                call.setAnswerSdp(answerSdp);
            }
            if (candidate != null && !candidate.isBlank()) {
                String existing = call.getCalleeIceCandidates();
                if (existing == null || existing.isBlank()) {
                    call.setCalleeIceCandidates(candidate);
                } else if (!existing.contains(candidate)) {
                    call.setCalleeIceCandidates(existing + "\n" + candidate);
                }
            }
        }

        return CallSessionResponse.fromEntity(callSessionRepository.save(call));
    }
}
