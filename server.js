import express from "express";
import twilio from "twilio";
import dotenv from "dotenv";
import helmet from "helmet";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";

const app = express();
dotenv.config();

app.use(helmet());

const smslimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 3, // max 5 request per IP

  keyGenerator: (req) => {
    return ipKeyGenerator(req); // limit based on IP
  },

  handler: (req, res) => {
    return res.status(429).json({
      success: false,
      message: "Too many requests for this IP. Try again after 15 minutes.",
    });
  },
});

app.use(express.json());
app.use(smslimiter);

const accountSid = process.env.accountSid;
const authToken = process.env.authToken;

if (!accountSid || !authToken) {
  console.error("Missing Twilio credentials"); 
  process.exit(1);
} 
if (!process.env.twilioPhoneNo) { 
  console.error("Missing Twilio phone number");
  process.exit(1);
}
// authenticate twilio account
const client = new twilio(accountSid, authToken);

// SMS sending route
app.post("/send-sms", async (req, res) => {
  const { to, message } = req.body;

  if (!to || !message) {
    return res.status(400).json({
      message: "Phone number and message are required.",
    });
  }
  try {
    const result = await client.messages.create({
      body: message,
      from: process.env.twilioPhoneNo,
      to,
    });

    return res.status(200).json({
      sid: result.sid,
      message: "SMS send successfully.",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to send SMS !",
    });
  }
});

// home route
app.get("/", (req, res) => {
  return res.status(200).json({
    message: "Home Page",
  });
});

// unknown route
app.use((req, res) => {
  return res.status(404).json({
    message: "Page Not Found !",
  });
});

// global error handling route
app.use((err, req, res, next) => {
  return res.status(500).json({
    message: "Internal Server Error !",
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`server started at PORT : ${PORT}`);
});
