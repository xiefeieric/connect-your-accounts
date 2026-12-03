package io.github.xiefeieric.connectaccounts.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class StatementStatusTest {

  private static final Provider BARCLAYS = new Provider("barclays", "Barclays");

  @Test
  @DisplayName("an account with no statement is Missing")
  void noStatement_isMissing() {
    Account account = Account.withoutStatement(BARCLAYS);

    assertThat(account.statusOn(LocalDate.of(2026, 12, 3))).isEqualTo(StatementStatus.MISSING);
  }

  @ParameterizedTest(name = "a statement dated {0} is {2} on {1}")
  @CsvSource({
    // statement date, today, expected status
    "2026-12-03, 2026-12-03, UPLOADED", // dated today
    "2026-09-03, 2026-12-03, UPLOADED", // exactly 3 months old still counts
    "2026-09-02, 2026-12-03, OUTDATED", // 3 months and 1 day old
    "2026-11-30, 2027-02-28, UPLOADED", // month end: 30 Nov plus 3 months is 28 Feb
    "2026-11-30, 2027-03-01, OUTDATED",
    "2026-02-28, 2026-05-28, UPLOADED",
    "2026-02-28, 2026-05-29, OUTDATED", // counted from the statement date, not back from 31 May
  })
  void statementAge_decidesUploadedOrOutdated(
      LocalDate statementDate, LocalDate today, StatementStatus expected) {
    Account account =
        Account.withoutStatement(BARCLAYS)
            .withStatement(new Statement("statement.pdf", statementDate));

    assertThat(account.statusOn(today)).isEqualTo(expected);
  }
}
