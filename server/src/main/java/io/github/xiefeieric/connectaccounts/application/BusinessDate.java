package io.github.xiefeieric.connectaccounts.application;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;

/** "Today" for the rules: the date in the United Kingdom, wherever the server runs. */
public final class BusinessDate {

  private static final ZoneId UNITED_KINGDOM = ZoneId.of("Europe/London");

  private BusinessDate() {}

  /** The United Kingdom date at the clock's instant. The clock's own time zone is not used. */
  public static LocalDate today(Clock clock) {
    return LocalDate.now(clock.withZone(UNITED_KINGDOM));
  }
}
