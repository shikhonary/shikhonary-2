import { Link, Section, Text } from "@react-email/components";
import React from "react";
import { EmailLayout, emailStyles } from "./components/EmailLayout";

interface VerificationEmailProps {
  name: string;
  url: string;
}

export const VerificationEmail = ({ name, url }: VerificationEmailProps) => {
  return (
    <EmailLayout
      preview="শিখনারী পোর্টালে আপনার ইমেইল ঠিকানা ভেরিফাই করুন"
      badgeText="ইমেইল যাচাইকরণ"
    >
      <Text style={emailStyles.heading}>আপনার ইমেইল ঠিকানা ভেরিফাই করুন</Text>

      <Text style={emailStyles.paragraph}>প্রিয় {name},</Text>

      <Text style={emailStyles.paragraph}>
        <strong>শিখনারী (Shikhonary)</strong> পোর্টালে যুক্ত হওয়ার জন্য আপনাকে আন্তরিক অভিনন্দন! আপনার অ্যাকাউন্টটি সক্রিয় করতে এবং স্মার্ট প্রশ্নপত্র ও একাডেমিক ড্যাশবোর্ডে প্রবেশ করতে নিচের বোতামে ক্লিক করে ইমেইল ঠিকানাটি ভেরিফাই করে নিন:
      </Text>

      <Section style={emailStyles.buttonContainer}>
        <a href={url} style={emailStyles.button}>
          ইমেইল ভেরিফাই করুন
        </a>
      </Section>

      <Text style={emailStyles.subtext}>
        যদি উপরের বোতামটি কাজ না করে, তাহলে নিচের লিংকটি কপি করে আপনার ব্রাউজারে পেস্ট করুন:
      </Text>

      <Text style={emailStyles.linkBox}>
        <Link href={url} style={emailStyles.link}>
          {url}
        </Link>
      </Text>

      <Text style={emailStyles.disclaimer}>
        আপনার নিরাপত্তার স্বার্থে এই ভেরিফিকেশন লিংকটির মেয়াদ মাত্র ১ ঘণ্টা থাকবে। আপনি যদি নিজে শিখনারীতে অ্যাকাউন্ট তৈরি না করে থাকেন, তাহলে এই ইমেইলটি উপেক্ষা করতে পারেন।
      </Text>
    </EmailLayout>
  );
};

export default VerificationEmail;
