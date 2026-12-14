package com.helphub.service;

import com.helphub.dto.ApiDtos.*;
import com.helphub.entity.*;
import com.helphub.exception.ApiException;
import com.helphub.repository.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

@Service
public class DonationService {
    private final DonationCampaignRepository campaigns;
    private final DonationContributionRepository contributions;
    private final NotificationService notifications;
    private final JdbcTemplate jdbc;

    public DonationService(DonationCampaignRepository campaigns, DonationContributionRepository contributions,
                           NotificationService notifications, JdbcTemplate jdbc) {
        this.campaigns = campaigns;
        this.contributions = contributions;
        this.notifications = notifications;
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public List<DonationResponse> list() {
        return campaigns.findOpen(OffsetDateTime.now()).stream().map(this::map).toList();
    }

    @Transactional
    public DonationResponse create(DonationCreate input, User organizer) {
        DonationCampaign campaign = campaigns.save(new DonationCampaign(organizer, input.title().trim(),
                input.description().trim(), input.location().trim(), input.targetAmount(), input.endsAt()));
        jdbc.update("INSERT INTO activity_logs(actor_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)",
                organizer.getId(), "DONATION_CAMPAIGN_CREATED", "DONATION", campaign.getId());
        return map(campaign);
    }

    @Transactional
    public void pledge(Long id, DonationPledge input, User donor) {
        if (input.amount() == null && (input.itemDescription() == null || input.itemDescription().isBlank())) {
            throw ApiException.badRequest("Add a pledge amount or describe the item you can offer.");
        }
        DonationCampaign campaign = campaigns.findByIdForUpdate(id)
                .orElseThrow(() -> ApiException.notFound("Donation campaign not found."));
        if (campaign.getEndsAt() != null && campaign.getEndsAt().isBefore(OffsetDateTime.now())) {
            throw ApiException.conflict("This donation campaign has ended.");
        }
        BigDecimal amount = input.amount();
        contributions.save(new DonationContribution(campaign, donor, amount,
                input.itemDescription() == null || input.itemDescription().isBlank() ? null : input.itemDescription().trim()));
        if (amount != null) {
            campaign.addAmount(amount);
            campaigns.save(campaign);
        }
        notifications.notifyUser(campaign.getOrganizer().getId(), donor.getFullName() + " pledged support for \"" + campaign.getTitle() + "\".");
        jdbc.update("INSERT INTO activity_logs(actor_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)",
                donor.getId(), "DONATION_PLEDGED", "DONATION", campaign.getId());
    }

    private DonationResponse map(DonationCampaign campaign) {
        return new DonationResponse(campaign.getId(), campaign.getTitle(), campaign.getDescription(), campaign.getLocation(),
                campaign.getTargetAmount(), campaign.getCurrentAmount(), contributions.countByCampaignId(campaign.getId()),
                campaign.getEndsAt(), campaign.getOrganizer().getFullName());
    }
}
