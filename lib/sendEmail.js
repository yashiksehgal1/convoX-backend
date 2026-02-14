import nodemailer from 'nodemailer';
import ejs from 'ejs';
import path from 'path';

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  auth: {
    user: process.env.GMAIL_ID,
    pass: process.env.GMAIL_CONVOX_APP_PASS,
  }
});

export const sendEmail = async ({name, email, verificationCode}) => {
  try {
    const templatePath = path.join(process.cwd(), 'views', 'email.ejs');
    const htmlContent = await ejs.renderFile(templatePath, { name, email, verificationCode });

    await transporter.sendMail({
      from: 'ConvoX <no-reply@convox.com>',
      to: email,
      subject: '[CONVOX] - Verify your email with the code.',
      html: htmlContent
    });

    console.log(`Email sent successfully to ${email}`);
  } catch (error) {
    console.log("Email sending error:", error);
    throw new Error("Failed to send verification email");
  }
};
