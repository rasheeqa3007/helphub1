package com.helphub.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class NotificationService {
    private final JdbcTemplate jdbc;
    public NotificationService(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public void notifyUser(Long userId, String message) {
        jdbc.update("INSERT INTO notifications(user_id, message) VALUES (?, ?)", userId, message);
    }
}
