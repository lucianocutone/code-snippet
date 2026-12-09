/// <reference types="cypress" />

describe("Authentication pages", () => {
  it("shows the login form and navigates to registration", () => {
    cy.visit("/login");

    cy.contains("h4", "DevVault").should("be.visible");
    cy.get('input[autocomplete="username"]').should("be.visible");
    cy.get('input[autocomplete="current-password"]').should("be.visible");

    cy.contains("a", "Registrati").click();
    cy.location("pathname").should("eq", "/register");
    cy.get('input[autocomplete="email"]').should("be.visible");
  });
});
