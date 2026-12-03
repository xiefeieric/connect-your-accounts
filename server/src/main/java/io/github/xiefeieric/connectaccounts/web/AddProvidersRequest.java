package io.github.xiefeieric.connectaccounts.web;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public record AddProvidersRequest(
    @NotEmpty(message = "Choose at least one provider.")
        List<@NotBlank(message = "A provider id cannot be blank.") String> providerIds) {}
