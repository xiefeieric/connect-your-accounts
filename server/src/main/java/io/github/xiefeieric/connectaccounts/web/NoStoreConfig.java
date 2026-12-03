package io.github.xiefeieric.connectaccounts.web;

import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.mvc.WebContentInterceptor;

/**
 * Tells a browser not to keep the answers of the API: they carry {@code Cache-Control: no-store}.
 *
 * <p>A status depends on today's date, and every change gives a new list. An answer that a browser
 * kept can therefore be wrong. Firefox showed one: in its offline mode it answered the read of the
 * accounts from its cache, and the page could not know that the list was old.
 *
 * <p>One answer does not carry the header: 405, for a method that a path does not accept. Spring
 * sends it before an interceptor runs.
 */
@Configuration
class NoStoreConfig implements WebMvcConfigurer {

  private static final String API_PATHS = "/api/**";

  @Override
  public void addInterceptors(InterceptorRegistry registry) {
    WebContentInterceptor noStore = new WebContentInterceptor();
    noStore.setCacheControl(CacheControl.noStore());
    registry.addInterceptor(noStore).addPathPatterns(API_PATHS);
  }
}
