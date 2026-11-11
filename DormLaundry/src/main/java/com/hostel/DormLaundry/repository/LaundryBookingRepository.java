package com.hostel.DormLaundry.repository;

import com.hostel.DormLaundry.entity.BookingStatus;
import com.hostel.DormLaundry.entity.LaundryBooking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface LaundryBookingRepository extends JpaRepository<LaundryBooking, UUID> {

    @Query("SELECT b FROM LaundryBooking b JOIN FETCH b.machine JOIN FETCH b.user WHERE b.user.id = :userId ORDER BY b.startTime DESC")
    List<LaundryBooking> findByUserId(@Param("userId") UUID userId);

    @Query("SELECT b FROM LaundryBooking b JOIN FETCH b.machine JOIN FETCH b.user WHERE b.machine.id = :machineId ORDER BY b.startTime DESC")
    List<LaundryBooking> findByMachineId(@Param("machineId") UUID machineId);

    @Query("SELECT b FROM LaundryBooking b JOIN FETCH b.machine JOIN FETCH b.user WHERE b.id = :id")
    Optional<LaundryBooking> findByIdWithDetails(@Param("id") UUID id);

    @Query("SELECT b FROM LaundryBooking b WHERE b.machine.id = :machineId " +
            "AND b.status IN ('CONFIRMED', 'IN_PROGRESS') " +
            "AND (:startTime < b.endTime AND :endTime > b.startTime)")
    List<LaundryBooking> findConflictingBookings(@Param("machineId") UUID machineId,
                                                 @Param("startTime") LocalDateTime startTime,
                                                 @Param("endTime") LocalDateTime endTime);

    @Query("SELECT b FROM LaundryBooking b WHERE b.machine.id = :machineId " +
            "AND b.id <> :bookingId " +
            "AND b.status IN ('CONFIRMED', 'IN_PROGRESS') " +
            "AND (:startTime < b.endTime AND :endTime > b.startTime)")
    List<LaundryBooking> findConflictingBookingsExcluding(@Param("machineId") UUID machineId,
                                                         @Param("bookingId") UUID bookingId,
                                                         @Param("startTime") LocalDateTime startTime,
                                                         @Param("endTime") LocalDateTime endTime);

    @Query("SELECT COUNT(b) FROM LaundryBooking b " +
            "WHERE b.user.id = :userId " +
            "AND b.status IN ('CONFIRMED', 'IN_PROGRESS', 'COMPLETED') " +
            "AND b.startTime >= :since")
    long countBookingsForUserSince(@Param("userId") UUID userId, @Param("since") LocalDateTime since);

    @Query("SELECT b FROM LaundryBooking b " +
            "WHERE b.status = 'CONFIRMED' " +
            "AND (b.checkedIn = false OR b.checkedIn IS NULL) " +
            "AND b.startTime <= :graceCutoff")
    List<LaundryBooking> findNoShowBookings(@Param("graceCutoff") LocalDateTime graceCutoff);

    @Query("SELECT b FROM LaundryBooking b " +
            "WHERE b.status IN ('CONFIRMED', 'IN_PROGRESS') " +
            "AND b.endTime <= :now")
    List<LaundryBooking> findFinishedBookings(@Param("now") LocalDateTime now);

    @Query("SELECT b FROM LaundryBooking b " +
            "WHERE b.status = 'CONFIRMED' " +
            "AND b.checkedIn = true " +
            "AND b.startTime <= :now")
    List<LaundryBooking> findReadyToStartBookings(@Param("now") LocalDateTime now);

    @Query("SELECT b FROM LaundryBooking b JOIN FETCH b.machine JOIN FETCH b.user ORDER BY b.startTime DESC")
    List<LaundryBooking> findAllWithDetails();

    @Query("SELECT b FROM LaundryBooking b JOIN FETCH b.machine JOIN FETCH b.user " +
            "WHERE (:status IS NULL OR b.status = :status) " +
            "AND (:machineId IS NULL OR b.machine.id = :machineId) " +
            "AND (:floorBlock IS NULL OR LOWER(b.machine.floorBlock) LIKE LOWER(CONCAT('%', :floorBlock, '%'))) " +
            "ORDER BY b.startTime DESC")
    List<LaundryBooking> findAllWithFilters(@Param("status") BookingStatus status,
                                            @Param("machineId") UUID machineId,
                                            @Param("floorBlock") String floorBlock);
}
