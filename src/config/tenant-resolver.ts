import prisma from "@/lib/prisma";
import { tenantConfig, TenantConfig } from "./tenant";

const LEGACY_PLACEHOLDER_ADDRESS = "123 Education Hub, MG Road, Bangalore, Karnataka, India - 560001";
const LEGACY_PLACEHOLDER_PHONE = "+91 98765 43210";
const LEGACY_PLACEHOLDER_WHATSAPP = "919876543210";

/**
 * Resolves the tenant configuration for React Server Components by merging
 * saved SiteSettings overrides from PostgreSQL onto static defaults.
 */
export async function getResolvedTenantConfig(): Promise<TenantConfig> {
  if (!process.env.DATABASE_URL) {
    return tenantConfig;
  }

  try {
    const dbSettings = await prisma.siteSettings.findUnique({
      where: { id: "default" },
    });

    if (!dbSettings) {
      return tenantConfig;
    }

    const useCustomWhatsapp =
      dbSettings.whatsappNumber && dbSettings.whatsappNumber !== LEGACY_PLACEHOLDER_WHATSAPP;
    const useCustomPhone =
      dbSettings.phone && dbSettings.phone !== LEGACY_PLACEHOLDER_PHONE;
    const useCustomAddress =
      dbSettings.address && dbSettings.address !== LEGACY_PLACEHOLDER_ADDRESS;
    const useCustomEmail =
      dbSettings.supportEmail && dbSettings.supportEmail !== "support@uesabroad.com";

    return {
      ...tenantConfig,
      name: dbSettings.agencyName || tenantConfig.name,
      contact: {
        ...tenantConfig.contact,
        whatsappNumber: useCustomWhatsapp
          ? dbSettings.whatsappNumber
          : tenantConfig.contact.whatsappNumber,
        phone: useCustomPhone ? dbSettings.phone : tenantConfig.contact.phone,
        address: useCustomAddress ? dbSettings.address : tenantConfig.contact.address,
        emailSupport: useCustomEmail
          ? dbSettings.supportEmail
          : tenantConfig.contact.emailSupport,
        emailAdmissions: useCustomEmail
          ? dbSettings.supportEmail
          : tenantConfig.contact.emailAdmissions,
      },
      announcement: {
        active: Boolean(dbSettings.announcementBannerActive),
        text: dbSettings.announcementBannerText || "",
        bookingUrl: dbSettings.consultationBookingUrl || "/contact",
      },
    };
  } catch (error) {
    console.warn("Could not resolve SiteSettings from DB, using static config:", error);
    return tenantConfig;
  }
}

/**
 * Synchronous helper for metadata generation and static configurations.
 */
export function getStaticTenantConfig(): TenantConfig {
  return tenantConfig;
}
