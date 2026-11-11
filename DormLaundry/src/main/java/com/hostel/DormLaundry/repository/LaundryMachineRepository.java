package com.hostel.DormLaundry.repository;

import com.hostel.DormLaundry.entity.LaundryMachine;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface LaundryMachineRepository extends JpaRepository<LaundryMachine, UUID> {
    List<LaundryMachine> findByIsOperationalTrue();
    List<LaundryMachine> findAllByOrderByMachineNumberAsc();
    boolean existsByMachineNumber(String machineNumber);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT m FROM LaundryMachine m WHERE m.id = :id")
    Optional<LaundryMachine> findByIdWithLock(@Param("id") UUID id);

    @Query("SELECT m FROM LaundryMachine m WHERE m.isOperational = true " +
            "AND m.id NOT IN (" +
            "    SELECT b.machine.id FROM LaundryBooking b " +
            "    WHERE b.status IN ('CONFIRMED', 'IN_PROGRESS') " +
            "    AND (:startTime < b.endTime AND :endTime > b.startTime)" +
            ") ORDER BY m.machineNumber ASC")
    List<LaundryMachine> findAvailableMachines(@Param("startTime") LocalDateTime startTime,
                                               @Param("endTime") LocalDateTime endTime);
}
