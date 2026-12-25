import "dotenv/config"
import { db } from "../../src/index"

async function main() {
  console.log("Seeding Credit Packs...")

  const packs = [
    {
      name: "mini",
      displayName: "মিনি টপ-আপ",
      description: "মাসিক লিমিট শেষে জরুরি অতিরিক্ত পেপার বা OMR স্ক্যানের জন্য",
      credits: 150,
      bonusCredits: 0,
      priceBDT: 150,
      isPopular: false,
      isActive: true,
      position: 1,
    },
    {
      name: "standard",
      displayName: "স্ট্যান্ডার্ড প্যাক",
      description: "অতিরিক্ত পেপার, OMR ও AI ব্যবহারের জন্য সেরা পছন্দ",
      credits: 300,
      bonusCredits: 30,
      priceBDT: 300,
      isPopular: true,
      isActive: true,
      position: 2,
    },
    {
      name: "super-saver",
      displayName: "সুপার প্যাক",
      description: "পরীক্ষার মৌসুমে কোচিংয়ের ভারী OMR ও AI ব্যবহারের জন্য",
      credits: 600,
      bonusCredits: 90,
      priceBDT: 600,
      isPopular: false,
      isActive: true,
      position: 3,
    },
    {
      name: "mega",
      displayName: "মেগা প্যাক",
      description: "স্কুল, কলেজ ও বৃহৎ প্রতিষ্ঠানের অতিরিক্ত ওভারেজ ও AI প্যাক",
      credits: 1200,
      bonusCredits: 240,
      priceBDT: 1200,
      isPopular: false,
      isActive: true,
      position: 4,
    },
  ]

  for (const pack of packs) {
    const upserted = await (db as any).creditPack.upsert({
      where: { name: pack.name },
      update: pack,
      create: pack,
    })
    console.log(`Seeded Credit Pack: ${upserted.displayName} (Total: ${upserted.credits + upserted.bonusCredits} credits @ ৳${upserted.priceBDT})`)
  }

  console.log("Successfully seeded all Credit Packs!")
}

main()
  .catch((e) => {
    console.error("Error seeding credit packs:", e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
