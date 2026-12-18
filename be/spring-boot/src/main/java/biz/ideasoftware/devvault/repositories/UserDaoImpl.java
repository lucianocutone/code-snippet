package biz.ideasoftware.devvault.repositories;

import biz.ideasoftware.devvault.interfaces.UserDao;
import biz.ideasoftware.devvault.models.User;
import java.util.List;
import java.util.Optional;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class UserDaoImpl implements UserDao {

    private final RestClient restClient;

    public UserDaoImpl(RestClient.Builder builder) {
        this.restClient =
                builder.baseUrl("http://localhost:3000")
                        .defaultHeader("Accept", "application/json")
                        .build();
    }

    @Override
    public Optional<User> findByUsername(String username) {
        List<User> users =
                restClient
                        .get()
                        .uri("/users?username={username}", username)
                        .retrieve()
                        .body(new ParameterizedTypeReference<List<User>>() {});
        // json-server filtra per uguaglianza, ma ricontrolliamo per sicurezza
        return users == null
                ? Optional.empty()
                : users.stream().filter(u -> username.equals(u.getUsername())).findFirst();
    }
}
