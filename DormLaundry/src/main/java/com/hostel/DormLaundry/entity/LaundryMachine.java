package com.hostel.DormLaundry.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "laundry_machines")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LaundryMachine {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "machine_number", unique = true, nullable = false, length = 20)
    private String machineNumber; // e.g., "Washer-01"

    @Column(name = "floor_block", nullable = false, length = 30)
    private String floorBlock; // e.g., "Floor 1, Block B"

    @Column(name = "is_operational", nullable = false)
    @Builder.Default
    private Boolean isOperational = true;

    @Column(name = "operational_notes")
    private String operationalNotes;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        LaundryMachine that = (LaundryMachine) o;
        return id != null && Objects.equals(id, that.id);
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();
    }
}
