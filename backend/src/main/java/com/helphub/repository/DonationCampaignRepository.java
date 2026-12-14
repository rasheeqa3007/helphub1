package com.helphub.repository;

import com.helphub.entity.DonationCampaign;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

public interface DonationCampaignRepository extends JpaRepository<DonationCampaign, Long> {
    @Query("select d from DonationCampaign d where d.endsAt is null or d.endsAt >= :now order by d.id desc")
    List<DonationCampaign> findOpen(@Param("now") OffsetDateTime now);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from DonationCampaign d where d.id = :id")
    Optional<DonationCampaign> findByIdForUpdate(@Param("id") Long id);
}
