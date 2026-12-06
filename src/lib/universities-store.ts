import prisma from "@/lib/prisma";

export interface UniversityItem {
  id: string;
  flag: string;
  name: string;
  country: string;
  rank: string;
  rankVal: number;
  tuition: string;
  tuitionVal: number;
  scholarship: string;
  course: string;
  degreeLevel?: string;
  duration?: string;
  overview?: string;
  discipline: string;
  banner: string;
  photoTag: string;
  intakes: string;
}

const COUNTRY_FLAGS: Record<string, string> = {
  "United Kingdom": "🇬🇧",
  "UK": "🇬🇧",
  "United States": "🇺🇸",
  "USA": "🇺🇸",
  "Canada": "🇨🇦",
  "Germany": "🇩🇪",
  "Australia": "🇦🇺",
  "Ireland": "🇮🇪",
  "New Zealand": "🇳🇿",
  "France": "🇫🇷",
  "Singapore": "🇸🇬",
  "Netherlands": "🇳🇱",
  "Italy": "🇮🇹",
};

// In-memory runtime cache for custom universities created when DB is offline
let runtimeCustomUniversities: UniversityItem[] = [];

export function getCountryFlag(countryName: string): string {
  return COUNTRY_FLAGS[countryName] || "🌍";
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function formatDbUniversityToItem(uni: any): UniversityItem {
  const countryName = uni.country?.name || "Global";
  const currencySymbol = uni.country?.currencySymbol || "$";
  const tuitionVal = typeof uni.approxTuitionYearly === "number" ? uni.approxTuitionYearly : 25000;
  const tuitionStr =
    tuitionVal === 0
      ? "Free (€0 Public)"
      : `${currencySymbol} ${tuitionVal.toLocaleString()} / yr`;

  const ranking = uni.globalRanking ? `${uni.globalRanking} QS` : "Top Global";

  return {
    id: uni.slug || uni.id,
    flag: getCountryFlag(countryName),
    name: uni.name,
    country: countryName === "United Kingdom" ? "UK" : countryName === "United States" ? "USA" : countryName,
    rank: ranking,
    rankVal: uni.globalRanking || 500,
    tuition: tuitionStr,
    tuitionVal,
    scholarship: uni.scholarshipInfo || "Merit Scholarships Available",
    course: uni.courses?.[0]?.title || "Undergraduate & Postgraduate Degrees",
    discipline: "All Disciplines",
    banner: uni.bannerUrl || uni.logoUrl || "/campus_quad_hero.webp",
    photoTag: `${uni.locationCity || "Main"} Campus`,
    intakes: "Fall / Spring Intake",
  };
}

function formatDurationMonths(months?: number | null): string {
  if (!months || months <= 0) return "1–2 Years Full-Time";
  if (months % 12 === 0) {
    const years = months / 12;
    return years === 1 ? "1 Year Full-Time" : `${years} Years Full-Time`;
  }
  return `${months} Months Full-Time`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function formatDbUniversityCourses(uni: any): UniversityItem[] {
  const base = formatDbUniversityToItem(uni);
  if (!uni.courses || uni.courses.length === 0) {
    return [base];
  }

  const currencySymbol = uni.country?.currencySymbol || "$";

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return uni.courses.map((c: any) => {
    const fee = typeof c.tuitionFee === "number" ? c.tuitionFee : base.tuitionVal;
    const tuitionStr =
      fee === 0 ? "Free (€0 Public)" : `${currencySymbol} ${fee.toLocaleString()} / yr`;

    return {
      ...base,
      id: c.slug || c.id || `${base.id}-${c.title}`,
      course: c.title,
      tuition: tuitionStr,
      tuitionVal: fee,
      degreeLevel: c.degreeLevel || "MASTER",
      duration: formatDurationMonths(c.durationMonths),
      overview: c.overview || undefined,
      intakes:
        Array.isArray(c.intakeMonths) && c.intakeMonths.length > 0
          ? `${c.intakeMonths.join(" / ")} Intake`
          : base.intakes,
    };
  });
}

export async function getAllPublicUniversities(): Promise<UniversityItem[]> {
  try {
    const dbUnis = await prisma.university.findMany({
      where: { isPublished: true },
      include: {
        country: {
          select: { name: true, currencySymbol: true },
        },
        courses: {
          where: { isPublished: true },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            title: true,
            slug: true,
            degreeLevel: true,
            durationMonths: true,
            tuitionFee: true,
            intakeMonths: true,
            overview: true,
          },
        },
      },
      orderBy: { globalRanking: "asc" },
    });

    if (dbUnis && dbUnis.length > 0) {
      return [...dbUnis.flatMap(formatDbUniversityCourses), ...runtimeCustomUniversities];
    }
  } catch (error) {
    console.warn("Prisma fetch failed, using runtime fallback for universities:", error);
  }

  return runtimeCustomUniversities;
}

export function addRuntimeUniversity(uni: UniversityItem) {
  runtimeCustomUniversities = [uni, ...runtimeCustomUniversities.filter((u) => u.id !== uni.id)];
}

export function getRuntimeUniversities() {
  return runtimeCustomUniversities;
}
