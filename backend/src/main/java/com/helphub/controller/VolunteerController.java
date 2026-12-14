package com.helphub.controller;

import com.helphub.dto.ApiDtos.HelpRequestResponse;
import com.helphub.dto.ApiDtos.VolunteerStats;
import com.helphub.service.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/volunteers")
public class VolunteerController {
    private final VolunteerService volunteers;
    private final CurrentUserService currentUser;
    public VolunteerController(VolunteerService volunteers, CurrentUserService currentUser) {
        this.volunteers = volunteers;
        this.currentUser = currentUser;
    }

    @GetMapping("/requests")
    public List<HelpRequestResponse> available(@RequestParam(defaultValue = "30") int size) {
        return volunteers.available(Math.min(Math.max(size, 1), 100));
    }

    @PostMapping("/accept/{requestId}")
    public HelpRequestResponse accept(@PathVariable Long requestId, Authentication authentication) {
        return volunteers.accept(requestId, currentUser.require(authentication));
    }

    @GetMapping("/my-tasks")
    public List<HelpRequestResponse> tasks(Authentication authentication) {
        return volunteers.tasks(currentUser.require(authentication));
    }

    @GetMapping("/stats")
    public VolunteerStats stats(Authentication authentication) {
        return volunteers.stats(currentUser.require(authentication));
    }

    @PutMapping("/tasks/{id}/complete")
    public HelpRequestResponse complete(@PathVariable Long id, Authentication authentication) {
        return volunteers.complete(id, currentUser.require(authentication));
    }
}
