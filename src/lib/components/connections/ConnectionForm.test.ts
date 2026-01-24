import {
  render,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/svelte/svelte5";
import { describe, it, expect, beforeEach, vi } from "vitest";
import "@testing-library/jest-dom";
import ConnectionForm from "$lib/components/connections/ConnectionForm.svelte";
import { createMockProfile } from "$lib/test/utils";

describe("ConnectionForm", () => {
  let mockOnSave: any;
  let mockOnCancel: any;

  beforeEach(() => {
    mockOnSave = vi.fn();
    mockOnCancel = vi.fn();
  });

  describe("Rendering", () => {
    it("should render form fields correctly", async () => {
      // Arrange
      const mockProfile = createMockProfile();

      // Act
      render(ConnectionForm, {
        props: {
          profile: mockProfile,
          onSave: mockOnSave,
          onCancel: mockOnCancel,
          isLoading: false,
        },
      });

      // Assert
      expect(screen.getByTestId("connection-form")).toBeInTheDocument();
      expect(screen.getByTestId("connection-name")).toBeInTheDocument();
      expect(screen.getByTestId("connection-host")).toBeInTheDocument();
      expect(screen.getByTestId("connection-port")).toBeInTheDocument();
      expect(screen.getByTestId("connection-client-id")).toBeInTheDocument();
      expect(screen.getByTestId("connection-username")).toBeInTheDocument();
      expect(screen.getByTestId("connection-password")).toBeInTheDocument();
      expect(screen.getByTestId("save-connection-button")).toBeInTheDocument();
      expect(
        screen.getByTestId("cancel-connection-button"),
      ).toBeInTheDocument();
    });

    it("should populate fields with profile data", async () => {
      // Arrange
      const mockProfile = createMockProfile({
        name: "Test Profile",
        host: "test.example.com",
        port: 8883,
        client_id: "test_client",
        username: "testuser",
        password: "testpass",
        use_tls: true,
      });

      // Act
      render(ConnectionForm, {
        props: {
          profile: mockProfile,
          onSave: mockOnSave,
          onCancel: mockOnCancel,
          isLoading: false,
        },
      });

      // Assert
      const nameInput = screen.getByTestId(
        "connection-name",
      ) as HTMLInputElement;
      const hostInput = screen.getByTestId(
        "connection-host",
      ) as HTMLInputElement;
      const portInput = screen.getByTestId(
        "connection-port",
      ) as HTMLInputElement;
      const clientIdInput = screen.getByTestId(
        "connection-client-id",
      ) as HTMLInputElement;
      const usernameInput = screen.getByTestId(
        "connection-username",
      ) as HTMLInputElement;
      const passwordInput = screen.getByTestId(
        "connection-password",
      ) as HTMLInputElement;

      expect(nameInput.value).toBe("Test Profile");
      expect(hostInput.value).toBe("test.example.com");
      expect(portInput.value).toBe("8883");
      expect(clientIdInput.value).toBe("test_client");
      expect(usernameInput.value).toBe("testuser");
      expect(passwordInput.value).toBe("testpass");
    });

    it("should show loading state", async () => {
      // Arrange
      const mockProfile = createMockProfile();

      // Act
      render(ConnectionForm, {
        props: {
          profile: mockProfile,
          onSave: mockOnSave,
          onCancel: mockOnCancel,
          isLoading: true,
        },
      });

      // Assert
      const saveButton = screen.getByTestId("save-connection-button");
      expect(saveButton).toBeDisabled();
      expect(saveButton).toHaveTextContent("Saving...");
    });
  });

  describe("Form Submission", () => {
    it("should call onSave with form data when submitted", async () => {
      // Arrange
      const mockProfile = createMockProfile();
      render(ConnectionForm, {
        props: {
          profile: mockProfile,
          onSave: mockOnSave,
          onCancel: mockOnCancel,
          isLoading: false,
        },
      });

      // Act - fill form and submit
      const nameInput = screen.getByTestId(
        "connection-name",
      ) as HTMLInputElement;
      fireEvent.input(nameInput, { target: { value: "New Connection" } });
      fireEvent.change(nameInput, { target: { value: "New Connection" } });

      const saveButton = screen.getByTestId("save-connection-button");
      await fireEvent.click(saveButton);

      // Assert
      expect(mockOnSave).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "New Connection",
        }),
      );
    });

    it("should handle save failure", async () => {
      // Arrange
      const mockProfile = createMockProfile();
      const errorMessage = "Connection failed";
      mockOnSave.mockRejectedValue(new Error(errorMessage));

      render(ConnectionForm, {
        props: {
          profile: mockProfile,
          onSave: mockOnSave,
          onCancel: mockOnCancel,
          isLoading: false,
        },
      });

      // Act
      const saveButton = screen.getByTestId("save-connection-button");
      await fireEvent.click(saveButton);

      // Assert
      await waitFor(() => {
        expect(screen.getByTestId("validation-error")).toBeInTheDocument();
        expect(screen.getByTestId("validation-error")).toHaveTextContent(
          errorMessage,
        );
      });
    });

    it("should call onCancel when cancel is clicked", async () => {
      // Arrange
      const mockProfile = createMockProfile();
      render(ConnectionForm, {
        props: {
          profile: mockProfile,
          onSave: mockOnSave,
          onCancel: mockOnCancel,
          isLoading: false,
        },
      });

      // Act
      const cancelButton = screen.getByTestId("cancel-connection-button");
      await fireEvent.click(cancelButton);

      // Assert
      expect(mockOnCancel).toHaveBeenCalled();
    });
  });

  describe("Form Validation", () => {
    it("should show validation error when save fails", async () => {
      // Arrange
      const mockProfile = createMockProfile();
      const errorMessage = "Connection failed";
      mockOnSave.mockRejectedValue(new Error(errorMessage));

      render(ConnectionForm, {
        props: {
          profile: mockProfile,
          onSave: mockOnSave,
          onCancel: mockOnCancel,
          isLoading: false,
        },
      });

      // Act
      const saveButton = screen.getByTestId("save-connection-button");
      await fireEvent.click(saveButton);

      // Assert
      await waitFor(() => {
        expect(screen.getByTestId("validation-error")).toBeInTheDocument();
        expect(screen.getByTestId("validation-error")).toHaveTextContent(
          errorMessage,
        );
      });
    });
  });

  describe("Advanced Settings", () => {
    it("should toggle advanced settings visibility", async () => {
      // Arrange
      const mockProfile = createMockProfile();
      render(ConnectionForm, {
        props: {
          profile: mockProfile,
          onSave: mockOnSave,
          onCancel: mockOnCancel,
          isLoading: false,
        },
      });

      // Act - toggle advanced settings
      const advancedButton = screen.getByText("Advanced Settings");
      await fireEvent.click(advancedButton);

      // Assert
      await waitFor(() => {
        expect(screen.getByTestId("connection-keep-alive")).toBeInTheDocument();
        expect(
          screen.getByTestId("connection-max-packet-size"),
        ).toBeInTheDocument();
      });
    });
  });
});
