package io.github.xiefeieric.connectaccounts.web;

import io.github.xiefeieric.connectaccounts.application.AccountsService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The client's accounts: the providers this client has added. */
@RestController
@RequestMapping("/api/accounts")
public class AccountsController {

  private final AccountsService service;

  public AccountsController(AccountsService service) {
    this.service = service;
  }

  @GetMapping
  public AccountsOverviewResponse overview() {
    return AccountsOverviewResponse.from(service.overview());
  }
}
