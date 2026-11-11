package com.hostel.DormLaundry.service;

import com.hostel.DormLaundry.dto.CreateUserRequest;
import com.hostel.DormLaundry.dto.UserResponse;
import com.hostel.DormLaundry.dto.VerifyOtpRequest;
import com.hostel.DormLaundry.entity.Gender;
import com.hostel.DormLaundry.entity.Role;
import com.hostel.DormLaundry.entity.User;
import com.hostel.DormLaundry.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final EmailService emailService;

    @Value("${app.auth.allowed-domain:pccoepune.org}")
    private String allowedDomain;

    private final SecureRandom secureRandom = new SecureRandom();

    @Autowired
    public UserService(UserRepository userRepository, EmailService emailService) {
        this.userRepository = userRepository;
        this.emailService = emailService;
    }

    @Transactional
    public UserResponse registerUser(CreateUserRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        String domainSuffix = "@" + allowedDomain.toLowerCase();

        if (!email.endsWith(domainSuffix)) {
            throw new IllegalArgumentException("Registration denied. You must use your college email ending with " + domainSuffix);
        }

        Gender userGender = request.getGender() != null ? request.getGender() : Gender.OTHER;

        Optional<User> existingUserOpt = userRepository.findByEmail(email);
        if (existingUserOpt.isPresent()) {
            User existing = existingUserOpt.get();
            String otp = String.format("%06d", secureRandom.nextInt(1_000_000));
            existing.setFullName(request.getFullName().trim());
            if (request.getRoomNumber() != null && !request.getRoomNumber().isBlank()) {
                existing.setRoomNumber(request.getRoomNumber().trim());
            }
            existing.setGender(userGender);
            existing.setOtpCode(otp);
            existing.setOtpExpiry(LocalDateTime.now().plusMinutes(10));

            User updated = userRepository.save(existing);
            emailService.sendOtpEmail(updated.getEmail(), otp);
            return mapToResponse(updated);
        }

        String otp = String.format("%06d", secureRandom.nextInt(1_000_000));
        LocalDateTime expiry = LocalDateTime.now().plusMinutes(10);

        User user = User.builder()
                .fullName(request.getFullName().trim())
                .email(email)
                .roomNumber(request.getRoomNumber())
                .gender(userGender)
                .role(Role.STUDENT)
                .isVerified(false)
                .otpCode(otp)
                .otpExpiry(expiry)
                .build();

        User saved = userRepository.save(user);
        emailService.sendOtpEmail(saved.getEmail(), otp);

        return mapToResponse(saved);
    }

    @Transactional
    public void sendLoginOtp(String email) {
        String sanitizedEmail = email.trim().toLowerCase();
        String domainSuffix = "@" + allowedDomain.toLowerCase();

        if (!sanitizedEmail.endsWith(domainSuffix)) {
            throw new IllegalArgumentException("Access denied. You must use your college email ending with " + domainSuffix);
        }

        User user = userRepository.findByEmail(sanitizedEmail)
                .orElseThrow(() -> new IllegalArgumentException("No account registered with " + sanitizedEmail + ". Please click 'New Registration' to register first."));

        String otp = String.format("%06d", secureRandom.nextInt(1_000_000));
        user.setOtpCode(otp);
        user.setOtpExpiry(LocalDateTime.now().plusMinutes(10));
        userRepository.save(user);

        emailService.sendOtpEmail(user.getEmail(), otp);
    }

    @Transactional
    public UserResponse verifyOtp(VerifyOtpRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found with email: " + email));

        if (user.getOtpCode() == null || !user.getOtpCode().equals(request.getOtp().trim())) {
            throw new IllegalArgumentException("Invalid OTP code provided.");
        }

        if (user.getOtpExpiry() == null || LocalDateTime.now().isAfter(user.getOtpExpiry())) {
            throw new IllegalStateException("OTP has expired. Please request a new one.");
        }

        user.setIsVerified(true);
        user.setOtpCode(null);
        user.setOtpExpiry(null);

        User verifiedUser = userRepository.save(user);
        return mapToResponse(verifiedUser);
    }

    @Transactional
    public void resendOtp(String email) {
        sendLoginOtp(email);
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream()
                .map(this::mapToResponse)
                .toList();
    }

    private UserResponse mapToResponse(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .roomNumber(user.getRoomNumber())
                .gender(user.getGender())
                .role(user.getRole())
                .isVerified(user.getIsVerified())
                .build();
    }
}
