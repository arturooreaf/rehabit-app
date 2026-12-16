import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { AppLayout } from "@/app/AppLayout";

vi.mock("@/shared/config/env", () => ({
  env: { VITE_API_URL: "http://api.test" },
}));

function stubScreen(isPhone: boolean): void {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: isPhone,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

function renderLayoutAt(path: string): void {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppLayout>
        <p>Page content</p>
      </AppLayout>
    </MemoryRouter>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("AppLayout", () => {
  it("marks only the link of the current section as the current page", () => {
    stubScreen(false);
    renderLayoutAt("/patients");

    expect(screen.getByRole("link", { name: "Pacientes" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Agenda" })).not.toHaveAttribute("aria-current");
  });

  it("keeps the section highlighted and current on a page inside it", () => {
    stubScreen(false);
    renderLayoutAt("/patients/7");

    const link = screen.getByRole("link", { name: "Pacientes" });
    expect(link).toHaveAttribute("aria-current", "page");
    expect(link).toHaveAttribute("data-active", "true");
  });

  it("shows the page inside the main landmark next to the menu button", () => {
    stubScreen(false);
    renderLayoutAt("/schedule");

    expect(screen.getByRole("main")).toHaveTextContent("Page content");
    expect(screen.getByRole("button", { name: "Mostrar u ocultar el menú" })).toBeInTheDocument();
  });

  it("on a phone opens the menu from the button and closes it after picking a section", async () => {
    stubScreen(true);
    const user = userEvent.setup();
    renderLayoutAt("/schedule");

    expect(screen.queryByRole("link", { name: "Pacientes" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Mostrar u ocultar el menú" }));
    await user.click(await screen.findByRole("link", { name: "Pacientes" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
