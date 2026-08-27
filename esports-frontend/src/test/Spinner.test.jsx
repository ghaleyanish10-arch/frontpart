import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import Spinner from "../components/common/Spinner.jsx";

describe("Spinner", () => {
  it("renders with default text", () => {
    render(<Spinner />);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  it("renders with custom text", () => {
    render(<Spinner text="Fetching data" />);
    expect(screen.getByText("Fetching data")).toBeInTheDocument();
  });

  it("has accessible role", () => {
    render(<Spinner />);
    expect(screen.getByRole("status")).toBeInTheDocument();
  });
});
