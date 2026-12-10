package com.crownspeed.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestClient;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@Service
public class OperationsClientService {

    private static final Logger log = LoggerFactory.getLogger(OperationsClientService.class);
    private static final Set<String> RETRYABLE_CODES = Set.of("ERR-0020", "ERR-0021");
    private static final Set<String> SESSION_EXPIRED_CODES = Set.of("ERR-0011", "ERR-0012", "ERR-0013");

    public record OperationsWalletResult(
        boolean status,
        long balanceMinor,
        boolean sessionExpired,
        boolean retryable,
        String errorCode,
        String errorMessage
    ) {
        public OperationsWalletResult(boolean status, long balanceMinor) {
            this(status, balanceMinor, false, false, null, null);
        }
    }

    private final boolean enabled;
    private final String apiUrl;
    private final String internalServiceKey;
    private final RestClient restClient;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public OperationsClientService(
        @Value("${app.operations.enabled:false}") boolean enabled,
        @Value("${app.operations.api-url:}") String apiUrl,
        @Value("${app.operations.internal-service-key:}") String internalServiceKey
    ) {
        this.enabled = enabled;
        this.apiUrl = apiUrl == null ? "" : apiUrl.replaceAll("/+$", "");
        this.internalServiceKey = internalServiceKey == null ? "" : internalServiceKey;
        this.restClient = RestClient.builder().build();
    }

    public boolean isEnabled() {
        return enabled && !apiUrl.isBlank();
    }

    /**
     * 2051: POST /api/v1/wallet/balance with X-Internal-Key.
     */
    public Optional<OperationsWalletResult> fetchInitialBalance(String token, String partnerCode) {
        if (!isEnabled() || token == null || token.isBlank()) {
            return Optional.empty();
        }
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("token", token);
        payload.put("partner_code", partnerCode == null ? "" : partnerCode);

        return executeWithIdempotentRetry("/api/v1/wallet/balance", payload, 2);
    }

    /**
     * 2052: POST /api/v1/wallet/credit-transfer with X-Internal-Key.
     * Retries transient network/502/ERR-0020/ERR-0021 errors using the EXACT same tranId.
     */
    public Optional<OperationsWalletResult> creditTransfer(
        String token,
        String partnerCode,
        String gid,
        String userId,
        long bet,
        long win,
        String gameType,
        String tranId,
        int ttype,
        String roundId
    ) {
        if (!isEnabled() || token == null || token.isBlank()) {
            return Optional.empty();
        }
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("token", token);
        if (partnerCode != null && !partnerCode.isBlank()) {
            payload.put("partner_code", partnerCode);
        }
        if (userId != null && !userId.isBlank()) {
            payload.put("user_id", userId);
        }
        payload.put("gid", parseGid(gid));
        payload.put("bet", bet);
        payload.put("win", win);
        payload.put("game_type", gameType == null ? "spin" : gameType);
        payload.put("tranid", tranId);
        payload.put("ttype", ttype);
        payload.put("roundid", roundId);

        return executeWithIdempotentRetry("/api/v1/wallet/credit-transfer", payload, 3);
    }

    public Optional<OperationsWalletResult> creditTransfer(
        String token,
        String partnerCode,
        String gid,
        long bet,
        long win,
        String gameType,
        String tranId,
        int ttype,
        String roundId
    ) {
        return creditTransfer(token, partnerCode, gid, null, bet, win, gameType, tranId, ttype, roundId);
    }

    private Optional<OperationsWalletResult> executeWithIdempotentRetry(
        String path,
        Map<String, Object> payload,
        int maxAttempts
    ) {
        OperationsWalletResult lastResult = null;
        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                Map<String, Object> body = restClient.post()
                    .uri(apiUrl + path)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Internal-Key", internalServiceKey)
                    .body(payload)
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});

                Optional<OperationsWalletResult> parsed = parseWalletResponse(body);
                if (parsed.isPresent()) {
                    OperationsWalletResult res = parsed.get();
                    if (!res.retryable() || attempt == maxAttempts) {
                        return parsed;
                    }
                    lastResult = res;
                }
            } catch (HttpStatusCodeException httpEx) {
                int code = httpEx.getStatusCode().value();
                Map<String, Object> errBody = parseJsonSafe(httpEx.getResponseBodyAsString());
                Optional<OperationsWalletResult> parsedErr = parseWalletResponse(errBody);

                if (code == 400 && parsedErr.isPresent() && !parsedErr.get().retryable()) {
                    return parsedErr;
                }
                if ((code == 502 || code == 503 || code == 504 || (parsedErr.isPresent() && parsedErr.get().retryable()))
                    && attempt < maxAttempts) {
                    log.warn("Retryable operations error ({}) on {} attempt {}/{}, retrying with same tranid", code, path, attempt, maxAttempts);
                } else {
                    if (parsedErr.isPresent()) return parsedErr;
                    return Optional.of(new OperationsWalletResult(false, 0L, code == 401 || code == 403, code >= 500, "HTTP_" + code, httpEx.getMessage()));
                }
            } catch (Exception ex) {
                log.warn("Operations network/timeout on {} attempt {}/{}: {}", path, attempt, maxAttempts, ex.getMessage());
                if (attempt == maxAttempts) {
                    return Optional.ofNullable(lastResult);
                }
            }

            try {
                Thread.sleep(350L * attempt);
            } catch (InterruptedException ie) {
                Thread.currentThread().interrupt();
                break;
            }
        }
        return Optional.ofNullable(lastResult);
    }

    private Map<String, Object> parseJsonSafe(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            return objectMapper.readValue(raw, new TypeReference<>() {});
        } catch (Exception ignored) {
            return null;
        }
    }

    private Object parseGid(String gid) {
        if (gid == null || gid.isBlank()) return 0;
        try {
            return Long.parseLong(gid.trim());
        } catch (NumberFormatException ignored) {
            return gid.trim();
        }
    }

    private Optional<OperationsWalletResult> parseWalletResponse(Map<String, Object> body) {
        if (body == null) return Optional.empty();
        boolean status = Boolean.TRUE.equals(body.get("status"));
        String errCode = extractCode(body);
        boolean sessionExpired = errCode != null && SESSION_EXPIRED_CODES.contains(errCode);
        boolean retryable = errCode != null && RETRYABLE_CODES.contains(errCode);

        Object msg = body.get("message");
        if (msg == null) msg = body.get("balanceMinor");
        if (msg == null) msg = body.get("balance");

        if (!status) {
            String errMsg = msg != null ? String.valueOf(msg) : "Operator wallet refused transaction.";
            return Optional.of(new OperationsWalletResult(false, 0L, sessionExpired, retryable, errCode, errMsg));
        }

        long balanceMinor = 0L;
        if (msg instanceof Number num) {
            balanceMinor = Math.round(num.doubleValue());
        } else if (msg != null) {
            try {
                balanceMinor = Math.round(Double.parseDouble(String.valueOf(msg).trim()));
            } catch (NumberFormatException ignored) {
                return Optional.empty();
            }
        }
        return Optional.of(new OperationsWalletResult(true, balanceMinor, false, false, null, null));
    }

    private String extractCode(Map<String, Object> body) {
        Object code = body.get("code");
        if (code == null) code = body.get("errorCode");
        if (code == null) code = body.get("error_code");
        if (code != null) return String.valueOf(code).trim().toUpperCase();
        Object msg = body.get("message");
        if (msg != null) {
            String s = String.valueOf(msg).toUpperCase();
            for (String c : SESSION_EXPIRED_CODES) {
                if (s.contains(c)) return c;
            }
            for (String c : RETRYABLE_CODES) {
                if (s.contains(c)) return c;
            }
        }
        return null;
    }
}
