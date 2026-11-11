package com.hostel.DormLaundry.controller;

import com.hostel.DormLaundry.dto.*;
import com.hostel.DormLaundry.entity.BookingStatus;
import com.hostel.DormLaundry.service.BookingService;
import com.hostel.DormLaundry.service.FacilityService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {

    private final FacilityService facilityService;
    private final BookingService bookingService;

    @Autowired
    public AdminController(FacilityService facilityService, BookingService bookingService) {
        this.facilityService = facilityService;
        this.bookingService = bookingService;
    }

    // --- Facility Controls (Water Supply, Gender Policy, Quotas) ---

    @GetMapping("/config")
    public ResponseEntity<FacilityConfigResponse> getFacilityConfig() {
        return ResponseEntity.ok(facilityService.getConfigResponse());
    }

    @PutMapping("/config")
    public ResponseEntity<FacilityConfigResponse> updateFacilityConfig(@RequestBody FacilityConfigRequest request) {
        FacilityConfigResponse updated = facilityService.updateConfig(request);
        return ResponseEntity.ok(updated);
    }

    // --- Notice Board Controls ---

    @PostMapping("/notices")
    public ResponseEntity<NoticeResponse> createNotice(@Valid @RequestBody NoticeRequest request) {
        NoticeResponse response = facilityService.createNotice(request);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @DeleteMapping("/notices/{noticeId}")
    public ResponseEntity<MessageResponse> deactivateNotice(@PathVariable UUID noticeId) {
        facilityService.deactivateNotice(noticeId);
        return ResponseEntity.ok(new MessageResponse("Notice has been deactivated successfully."));
    }

    // --- Global Operations & Force-Release ---

    @GetMapping("/bookings")
    public ResponseEntity<List<BookingResponse>> getGlobalBookings(
            @RequestParam(required = false) BookingStatus status,
            @RequestParam(required = false) UUID machineId,
            @RequestParam(required = false) String floorBlock) {
        List<BookingResponse> bookings = bookingService.getAllBookingsAdmin(status, machineId, floorBlock);
        return ResponseEntity.ok(bookings);
    }

    @PatchMapping("/bookings/{bookingId}/force-cancel")
    public ResponseEntity<BookingResponse> forceCancelBooking(@PathVariable UUID bookingId) {
        BookingResponse response = bookingService.adminForceCancel(bookingId);
        return ResponseEntity.ok(response);
    }
}
