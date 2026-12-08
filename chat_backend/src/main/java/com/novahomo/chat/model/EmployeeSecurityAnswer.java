package com.novahomo.chat.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Entity
@Table(name = "employee_security_answers", uniqueConstraints = {
        @UniqueConstraint(name = "uk_chat_emp_question", columnNames = {"user_id", "security_question_id"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EmployeeSecurityAnswer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "security_question_id", nullable = false)
    private SecurityQuestion securityQuestion;

    @NotBlank
    @Column(name = "answer_hash", nullable = false, length = 255)
    private String answerHash;

    @NotBlank
    @Column(name = "salt", nullable = false, length = 128)
    private String salt;
}
