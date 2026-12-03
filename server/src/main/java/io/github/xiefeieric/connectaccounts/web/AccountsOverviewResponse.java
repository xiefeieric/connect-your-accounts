package io.github.xiefeieric.connectaccounts.web;

import io.github.xiefeieric.connectaccounts.application.AccountsOverview;
import java.time.Instant;
import java.util.List;

/**
 * The body of {@code GET /api/accounts}.
 *
 * @param submittedAt when the client submitted, or {@code null} when they have not
 */
public record AccountsOverviewResponse(
    List<AccountResponse> accounts, ReadinessResponse readiness, Instant submittedAt) {

  public static AccountsOverviewResponse from(AccountsOverview overview) {
    return new AccountsOverviewResponse(
        overview.accounts().stream().map(AccountResponse::from).toList(),
        ReadinessResponse.from(overview.readiness()),
        overview.submittedAt());
  }
}
