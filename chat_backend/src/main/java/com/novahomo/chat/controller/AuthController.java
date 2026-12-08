package com.novahomo.chat.controller;

import com.novahomo.chat.dto.request.ChangePasswordRequest;
import com.novahomo.chat.dto.request.LoginRequest;
import com.novahomo.chat.dto.response.ApiResponse;
import com.novahomo.chat.dto.response.AuthResponse;
import com.novahomo.chat.dto.response.UserResponse;
import com.novahomo.chat.model.User;
import com.novahomo.chat.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserService userService;

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request,
                                                           HttpServletRequest httpRequest) {
        String ipAddress = httpRequest.getRemoteAddr();
        String userAgent = httpRequest.getHeader("User-Agent");
        AuthResponse response = userService.login(request, ipAddress, userAgent);
        return ResponseEntity.ok(ApiResponse.ok("Login successful", response));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserResponse>> getCurrentUser(@AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(401).body(ApiResponse.fail("Unauthenticated"));
        }
        return ResponseEntity.ok(ApiResponse.ok(userService.toUserResponse(currentUser)));
    }

    @PostMapping("/change-password")
    public ResponseEntity<ApiResponse<UserResponse>> changePassword(@Valid @RequestBody ChangePasswordRequest request,
                                                                    @AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(401).body(ApiResponse.fail("Unauthenticated"));
        }
        UserResponse updated = userService.changePassword(currentUser, request);
        return ResponseEntity.ok(ApiResponse.ok("Password changed successfully", updated));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<String>> logout(@AuthenticationPrincipal User currentUser) {
        userService.logout(currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Logged out successfully", "Session ended"));
    }
}
