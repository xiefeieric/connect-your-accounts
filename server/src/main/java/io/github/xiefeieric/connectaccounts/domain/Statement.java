package io.github.xiefeieric.connectaccounts.domain;

import java.time.LocalDate;

/** An uploaded statement. There is no real file handling: an upload is a file name and a date. */
public record Statement(String fileName, LocalDate statementDate) {

  /** A statement counts for this many calendar months after its date. */
  public static final int COUNTS_FOR_MONTHS = 3;

  /** The last day on which this statement still counts. */
  public LocalDate lastDayItCounts() {
    return statementDate.plusMonths(COUNTS_FOR_MONTHS);
  }

  public boolean isOutdatedOn(LocalDate today) {
    return today.isAfter(lastDayItCounts());
  }
}
