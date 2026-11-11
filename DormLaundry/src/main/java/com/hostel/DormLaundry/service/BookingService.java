package com.hostel.DormLaundry.service;

import com.hostel.DormLaundry.dto.BookingRequest;
import com.hostel.DormLaundry.dto.BookingResponse;
import com.hostel.DormLaundry.entity.*;
import com.hostel.DormLaundry.repository.LaundryBookingRepository;
import com.hostel.DormLaundry.repository.LaundryMachineRepository;
import com.hostel.DormLaundry.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class BookingService {

    private final LaundryBookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final LaundryMachineRepository machineRepository;
    private final FacilityService facilityService;

    @Autowired
    public BookingService(LaundryBookingRepository bookingRepository,
                          UserRepository userRepository,
                          LaundryMachineRepository machineRepository,
                          FacilityService facilityService) {
        this.bookingRepository = bookingRepository;
        this.userRepository = userRepository;
        this.machineRepository = machineRepository;
        this.facilityService = facilityService;
    }

    @Transactional
    public BookingResponse createBooking(BookingRequest request) {
        if (request.getStartTime() == null || request.getEndTime() == null
                || !request.getStartTime().isBefore(request.getEndTime())) {
            throw new IllegalArgumentException("Booking start time must be strictly before end time.");
        }

        // 1. Facility System Control: Water Availability Check
        FacilityConfig config = facilityService.getOrCreateConfig();
        if (Boolean.FALSE.equals(config.getWaterAvailable())) {
            String reason = config.getWaterOutageReason() != null && !config.getWaterOutageReason().isBlank()
                    ? config.getWaterOutageReason()
                    : "Water supply is currently unavailable in the laundry facility.";
            throw new IllegalStateException("Bookings suspended: " + reason);
        }

        // 2. User Verification Check
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new IllegalArgumentException("User not found with id: " + request.getUserId()));

        if (user.getIsVerified() == null || !user.getIsVerified()) {
            throw new IllegalStateException("User email is not verified. Please verify your OTP before booking.");
        }

        // 3. Gender Policy Access Check (Girls' Time vs Boys' Time)
        if (config.getGenderPolicy() == GenderPolicy.GIRLS_ONLY && user.getGender() != Gender.FEMALE) {
            String msg = config.getGenderPolicyMessage() != null && !config.getGenderPolicyMessage().isBlank()
                    ? config.getGenderPolicyMessage()
                    : "Currently it is designated Girls' Laundry Timing. Boys cannot book during this window.";
            throw new IllegalStateException("Access Denied: " + msg);
        }

        if (config.getGenderPolicy() == GenderPolicy.BOYS_ONLY && user.getGender() != Gender.MALE) {
            String msg = config.getGenderPolicyMessage() != null && !config.getGenderPolicyMessage().isBlank()
                    ? config.getGenderPolicyMessage()
                    : "Currently it is designated Boys' Laundry Timing. Girls cannot book during this window.";
            throw new IllegalStateException("Access Denied: " + msg);
        }

        // 4. Weekly Quota Enforcement
        int maxBookings = config.getMaxWeeklyBookings() != null ? config.getMaxWeeklyBookings() : 3;
        LocalDateTime sevenDaysAgo = LocalDateTime.now().minusDays(7);
        long activeCount = bookingRepository.countBookingsForUserSince(user.getId(), sevenDaysAgo);
        if (activeCount >= maxBookings) {
            throw new IllegalStateException("Weekly quota reached: You can make at most " + maxBookings + " bookings in a 7-day period.");
        }

        // 5. Pessimistic Write Lock on Machine to Prevent Concurrent Race Conditions
        LaundryMachine machine = machineRepository.findByIdWithLock(request.getMachineId())
                .orElseThrow(() -> new IllegalArgumentException("Machine not found with id: " + request.getMachineId()));

        if (machine.getIsOperational() == null || !machine.getIsOperational()) {
            throw new IllegalStateException("Selected machine is currently out of service.");
        }

        // 6. Slot Collision Detection (Active overlaps)
        List<LaundryBooking> conflicts = bookingRepository.findConflictingBookings(
                request.getMachineId(),
                request.getStartTime(),
                request.getEndTime()
        );

        if (!conflicts.isEmpty()) {
            throw new IllegalStateException("Slot collision: Machine is already booked during this time window.");
        }

        LaundryBooking booking = LaundryBooking.builder()
                .user(user)
                .machine(machine)
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .status(BookingStatus.CONFIRMED)
                .checkedIn(false)
                .build();

        LaundryBooking saved = bookingRepository.save(booking);
        return mapToResponse(saved);
    }

    @Transactional
    public BookingResponse checkIn(UUID bookingId, UUID userId) {
        LaundryBooking booking = bookingRepository.findByIdWithDetails(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found with id: " + bookingId));

        if (!booking.getUser().getId().equals(userId)) {
            throw new IllegalArgumentException("You are not authorized to check in for this booking.");
        }

        if (booking.getStatus() != BookingStatus.CONFIRMED && booking.getStatus() != BookingStatus.IN_PROGRESS) {
            throw new IllegalStateException("Cannot check in. Current booking status is " + booking.getStatus());
        }

        booking.setCheckedIn(true);
        booking.setCheckedInAt(LocalDateTime.now());
        if (booking.getStatus() == BookingStatus.CONFIRMED) {
            booking.setStatus(BookingStatus.IN_PROGRESS);
        }

        LaundryBooking saved = bookingRepository.save(booking);
        return mapToResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getBookingsByUser(UUID userId) {
        return bookingRepository.findByUserId(userId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getBookingsByMachine(UUID machineId) {
        return bookingRepository.findByMachineId(machineId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional
    public BookingResponse cancelBooking(UUID bookingId, UUID userId) {
        LaundryBooking booking = bookingRepository.findByIdWithDetails(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found with id: " + bookingId));

        if (!booking.getUser().getId().equals(userId)) {
            throw new IllegalArgumentException("You are not authorized to cancel this booking.");
        }

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new IllegalStateException("Booking is already cancelled.");
        }

        if (booking.getStatus() == BookingStatus.COMPLETED) {
            throw new IllegalStateException("Completed bookings cannot be cancelled.");
        }

        booking.setStatus(BookingStatus.CANCELLED);
        LaundryBooking updated = bookingRepository.save(booking);
        return mapToResponse(updated);
    }

    @Transactional
    public BookingResponse completeBooking(UUID bookingId, UUID userId) {
        LaundryBooking booking = bookingRepository.findByIdWithDetails(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found with id: " + bookingId));

        if (!booking.getUser().getId().equals(userId)) {
            throw new IllegalArgumentException("You are not authorized to complete this booking.");
        }

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new IllegalStateException("Cancelled bookings cannot be completed.");
        }

        booking.setStatus(BookingStatus.COMPLETED);
        LaundryBooking updated = bookingRepository.save(booking);
        return mapToResponse(updated);
    }

    @Transactional
    public BookingResponse rescheduleBooking(UUID bookingId, UUID userId, LocalDateTime newStartTime, LocalDateTime newEndTime) {
        if (newStartTime == null || newEndTime == null || !newStartTime.isBefore(newEndTime)) {
            throw new IllegalArgumentException("Booking start time must be strictly before end time.");
        }

        LaundryBooking booking = bookingRepository.findByIdWithDetails(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found with id: " + bookingId));

        if (!booking.getUser().getId().equals(userId)) {
            throw new IllegalArgumentException("You are not authorized to reschedule this booking.");
        }

        if (booking.getStatus() != BookingStatus.CONFIRMED) {
            throw new IllegalStateException("Only scheduled / confirmed bookings can be rescheduled.");
        }

        FacilityConfig config = facilityService.getOrCreateConfig();
        if (Boolean.FALSE.equals(config.getWaterAvailable())) {
            String reason = config.getWaterOutageReason() != null && !config.getWaterOutageReason().isBlank()
                    ? config.getWaterOutageReason()
                    : "Water supply is currently unavailable.";
            throw new IllegalStateException("Bookings suspended: " + reason);
        }

        List<LaundryBooking> conflicts = bookingRepository.findConflictingBookingsExcluding(
                booking.getMachine().getId(),
                booking.getId(),
                newStartTime,
                newEndTime
        );

        if (!conflicts.isEmpty()) {
            throw new IllegalStateException("Slot collision: Machine is already booked during this selected time window.");
        }

        booking.setStartTime(newStartTime);
        booking.setEndTime(newEndTime);
        LaundryBooking updated = bookingRepository.save(booking);
        return mapToResponse(updated);
    }

    @Transactional
    public BookingResponse adminForceCancel(UUID bookingId) {
        LaundryBooking booking = bookingRepository.findByIdWithDetails(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found with id: " + bookingId));

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new IllegalStateException("Booking is already cancelled.");
        }

        booking.setStatus(BookingStatus.CANCELLED);
        LaundryBooking updated = bookingRepository.save(booking);
        return mapToResponse(updated);
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getAllBookingsAdmin(BookingStatus status, UUID machineId, String floorBlock) {
        List<LaundryBooking> bookings;
        if (status == null && machineId == null && (floorBlock == null || floorBlock.isBlank())) {
            bookings = bookingRepository.findAllWithDetails();
        } else {
            bookings = bookingRepository.findAllWithFilters(status, machineId, floorBlock);
        }
        return bookings.stream()
                .map(this::mapToResponse)
                .toList();
    }

    private BookingResponse mapToResponse(LaundryBooking booking) {
        return BookingResponse.builder()
                .bookingId(booking.getId())
                .machineNumber(booking.getMachine().getMachineNumber())
                .floorBlock(booking.getMachine().getFloorBlock())
                .userEmail(booking.getUser().getEmail())
                .startTime(booking.getStartTime())
                .endTime(booking.getEndTime())
                .status(booking.getStatus() != null ? booking.getStatus() : BookingStatus.CONFIRMED)
                .checkedIn(booking.getCheckedIn())
                .checkedInAt(booking.getCheckedInAt())
                .build();
    }
}
