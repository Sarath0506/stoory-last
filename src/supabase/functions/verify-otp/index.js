// supabase/functions/verify-otp/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: corsHeaders,
    });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Parse and validate request body
    let requestBody;
    try {
      const requestText = await req.text();
      if (!requestText.trim()) {
        throw new Error("Empty request body");
      }
      requestBody = JSON.parse(requestText);
    } catch (parseError) {
      console.error("JSON parsing error:", parseError);
      return new Response(
        JSON.stringify({
          success: false,
          error: "Invalid JSON in request body",
        }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const { email, otp, password } = requestBody;

    console.log("password", password);
    // Validate input
    if (!email || !otp) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Email and OTP are required",
        }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    // Validate password if provided
    if (password !== undefined) {
      if (typeof password !== "string") {
        return new Response(
          JSON.stringify({
            success: false,
            error: "Password must be a string",
          }),
          {
            status: 400,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      }

      if (password.trim().length < 6) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "Password must be at least 6 characters long",
          }),
          {
            status: 400,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      }
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Invalid email format",
        }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    // Validate OTP format (should be 6 digits)
    if (!/^\d{6}$/.test(otp.toString())) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "OTP must be a 6-digit number",
        }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    // Fetch OTP record from database
    const { data: otpRecord, error: fetchError } = await supabase
      .from("otp_store")
      .select("*")
      .eq("email", email.toLowerCase())
      .eq("otp", otp)
      .single();

    if (fetchError) {
      console.error("Error fetching OTP:", fetchError);
      if (fetchError.code === "PGRST116") {
        // No matching record found
        return new Response(
          JSON.stringify({
            success: false,
            error: "Invalid OTP or email. Please check and try again.",
          }),
          {
            status: 400,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      }
      return new Response(
        JSON.stringify({
          success: false,
          error: "Failed to verify OTP. Please try again.",
        }),
        {
          status: 500,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    // Check if OTP has expired
    const now = new Date();
    const expiresAt = new Date(otpRecord.expires_at);
    if (now > expiresAt) {
      // Delete expired OTP
      await supabase.from("otp_store").delete().eq("id", otpRecord.id);
      return new Response(
        JSON.stringify({
          success: false,
          error: "OTP has expired. Please request a new one.",
          code: "OTP_EXPIRED",
        }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    let authUser = null;
    let userData = null;

    // If password is provided, create auth user and users table record
    if (password && typeof password === "string" && password.trim()) {
      // Check if user already exists in users table
      const { data: existingUser } = await supabase
        .from("users")
        .select("user_id")
        .eq("email", email.toLowerCase())
        .single();

      if (existingUser) {
        // Delete the OTP since it's verified
        await supabase.from("otp_store").delete().eq("id", otpRecord.id);

        return new Response(
          JSON.stringify({
            success: false,
            error: "User already exists with this email.",
          }),
          {
            status: 400,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      }

      // Try to create auth user - handle the case where auth user might already exist
      const createUserParams = {
        email: email.toLowerCase(),
        password: password.toString(),
        email_confirm: true, // Skip email confirmation since OTP is verified
        created_at: Date.now(),
        user_metadata: {
          name: otpRecord.user_name || "User",
        },
      };

      console.log("Password---", createUserParams.password);

      console.log("Creating user with params:", {
        email: createUserParams.email,
        hasPassword: !!createUserParams.password,
        metadata: createUserParams.user_metadata,
      });

      const { data: authData, error: authError } =
        await supabase.auth.admin.createUser(createUserParams);

      if (authError) {
        console.error("Error creating auth user:", authError);

        // If the error is that user already exists in auth, try to get the existing user
        if (
          authError.message.includes("already been registered") ||
          authError.code === "email_exists"
        ) {
          // List all users and find the one with matching email
          const { data: allUsers, error: listError } =
            await supabase.auth.admin.listUsers();

          if (listError) {
            console.error("Error listing users:", listError);
            return new Response(
              JSON.stringify({
                success: false,
                error: "Failed to verify existing user. Please try again.",
                code: "USER_VERIFICATION_FAILED",
              }),
              {
                status: 500,
                headers: {
                  ...corsHeaders,
                  "Content-Type": "application/json",
                },
              }
            );
          }

          // Find the user with matching email
          const existingAuthUser = allUsers.users.find(
            (user) => user.email?.toLowerCase() === email.toLowerCase()
          );

          if (existingAuthUser) {
            // Auth user exists, create users table record with the existing auth user's ID
            const { data: newUser, error: userError } = await supabase
              .from("users")
              .insert({
                user_id: existingAuthUser.id, // Use existing auth user ID
                email: email.toLowerCase(),
                name: otpRecord.user_name,
                password: password.toString(),
                // email_verified: true
              })
              .select()
              .single();

            if (userError) {
              console.error(
                "Error creating user record for existing auth user:",
                userError
              );
              return new Response(
                JSON.stringify({
                  success: false,
                  error: "Failed to create user profile. Please try again.",
                  code: "PROFILE_CREATION_FAILED",
                }),
                {
                  status: 500,
                  headers: {
                    ...corsHeaders,
                    "Content-Type": "application/json",
                  },
                }
              );
            }

            userData = newUser;
            authUser = existingAuthUser;
          } else {
            return new Response(
              JSON.stringify({
                success: false,
                error: "User verification failed. Please try again.",
                code: "USER_VERIFICATION_FAILED",
              }),
              {
                status: 500,
                headers: {
                  ...corsHeaders,
                  "Content-Type": "application/json",
                },
              }
            );
          }
        } else {
          return new Response(
            JSON.stringify({
              success: false,
              error: `Failed to create user account: ${authError.message}`,
              code: "USER_CREATION_FAILED",
            }),
            {
              status: 500,
              headers: {
                ...corsHeaders,
                "Content-Type": "application/json",
              },
            }
          );
        }
      } else {
        // Auth user created successfully
        if (!authData || !authData.user || !authData.user.id) {
          console.error("Auth user creation returned invalid data:", authData);
          return new Response(
            JSON.stringify({
              success: false,
              error: "Failed to create user account - invalid response",
              code: "USER_CREATION_FAILED",
            }),
            {
              status: 500,
              headers: {
                ...corsHeaders,
                "Content-Type": "application/json",
              },
            }
          );
        }

        authUser = authData.user;
        console.log("Auth user created successfully:", authUser.id);

        // Create user record in users table
        const { data: newUser, error: userError } = await supabase
          .from("users")
          .insert({
            user_id: authUser.id, // Use the same ID as auth user
            email: email.toLowerCase(),
            name: otpRecord.user_name,
            password: password.toString(),
            // email_verified: true
            created_at: authUser.created_at,
          })
          .select()
          .single();

        if (userError) {
          console.error("Error creating user record:", userError);

          // If user table creation fails, clean up the auth user
          try {
            if (authUser && authUser.id) {
              console.log("Attempting to cleanup auth user:", authUser.id);
              await supabase.auth.admin.deleteUser(authUser.id);
            }
          } catch (deleteError) {
            console.error("Error cleaning up auth user:", deleteError);
            // Don't fail the response due to cleanup error
          }

          return new Response(
            JSON.stringify({
              success: false,
              error: "Failed to create user profile. Please try again.",
              code: "PROFILE_CREATION_FAILED",
            }),
            {
              status: 500,
              headers: {
                ...corsHeaders,
                "Content-Type": "application/json",
              },
            }
          );
        }

        userData = newUser;
      }
    }

    // OTP is valid - delete it from database (one-time use)
    const { error: deleteError } = await supabase
      .from("otp_store")
      .delete()
      .eq("id", otpRecord.id);

    if (deleteError) {
      console.error("Error deleting OTP:", deleteError);
      // Continue anyway since verification was successful
    }

    // Log successful verification
    console.log(`OTP verified successfully for email: ${email}`);

    // Return success response
    const responseData = {
      success: true,
      message: password
        ? "User account created successfully"
        : "OTP verified successfully",
      data: {
        email: email.toLowerCase(),
        userName: otpRecord.user_name,
        verifiedAt: new Date().toISOString(),
        userData: userData || {
          name: otpRecord.user_name,
          email: email.toLowerCase(),
        },
      },
    };

    // Include auth user data if account was created
    if (authUser) {
      responseData.data.authUser = {
        id: authUser.id,
        email: authUser.email,
        created_at: authUser.created_at,
      };
    }

    return new Response(JSON.stringify(responseData), {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.error("Verify OTP function error:", error);

    // Determine error type and provide appropriate message
    let errorMessage = "Internal server error. Please try again.";
    let statusCode = 500;

    if (
      error.message.includes("database") ||
      error.message.includes("connection")
    ) {
      errorMessage =
        "Database connection error. Please try again in a few moments.";
    } else if (error.message.includes("timeout")) {
      errorMessage = "Request timed out. Please try again.";
    } else if (error.message.includes("Invalid")) {
      errorMessage = error.message;
      statusCode = 400;
    }

    return new Response(
      JSON.stringify({
        success: false,
        error: errorMessage,
        code: "VERIFICATION_FAILED",
      }),
      {
        status: statusCode,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});
