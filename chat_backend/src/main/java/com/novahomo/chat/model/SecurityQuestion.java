package com.novahomo.chat.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Entity
@Table(name = "security_questions", indexes = {
        @Index(name = "idx_sec_q_active", columnList = "active")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SecurityQuestion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Column(name = "question_text", nullable = false, unique = true, length = 255)
    private String questionText;

    @Column(name = "active", nullable = false)
    @Builder.Default
    private boolean active = true;
}
