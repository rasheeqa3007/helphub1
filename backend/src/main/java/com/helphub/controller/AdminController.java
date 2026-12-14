package com.helphub.controller;

import com.helphub.dto.ApiDtos.*;
import com.helphub.entity.Role;
import com.helphub.exception.ApiException;
import com.helphub.repository.UserRepository;
import com.helphub.service.*;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final AdminDashboardService dashboard;
    private final UserRepository users;
    private final HelpRequestService requests;
    private final CurrentUserService currentUser;
    private final JdbcTemplate jdbc;
    public AdminController(AdminDashboardService dashboard, UserRepository users, HelpRequestService requests,
                           CurrentUserService currentUser, JdbcTemplate jdbc) {
        this.dashboard = dashboard;
        this.users = users;
        this.requests = requests;
        this.currentUser = currentUser;
        this.jdbc = jdbc;
    }

    @GetMapping({"/dashboard", "/analytics"})
    public DashboardResponse dashboard() { return dashboard.dashboard(); }

    @GetMapping("/users")
    public List<UserResponse> users(@RequestParam(defaultValue = "0") int page,
                                    @RequestParam(defaultValue = "50") int size) {
        return users.findAll(PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100)))
                .map(UserResponse::from).getContent();
    }

    @PutMapping("/users/{id}/role")
    public UserResponse updateRole(@PathVariable Long id, @Valid @RequestBody RoleUpdate input,
                                   Authentication authentication) {
        var actor = currentUser.require(authentication);
        if (actor.getId().equals(id) && input.role() != Role.ADMIN) {
            throw ApiException.conflict("You cannot remove your own administrator access.");
        }
        var user = users.findById(id).orElseThrow(() -> ApiException.notFound("Account not found."));
        user.setRole(input.role());
        users.save(user);
        jdbc.update("INSERT INTO activity_logs(actor_id, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?)",
                actor.getId(), "USER_ROLE_UPDATED", "USER", id, input.role().name());
        return UserResponse.from(user);
    }

    @GetMapping("/requests")
    public List<HelpRequestResponse> requests(@RequestParam(defaultValue = "0") int page,
                                              @RequestParam(defaultValue = "50") int size) {
        return requests.all(page, size);
    }
}
