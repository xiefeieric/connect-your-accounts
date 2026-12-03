package io.github.xiefeieric.connectaccounts;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

/** Freezes "today" at 3 December 2026 so that the API tests do not depend on the day they run. */
@TestConfiguration
public class FixedClockConfig {

  public static final String NOW = "2026-12-03T10:00:00Z";

  @Bean
  @Primary
  Clock fixedClock() {
    return Clock.fixed(Instant.parse(NOW), ZoneId.of("Europe/London"));
  }
}
