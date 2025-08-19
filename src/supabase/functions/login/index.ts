// supabase/functions/login/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { createHash } from "https://deno.land/std@0.168.0/node/crypto.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Simple password hashing (in production, use proper bcrypt or similar)
const hashPassword = (password: string): string => {
  const hash = createHash("sha256");
  hash.update(password);
  return hash.digest("hex");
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

    const { email, password } = requestBody;

    // Validate input
    if (!email || !password) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Email and password are required",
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

    // Hash the provided password
    const hashedPassword = hashPassword(password);

    // Check if user exists with provided credentials
    const { data: userData, error: userError } = await supabase
      .from("users")
      .select("*")
      .eq("email", email.toLowerCase())
      .eq("password_hash", hashedPassword)
      .single();

    if (userError || !userData) {
      console.error("Login error:", userError);
      return new Response(
        JSON.stringify({
          success: false,
          error: "Invalid email or password",
        }),
        {
          status: 401,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    // Check if user account is active
    if (userData.status !== "active") {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Account is inactive. Please contact support.",
        }),
        {
          status: 403,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    // Update last login timestamp
    const { error: updateError } = await supabase
      .from("users")
      .update({
        last_login: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", userData.id);

    if (updateError) {
      console.error("Error updating last login:", updateError);
      // Don't fail the login for this, just log it
    }

    // Generate session token (in production, use proper JWT)
    const sessionToken = crypto.randomUUID();

    // Store session in database (you might want to create a sessions table)
    const { error: sessionError } = await supabase
      .from("user_sessions")
      .insert({
        user_id: userData.id,
        session_token: sessionToken,
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
        created_at: new Date().toISOString(),
      });

    if (sessionError) {
      console.error("Error creating session:", sessionError);
      return new Response(
        JSON.stringify({
          success: false,
          error: "Failed to create session",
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

    // Return success response with user data (exclude sensitive info)
    const responseData = {
      success: true,
      message: "Login successful",
      user: {
        id: userData.id,
        email: userData.email,
        name: userData.name,
        created_at: userData.created_at,
        updated_at: userData.updated_at,
        last_login: userData.last_login,
      },
      session_token: sessionToken,
    };

    return new Response(JSON.stringify(responseData), {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.error("Unexpected error:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: "Internal server error",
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
});
