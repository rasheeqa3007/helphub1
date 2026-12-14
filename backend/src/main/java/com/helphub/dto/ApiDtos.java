package com.helphub.dto;

import com.helphub.entity.*;
import jakarta.validation.constraints.*;
import jakarta.validation.constraints.Future;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.math.BigDecimal;

public final class ApiDtos {
    private ApiDtos() {}

    public record RegisterRequest(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @NotBlank @Email @Size(max = 180) String email,
            @NotBlank @Size(max = 32) String phone,
            @NotBlank @Size(min = 8, max = 72) String password,
            @NotNull Role role,
            @NotBlank @Size(max = 180) String location) {}
    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}
    public record TokenResponse(String token, String tokenType, UserResponse user) {}
    public record UserResponse(Long id, String fullName, String email, String phone, Role role, String location,
                               String skills, String interests, String availability,
                               java.time.OffsetDateTime createdAt) {
        public static UserResponse from(User user) {
            return new UserResponse(user.getId(), user.getFullName(), user.getEmail(), user.getPhone(),
                    user.getRole(), user.getLocation(), user.getSkills(), user.getInterests(), user.getAvailability(),
                    user.getCreatedAt());
        }
    }
    public record ProfileUpdate(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @NotBlank @Size(max = 32) String phone,
            @NotBlank @Size(max = 180) String location,
            @Size(max = 3000) String skills,
            @Size(max = 3000) String interests,
            @Size(max = 250) String availability) {}
    public record RoleUpdate(@NotNull Role role) {}
    public record PasswordUpdate(@NotBlank String currentPassword,
                                 @NotBlank @Size(min = 8, max = 72) String newPassword) {}
    public record HelpRequestCreate(
            @NotBlank @Size(min = 5, max = 180) String title,
            @NotBlank @Size(min = 15, max = 10000) String description,
            @NotBlank @Size(max = 100) String category,
            @NotBlank @Pattern(regexp = "LOW|MEDIUM|HIGH|URGENT") String priority,
            @NotBlank @Size(max = 180) String location,
            @NotBlank @Size(max = 250) String contactDetails,
            LocalDate requiredDate) {}
    public record HelpRequestUpdate(
            @NotBlank @Size(min = 5, max = 180) String title,
            @NotBlank @Size(min = 15, max = 10000) String description,
            @NotBlank @Size(max = 100) String category,
            @NotBlank @Pattern(regexp = "LOW|MEDIUM|HIGH|URGENT") String priority,
            @NotBlank @Size(max = 180) String location,
            @NotBlank @Size(max = 250) String contactDetails,
            LocalDate requiredDate) {}
    public record StatusUpdate(@NotNull RequestStatus status) {}
    public record HelpRequestResponse(Long id, String title, String description, String category, String priority,
                                      String location, String contactDetails, LocalDate requiredDate,
                                      RequestStatus status, OffsetDateTime createdAt, UserResponse requester,
                                      String volunteerName, Long assignmentId) {}
    public record EventCreate(
            @NotBlank @Size(min = 4, max = 180) String title,
            @NotBlank @Size(min = 10, max = 10000) String description,
            @NotBlank @Size(max = 180) String location,
            @NotNull @Future OffsetDateTime startsAt,
            @Positive Integer capacity) {}
    public record EventResponse(Long id, String title, String description, String location,
                                OffsetDateTime startsAt, Integer capacity, long registeredCount,
                                String organizerName) {}
    public record DonationCreate(
            @NotBlank @Size(min = 4, max = 180) String title,
            @NotBlank @Size(min = 10, max = 10000) String description,
            @NotBlank @Size(max = 180) String location,
            @Positive BigDecimal targetAmount,
            @Future OffsetDateTime endsAt) {}
    public record DonationResponse(Long id, String title, String description, String location,
                                   BigDecimal targetAmount, BigDecimal pledgedAmount, long contributors,
                                   OffsetDateTime endsAt, String organizerName) {}
    public record DonationPledge(@Positive BigDecimal amount, @Size(max = 500) String itemDescription) {}
    public record CategoryCount(String name, long value) {}
    public record MonthlyCount(String name, long value) {}
    public record ActivityItem(Long id, String action, String entityType, Long entityId,
                               String actorName, OffsetDateTime createdAt) {}
    public record VolunteerStats(long totalTasks, long activeTasks, long completedTasks, long availableRequests) {}
    public record DashboardResponse(long totalUsers, long totalVolunteers, long totalRequests,
                                    long pendingRequests, long completedRequests, long activeEvents,
                                    List<CategoryCount> requestsByCategory, List<CategoryCount> requestsByStatus,
                                    List<MonthlyCount> monthlyCompleted, List<CategoryCount> volunteerParticipation,
                                    List<ActivityItem> recentActivity) {}
}
