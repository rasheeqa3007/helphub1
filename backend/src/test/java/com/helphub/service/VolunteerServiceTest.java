package com.helphub.service;

import com.helphub.entity.*;
import com.helphub.exception.ApiException;
import com.helphub.repository.*;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class VolunteerServiceTest {
    private final HelpRequestRepository requests = mock(HelpRequestRepository.class);
    private final AssignmentRepository assignments = mock(AssignmentRepository.class);
    private final NotificationService notifications = mock(NotificationService.class);
    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
    private final VolunteerService service = new VolunteerService(requests, assignments, notifications, jdbc);

    @Test
    void acceptRejectsARequestThatHasAlreadyBeenAssigned() {
        User requester = new User("Requester", "requester@example.test", "000", "hash", Role.REQUESTER, "North");
        User volunteer = new User("Volunteer", "volunteer@example.test", "000", "hash", Role.VOLUNTEER, "North");
        HelpRequest request = new HelpRequest(requester, "Help with groceries", "A request description that is long enough.",
                "Food Assistance", "MEDIUM", "North", "contact@example.test", null);
        request.setStatus(RequestStatus.ASSIGNED);
        when(requests.findByIdForUpdate(42L)).thenReturn(Optional.of(request));

        assertThrows(ApiException.class, () -> service.accept(42L, volunteer));
        verify(assignments, never()).save(any(VolunteerAssignment.class));
        verify(notifications, never()).notifyUser(any(), anyString());
    }

    @Test
    void acceptingAnApprovedRequestCreatesOneAssignmentAndUpdatesItsStatus() {
        User requester = new User("Requester", "requester@example.test", "000", "hash", Role.REQUESTER, "North");
        User volunteer = new User("Volunteer", "volunteer@example.test", "000", "hash", Role.VOLUNTEER, "North");
        HelpRequest request = new HelpRequest(requester, "Help with groceries", "A request description that is long enough.",
                "Food Assistance", "MEDIUM", "North", "contact@example.test", null);
        request.setStatus(RequestStatus.APPROVED);
        when(requests.findByIdForUpdate(42L)).thenReturn(Optional.of(request));

        var result = service.accept(42L, volunteer);

        assertEquals(RequestStatus.ASSIGNED, result.status());
        assertEquals(RequestStatus.ASSIGNED, request.getStatus());
        verify(assignments).save(any(VolunteerAssignment.class));
        verify(notifications).notifyUser(any(), contains("has offered to help"));
    }
}
