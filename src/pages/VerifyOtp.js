import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { verifyOtpForSignup } from "../config/supabase.js";
import { useAuth } from "../contexts/AuthContext.js";

export default function VerifyOtpPage() {
  const [otp, setOtp] = useState(Array(6).fill(""));
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const location = useLocation();
  const navigate = useNavigate();
  const { updateUser } = useAuth();

  // Get user data from navigation state or sessionStorage
  const userEmail =
    location.state?.email ||
    JSON.parse(sessionStorage.getItem("pendingUser") || "{}").email;
  const userName =
    location.state?.name ||
    JSON.parse(sessionStorage.getItem("pendingUser") || "{}").name;
  const pendingUser = JSON.parse(sessionStorage.getItem("pendingUser") || "{}");

  console.log("VerifyOtpPage - pendingUser data:", pendingUser);

  useEffect(() => {
    // Redirect if no email found
    if (!userEmail) {
      navigate("/signup");
    }
  }, [userEmail, navigate]);

  const handleChange = (value, index) => {
    if (/^[0-9]?$/.test(value)) {
      const newOtp = [...otp];
      newOtp[index] = value;
      setOtp(newOtp);

      // Auto focus next input
      if (value && index < 5) {
        const nextInput = document.getElementById(`otp-${index + 1}`);
        if (nextInput) nextInput.focus();
      }
    }
  };

  const handleKeyDown = (e, index) => {
    // Handle backspace to move to previous input
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`);
      if (prevInput) prevInput.focus();
    }
  };

  const handleVerify = async () => {
    const otpValue = otp.join("");
    if (otpValue.length !== 6) {
      setError("Please enter all 6 digits");
      return;
    }

    setIsLoading(true);
    setError("");
    setSuccess("");

    try {
      // Debug logging
      console.log("Verification attempt:", {
        email: userEmail,
        otp: otpValue,
        password: pendingUser?.password ? "[PROVIDED]" : "[NOT PROVIDED]",
        passwordType: typeof pendingUser?.password,
        pendingUser: pendingUser,
      });

      // Check if we have a password (for signup)
      if (!pendingUser?.password) {
        setError("Password not found. Please start the signup process again.");
        setTimeout(() => {
          navigate("/signup");
        }, 2000);
        return;
      }

      // Ensure password is a string
      const password = String(pendingUser.password).trim();

      if (password.length < 6) {
        setError(
          "Password must be at least 6 characters long. Please restart signup."
        );
        setTimeout(() => {
          navigate("/signup");
        }, 2000);
        return;
      }

      // Call the verify OTP function with proper parameters
      const result = await verifyOtpForSignup(userEmail, otpValue, password);

      if (result.error) {
        setError(result.error.message || "Invalid OTP. Please try again.");
      } else {
        // Clear session storage
        sessionStorage.removeItem("pendingUser");

        // Update auth context with user data
        if (result.data.user) {
          updateUser(result.data.user);
        }

        // Show success message
        setSuccess("Account created successfully! Redirecting...");
        setError("");

        console.log("Verification successful:", result.data);

        // Redirect to home page after successful signup
        setTimeout(() => {
          navigate("/", { replace: true });
        }, 1500);
      }
    } catch (err) {
      console.error("Verification error:", err);
      setError("Failed to verify OTP. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const isComplete = otp.every((digit) => digit !== "");

  if (!userEmail) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Redirecting...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.header}>
          <h1 style={styles.title}>Verify OTP</h1>
          <p style={styles.subtitle}>
            Enter the 6-digit code sent to <strong>{userEmail}</strong>
          </p>
        </div>

        <div style={styles.otpContainer}>
          {otp.map((digit, i) => (
            <input
              key={i}
              id={`otp-${i}`}
              type="text"
              value={digit}
              maxLength={1}
              onChange={(e) => handleChange(e.target.value, i)}
              onKeyDown={(e) => handleKeyDown(e, i)}
              style={{
                ...styles.otpInput,
                ...(digit ? styles.otpInputFilled : {}),
              }}
              autoComplete="off"
            />
          ))}
        </div>

        {error && <div style={styles.errorMessage}>{error}</div>}

        {success && <div style={styles.successMessage}>{success}</div>}

        <button
          style={{
            ...styles.verifyButton,
            ...(isLoading || !isComplete ? styles.verifyButtonDisabled : {}),
          }}
          onClick={handleVerify}
          disabled={isLoading || !isComplete}
        >
          {isLoading ? "Verifying..." : "Verify OTP"}
        </button>

        <div style={styles.helpText}>
          <p>
            Didn't receive the code? Check your spam folder or try signing up
            again.
          </p>
        </div>

        {/* Debug info (remove in production) */}
        {process.env.NODE_ENV === "development" && (
          <div style={styles.debugInfo}>
            <strong>Debug Info:</strong>
            <br />
            Email: {userEmail}
            <br />
            Has Password: {pendingUser?.password ? "Yes" : "No"}
            <br />
            Password Type: {typeof pendingUser?.password}
            <br />
            Pending User Keys: {Object.keys(pendingUser).join(", ")}
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f3f4f6",
    padding: "20px",
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  },
  card: {
    width: "100%",
    maxWidth: "400px",
    backgroundColor: "white",
    padding: "40px 30px",
    borderRadius: "16px",
    boxShadow:
      "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
    animation: "slideUp 0.5s ease-out",
  },
  header: {
    textAlign: "center",
    marginBottom: "30px",
  },
  title: {
    fontSize: "28px",
    fontWeight: "700",
    color: "#111827",
    margin: "0 0 10px 0",
  },
  subtitle: {
    fontSize: "16px",
    color: "#6b7280",
    margin: "0",
    lineHeight: "1.5",
  },
  otpContainer: {
    display: "flex",
    justifyContent: "center",
    gap: "10px",
    marginBottom: "20px",
  },
  otpInput: {
    width: "50px",
    height: "50px",
    textAlign: "center",
    fontSize: "20px",
    fontWeight: "600",
    border: "2px solid #d1d5db",
    borderRadius: "8px",
    outline: "none",
    transition: "all 0.2s ease",
    backgroundColor: "white",
  },
  otpInputFilled: {
    borderColor: "#3b82f6",
    backgroundColor: "#eff6ff",
  },
  errorMessage: {
    color: "#ef4444",
    fontSize: "14px",
    textAlign: "center",
    marginBottom: "20px",
    padding: "10px",
    backgroundColor: "#fef2f2",
    border: "1px solid #fecaca",
    borderRadius: "6px",
  },
  successMessage: {
    color: "#059669",
    fontSize: "14px",
    textAlign: "center",
    marginBottom: "20px",
    padding: "10px",
    backgroundColor: "#ecfdf5",
    border: "1px solid #a7f3d0",
    borderRadius: "6px",
  },
  verifyButton: {
    width: "100%",
    padding: "14px 20px",
    fontSize: "16px",
    fontWeight: "600",
    color: "white",
    backgroundColor: "#3b82f6",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "all 0.2s ease",
    marginBottom: "20px",
  },
  verifyButtonDisabled: {
    backgroundColor: "#9ca3af",
    cursor: "not-allowed",
  },
  helpText: {
    textAlign: "center",
    fontSize: "14px",
    color: "#6b7280",
    marginTop: "20px",
  },
  debugInfo: {
    marginTop: "20px",
    fontSize: "12px",
    color: "#666",
    padding: "10px",
    backgroundColor: "#f9f9f9",
    borderRadius: "4px",
  },
};

// Add CSS animation keyframes
const styleSheet = document.createElement("style");
styleSheet.type = "text/css";
styleSheet.innerText = `
  @keyframes slideUp {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  input:focus {
    border-color: #3b82f6 !important;
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1) !important;
  }

  button:hover:not(:disabled) {
    transform: translateY(-1px);
  }

  .verify-button:hover:not(:disabled) {
    background-color: #2563eb !important;
  }
`;
document.head.appendChild(styleSheet);
