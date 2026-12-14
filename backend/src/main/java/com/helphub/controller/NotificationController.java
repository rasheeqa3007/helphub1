package com.helphub.controller;

import com.helphub.service.CurrentUserService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.time.OffsetDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
    private final JdbcTemplate jdbc;
    private final CurrentUserService currentUser;
    public NotificationController(JdbcTemplate jdbc, CurrentUserService currentUser) {
        this.jdbc = jdbc;
        this.currentUser = currentUser;
    }

    @GetMapping
    public List<NotificationItem> list(Authentication authentication) {
        Long userId = currentUser.require(authentication).getId();
        return jdbc.query("SELECT id, message, read_at, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50",
                (rs, row) -> new NotificationItem(rs.getLong("id"), rs.getString("message"),
                        rs.getObject("read_at", OffsetDateTime.class), rs.getObject("created_at", OffsetDateTime.class)), userId);
    }

    @PutMapping("/{id}/read")
    public void markRead(@PathVariable Long id, Authentication authentication) {
        Long userId = currentUser.require(authentication).getId();
        int updated = jdbc.update("UPDATE notifications SET read_at = now() WHERE id = ? AND user_id = ? AND read_at IS NULL", id, userId);
        if (updated == 0) {
            Boolean exists = jdbc.queryForObject("SELECT EXISTS(SELECT 1 FROM notifications WHERE id = ? AND user_id = ?)", Boolean.class, id, userId);
            if (!Boolean.TRUE.equals(exists)) throw com.helphub.exception.ApiException.notFound("Notification not found.");
        }
    }

    public record NotificationItem(Long id, String message, OffsetDateTime readAt, OffsetDateTime createdAt) {}
}
