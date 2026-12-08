package com.novahomo.chat.repository;

import com.novahomo.chat.model.SecurityQuestion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SecurityQuestionRepository extends JpaRepository<SecurityQuestion, Long> {
    List<SecurityQuestion> findByActiveTrueOrderByIdAsc();
}
