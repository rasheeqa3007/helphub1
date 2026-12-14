package com.helphub.service;

import com.helphub.dto.ApiDtos.*;
import com.helphub.entity.*;
import com.helphub.exception.ApiException;
import com.helphub.repository.*;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Page;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
public class HelpRequestService {
    private final HelpRequestRepository requests;
    private final AssignmentRepository assignments;
    private final JdbcTemplate jdbc;

    public HelpRequestService(HelpRequestRepository requests, AssignmentRepository assignments, JdbcTemplate jdbc) {
        this.requests = requests;
        this.assignments = assignments;
        this.jdbc = jdbc;
    }

    @Transactional
    public HelpRequestResponse create(HelpRequestCreate input, User requester) {
        if (requester.getRole() != Role.REQUESTER) throw ApiException.forbidden("Only requesters can post help requests.");
        validateCategory(input.category());
        HelpRequest request = requests.save(new HelpRequest(requester, input.title().trim(), input.description().trim(),
                input.category(), input.priority(), input.location().trim(), input.contactDetails().trim(), input.requiredDate()));
        log(requester.getId(), "REQUEST_CREATED", "HELP_REQUEST", request.getId());
        return toResponse(request, true);
    }

    @Transactional(readOnly = true)
    public Page<HelpRequestResponse> search(String search, String category, String priority, String location,
                                            boolean admin, int page, int size) {
        if (category != null && !category.isBlank()) validateCategory(category);
        var result = requests.search(blankToNull(search), blankToNull(category), blankToNull(priority),
                blankToNull(location), admin, RequestStatus.APPROVED, RequestStatus.ASSIGNED,
                RequestStatus.IN_PROGRESS, PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100)));
        return result.map(r -> toResponse(r, admin));
    }

    @Transactional(readOnly = true)
    public List<HelpRequestResponse> available(int size) {
        return requests.findAvailable(RequestStatus.APPROVED, PageRequest.of(0, size)).stream().map(r -> toResponse(r, false)).toList();
    }

    @Transactional(readOnly = true)
    public List<HelpRequestResponse> mine(User requester) {
        return requests.findMine(requester.getId()).stream().map(r -> toResponse(r, true)).toList();
    }

    @Transactional(readOnly = true)
    public List<HelpRequestResponse> all(int page, int size) {
        return requests.findRecent(PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100)))
                .stream().map(r -> toResponse(r, true)).toList();
    }

    @Transactional(readOnly = true)
    public HelpRequestResponse get(Long id, User viewer) {
        HelpRequest request = requests.findById(id).orElseThrow(() -> ApiException.notFound("Help request not found."));
        boolean assigned = assignments.findActiveForRequest(id)
                .map(a -> a.getVolunteer().getId().equals(viewer.getId())).orElse(false);
        boolean reveal = viewer.getRole() == Role.ADMIN || request.getRequester().getId().equals(viewer.getId()) || assigned;
        return toResponse(request, reveal);
    }

    @Transactional
    public HelpRequestResponse update(Long id, HelpRequestUpdate input, User actor) {
        HelpRequest request = requests.findByIdForUpdate(id).orElseThrow(() -> ApiException.notFound("Help request not found."));
        if (request.getRequester().getId().equals(actor.getId()) == false) throw ApiException.forbidden("Only the person who created this request can edit it.");
        if (request.getStatus() != RequestStatus.PENDING) throw ApiException.conflict("Only pending requests can be edited.");
        validateCategory(input.category());
        request.setTitle(input.title().trim());
        request.setDescription(input.description().trim());
        request.setCategory(input.category());
        request.setPriority(input.priority());
        request.setLocation(input.location().trim());
        request.setContactDetails(input.contactDetails().trim());
        request.setRequiredDate(input.requiredDate());
        return toResponse(requests.save(request), true);
    }

    @Transactional
    public void cancel(Long id, User actor) {
        HelpRequest request = requests.findByIdForUpdate(id).orElseThrow(() -> ApiException.notFound("Help request not found."));
        if (request.getRequester().getId().equals(actor.getId()) == false && actor.getRole() != Role.ADMIN) {
            throw ApiException.forbidden("Only the person who created this request can cancel it.");
        }
        if (request.getStatus() == RequestStatus.COMPLETED || request.getStatus() == RequestStatus.CANCELLED) {
            throw ApiException.conflict("This request can no longer be cancelled.");
        }
        request.setStatus(RequestStatus.CANCELLED);
        assignments.findActiveForRequest(id).ifPresent(assignment -> {
            assignment.setStatus("CANCELLED");
            assignments.save(assignment);
        });
        requests.save(request);
        log(actor.getId(), "REQUEST_CANCELLED", "HELP_REQUEST", id);
    }

    @Transactional
    public HelpRequestResponse updateStatus(Long id, RequestStatus status, User admin) {
        HelpRequest request = requests.findByIdForUpdate(id).orElseThrow(() -> ApiException.notFound("Help request not found."));
        if (request.getStatus() != RequestStatus.PENDING) throw ApiException.conflict("Only pending requests can be reviewed.");
        if (status != RequestStatus.APPROVED && status != RequestStatus.REJECTED) {
            throw ApiException.badRequest("Review a pending request by approving or rejecting it.");
        }
        request.setStatus(status);
        requests.save(request);
        log(admin.getId(), "REQUEST_STATUS_" + status.name(), "HELP_REQUEST", id);
        return toResponse(request, true);
    }

    private void validateCategory(String category) {
        Boolean exists = jdbc.queryForObject("SELECT EXISTS(SELECT 1 FROM categories WHERE name = ? AND active = true)", Boolean.class, category);
        if (!Boolean.TRUE.equals(exists)) throw ApiException.badRequest("Choose a valid help category.");
    }

    private HelpRequestResponse toResponse(HelpRequest request, boolean revealContact) {
        var assignment = assignments.findActiveForRequest(request.getId());
        String volunteerName = assignment.map(a -> a.getVolunteer().getFullName()).orElse(null);
        return new HelpRequestResponse(request.getId(), request.getTitle(), request.getDescription(), request.getCategory(),
                request.getPriority(), request.getLocation(), revealContact ? request.getContactDetails() : null,
                request.getRequiredDate(), request.getStatus(), request.getCreatedAt(),
                revealContact ? UserResponse.from(request.getRequester()) : null, volunteerName,
                assignment.map(VolunteerAssignment::getId).orElse(null));
    }

    private String blankToNull(String value) { return value == null || value.isBlank() ? null : value.trim(); }

    private void log(Long actorId, String action, String type, Long entityId) {
        jdbc.update("INSERT INTO activity_logs(actor_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)",
                actorId, action, type, entityId);
    }
}
