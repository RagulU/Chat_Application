package com.novahomo.chat.controller;

import com.novahomo.chat.dto.request.AttachmentDto;
import com.novahomo.chat.dto.request.CreateUserRequest;
import com.novahomo.chat.dto.request.PromoteUserRequest;
import com.novahomo.chat.dto.request.UpdateUserRequest;
import com.novahomo.chat.dto.response.ApiResponse;
import com.novahomo.chat.dto.response.LoginRecordResponse;
import com.novahomo.chat.dto.response.UserResponse;
import com.novahomo.chat.model.LoginRecord;
import com.novahomo.chat.model.User;
import com.novahomo.chat.model.UserStatus;
import com.novahomo.chat.service.FileStorageService;
import com.novahomo.chat.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;
    private final FileStorageService fileStorageService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<UserResponse>>> getAllUsers() {
        return ResponseEntity.ok(ApiResponse.ok(userService.getAllUsers()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UserResponse>> getUserById(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok(userService.getUserById(id)));
    }

    // Admin or TL: Provision new Intern, Employee, or TL
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'TL')")
    public ResponseEntity<ApiResponse<UserResponse>> createUser(@Valid @RequestBody CreateUserRequest request,
                                                                @AuthenticationPrincipal User adminUser) {
        UserResponse response = userService.createUser(request, adminUser);
        return ResponseEntity.ok(ApiResponse.ok("User account provisioned successfully", response));
    }

    // Admin, TL, or self: Update user attributes
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<UserResponse>> updateUser(@PathVariable String id,
                                                                @RequestBody UpdateUserRequest request,
                                                                @AuthenticationPrincipal User currentUser) {
        UserResponse response = userService.updateUser(id, request, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("User updated successfully", response));
    }

    // Admin or TL: Promote user role (e.g. Intern -> Employee -> TL)
    @PatchMapping("/{id}/role")
    @PreAuthorize("hasAnyRole('ADMIN', 'TL')")
    public ResponseEntity<ApiResponse<UserResponse>> promoteUser(@PathVariable String id,
                                                                 @Valid @RequestBody PromoteUserRequest request,
                                                                 @AuthenticationPrincipal User adminUser) {
        UserResponse response = userService.promoteUser(id, request, adminUser);
        return ResponseEntity.ok(ApiResponse.ok("User role promoted successfully", response));
    }

    // Admin or TL: Activate or Suspend user
    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'TL')")
    public ResponseEntity<ApiResponse<UserResponse>> updateUserStatus(@PathVariable String id,
                                                                      @RequestBody Map<String, String> body,
                                                                      @AuthenticationPrincipal User adminUser) {
        String statusStr = body.get("status");
        UserStatus status = UserStatus.fromValue(statusStr);
        UserResponse response = userService.updateUserStatus(id, status, adminUser);
        return ResponseEntity.ok(ApiResponse.ok("User status updated to " + status.getValue(), response));
    }

    // All Users & Admin: Change Profile Picture
    @PostMapping("/{id}/avatar")
    public ResponseEntity<ApiResponse<UserResponse>> updateAvatar(@PathVariable String id,
                                                                  @RequestParam(value = "file", required = false) MultipartFile file,
                                                                  @RequestBody(required = false) Map<String, String> body,
                                                                  @AuthenticationPrincipal User currentUser,
                                                                  HttpServletRequest httpRequest) throws IOException {
        String avatarUrl = null;

        if (file != null && !file.isEmpty()) {
            AttachmentDto stored = fileStorageService.storeFile(file, "");
            avatarUrl = stored.getUrl();
        } else if (body != null && body.containsKey("avatarUrl")) {
            avatarUrl = body.get("avatarUrl");
        }

        if (avatarUrl == null || avatarUrl.isBlank()) {
            return ResponseEntity.badRequest().body(ApiResponse.fail("No image file or avatarUrl provided."));
        }

        UserResponse response = userService.updateProfileAvatar(id, avatarUrl, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Profile picture updated successfully", response));
    }

    // All Users & Admin: Update Chat Background Preference
    @PatchMapping("/{id}/background")
    public ResponseEntity<ApiResponse<UserResponse>> updateBackground(@PathVariable String id,
                                                                      @RequestBody Map<String, String> body,
                                                                      @AuthenticationPrincipal User currentUser) {
        String chatBackground = body != null ? body.get("chatBackground") : null;
        UserResponse response = userService.updateChatBackground(id, chatBackground, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Chat background updated", response));
    }

    // Admin or TL: Delete user
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TL')")
    public ResponseEntity<ApiResponse<String>> deleteUser(@PathVariable String id,
                                                          @AuthenticationPrincipal User adminUser) {
        userService.deleteUser(id, adminUser);
        return ResponseEntity.ok(ApiResponse.ok("User account deleted successfully", id));
    }

    // Login records / attendance history
    @GetMapping("/{id}/login-records")
    public ResponseEntity<ApiResponse<List<LoginRecord>>> getUserLoginRecords(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok(userService.getLoginRecordsForUser(id)));
    }

    // Admin or TL: All organization login records
    @GetMapping("/login-records/all")
    @PreAuthorize("hasAnyRole('ADMIN', 'TL')")
    public ResponseEntity<ApiResponse<List<LoginRecordResponse>>> getAllLoginRecords() {
        return ResponseEntity.ok(ApiResponse.ok(userService.getAllLoginRecordResponses()));
    }
}
