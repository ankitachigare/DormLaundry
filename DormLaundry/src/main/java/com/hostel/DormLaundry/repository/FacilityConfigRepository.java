package com.hostel.DormLaundry.repository;

import com.hostel.DormLaundry.entity.FacilityConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface FacilityConfigRepository extends JpaRepository<FacilityConfig, String> {
}
