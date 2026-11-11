package com.hostel.DormLaundry.controller;

import com.hostel.DormLaundry.dto.BookingRequest;
import com.hostel.DormLaundry.dto.BookingResponse;
import com.hostel.DormLaundry.service.BookingService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/bookings")
public class BookingController {

    private final BookingService bookingService;

    @Autowired
    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping
    public ResponseEntity<BookingResponse> bookSlot(@Valid @RequestBody BookingRequest request) {
        BookingResponse response = bookingService.createBooking(request);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @PostMapping("/{bookingId}/check-in")
    public ResponseEntity<BookingResponse> checkIn(
            @PathVariable UUID bookingId,
            @RequestParam UUID userId) {
        BookingResponse response = bookingService.checkIn(bookingId, userId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<BookingResponse>> getBookingsByUser(@PathVariable UUID userId) {
        List<BookingResponse> responses = bookingService.getBookingsByUser(userId);
        return ResponseEntity.ok(responses);
    }

    @GetMapping("/machine/{machineId}")
    public ResponseEntity<List<BookingResponse>> getBookingsByMachine(@PathVariable UUID machineId) {
        List<BookingResponse> responses = bookingService.getBookingsByMachine(machineId);
        return ResponseEntity.ok(responses);
    }

    @PatchMapping("/{bookingId}/cancel")
    public ResponseEntity<BookingResponse> cancelBooking(
            @PathVariable UUID bookingId,
            @RequestParam UUID userId) {
        BookingResponse response = bookingService.cancelBooking(bookingId, userId);
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/{bookingId}/reschedule")
    public ResponseEntity<BookingResponse> rescheduleBooking(
            @PathVariable UUID bookingId,
            @RequestParam UUID userId,
            @RequestParam @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE_TIME) java.time.LocalDateTime startTime,
            @RequestParam @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE_TIME) java.time.LocalDateTime endTime) {
        BookingResponse response = bookingService.rescheduleBooking(bookingId, userId, startTime, endTime);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{bookingId}/complete")
    public ResponseEntity<BookingResponse> completeBooking(
            @PathVariable UUID bookingId,
            @RequestParam UUID userId) {
        BookingResponse response = bookingService.completeBooking(bookingId, userId);
        return ResponseEntity.ok(response);
    }
}
