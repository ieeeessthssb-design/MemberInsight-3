import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

vi.mock("../api/auth", () => ({ login: vi.fn() }));
const mockSaveToken = vi.fn();
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ saveToken: mockSaveToken }) }));

import { login } from "../api/auth";
import LoginPage from "./LoginPage.jsx";

beforeEach(() => {
  vi.clearAllMocks();
});

// FINDING: unlike MemberFormDialog, LoginPage's <Label> elements have no
// htmlFor/id pairing with their <Input>s, so getByLabelText cannot find
// them -- a real accessibility gap (a screen reader announces these
// fields as unlabelled). Falling back to querying by input type/order
// rather than "fixing" the component to make a query pass (Section 2,
// rule 9 of the Test Suite Plan: do not change source to make a test pass).
function fillAndSubmit(container, email, password) {
  const [emailInput, passwordInput] = container.querySelectorAll("input");
  fireEvent.change(emailInput, { target: { value: email } });
  fireEvent.change(passwordInput, { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("LoginPage", () => {
  it("saves the returned token on successful login", async () => {
    login.mockResolvedValue({ access_token: "abc.def.ghi", token_type: "bearer" });
    const { container } = render(<LoginPage onSwitchToSignup={vi.fn()} />);

    fillAndSubmit(container, "officer@example.test", "correct-password");

    await vi.waitFor(() => expect(login).toHaveBeenCalledWith("officer@example.test", "correct-password"));
    await vi.waitFor(() => expect(mockSaveToken).toHaveBeenCalledWith("abc.def.ghi"));
  });

  it("shows the error message from a failed login without saving a token", async () => {
    login.mockRejectedValue(new Error("Incorrect email or password"));
    const { container } = render(<LoginPage onSwitchToSignup={vi.fn()} />);

    fillAndSubmit(container, "officer@example.test", "wrong-password");

    expect(await screen.findByText("Incorrect email or password")).toBeInTheDocument();
    expect(mockSaveToken).not.toHaveBeenCalled();
  });

  it("clears a previous error on a subsequent submit attempt", async () => {
    login.mockRejectedValueOnce(new Error("Incorrect email or password"));
    const { container } = render(<LoginPage onSwitchToSignup={vi.fn()} />);

    fillAndSubmit(container, "officer@example.test", "wrong-password");
    expect(await screen.findByText("Incorrect email or password")).toBeInTheDocument();

    login.mockResolvedValueOnce({ access_token: "abc.def.ghi" });
    fillAndSubmit(container, "officer@example.test", "correct-password");

    await vi.waitFor(() => expect(screen.queryByText("Incorrect email or password")).not.toBeInTheDocument());
  });

  it("calls onSwitchToSignup when the sign-up link is clicked", () => {
    const onSwitchToSignup = vi.fn();
    render(<LoginPage onSwitchToSignup={onSwitchToSignup} />);
    fireEvent.click(screen.getByText("Sign up"));
    expect(onSwitchToSignup).toHaveBeenCalled();
  });
});
