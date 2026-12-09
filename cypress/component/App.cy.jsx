import { MemoryRouter } from "react-router-dom";
import { mount } from "cypress/react";
import App from "../../src/App";
import MainPage from "../../src/pages/MainPage";

describe("App routes", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.intercept("GET", "**/api/games", { body: [] });
  });

  it("redirects the root route to the main page", () => {
    mount(<App />);

    cy.contains("h2", "Новинки").should("be.visible");
    cy.location("pathname").should("eq", "/main");
  });

  it("redirects guests away from the protected profile route", () => {
    cy.window().then((window) => window.history.replaceState({}, "", "/profile"));
    mount(<App />);

    cy.contains("h2", "Новинки").should("be.visible");
    cy.location("pathname").should("eq", "/main");
  });

  it("allows registered users to open their profile", () => {
    cy.window().then((window) => {
      window.history.replaceState({}, "", "/profile");
      window.localStorage.setItem("userName", "Player");
      window.localStorage.setItem("descoreToken", "token");
    });
    cy.intercept("GET", "**/api/ratings/me", { body: { ratings: [] } });
    cy.intercept("GET", "**/api/games", { body: [] });
    cy.intercept("GET", "**/api/franchises/me", { body: { franchises: [] } });
    mount(<App />);

    cy.contains("button", "Редагувати профіль").should("be.visible");
  });

  it("redirects users with only one authorization value away from the profile", () => {
    cy.window().then((window) => {
      window.history.replaceState({}, "", "/profile");
      window.localStorage.setItem("userName", "Player");
    });
    mount(<App />);

    cy.location("pathname").should("eq", "/main");
    cy.contains("h2", "Новинки").should("be.visible");

    cy.clearLocalStorage();
    cy.window().then((window) => {
      window.history.replaceState({}, "", "/profile");
      window.localStorage.setItem("descoreToken", "token");
    });
    mount(<App />);

    cy.location("pathname").should("eq", "/main");
  });

  it("redirects unknown routes to the main page", () => {
    cy.window().then((window) => window.history.replaceState({}, "", "/unknown-page"));
    mount(<App />);

    cy.location("pathname").should("eq", "/main");
    cy.contains("h2", "Новинки").should("be.visible");
  });

  it("renders the main page game and editorial collections", () => {
    mount(
      <MemoryRouter>
        <MainPage />
      </MemoryRouter>,
    );

    cy.contains("Hollow Knight: Silksong").should("be.visible");
    cy.contains("a", "Why people hate autoleveling")
      .should("have.attr", "href", "/editorial/skyrim-autoleveling");
    cy.contains("a", "Silksong vs Hollow Knight")
      .should("have.attr", "href", "/editorial/silksong-vs-hollow-knight");
    cy.contains("a", "Metal Gear Solid Delta: Snake Eater")
      .should("have.attr", "href", "/game/metal-gear-solid-delta-snake-eater");
    cy.contains("a", "Dying Light: The Beast")
      .should("have.attr", "href", "/game/dying-light-the-beast");
    cy.contains("a", "Hollow Knight: Silksong")
      .should("have.attr", "href", "/game/hollow-knight-silksong");
    cy.contains("a", "Battlefield 6")
      .should("have.attr", "href", "/game/battlefield-6");
    cy.get("img").should("have.length", 10);
    cy.contains("Game Of The Year 2025").should("be.visible");
    cy.contains("button", "Реєстрація").click();
    cy.contains("Реєстрація в Descore").should("be.visible");
    cy.contains('[role="tab"]', "Вхід").click();
    cy.contains("h2", "Вхід у Descore").should("be.visible");
    cy.get("#accountModal").contains("×").click();
    cy.get("#accountModal").should("not.exist");
  });

  it("loads an editorial through the dynamic route", () => {
    cy.window().then((window) => {
      window.history.replaceState({}, "", "/editorial/skyrim-autoleveling");
    });
    cy.intercept("GET", "**/api/editorials/skyrim-autoleveling", {
      body: {
        id: "skyrim-autoleveling",
        title: "Why people hate autoleveling",
        subtitle: "Skyrim autoleveling",
        image: "https://example.com/skyrim.jpg",
        content: "Динамічний текст статті.",
      },
    });
    mount(<App />);

    cy.contains("h1", "Why people hate autoleveling").should("be.visible");
    cy.contains("Динамічний текст статті").should("be.visible");
  });

  it("loads a game through its human-readable route", () => {
    cy.window().then((window) => {
      window.history.replaceState({}, "", "/game/hollow-knight-silksong");
    });
    cy.intercept("GET", "**/api/games/hollow-knight-silksong", {
      body: {
        id: 3498,
        title: "Hollow Knight: Silksong",
        image: "https://example.com/silksong.jpg",
        platform: "PC",
        release: "2025",
        criticScore: 90,
        criticReviewsCount: 1,
        criticAspectScores: { Геймплей: 9, Сюжет: 9, Дизайн: 9, Музика: 9 },
        criticReviews: [["Example", 90, "Огляд"]],
        description: "Динамічна сторінка гри.",
      },
    });
    cy.intercept("GET", "**/api/ratings/3498", {
      body: { averageRating: null, votesCount: 0, aspectAverages: {}, recentReviews: [] },
    });
    mount(<App />);

    cy.location("pathname").should("eq", "/game/hollow-knight-silksong");
    cy.contains("h1", "Hollow Knight: Silksong").should("be.visible");
    cy.contains("Динамічна сторінка гри.").should("be.visible");
  });
});
