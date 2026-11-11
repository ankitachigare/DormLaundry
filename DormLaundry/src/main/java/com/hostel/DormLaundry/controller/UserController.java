package com.hostel.DormLaundry.controller;

import com.hostel.DormLaundry.dto.CreateUserRequest;
import com.hostel.DormLaundry.dto.MessageResponse;
import com.hostel.DormLaundry.dto.ResendOtpRequest;
import com.hostel.DormLaundry.dto.UserResponse;
import com.hostel.DormLaundry.dto.VerifyOtpRequest;
import com.hostel.DormLaundry.service.UserService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final UserService userService;

    @Autowired
    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/register")
    public ResponseEntity<UserResponse> registerUser(@Valid @RequestBody CreateUserRequest request) {
        UserResponse response = userService.registerUser(request);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @PostMapping("/login-otp")
    public ResponseEntity<MessageResponse> loginOtp(@Valid @RequestBody ResendOtpRequest request) {
        userService.sendLoginOtp(request.getEmail());
        return ResponseEntity.ok(new MessageResponse("A verification OTP has been dispatched to your college email."));
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<UserResponse> verifyOtp(@Valid @RequestBody VerifyOtpRequest request) {
        UserResponse response = userService.verifyOtp(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/resend-otp")
    public ResponseEntity<MessageResponse> resendOtp(@Valid @RequestBody ResendOtpRequest request) {
        userService.sendLoginOtp(request.getEmail());
        return ResponseEntity.ok(new MessageResponse("A new OTP has been dispatched to your email."));
    }

    @GetMapping
    public ResponseEntity<List<UserResponse>> getAllUsers() {
        List<UserResponse> users = userService.getAllUsers();
        return ResponseEntity.ok(users);
    }
}
