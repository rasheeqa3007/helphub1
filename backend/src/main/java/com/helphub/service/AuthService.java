package com.helphub.service;

import com.helphub.dto.ApiDtos.*;
import com.helphub.entity.*;
import com.helphub.exception.ApiException;
import com.helphub.repository.UserRepository;
import com.helphub.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthService(UserRepository users, PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager, JwtService jwtService) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    @Transactional
    public TokenResponse register(RegisterRequest input) {
        if (input.role() == Role.ADMIN) throw ApiException.forbidden("Administrator accounts can only be provisioned by an existing administrator.");
        String email = input.email().trim().toLowerCase();
        if (users.existsByEmailIgnoreCase(email)) throw ApiException.conflict("An account with this email already exists.");
        User user = users.save(new User(input.fullName().trim(), email, input.phone().trim(),
                passwordEncoder.encode(input.password()), input.role(), input.location().trim()));
        return tokenFor(user);
    }

    public TokenResponse login(LoginRequest input) {
        authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(input.email().trim().toLowerCase(), input.password()));
        User user = users.findByEmailIgnoreCase(input.email().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Email or password is incorrect."));
        return tokenFor(user);
    }

    private TokenResponse tokenFor(User user) {
        return new TokenResponse(jwtService.generateToken(user), "Bearer", UserResponse.from(user));
    }
}
