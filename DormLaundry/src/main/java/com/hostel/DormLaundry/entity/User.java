package com.hostel.DormLaundry.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 100)
    private String email;

    @Column(name = "full_name", nullable = false, length = 100)
    private String fullName;

    @Column(name = "room_number", length = 20)
    private String roomNumber;

    @Enumerated(EnumType.STRING)
    @Column(name = "gender", length = 20, columnDefinition = "varchar(20) default 'OTHER'")
    @Builder.Default
    private Gender gender = Gender.OTHER;

    @Enumerated(EnumType.STRING)
    @Column(name = "role", length = 20, columnDefinition = "varchar(20) default 'STUDENT'")
    @Builder.Default
    private Role role = Role.STUDENT;

    @Column(name = "is_verified", nullable = false)
    @Builder.Default
    private Boolean isVerified = false;

    @Column(name = "otp_code", length = 6)
    private String otpCode;

    @Column(name = "otp_expiry")
    private LocalDateTime otpExpiry;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.gender == null) {
            this.gender = Gender.OTHER;
        }
        if (this.role == null) {
            this.role = Role.STUDENT;
        }
    }

    public Gender getGender() {
        return gender != null ? gender : Gender.OTHER;
    }

    public Role getRole() {
        return role != null ? role : Role.STUDENT;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        User user = (User) o;
        return id != null && Objects.equals(id, user.id);
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();
    }
}
