package biz.ideasoftware.devvault.interfaces;

import biz.ideasoftware.devvault.models.LoginResponse;
import java.util.Optional;

public interface AuthInterface {

    /** Restituisce token e utente se le credenziali sono valide, altrimenti vuoto. */
    Optional<LoginResponse> login(String username, String password);
}
