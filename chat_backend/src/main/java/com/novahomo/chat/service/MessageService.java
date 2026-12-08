package com.novahomo.chat.service;

import com.novahomo.chat.dto.request.AttachmentDto;
import com.novahomo.chat.dto.request.SendMessageRequest;
import com.novahomo.chat.dto.response.MessageResponse;
import com.novahomo.chat.model.*;
import com.novahomo.chat.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class MessageService {

    private final MessageRepository messageRepository;
    private final MessageReactionRepository reactionRepository;
    private final MessageAttachmentRepository attachmentRepository;
    private final GroupRepository groupRepository;
    private final GroupMemberRepository groupMemberRepository;
    private final SimpMessagingTemplate messagingTemplate;

    private boolean isAdminOrTL(User user) {
        return user != null && (user.getRole() == UserRole.ADMIN || user.getRole() == UserRole.TL);
    }

    @Transactional(readOnly = true)
    public List<MessageResponse> getMessagesByGroupId(String groupId, User currentUser) {
        Group group = groupRepository.findById(groupId)
                .orElseThrow(() -> new IllegalArgumentException("Group not found: " + groupId));

        if (currentUser != null && !isAdminOrTL(currentUser)
                && group.getType() != GroupType.PUBLIC
                && !Boolean.TRUE.equals(group.getIsAdminHelpdesk())) {
            boolean isMember = groupMemberRepository.existsByGroupIdAndUserId(groupId, currentUser.getId());
            if (!isMember) {
                return List.of();
            }
        }

        return messageRepository.findByGroupIdOrderByCreatedAtAsc(groupId).stream()
                .map(MessageResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional
    public int markGroupMessagesAsRead(String groupId, User reader) {
        if (reader == null) return 0;
        Group group = groupRepository.findById(groupId).orElse(null);
        if (group == null) return 0;

        if (!isAdminOrTL(reader)
                && group.getType() != GroupType.PUBLIC
                && !Boolean.TRUE.equals(group.getIsAdminHelpdesk())) {
            if (!groupMemberRepository.existsByGroupIdAndUserId(groupId, reader.getId())) {
                return 0;
            }
        }

        List<Message> groupMessages = messageRepository.findByGroupIdOrderByCreatedAtAsc(groupId);
        int updatedCount = 0;
        for (Message msg : groupMessages) {
            if (Boolean.TRUE.equals(msg.getIsSystem())) continue;
            if (msg.getSender() != null && msg.getSender().getId().equals(reader.getId())) continue;
            if (msg.getReadBy() == null || !msg.getReadBy().contains(reader.getId())) {
                msg.getReadBy().add(reader.getId());
                messageRepository.save(msg);
                updatedCount++;
            }
        }

        if (updatedCount > 0) {
            messagingTemplate.convertAndSend("/topic/group." + groupId + ".read", reader.getId());
        }
        return updatedCount;
    }

    @Transactional
    public MessageResponse sendMessage(String groupId, SendMessageRequest request, User sender) {
        Group group = groupRepository.findById(groupId)
                .orElseThrow(() -> new IllegalArgumentException("Group not found: " + groupId));

        // Check if user is permitted in this group
        if (!isAdminOrTL(sender) && group.getType() != GroupType.PUBLIC) {
            boolean isMember = groupMemberRepository.existsByGroupIdAndUserId(groupId, sender.getId());
            if (!isMember) {
                throw new SecurityException("You are not a member of this private channel.");
            }
        }

        Message replyTo = null;
        if (request.getReplyToId() != null && !request.getReplyToId().isBlank()) {
            replyTo = messageRepository.findById(request.getReplyToId()).orElse(null);
        }

        Message message = Message.builder()
                .group(group)
                .sender(sender)
                .content(request.getContent() != null ? request.getContent().trim() : "")
                .replyTo(replyTo)
                .build();

        Message savedMessage = messageRepository.save(message);

        // Process attachments (up to 1GB files supported)
        if (request.getAttachments() != null && !request.getAttachments().isEmpty()) {
            for (AttachmentDto dto : request.getAttachments()) {
                MessageAttachment attachment = MessageAttachment.builder()
                        .message(savedMessage)
                        .name(dto.getName())
                        .size(dto.getSize())
                        .sizeInBytes(dto.getSizeInBytes())
                        .type(dto.getType() != null ? dto.getType() : "file")
                        .url(dto.getUrl())
                        .build();
                attachmentRepository.save(attachment);
                savedMessage.getAttachments().add(attachment);
            }
        }

        MessageResponse response = MessageResponse.fromEntity(savedMessage);

        // Broadcast to WebSocket destination
        messagingTemplate.convertAndSend("/topic/group." + groupId, response);
        return response;
    }

    @Transactional
    public MessageResponse toggleReaction(String messageId, String emoji, User user) {
        Message message = messageRepository.findById(messageId)
                .orElseThrow(() -> new IllegalArgumentException("Message not found: " + messageId));

        Optional<MessageReaction> existing = reactionRepository.findByMessageIdAndUserIdAndEmoji(messageId, user.getId(), emoji);

        if (existing.isPresent()) {
            reactionRepository.delete(existing.get());
            message.getReactions().remove(existing.get());
        } else {
            MessageReaction reaction = MessageReaction.builder()
                    .message(message)
                    .user(user)
                    .emoji(emoji)
                    .build();
            reactionRepository.save(reaction);
            message.getReactions().add(reaction);
        }

        Message updated = messageRepository.findById(messageId).orElse(message);
        MessageResponse response = MessageResponse.fromEntity(updated);

        messagingTemplate.convertAndSend("/topic/group." + message.getGroup().getId(), response);
        return response;
    }

    @Transactional
    public MessageResponse togglePinMessage(String messageId, User user) {
        Message message = messageRepository.findById(messageId)
                .orElseThrow(() -> new IllegalArgumentException("Message not found: " + messageId));

        message.setIsPinned(!Boolean.TRUE.equals(message.getIsPinned()));
        Message saved = messageRepository.save(message);

        MessageResponse response = MessageResponse.fromEntity(saved);
        messagingTemplate.convertAndSend("/topic/group." + message.getGroup().getId(), response);
        return response;
    }

    @Transactional
    public void deleteMessage(String messageId, User user) {
        Message message = messageRepository.findById(messageId)
                .orElseThrow(() -> new IllegalArgumentException("Message not found: " + messageId));

        // Only Admin, TL, or the sender can delete the message
        if (!isAdminOrTL(user) && !message.getSender().getId().equals(user.getId())) {
            throw new SecurityException("Unauthorized to delete this message.");
        }

        String groupId = message.getGroup().getId();
        messageRepository.delete(message);

        messagingTemplate.convertAndSend("/topic/group." + groupId + ".delete", messageId);
    }
}
