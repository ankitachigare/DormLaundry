package com.hostel.DormLaundry.service;

import com.hostel.DormLaundry.entity.BookingStatus;
import com.hostel.DormLaundry.entity.LaundryBooking;
import com.hostel.DormLaundry.repository.LaundryBookingRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Component
public class BookingLifecycleScheduler {

    private static final Logger log = LoggerFactory.getLogger(BookingLifecycleScheduler.class);

    private final LaundryBookingRepository bookingRepository;

    @Autowired
    public BookingLifecycleScheduler(LaundryBookingRepository bookingRepository) {
        this.bookingRepository = bookingRepository;
    }

    /**
     * Runs every 60 seconds (60,000 ms).
     * 1. Auto-cancels no-show bookings where the resident did not check in within 10 minutes of start time.
     * 2. Auto-completes bookings whose end time has passed.
     * 3. Transitions checked-in CONFIRMED bookings to IN_PROGRESS when start time arrives.
     */
    @Scheduled(fixedRate = 60000)
    @Transactional
    public void processBookingLifecycle() {
        LocalDateTime now = LocalDateTime.now();

        // 1. Grace Period: 10 minutes past startTime without check-in
        LocalDateTime graceCutoff = now.minusMinutes(10);
        List<LaundryBooking> noShows = bookingRepository.findNoShowBookings(graceCutoff);
        for (LaundryBooking booking : noShows) {
            log.warn("Auto-cancelling no-show booking ID: {} (Washer: {}, User: {}) - 10-minute grace period expired.",
                    booking.getId(), booking.getMachine().getMachineNumber(), booking.getUser().getEmail());
            booking.setStatus(BookingStatus.CANCELLED);
            bookingRepository.save(booking);
        }

        // 2. Auto-Complete finished wash cycles:
        List<LaundryBooking> finished = bookingRepository.findFinishedBookings(now);
        for (LaundryBooking booking : finished) {
            log.info("Auto-completing finished booking ID: {} (Washer: {}) - cycle ended at {}.",
                    booking.getId(), booking.getMachine().getMachineNumber(), booking.getEndTime());
            booking.setStatus(BookingStatus.COMPLETED);
            bookingRepository.save(booking);
        }

        // 3. Auto-start checked-in bookings when slot time arrives:
        List<LaundryBooking> readyToStart = bookingRepository.findReadyToStartBookings(now);
        for (LaundryBooking booking : readyToStart) {
            booking.setStatus(BookingStatus.IN_PROGRESS);
            bookingRepository.save(booking);
        }
    }
}
