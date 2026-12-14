package com.helphub.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

@Entity
@Table(name = "donations")
public class DonationCampaign {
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
    @Column(name = "target_amount", precision = 12, scale = 2)
    private BigDecimal targetAmount;
    @Column(name = "current_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal currentAmount = BigDecimal.ZERO;
    @Column(name = "ends_at")
    private OffsetDateTime endsAt;
    @Column(name = "created_at", insertable = false, updatable = false)
    private OffsetDateTime createdAt;

    protected DonationCampaign() {}
    public DonationCampaign(User organizer, String title, String description, String location,
                            BigDecimal targetAmount, OffsetDateTime endsAt) {
        this.organizer = organizer;
        this.title = title;
        this.description = description;
        this.location = location;
        this.targetAmount = targetAmount;
        this.endsAt = endsAt;
    }

    public Long getId() { return id; }
    public User getOrganizer() { return organizer; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public String getLocation() { return location; }
    public BigDecimal getTargetAmount() { return targetAmount; }
    public BigDecimal getCurrentAmount() { return currentAmount; }
    public void addAmount(BigDecimal amount) { this.currentAmount = this.currentAmount.add(amount); }
    public OffsetDateTime getEndsAt() { return endsAt; }
}
