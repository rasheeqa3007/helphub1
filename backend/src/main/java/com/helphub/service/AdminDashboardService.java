package com.helphub.service;

import com.helphub.dto.ApiDtos.*;
import com.helphub.entity.*;
import com.helphub.repository.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.*;
import java.time.format.TextStyle;
import java.util.*;

@Service
public class AdminDashboardService {
    private final UserRepository users;
    private final HelpRequestRepository requests;
    private final CommunityEventRepository events;
    private final JdbcTemplate jdbc;

    public AdminDashboardService(UserRepository users, HelpRequestRepository requests,
                                 CommunityEventRepository events, JdbcTemplate jdbc) {
        this.users = users;
        this.requests = requests;
        this.events = events;
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public DashboardResponse dashboard() {
        List<CategoryCount> byCategory = jdbc.query(
                "SELECT category, COUNT(*) AS total FROM help_requests GROUP BY category ORDER BY total DESC",
                (rs, row) -> new CategoryCount(rs.getString("category"), rs.getLong("total")));
        List<CategoryCount> byStatus = Arrays.stream(RequestStatus.values())
                .map(status -> new CategoryCount(status.name().replace('_', ' ').toLowerCase(), requests.countByStatus(status)))
                .toList();
        List<CategoryCount> volunteerParticipation = jdbc.query(
                "SELECT u.full_name AS name, COUNT(a.id) AS total FROM volunteer_assignments a " +
                        "JOIN users u ON u.id = a.volunteer_id GROUP BY u.id, u.full_name ORDER BY total DESC LIMIT 8",
                (rs, row) -> new CategoryCount(rs.getString("name"), rs.getLong("total")));
        YearMonth current = YearMonth.now();
        List<MonthlyCount> completed = new ArrayList<>();
        for (int offset = 11; offset >= 0; offset--) {
            YearMonth month = current.minusMonths(offset);
            long count = requests.countByStatusAndCompletedAtBeforeAndCompletedAtAfter(RequestStatus.COMPLETED,
                    month.plusMonths(1).atDay(1).atStartOfDay(ZoneOffset.UTC).toOffsetDateTime(),
                    month.atDay(1).atStartOfDay(ZoneOffset.UTC).toOffsetDateTime());
            completed.add(new MonthlyCount(month.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH), count));
        }
        List<ActivityItem> activity = jdbc.query(
                "SELECT a.id, a.action, a.entity_type, a.entity_id, u.full_name AS actor_name, a.created_at " +
                        "FROM activity_logs a LEFT JOIN users u ON u.id = a.actor_id ORDER BY a.created_at DESC LIMIT 10",
                (rs, row) -> new ActivityItem(rs.getLong("id"), rs.getString("action"), rs.getString("entity_type"),
                        rs.getObject("entity_id", Long.class), rs.getString("actor_name"),
                        rs.getObject("created_at", OffsetDateTime.class)));
        return new DashboardResponse(users.count(), users.countByRole(Role.VOLUNTEER), requests.count(),
                requests.countByStatus(RequestStatus.PENDING), requests.countByStatus(RequestStatus.COMPLETED),
                events.countByStartsAtAfter(OffsetDateTime.now()), byCategory, byStatus, completed,
                volunteerParticipation, activity);
    }
}
