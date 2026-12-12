// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { AuthPanel } from "@/components/auth/AuthPanel";

describe("AuthPanel failed sign-in UX", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "Invalid email or password." }), {
          status: 401,
          headers: { "Content-Type": "application/json" }
        })
      )
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows the same generic error for unknown emails and incorrect passwords without revealing registration", async () => {
    render(<AuthPanel onContinue={vi.fn()} />);

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "unknown@example.com" }
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "wrongpass123" }
    });
    fireEvent.click(screen.getByRole("button", { name: /^sign in$/i }));

    const firstAlert = await screen.findByRole("alert");
    const firstAlertText = firstAlert.textContent ?? "";
    expect(firstAlertText).toContain("Invalid email or password.");

    cleanup();

    render(<AuthPanel onContinue={vi.fn()} />);
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "registered@example.com" }
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "differentwrong1" }
    });
    fireEvent.click(screen.getByRole("button", { name: /^sign in$/i }));

    const secondAlert = await screen.findByRole("alert");
    expect(secondAlert.textContent).toBe(firstAlertText);
  });

  it("offers a Create account action after failed sign-in that switches to signup and preserves the entered email", async () => {
    const onContinue = vi.fn();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: "Invalid email or password." }), {
          status: 401,
          headers: { "Content-Type": "application/json" }
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            user: { id: "u1", fullName: "Ada Lovelace", email: "ada@example.com" }
          }),
          {
            status: 201,
            headers: { "Content-Type": "application/json" }
          }
        )
      );
    vi.stubGlobal("fetch", fetchMock);

    render(<AuthPanel onContinue={onContinue} />);

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "ada@example.com" }
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "wrongpassword" }
    });
    fireEvent.click(screen.getByRole("button", { name: /^sign in$/i }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Invalid email or password.");

    const createAccountBtn = within(alert).getByRole("button", { name: /create account/i });
    fireEvent.click(createAccountBtn);

    expect(screen.getByRole("heading", { name: /create your account/i })).toBeTruthy();
    const emailInput = screen.getByLabelText(/email address/i) as HTMLInputElement;
    const passwordInput = screen.getByLabelText(/^password$/i) as HTMLInputElement;
    expect(emailInput.value).toBe("ada@example.com");
    expect(passwordInput.value).toBe("");

    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: "Ada Lovelace" }
    });
    fireEvent.change(passwordInput, {
      target: { value: "strongpassword9" }
    });
    fireEvent.click(screen.getByRole("button", { name: /create account/i }));

    await waitFor(() => expect(onContinue).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/auth/signup",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          fullName: "Ada Lovelace",
          email: "ada@example.com",
          password: "strongpassword9"
        })
      })
    );
  });

  it("toggles password visibility and validates email format client-side", () => {
    render(<AuthPanel onContinue={vi.fn()} />);

    const passwordInput = screen.getByLabelText(/^password$/i) as HTMLInputElement;
    expect(passwordInput.type).toBe("password");

    fireEvent.click(screen.getByRole("button", { name: /show password/i }));
    expect(passwordInput.type).toBe("text");

    fireEvent.click(screen.getByRole("button", { name: /hide password/i }));
    expect(passwordInput.type).toBe("password");

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "not-an-email" }
    });
    fireEvent.click(screen.getByRole("button", { name: /^sign in$/i }));
    expect(screen.getByText(/enter a valid email address\./i)).toBeTruthy();
  });
});
