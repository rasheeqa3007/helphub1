package com.helphub.controller;

import com.helphub.dto.ApiDtos.*;
import com.helphub.service.*;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/events")
public class EventController {
    private final EventService events;
    private final CurrentUserService currentUser;
    public EventController(EventService events, CurrentUserService currentUser) {
        this.events = events;
        this.currentUser = currentUser;
    }

    @GetMapping
    public List<EventResponse> list(@RequestParam(defaultValue = "false") boolean upcoming,
                                    @RequestParam(defaultValue = "50") int size) {
        return events.list(upcoming, Math.min(Math.max(size, 1), 100));
    }

    @GetMapping("/{id}")
    public EventResponse get(@PathVariable Long id) { return events.get(id); }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public EventResponse create(@Valid @RequestBody EventCreate input, Authentication authentication) {
        return events.create(input, currentUser.require(authentication));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id, Authentication authentication) {
        events.delete(id, currentUser.require(authentication));
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/register")
    @PreAuthorize("isAuthenticated()")
    public void register(@PathVariable Long id, Authentication authentication) {
        events.register(id, currentUser.require(authentication));
    }
}
