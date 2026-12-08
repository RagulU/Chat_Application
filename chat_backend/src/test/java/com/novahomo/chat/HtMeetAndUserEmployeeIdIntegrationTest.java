package com.novahomo.chat;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class HtMeetAndUserEmployeeIdIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void adminCreateUserWithEmployeeIdAndFullHtMeetLifecycle() throws Exception {
        // 1. Seeded Admin login
        MvcResult adminLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "identifier", "admin",
                                "password", "admin123"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        String adminToken = objectMapper.readTree(adminLogin.getResponse().getContentAsString())
                .get("data").get("token").asText();

        // 2. Admin creates user with explicit Employee ID
        MvcResult createRes = mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "employeeId", "EMP3099",
                                "name", "Jordan Meet",
                                "username", "jordanmeet",
                                "email", "jordan.meet@novahomo.local",
                                "password", "MeetPass@123",
                                "department", "Engineering",
                                "role", "employee",
                                "title", "Staff Engineer"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.employeeId").value("EMP3099"))
                .andReturn();

        String jordanId = objectMapper.readTree(createRes.getResponse().getContentAsString())
                .get("data").get("id").asText();

        // Duplicate Employee ID rejected
        mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "employeeId", "emp3099",
                                "name", "Duplicate Emp",
                                "username", "dupemp99",
                                "email", "dup99@novahomo.local",
                                "role", "intern"
                        ))))
                .andExpect(status().isBadRequest());

        // Jordan logs in using Employee ID + password
        MvcResult jordanLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "identifier", "EMP3099",
                                "password", "MeetPass@123"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.user.employeeId").value("EMP3099"))
                .andReturn();
        String jordanToken = objectMapper.readTree(jordanLogin.getResponse().getContentAsString())
                .get("data").get("token").asText();

        // 3. Admin creates an HT Meet session linked to general-public
        MvcResult meetRes = mockMvc.perform(post("/api/meetings")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Engineering Architecture Sync",
                                "groupId", "group-general",
                                "micMuted", false,
                                "cameraOff", false
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.meetingCode").value(startsWith("ht-")))
                .andExpect(jsonPath("$.data.title").value("Engineering Architecture Sync"))
                .andExpect(jsonPath("$.data.activeParticipantCount").value(1))
                .andReturn();

        String meetCode = objectMapper.readTree(meetRes.getResponse().getContentAsString())
                .get("data").get("meetingCode").asText();

        // 4. Jordan lists active meetings and joins HT Meet
        mockMvc.perform(get("/api/meetings")
                        .header("Authorization", "Bearer " + jordanToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].meetingCode").value(meetCode));

        mockMvc.perform(post("/api/meetings/" + meetCode + "/join")
                        .header("Authorization", "Bearer " + jordanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "micMuted", true,
                                "cameraOff", false
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.activeParticipantCount").value(2));

        // 5. Participant toggles hand raise & screen share state
        mockMvc.perform(patch("/api/meetings/" + meetCode + "/state")
                        .header("Authorization", "Bearer " + jordanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "handRaised", true,
                                "screenSharing", true
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.participants[?(@.userId=='" + jordanId + "')].handRaised").value(true));

        // 6. In-meeting chat & WebRTC signal relay
        mockMvc.perform(post("/api/meetings/" + meetCode + "/chat")
                        .header("Authorization", "Bearer " + jordanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "content", "Hello everyone from HT Meet!"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content").value("Hello everyone from HT Meet!"));

        mockMvc.perform(post("/api/meetings/" + meetCode + "/signals")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "toUserId", jordanId,
                                "signalType", "OFFER",
                                "payload", "{\"type\":\"offer\",\"sdp\":\"v=0...\"}"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.signalType").value("OFFER"));

        MvcResult pollRes = mockMvc.perform(get("/api/meetings/" + meetCode + "/signals")
                        .param("sinceId", "0")
                        .header("Authorization", "Bearer " + jordanToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode signalsArr = objectMapper.readTree(pollRes.getResponse().getContentAsString()).get("data");
        assertThat(signalsArr.size()).isGreaterThanOrEqualTo(1);

        // 7. Host controls: Mute All, Lock Room, and End Meeting for all
        mockMvc.perform(post("/api/meetings/" + meetCode + "/mute-all")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.participants[?(@.userId=='" + jordanId + "')].micMuted").value(true));

        mockMvc.perform(patch("/api/meetings/" + meetCode + "/lock")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("locked", true))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.locked").value(true));

        mockMvc.perform(post("/api/meetings/" + meetCode + "/end")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ENDED"))
                .andExpect(jsonPath("$.data.activeParticipantCount").value(0));

        // 8. Only Admin and TL can create meetings; Employee is forbidden
        mockMvc.perform(post("/api/meetings")
                        .header("Authorization", "Bearer " + jordanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Unauthorized Employee Meet"
                        ))))
                .andExpect(status().isForbidden());

        // 9. Admin creates a Team Lead (TL) who schedules a future meeting and creates a reusable link
        mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "employeeId", "TL4001",
                                "name", "Taylor Lead",
                                "username", "taylorlead",
                                "email", "taylor.tl@novahomo.local",
                                "password", "LeadPass@123",
                                "department", "Engineering",
                                "role", "tl",
                                "title", "Tech Lead"
                        ))))
                .andExpect(status().isOk());

        MvcResult tlLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "identifier", "taylorlead",
                                "password", "LeadPass@123"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        String tlToken = objectMapper.readTree(tlLogin.getResponse().getContentAsString())
                .get("data").get("token").asText();

        String futureIso = Instant.now().plus(2, ChronoUnit.HOURS).toString();
        MvcResult schedRes = mockMvc.perform(post("/api/meetings")
                        .header("Authorization", "Bearer " + tlToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Tomorrow Sprint Planning",
                                "scheduledFor", futureIso,
                                "durationMinutes", 45
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("SCHEDULED"))
                .andExpect(jsonPath("$.data.durationMinutes").value(45))
                .andExpect(jsonPath("$.data.activeParticipantCount").value(0))
                .andReturn();
        String schedCode = objectMapper.readTree(schedRes.getResponse().getContentAsString())
                .get("data").get("meetingCode").asText();

        // Employee cannot join before TL starts it
        mockMvc.perform(post("/api/meetings/" + schedCode + "/join")
                        .header("Authorization", "Bearer " + jordanToken))
                .andExpect(status().isForbidden());

        // TL joins/starts scheduled meeting -> goes LIVE, and when TL leaves alone it permanently closes
        mockMvc.perform(post("/api/meetings/" + schedCode + "/join")
                        .header("Authorization", "Bearer " + tlToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("LIVE"))
                .andExpect(jsonPath("$.data.activeParticipantCount").value(1));

        mockMvc.perform(post("/api/meetings/" + schedCode + "/leave")
                        .header("Authorization", "Bearer " + tlToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ENDED"))
                .andExpect(jsonPath("$.data.activeParticipantCount").value(0));

        // 10. TL creates link-only room and permanently closes it directly from lobby
        MvcResult linkRes = mockMvc.perform(post("/api/meetings")
                        .header("Authorization", "Bearer " + tlToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Quick Invite Room",
                                "createLinkOnly", true
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("SCHEDULED"))
                .andReturn();
        String linkCode = objectMapper.readTree(linkRes.getResponse().getContentAsString())
                .get("data").get("meetingCode").asText();

        mockMvc.perform(post("/api/meetings/" + linkCode + "/end")
                        .header("Authorization", "Bearer " + tlToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ENDED"));

        // 11. Employee forbidden in Private chat & Chat with Admin, allowed in Public chat
        mockMvc.perform(post("/api/meetings")
                        .header("Authorization", "Bearer " + jordanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Private Channel Forbidden",
                                "groupId", "group-engineering"
                        ))))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/meetings")
                        .header("Authorization", "Bearer " + jordanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Helpdesk Forbidden",
                                "groupId", "group-admin-helpdesk"
                        ))))
                .andExpect(status().isForbidden());

        // TL CAN create in Private chat & Admin CAN create in Chat with Admin
        mockMvc.perform(post("/api/meetings")
                        .header("Authorization", "Bearer " + tlToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Private TL Sync",
                                "groupId", "group-engineering"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("LIVE"));

        // Employee CAN create in Public chat (#general-public), becoming Host
        MvcResult pubMeetRes = mockMvc.perform(post("/api/meetings")
                        .header("Authorization", "Bearer " + jordanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Public Open Townhall",
                                "groupId", "group-general"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("LIVE"))
                .andExpect(jsonPath("$.data.hostId").value(jordanId))
                .andReturn();
        String pubCode = objectMapper.readTree(pubMeetRes.getResponse().getContentAsString())
                .get("data").get("meetingCode").asText();

        // Another participant joins so 2 active users are in the public meeting
        mockMvc.perform(post("/api/meetings/" + pubCode + "/join")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.activeParticipantCount").value(2));

        // When Host (Jordan) leaves, the meeting MUST close even while another participant is connected
        mockMvc.perform(post("/api/meetings/" + pubCode + "/leave")
                        .header("Authorization", "Bearer " + jordanToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ENDED"))
                .andExpect(jsonPath("$.data.activeParticipantCount").value(0));

        // 12. Sending a chat message exposes lastMessageId & sender metadata on /api/groups and allows deletion
        MvcResult sentMsgRes = mockMvc.perform(post("/api/groups/group-general/messages")
                        .header("Authorization", "Bearer " + jordanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "content", "Live alert verification message"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        String sentMsgId = objectMapper.readTree(sentMsgRes.getResponse().getContentAsString())
                .get("data").get("id").asText();

        mockMvc.perform(get("/api/groups")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.id=='group-general')].lastMessageId").value(sentMsgId))
                .andExpect(jsonPath("$.data[?(@.id=='group-general')].lastMessageSenderId").value(jordanId))
                .andExpect(jsonPath("$.data[?(@.id=='group-general')].lastMessageSenderName").value("Jordan Meet"));

        mockMvc.perform(delete("/api/messages/" + sentMsgId)
                        .header("Authorization", "Bearer " + jordanToken))
                .andExpect(status().isOk());
    }
}
