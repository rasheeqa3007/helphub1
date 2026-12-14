package com.helphub.repository;

import com.helphub.entity.HelpRequest;
import com.helphub.entity.RequestStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface HelpRequestRepository extends JpaRepository<HelpRequest, Long> {
    @EntityGraph(attributePaths = "requester")
    @Query("select r from HelpRequest r where r.requester.id = :userId order by r.createdAt desc")
    List<HelpRequest> findMine(@Param("userId") Long userId);

    @EntityGraph(attributePaths = "requester")
    @Query("select r from HelpRequest r where " +
            "(:search is null or lower(r.title) like lower(concat('%', :search, '%')) or lower(r.description) like lower(concat('%', :search, '%'))) " +
            "and (:category is null or r.category = :category) and (:priority is null or r.priority = :priority) " +
            "and (:location is null or lower(r.location) like lower(concat('%', :location, '%'))) " +
            "and (:includeAll = true or r.status = :approved or r.status = :assigned or r.status = :inProgress)")
    Page<HelpRequest> search(@Param("search") String search, @Param("category") String category,
                             @Param("priority") String priority, @Param("location") String location,
                             @Param("includeAll") boolean includeAll, @Param("approved") RequestStatus approved,
                             @Param("assigned") RequestStatus assigned, @Param("inProgress") RequestStatus inProgress,
                             Pageable pageable);

    @EntityGraph(attributePaths = "requester")
    @Query("select r from HelpRequest r where r.status = :status order by r.createdAt desc")
    List<HelpRequest> findAvailable(@Param("status") RequestStatus status, Pageable pageable);

    @EntityGraph(attributePaths = "requester")
    @Query("select r from HelpRequest r order by r.createdAt desc")
    List<HelpRequest> findRecent(Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from HelpRequest r where r.id = :id")
    Optional<HelpRequest> findByIdForUpdate(@Param("id") Long id);

    long countByStatus(RequestStatus status);
    long countByStatusAndCompletedAtBeforeAndCompletedAtAfter(RequestStatus status, java.time.OffsetDateTime before,
                                                              java.time.OffsetDateTime after);
    List<HelpRequest> findAllByOrderByCreatedAtDesc();
}
