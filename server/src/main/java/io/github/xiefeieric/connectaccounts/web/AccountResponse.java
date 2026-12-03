package io.github.xiefeieric.connectaccounts.web;

import io.github.xiefeieric.connectaccounts.application.AccountSnapshot;
import io.github.xiefeieric.connectaccounts.domain.Provider;
import io.github.xiefeieric.connectaccounts.domain.Statement;
import io.github.xiefeieric.connectaccounts.domain.StatementStatus;
import java.time.LocalDate;

/**
 * One row of the screen.
 *
 * @param statement the statement we hold, or {@code null} when the status is Missing
 */
public record AccountResponse(
    String providerId, String providerName, StatementStatus status, StatementResponse statement) {

  public record StatementResponse(String fileName, LocalDate statementDate) {}

  public static AccountResponse from(AccountSnapshot snapshot) {
    Provider provider = snapshot.account().provider();
    Statement statement = snapshot.account().statement();
    return new AccountResponse(
        provider.id(),
        provider.name(),
        snapshot.status(),
        statement == null
            ? null
            : new StatementResponse(statement.fileName(), statement.statementDate()));
  }
}
