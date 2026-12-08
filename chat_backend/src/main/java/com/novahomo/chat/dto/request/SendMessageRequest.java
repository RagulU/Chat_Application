package com.novahomo.chat.dto.request;

import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SendMessageRequest {

    private String content;

    private List<AttachmentDto> attachments;

    private String replyToId;
}
