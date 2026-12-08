package com.novahomo.chat.security;

import com.novahomo.chat.exception.TooManyRequestsException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class RateLimitService {

    @Value("${app.security.rate-limit-requests-per-minute:20}")
    private int defaultRequestsPerMinute;

    private final ConcurrentHashMap<String, Deque<Long>> requestBuckets = new ConcurrentHashMap<>();

    public void checkRateLimit(String bucketKey, int maxRequestsPerMinute) {
        long now = System.currentTimeMillis();
        long windowStart = now - 60_000L;
        int limit = maxRequestsPerMinute > 0 ? maxRequestsPerMinute : defaultRequestsPerMinute;

        Deque<Long> timestamps = requestBuckets.computeIfAbsent(bucketKey, k -> new ArrayDeque<>());
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && timestamps.peekFirst() < windowStart) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= limit) {
                long oldest = timestamps.peekFirst();
                long retryAfter = Math.max(1L, ((oldest + 60_000L) - now + 999L) / 1000L);
                throw new TooManyRequestsException(
                        "Too many requests. Please wait " + retryAfter + " seconds and try again.",
                        retryAfter
                );
            }
            timestamps.addLast(now);
        }
    }

    public void checkDefaultRateLimit(String bucketKey) {
        checkRateLimit(bucketKey, defaultRequestsPerMinute);
    }
}
