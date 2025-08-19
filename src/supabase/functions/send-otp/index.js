// supabase/functions/send-otp/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import nodemailer from "https://esm.sh/nodemailer@6.9.7";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

/**
 * @typedef {Object} EmailPayload
 * @property {string} email
 * @property {number} otp
 * @property {string} userName
 */
  
// Configure nodemailer transporter
function createTransporter() {
  const smtpHost = Deno.env.get('SMTP_HOST') || 'smtp.gmail.com';
  const smtpPort = parseInt(Deno.env.get('SMTP_PORT') || '587');
  const smtpUser = Deno.env.get('SMTP_USER');
  const smtpPass = Deno.env.get('SMTP_PASS');
  
  if (!smtpUser || !smtpPass) {
    throw new Error('SMTP credentials not configured');
  }

  return nodemailer.createTransporter({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465, // true for 465, false for other ports
    auth: {
      user: smtpUser,
      pass: smtpPass, // For Gmail, use App Password
    },
    // Additional options for better reliability
    pool: true,
    maxConnections: 5,
    maxMessages: 100,
    rateDelta: 20000, // 20 seconds
    rateLimit: 5, // max 5 messages per rateDelta
  });
}

// Send email using Nodemailer
async function sendEmailWithNodemailer(to, subject, html, text) {
  // ✅ Removed the misplaced CORS check - this belongs in the main handler
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: {
        name: Deno.env.get('FROM_NAME') || 'Your App',
        address: Deno.env.get('SMTP_USER') || 'noreply@yourdomain.com'
      },
      to: to,
      subject: subject,
      html: html,
      text: text, // Plain text version for better deliverability
      // Additional headers for better deliverability
      headers: {
        'X-Mailer': 'Your App Mailer',
        'X-Priority': '1',
      },
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully:', info.messageId);
    
    // Close the transporter
    transporter.close();
    
    return {
      success: true,
      messageId: info.messageId,
      response: info.response
    };
    
  } catch (error) {
    console.error('Nodemailer error:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

// Alternative configuration for different email providers
function createTransporterForProvider(provider) {
  const smtpUser = Deno.env.get('SMTP_USER');
  const smtpPass = Deno.env.get('SMTP_PASS');
  
  if (!smtpUser || !smtpPass) {
    throw new Error('SMTP credentials not configured');
  }

  const configurations = {
    gmail: {
      service: 'gmail',
      auth: {
        user: smtpUser,
        pass: smtpPass, // Use App Password for Gmail
      },
    },
    outlook: {
      host: 'smtp-mail.outlook.com',
      port: 587,
      secure: false,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    },
    yahoo: {
      service: 'yahoo',
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    },
    custom: {
      host: Deno.env.get('SMTP_HOST'),
      port: parseInt(Deno.env.get('SMTP_PORT') || '587'),
      secure: Deno.env.get('SMTP_SECURE') === 'true',
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    }
  };

  const config = configurations[provider] || configurations.custom;
  return nodemailer.createTransporter(config);
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // ✅ Add proper JSON parsing with error handling
    let requestBody;
    try {
      const requestText = await req.text();
      if (!requestText.trim()) {
        throw new Error('Empty request body');
      }
      requestBody = JSON.parse(requestText);
    } catch (parseError) {
      console.error('JSON parsing error:', parseError);
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Invalid JSON in request body' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    const { email, otp, userName } = requestBody;

    // Validate input
    if (!email || !otp || !userName) {
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Email, OTP, and userName are required' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Invalid email format' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Store OTP in database
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
    const otpId = crypto.randomUUID();
    
    const { error: otpError } = await supabase
      .from('otp_store')
      .upsert({
        id: otpId,
        email: email.toLowerCase(),
        otp: otp, // Store as integer, not string
        expires_at: expiresAt.toISOString(),
        user_name: userName,
        created_at: new Date().toISOString()
      });

    if (otpError) {
      console.error('Error storing OTP:', otpError);
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Failed to process request' 
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Create HTML email content
    const emailHtml = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Verification Code</title>
        <style>
            body { 
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
                margin: 0; 
                padding: 20px; 
                background-color: #f5f7fa;
                color: #333;
            }
            .container { 
                max-width: 600px; 
                margin: 0 auto; 
                background: white; 
                padding: 40px; 
                border-radius: 12px; 
                box-shadow: 0 4px 20px rgba(0,0,0,0.1); 
            }
            .header { 
                text-align: center; 
                margin-bottom: 30px; 
            }
            .header h1 {
                color: #2563eb;
                margin: 0;
                font-size: 28px;
                font-weight: 600;
            }
            .greeting {
                font-size: 18px;
                margin-bottom: 20px;
                color: #374151;
            }
            .otp-container {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                border-radius: 12px;
                padding: 30px;
                text-align: center;
                margin: 30px 0;
            }
            .otp-code { 
                font-size: 36px; 
                font-weight: bold; 
                color: white;
                letter-spacing: 8px; 
                margin: 10px 0;
                text-shadow: 0 2px 4px rgba(0,0,0,0.3);
            }
            .otp-label {
                color: #e5e7eb;
                font-size: 14px;
                margin-bottom: 10px;
                text-transform: uppercase;
                letter-spacing: 1px;
            }
            .warning {
                background-color: #fef3cd;
                border: 1px solid #fecaca;
                color: #92400e;
                padding: 15px;
                border-radius: 8px;
                margin: 20px 0;
                font-size: 14px;
            }
            .footer { 
                margin-top: 40px; 
                padding-top: 20px; 
                border-top: 1px solid #e5e7eb; 
                color: #6b7280; 
                font-size: 14px; 
                text-align: center;
            }
            .security-note {
                background-color: #f0f9ff;
                border-left: 4px solid #0ea5e9;
                padding: 15px;
                margin: 20px 0;
                font-size: 14px;
                color: #0c4a6e;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🔐 Email Verification</h1>
            </div>
            
            <div class="greeting">Hello <strong>${userName}</strong>,</div>
            
            <p>We received a request to verify your email address. Please use the verification code below to complete your registration:</p>
            
            <div class="otp-container">
                <div class="otp-label">Your Verification Code</div>
                <div class="otp-code">${otp}</div>
            </div>
            
            <div class="warning">
                ⚠️ <strong>Important:</strong> This code is valid for <strong>5 minutes</strong> only and can only be used once.
            </div>
            
            <div class="security-note">
                <strong>Security Note:</strong> If you didn't request this verification code, please ignore this email and consider changing your password if you have an existing account with us.
            </div>
            
            <div class="footer">
                <p><strong>Your App Team</strong></p>
                <p>This is an automated message, please do not reply to this email.</p>
                <p style="font-size: 12px; color: #9ca3af; margin-top: 20px;">
                    Sent on ${new Date().toLocaleString()}
                </p>
            </div>
        </div>
    </body>
    </html>`;

    // Create plain text version
    const emailText = `
    Hello ${userName},

    Your email verification code is: ${otp}

    This code is valid for 5 minutes only.

    If you didn't request this verification code, please ignore this email.

    Best regards,
    Your App Team

    ---
    This is an automated message, please do not reply.
    `;

    // Send email using Nodemailer
    console.log('Sending email to:', email);
    const emailResult = await sendEmailWithNodemailer(
      email, 
      '🔐 Your Verification Code - Action Required', 
      emailHtml,
      emailText
    );
    
    if (!emailResult.success) {
      // Clean up stored OTP if email failed
      await supabase
        .from('otp_store')
        .delete()
        .eq('id', otpId);
      
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Failed to send verification email. Please check your email address and try again.',
          details: emailResult.error
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Verification code sent successfully to your email',
        otpId: otpId,
        email: email.toLowerCase(),
        messageId: emailResult.messageId
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Send OTP function error:', error);
    
    // Check if it's a nodemailer-specific error
    let errorMessage = 'Internal server error. Please try again.';
    if (error.message.includes('SMTP')) {
      errorMessage = 'Email service temporarily unavailable. Please try again in a few minutes.';
    } else if (error.message.includes('auth')) {
      errorMessage = 'Email authentication failed. Please contact support.';
    } else if (error.message.includes('timeout')) {
      errorMessage = 'Email sending timed out. Please try again.';
    }

    return new Response(
      JSON.stringify({ 
        success: false,
        error: errorMessage,
        code: 'EMAIL_SEND_FAILED'
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});