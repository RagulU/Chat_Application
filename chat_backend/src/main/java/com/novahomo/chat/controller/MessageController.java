package com.novahomo.chat.controller;

import com.novahomo.chat.dto.request.ReactionRequest;
import com.novahomo.chat.dto.request.SendMessageRequest;
import com.novahomo.chat.dto.response.ApiResponse;
import com.novahomo.chat.dto.response.MessageResponse;
import com.novahomo.chat.model.User;
import com.novahomo.chat.service.MessageService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class MessageController {

    private final MessageService messageService;

    @GetMapping("/groups/{groupId}/messages")
    public ResponseEntity<ApiResponse<List<MessageResponse>>> getMessages(@PathVariable String groupId,
                                                                        @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(ApiResponse.ok(messageService.getMessagesByGroupId(groupId, currentUser)));
    }

    @PostMapping("/groups/{groupId}/read")
    public ResponseEntity<ApiResponse<Map<String, Integer>>> markMessagesAsRead(@PathVariable String groupId,
                                                                                @AuthenticationPrincipal User currentUser) {
        int updated = messageService.markGroupMessagesAsRead(groupId, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Messages marked as read", Map.of("updated", updated)));
    }

    @PostMapping("/groups/{groupId}/messages")
    public ResponseEntity<ApiResponse<MessageResponse>> sendMessage(@PathVariable String groupId,
                                                                    @RequestBody SendMessageRequest request,
                                                                    @AuthenticationPrincipal User currentUser) {
        MessageResponse response = messageService.sendMessage(groupId, request, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Message sent", response));
    }

    @PostMapping("/messages/{id}/reactions")
    public ResponseEntity<ApiResponse<MessageResponse>> toggleReaction(@PathVariable String id,
                                                                       @Valid @RequestBody ReactionRequest request,
                                                                       @AuthenticationPrincipal User currentUser) {
        MessageResponse response = messageService.toggleReaction(id, request.getEmoji(), currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Reaction updated", response));
    }

    @PatchMapping("/messages/{id}/pin")
    public ResponseEntity<ApiResponse<MessageResponse>> togglePin(@PathVariable String id,
                                                                  @AuthenticationPrincipal User currentUser) {
        MessageResponse response = messageService.togglePinMessage(id, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Pin status updated", response));
    }

    @DeleteMapping("/messages/{id}")
    public ResponseEntity<ApiResponse<String>> deleteMessage(@PathVariable String id,
                                                             @AuthenticationPrincipal User currentUser) {
        messageService.deleteMessage(id, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Message deleted", id));
    }
}
