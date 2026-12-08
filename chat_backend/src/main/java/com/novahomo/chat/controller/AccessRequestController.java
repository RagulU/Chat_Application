package com.novahomo.chat.controller;

import com.novahomo.chat.dto.request.AccessRequestDto;
import com.novahomo.chat.dto.response.AccessRequestResponse;
import com.novahomo.chat.dto.response.ApiResponse;
import com.novahomo.chat.model.User;
import com.novahomo.chat.service.AccessRequestService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/requests")
@RequiredArgsConstructor
public class AccessRequestController {

    private final AccessRequestService requestService;

    // Admin or TL: View all access requests
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'TL')")
    public ResponseEntity<ApiResponse<List<AccessRequestResponse>>> getAllRequests() {
        return ResponseEntity.ok(ApiResponse.ok(requestService.getAllRequests()));
    }

    // Users: Submit request to access a private group or corporate resource
    @PostMapping
    public ResponseEntity<ApiResponse<AccessRequestResponse>> submitRequest(@RequestBody AccessRequestDto dto,
                                                                            @AuthenticationPrincipal User currentUser) {
        AccessRequestResponse request = requestService.submitRequest(dto, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Access request submitted to Admin", request));
    }

    // Admin or TL: Approve or reject access request
    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TL')")
    public ResponseEntity<ApiResponse<AccessRequestResponse>> handleRequest(@PathVariable String id,
                                                                            @RequestBody Map<String, Boolean> body,
                                                                            @AuthenticationPrincipal User adminUser) {
        Boolean approved = body.get("approved");
        if (approved == null) {
            return ResponseEntity.badRequest().body(ApiResponse.fail("'approved' boolean field is required"));
        }
        AccessRequestResponse request = requestService.handleRequest(id, approved, adminUser);
        return ResponseEntity.ok(ApiResponse.ok("Request marked as " + request.getStatus().getValue(), request));
    }
}
