import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, type InitialEntry } from "react-router-dom";
import { LoginPage } from "@/features/auth/LoginPage";
import { login } from "@/features/auth/auth.service";
import { useAuthStore } from "@/features/auth/auth.store";
import { ApiError } from "@/shared/api/api-error";

vi.mock("@/shared/config/env", () => ({
  env: { VITE_API_URL: "http://api.test" },
}));
vi.mock("@/features/auth/auth.service", () => ({
  login: vi.fn(),
  logout: vi.fn(),
  register: vi.fn(),
}));

const loginMock = vi.mocked(login);
let storage: Map<string, string>;

function renderLogin(entry: InitialEntry = "/login"): void {
  render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/schedule" element={<p>Schedule page</p>} />
        <Route path="/patients" element={<p>Patients page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

async function submitLogin(email: string, password: string): Promise<void> {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Correo electrónico"), email);
  await user.type(screen.getByLabelText("Contraseña"), password);
  await user.click(screen.getByRole("button", { name: "Iniciar sesión" }));
}

beforeEach(() => {
  storage = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
  useAuthStore.setState({ token: null, sessionRestore: "finished" });
});

afterEach(() => {
  loginMock.mockReset();
  vi.unstubAllGlobals();
});

describe("LoginPage", () => {
  it("sends the email and password and opens the schedule", async () => {
    loginMock.mockResolvedValue("access-1");
    renderLogin();

    await submitLogin("lucia.ferrer@example.com", "correct horse");

    expect(await screen.findByText("Schedule page")).toBeInTheDocument();
    expect(loginMock).toHaveBeenCalledWith("lucia.ferrer@example.com", "correct horse");
    expect(storage.get("token")).toBe("access-1");
  });

  it("sends the user back to the page that asked for the login", async () => {
    loginMock.mockResolvedValue("access-1");
    renderLogin({ pathname: "/login", state: { from: { pathname: "/patients" } } });

    await submitLogin("lucia.ferrer@example.com", "correct horse");

    expect(await screen.findByText("Patients page")).toBeInTheDocument();
  });

  it("tells the user the email or password is wrong on a 401", async () => {
    loginMock.mockRejectedValue(new ApiError(401, "Invalid credentials"));
    renderLogin();

    await submitLogin("lucia.ferrer@example.com", "wrong password");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El correo o la contraseña no son correctos",
    );
    expect(screen.getByRole("button", { name: "Iniciar sesión" })).toBeEnabled();
    expect(storage.has("token")).toBe(false);
  });

  it("marks both fields as wrong and links them to the message on a 401", async () => {
    loginMock.mockRejectedValue(new ApiError(401, "Invalid credentials"));
    renderLogin();

    await submitLogin("lucia.ferrer@example.com", "wrong password");
    await screen.findByRole("alert");

    for (const label of ["Correo electrónico", "Contraseña"]) {
      const field = screen.getByLabelText(label);
      expect(field).toBeInvalid();
      expect(field).toHaveAccessibleDescription("El correo o la contraseña no son correctos");
    }
  });

  it("does not blame the fields when the failure is not about the credentials", async () => {
    loginMock.mockRejectedValue(new TypeError("Failed to fetch"));
    renderLogin();

    await submitLogin("lucia.ferrer@example.com", "correct horse");
    await screen.findByRole("alert");

    expect(screen.getByLabelText("Correo electrónico")).toHaveAttribute("aria-invalid", "false");
    expect(screen.getByLabelText("Contraseña")).toHaveAccessibleDescription(
      "Algo ha ido mal. Inténtalo de nuevo más tarde.",
    );
  });

  it("does not send the form while a field is empty", async () => {
    renderLogin();

    await userEvent.setup().click(screen.getByRole("button", { name: "Iniciar sesión" }));

    expect(screen.getByLabelText("Correo electrónico")).toBeRequired();
    expect(loginMock).not.toHaveBeenCalled();
  });

  it("shows a generic message when the login fails for any other reason", async () => {
    loginMock.mockRejectedValue(new TypeError("Failed to fetch"));
    renderLogin();

    await submitLogin("lucia.ferrer@example.com", "correct horse");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Algo ha ido mal. Inténtalo de nuevo más tarde.",
    );
  });

  it("clears the previous error and blocks the button while a new attempt runs", async () => {
    loginMock.mockRejectedValueOnce(new ApiError(401, "Invalid credentials"));
    loginMock.mockReturnValueOnce(new Promise(() => {}));
    renderLogin();
    await submitLogin("lucia.ferrer@example.com", "wrong password");
    await screen.findByRole("alert");

    await userEvent.setup().click(screen.getByRole("button", { name: "Iniciar sesión" }));

    expect(screen.getByRole("button", { name: "Iniciando sesión…" })).toBeDisabled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("confirms the new account after a registration", () => {
    renderLogin("/login?registered=1");

    expect(screen.getByRole("status")).toHaveTextContent("Cuenta creada");
  });

  it("does not show the form to a user who is already logged in", () => {
    useAuthStore.setState({ token: "access-1" });

    renderLogin();

    expect(screen.getByText("Schedule page")).toBeInTheDocument();
    expect(screen.queryByLabelText("Correo electrónico")).not.toBeInTheDocument();
  });
});
