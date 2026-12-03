package io.github.xiefeieric.connectaccounts.web;

import io.github.xiefeieric.connectaccounts.application.AccountsService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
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

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public List<AccountResponse> addProviders(@Valid @RequestBody AddProvidersRequest request) {
    return service.addProviders(request.providerIds()).stream().map(AccountResponse::from).toList();
  }

  @DeleteMapping("/{providerId}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void removeProvider(@PathVariable String providerId) {
    service.removeProvider(providerId);
  }

  @PutMapping("/{providerId}/statement")
  public AccountResponse uploadStatement(
      @PathVariable String providerId, @Valid @RequestBody UploadStatementRequest request) {
    return AccountResponse.from(
        service.uploadStatement(providerId, request.fileName(), request.statementDate()));
  }
}
