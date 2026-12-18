import {
  Body,
  Container,
  Head,
  Html,
  Img,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import React from "react";

export function getShikhonaryLogoUrl(): string {
  const explicit = process.env.EMAIL_LOGO_URL?.trim();
  if (explicit) return explicit;

  const baseUrl = (
    process.env.NEXT_PUBLIC_TENANT_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    ""
  )
    .trim()
    .replace(/\/$/, "");

  if (baseUrl && /^https?:\/\//i.test(baseUrl)) {
    return `${baseUrl}/Logo.jpg`;
  }

  return "";
}

interface EmailLayoutProps {
  preview: string;
  badgeText?: string;
  children: React.ReactNode;
}

export const EmailLayout = ({
  preview,
  badgeText = "SMART EDTECH",
  children,
}: EmailLayoutProps) => {
  const logoUrl = getShikhonaryLogoUrl();

  return (
    <Html lang="bn">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={main}>
        <Container style={container}>
          {/* Main Card */}
          <Section style={card}>
            {/* Top Neon Accent Bar */}
            <div style={topAccentBar} />

            {/* Dark Obsidian Brand Header */}
            <Section style={brandHeader}>
              {logoUrl ? (
                <div style={logoFrame}>
                  <Img
                    src={logoUrl}
                    alt="শিখনারী (Shikhonary)"
                    width="52"
                    height="52"
                    style={logoImage}
                  />
                </div>
              ) : (
                <div style={logoFallback}>S</div>
              )}

              <Text style={brandTitle}>শিখনারী পোর্টাল</Text>
              <Text style={brandSubtitle}>
                স্মার্ট প্রশ্নপত্র ও শিক্ষা প্রতিষ্ঠান ম্যানেজমেন্ট প্ল্যাটফর্ম
              </Text>
              <div style={badgeWrap}>
                <span style={badgePill}>{badgeText}</span>
              </div>
            </Section>

            {/* Body Content */}
            <Section style={cardBody}>{children}</Section>
          </Section>

          {/* Footer */}
          <Section style={footer}>
            <Text style={footerBrand}>
              শিখনারী (Shikhonary) — ডিজিটাল শিক্ষাপ্রতিষ্ঠানের স্মার্ট সমাধান
            </Text>
            <Text style={footerText}>
              © ২০২৬ শিখনারী। সর্বস্বত্ব সংরক্ষিত।
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
};

export const emailStyles = {
  heading: {
    fontSize: "21px",
    fontWeight: "700",
    color: "#0f172a",
    lineHeight: "1.4",
    margin: "0 0 18px 0",
  },
  paragraph: {
    fontSize: "15px",
    lineHeight: "1.65",
    color: "#334155",
    margin: "0 0 16px 0",
  },
  buttonContainer: {
    textAlign: "center" as const,
    margin: "28px 0",
  },
  button: {
    backgroundColor: "#2e268c",
    backgroundImage: "linear-gradient(90deg, #2e268c 0%, #3446c8 60%, #12b886 100%)",
    borderRadius: "10px",
    color: "#ffffff",
    fontSize: "15px",
    fontWeight: "700",
    textDecoration: "none",
    textAlign: "center" as const,
    display: "inline-block",
    padding: "13px 32px",
  },
  subtext: {
    fontSize: "13px",
    lineHeight: "1.6",
    color: "#64748b",
    margin: "0 0 10px 0",
  },
  linkBox: {
    backgroundColor: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
    padding: "10px 14px",
    margin: "0 0 20px 0",
    fontSize: "12px",
    lineHeight: "1.5",
    wordBreak: "break-all" as const,
  },
  link: {
    color: "#3446c8",
    textDecoration: "underline",
  },
  disclaimer: {
    fontSize: "12.5px",
    lineHeight: "1.6",
    color: "#64748b",
    borderTop: "1px solid #e2e8f0",
    paddingTop: "18px",
    margin: "20px 0 0 0",
  },
  calloutBox: {
    backgroundColor: "#f0fdf9",
    borderLeft: "4px solid #12b886",
    borderRadius: "8px",
    padding: "14px 16px",
    margin: "18px 0",
  },
};

const main = {
  backgroundColor: "#f1f5f9",
  fontFamily:
    'Kalpurush, SolaimanLipi, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif',
  margin: "0",
  padding: "0",
};

const container = {
  margin: "0 auto",
  padding: "32px 16px 40px",
  maxWidth: "580px",
};

const card = {
  backgroundColor: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: "16px",
  overflow: "hidden" as const,
  boxShadow: "0 8px 24px rgba(15, 23, 42, 0.06)",
};

const topAccentBar = {
  height: "4px",
  width: "100%",
  backgroundColor: "#2e268c",
  backgroundImage: "linear-gradient(90deg, #2e268c 0%, #06b6d4 55%, #2fe6b5 100%)",
};

const brandHeader = {
  backgroundColor: "#090d1a",
  padding: "28px 24px 24px",
  textAlign: "center" as const,
};

const logoFrame = {
  display: "inline-block",
  backgroundColor: "#ffffff",
  borderRadius: "14px",
  padding: "6px",
  border: "2px solid #2fe6b5",
  marginBottom: "12px",
};

const logoImage = {
  display: "block",
  margin: "0 auto",
  borderRadius: "8px",
  objectFit: "contain" as const,
};

const logoFallback = {
  display: "inline-block",
  width: "52px",
  height: "52px",
  lineHeight: "52px",
  borderRadius: "14px",
  backgroundColor: "#2e268c",
  color: "#2fe6b5",
  fontSize: "26px",
  fontWeight: "800",
  marginBottom: "12px",
  border: "2px solid #2fe6b5",
};

const brandTitle = {
  fontSize: "20px",
  fontWeight: "800",
  color: "#ffffff",
  margin: "0",
  lineHeight: "1.3",
};

const brandSubtitle = {
  fontSize: "12.5px",
  color: "#94a3b8",
  margin: "6px 0 12px 0",
  lineHeight: "1.4",
};

const badgeWrap = {
  textAlign: "center" as const,
};

const badgePill = {
  display: "inline-block",
  fontSize: "10px",
  fontWeight: "700",
  letterSpacing: "0.08em",
  color: "#2fe6b5",
  backgroundColor: "rgba(47, 230, 181, 0.12)",
  border: "1px solid rgba(47, 230, 181, 0.3)",
  borderRadius: "999px",
  padding: "3px 10px",
};

const cardBody = {
  padding: "32px 28px",
};

const footer = {
  textAlign: "center" as const,
  padding: "20px 12px 0",
};

const footerBrand = {
  fontSize: "12px",
  fontWeight: "600",
  color: "#64748b",
  margin: "0 0 4px 0",
  lineHeight: "1.5",
};

const footerText = {
  fontSize: "11.5px",
  color: "#94a3b8",
  margin: "0",
  lineHeight: "1.5",
};
