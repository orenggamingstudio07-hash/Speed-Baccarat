package com.crownspeed.service;

import com.crownspeed.document.AdminAuditLog;
import com.crownspeed.repository.AdminAuditLogRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Service
public class AuditService {

    private final AdminAuditLogRepository auditLogRepository;
    private final ObjectMapper objectMapper;

    public AuditService(AdminAuditLogRepository auditLogRepository, ObjectMapper objectMapper) {
        this.auditLogRepository = auditLogRepository;
        this.objectMapper = objectMapper;
    }

    public void log(String adminId, String adminUsername, String action, String entityType, String entityId, Object previousValue, Object newValue) {
        AdminAuditLog entry = new AdminAuditLog();
        entry.setAdminId(adminId);
        entry.setAdminUsername(adminUsername);
        entry.setAction(action);
        entry.setEntityType(entityType);
        entry.setEntityId(entityId);
        entry.setPreviousValue(serialize(previousValue));
        entry.setNewValue(serialize(newValue));
        entry.setCreatedAt(Instant.now());
        auditLogRepository.save(entry);
    }

    private String serialize(Object value) {
        if (value == null) return null;
        if (value instanceof String s) return s;
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            return String.valueOf(value);
        }
    }
}
