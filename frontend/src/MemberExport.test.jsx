import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import MemberSearch from "./MemberSearch.jsx";
import { mockMembers } from "./mockMembers.js";

function spyOnDownload() {
  const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  const appendSpy = vi.spyOn(document.body, "appendChild");
  const createObjectURLSpy = vi.spyOn(URL, "createObjectURL");
  return { clickSpy, appendSpy, createObjectURLSpy };
}

function restoreDownloadSpies({ clickSpy, appendSpy, createObjectURLSpy }) {
  clickSpy.mockRestore();
  appendSpy.mockRestore();
  createObjectURLSpy.mockRestore();
}

describe("MemberSearch, CSV export", () => {
  it("is disabled when there are zero results", () => {
    render(<MemberSearch members={mockMembers} />);
    fireEvent.change(screen.getByLabelText("Member search"), { target: { value: "zzzz" } });
    expect(screen.getByText("Export CSV")).toBeDisabled();
  });

  it("is enabled when there is at least one result", () => {
    render(<MemberSearch members={mockMembers} />);
    expect(screen.getByText("Export CSV")).not.toBeDisabled();
  });

  it("downloads a file named with today's date", () => {
    const spies = spyOnDownload();
    render(<MemberSearch members={mockMembers} />);
    fireEvent.click(screen.getByText("Export CSV"));
    const anchorCall = spies.appendSpy.mock.calls.find((call) => call[0].tagName === "A");
    expect(anchorCall[0].download).toMatch(/^memberinsight-members-\d{4}-\d{2}-\d{2}\.csv$/);
    restoreDownloadSpies(spies);
  });

  it("exports only the currently filtered members, not the full list", async () => {
    const spies = spyOnDownload();
    render(<MemberSearch members={mockMembers} />);
    fireEvent.change(screen.getByLabelText("Year"), { target: { value: "1st year" } });
    fireEvent.click(screen.getByText("Export CSV"));
    const blobArg = spies.createObjectURLSpy.mock.calls[0][0];
    const csvText = await blobArg.text();
    const dataLines = csvText.trim().split("\r\n").slice(1);
    expect(dataLines).toHaveLength(2);
    expect(csvText).not.toContain("Yassine Trabelsi");
    restoreDownloadSpies(spies);
  });

  it("writes a real UTF-8 BOM at the start of the file", async () => {
    const spies = spyOnDownload();
    render(<MemberSearch members={mockMembers} />);
    fireEvent.click(screen.getByText("Export CSV"));
    const blobArg = spies.createObjectURLSpy.mock.calls[0][0];
    const bytes = new Uint8Array(await blobArg.arrayBuffer());
    expect([bytes[0], bytes[1], bytes[2]]).toEqual([0xef, 0xbb, 0xbf]);
    restoreDownloadSpies(spies);
  });
});
