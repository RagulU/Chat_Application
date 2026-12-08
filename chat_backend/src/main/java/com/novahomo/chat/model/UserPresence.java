package com.novahomo.chat.model;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum UserPresence {
    ONLINE("online"),
    BUSY("busy"),
    AWAY("away"),
    OFFLINE("offline");

    private final String value;

    UserPresence(String value) {
        this.value = value;
    }

    @JsonValue
    public String getValue() {
        return value;
    }

    @JsonCreator
    public static UserPresence fromValue(String value) {
        if (value == null) return OFFLINE;
        for (UserPresence presence : values()) {
            if (presence.value.equalsIgnoreCase(value) || presence.name().equalsIgnoreCase(value)) {
                return presence;
            }
        }
        return OFFLINE;
    }
}
