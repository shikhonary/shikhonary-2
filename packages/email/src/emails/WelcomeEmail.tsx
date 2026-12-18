import { Section, Text } from "@react-email/components";
import React from "react";
import { EmailLayout, emailStyles } from "./components/EmailLayout";

interface WelcomeEmailProps {
  name: string;
}

export const WelcomeEmail = ({ name }: WelcomeEmailProps) => {
  const portalUrl = (
    process.env.NEXT_PUBLIC_TENANT_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    ""
  )
    .trim()
    .replace(/\/$/, "");

  return (
    <EmailLayout
      preview="শিখনারী পোর্টালে স্বাগতম! আপনার স্মার্ট প্রশ্নপত্র ও একাডেমিক যাত্রা শুরু করুন"
      badgeText="স্বাগতম"
    >
      <Text style={emailStyles.heading}>শিখনারী পোর্টালে স্বাগতম, {name}!</Text>

      <Text style={emailStyles.paragraph}>
        <strong>শিখনারী (Shikhonary)</strong>-তে আপনার অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে। এখন থেকে আপনি মিনিটেই বোর্ড স্ট্যান্ডার্ড প্রশ্নপত্র তৈরি, ওএমআর শিট প্রিন্ট এবং আপনার প্রতিষ্ঠানের সম্পূর্ণ একাডেমিক কার্যক্রম ডিজিটালভাবে পরিচালনা করতে পারবেন।
      </Text>

      <Section style={emailStyles.calloutBox}>
        <Text style={featureTitle}>শিখনারীতে যা যা করতে পারবেন:</Text>
        <Text style={featureItem}>
          • <strong>স্মার্ট প্রশ্ন ব্যাংক ও পেপার বিল্ডার:</strong> এমসিকিউ, সৃজনশীল, ইংরেজি ও অন্যান্য বিষয়ের প্রশ্নপত্র দ্রুত তৈরি ও প্রিন্ট করুন।
        </Text>
        <Text style={featureItem}>
          • <strong>ওএমআর ও অনলাইন পরীক্ষা:</strong> অটো-জেনারেটেড ওএমআর শিট এবং দ্রুত ফলাফল মূল্যায়ন।
        </Text>
        <Text style={{ ...featureItem, marginBottom: 0 }}>
          • <strong>প্রতিষ্ঠান ম্যানেজমেন্ট:</strong> শিক্ষক, শিক্ষার্থী, ব্যাচ ও ক্লাস ব্যবস্থাপনা এক জায়গায়।
        </Text>
      </Section>

      {portalUrl && /^https?:\/\//i.test(portalUrl) && (
        <Section style={emailStyles.buttonContainer}>
          <a href={portalUrl} style={emailStyles.button}>
            পোর্টালে প্রবেশ করুন
          </a>
        </Section>
      )}

      <Text style={emailStyles.disclaimer}>
        যেকোনো প্রশ্ন বা সহায়তার জন্য আমাদের সাপোর্ট টিমের সাথে যোগাযোগ করতে পারেন। শিখনারীর সাথে থাকার জন্য ধন্যবাদ!
      </Text>
    </EmailLayout>
  );
};

export default WelcomeEmail;

const featureTitle = {
  fontSize: "13px",
  fontWeight: "700",
  color: "#0f766e",
  margin: "0 0 8px 0",
};

const featureItem = {
  fontSize: "13.5px",
  lineHeight: "1.6",
  color: "#334155",
  margin: "0 0 6px 0",
};
