package com.novahomo.chat.repository;

import com.novahomo.chat.model.Group;
import com.novahomo.chat.model.GroupType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface GroupRepository extends JpaRepository<Group, String> {

    List<Group> findByType(GroupType type);

    Optional<Group> findByIsAdminHelpdeskTrue();

    @Query("SELECT g FROM Group g WHERE g.type = 'PUBLIC' AND (g.isArchived IS NULL OR g.isArchived = false)")
    List<Group> findPublicGroups();

    @Query("SELECT g FROM Group g JOIN g.members m WHERE m.user.id = :userId AND (g.isArchived IS NULL OR g.isArchived = false)")
    List<Group> findGroupsByUserId(@Param("userId") String userId);

    @Query("SELECT g FROM Group g WHERE g.type = 'DIRECT' AND " +
           "((g.directUser1.id = :user1Id AND g.directUser2.id = :user2Id) OR " +
           "(g.directUser1.id = :user2Id AND g.directUser2.id = :user1Id))")
    Optional<Group> findDirectGroupBetweenUsers(@Param("user1Id") String user1Id, @Param("user2Id") String user2Id);
}
