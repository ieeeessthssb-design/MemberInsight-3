import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

vi.mock("../api/auth", () => ({ signup: vi.fn() }));

import { signup } from "../api/auth";
import SignupPage from "./SignupPage.jsx";

beforeEach(() => {
  vi.clearAllMocks();
});

// FINDING: same accessibility gap as LoginPage.test.jsx -- SignupPage's
// <Label> elements have no htmlFor/id pairing with their <Input>s.
// Querying by DOM order instead of "fixing" the component to make a
// query pass (Section 2, rule 9 of the Test Suite Plan).
function fillAndSubmit(container, email, password, signupCode) {
  const [emailInput, passwordInput, signupCodeInput] = container.querySelectorAll("input");
  fireEvent.change(emailInput, { target: { value: email } });
  fireEvent.change(passwordInput, { target: { value: password } });
  fireEvent.change(signupCodeInput, { target: { value: signupCode } });
  fireEvent.click(screen.getByRole("button", { name: "Sign up" }));
}

describe("SignupPage", () => {
  it("shows the confirmation screen (not an auto-login) after a successful signup", async () => {
    signup.mockResolvedValue({ id: 1, email: "officer@example.test", role: "officer" });
    const { container } = render(<SignupPage onSwitchToLogin={vi.fn()} />);

    fillAndSubmit(container, "officer@example.test", "longenoughpassword", "the-real-code");

    expect(await screen.findByText("Account created")).toBeInTheDocument();
    expect(signup).toHaveBeenCalledWith("officer@example.test", "longenoughpassword", "the-real-code");
    // No token-saving mechanism exists on this page -- confirmation screen only.
    expect(container.querySelectorAll("input")).toHaveLength(0);
  });

  it("shows the error message from a failed signup and stays on the form", async () => {
    signup.mockRejectedValue(new Error("Invalid signup code."));
    const { container } = render(<SignupPage onSwitchToLogin={vi.fn()} />);

    fillAndSubmit(container, "officer@example.test", "longenoughpassword", "wrong-code");

    expect(await screen.findByText("Invalid signup code.")).toBeInTheDocument();
    expect(screen.queryByText("Account created")).not.toBeInTheDocument();
  });

  it("calls onSwitchToLogin from the confirmation screen's button", async () => {
    signup.mockResolvedValue({ id: 1, email: "officer@example.test", role: "officer" });
    const onSwitchToLogin = vi.fn();
    const { container } = render(<SignupPage onSwitchToLogin={onSwitchToLogin} />);

    fillAndSubmit(container, "officer@example.test", "longenoughpassword", "the-real-code");
    fireEvent.click(await screen.findByRole("button", { name: "Go to sign in" }));
    expect(onSwitchToLogin).toHaveBeenCalled();
  });

  it("calls onSwitchToLogin when the sign-in link on the form is clicked", () => {
    const onSwitchToLogin = vi.fn();
    render(<SignupPage onSwitchToLogin={onSwitchToLogin} />);
    fireEvent.click(screen.getByText("Sign in"));
    expect(onSwitchToLogin).toHaveBeenCalled();
  });
});
