package com.novahomo.chat.controller;

import com.novahomo.chat.dto.response.ApiResponse;
import com.novahomo.chat.dto.response.CallSessionResponse;
import com.novahomo.chat.model.User;
import com.novahomo.chat.service.CallService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/calls")
@RequiredArgsConstructor
public class CallController {

    private final CallService callService;

    @PostMapping("/initiate")
    public ResponseEntity<ApiResponse<CallSessionResponse>> initiateCall(@RequestBody Map<String, String> body,
                                                                         @AuthenticationPrincipal User currentUser) {
        String targetUserId = body != null ? body.get("targetUserId") : null;
        String callType = body != null ? body.get("callType") : "audio";
        String offerSdp = body != null ? body.get("offerSdp") : null;
        CallSessionResponse call = callService.initiateCall(currentUser, targetUserId, callType, offerSdp);
        return ResponseEntity.ok(ApiResponse.ok("Call initiated", call));
    }

    @GetMapping("/active")
    public ResponseEntity<ApiResponse<CallSessionResponse>> getActiveCall(@AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(ApiResponse.ok(callService.getActiveCallForUser(currentUser).orElse(null)));
    }

    @GetMapping("/history")
    public ResponseEntity<ApiResponse<List<CallSessionResponse>>> getCallHistory(@AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(ApiResponse.ok(callService.getCallHistory(currentUser)));
    }

    @PostMapping("/{id}/accept")
    public ResponseEntity<ApiResponse<CallSessionResponse>> acceptCall(@PathVariable String id,
                                                                       @RequestBody(required = false) Map<String, String> body,
                                                                       @AuthenticationPrincipal User currentUser) {
        String answerSdp = body != null ? body.get("answerSdp") : null;
        CallSessionResponse call = callService.acceptCall(id, currentUser, answerSdp);
        return ResponseEntity.ok(ApiResponse.ok("Call accepted", call));
    }

    @PostMapping("/{id}/reject")
    public ResponseEntity<ApiResponse<CallSessionResponse>> rejectCall(@PathVariable String id,
                                                                       @AuthenticationPrincipal User currentUser) {
        CallSessionResponse call = callService.rejectCall(id, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Call rejected", call));
    }

    @PostMapping("/{id}/end")
    public ResponseEntity<ApiResponse<CallSessionResponse>> endCall(@PathVariable String id,
                                                                    @AuthenticationPrincipal User currentUser) {
        CallSessionResponse call = callService.endCall(id, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Call ended", call));
    }

    @PostMapping("/{id}/signal")
    public ResponseEntity<ApiResponse<CallSessionResponse>> sendSignal(@PathVariable String id,
                                                                       @RequestBody Map<String, String> body,
                                                                       @AuthenticationPrincipal User currentUser) {
        String offerSdp = body != null ? body.get("offerSdp") : null;
        String answerSdp = body != null ? body.get("answerSdp") : null;
        String candidate = body != null ? body.get("candidate") : null;
        CallSessionResponse call = callService.addSignal(id, currentUser, offerSdp, answerSdp, candidate);
        return ResponseEntity.ok(ApiResponse.ok("Signal updated", call));
    }
}
