package com.novahomo.chat.controller;

import com.novahomo.chat.util.RequestIpResolver;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/system")
@RequiredArgsConstructor
public class SystemInfoController {

    private final RequestIpResolver requestIpResolver;

    @Value("${server.port:8080}")
    private int serverPort;

    @GetMapping("/network-info")
    public ResponseEntity<Map<String, Object>> getNetworkInfo(HttpServletRequest request) {
        String lanIp = requestIpResolver.detectBestLanIpv4();
        String qrBaseUrl = requestIpResolver.resolveBaseUrl(request);

        Map<String, Object> info = new LinkedHashMap<>();
        info.put("lanIp", lanIp);
        info.put("port", serverPort);
        info.put("qrBaseUrl", qrBaseUrl);
        return ResponseEntity.ok(info);
    }
}
