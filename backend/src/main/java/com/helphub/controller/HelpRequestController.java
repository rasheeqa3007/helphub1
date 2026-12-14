package com.helphub.controller;

import com.helphub.dto.ApiDtos.*;
import com.helphub.entity.User;
import com.helphub.service.*;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/requests")
public class HelpRequestController {
    private final HelpRequestService requests;
    private final CurrentUserService currentUser;

    public HelpRequestController(HelpRequestService requests, CurrentUserService currentUser) {
        this.requests = requests;
        this.currentUser = currentUser;
    }

    @PostMapping
    public HelpRequestResponse create(@Valid @RequestBody HelpRequestCreate input, Authentication authentication) {
        User actor = currentUser.require(authentication);
        return requests.create(input, actor);
    }

    @GetMapping
    public ResponseEntity<List<HelpRequestResponse>> search(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) String location,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size) {
        var result = requests.search(search, category, priority, location, false, page, size);
        return pageResponse(result.getContent(), page, size, result.hasNext(), result.getTotalElements());
    }

    @GetMapping("/mine")
    public List<HelpRequestResponse> mine(Authentication authentication) {
        return requests.mine(currentUser.require(authentication));
    }

    @GetMapping("/{id}")
    public HelpRequestResponse get(@PathVariable Long id, Authentication authentication) {
        return requests.get(id, currentUser.require(authentication));
    }

    @PutMapping("/{id}")
    public HelpRequestResponse update(@PathVariable Long id, @Valid @RequestBody HelpRequestUpdate input,
                                      Authentication authentication) {
        return requests.update(id, input, currentUser.require(authentication));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> cancel(@PathVariable Long id, Authentication authentication) {
        requests.cancel(id, currentUser.require(authentication));
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/status")
    public HelpRequestResponse status(@PathVariable Long id, @Valid @RequestBody StatusUpdate input,
                                      Authentication authentication) {
        User actor = currentUser.require(authentication);
        if (actor.getRole().name().equals("ADMIN") == false) {
            throw com.helphub.exception.ApiException.forbidden("Only administrators can change request review status.");
        }
        return requests.updateStatus(id, input.status(), actor);
    }

    private ResponseEntity<List<HelpRequestResponse>> pageResponse(List<HelpRequestResponse> content, int page, int size,
                                                                    boolean hasNext, long totalCount) {
        HttpHeaders headers = new HttpHeaders();
        headers.add("X-Page", String.valueOf(Math.max(page, 0)));
        headers.add("X-Page-Size", String.valueOf(Math.min(Math.max(size, 1), 100)));
        headers.add("X-Result-Count", String.valueOf(content.size()));
        headers.add("X-Total-Count", String.valueOf(totalCount));
        headers.add("X-Has-Next", String.valueOf(hasNext));
        return ResponseEntity.ok().headers(headers).body(content);
    }
}
