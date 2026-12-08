package com.novahomo.chat.service;

import com.novahomo.chat.dto.request.AttachmentDto;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.*;
import java.text.DecimalFormat;
import java.util.UUID;

@Slf4j
@Service
public class FileStorageService {

    @Value("${app.upload.dir:./uploads/}")
    private String uploadDir;

    private Path rootLocation;

    @PostConstruct
    public void init() {
        this.rootLocation = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.rootLocation);
            log.info("File storage directory initialized at: {}", this.rootLocation);
        } catch (IOException e) {
            throw new RuntimeException("Could not initialize file storage directory: " + e.getMessage(), e);
        }
    }

    public AttachmentDto storeFile(MultipartFile file, String baseUrl) throws IOException {
        String originalFilename = StringUtils.cleanPath(file.getOriginalFilename() != null ? file.getOriginalFilename() : "file");
        String extension = "";
        int extIndex = originalFilename.lastIndexOf('.');
        if (extIndex > 0) {
            extension = originalFilename.substring(extIndex);
        }

        String storedFilename = UUID.randomUUID() + extension;
        Path targetLocation = this.rootLocation.resolve(storedFilename);

        try (InputStream inputStream = file.getInputStream()) {
            Files.copy(inputStream, targetLocation, StandardCopyOption.REPLACE_EXISTING);
        }

        String fileType = determineFileType(originalFilename, file.getContentType());
        long sizeInBytes = file.getSize();
        String formattedSize = formatFileSize(sizeInBytes);
        String downloadUrl = baseUrl + "/api/files/" + storedFilename;

        return AttachmentDto.builder()
                .name(originalFilename)
                .size(formattedSize)
                .sizeInBytes(sizeInBytes)
                .type(fileType)
                .url(downloadUrl)
                .build();
    }

    public Resource loadFileAsResource(String filename) {
        try {
            Path filePath = this.rootLocation.resolve(filename).normalize();
            Resource resource = new UrlResource(filePath.toUri());
            if (resource.exists() && resource.isReadable()) {
                return resource;
            } else {
                throw new RuntimeException("File not found: " + filename);
            }
        } catch (MalformedURLException ex) {
            throw new RuntimeException("File path malformed: " + filename, ex);
        }
    }

    public String determineFileType(String filename, String contentType) {
        String lower = filename.toLowerCase();
        if (contentType != null && contentType.startsWith("image/")) {
            return "image";
        }
        if (contentType != null && contentType.startsWith("video/")) {
            return "video";
        }
        if (lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".webp") || lower.endsWith(".gif")) {
            return "image";
        }
        if (lower.endsWith(".mp4") || lower.endsWith(".webm") || lower.endsWith(".mov") || lower.endsWith(".avi")) {
            return "video";
        }
        if (lower.endsWith(".zip") || lower.endsWith(".tar") || lower.endsWith(".gz") || lower.endsWith(".7z") || lower.endsWith(".rar")) {
            return "archive";
        }
        if (lower.endsWith(".ts") || lower.endsWith(".tsx") || lower.endsWith(".js") || lower.endsWith(".json") ||
            lower.endsWith(".java") || lower.endsWith(".py") || lower.endsWith(".html") || lower.endsWith(".css") || lower.endsWith(".sql")) {
            return "code";
        }
        return "file";
    }

    public String formatFileSize(long bytes) {
        if (bytes <= 0) return "0 B";
        final String[] units = new String[]{"B", "KB", "MB", "GB", "TB"};
        int digitGroups = (int) (Math.log10(bytes) / Math.log10(1024));
        return new DecimalFormat("#,##0.#").format(bytes / Math.pow(1024, digitGroups)) + " " + units[digitGroups];
    }
}
