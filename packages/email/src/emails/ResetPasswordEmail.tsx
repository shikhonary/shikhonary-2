import { Link, Section, Text } from "@react-email/components";
import React from "react";
import { EmailLayout, emailStyles } from "./components/EmailLayout";

interface ResetPasswordEmailProps {
  name: string;
  url: string;
}

export const ResetPasswordEmail = ({ name, url }: ResetPasswordEmailProps) => {
  return (
    <EmailLayout
      preview="শিখনারী পোর্টালে আপনার পাসওয়ার্ড রিসেট করুন"
      badgeText="পাসওয়ার্ড পুনরুদ্ধার"
    >
      <Text style={emailStyles.heading}>পাসওয়ার্ড রিসেট করার অনুরোধ</Text>

      <Text style={emailStyles.paragraph}>প্রিয় {name},</Text>

      <Text style={emailStyles.paragraph}>
        আমরা আপনার <strong>শিখনারী (Shikhonary)</strong> অ্যাকাউন্টের পাসওয়ার্ড রিসেট করার একটি অনুরোধ পেয়েছি। নতুন পাসওয়ার্ড সেট করতে নিচের বোতামটিতে ক্লিক করুন:
      </Text>

      <Section style={emailStyles.buttonContainer}>
        <a href={url} style={emailStyles.button}>
          পাসওয়ার্ড রিসেট করুন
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
        আপনার নিরাপত্তার স্বার্থে এই রিসেট লিংকটির মেয়াদ মাত্র ১ ঘণ্টা থাকবে এবং এটি একবারই ব্যবহার করা যাবে। আপনি যদি পাসওয়ার্ড রিসেটের অনুরোধ না করে থাকেন, তবে এই ইমেইলটি নিরাপদে উপেক্ষা করতে পারেন।
      </Text>
    </EmailLayout>
  );
};

export default ResetPasswordEmail;
