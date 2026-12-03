package io.github.xiefeieric.connectaccounts.application;

import io.github.xiefeieric.connectaccounts.domain.Readiness;
import java.time.Instant;
import java.util.List;

/**
 * Everything the screen shows: the client's accounts with their statuses, and the readiness.
 *
 * @param submittedAt when the client submitted, or {@code null} when they have not
 */
public record AccountsOverview(
    List<AccountSnapshot> accounts, Readiness readiness, Instant submittedAt) {}
