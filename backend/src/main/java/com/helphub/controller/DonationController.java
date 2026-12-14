package com.helphub.controller;

import com.helphub.dto.ApiDtos.*;
import com.helphub.service.*;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/donations")
public class DonationController {
    private final DonationService donations;
    private final CurrentUserService currentUser;
    public DonationController(DonationService donations, CurrentUserService currentUser) {
        this.donations = donations;
        this.currentUser = currentUser;
    }

    @GetMapping
    public List<DonationResponse> list() { return donations.list(); }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public DonationResponse create(@Valid @RequestBody DonationCreate input, Authentication authentication) {
        return donations.create(input, currentUser.require(authentication));
    }

    @PostMapping("/{id}/pledge")
    @PreAuthorize("isAuthenticated()")
    public void pledge(@PathVariable Long id, @Valid @RequestBody DonationPledge input, Authentication authentication) {
        donations.pledge(id, input, currentUser.require(authentication));
    }
}
