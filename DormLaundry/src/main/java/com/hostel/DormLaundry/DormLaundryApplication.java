package com.hostel.DormLaundry;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class DormLaundryApplication {

	public static void main(String[] args) {
		SpringApplication.run(DormLaundryApplication.class, args);
	}

}
