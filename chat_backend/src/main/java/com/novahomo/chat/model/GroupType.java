package com.novahomo.chat.model;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum GroupType {
    PUBLIC("public"),
    PRIVATE("private"),
    DIRECT("direct"),
    ADMIN_SUPPORT("admin-support");

    private final String value;

    GroupType(String value) {
        this.value = value;
    }

    @JsonValue
    public String getValue() {
        return value;
    }

    @JsonCreator
    public static GroupType fromValue(String value) {
        if (value == null) return PUBLIC;
        for (GroupType type : values()) {
            if (type.value.equalsIgnoreCase(value) || type.name().equalsIgnoreCase(value)) {
                return type;
            }
        }
        return PUBLIC;
    }
}
