package com.hostel.DormLaundry.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    @Value("${app.mail.api-key:}")
    private String mailApiKey;

    @Value("${app.mail.sender-email:onboarding@resend.dev}")
    private String senderEmail;

    private final RestClient restClient;

    public EmailService() {
        this.restClient = RestClient.builder()
                .baseUrl("https://api.resend.com")
                .build();
    }

    public void sendOtpEmail(String recipientEmail, String otp) {
        // ALWAYS print unbuffered directly to stdout & stderr console for development/testing
        System.out.println();
        System.out.println("*************************************************************");
        System.out.println("***                                                       ***");
        System.out.println("***              DORMLAUNDRY OTP VERIFICATION             ***");
        System.out.println("***                                                       ***");
        System.out.println("***   STUDENT EMAIL    : " + recipientEmail);
        System.out.println("***   VERIFICATION OTP : [  " + otp + "  ]");
        System.out.println("***   STATUS           : ACTIVE (VALID FOR 10 MINS)       ***");
        System.out.println("***                                                       ***");
        System.out.println("*************************************************************");
        System.out.println();
        System.out.flush();

        System.err.println("\n>>> [DORMLAUNDRY TERMINAL OTP CODE]: " + otp + " (for " + recipientEmail + ") <<<\n");
        System.err.flush();

        log.warn(">>> [OTP CODE FOR {}]: {}", recipientEmail, otp);

        boolean isLiveKey = mailApiKey != null
                && !mailApiKey.isBlank()
                && mailApiKey.startsWith("re_")
                && !mailApiKey.contains("dummy")
                && !mailApiKey.contains("test");

        if (!isLiveKey) {
            log.info("LOCAL DEV MODE: No live Resend API key configured. Use console OTP above.");
            return;
        }

        Map<String, Object> payload = Map.of(
                "from", senderEmail,
                "to", List.of(recipientEmail),
                "subject", "DormLaundry - Verify Your Account",
                "html", "<div style='font-family: Arial, sans-serif; padding: 20px;'>"
                        + "<h2>Welcome to DormLaundry!</h2>"
                        + "<p>Your 6-digit verification code is:</p>"
                        + "<h1 style='color: #2563eb; letter-spacing: 5px;'>" + otp + "</h1>"
                        + "<p>This code expires in 10 minutes.</p>"
                        + "</div>"
        );

        try {
            restClient.post()
                    .uri("/emails")
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + mailApiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .toBodilessEntity();

            log.info("Successfully dispatched OTP email via Resend to {}", recipientEmail);
        } catch (Exception e) {
            log.warn("Resend email dispatch notice (using console OTP): {}", e.getMessage());
        }
    }
}
