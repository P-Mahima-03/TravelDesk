import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createBookingTraveller,
  getBookingTravellers,
  updateBookingTraveller,
} from "../services/travellerService";
import TravellerManagement from "./TravellerManagement";

vi.mock("../services/travellerService", () => ({
  createBookingTraveller: vi.fn(),
  getBookingTravellers: vi.fn(),
  updateBookingTraveller: vi.fn(),
}));

const booking = {
  id: 31,
  bookingReference: "TD-ABC123",
  numberOfTravellers: 3,
};

const traveller = {
  id: 8,
  bookingId: 31,
  fullName: "Taylor Jordan",
  dateOfBirth: "1990-05-10",
  gender: "NON_BINARY",
  passportNumber: "P1234567",
};

function renderTravellerManagement(canManage = true) {
  return render(
    <TravellerManagement booking={booking} canManage={canManage} />,
  );
}

describe("TravellerManagement", () => {
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it("shows booking capacity and traveller details", async () => {
    getBookingTravellers.mockResolvedValue([traveller]);
    renderTravellerManagement();

    expect(await screen.findByText("1 of 3 traveller details"))
      .toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", {
      name: "Manage traveller details",
    }));

    expect(screen.getByText("Taylor Jordan")).toBeInTheDocument();
    expect(screen.getByText("Non Binary")).toBeInTheDocument();
    expect(screen.getByText("P1234567")).toBeInTheDocument();
    expect(screen.getByText(
      new Intl.DateTimeFormat(undefined, { dateStyle: "medium" })
        .format(new Date("1990-05-10T00:00:00")),
    )).toBeInTheDocument();
  });

  it("renders legacy traveller records with missing optional details", async () => {
    getBookingTravellers.mockResolvedValue([{
      ...traveller,
      dateOfBirth: null,
      gender: null,
      passportNumber: null,
    }]);
    renderTravellerManagement(false);

    fireEvent.click(await screen.findByRole("button", {
      name: "Manage traveller details",
    }));

    expect(screen.getAllByText("Not provided")).toHaveLength(3);
  });

  it("adds a traveller and updates the current count", async () => {
    getBookingTravellers.mockResolvedValue([]);
    createBookingTraveller.mockResolvedValue(traveller);
    renderTravellerManagement();

    await screen.findByText("0 of 3 traveller details");
    fireEvent.click(screen.getByRole("button", {
      name: "Manage traveller details",
    }));
    fireEvent.click(screen.getByRole("button", { name: "Add traveller" }));
    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "Taylor Jordan" },
    });
    fireEvent.change(screen.getByLabelText("Date of birth"), {
      target: { value: "1990-05-10" },
    });
    fireEvent.change(screen.getByLabelText("Gender"), {
      target: { value: "NON_BINARY" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save traveller" }));

    await waitFor(() => {
      expect(createBookingTraveller).toHaveBeenCalledWith(31, {
        fullName: "Taylor Jordan",
        dateOfBirth: "1990-05-10",
        gender: "NON_BINARY",
        passportNumber: null,
      });
    });
    expect(await screen.findByText("1 of 3 traveller details"))
      .toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Traveller details added.",
    );
  });

  it("lets a manager edit an existing traveller", async () => {
    getBookingTravellers.mockResolvedValue([traveller]);
    updateBookingTraveller.mockResolvedValue({
      ...traveller,
      fullName: "Morgan Riley",
    });
    renderTravellerManagement();

    fireEvent.click(await screen.findByRole("button", {
      name: "Manage traveller details",
    }));
    fireEvent.click(screen.getByRole("button", {
      name: "Edit Taylor Jordan",
    }));
    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "Morgan Riley" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(updateBookingTraveller).toHaveBeenCalledWith(31, 8, {
        fullName: "Morgan Riley",
        dateOfBirth: "1990-05-10",
        gender: "NON_BINARY",
        passportNumber: "P1234567",
      });
    });
    expect(await screen.findByText("Morgan Riley")).toBeInTheDocument();
  });

  it("prevents adding details above the booking capacity", async () => {
    getBookingTravellers.mockResolvedValue([
      traveller,
      { ...traveller, id: 9, fullName: "Morgan Riley" },
      { ...traveller, id: 10, fullName: "Alex Taylor" },
    ]);
    renderTravellerManagement();

    expect(await screen.findByText("3 of 3 traveller details"))
      .toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", {
      name: "Manage traveller details",
    }));

    expect(screen.getByText("This booking has reached its traveller capacity."))
      .toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add traveller" }))
      .not.toBeInTheDocument();
  });

  it("retries traveller loading and shows the empty state", async () => {
    getBookingTravellers
      .mockRejectedValueOnce(new Error("Service unavailable"))
      .mockResolvedValueOnce([]);
    renderTravellerManagement();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Service unavailable",
    );
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    fireEvent.click(await screen.findByRole("button", {
      name: "Manage traveller details",
    }));

    expect(await screen.findByText(
      "No traveller details have been added to this booking.",
    )).toBeInTheDocument();
    expect(await screen.findByText("0 of 3 traveller details"))
      .toBeInTheDocument();
    expect(getBookingTravellers).toHaveBeenCalledTimes(2);
  });

  it("renders details read-only when management is disabled", async () => {
    getBookingTravellers.mockResolvedValue([traveller]);
    renderTravellerManagement(false);

    fireEvent.click(await screen.findByRole("button", {
      name: "Manage traveller details",
    }));

    expect(screen.getByText("Taylor Jordan")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add traveller" }))
      .not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit Taylor Jordan" }))
      .not.toBeInTheDocument();
  });
});
