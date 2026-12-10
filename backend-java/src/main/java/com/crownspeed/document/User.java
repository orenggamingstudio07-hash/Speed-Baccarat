package com.crownspeed.document;

import com.crownspeed.enums.Role;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.Version;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "users")
public class User {

    @Id
    private String id;

    @Indexed(unique = true)
    private String username;

    @Indexed(unique = true)
    private String email;

    private String passwordHash;
    private String displayName;
    private Role role;
    private long walletBalanceMinor;

    @Version
    private long walletVersion;

    private boolean active = true;
    private String operatorToken;
    private String partnerCode;
    private String operatorGid;
    private String operatorUserId;
    private String extsess;
    private String currency;
    private Instant createdAt;
    private Instant updatedAt;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

    public String getDisplayName() { return displayName; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }

    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }

    public long getWalletBalanceMinor() { return walletBalanceMinor; }
    public void setWalletBalanceMinor(long walletBalanceMinor) { this.walletBalanceMinor = walletBalanceMinor; }

    public long getWalletVersion() { return walletVersion; }
    public void setWalletVersion(long walletVersion) { this.walletVersion = walletVersion; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }

    public String getOperatorToken() { return operatorToken; }
    public void setOperatorToken(String operatorToken) { this.operatorToken = operatorToken; }

    public String getPartnerCode() { return partnerCode; }
    public void setPartnerCode(String partnerCode) { this.partnerCode = partnerCode; }

    public String getOperatorGid() { return operatorGid; }
    public void setOperatorGid(String operatorGid) { this.operatorGid = operatorGid; }

    public String getOperatorUserId() { return operatorUserId; }
    public void setOperatorUserId(String operatorUserId) { this.operatorUserId = operatorUserId; }

    public String getExtsess() { return extsess; }
    public void setExtsess(String extsess) { this.extsess = extsess; }

    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
