package io.github.xiefeieric.connectaccounts.domain;

public enum StatementStatus {
  /** We have no statement. */
  MISSING,
  /** We have a recent statement. */
  UPLOADED,
  /** We have a statement, but it is more than 3 months old, so it no longer counts. */
  OUTDATED
}
