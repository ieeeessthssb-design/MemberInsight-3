import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import AttritionRiskCard from "./AttritionRiskCard.jsx";

// Same shape as backend schemas.MemberAttritionOut.
function prediction(overrides = {}) {
  return {
    member_id: 8,
    status: "predicted",
    risk_probability: 0.72,
    risk_level: "high",
    top_factors: [
      { feature: "events_attended", contribution: 0.9, direction: "below_average" },
      { feature: "specialty=Telecom", contribution: 0.5, direction: null },
      { feature: "brand_new_feature", contribution: 0.1, direction: null },
    ],
    model: {
      n_train: 44,
      n_inactive: 34,
      cv_roc_auc: 0.644,
      cv_accuracy: 0.659,
      majority_baseline_accuracy: 0.773,
    },
    reference_date: "2026-07-22",
    warning: null,
    ...overrides,
  };
}

function noPrediction(status) {
  return {
    ...prediction(),
    status,
    risk_probability: null,
    risk_level: null,
    top_factors: [],
    model: null,
  };
}

describe("AttritionRiskCard", () => {
  it("shows the band, probability, readable factors and model quality", () => {
    render(<AttritionRiskCard data={prediction()} />);

    expect(screen.getByText("Attrition risk")).toBeInTheDocument();
    expect(screen.getByText("High risk")).toBeInTheDocument();
    expect(screen.getByText(/72% resemblance/)).toBeInTheDocument();
    expect(screen.getByText("Fewer events attended than average")).toBeInTheDocument();
    expect(screen.getByText("Specialty: Telecom")).toBeInTheDocument();
    // An unknown feature still renders, using its raw key.
    expect(screen.getByText("brand_new_feature")).toBeInTheDocument();
    expect(screen.getByText(/AUC 0\.64 \(0\.50 = chance\)/)).toBeInTheDocument();
    expect(screen.getByText(/66% vs 77%/)).toBeInTheDocument();
    expect(screen.getByText(/not a\s+forecast/)).toBeInTheDocument();
  });

  it.each([
    ["low", "Low risk"],
    ["medium", "Medium risk"],
  ])("labels the %s band", (level, label) => {
    render(<AttritionRiskCard data={prediction({ risk_level: level })} />);
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("shows the warning only when the backend sends one", () => {
    const { rerender } = render(<AttritionRiskCard data={prediction()} />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    rerender(<AttritionRiskCard data={prediction({ warning: "The model barely beats guessing." })} />);
    expect(screen.getByRole("status")).toHaveTextContent("The model barely beats guessing.");
  });

  it.each([
    ["already_inactive", /already inactive/],
    ["insufficient_history", /too new to assess/],
    ["insufficient_data", /Not enough active and inactive members/],
  ])("explains the %s status instead of showing a prediction", (status, message) => {
    render(<AttritionRiskCard data={noPrediction(status)} />);
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(screen.queryByText(/^(High|Medium|Low) risk$/)).not.toBeInTheDocument();
  });
});
