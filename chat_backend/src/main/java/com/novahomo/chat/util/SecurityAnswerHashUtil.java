package com.novahomo.chat.util;

import org.springframework.stereotype.Component;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.spec.InvalidKeySpecException;
import java.util.Base64;
import java.util.Locale;

/** Normalizes and hashes security question answers using salted PBKDF2WithHmacSHA256. */
@Component
public class SecurityAnswerHashUtil {

    private static final String ALGORITHM = "PBKDF2WithHmacSHA256";
    private static final int ITERATIONS = 120_000;
    private static final int KEY_LENGTH_BITS = 256;
    private static final int SALT_BYTES = 16;

    public String normalizeAnswer(String rawAnswer) {
        if (rawAnswer == null) {
            return "";
        }
        return rawAnswer.trim()
                .replaceAll("\\s+", " ")
                .toLowerCase(Locale.ROOT);
    }

    public String generateSalt() {
        return Base64.getEncoder().encodeToString(CryptoTokenUtil.generateRandomBytes(SALT_BYTES));
    }

    public String hashAnswer(String rawAnswer, String base64Salt) {
        String normalized = normalizeAnswer(rawAnswer);
        byte[] saltBytes = Base64.getDecoder().decode(base64Salt);
        PBEKeySpec spec = new PBEKeySpec(normalized.toCharArray(), saltBytes, ITERATIONS, KEY_LENGTH_BITS);
        try {
            SecretKeyFactory factory = SecretKeyFactory.getInstance(ALGORITHM);
            byte[] derived = factory.generateSecret(spec).getEncoded();
            return Base64.getEncoder().encodeToString(derived);
        } catch (NoSuchAlgorithmException | InvalidKeySpecException ex) {
            throw new IllegalStateException("Failed to hash security answer", ex);
        } finally {
            spec.clearPassword();
        }
    }

    public boolean matches(String rawAnswer, String base64Salt, String storedHash) {
        if (rawAnswer == null || base64Salt == null || storedHash == null) {
            return false;
        }
        String computed = hashAnswer(rawAnswer, base64Salt);
        return MessageDigest.isEqual(
                Base64.getDecoder().decode(computed),
                Base64.getDecoder().decode(storedHash)
        );
    }
}
