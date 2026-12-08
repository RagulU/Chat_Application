package com.novahomo.chat.dto.request;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AccessRequestDto {

    private String groupId; // Optional; if null, request is to join Organization
    private String note;
}
