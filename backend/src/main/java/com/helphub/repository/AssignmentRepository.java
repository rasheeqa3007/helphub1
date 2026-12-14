package com.helphub.repository;

import com.helphub.entity.VolunteerAssignment;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface AssignmentRepository extends JpaRepository<VolunteerAssignment, Long> {
    long countByVolunteerId(Long volunteerId);
    long countByVolunteerIdAndStatus(Long volunteerId, String status);
    @EntityGraph(attributePaths = {"request", "request.requester", "volunteer"})
    @Query("select a from VolunteerAssignment a where a.volunteer.id = :userId order by a.id desc")
    List<VolunteerAssignment> findTasks(@Param("userId") Long userId);

    @EntityGraph(attributePaths = {"request", "request.requester", "volunteer"})
    @Query("select a from VolunteerAssignment a where a.request.id = :requestId and a.status in ('ASSIGNED', 'IN_PROGRESS')")
    Optional<VolunteerAssignment> findActiveForRequest(@Param("requestId") Long requestId);
}
