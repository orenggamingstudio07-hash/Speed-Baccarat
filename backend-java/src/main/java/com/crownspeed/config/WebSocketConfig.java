package com.crownspeed.config;

import com.crownspeed.document.User;
import com.crownspeed.repository.UserRepository;
import com.crownspeed.security.JwtService;
import com.crownspeed.security.UserPrincipal;
import com.crownspeed.service.BaccaratRoundService;
import io.jsonwebtoken.Claims;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.util.Arrays;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final BaccaratRoundService roundService;
    private final String allowedOriginsRaw;

    public WebSocketConfig(
        JwtService jwtService,
        UserRepository userRepository,
        BaccaratRoundService roundService,
        @Value("${app.cors.allowed-origins:http://localhost:5173}") String allowedOriginsRaw
    ) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.roundService = roundService;
        this.allowedOriginsRaw = allowedOriginsRaw;
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        registry.enableSimpleBroker("/topic", "/queue");
        registry.setApplicationDestinationPrefixes("/app");
        registry.setUserDestinationPrefix("/user");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        String[] origins = Arrays.stream(allowedOriginsRaw.split(","))
            .map(String::trim)
            .filter(s -> !s.isEmpty())
            .toArray(String[]::new);
        registry.addEndpoint("/ws")
            .setAllowedOriginPatterns(origins)
            .withSockJS();
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(new ChannelInterceptor() {
            @Override
            public Message<?> preSend(Message<?> message, MessageChannel channel) {
                StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
                if (accessor != null && StompCommand.CONNECT.equals(accessor.getCommand())) {
                    String authHeader = accessor.getFirstNativeHeader("Authorization");
                    if (authHeader != null && authHeader.startsWith("Bearer ")) {
                        try {
                            Claims claims = jwtService.parseAccessToken(authHeader.substring(7).trim());
                            User user = userRepository.findById(claims.getSubject()).orElse(null);
                            if (user != null && user.isActive()) {
                                UserPrincipal principal = new UserPrincipal(user);
                                accessor.setUser(new UsernamePasswordAuthenticationToken(
                                    principal, null, principal.getAuthorities()
                                ));
                            }
                        } catch (Exception ignored) {
                            // Unauthenticated public topic subscription allowed
                        }
                    }
                }
                return message;
            }
        });
    }

    @EventListener
    public void handleConnect(SessionConnectedEvent event) {
        roundService.incrementOnlinePlayers();
    }

    @EventListener
    public void handleDisconnect(SessionDisconnectEvent event) {
        roundService.decrementOnlinePlayers();
    }
}
