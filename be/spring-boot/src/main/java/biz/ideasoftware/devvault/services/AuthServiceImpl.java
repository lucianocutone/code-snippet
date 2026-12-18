package biz.ideasoftware.devvault.services;

import biz.ideasoftware.devvault.interfaces.AuthInterface;
import biz.ideasoftware.devvault.interfaces.UserDao;
import biz.ideasoftware.devvault.models.LoginResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

@Service
public class AuthServiceImpl implements AuthInterface {

    private final UserDao userDao;
    private final PasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;
    private final Duration expiration;

    public AuthServiceImpl(
            UserDao userDao,
            PasswordEncoder passwordEncoder,
            JwtEncoder jwtEncoder,
            @Value("${devvault.jwt.expiration-minutes}") long expirationMinutes) {
        this.userDao = userDao;
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
        this.expiration = Duration.ofMinutes(expirationMinutes);
    }

    @Override
    public Optional<LoginResponse> login(String username, String password) {
        return userDao.findByUsername(username)
                .filter(u -> passwordEncoder.matches(password, u.getPassword()))
                .map(u -> new LoginResponse(createToken(u.getUsername(), u.getId()), u));
    }

    private String createToken(String username, int userId) {
        Instant now = Instant.now();
        JwtClaimsSet claims =
                JwtClaimsSet.builder()
                        .issuer("devvault")
                        .subject(username)
                        .claim("uid", userId)
                        .issuedAt(now)
                        .expiresAt(now.plus(expiration))
                        .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }
}
