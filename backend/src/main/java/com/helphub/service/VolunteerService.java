package com.helphub.service;

import com.helphub.dto.ApiDtos.HelpRequestResponse;
import com.helphub.dto.ApiDtos.VolunteerStats;
import com.helphub.entity.*;
import com.helphub.exception.ApiException;
import com.helphub.repository.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.OffsetDateTime;
import java.util.List;

@Service
public class VolunteerService {
    private final HelpRequestRepository requests;
    private final AssignmentRepository assignments;
    private final NotificationService notifications;
    private final JdbcTemplate jdbc;

    public VolunteerService(HelpRequestRepository requests, AssignmentRepository assignments,
                            NotificationService notifications, JdbcTemplate jdbc) {
        this.requests = requests;
        this.assignments = assignments;
        this.notifications = notifications;
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public List<HelpRequestResponse> available(int size) {
        return requests.findAvailable(RequestStatus.APPROVED, org.springframework.data.domain.PageRequest.of(0, size))
                .stream().map(r -> map(r, false, null)).toList();
    }

    @Transactional
    public HelpRequestResponse accept(Long requestId, User volunteer) {
        HelpRequest request = requests.findByIdForUpdate(requestId)
                .orElseThrow(() -> ApiException.notFound("Help request not found."));
        if (request.getStatus() != RequestStatus.APPROVED) {
            throw ApiException.conflict("This request is no longer available to accept.");
        }
        VolunteerAssignment assignment = assignments.save(new VolunteerAssignment(request, volunteer));
        request.setStatus(RequestStatus.ASSIGNED);
        requests.save(request);
        notifications.notifyUser(request.getRequester().getId(),
                volunteer.getFullName() + " has offered to help with \"" + request.getTitle() + "\".");
        jdbc.update("INSERT INTO activity_logs(actor_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)",
                volunteer.getId(), "VOLUNTEER_ACCEPTED_REQUEST", "HELP_REQUEST", requestId);
        return map(request, true, assignment == null ? null : assignment.getId());
    }

    @Transactional(readOnly = true)
    public List<HelpRequestResponse> tasks(User volunteer) {
        return assignments.findTasks(volunteer.getId()).stream().map(a -> map(a.getRequest(), true, a.getId())).toList();
    }

    @Transactional(readOnly = true)
    public VolunteerStats stats(User volunteer) {
        long active = assignments.countByVolunteerIdAndStatus(volunteer.getId(), "ASSIGNED")
                + assignments.countByVolunteerIdAndStatus(volunteer.getId(), "IN_PROGRESS");
        return new VolunteerStats(assignments.countByVolunteerId(volunteer.getId()), active,
                assignments.countByVolunteerIdAndStatus(volunteer.getId(), "COMPLETED"),
                requests.countByStatus(RequestStatus.APPROVED));
    }

    @Transactional
    public HelpRequestResponse complete(Long assignmentId, User volunteer) {
        VolunteerAssignment assignment = assignments.findById(assignmentId)
                .orElseThrow(() -> ApiException.notFound("Volunteer task not found."));
        if (!assignment.getVolunteer().getId().equals(volunteer.getId())) {
            throw ApiException.forbidden("You can only complete your own volunteer tasks.");
        }
        if (assignment.getStatus().equals("COMPLETED")) throw ApiException.conflict("This task is already complete.");
        assignment.setStatus("COMPLETED");
        assignment.setCompletedAt(OffsetDateTime.now());
        HelpRequest request = requests.findByIdForUpdate(assignment.getRequest().getId())
                .orElseThrow(() -> ApiException.notFound("Help request not found."));
        request.setStatus(RequestStatus.COMPLETED);
        request.setCompletedAt(OffsetDateTime.now());
        assignments.save(assignment);
        requests.save(request);
        notifications.notifyUser(request.getRequester().getId(),
                "Your request \"" + request.getTitle() + "\" has been marked complete. Thank you for being part of HelpHub.");
        jdbc.update("INSERT INTO activity_logs(actor_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)",
                volunteer.getId(), "VOLUNTEER_COMPLETED_REQUEST", "HELP_REQUEST", request.getId());
        return map(request, true, assignment.getId());
    }

    private HelpRequestResponse map(HelpRequest request, boolean revealContact, Long assignmentId) {
        return new HelpRequestResponse(request.getId(), request.getTitle(), request.getDescription(), request.getCategory(),
                request.getPriority(), request.getLocation(), revealContact ? request.getContactDetails() : null,
                request.getRequiredDate(), request.getStatus(), request.getCreatedAt(),
                revealContact ? com.helphub.dto.ApiDtos.UserResponse.from(request.getRequester()) : null, null, assignmentId);
    }
}
