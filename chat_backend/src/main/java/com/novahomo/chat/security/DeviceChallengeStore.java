package com.novahomo.chat.security;

import com.novahomo.chat.exception.BadRequestException;
import com.novahomo.chat.util.CryptoTokenUtil;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class DeviceChallengeStore {

    private record Entry(String challenge, Instant expiresAt) {}

    private final ConcurrentHashMap<String, Entry> store = new ConcurrentHashMap<>();

    public String issueChallenge(String userId) {
        String challenge = CryptoTokenUtil.generateRandomToken(32);
        store.put(userId, new Entry(challenge, Instant.now().plusSeconds(180)));
        return challenge;
    }

    public String consumeChallenge(String userId, String providedChallenge) {
        Entry entry = store.remove(userId);
        if (entry == null || entry.expiresAt().isBefore(Instant.now())) {
            throw new BadRequestException("Device verification challenge has expired. Please retry verification.");
        }
        if (!CryptoTokenUtil.constantTimeEquals(entry.challenge(), providedChallenge)) {
            throw new BadRequestException("Invalid device verification challenge.");
        }
        return entry.challenge();
    }
}
