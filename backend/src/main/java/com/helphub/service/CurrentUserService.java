package com.helphub.service;

import com.helphub.entity.User;
import com.helphub.exception.ApiException;
import com.helphub.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

@Service
public class CurrentUserService {
    private final UserRepository users;
    public CurrentUserService(UserRepository users) { this.users = users; }

    public User require(Authentication authentication) {
        return users.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> ApiException.notFound("Account not found."));
    }
}
