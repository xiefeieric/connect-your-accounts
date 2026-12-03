package io.github.xiefeieric.connectaccounts.web;

import io.github.xiefeieric.connectaccounts.application.AccountsService;
import io.github.xiefeieric.connectaccounts.domain.Provider;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The known providers: the list the client searches and picks from when adding. */
@RestController
@RequestMapping("/api/providers")
public class ProvidersController {

  private final AccountsService service;

  public ProvidersController(AccountsService service) {
    this.service = service;
  }

  /**
   * @param available when true, leave out the providers the client has already added
   */
  @GetMapping
  public List<ProviderResponse> providers(
      @RequestParam(defaultValue = "false") boolean available) {
    List<Provider> providers = available ? service.availableProviders() : service.knownProviders();
    return providers.stream().map(ProviderResponse::from).toList();
  }
}
