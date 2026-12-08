package com.novahomo.chat.repository;

import com.novahomo.chat.model.LoginRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface LoginRecordRepository extends JpaRepository<LoginRecord, String> {

    List<LoginRecord> findByUserIdOrderByDateDesc(String userId);

    List<LoginRecord> findByDateOrderByLoginTimeAsc(LocalDate date);

    List<LoginRecord> findAllByOrderByCreatedAtDesc();
}
