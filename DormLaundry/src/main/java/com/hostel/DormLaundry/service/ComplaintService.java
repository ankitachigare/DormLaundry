package com.hostel.DormLaundry.service;

import com.hostel.DormLaundry.dto.ComplaintResponse;
import com.hostel.DormLaundry.dto.CreateComplaintRequest;
import com.hostel.DormLaundry.dto.UpdateComplaintStatusRequest;
import com.hostel.DormLaundry.entity.Complaint;
import com.hostel.DormLaundry.entity.ComplaintStatus;
import com.hostel.DormLaundry.entity.LaundryMachine;
import com.hostel.DormLaundry.entity.User;
import com.hostel.DormLaundry.repository.ComplaintRepository;
import com.hostel.DormLaundry.repository.LaundryMachineRepository;
import com.hostel.DormLaundry.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class ComplaintService {

    private static final Logger log = LoggerFactory.getLogger(ComplaintService.class);

    private final ComplaintRepository complaintRepository;
    private final UserRepository userRepository;
    private final LaundryMachineRepository machineRepository;

    @Autowired
    public ComplaintService(ComplaintRepository complaintRepository,
                            UserRepository userRepository,
                            LaundryMachineRepository machineRepository) {
        this.complaintRepository = complaintRepository;
        this.userRepository = userRepository;
        this.machineRepository = machineRepository;
    }

    @Transactional
    public ComplaintResponse createComplaint(CreateComplaintRequest request) {
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new IllegalArgumentException("User not found with ID: " + request.getUserId()));

        LaundryMachine machine = null;
        if (request.getMachineId() != null) {
            machine = machineRepository.findById(request.getMachineId())
                    .orElse(null);
        }

        Complaint complaint = Complaint.builder()
                .user(user)
                .machine(machine)
                .category(request.getCategory())
                .title(request.getTitle())
                .description(request.getDescription())
                .status(ComplaintStatus.OPEN)
                .build();

        Complaint saved = complaintRepository.save(complaint);
        log.info("New complaint created with ID: {} by user: {}", saved.getId(), user.getEmail());
        return ComplaintResponse.fromEntity(saved);
    }

    @Transactional(readOnly = true)
    public List<ComplaintResponse> getComplaintsByUser(UUID userId) {
        return complaintRepository.findByUserIdWithDetails(userId).stream()
                .map(ComplaintResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ComplaintResponse> getAllComplaints(ComplaintStatus status) {
        List<Complaint> list = (status != null)
                ? complaintRepository.findByStatusWithDetails(status)
                : complaintRepository.findAllWithDetails();

        return list.stream()
                .map(ComplaintResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional
    public ComplaintResponse updateStatus(UUID complaintId, UpdateComplaintStatusRequest request) {
        Complaint complaint = complaintRepository.findByIdWithDetails(complaintId)
                .orElseThrow(() -> new IllegalArgumentException("Complaint not found with ID: " + complaintId));

        complaint.setStatus(request.getStatus());
        if (request.getAdminRemarks() != null) {
            complaint.setAdminRemarks(request.getAdminRemarks());
        }

        if (request.getStatus() == ComplaintStatus.RESOLVED || request.getStatus() == ComplaintStatus.DISMISSED) {
            complaint.setResolvedAt(LocalDateTime.now());
        } else {
            complaint.setResolvedAt(null);
        }

        Complaint updated = complaintRepository.save(complaint);
        log.info("Complaint {} status updated to {} with remarks: {}",
                complaintId, request.getStatus(), request.getAdminRemarks());
        return ComplaintResponse.fromEntity(updated);
    }
}
