import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { RegisterPage } from "@/features/auth/RegisterPage";
import { register } from "@/features/auth/auth.service";
import { ApiError } from "@/shared/api/api-error";

vi.mock("@/shared/config/env", () => ({
  env: { VITE_API_URL: "http://api.test" },
}));
vi.mock("@/features/auth/auth.service", () => ({
  login: vi.fn(),
  logout: vi.fn(),
  register: vi.fn(),
}));

const registerMock = vi.mocked(register);

// Stands in for the login page and shows the query it was opened with
function LoginProbe() {
  const location = useLocation();
  return <p>Login page{location.search}</p>;
}

function renderRegister(): void {
  render(
    <MemoryRouter initialEntries={["/register"]}>
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginProbe />} />
      </Routes>
    </MemoryRouter>,
  );
}

async function submitRegister(): Promise<void> {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Nombre"), "Nerea Olmedo");
  await user.type(screen.getByLabelText("Correo electrónico"), "nerea.olmedo@example.com");
  await user.type(screen.getByLabelText("Contraseña"), "a long passphrase");
  await user.click(screen.getByRole("button", { name: "Crear cuenta" }));
}

beforeEach(() => {
  vi.stubGlobal("localStorage", {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
  });
});

afterEach(() => {
  registerMock.mockReset();
  vi.unstubAllGlobals();
});

describe("RegisterPage", () => {
  it("creates the account and opens the login page with the confirmation", async () => {
    registerMock.mockResolvedValue({
      id: 7,
      email: "nerea.olmedo@example.com",
      name: "Nerea Olmedo",
    });
    renderRegister();

    await submitRegister();

    expect(await screen.findByText("Login page?registered=1")).toBeInTheDocument();
    expect(registerMock).toHaveBeenCalledWith(
      "Nerea Olmedo",
      "nerea.olmedo@example.com",
      "a long passphrase",
    );
  });

  it("tells the user the email is already registered on a 409", async () => {
    registerMock.mockRejectedValue(new ApiError(409, "Email already registered"));
    renderRegister();

    await submitRegister();

    expect(await screen.findByRole("alert")).toHaveTextContent("Este correo ya está registrado");
    expect(screen.getByRole("button", { name: "Crear cuenta" })).toBeEnabled();
  });

  it("shows a generic message when the registration fails for any other reason", async () => {
    registerMock.mockRejectedValue(new TypeError("Failed to fetch"));
    renderRegister();

    await submitRegister();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Algo ha ido mal. Inténtalo de nuevo más tarde.",
    );
  });
});
