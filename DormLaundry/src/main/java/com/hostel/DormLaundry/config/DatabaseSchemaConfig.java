package com.hostel.DormLaundry.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Configuration;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.Statement;

@Configuration
public class DatabaseSchemaConfig {

    private static final Logger log = LoggerFactory.getLogger(DatabaseSchemaConfig.class);

    public DatabaseSchemaConfig(DataSource dataSource) {
        log.info("Checking and patching database schema for existing rows...");
        try (Connection conn = dataSource.getConnection();
             Statement stmt = conn.createStatement()) {

            // 1. Patch laundry_bookings.checked_in & checked_in_at
            stmt.execute("ALTER TABLE IF EXISTS laundry_bookings ADD COLUMN IF NOT EXISTS checked_in boolean DEFAULT false;");
            stmt.execute("UPDATE laundry_bookings SET checked_in = false WHERE checked_in IS NULL;");
            stmt.execute("ALTER TABLE IF EXISTS laundry_bookings ADD COLUMN IF NOT EXISTS checked_in_at timestamp;");

            // 2. Patch users.gender & users.role
            stmt.execute("ALTER TABLE IF EXISTS users ADD COLUMN IF NOT EXISTS gender varchar(20) DEFAULT 'OTHER';");
            stmt.execute("UPDATE users SET gender = 'OTHER' WHERE gender IS NULL;");

            stmt.execute("ALTER TABLE IF EXISTS users ADD COLUMN IF NOT EXISTS role varchar(20) DEFAULT 'STUDENT';");
            stmt.execute("UPDATE users SET role = 'STUDENT' WHERE role IS NULL;");

            log.info("Database schema patch applied successfully!");
        } catch (Exception e) {
            log.warn("Database schema patch notice: {}", e.getMessage());
        }
    }
}
