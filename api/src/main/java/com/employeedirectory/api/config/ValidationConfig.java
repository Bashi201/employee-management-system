package com.employeedirectory.api.config;

import java.time.Clock;
import java.time.ZoneOffset;
import org.springframework.boot.validation.autoconfigure.ValidationConfigurationCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Bean Validation clock for date rules such as {@code @PastOrPresent} on hire dates.
 *
 * <p>Browsers check "not in the future" against the user's local date, which can be a day ahead
 * of the server's. Using the earliest time zone (UTC+14) means a date that is today anywhere in
 * the world is accepted, while genuinely future dates are still rejected.
 */
@Configuration
public class ValidationConfig {

    @Bean
    public ValidationConfigurationCustomizer earliestTimeZoneClock() {
        return configuration -> configuration.clockProvider(() -> Clock.system(ZoneOffset.ofHours(14)));
    }
}
