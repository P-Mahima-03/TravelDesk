import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import UserProfile from "./UserProfile";
import { getUserProfile, updateUserProfile } from "../services/userService";

afterEach(cleanup);

vi.mock("../services/userService", () => ({
  getUserProfile: vi.fn(),
  updateUserProfile: vi.fn(),
}));

describe("UserProfile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getUserProfile.mockResolvedValue({
      id: 1,
      firstName: "Mahima",
      lastName: "Pilli",
      email: "mahima@example.com",
      phone: "9876543210",
      role: "CUSTOMER",
      active: true,
    });
  });

  it("displays the logged-in user's profile", async () => {
    render(<UserProfile />);

    expect(await screen.findByDisplayValue("Mahima")).toBeTruthy();
    expect(screen.getByDisplayValue("Pilli")).toBeTruthy();
    expect(screen.getByDisplayValue("mahima@example.com")).toBeTruthy();
    expect(screen.getByDisplayValue("9876543210")).toBeTruthy();
    expect(screen.getByLabelText("Role")).toBeTruthy();
  });

  it("keeps email and role read-only", async () => {
    render(<UserProfile />);

    const email = await screen.findByDisplayValue("mahima@example.com");
    const role = screen.getByLabelText("Role");

    expect(email).toHaveProperty("readOnly", true);
    expect(role).toHaveProperty("readOnly", true);
  });

  it("updates the profile successfully", async () => {
    updateUserProfile.mockResolvedValue({
      id: 1,
      firstName: "Mahima",
      lastName: "Pilli Updated",
      email: "mahima@example.com",
      phone: "9999999999",
      role: "CUSTOMER",
      active: true,
    });

    render(<UserProfile />);

    const lastName = await screen.findByLabelText("Last name");
    fireEvent.change(lastName, { target: { value: "Pilli Updated" } });

    fireEvent.change(screen.getByLabelText("Phone"), {
      target: { value: "9999999999" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));

    await waitFor(() => {
      expect(updateUserProfile).toHaveBeenCalledWith({
        firstName: "Mahima",
        lastName: "Pilli Updated",
        phone: "9999999999",
      });
    });

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Profile updated successfully."
    );
  });

  it("shows an error when profile loading fails", async () => {
    getUserProfile.mockRejectedValue(new Error("Network error"));

    render(<UserProfile />);

    expect(
      await screen.findByText("Unable to load your profile.")
    ).toBeTruthy();
  });
});

