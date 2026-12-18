package biz.ideasoftware.devvault.configuration;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class SwaggerConfig {
    /*
     * Swagger UI: http://localhost:8080/swagger-ui.html
     * OpenAPI JSON: http://localhost:8080/v3/api-docs
     */

    private static final String BEARER_SCHEME = "bearerAuth";

    @Bean
    public OpenAPI devVaultOpenAPI() {
        return new OpenAPI()
                .components(
                        new Components()
                                .addSecuritySchemes(
                                        BEARER_SCHEME,
                                        new SecurityScheme()
                                                .type(SecurityScheme.Type.HTTP)
                                                .scheme("bearer")
                                                .bearerFormat("JWT")
                                                .description(
                                                        "Token ottenuto da POST /v1/api/auth/login")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER_SCHEME))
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
