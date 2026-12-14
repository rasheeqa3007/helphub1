package com.helphub.repository;

import com.helphub.entity.DonationContribution;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DonationContributionRepository extends JpaRepository<DonationContribution, Long> {
    long countByCampaignId(Long campaignId);
}
