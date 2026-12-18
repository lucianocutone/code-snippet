package biz.ideasoftware.devvault.models;

import com.fasterxml.jackson.annotation.JsonProperty;

public class User {

    int id;
    String username;
    String email;
    String displayName;

    // hash BCrypt: letto da db.json ma mai serializzato nelle risposte
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    String password;

    public int getId() {
        return id;
    }

    public void setId(int id) {
        this.id = id;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getDisplayName() {
        return displayName;
    }

    public void setDisplayName(String displayName) {
        this.displayName = displayName;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }
}
