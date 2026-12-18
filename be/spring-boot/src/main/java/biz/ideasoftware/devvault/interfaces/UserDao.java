package biz.ideasoftware.devvault.interfaces;

import biz.ideasoftware.devvault.models.User;
import java.util.Optional;

public interface UserDao {

    Optional<User> findByUsername(String username);
}
