import { Link, Section, Text } from "@react-email/components";
import * as React from "react";
import { EmailLayout, emailStyles } from "./components/EmailLayout";

interface InvitationEmailProps {
  tenantName: string;
  inviterName?: string;
  invitationLink: string;
  recipientName?: string;
  message?: string;
}

export const InvitationEmail = ({
  tenantName,
  inviterName = "সুপার অ্যাডমিন",
  invitationLink,
  recipientName,
  message,
}: InvitationEmailProps) => {
  const previewText = `শিখনারী প্ল্যাটফর্মে ${tenantName}-এর এডুকেশনাল পোর্টালে যুক্ত হওয়ার জন্য আপনাকে আমন্ত্রণ জানানো হয়েছে`;

  return (
    <EmailLayout preview={previewText} badgeText="পোর্টাল আমন্ত্রণ">
      <Text style={emailStyles.heading}>
        {tenantName}-এর পোর্টালে যোগদানের আমন্ত্রণ
      </Text>

      <Text style={emailStyles.paragraph}>
        প্রিয় {recipientName || "সম্মানিত শিক্ষক/প্রশাসক"},
      </Text>

      <Text style={emailStyles.paragraph}>
        <strong>{inviterName}</strong> আপনাকে স্মার্ট এডুকেশন প্ল্যাটফর্ম{" "}
        <strong>শিখনারী (Shikhonary)</strong>-তে{" "}
        <strong>{tenantName}</strong>-এর টিমে যুক্ত হওয়ার জন্য আমন্ত্রণ জানিয়েছেন।
      </Text>

      {message && (
        <Section style={emailStyles.calloutBox}>
          <Text style={messageLabel}>প্রশাসকের বার্তা:</Text>
          <Text style={messageText}>&quot;{message}&quot;</Text>
        </Section>
      )}

      <Section style={emailStyles.buttonContainer}>
        <a href={invitationLink} style={emailStyles.button}>
          আমন্ত্রণ গ্রহণ করুন এবং পোর্টালে যুক্ত হোন
        </a>
      </Section>

      <Text style={emailStyles.subtext}>
        বাটনটি কাজ না করলে নিচের লিংকটি ব্রাউজারে কপি করে পেস্ট করুন:
      </Text>

      <Text style={emailStyles.linkBox}>
        <Link href={invitationLink} style={emailStyles.link}>
          {invitationLink}
        </Link>
      </Text>

      <Text style={emailStyles.disclaimer}>
        এই আমন্ত্রণ লিংকটি আগামী ৭ দিন পর্যন্ত কার্যকর থাকবে। যদি আপনি এই আমন্ত্রণের প্রত্যাশা না করে থাকেন, তবে নির্দ্বিধায় এই বার্তাটি উপেক্ষা করতে পারেন।
      </Text>
    </EmailLayout>
  );
};

export default InvitationEmail;

const messageLabel = {
  color: "#0f766e",
  fontSize: "12px",
  fontWeight: "700",
  margin: "0 0 4px 0",
};

const messageText = {
  color: "#0f172a",
  fontSize: "14px",
  fontStyle: "italic",
  lineHeight: "1.6",
  margin: "0",
};
