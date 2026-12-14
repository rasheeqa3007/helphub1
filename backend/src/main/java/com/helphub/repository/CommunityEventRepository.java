package com.helphub.repository;

import com.helphub.entity.CommunityEvent;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

public interface CommunityEventRepository extends JpaRepository<CommunityEvent, Long> {
    @Query("select e from CommunityEvent e where (:upcoming = false or e.startsAt >= :now) order by e.startsAt asc")
    List<CommunityEvent> findEvents(@Param("upcoming") boolean upcoming, @Param("now") OffsetDateTime now, Pageable pageable);
    long countByStartsAtAfter(OffsetDateTime now);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from CommunityEvent e where e.id = :id")
    Optional<CommunityEvent> findByIdForUpdate(@Param("id") Long id);
}
