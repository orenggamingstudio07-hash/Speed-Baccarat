package com.crownspeed.repository;

import com.crownspeed.document.User;
import com.crownspeed.enums.Role;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface UserRepository extends MongoRepository<User, String> {
    Optional<User> findByEmailIgnoreCase(String email);
    Optional<User> findByUsernameIgnoreCase(String username);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByUsernameIgnoreCase(String username);
    long countByRole(Role role);
    long countByRoleAndActiveTrue(Role role);
    Page<User> findByRoleOrderByCreatedAtDesc(Role role, Pageable pageable);
}
