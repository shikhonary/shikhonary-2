"use client";

import React, { useState } from "react";
import { Mail, MapPin, Phone, Send, CheckCircle2 } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Textarea } from "@workspace/ui/components/textarea";
import { toast } from "@workspace/ui/components/sonner";
import { SiteHeader } from "@/modules/layout/site-header";
import { SiteFooter } from "@/modules/layout/site-footer";
import { PageContainer } from "@/modules/layout/page-container";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [institution, setInstitution] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !message.trim()) return;
    setSubmitted(true);
    toast.success("আপনার বার্তা গ্রহণ করা হয়েছে। শীঘ্রই আমাদের টিম যোগাযোগ করবে।");
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader />

      <main className="flex-1 py-12 sm:py-16">
        <PageContainer>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-3">
                <span className="badge-indigo font-solaiman inline-block">
                  যোগাযোগ ও সহায়তা
                </span>
                <h1 className="text-3xl sm:text-4xl font-black text-foreground font-solaiman">
                  আমাদের সাথে কথা বলুন
                </h1>
                <p className="text-sm sm:text-base text-on-surface-variant font-solaiman leading-relaxed">
                  সাবস্ক্রিপশন, কাস্টম ক্যাম্পাস প্যাকেজ, OMR ডেমো অথবা কারিগরি যেকোনো
                  সহায়তার জন্য আমাদের বার্তা পাঠান।
                </p>
              </div>

              <div className="space-y-3">
                <div className="rounded-2xl border border-border bg-card p-4 flex items-start gap-3">
                  <Mail className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                  <div className="font-solaiman">
                    <p className="text-xs text-muted-foreground">ইমেইল</p>
                    <p className="text-sm font-bold text-foreground">support@shikhonary.com</p>
                  </div>
                </div>
                <div className="rounded-2xl border border-border bg-card p-4 flex items-start gap-3">
                  <Phone className="h-5 w-5 text-tertiary shrink-0 mt-0.5" />
                  <div className="font-solaiman">
                    <p className="text-xs text-muted-foreground">সাপোর্ট সময়</p>
                    <p className="text-sm font-bold text-foreground">
                      শনিবার – বৃহস্পতিবার, সকাল ৯টা – রাত ১০টা
                    </p>
                  </div>
                </div>
                <div className="rounded-2xl border border-border bg-card p-4 flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-secondary shrink-0 mt-0.5" />
                  <div className="font-solaiman">
                    <p className="text-xs text-muted-foreground">অবস্থান</p>
                    <p className="text-sm font-bold text-foreground">ঢাকা, বাংলাদেশ</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-level-1">
                {submitted ? (
                  <div className="py-12 text-center space-y-4">
                    <div className="mx-auto h-14 w-14 rounded-full bg-tertiary/10 text-tertiary flex items-center justify-center">
                      <CheckCircle2 className="h-7 w-7" />
                    </div>
                    <h2 className="text-2xl font-black font-solaiman">
                      ধন্যবাদ! আপনার বার্তা পাঠানো হয়েছে
                    </h2>
                    <p className="text-sm text-on-surface-variant font-solaiman max-w-md mx-auto">
                      আমাদের সাপোর্ট প্রতিনিধি খুব দ্রুত আপনার দেওয়া মোবাইল নম্বর বা
                      তথ্যের মাধ্যমে যোগাযোগ করবেন।
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setSubmitted(false);
                        setName("");
                        setPhone("");
                        setInstitution("");
                        setMessage("");
                      }}
                      className="rounded-xl font-bold font-solaiman"
                    >
                      আরেকটি বার্তা পাঠান
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <h2 className="text-xl font-black text-foreground font-solaiman">
                      সরাসরি বার্তা পাঠান
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold font-solaiman">আপনার নাম *</label>
                        <Input
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="যেমন: মো. আরিফুল ইসলাম"
                          required
                          className="h-11 rounded-xl bg-background font-solaiman"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold font-solaiman">মোবাইল নম্বর *</label>
                        <Input
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="০১XXXXXXXXX"
                          required
                          className="h-11 rounded-xl bg-background font-solaiman"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold font-solaiman">
                        প্রতিষ্ঠানের নাম (ঐচ্ছিক)
                      </label>
                      <Input
                        value={institution}
                        onChange={(e) => setInstitution(e.target.value)}
                        placeholder="আপনার স্কুল, কলেজ বা কোচিং সেন্টারের নাম"
                        className="h-11 rounded-xl bg-background font-solaiman"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold font-solaiman">আপনার বার্তা *</label>
                      <Textarea
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="আপনার প্রশ্ন বা প্রয়োজন সম্পর্কে বিস্তারিত লিখুন..."
                        rows={5}
                        required
                        className="rounded-xl bg-background font-solaiman"
                      />
                    </div>

                    <Button
                      type="submit"
                      className="w-full rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold font-solaiman h-12 text-base"
                    >
                      <Send className="h-4 w-4 mr-2" />
                      <span>বার্তা পাঠান</span>
                    </Button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </PageContainer>
      </main>

      <SiteFooter />
    </div>
  );
}
