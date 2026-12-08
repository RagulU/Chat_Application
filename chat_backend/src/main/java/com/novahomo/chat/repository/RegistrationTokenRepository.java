package com.novahomo.chat.repository;

import com.novahomo.chat.model.RegistrationToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface RegistrationTokenRepository extends JpaRepository<RegistrationToken, Long> {
    Optional<RegistrationToken> findByTokenHash(String tokenHash);

    @Modifying
    @Query("UPDATE RegistrationToken t SET t.used = true WHERE t.user.id = :userId AND t.used = false")
    int invalidateUnusedByUserId(@Param("userId") String userId);

    void deleteByUserId(String userId);
}
