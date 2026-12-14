package com.helphub.controller;

import com.helphub.dto.ApiDtos.*;
import com.helphub.entity.User;
import com.helphub.exception.ApiException;
import com.helphub.repository.UserRepository;
import com.helphub.service.CurrentUserService;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api")
public class UserController {
    private final CurrentUserService currentUser;
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;

    public UserController(CurrentUserService currentUser, UserRepository users, PasswordEncoder passwordEncoder) {
        this.currentUser = currentUser;
        this.users = users;
        this.passwordEncoder = passwordEncoder;
    }

    @GetMapping("/users/profile")
    public UserResponse profile(Authentication authentication) {
        return UserResponse.from(currentUser.require(authentication));
    }

    @PutMapping("/users/profile")
    public UserResponse updateProfile(@Valid @RequestBody ProfileUpdate input, Authentication authentication) {
        User user = currentUser.require(authentication);
        user.setFullName(input.fullName().trim());
        user.setPhone(input.phone().trim());
        user.setLocation(input.location().trim());
        user.setSkills(input.skills());
        user.setInterests(input.interests());
        user.setAvailability(input.availability());
        return UserResponse.from(users.save(user));
    }

    @PutMapping("/users/password")
    public void updatePassword(@Valid @RequestBody PasswordUpdate input, Authentication authentication) {
        User user = currentUser.require(authentication);
        if (!passwordEncoder.matches(input.currentPassword(), user.getPasswordHash())) {
            throw ApiException.badRequest("Your current password is incorrect.");
        }
        user.setPasswordHash(passwordEncoder.encode(input.newPassword()));
        users.save(user);
    }

    @GetMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    public List<UserResponse> users(@RequestParam(defaultValue = "50") int size) {
        return users.findAll(PageRequest.of(0, Math.min(Math.max(size, 1), 100)))
                .map(UserResponse::from).getContent();
    }
}
