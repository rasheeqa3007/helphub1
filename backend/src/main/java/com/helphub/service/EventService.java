package com.helphub.service;

import com.helphub.dto.ApiDtos.*;
import com.helphub.entity.*;
import com.helphub.exception.ApiException;
import com.helphub.repository.*;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.OffsetDateTime;
import java.util.List;

@Service
public class EventService {
    private final CommunityEventRepository events;
    private final EventRegistrationRepository registrations;
    private final NotificationService notifications;
    private final JdbcTemplate jdbc;

    public EventService(CommunityEventRepository events, EventRegistrationRepository registrations,
                        NotificationService notifications, JdbcTemplate jdbc) {
        this.events = events;
        this.registrations = registrations;
        this.notifications = notifications;
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public List<EventResponse> list(boolean upcoming, int size) {
        return events.findEvents(upcoming, OffsetDateTime.now(), PageRequest.of(0, size))
                .stream().map(this::map).toList();
    }

    @Transactional(readOnly = true)
    public EventResponse get(Long id) {
        CommunityEvent event = events.findById(id).orElseThrow(() -> ApiException.notFound("Community event not found."));
        return map(event);
    }

    @Transactional
    public EventResponse create(EventCreate input, User organizer) {
        CommunityEvent event = events.save(new CommunityEvent(organizer, input.title().trim(),
                input.description().trim(), input.location().trim(), input.startsAt(), input.capacity()));
        jdbc.update("INSERT INTO activity_logs(actor_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)",
                organizer.getId(), "EVENT_CREATED", "COMMUNITY_EVENT", event.getId());
        return map(event);
    }

    @Transactional
    public void delete(Long id, User administrator) {
        CommunityEvent event = events.findByIdForUpdate(id)
                .orElseThrow(() -> ApiException.notFound("Community event not found."));
        if (registrations.countByEventId(id) > 0) {
            throw ApiException.conflict("An event with registrations cannot be removed.");
        }
        events.delete(event);
        jdbc.update("INSERT INTO activity_logs(actor_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)",
                administrator.getId(), "EVENT_REMOVED", "COMMUNITY_EVENT", id);
    }

    @Transactional
    public void register(Long eventId, User attendee) {
        CommunityEvent event = events.findByIdForUpdate(eventId)
                .orElseThrow(() -> ApiException.notFound("Community event not found."));
        if (event.getStartsAt().isBefore(OffsetDateTime.now())) throw ApiException.conflict("This event has already taken place.");
        if (registrations.existsByEventIdAndUserId(eventId, attendee.getId())) {
            throw ApiException.conflict("You are already registered for this event.");
        }
        long registered = registrations.countByEventId(eventId);
        if (event.getCapacity() != null && registered >= event.getCapacity()) {
            throw ApiException.conflict("This event is full.");
        }
        registrations.save(new EventRegistration(event, attendee));
        notifications.notifyUser(event.getOrganizer().getId(), attendee.getFullName() + " registered for \"" + event.getTitle() + "\".");
        jdbc.update("INSERT INTO activity_logs(actor_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)",
                attendee.getId(), "EVENT_REGISTRATION_CREATED", "COMMUNITY_EVENT", eventId);
    }

    private EventResponse map(CommunityEvent event) {
        return new EventResponse(event.getId(), event.getTitle(), event.getDescription(), event.getLocation(),
                event.getStartsAt(), event.getCapacity(), registrations.countByEventId(event.getId()),
                event.getOrganizer().getFullName());
    }
}
