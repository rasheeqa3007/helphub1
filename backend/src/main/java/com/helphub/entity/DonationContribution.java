package com.helphub.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "donation_contributions")
public class DonationContribution {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "donation_id", nullable = false)
    private DonationCampaign campaign;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "donor_id", nullable = false)
    private User donor;
    @Column(precision = 12, scale = 2)
    private BigDecimal amount;
    @Column(name = "item_description", length = 500)
    private String itemDescription;

    protected DonationContribution() {}
    public DonationContribution(DonationCampaign campaign, User donor, BigDecimal amount, String itemDescription) {
        this.campaign = campaign;
        this.donor = donor;
        this.amount = amount;
        this.itemDescription = itemDescription;
    }
}
