package com.novahomo.chat.controller;

import com.novahomo.chat.dto.request.CreateGroupRequest;
import com.novahomo.chat.dto.request.DirectMessageRequest;
import com.novahomo.chat.dto.response.ApiResponse;
import com.novahomo.chat.dto.response.GroupResponse;
import com.novahomo.chat.model.User;
import com.novahomo.chat.service.GroupService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/groups")
@RequiredArgsConstructor
public class GroupController {

    private final GroupService groupService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<GroupResponse>>> getGroupsForUser(@AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(ApiResponse.ok(groupService.getGroupsForUser(currentUser)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<GroupResponse>> getGroupById(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok(groupService.getGroupById(id)));
    }

    // Admin or TL: Create new Public or Private group
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'TL')")
    public ResponseEntity<ApiResponse<GroupResponse>> createGroup(@Valid @RequestBody CreateGroupRequest request,
                                                                  @AuthenticationPrincipal User adminUser) {
        GroupResponse response = groupService.createGroup(request, adminUser);
        return ResponseEntity.ok(ApiResponse.ok("Group created successfully", response));
    }

    // Admin, TL, or Group Admin: Update group topic/description
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<GroupResponse>> updateGroup(@PathVariable String id,
                                                                  @RequestBody Map<String, String> body,
                                                                  @AuthenticationPrincipal User currentUser) {
        GroupResponse response = groupService.updateGroup(id, body.get("topic"), body.get("description"), currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Group updated successfully", response));
    }

    // Admin or TL: Toggle group admin role
    @PatchMapping("/{id}/members/{userId}/admin")
    @PreAuthorize("hasAnyRole('ADMIN', 'TL')")
    public ResponseEntity<ApiResponse<GroupResponse>> toggleGroupAdmin(@PathVariable String id,
                                                                       @PathVariable String userId,
                                                                       @AuthenticationPrincipal User adminUser) {
        GroupResponse response = groupService.toggleGroupAdmin(id, userId, adminUser);
        return ResponseEntity.ok(ApiResponse.ok("Group admin privilege updated", response));
    }

    // Admin or TL: Delete group
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TL')")
    public ResponseEntity<ApiResponse<String>> deleteGroup(@PathVariable String id,
                                                           @AuthenticationPrincipal User adminUser) {
        groupService.deleteGroup(id, adminUser);
        return ResponseEntity.ok(ApiResponse.ok("Group deleted successfully", id));
    }

    // User can join public groups
    @PostMapping("/{id}/join")
    public ResponseEntity<ApiResponse<GroupResponse>> joinPublicGroup(@PathVariable String id,
                                                                      @AuthenticationPrincipal User currentUser) {
        GroupResponse response = groupService.joinPublicGroup(id, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Joined group successfully", response));
    }

    // User can leave groups
    @PostMapping("/{id}/leave")
    public ResponseEntity<ApiResponse<String>> leaveGroup(@PathVariable String id,
                                                          @AuthenticationPrincipal User currentUser) {
        groupService.leaveGroup(id, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Left group successfully", id));
    }

    // Admin or TL: Allow/invite user to group
    @PostMapping("/{id}/members")
    @PreAuthorize("hasAnyRole('ADMIN', 'TL')")
    public ResponseEntity<ApiResponse<GroupResponse>> addMemberToPrivateGroup(@PathVariable String id,
                                                                              @RequestBody Map<String, String> body,
                                                                              @AuthenticationPrincipal User adminUser) {
        String targetUserId = body.get("userId");
        if (targetUserId == null || targetUserId.isBlank()) {
            return ResponseEntity.badRequest().body(ApiResponse.fail("userId is required"));
        }
        GroupResponse response = groupService.addMemberToPrivateGroup(id, targetUserId, adminUser);
        return ResponseEntity.ok(ApiResponse.ok("User granted access to private channel", response));
    }

    // Admin or TL: Remove user from group
    @DeleteMapping("/{id}/members/{userId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TL')")
    public ResponseEntity<ApiResponse<String>> removeMemberFromGroup(@PathVariable String id,
                                                                     @PathVariable String userId,
                                                                     @AuthenticationPrincipal User adminUser) {
        groupService.removeMemberFromGroup(id, userId, adminUser);
        return ResponseEntity.ok(ApiResponse.ok("User removed from group", userId));
    }

    // Start or get Direct Message channel
    @PostMapping("/direct")
    public ResponseEntity<ApiResponse<GroupResponse>> getOrCreateDirectGroup(@Valid @RequestBody DirectMessageRequest request,
                                                                             @AuthenticationPrincipal User currentUser) {
        GroupResponse response = groupService.getOrCreateDirectGroup(request.getTargetUserId(), currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Direct channel ready", response));
    }
}
