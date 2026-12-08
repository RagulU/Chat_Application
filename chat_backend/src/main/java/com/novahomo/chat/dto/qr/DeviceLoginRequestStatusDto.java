package com.novahomo.chat.dto.qr;

import com.novahomo.chat.model.QrRequestStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeviceLoginRequestStatusDto {
    private Long requestId;
    private QrRequestStatus status;
    private String reviewNotes;
}
