package com.hostel.DormLaundry.service;

import com.hostel.DormLaundry.dto.FacilityConfigRequest;
import com.hostel.DormLaundry.dto.FacilityConfigResponse;
import com.hostel.DormLaundry.dto.NoticeRequest;
import com.hostel.DormLaundry.dto.NoticeResponse;
import com.hostel.DormLaundry.entity.FacilityConfig;
import com.hostel.DormLaundry.entity.GenderPolicy;
import com.hostel.DormLaundry.entity.Notice;
import com.hostel.DormLaundry.repository.FacilityConfigRepository;
import com.hostel.DormLaundry.repository.NoticeRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class FacilityService {

    public static final String DEFAULT_CONFIG_KEY = "DEFAULT";

    private final FacilityConfigRepository configRepository;
    private final NoticeRepository noticeRepository;

    @Autowired
    public FacilityService(FacilityConfigRepository configRepository, NoticeRepository noticeRepository) {
        this.configRepository = configRepository;
        this.noticeRepository = noticeRepository;
    }

    @Transactional
    public FacilityConfig getOrCreateConfig() {
        return configRepository.findById(DEFAULT_CONFIG_KEY)
                .orElseGet(() -> configRepository.save(FacilityConfig.builder()
                        .configKey(DEFAULT_CONFIG_KEY)
                        .waterAvailable(true)
                        .genderPolicy(GenderPolicy.ALL)
                        .maxWeeklyBookings(3)
                        .build()));
    }

    @Transactional(readOnly = true)
    public FacilityConfigResponse getConfigResponse() {
        FacilityConfig config = configRepository.findById(DEFAULT_CONFIG_KEY)
                .orElseGet(() -> FacilityConfig.builder()
                        .configKey(DEFAULT_CONFIG_KEY)
                        .waterAvailable(true)
                        .genderPolicy(GenderPolicy.ALL)
                        .maxWeeklyBookings(3)
                        .build());
        return mapToConfigResponse(config);
    }

    @Transactional
    public FacilityConfigResponse updateConfig(FacilityConfigRequest request) {
        FacilityConfig config = getOrCreateConfig();

        if (request.getWaterAvailable() != null) {
            config.setWaterAvailable(request.getWaterAvailable());
        }
        if (request.getWaterOutageReason() != null) {
            config.setWaterOutageReason(request.getWaterOutageReason());
        }
        if (request.getGenderPolicy() != null) {
            config.setGenderPolicy(request.getGenderPolicy());
        }
        if (request.getGenderPolicyMessage() != null) {
            config.setGenderPolicyMessage(request.getGenderPolicyMessage());
        }
        if (request.getMaxWeeklyBookings() != null) {
            if (request.getMaxWeeklyBookings() < 1) {
                throw new IllegalArgumentException("Max weekly bookings must be at least 1");
            }
            config.setMaxWeeklyBookings(request.getMaxWeeklyBookings());
        }

        FacilityConfig saved = configRepository.save(config);
        return mapToConfigResponse(saved);
    }

    @Transactional
    public NoticeResponse createNotice(NoticeRequest request) {
        Notice notice = Notice.builder()
                .title(request.getTitle().trim())
                .content(request.getContent().trim())
                .isActive(true)
                .build();
        Notice saved = noticeRepository.save(notice);
        return mapToNoticeResponse(saved);
    }

    @Transactional
    public void deactivateNotice(UUID noticeId) {
        Notice notice = noticeRepository.findById(noticeId)
                .orElseThrow(() -> new IllegalArgumentException("Notice not found with id: " + noticeId));
        notice.setIsActive(false);
        noticeRepository.save(notice);
    }

    @Transactional(readOnly = true)
    public List<NoticeResponse> getActiveNotices() {
        return noticeRepository.findByIsActiveTrueOrderByCreatedAtDesc().stream()
                .map(this::mapToNoticeResponse)
                .toList();
    }

    private FacilityConfigResponse mapToConfigResponse(FacilityConfig config) {
        return FacilityConfigResponse.builder()
                .waterAvailable(config.getWaterAvailable())
                .waterOutageReason(config.getWaterOutageReason())
                .genderPolicy(config.getGenderPolicy())
                .genderPolicyMessage(config.getGenderPolicyMessage())
                .maxWeeklyBookings(config.getMaxWeeklyBookings())
                .updatedAt(config.getUpdatedAt())
                .build();
    }

    private NoticeResponse mapToNoticeResponse(Notice notice) {
        return NoticeResponse.builder()
                .id(notice.getId())
                .title(notice.getTitle())
                .content(notice.getContent())
                .isActive(notice.getIsActive())
                .createdAt(notice.getCreatedAt())
                .build();
    }
}
