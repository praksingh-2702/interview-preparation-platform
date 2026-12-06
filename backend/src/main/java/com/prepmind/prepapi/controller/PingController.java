package com.prepmind.prepapi.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * "Is the server up?" without touching the database. Use it for Render's health check, the
 * keep-awake cron and the landing page's wake-up ping. (/actuator/health also queries Neon, which
 * keeps the database from ever sleeping and uses up Neon's free monthly compute hours.)
 */
@RestController
public class PingController {

    private static final Map<String, String> UP = Map.of("status", "UP");

    @GetMapping("/api/ping")
    public Map<String, String> ping() {
        return UP;
    }
}
