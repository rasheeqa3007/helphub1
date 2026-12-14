package com.helphub.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "community_events")
public class CommunityEvent {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "organizer_id", nullable = false)
    private User organizer;
    @Column(nullable = false, length = 180)
    private String title;
    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;
    @Column(nullable = false, length = 180)
    private String location;
    @Column(name = "starts_at", nullable = false)
    private OffsetDateTime startsAt;
    private Integer capacity;
    @Column(name = "created_at", insertable = false, updatable = false)
    private OffsetDateTime createdAt;

    protected CommunityEvent() {}
    public CommunityEvent(User organizer, String title, String description, String location,
                          OffsetDateTime startsAt, Integer capacity) {
        this.organizer = organizer;
        this.title = title;
        this.description = description;
        this.location = location;
        this.startsAt = startsAt;
        this.capacity = capacity;
    }

    public Long getId() { return id; }
    public User getOrganizer() { return organizer; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public String getLocation() { return location; }
    public OffsetDateTime getStartsAt() { return startsAt; }
    public Integer getCapacity() { return capacity; }
}
