package com.hostel.DormLaundry.repository;

import com.hostel.DormLaundry.entity.Complaint;
import com.hostel.DormLaundry.entity.ComplaintStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ComplaintRepository extends JpaRepository<Complaint, UUID> {

    @Query("SELECT c FROM Complaint c JOIN FETCH c.user LEFT JOIN FETCH c.machine WHERE c.user.id = :userId ORDER BY c.createdAt DESC")
    List<Complaint> findByUserIdWithDetails(@Param("userId") UUID userId);

    @Query("SELECT c FROM Complaint c JOIN FETCH c.user LEFT JOIN FETCH c.machine ORDER BY c.createdAt DESC")
    List<Complaint> findAllWithDetails();

    @Query("SELECT c FROM Complaint c JOIN FETCH c.user LEFT JOIN FETCH c.machine WHERE c.status = :status ORDER BY c.createdAt DESC")
    List<Complaint> findByStatusWithDetails(@Param("status") ComplaintStatus status);

    @Query("SELECT c FROM Complaint c JOIN FETCH c.user LEFT JOIN FETCH c.machine WHERE c.id = :id")
    Optional<Complaint> findByIdWithDetails(@Param("id") UUID id);
}
