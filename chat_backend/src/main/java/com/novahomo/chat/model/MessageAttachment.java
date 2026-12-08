package com.novahomo.chat.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "message_attachments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MessageAttachment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "message_id")
    private Message message;

    @Column(nullable = false, length = 255)
    private String name;

    @Column(length = 50)
    private String size;

    private Long sizeInBytes;

    @Column(nullable = false, length = 50)
    private String type; // 'image' | 'file' | 'code' | 'video' | 'archive'

    @Column(nullable = false, columnDefinition = "TEXT")
    private String url;

    @Column(columnDefinition = "TEXT")
    private String filePath;
}
