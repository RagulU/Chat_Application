package com.novahomo.chat.dto.request;

import com.novahomo.chat.model.GroupType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateGroupRequest {

    @NotBlank(message = "Group name is required")
    private String name;

    private String description;

    @NotNull(message = "Group type is required (public or private)")
    private GroupType type; // 'public' | 'private'

    private String topic;

    private List<String> memberIds;

    private List<String> adminIds;
}
