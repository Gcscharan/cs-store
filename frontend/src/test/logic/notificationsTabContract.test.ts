// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

const mockAccessToken = "delivery-test-token";

vi.mock("react-redux", () => ({
  useSelector: (selector: (state: unknown) => unknown) => selector({
    auth: { tokens: { accessToken: mockAccessToken } },
  }),
}));

vi.mock("framer-motion", () => ({
  motion: { div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => React.createElement("div", props, children) },
}));

vi.mock("lucide-react", () => {
  const Icon = () => React.createElement("span");
  return {
    Bell: Icon,
    Package: Icon,
    AlertCircle: Icon,
    CheckCircle: Icon,
    Clock: Icon,
    Filter: Icon,
    CheckCheck: Icon,
  };
});

import NotificationsTab from "@/components/delivery/NotificationsTab";

const unread = {
  id: "notification-1",
  eventType: "order.assigned",
  category: "order",
  title: "New assignment",
  body: "Order 123 was assigned",
  isRead: false,
  createdAt: "2026-12-07T10:00:00.000Z",
};

describe("delivery NotificationsTab API contract", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("loads the canonical v2 endpoint and shows an error instead of fabricated notifications", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 503 } as Response);
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ notifications: [unread] }) } as Response);

    render(React.createElement(NotificationsTab));

    expect((await screen.findByRole("alert")).textContent).toContain("Notifications are unavailable right now.");
    expect(screen.queryByText("No notifications yet")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    await screen.findByText("New assignment");
    expect(fetchMock).toHaveBeenNthCalledWith(1, "/api/notifications/v2?limit=50", expect.objectContaining({
      headers: expect.objectContaining({ Authorization: `Bearer ${mockAccessToken}` }),
    }));
    expect(fetchMock).toHaveBeenNthCalledWith(2, "/api/notifications/v2?limit=50", expect.any(Object));
  });

  it("leaves a notification unread after failed mark-read and clears it only after success", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce({ ok: true, json: async () => ({ notifications: [unread] }) } as Response)
      .mockResolvedValueOnce({ ok: false, status: 503 } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ notifications: [unread] }) } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) } as Response);

    render(React.createElement(NotificationsTab));
    const notification = await screen.findByText("New assignment");

    fireEvent.click(notification);
    expect((await screen.findByRole("alert")).textContent).toContain("Unable to mark this notification as read");
    expect(screen.getByRole("button", { name: "Mark all read" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    const refreshedNotification = await screen.findByText("New assignment");
    fireEvent.click(refreshedNotification);
    await waitFor(() => expect(screen.queryByRole("button", { name: "Mark all read" })).toBeNull());
    expect(fetchMock).toHaveBeenNthCalledWith(2, "/api/notifications/notification-1/read", expect.objectContaining({ method: "PUT" }));
    expect(fetchMock).toHaveBeenNthCalledWith(4, "/api/notifications/notification-1/read", expect.objectContaining({ method: "PUT" }));
  });
});
