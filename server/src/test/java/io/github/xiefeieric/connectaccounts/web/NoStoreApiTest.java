package io.github.xiefeieric.connectaccounts.web;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.MockMvc;

/**
 * A browser must not keep an answer of the API. A status depends on today's date and every change
 * gives a new list, so an answer from a browser's cache can be wrong.
 */
@SpringBootTest
@AutoConfigureMockMvc
class NoStoreApiTest {

  @Autowired private MockMvc mvc;

  private ApiDriver api;

  @BeforeEach
  void setUp() {
    api = new ApiDriver(mvc);
  }

  @Test
  @DisplayName("GET /api/accounts tells the browser not to store the answer")
  void accountsAreNotStored() throws Exception {
    api.overview()
        .andExpect(status().isOk())
        .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"));
  }

  @Test
  @DisplayName("GET /api/providers tells the browser not to store the answer")
  void availableProvidersAreNotStored() throws Exception {
    api.availableProviders()
        .andExpect(status().isOk())
        .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"));
  }
}
