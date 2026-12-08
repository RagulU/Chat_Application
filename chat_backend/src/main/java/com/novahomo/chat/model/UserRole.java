package com.novahomo.chat.model;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum UserRole {
    ADMIN("admin"),
    TL("tl"),
    EMPLOYEE("employee"),
    INTERN("intern"),
    MODERATOR("moderator");

    private final String value;

    UserRole(String value) {
        this.value = value;
    }

    @JsonValue
    public String getValue() {
        return value;
    }

    @JsonCreator
    public static UserRole fromValue(String value) {
        if (value == null) return EMPLOYEE;
        String trimmed = value.trim();
        if ("team leader".equalsIgnoreCase(trimmed)
                || "team_leader".equalsIgnoreCase(trimmed)
                || "team-leader".equalsIgnoreCase(trimmed)) {
            return TL;
        }
        for (UserRole role : values()) {
            if (role.value.equalsIgnoreCase(trimmed) || role.name().equalsIgnoreCase(trimmed)) {
                return role;
            }
        }
        return EMPLOYEE;
    }
}
