package com.helphub.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "volunteer_assignments")
public class VolunteerAssignment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "request_id", nullable = false)
    private HelpRequest request;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "volunteer_id", nullable = false)
    private User volunteer;
    @Column(nullable = false, length = 24)
    private String status = "ASSIGNED";
    @Column(name = "assigned_at", insertable = false, updatable = false)
    private OffsetDateTime assignedAt;
    @Column(name = "completed_at")
    private OffsetDateTime completedAt;

    protected VolunteerAssignment() {}
    public VolunteerAssignment(HelpRequest request, User volunteer) {
        this.request = request;
        this.volunteer = volunteer;
    }

    public Long getId() { return id; }
    public HelpRequest getRequest() { return request; }
    public User getVolunteer() { return volunteer; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public void setCompletedAt(OffsetDateTime completedAt) { this.completedAt = completedAt; }
}
