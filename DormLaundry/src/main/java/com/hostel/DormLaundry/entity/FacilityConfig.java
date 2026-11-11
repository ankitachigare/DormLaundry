package com.hostel.DormLaundry.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "facility_config")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FacilityConfig {

    @Id
    @Column(name = "config_key", length = 50)
    private String configKey; // e.g. "DEFAULT"

    @Column(name = "water_available", nullable = false)
    @Builder.Default
    private Boolean waterAvailable = true;

    @Column(name = "water_outage_reason", length = 255)
    private String waterOutageReason;

    @Enumerated(EnumType.STRING)
    @Column(name = "gender_policy", nullable = false, length = 20)
    @Builder.Default
    private GenderPolicy genderPolicy = GenderPolicy.ALL;

    @Column(name = "gender_policy_message", length = 255)
    private String genderPolicyMessage;

    @Column(name = "max_weekly_bookings", nullable = false)
    @Builder.Default
    private Integer maxWeeklyBookings = 3;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
