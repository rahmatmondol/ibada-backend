const nodemailer = require('nodemailer');
const config = require('../config/environment');
const { ApiError } = require('../utils/apiError');

/**
 * Email Service
 * Handles all email-related functionality
 */
class EmailService {
  constructor() {
    this.transporter = null;
    this.isConfigured = false;
    this.initializeTransporter();
  }

  /**
   * Initialize email transporter
   */
  initializeTransporter() {
    try {
      if (!config.email.smtp.user || !config.email.smtp.pass) {
        console.warn('[WARN] Email service not configured - emails will not be sent');
        return;
      }

      this.transporter = nodemailer.createTransport({
        host: config.email.smtp.host,
        port: config.email.smtp.port,
        secure: config.email.smtp.secure,
        auth: {
          user: config.email.smtp.user,
          pass: config.email.smtp.pass
        }
      });

      this.isConfigured = true;
      console.log('[INFO] Email service initialized successfully');
    } catch (error) {
      console.error('[ERROR] Failed to initialize email service:', error);
      console.warn('[WARN] Email service not configured - emails will not be sent');
    }
  }

  /**
   * Send email
   */
  async sendEmail(options) {
    if (!this.isConfigured) {
      console.warn('[WARN] Email not sent - service not configured', { to: options.to, subject: options.subject });
      return;
    }

    try {
      const mailOptions = {
        from: `${config.email.from.name} <${config.email.from.email}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text || this.stripHtml(options.html)
      };

      const info = await this.transporter.sendMail(mailOptions);
      
      console.log('[INFO] Email sent successfully', {
        to: options.to,
        subject: options.subject,
        messageId: info.messageId
      });
    } catch (error) {
      console.error('[ERROR] Failed to send email:', {
        error: error instanceof Error ? error.message : error,
        to: options.to,
        subject: options.subject
      });
      throw new ApiError(500, 'Failed to send email');
    }
  }

  /**
   * Strip HTML tags from text
   */
  stripHtml(html) {
    return html.replace(/<[^>]*>/g, '');
  }

  /**
   * Generate email template
   */
  generateEmailTemplate(content, title) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${title}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
          }
          .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            text-align: center;
            border-radius: 10px 10px 0 0;
          }
          .content {
            background: #f9f9f9;
            padding: 30px;
            border-radius: 0 0 10px 10px;
          }
          .button {
            display: inline-block;
            background: #667eea;
            color: white;
            padding: 12px 30px;
            text-decoration: none;
            border-radius: 5px;
            margin: 20px 0;
          }
          .footer {
            text-align: center;
            margin-top: 30px;
            color: #666;
            font-size: 14px;
          }
          .otp-code {
            background: #e8f4fd;
            border: 2px dashed #667eea;
            padding: 20px;
            text-align: center;
            font-size: 24px;
            font-weight: bold;
            color: #667eea;
            margin: 20px 0;
            border-radius: 8px;
            letter-spacing: 3px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>🕌 Ibadah App</h1>
          <p>Your Islamic Companion</p>
        </div>
        <div class="content">
          ${content}
        </div>
        <div class="footer">
          <p>This email was sent from Ibadah App</p>
          <p>If you didn't request this, please ignore this email.</p>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Send verification OTP email
   */
  async sendVerificationOTP(email, otpCode, firstName) {
    const content = `
      <h2>Welcome to Ibadah, ${firstName}! 🌙</h2>
      <p>Thank you for joining our Islamic community. To complete your registration, please verify your email address using the OTP code below:</p>
      
      <div class="otp-code">${otpCode}</div>
      
      <p><strong>Important:</strong></p>
      <ul>
        <li>This OTP will expire in 10 minutes</li>
        <li>Do not share this code with anyone</li>
        <li>If you didn't create an account, please ignore this email</li>
      </ul>
      
      <p>Once verified, you'll be able to:</p>
      <ul>
        <li>📿 Track your daily prayers and tasbih</li>
        <li>🧭 Find accurate Qibla direction</li>
        <li>🤲 Access beautiful duas and Islamic content</li>
        <li>👥 Connect with the Muslim community</li>
      </ul>
      
      <p>May Allah bless your spiritual journey!</p>
      <p><em>Barakallahu feeki</em></p>
    `;

    const html = this.generateEmailTemplate(content, 'Verify Your Email - Ibadah App');
    
    await this.sendEmail({
      to: email,
      subject: '🕌 Verify Your Email - Ibadah App',
      html
    });
  }

  /**
   * Send password reset OTP email
   */
  async sendPasswordResetOTP(email, otpCode, firstName) {
    const content = `
      <h2>Password Reset Request</h2>
      <p>Assalamu Alaikum ${firstName},</p>
      <p>We received a request to reset your password for your Ibadah account. Use the OTP code below to reset your password:</p>
      
      <div class="otp-code">${otpCode}</div>
      
      <p><strong>Security Notice:</strong></p>
      <ul>
        <li>This OTP will expire in 10 minutes</li>
        <li>Do not share this code with anyone</li>
        <li>If you didn't request a password reset, please ignore this email</li>
      </ul>
      
      <p>If you continue to have issues, please contact our support team.</p>
      <p>May Allah keep you safe and secure.</p>
    `;

    const html = this.generateEmailTemplate(content, 'Password Reset - Ibadah App');
    
    await this.sendEmail({
      to: email,
      subject: '🔐 Password Reset - Ibadah App',
      html
    });
  }

  /**
   * Send welcome email
   */
  async sendWelcomeEmail(email, firstName) {
    const content = `
      <h2>Welcome to Ibadah, ${firstName}! 🌙</h2>
      <p>Assalamu Alaikum and welcome to our Islamic community!</p>
      
      <p>Your account has been successfully verified. You can now enjoy all the features of Ibadah:</p>
      
      <div style="background: #f0f8ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <h3>🕌 What you can do now:</h3>
        <ul>
          <li><strong>📿 Prayer Tracking:</strong> Keep track of your daily prayers</li>
          <li><strong>🧭 Qibla Finder:</strong> Find accurate prayer direction anywhere</li>
          <li><strong>📖 Duas & Dhikr:</strong> Access beautiful Islamic supplications</li>
          <li><strong>⏰ Prayer Times:</strong> Get accurate prayer times for your location</li>
          <li><strong>👥 Community:</strong> Connect with fellow Muslims</li>
        </ul>
      </div>
      
      <p>We're honored to be part of your spiritual journey. May Allah accept your worship and grant you success in this life and the hereafter.</p>
      
      <p><em>Barakallahu feeki wa jazakallahu khairan</em></p>
      
      <div style="text-align: center; margin: 30px 0;">
        <a href="#" class="button">Start Your Journey</a>
      </div>
    `;

    const html = this.generateEmailTemplate(content, 'Welcome to Ibadah!');
    
    await this.sendEmail({
      to: email,
      subject: '🌙 Welcome to Ibadah - Your Islamic Journey Begins!',
      html
    });
  }

  /**
   * Test email configuration
   */
  async testEmailConfiguration() {
    if (!this.isConfigured) {
      return false;
    }

    try {
      await this.transporter.verify();
      console.log('[INFO] Email configuration test successful');
      return true;
    } catch (error) {
      console.error('[ERROR] Email configuration test failed:', error);
      return false;
    }
  }
}

module.exports = new EmailService();