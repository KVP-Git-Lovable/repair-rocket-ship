import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import EmployeeLayout from "@/components/EmployeeLayout";

const auth = { isHr: false, loading: false };
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => auth }));

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<EmployeeLayout />}>
          <Route path="/staff/*" element={<p>page content</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

describe("employee pages", () => {
  afterEach(cleanup);

  it("lets ordinary users open only their own attendance, leave and learning", () => {
    auth.isHr = false;
    for (const page of ["attendance", "leave", "lms"]) {
      open(`/staff/${page}`);
      expect(screen.queryByText("page content")).not.toBeNull();
      cleanup();
    }
    for (const page of ["offboarding", "recruitment", "performance", "performance-reviews", "feedback"]) {
      open(`/staff/${page}`);
      expect(screen.queryByText("page content")).toBeNull();
      cleanup();
    }
  });

  it("lets HR users open HR pages", () => {
    auth.isHr = true;
    open("/staff/offboarding");
    expect(screen.queryByText("page content")).not.toBeNull();
  });
});
