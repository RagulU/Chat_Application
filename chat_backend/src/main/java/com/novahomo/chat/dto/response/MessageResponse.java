package com.novahomo.chat.dto.response;

import com.novahomo.chat.dto.request.AttachmentDto;
import com.novahomo.chat.model.Message;
import com.novahomo.chat.model.MessageAttachment;
import com.novahomo.chat.model.MessageReaction;
import lombok.*;

import java.time.format.DateTimeFormatter;
import java.util.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MessageResponse {

    private String id;
    private String groupId;
    private String senderId;
    private String content;
    private String createdAt;
    private Map<String, List<String>> reactions;
    private List<AttachmentDto> attachments;
    private Boolean isPinned;
    private Boolean isSystem;
    private String replyToId;
    private List<String> readBy;

    private static final DateTimeFormatter ISO_FORMATTER = DateTimeFormatter.ISO_LOCAL_DATE_TIME;

    public static MessageResponse fromEntity(Message message) {
        if (message == null) return null;

        Map<String, List<String>> reactionMap = new HashMap<>();
        if (message.getReactions() != null) {
            for (MessageReaction reaction : message.getReactions()) {
                String emoji = reaction.getEmoji();
                String userId = reaction.getUser() != null ? reaction.getUser().getId() : null;
                if (userId != null) {
                    reactionMap.computeIfAbsent(emoji, k -> new ArrayList<>()).add(userId);
                }
            }
        }

        List<AttachmentDto> attachmentDtos = new ArrayList<>();
        if (message.getAttachments() != null) {
            for (MessageAttachment attachment : message.getAttachments()) {
                attachmentDtos.add(AttachmentDto.builder()
                        .name(attachment.getName())
                        .size(attachment.getSize())
                        .sizeInBytes(attachment.getSizeInBytes())
                        .type(attachment.getType())
                        .url(attachment.getUrl())
                        .build());
            }
        }

        return MessageResponse.builder()
                .id(message.getId())
                .groupId(message.getGroup() != null ? message.getGroup().getId() : null)
                .senderId(message.getSender() != null ? message.getSender().getId() : null)
                .content(message.getContent())
                .createdAt(message.getCreatedAt() != null ? message.getCreatedAt().format(ISO_FORMATTER) : null)
                .reactions(reactionMap)
                .attachments(attachmentDtos)
                .isPinned(message.getIsPinned())
                .isSystem(message.getIsSystem())
                .replyToId(message.getReplyTo() != null ? message.getReplyTo().getId() : null)
                .readBy(message.getReadBy() != null ? new ArrayList<>(message.getReadBy()) : new ArrayList<>())
                .build();
    }
}
