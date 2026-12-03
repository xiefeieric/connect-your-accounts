package io.github.xiefeieric.connectaccounts.application;

import io.github.xiefeieric.connectaccounts.domain.Account;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

/** Stores the client's accounts: the providers this client has added. There is one client. */
public interface AccountRepository {

  /** The client's accounts, in the order the client added them. */
  List<Account> findAll();

  /** When the client submitted, if they have. */
  Optional<Instant> findSubmittedAt();
}
