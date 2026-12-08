package com.novahomo.chat.controller;

import com.novahomo.chat.dto.meet.*;
import com.novahomo.chat.dto.response.ApiResponse;
import com.novahomo.chat.model.User;
import com.novahomo.chat.service.MeetingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/meetings")
@RequiredArgsConstructor
public class MeetingController {

    private final MeetingService meetingService;

    @PostMapping
    public ResponseEntity<ApiResponse<MeetingRoomResponse>> createMeeting(
            @RequestBody(required = false) CreateMeetingRequest request,
            @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(ApiResponse.ok("HT Meet created", meetingService.createMeeting(currentUser, request)));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<MeetingRoomResponse>>> listActiveMeetings(
            @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(ApiResponse.ok(meetingService.listMeetings(currentUser)));
    }

    @GetMapping("/{code}")
    public ResponseEntity<ApiResponse<MeetingRoomResponse>> getMeeting(
            @PathVariable String code,
            @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(ApiResponse.ok(meetingService.getMeeting(code, currentUser)));
    }

    @PostMapping("/{code}/start")
    public ResponseEntity<ApiResponse<MeetingRoomResponse>> startScheduledMeeting(
            @PathVariable String code,
            @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(ApiResponse.ok("HT Meet started", meetingService.startMeeting(code, currentUser)));
    }

    @PostMapping("/{code}/join")
    public ResponseEntity<ApiResponse<MeetingRoomResponse>> joinMeeting(
            @PathVariable String code,
            @RequestBody(required = false) MeetingJoinRequest request,
            @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(ApiResponse.ok("Joined HT Meet", meetingService.joinMeeting(code, currentUser, request)));
    }

    @PostMapping("/{code}/leave")
    public ResponseEntity<ApiResponse<MeetingRoomResponse>> leaveMeeting(
            @PathVariable String code,
            @RequestBody(required = false) Map<String, Boolean> body,
            @AuthenticationPrincipal User currentUser) {
        Boolean closePermanently = body != null ? body.get("closePermanently") : Boolean.FALSE;
        return ResponseEntity.ok(ApiResponse.ok("Left HT Meet", meetingService.leaveMeeting(code, currentUser, closePermanently)));
    }

    @PatchMapping("/{code}/state")
    public ResponseEntity<ApiResponse<MeetingRoomResponse>> updateState(
            @PathVariable String code,
            @RequestBody MeetingStateUpdateRequest request,
            @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(ApiResponse.ok(meetingService.updateParticipantState(code, currentUser, request)));
    }

    @PostMapping("/{code}/chat")
    public ResponseEntity<ApiResponse<MeetingMessageResponse>> sendChatMessage(
            @PathVariable String code,
            @Valid @RequestBody MeetingChatRequest request,
            @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(ApiResponse.ok(meetingService.sendChatMessage(code, currentUser, request)));
    }

    @PostMapping("/{code}/signals")
    public ResponseEntity<ApiResponse<MeetingSignalResponse>> sendSignal(
            @PathVariable String code,
            @Valid @RequestBody MeetingSignalRequest request,
            @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(ApiResponse.ok(meetingService.sendSignal(code, currentUser, request)));
    }

    @GetMapping("/{code}/signals")
    public ResponseEntity<ApiResponse<List<MeetingSignalResponse>>> pollSignals(
            @PathVariable String code,
            @RequestParam(defaultValue = "0") long sinceId,
            @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(ApiResponse.ok(meetingService.pollSignals(code, currentUser, sinceId)));
    }

    @PostMapping("/{code}/mute-all")
    public ResponseEntity<ApiResponse<MeetingRoomResponse>> muteAll(
            @PathVariable String code,
            @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(ApiResponse.ok("Muted all participants", meetingService.muteAllParticipants(code, currentUser)));
    }

    @PatchMapping("/{code}/lock")
    public ResponseEntity<ApiResponse<MeetingRoomResponse>> toggleLock(
            @PathVariable String code,
            @RequestBody(required = false) Map<String, Boolean> body,
            @AuthenticationPrincipal User currentUser) {
        Boolean locked = body != null ? body.get("locked") : null;
        return ResponseEntity.ok(ApiResponse.ok(meetingService.toggleLock(code, currentUser, locked)));
    }

    @PostMapping("/{code}/kick/{targetUserId}")
    public ResponseEntity<ApiResponse<MeetingRoomResponse>> kickParticipant(
            @PathVariable String code,
            @PathVariable String targetUserId,
            @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(ApiResponse.ok("Participant removed", meetingService.kickParticipant(code, targetUserId, currentUser)));
    }

    @PostMapping("/{code}/end")
    public ResponseEntity<ApiResponse<MeetingRoomResponse>> endMeeting(
            @PathVariable String code,
            @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(ApiResponse.ok("HT Meet ended", meetingService.endMeeting(code, currentUser)));
    }
}
