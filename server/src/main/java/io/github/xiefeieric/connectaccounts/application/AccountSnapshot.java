package io.github.xiefeieric.connectaccounts.application;

import io.github.xiefeieric.connectaccounts.domain.Account;
import io.github.xiefeieric.connectaccounts.domain.StatementStatus;
import java.time.LocalDate;

/** An account together with its status on the day of the request. */
public record AccountSnapshot(Account account, StatementStatus status) {

  public static AccountSnapshot of(Account account, LocalDate today) {
    return new AccountSnapshot(account, account.statusOn(today));
  }
}
