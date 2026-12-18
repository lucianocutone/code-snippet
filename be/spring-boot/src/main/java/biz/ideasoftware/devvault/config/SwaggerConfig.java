package biz.ideasoftware.devvault.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class SwaggerConfig {
    /*
     * Swagger UI: http://localhost:8080/swagger-ui.html
     * OpenAPI JSON: http://localhost:8080/v3/api-docs
     */

    @Bean
    public OpenAPI devVaultOpenAPI() {
        return new OpenAPI()
                .info(
                        new Info()
                                .title("DevVault API")
                                .description("Spring Boot REST API per DevVault")
                                .version("1.0.0")
                                .license(
                                        new License()
                                                .name("Apache License Version 2.0")
                                                .url("https://www.apache.org/licenses/LICENSE-2.0"))
                                .contact(new Contact().name("DevVault")));
    }
}
