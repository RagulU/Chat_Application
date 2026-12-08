package com.novahomo.chat.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Forwards SPA QR auth routes and legacy .html QR URLs to the built React index.html entry point. */
@Configuration
public class SpaWebConfig implements WebMvcConfigurer {

    private static final String[] SPA_ROUTES = {
            "/employee-registration",
            "/employee-registration.html",
            "/mobile-registration",
            "/mobile-registration.html",
            "/employee-login",
            "/employee-login.html",
            "/mobile-authentication",
            "/mobile-authentication.html"
    };

    @Override
    public void addViewControllers(ViewControllerRegistry registry) {
        for (String route : SPA_ROUTES) {
            registry.addViewController(route).setViewName("forward:/index.html");
        }
    }
}
