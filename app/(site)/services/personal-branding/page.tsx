import { ServicePage, serviceMetadata } from "@/components/sections/service/ServicePage";

export const metadata = serviceMetadata("personal-branding");

export default function Page() {
  return <ServicePage slug="personal-branding" />;
}
