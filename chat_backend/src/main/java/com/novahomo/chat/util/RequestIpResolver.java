package com.novahomo.chat.util;

import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.net.*;
import java.util.*;

@Component
@Slf4j
public class RequestIpResolver {

    @Value("${app.base-url:}")
    private String configuredBaseUrl;

    @Value("${server.port:8080}")
    private int serverPort;

    public String resolveClientIp(HttpServletRequest request) {
        if (request == null) {
            return "unknown";
        }
        String forwarded = request.getHeader("X-Forwarded-For");
        if (StringUtils.hasText(forwarded)) {
            int commaIdx = forwarded.indexOf(',');
            return (commaIdx > 0 ? forwarded.substring(0, commaIdx) : forwarded).trim();
        }
        String realIp = request.getHeader("X-Real-IP");
        if (StringUtils.hasText(realIp)) {
            return realIp.trim();
        }
        return request.getRemoteAddr();
    }

    /**
     * Resolves the externally reachable base URL for QR links, preserving the frontend origin/port
     * (e.g. Vite :5173 or backend :8080) and substituting the host's LAN IPv4 when accessed via localhost.
     */
    public String resolveBaseUrl(HttpServletRequest request) {
        if (StringUtils.hasText(configuredBaseUrl)) {
            return configuredBaseUrl.endsWith("/")
                    ? configuredBaseUrl.substring(0, configuredBaseUrl.length() - 1)
                    : configuredBaseUrl;
        }
        if (request == null) {
            String lanIp = detectBestLanIpv4();
            return String.format("http://%s:%d", lanIp != null ? lanIp : "localhost", serverPort);
        }

        String scheme = request.getScheme();
        String host = request.getServerName();
        int port = request.getServerPort();

        String clientOrigin = firstNonBlank(
                request.getHeader("X-Client-Base-Url"),
                request.getHeader("Origin"),
                extractOriginFromReferer(request.getHeader("Referer"))
        );
        if (StringUtils.hasText(clientOrigin)) {
            try {
                URI uri = URI.create(clientOrigin.trim());
                if (("http".equalsIgnoreCase(uri.getScheme()) || "https".equalsIgnoreCase(uri.getScheme()))
                        && StringUtils.hasText(uri.getHost())) {
                    scheme = uri.getScheme();
                    host = uri.getHost();
                    port = uri.getPort() > 0 ? uri.getPort() : ("https".equalsIgnoreCase(scheme) ? 443 : 80);
                }
            } catch (Exception ignored) {
            }
        }

        if (isLoopbackHost(host)) {
            String lanIp = detectBestLanIpv4();
            if (StringUtils.hasText(lanIp)) {
                host = lanIp;
            }
        }

        boolean isDefaultPort = ("http".equalsIgnoreCase(scheme) && port == 80)
                || ("https".equalsIgnoreCase(scheme) && port == 443);
        return isDefaultPort
                ? String.format("%s://%s", scheme, host)
                : String.format("%s://%s:%d", scheme, host, port);
    }

    public String detectBestLanIpv4() {
        try (DatagramSocket socket = new DatagramSocket()) {
            socket.connect(InetAddress.getByName("8.8.8.8"), 53);
            InetAddress local = socket.getLocalAddress();
            if (local instanceof Inet4Address && isUsableLanAddress(local)) {
                return local.getHostAddress();
            }
        } catch (Exception ignored) {
        }

        try {
            List<String> wifiCandidates = new ArrayList<>();
            List<String> otherCandidates = new ArrayList<>();

            Enumeration<NetworkInterface> interfaces = NetworkInterface.getNetworkInterfaces();
            while (interfaces != null && interfaces.hasMoreElements()) {
                NetworkInterface iface = interfaces.nextElement();
                if (!iface.isUp() || iface.isLoopback() || iface.isVirtual()) {
                    continue;
                }
                String label = (iface.getName() + " " + iface.getDisplayName()).toLowerCase(Locale.ROOT);
                if (label.contains("virtual") || label.contains("vmware") || label.contains("vbox")
                        || label.contains("hyper-v") || label.contains("vethernet") || label.contains("wsl")) {
                    continue;
                }

                Enumeration<InetAddress> addrs = iface.getInetAddresses();
                while (addrs.hasMoreElements()) {
                    InetAddress addr = addrs.nextElement();
                    if (addr instanceof Inet4Address && isUsableLanAddress(addr)) {
                        if (label.contains("wi-fi") || label.contains("wifi") || label.contains("wlan") || label.contains("wireless")) {
                            wifiCandidates.add(addr.getHostAddress());
                        } else {
                            otherCandidates.add(addr.getHostAddress());
                        }
                    }
                }
            }
            if (!wifiCandidates.isEmpty()) {
                return wifiCandidates.get(0);
            }
            if (!otherCandidates.isEmpty()) {
                return otherCandidates.get(0);
            }
        } catch (Exception ex) {
            log.debug("Could not enumerate LAN interfaces: {}", ex.getMessage());
        }
        return null;
    }

    private String firstNonBlank(String... values) {
        for (String v : values) {
            if (StringUtils.hasText(v)) {
                return v;
            }
        }
        return null;
    }

    private String extractOriginFromReferer(String referer) {
        if (!StringUtils.hasText(referer)) {
            return null;
        }
        try {
            URI uri = URI.create(referer.trim());
            if (!StringUtils.hasText(uri.getScheme()) || !StringUtils.hasText(uri.getHost())) {
                return null;
            }
            return uri.getPort() > 0
                    ? uri.getScheme() + "://" + uri.getHost() + ":" + uri.getPort()
                    : uri.getScheme() + "://" + uri.getHost();
        } catch (Exception ignored) {
            return null;
        }
    }

    private boolean isLoopbackHost(String host) {
        return !StringUtils.hasText(host)
                || "localhost".equalsIgnoreCase(host)
                || "127.0.0.1".equals(host)
                || "::1".equals(host)
                || "0:0:0:0:0:0:0:1".equals(host);
    }

    private boolean isUsableLanAddress(InetAddress addr) {
        return !addr.isLoopbackAddress()
                && !addr.isLinkLocalAddress()
                && !addr.isMulticastAddress()
                && !addr.isAnyLocalAddress()
                && addr.isSiteLocalAddress();
    }
}
