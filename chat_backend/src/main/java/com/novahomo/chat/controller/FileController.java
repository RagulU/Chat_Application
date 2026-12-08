package com.novahomo.chat.controller;

import com.novahomo.chat.dto.request.AttachmentDto;
import com.novahomo.chat.dto.response.ApiResponse;
import com.novahomo.chat.service.FileStorageService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.io.IOException;

@Slf4j
@RestController
@RequestMapping("/api/files")
@RequiredArgsConstructor
public class FileController {

    private final FileStorageService fileStorageService;

    // Supports files up to 1GB (configured in application.yml)
    @PostMapping("/upload")
    public ResponseEntity<ApiResponse<AttachmentDto>> uploadFile(@RequestParam("file") MultipartFile file,
                                                                 HttpServletRequest request) {
        if (file.isEmpty()) {
            return ResponseEntity.badRequest().body(ApiResponse.fail("Cannot upload empty file."));
        }

        try {
            AttachmentDto attachment = fileStorageService.storeFile(file, "");
            return ResponseEntity.ok(ApiResponse.ok("File uploaded successfully (up to 1GB supported)", attachment));
        } catch (IOException e) {
            log.error("Failed to upload file: {}", e.getMessage(), e);
            return ResponseEntity.internalServerError().body(ApiResponse.fail("Failed to store file: " + e.getMessage()));
        }
    }

    @GetMapping("/{filename:.+}")
    public ResponseEntity<Resource> downloadFile(@PathVariable String filename, HttpServletRequest request) {
        Resource resource = fileStorageService.loadFileAsResource(filename);

        String contentType = null;
        try {
            contentType = request.getServletContext().getMimeType(resource.getFile().getAbsolutePath());
        } catch (IOException ex) {
            log.info("Could not determine file type.");
        }

        if (contentType == null) {
            contentType = "application/octet-stream";
        }

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + resource.getFilename() + "\"")
                .body(resource);
    }
}
