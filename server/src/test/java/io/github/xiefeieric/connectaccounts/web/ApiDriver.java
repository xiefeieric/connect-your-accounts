package io.github.xiefeieric.connectaccounts.web;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import java.util.Arrays;
import java.util.stream.Collectors;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/** Sends the requests the web app sends, so that the tests read as steps a client takes. */
final class ApiDriver {

  private final MockMvc mvc;

  ApiDriver(MockMvc mvc) {
    this.mvc = mvc;
  }

  ResultActions overview() throws Exception {
    return mvc.perform(get("/api/accounts"));
  }

  ResultActions availableProviders() throws Exception {
    return mvc.perform(get("/api/providers").param("available", "true"));
  }

  ResultActions addProviders(String... providerIds) throws Exception {
    String ids =
        Arrays.stream(providerIds).map(id -> '"' + id + '"').collect(Collectors.joining(", "));
    return addProvidersWithBody("{\"providerIds\": [" + ids + "]}");
  }

  /** Sends the body as it is, so that a test can send what the web app never would. */
  ResultActions addProvidersWithBody(String body) throws Exception {
    return mvc.perform(post("/api/accounts").contentType(MediaType.APPLICATION_JSON).content(body));
  }

  ResultActions removeProvider(String providerId) throws Exception {
    return mvc.perform(delete("/api/accounts/{providerId}", providerId));
  }

  ResultActions uploadStatement(String providerId, String fileName, String statementDate)
      throws Exception {
    return uploadStatementWithBody(
        providerId,
        """
        {"fileName": "%s", "statementDate": "%s"}
        """
            .formatted(fileName, statementDate));
  }

  /** Sends the body as it is, so that a test can send what the web app never would. */
  ResultActions uploadStatementWithBody(String providerId, String body) throws Exception {
    return mvc.perform(
        put("/api/accounts/{providerId}/statement", providerId)
            .contentType(MediaType.APPLICATION_JSON)
            .content(body));
  }

  ResultActions submit() throws Exception {
    return mvc.perform(post("/api/submission"));
  }
}
