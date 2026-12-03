package io.github.xiefeieric.connectaccounts.web;

import io.github.xiefeieric.connectaccounts.application.AccountsService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/submission")
public class SubmissionController {

  private final AccountsService service;

  public SubmissionController(AccountsService service) {
    this.service = service;
  }

  /**
   * Answers 422 with the list of blocking providers when the set is not complete, and 409 when
   * the client has submitted before.
   */
  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public SubmissionResponse submit() {
    return new SubmissionResponse(service.submit());
  }
}
