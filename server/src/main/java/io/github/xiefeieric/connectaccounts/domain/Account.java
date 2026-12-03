package io.github.xiefeieric.connectaccounts.domain;

import java.time.LocalDate;

/**
 * A provider the client has added, with the statement we hold for it.
 *
 * @param statement the statement we hold, or {@code null} when the client has not uploaded one
 */
public record Account(Provider provider, Statement statement) {

  public static Account withoutStatement(Provider provider) {
    return new Account(provider, null);
  }

  public Account withStatement(Statement newStatement) {
    return new Account(provider, newStatement);
  }

  public StatementStatus statusOn(LocalDate today) {
    if (statement == null) {
      return StatementStatus.MISSING;
    }
    return statement.isOutdatedOn(today) ? StatementStatus.OUTDATED : StatementStatus.UPLOADED;
  }
}
