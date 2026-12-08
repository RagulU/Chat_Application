package com.novahomo.chat.repository;

import com.novahomo.chat.model.User;
import com.novahomo.chat.model.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, String> {

    Optional<User> findByUsernameIgnoreCase(String username);

    Optional<User> findByEmailIgnoreCase(String email);

    Optional<User> findByEmployeeIdIgnoreCase(String employeeId);

    @Query("SELECT u FROM User u WHERE LOWER(u.username) = LOWER(:identifier) OR LOWER(u.email) = LOWER(:identifier) OR LOWER(u.employeeId) = LOWER(:identifier)")
    Optional<User> findByUsernameOrEmail(@Param("identifier") String identifier);

    @Query("SELECT u FROM User u WHERE u.registrationCompleted = true AND (LOWER(u.username) = LOWER(:identifier) OR LOWER(u.email) = LOWER(:identifier) OR LOWER(u.employeeId) = LOWER(:identifier))")
    Optional<User> findCompletedByIdentifier(@Param("identifier") String identifier);

    boolean existsByUsernameIgnoreCase(String username);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmployeeIdIgnoreCase(String employeeId);

    List<User> findByRole(UserRole role);

    List<User> findAllByOrderByCreatedAtAsc();
}
