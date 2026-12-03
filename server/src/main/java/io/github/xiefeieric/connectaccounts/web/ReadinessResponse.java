package io.github.xiefeieric.connectaccounts.web;

import io.github.xiefeieric.connectaccounts.domain.Readiness;
import io.github.xiefeieric.connectaccounts.domain.StatementStatus;
import java.util.List;

public record ReadinessResponse(
    int ready, int total, boolean canSubmit, List<BlockerResponse> blocking) {

  public record BlockerResponse(String providerId, String providerName, StatementStatus status) {

    static BlockerResponse from(Readiness.Blocker blocker) {
      return new BlockerResponse(
          blocker.provider().id(), blocker.provider().name(), blocker.status());
    }
  }

  public static ReadinessResponse from(Readiness readiness) {
    return new ReadinessResponse(
        readiness.ready(), readiness.total(), readiness.canSubmit(), blockers(readiness));
  }

  static List<BlockerResponse> blockers(Readiness readiness) {
    return readiness.blocking().stream().map(BlockerResponse::from).toList();
  }
}
