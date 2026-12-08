package com.novahomo.chat.config;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.novahomo.chat.model.User;
import com.novahomo.chat.model.UserStatus;
import com.novahomo.chat.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.util.MultiValueMap;
import org.springframework.util.StringUtils;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.web.util.UriComponentsBuilder;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Component
@RequiredArgsConstructor
public class MeetWebSocketHandler extends TextWebSocketHandler {

    private static final String ATTR_USER_ID = "meetUserId";
    private static final String ATTR_CODE = "meetCode";

    private final JwtTokenProvider jwtTokenProvider;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    // meetingCode (lowercase) -> (userId -> WebSocketSession)
    private final Map<String, ConcurrentHashMap<String, WebSocketSession>> rooms = new ConcurrentHashMap<>();

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        if (session.getUri() == null) {
            session.close(CloseStatus.BAD_DATA);
            return;
        }

        MultiValueMap<String, String> params = UriComponentsBuilder.fromUri(session.getUri()).build().getQueryParams();
        String token = params.getFirst("token");
        String code = params.getFirst("code");

        if (!StringUtils.hasText(token) || !StringUtils.hasText(code) || !jwtTokenProvider.validateToken(token)) {
            session.close(CloseStatus.POLICY_VIOLATION);
            return;
        }

        String userId = jwtTokenProvider.getUserIdFromToken(token);
        Instant issuedAt = jwtTokenProvider.getIssuedAtInstant(token);
        User user = userRepository.findById(userId).orElse(null);
        if (user == null || user.getStatus() != UserStatus.ACTIVE) {
            session.close(CloseStatus.POLICY_VIOLATION);
            return;
        }
        if (user.getTokensInvalidBefore() != null && issuedAt.isBefore(user.getTokensInvalidBefore())) {
            session.close(CloseStatus.POLICY_VIOLATION);
            return;
        }

        String normalizedCode = code.trim().toLowerCase();
        session.getAttributes().put(ATTR_USER_ID, userId);
        session.getAttributes().put(ATTR_CODE, normalizedCode);

        ConcurrentHashMap<String, WebSocketSession> roomSessions =
                rooms.computeIfAbsent(normalizedCode, ignored -> new ConcurrentHashMap<>());
        WebSocketSession previous = roomSessions.put(userId, session);
        if (previous != null && previous.isOpen() && !previous.getId().equals(session.getId())) {
            try {
                previous.close(CloseStatus.NORMAL);
            } catch (Exception ignored) {
            }
        }

        sendSafe(session, Map.of(
                "type", "CONNECTED",
                "meetingCode", normalizedCode,
                "userId", userId
        ));
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) {
        String userId = (String) session.getAttributes().get(ATTR_USER_ID);
        String code = (String) session.getAttributes().get(ATTR_CODE);
        if (userId == null || code == null) return;

        try {
            Map<String, Object> body = objectMapper.readValue(
                    message.getPayload(),
                    new TypeReference<Map<String, Object>>() {}
            );
            String type = String.valueOf(body.getOrDefault("type", ""));
            if ("PING".equalsIgnoreCase(type)) {
                sendSafe(session, Map.of("type", "PONG", "ts", Instant.now().toString()));
                return;
            }
            if ("WEBRTC_SIGNAL".equalsIgnoreCase(type)) {
                Object toUserObj = body.get("toUserId");
                Object signalTypeObj = body.get("signalType");
                Object payloadObj = body.get("payload");
                if (toUserObj != null && signalTypeObj != null && payloadObj != null) {
                    Map<String, Object> relay = new LinkedHashMap<>();
                    relay.put("type", "WEBRTC_SIGNAL");
                    relay.put("meetingCode", code);
                    relay.put("fromUserId", userId);
                    relay.put("toUserId", String.valueOf(toUserObj));
                    relay.put("signalType", String.valueOf(signalTypeObj));
                    relay.put("payload", String.valueOf(payloadObj));
                    sendToUser(code, String.valueOf(toUserObj), relay);
                }
            }
        } catch (Exception ex) {
            log.debug("Ignored invalid HT Meet WS message from {}: {}", userId, ex.getMessage());
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        String userId = (String) session.getAttributes().get(ATTR_USER_ID);
        String code = (String) session.getAttributes().get(ATTR_CODE);
        if (userId != null && code != null) {
            ConcurrentHashMap<String, WebSocketSession> roomSessions = rooms.get(code);
            if (roomSessions != null) {
                roomSessions.remove(userId, session);
                if (roomSessions.isEmpty()) {
                    rooms.remove(code, roomSessions);
                }
            }
        }
    }

    public void broadcastToMeeting(String meetingCode, Map<String, Object> event, String excludeUserId) {
        if (!StringUtils.hasText(meetingCode)) return;
        ConcurrentHashMap<String, WebSocketSession> roomSessions = rooms.get(meetingCode.trim().toLowerCase());
        if (roomSessions == null || roomSessions.isEmpty()) return;

        roomSessions.forEach((uid, ws) -> {
            if (excludeUserId != null && excludeUserId.equals(uid)) return;
            sendSafe(ws, event);
        });
    }

    public void sendToUser(String meetingCode, String targetUserId, Map<String, Object> event) {
        if (!StringUtils.hasText(meetingCode) || !StringUtils.hasText(targetUserId)) return;
        ConcurrentHashMap<String, WebSocketSession> roomSessions = rooms.get(meetingCode.trim().toLowerCase());
        if (roomSessions == null) return;
        WebSocketSession target = roomSessions.get(targetUserId);
        if (target != null) {
            sendSafe(target, event);
        }
    }

    private void sendSafe(WebSocketSession session, Map<String, Object> payload) {
        if (session == null || !session.isOpen()) return;
        try {
            String json = objectMapper.writeValueAsString(payload);
            synchronized (session) {
                if (session.isOpen()) {
                    session.sendMessage(new TextMessage(json));
                }
            }
        } catch (Exception ex) {
            log.debug("Failed to push HT Meet WS event: {}", ex.getMessage());
        }
    }
}
