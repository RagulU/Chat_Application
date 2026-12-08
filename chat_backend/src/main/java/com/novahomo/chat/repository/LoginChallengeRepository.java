package com.novahomo.chat.repository;

import com.novahomo.chat.model.LoginChallenge;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface LoginChallengeRepository extends JpaRepository<LoginChallenge, Long> {
    Optional<LoginChallenge> findByChallengeHash(String challengeHash);
    Optional<LoginChallenge> findBySessionBindingHash(String sessionBindingHash);

    @Modifying
    @Query("UPDATE LoginChallenge c SET c.used = true WHERE c.user.id = :userId AND c.used = false")
    int invalidateUnusedByUserId(@Param("userId") String userId);

    void deleteByUserId(String userId);
}
