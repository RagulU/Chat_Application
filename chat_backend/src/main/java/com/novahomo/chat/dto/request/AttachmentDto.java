package com.novahomo.chat.dto.request;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AttachmentDto {
    private String name;
    private String size;
    private Long sizeInBytes;
    private String type; // 'image' | 'file' | 'code' | 'video' | 'archive'
    private String url;
}
