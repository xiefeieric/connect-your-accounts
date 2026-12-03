package io.github.xiefeieric.connectaccounts.web;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * The limits keep an oversized request out of the application. An id that is too long is rejected
 * here, so the "unknown provider" message never has to repeat it.
 */
public record AddProvidersRequest(
    @NotEmpty(message = "Choose at least one provider.")
        @Size(max = MAX_PROVIDERS, message = "Choose at most " + MAX_PROVIDERS + " providers.")
        List<
                @NotBlank(message = "A provider id cannot be blank.")
                @Size(max = MAX_PROVIDER_ID_LENGTH, message = "A provider id is too long.")
                String>
            providerIds) {

  static final int MAX_PROVIDERS = 50;
  static final int MAX_PROVIDER_ID_LENGTH = 64;
}
