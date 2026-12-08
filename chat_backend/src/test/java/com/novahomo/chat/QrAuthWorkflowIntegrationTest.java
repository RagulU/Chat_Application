package com.novahomo.chat;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.novahomo.chat.model.AuthorizedEmployee;
import com.novahomo.chat.repository.AuthorizedEmployeeRepository;
import com.novahomo.chat.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.PrivateKey;
import java.security.Signature;
import java.security.spec.ECGenParameterSpec;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class QrAuthWorkflowIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private AuthorizedEmployeeRepository authorizedEmployeeRepository;

    @Autowired
    private UserRepository userRepository;

    @Test
    void fullQrRegistrationApprovalLoginAndDeviceLifecycleWorkflow() throws Exception {
        // 1. Seeded workspace Admin logs in via /api/auth/login
        MvcResult adminLoginRes = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "identifier", "admin",
                                "password", "admin123"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.token").isNotEmpty())
                .andReturn();

        String adminToken = objectMapper.readTree(adminLoginRes.getResponse().getContentAsString())
                .get("data").get("token").asText();

        // 2. Deactivated AuthorizedEmployee record blocks QR registration
        AuthorizedEmployee deactivated = authorizedEmployeeRepository.save(AuthorizedEmployee.builder()
                .employeeId("DEACT99")
                .name("Former Staff")
                .email("deact99@novahomo.local")
                .designation("Contractor")
                .department("Testing")
                .active(false)
                .build());
        try {
            mockMvc.perform(post("/api/registration/generate-qr")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of(
                                    "employeeId", "DEACT99",
                                    "name", "Former Staff",
                                    "email", "deact99@novahomo.local",
                                    "designation", "Contractor",
                                    "role", "intern"
                            ))))
                    .andExpect(status().isBadRequest());
        } finally {
            authorizedEmployeeRepository.deleteById(deactivated.getId());
        }

        // 3. Employee generates self-registration QR code
        String empId = "EMP2048";
        String email = "alice.qr@novahomo.local";
        MvcResult genQrRes = mockMvc.perform(post("/api/registration/generate-qr")
                        .header("X-Client-Base-Url", "http://localhost:5173")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "employeeId", empId,
                                "name", "Alice Onboarding",
                                "email", email,
                                "designation", "Software Engineer",
                                "department", "Engineering",
                                "role", "intern"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.qrCodeImage").value(startsWith("data:image/png;base64,")))
                .andExpect(jsonPath("$.registrationUrl").isNotEmpty())
                .andExpect(jsonPath("$.role").value("intern"))
                .andReturn();

        String regUrl = objectMapper.readTree(genQrRes.getResponse().getContentAsString())
                .get("registrationUrl").asText();
        assertThat(regUrl).contains("/mobile-registration?token=");
        String regToken = extractParam(regUrl, "token");

        mockMvc.perform(get("/api/system/network-info"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.qrBaseUrl").isNotEmpty());

        // 4. Mobile verifies token & receives 10 security questions + challenge
        MvcResult verifyRes = mockMvc.perform(get("/api/registration/verify-token")
                        .param("token", regToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.employeeId").value(empId))
                .andExpect(jsonPath("$.securityQuestions.length()").value(10))
                .andReturn();

        JsonNode verifyJson = objectMapper.readTree(verifyRes.getResponse().getContentAsString());
        String regChallenge = verifyJson.get("webauthnOptions").get("challenge").asText();
        List<Long> qIds = new ArrayList<>();
        verifyJson.get("securityQuestions").forEach(q -> qIds.add(q.get("id").asLong()));
        Long selectedQId = qIds.get(2);
        Long secondQId = qIds.get(6);

        DeviceKeyBundle phoneOne = generateDeviceKeyPair();
        String regSig = signChallenge(phoneOne.privateKey(), regChallenge);

        // Reject > 1 security question selection
        mockMvc.perform(post("/api/registration/complete")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "token", regToken,
                                "password", "SecurePass@2026!",
                                "confirmPassword", "SecurePass@2026!",
                                "securityAnswers", List.of(
                                        Map.of("questionId", selectedQId, "answer", "Blue"),
                                        Map.of("questionId", secondQId, "answer", "Extra")
                                ),
                                "device", buildDeviceRegPayload(phoneOne, "Pixel 9 Pro", "ANDROID_MOBILE", regChallenge, regSig)
                        ))))
                .andExpect(status().isBadRequest());

        // Valid mobile registration completion
        Map<String, Object> completePayload = new LinkedHashMap<>();
        completePayload.put("token", regToken);
        completePayload.put("password", "SecurePass@2026!");
        completePayload.put("confirmPassword", "SecurePass@2026!");
        completePayload.put("securityAnswers", List.of(Map.of("questionId", selectedQId, "answer", "CobaltBlue")));
        completePayload.put("device", buildDeviceRegPayload(phoneOne, "Pixel 9 Pro", "ANDROID_MOBILE", regChallenge, regSig));

        mockMvc.perform(post("/api/registration/complete")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(completePayload)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.accountStatus").value("pending"));

        // Reusing one-time registration token fails & duplicate QR generation returns 409
        mockMvc.perform(get("/api/registration/verify-token").param("token", regToken))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/registration/generate-qr")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "employeeId", empId,
                                "name", "Alice Onboarding",
                                "email", email,
                                "designation", "Software Engineer",
                                "role", "intern"
                        ))))
                .andExpect(status().isConflict());

        // Unapproved account cannot generate login QR
        mockMvc.perform(post("/api/auth/generate-login-qr")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("identifier", empId))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("PENDING_APPROVAL"));

        // 5. Admin inspects pending QR onboarding queue & approves
        MvcResult pendingRes = mockMvc.perform(get("/api/qr-admin/requests/pending")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode pendingArr = objectMapper.readTree(pendingRes.getResponse().getContentAsString());
        Long requestId = null;
        String empUserId = null;
        for (JsonNode item : pendingArr) {
            if (empId.equals(item.get("employeeId").asText())) {
                requestId = item.get("requestId").asLong();
                empUserId = item.get("userId").asText();
                break;
            }
        }
        assertThat(requestId).isNotNull();
        assertThat(empUserId).isNotBlank();

        mockMvc.perform(get("/api/qr-admin/requests/" + requestId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.securityQuestionCount").value(1))
                .andExpect(jsonPath("$.device.deviceName").value("Pixel 9 Pro"));

        mockMvc.perform(put("/api/qr-admin/requests/" + requestId + "/approve")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        // Device-bound account cannot bypass QR via desktop password-only /api/auth/login
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "identifier", email,
                                "password", "SecurePass@2026!"
                        ))))
                .andExpect(status().isBadRequest());

        // 6. Approved user generates login QR, verifies phone, logs in via Password & claims on desktop
        MvcResult qr1Res = mockMvc.perform(post("/api/auth/generate-login-qr")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("identifier", empId))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.expiresInSeconds").value(60))
                .andReturn();

        JsonNode qr1Json = objectMapper.readTree(qr1Res.getResponse().getContentAsString());
        String challenge1 = extractParam(qr1Json.get("loginUrl").asText(), "challenge");
        String sessionId1 = qr1Json.get("sessionId").asText();

        mockMvc.perform(post("/api/auth/login-challenge/claim")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("sessionId", sessionId1))))
                .andExpect(status().isBadRequest());

        MvcResult init1Res = mockMvc.perform(get("/api/auth/login-challenge/init").param("challenge", challenge1))
                .andExpect(status().isOk())
                .andReturn();
        String webauthnChallenge1 = objectMapper.readTree(init1Res.getResponse().getContentAsString())
                .get("webauthnChallenge").asText();

        String loginSig1 = signChallenge(phoneOne.privateKey(), webauthnChallenge1);
        MvcResult verifyDev1 = mockMvc.perform(post("/api/auth/verify-device")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "challenge", challenge1,
                                "authType", "ECDSA_P256",
                                "credentialId", phoneOne.credentialId(),
                                "signature", loginSig1
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deviceVerified").value(true))
                .andReturn();
        String proof1 = objectMapper.readTree(verifyDev1.getResponse().getContentAsString())
                .get("deviceVerificationToken").asText();

        mockMvc.perform(post("/api/auth/password-login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "challenge", challenge1,
                                "deviceVerificationToken", proof1,
                                "password", "SecurePass@2026!"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andExpect(jsonPath("$.user.deviceBound").value(true));

        MvcResult claimRes = mockMvc.perform(post("/api/auth/login-challenge/claim")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("sessionId", sessionId1))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andExpect(jsonPath("$.user.employeeId").value(empId))
                .andReturn();

        JsonNode claimJson = objectMapper.readTree(claimRes.getResponse().getContentAsString());
        String empAccessToken = claimJson.get("accessToken").asText();
        String empRefreshToken = claimJson.get("refreshToken").asText();

        // Double claim rejected
        mockMvc.perform(post("/api/auth/login-challenge/claim")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("sessionId", sessionId1))))
                .andExpect(status().isBadRequest());

        // 7. Refresh token rotation & Security Question Login flow
        mockMvc.perform(post("/api/auth/refresh-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("refreshToken", empRefreshToken))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty());

        MvcResult qr2Res = mockMvc.perform(post("/api/auth/generate-login-qr")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("identifier", email))))
                .andExpect(status().isOk())
                .andReturn();
        String challenge2 = extractParam(
                objectMapper.readTree(qr2Res.getResponse().getContentAsString()).get("loginUrl").asText(),
                "challenge");
        String webauthnChallenge2 = objectMapper.readTree(
                mockMvc.perform(get("/api/auth/login-challenge/init").param("challenge", challenge2))
                        .andReturn().getResponse().getContentAsString())
                .get("webauthnChallenge").asText();

        String proof2 = objectMapper.readTree(
                mockMvc.perform(post("/api/auth/verify-device")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(Map.of(
                                        "challenge", challenge2,
                                        "authType", "ECDSA_P256",
                                        "credentialId", phoneOne.credentialId(),
                                        "signature", signChallenge(phoneOne.privateKey(), webauthnChallenge2)
                                ))))
                        .andExpect(status().isOk())
                        .andReturn().getResponse().getContentAsString())
                .get("deviceVerificationToken").asText();

        mockMvc.perform(post("/api/auth/security-question-login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "challenge", challenge2,
                                "deviceVerificationToken", proof2,
                                "answers", List.of(Map.of("questionId", selectedQId, "answer", "cobaltblue"))
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty());

        // 8. Unauthorized mobile device rejection + admin approval flow
        DeviceKeyBundle phoneTwo = generateDeviceKeyPair();
        MvcResult qr3Res = mockMvc.perform(post("/api/auth/generate-login-qr")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("identifier", empId))))
                .andExpect(status().isOk())
                .andReturn();
        String challenge3 = extractParam(
                objectMapper.readTree(qr3Res.getResponse().getContentAsString()).get("loginUrl").asText(),
                "challenge");
        String webauthnChallenge3 = objectMapper.readTree(
                mockMvc.perform(get("/api/auth/login-challenge/init").param("challenge", challenge3))
                        .andReturn().getResponse().getContentAsString())
                .get("webauthnChallenge").asText();

        mockMvc.perform(post("/api/auth/verify-device")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "challenge", challenge3,
                                "authType", "ECDSA_P256",
                                "credentialId", phoneTwo.credentialId(),
                                "signature", signChallenge(phoneTwo.privateKey(), webauthnChallenge3)
                        ))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED_DEVICE"));

        MvcResult unauthReqRes = mockMvc.perform(post("/api/auth/unauthorized-device-request")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "challenge", challenge3,
                                "password", "SecurePass@2026!",
                                "reason", "Got a replacement work handset",
                                "device", buildDeviceRegPayload(
                                        phoneTwo,
                                        "Galaxy S25",
                                        "ANDROID_MOBILE",
                                        webauthnChallenge3,
                                        signChallenge(phoneTwo.privateKey(), webauthnChallenge3))
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn();

        Long devLoginReqId = objectMapper.readTree(unauthReqRes.getResponse().getContentAsString())
                .get("requestId").asLong();

        mockMvc.perform(put("/api/qr-admin/device-login-requests/" + devLoginReqId + "/approve")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("notes", "Verified with IT"))))
                .andExpect(status().isOk());

        // Old session token from Phone One must now be revoked after device swap
        mockMvc.perform(get("/api/employee/device")
                        .header("Authorization", "Bearer " + empAccessToken))
                .andExpect(status().isForbidden());

        // Phone Two can now verify device against challenge3 and complete password login
        MvcResult verifyDev3 = mockMvc.perform(post("/api/auth/verify-device")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "challenge", challenge3,
                                "authType", "ECDSA_P256",
                                "credentialId", phoneTwo.credentialId(),
                                "signature", signChallenge(phoneTwo.privateKey(), webauthnChallenge3)
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deviceVerified").value(true))
                .andReturn();
        String proof3 = objectMapper.readTree(verifyDev3.getResponse().getContentAsString())
                .get("deviceVerificationToken").asText();

        MvcResult phoneTwoLoginRes = mockMvc.perform(post("/api/auth/password-login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "challenge", challenge3,
                                "deviceVerificationToken", proof3,
                                "password", "SecurePass@2026!"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andReturn();
        String empAccessToken2 = objectMapper.readTree(phoneTwoLoginRes.getResponse().getContentAsString())
                .get("accessToken").asText();

        // 9. Employee self-service Device Reset Request -> Admin approval -> Mobile Device Rebind
        MvcResult resetReqRes = mockMvc.perform(post("/api/employee/device-reset-request")
                        .header("Authorization", "Bearer " + empAccessToken2)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "currentPassword", "SecurePass@2026!",
                                "reason", "Upgrading to iPhone 16"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.requestStatus").value("PENDING"))
                .andReturn();
        Long resetId = objectMapper.readTree(resetReqRes.getResponse().getContentAsString())
                .get("id").asLong();

        MvcResult approveResetRes = mockMvc.perform(put("/api/qr-admin/device-resets/" + resetId + "/approve")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("notes", "Approved upgrade"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rebindUrl").isNotEmpty())
                .andExpect(jsonPath("$.rebindQrImage").value(startsWith("data:image/png;base64,")))
                .andReturn();

        String rebindToken = extractParam(
                objectMapper.readTree(approveResetRes.getResponse().getContentAsString()).get("rebindUrl").asText(),
                "token");

        MvcResult rebindVerifyRes = mockMvc.perform(get("/api/registration/device-rebind/verify-token")
                        .param("token", rebindToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstTimeBind").value(false))
                .andReturn();
        String rebindChallenge = objectMapper.readTree(rebindVerifyRes.getResponse().getContentAsString())
                .get("webauthnOptions").get("challenge").asText();

        DeviceKeyBundle phoneThree = generateDeviceKeyPair();
        mockMvc.perform(post("/api/registration/device-rebind/complete")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "token", rebindToken,
                                "password", "SecurePass@2026!",
                                "securityAnswers", List.of(Map.of("questionId", selectedQId, "answer", "CobaltBlue")),
                                "device", buildDeviceRegPayload(
                                        phoneThree,
                                        "iPhone 16 Pro",
                                        "IOS_MOBILE",
                                        rebindChallenge,
                                        signChallenge(phoneThree.privateKey(), rebindChallenge))
                        ))))
                .andExpect(status().isOk());

        assertThat(userRepository.findById(empUserId)).isPresent();
    }

    private static Map<String, Object> buildDeviceRegPayload(
            DeviceKeyBundle bundle,
            String deviceName,
            String deviceType,
            String challenge,
            String signature) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("authType", "ECDSA_P256");
        payload.put("credentialId", bundle.credentialId());
        payload.put("deviceName", deviceName);
        payload.put("deviceType", deviceType);
        payload.put("publicKeySpki", bundle.publicKeySpkiBase64());
        payload.put("registrationSignature", signature);
        payload.put("challenge", challenge);
        return payload;
    }

    private static String extractParam(String url, String key) {
        String query = URI.create(url).getQuery();
        assertThat(query).isNotBlank();
        for (String pair : query.split("&")) {
            String[] kv = pair.split("=", 2);
            if (kv.length == 2 && key.equals(kv[0])) {
                return kv[1];
            }
        }
        throw new AssertionError("Missing query param '" + key + "' in URL: " + url);
    }

    private static DeviceKeyBundle generateDeviceKeyPair() throws Exception {
        KeyPairGenerator kpg = KeyPairGenerator.getInstance("EC");
        kpg.initialize(new ECGenParameterSpec("secp256r1"));
        KeyPair kp = kpg.generateKeyPair();
        byte[] spkiBytes = kp.getPublic().getEncoded();
        String spki = Base64.getEncoder().encodeToString(spkiBytes);
        String credId = "cred-" + java.util.UUID.randomUUID();
        return new DeviceKeyBundle(credId, kp.getPrivate(), spki);
    }

    private static String signChallenge(PrivateKey privateKey, String challenge) throws Exception {
        Signature signer = Signature.getInstance("SHA256withECDSA");
        signer.initSign(privateKey);
        signer.update(challenge.getBytes(StandardCharsets.UTF_8));
        return Base64.getEncoder().encodeToString(signer.sign());
    }

    private record DeviceKeyBundle(String credentialId, PrivateKey privateKey, String publicKeySpkiBase64) {}
}
