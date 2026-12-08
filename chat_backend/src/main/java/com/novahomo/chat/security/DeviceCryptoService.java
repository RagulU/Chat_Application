package com.novahomo.chat.security;

import com.novahomo.chat.dto.qr.DeviceRegistrationPayload;
import com.novahomo.chat.exception.BadRequestException;
import com.novahomo.chat.exception.ForbiddenException;
import com.novahomo.chat.model.DeviceAuthType;
import com.novahomo.chat.model.EmployeeDevice;
import com.webauthn4j.WebAuthnManager;
import com.webauthn4j.authenticator.Authenticator;
import com.webauthn4j.authenticator.AuthenticatorImpl;
import com.webauthn4j.converter.AttestedCredentialDataConverter;
import com.webauthn4j.converter.util.ObjectConverter;
import com.webauthn4j.data.*;
import com.webauthn4j.data.attestation.authenticator.AttestedCredentialData;
import com.webauthn4j.data.client.Origin;
import com.webauthn4j.data.client.challenge.DefaultChallenge;
import com.webauthn4j.server.ServerProperty;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.security.interfaces.ECPublicKey;
import java.security.spec.X509EncodedKeySpec;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Cryptographic verification for mobile device registration and authentication
 * supporting FIDO2/WebAuthn Passkeys and ECDSA P-256 device keys.
 */
@Service
@Slf4j
public class DeviceCryptoService {

    @Value("${app.webauthn.rp-id:}")
    private String configuredRpId;

    @Value("${app.webauthn.rp-name:NovaHomo Enterprise Chat}")
    private String rpName;

    @Value("${app.webauthn.allowed-origins:http://localhost:5173,http://localhost:8080,http://127.0.0.1:5173,http://127.0.0.1:8080}")
    private String allowedOriginsConfig;

    private final WebAuthnManager webAuthnManager = WebAuthnManager.createNonStrictWebAuthnManager();
    private final ObjectConverter objectConverter = new ObjectConverter();
    private final AttestedCredentialDataConverter attestedCredentialDataConverter =
            new AttestedCredentialDataConverter(objectConverter);

    public record RegisteredDeviceCredential(
            String credentialId,
            String encodedPublicKey,
            DeviceAuthType authType,
            long signCount
    ) {}

    public String getRpName() {
        return rpName;
    }

    public String resolveRpId(HttpServletRequest request) {
        if (StringUtils.hasText(configuredRpId)) {
            return configuredRpId.trim();
        }
        if (request != null) {
            String originHeader = request.getHeader("Origin");
            if (StringUtils.hasText(originHeader)) {
                try {
                    String host = URI.create(originHeader.trim()).getHost();
                    if (StringUtils.hasText(host)) {
                        return host;
                    }
                } catch (Exception ignored) {
                }
            }
            if (StringUtils.hasText(request.getServerName())) {
                return request.getServerName();
            }
        }
        return "localhost";
    }

    public RegisteredDeviceCredential verifyRegistration(
            DeviceRegistrationPayload payload,
            String expectedChallenge,
            HttpServletRequest request) {
        if (payload == null || payload.getAuthType() == null) {
            throw new BadRequestException("Device registration credential payload is required.");
        }
        if (!StringUtils.hasText(expectedChallenge)) {
            throw new BadRequestException("Registration cryptographic challenge is missing or expired.");
        }

        if (payload.getAuthType() == DeviceAuthType.WEBAUTHN) {
            return verifyWebAuthnRegistration(payload, expectedChallenge, request);
        }
        return verifyEcdsaRegistration(payload, expectedChallenge);
    }

    public long verifyAuthentication(
            EmployeeDevice registeredDevice,
            DeviceAuthType requestedAuthType,
            String credentialId,
            String expectedChallenge,
            String authenticatorData,
            String clientDataJSON,
            String userHandle,
            String signature,
            HttpServletRequest request) {

        if (registeredDevice == null || !registeredDevice.isActive()) {
            throw new ForbiddenException("UNAUTHORIZED_DEVICE",
                    "Unauthorized Device! Please use your registered mobile phone.");
        }
        if (!StringUtils.hasText(credentialId) || !registeredDevice.getCredentialId().equals(credentialId)) {
            throw new ForbiddenException("UNAUTHORIZED_DEVICE",
                    "Unauthorized Device! Please use your registered mobile phone.");
        }
        DeviceAuthType effectiveType = requestedAuthType != null ? requestedAuthType : registeredDevice.getAuthType();
        if (effectiveType != registeredDevice.getAuthType()) {
            throw new ForbiddenException("UNAUTHORIZED_DEVICE",
                    "Unauthorized Device! Please use your registered mobile phone.");
        }
        if (!StringUtils.hasText(expectedChallenge) || !StringUtils.hasText(signature)) {
            throw new ForbiddenException("UNAUTHORIZED_DEVICE",
                    "Unauthorized Device! Please use your registered mobile phone.");
        }

        if (registeredDevice.getAuthType() == DeviceAuthType.WEBAUTHN) {
            return verifyWebAuthnAuthentication(
                    registeredDevice,
                    credentialId,
                    expectedChallenge,
                    authenticatorData,
                    clientDataJSON,
                    userHandle,
                    signature,
                    request
            );
        }
        verifyEcdsaAuthentication(registeredDevice, expectedChallenge, signature);
        return registeredDevice.getSignCount() + 1;
    }

    private RegisteredDeviceCredential verifyWebAuthnRegistration(
            DeviceRegistrationPayload payload,
            String expectedChallenge,
            HttpServletRequest request) {
        if (!StringUtils.hasText(payload.getAttestationObject()) || !StringUtils.hasText(payload.getClientDataJSON())) {
            throw new BadRequestException("WebAuthn attestationObject and clientDataJSON are required.");
        }
        try {
            byte[] attestationObject = decodeBase64Url(payload.getAttestationObject());
            byte[] clientDataJSON = decodeBase64Url(payload.getClientDataJSON());
            Set<String> transports = payload.getTransports() != null
                    ? new HashSet<>(payload.getTransports())
                    : Collections.emptySet();

            RegistrationRequest regRequest = new RegistrationRequest(attestationObject, clientDataJSON, null, transports);
            ServerProperty serverProperty = new ServerProperty(
                    resolveAllowedOrigins(request),
                    resolveRpId(request),
                    new DefaultChallenge(decodeBase64Url(expectedChallenge))
            );
            RegistrationParameters regParams = new RegistrationParameters(serverProperty, null, false, true);
            RegistrationData regData = webAuthnManager.verify(regRequest, regParams);

            AttestedCredentialData attested = regData.getAttestationObject()
                    .getAuthenticatorData()
                    .getAttestedCredentialData();
            if (attested == null) {
                throw new BadRequestException("WebAuthn registration did not return attested credential data.");
            }
            byte[] providedCredId = decodeBase64Url(payload.getCredentialId());
            if (!MessageDigest.isEqual(attested.getCredentialId(), providedCredId)) {
                throw new BadRequestException("WebAuthn credential ID mismatch.");
            }

            byte[] serializedAttested = attestedCredentialDataConverter.convert(attested);
            String encodedPublicKey = Base64.getEncoder().encodeToString(serializedAttested);
            long signCount = regData.getAttestationObject().getAuthenticatorData().getSignCount();

            return new RegisteredDeviceCredential(
                    payload.getCredentialId(),
                    encodedPublicKey,
                    DeviceAuthType.WEBAUTHN,
                    signCount
            );
        } catch (BadRequestException ex) {
            throw ex;
        } catch (Exception ex) {
            log.warn("WebAuthn registration verification failed: {}", ex.getMessage());
            throw new BadRequestException("Device registration verification failed: " + ex.getMessage());
        }
    }

    private long verifyWebAuthnAuthentication(
            EmployeeDevice registeredDevice,
            String credentialId,
            String expectedChallenge,
            String authenticatorData,
            String clientDataJSON,
            String userHandle,
            String signature,
            HttpServletRequest request) {
        if (!StringUtils.hasText(authenticatorData) || !StringUtils.hasText(clientDataJSON)) {
            throw new ForbiddenException("UNAUTHORIZED_DEVICE",
                    "Unauthorized Device! Please use your registered mobile phone.");
        }
        try {
            byte[] serializedAttested = Base64.getDecoder().decode(registeredDevice.getPublicKey());
            AttestedCredentialData attested = attestedCredentialDataConverter.convert(serializedAttested);
            Authenticator authenticator = new AuthenticatorImpl(attested, null, registeredDevice.getSignCount());

            byte[] credIdBytes = decodeBase64Url(credentialId);
            byte[] userHandleBytes = StringUtils.hasText(userHandle) ? decodeBase64Url(userHandle) : null;
            byte[] authDataBytes = decodeBase64Url(authenticatorData);
            byte[] clientDataBytes = decodeBase64Url(clientDataJSON);
            byte[] sigBytes = decodeBase64Url(signature);

            AuthenticationRequest authRequest = new AuthenticationRequest(
                    credIdBytes, userHandleBytes, authDataBytes, clientDataBytes, null, sigBytes
            );
            ServerProperty serverProperty = new ServerProperty(
                    resolveAllowedOrigins(request),
                    resolveRpId(request),
                    new DefaultChallenge(decodeBase64Url(expectedChallenge))
            );
            AuthenticationParameters authParams = new AuthenticationParameters(
                    serverProperty, authenticator, List.of(credIdBytes), false, true
            );
            AuthenticationData authData = webAuthnManager.verify(authRequest, authParams);
            return authData.getAuthenticatorData().getSignCount();
        } catch (Exception ex) {
            log.warn("WebAuthn assertion verification failed for credential {}: {}", credentialId, ex.getMessage());
            throw new ForbiddenException("UNAUTHORIZED_DEVICE",
                    "Unauthorized Device! Please use your registered mobile phone.");
        }
    }

    private RegisteredDeviceCredential verifyEcdsaRegistration(
            DeviceRegistrationPayload payload,
            String expectedChallenge) {
        if (!StringUtils.hasText(payload.getPublicKeySpki())
                || !StringUtils.hasText(payload.getRegistrationSignature())) {
            throw new BadRequestException("Device public key and cryptographic registration signature are required.");
        }
        if (StringUtils.hasText(payload.getChallenge()) && !expectedChallenge.equals(payload.getChallenge())) {
            throw new BadRequestException("Registration device challenge mismatch.");
        }

        PublicKey publicKey = parseEcPublicKey(payload.getPublicKeySpki());
        boolean valid = verifyEcSignature(
                publicKey,
                expectedChallenge.getBytes(StandardCharsets.UTF_8),
                payload.getRegistrationSignature()
        );
        if (!valid) {
            throw new BadRequestException("Invalid cryptographic device signature during registration.");
        }

        return new RegisteredDeviceCredential(
                payload.getCredentialId().trim(),
                payload.getPublicKeySpki().trim(),
                DeviceAuthType.ECDSA_P256,
                0L
        );
    }

    private void verifyEcdsaAuthentication(
            EmployeeDevice registeredDevice,
            String expectedChallenge,
            String signatureBase64) {
        try {
            PublicKey publicKey = parseEcPublicKey(registeredDevice.getPublicKey());
            boolean valid = verifyEcSignature(
                    publicKey,
                    expectedChallenge.getBytes(StandardCharsets.UTF_8),
                    signatureBase64
            );
            if (!valid) {
                throw new ForbiddenException("UNAUTHORIZED_DEVICE",
                        "Unauthorized Device! Please use your registered mobile phone.");
            }
        } catch (ForbiddenException ex) {
            throw ex;
        } catch (Exception ex) {
            log.warn("ECDSA device verification failed: {}", ex.getMessage());
            throw new ForbiddenException("UNAUTHORIZED_DEVICE",
                    "Unauthorized Device! Please use your registered mobile phone.");
        }
    }

    private PublicKey parseEcPublicKey(String base64Spki) {
        try {
            byte[] encoded = Base64.getDecoder().decode(base64Spki.trim());
            KeyFactory kf = KeyFactory.getInstance("EC");
            PublicKey pk = kf.generatePublic(new X509EncodedKeySpec(encoded));
            if (!(pk instanceof ECPublicKey ecKey) || ecKey.getParams().getCurve().getField().getFieldSize() < 256) {
                throw new BadRequestException("Device public key must be an ECDSA P-256 (or stronger) key.");
            }
            return pk;
        } catch (BadRequestException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new BadRequestException("Malformed device public key: " + ex.getMessage());
        }
    }

    private boolean verifyEcSignature(PublicKey publicKey, byte[] challengeBytes, String signatureEncoded) {
        byte[] sigBytes = decodeFlexibleBase64(signatureEncoded);
        try {
            String algorithm = sigBytes.length == 64 ? "SHA256withECDSAinP1363Format" : "SHA256withECDSA";
            Signature verifier = Signature.getInstance(algorithm);
            verifier.initVerify(publicKey);
            verifier.update(challengeBytes);
            return verifier.verify(sigBytes);
        } catch (Exception ex) {
            return false;
        }
    }

    private Set<Origin> resolveAllowedOrigins(HttpServletRequest request) {
        Set<Origin> origins = Arrays.stream(allowedOriginsConfig.split(","))
                .map(String::trim)
                .filter(StringUtils::hasText)
                .map(Origin::create)
                .collect(Collectors.toCollection(HashSet::new));

        if (request != null) {
            String originHeader = request.getHeader("Origin");
            if (StringUtils.hasText(originHeader)) {
                try {
                    Origin reqOrigin = Origin.create(originHeader.trim());
                    String host = reqOrigin.getHost();
                    if ("localhost".equalsIgnoreCase(host)
                            || "127.0.0.1".equals(host)
                            || "https".equalsIgnoreCase(reqOrigin.getScheme())
                            || host.equalsIgnoreCase(request.getServerName())) {
                        origins.add(reqOrigin);
                    }
                } catch (Exception ignored) {
                }
            }
            String scheme = request.getScheme();
            String serverName = request.getServerName();
            int port = request.getServerPort();
            boolean defaultPort = ("http".equalsIgnoreCase(scheme) && port == 80)
                    || ("https".equalsIgnoreCase(scheme) && port == 443);
            String serverOrigin = defaultPort ? scheme + "://" + serverName : scheme + "://" + serverName + ":" + port;
            origins.add(Origin.create(serverOrigin));
        }
        return origins;
    }

    private byte[] decodeBase64Url(String value) {
        return Base64.getUrlDecoder().decode(value.trim());
    }

    private byte[] decodeFlexibleBase64(String value) {
        String trimmed = value.trim();
        if (trimmed.contains("-") || trimmed.contains("_")) {
            return Base64.getUrlDecoder().decode(trimmed);
        }
        return Base64.getDecoder().decode(trimmed);
    }
}
